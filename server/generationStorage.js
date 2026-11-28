import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DEFAULT_OUTPUT_DIR = path.join(ROOT_DIR, 'output');

// In-memory active output directory (can be customized via API)
let currentOutputDir = DEFAULT_OUTPUT_DIR;

// In-memory metadata cache per output directory for O(1) history pagination
const historyCache = new Map();

// Ensure default directory exists immediately
ensureDirExists(currentOutputDir);

function ensureDirExists(dirPath) {
  try {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  } catch (err) {
    console.error(`[Storage] Failed to create directory ${dirPath}:`, err.message);
  }
}

/**
 * Returns current active output directory
 */
export function getOutputDir() {
  return currentOutputDir;
}

/**
 * Updates the output directory and invalidates cache for that directory
 */
export function setOutputDir(newPath) {
  if (!newPath || typeof newPath !== 'string') {
    throw new Error('Invalid output directory path');
  }
  const resolved = path.isAbsolute(newPath) ? newPath : path.resolve(ROOT_DIR, newPath);
  ensureDirExists(resolved);
  currentOutputDir = resolved;
  historyCache.delete(currentOutputDir);
  return currentOutputDir;
}

/**
 * Saves generated image and companion JSON metadata to the output directory
 */
export async function saveGeneration(data) {
  const {
    image,
    prompt = '',
    negative_prompt = '',
    model_id = 'unknown_model',
    model_name = '',
    width = 512,
    height = 512,
    steps = 20,
    cfg = 7,
    scheduler = 'dpm',
    seed = 0,
    duration_ms = 0,
    format = 'jpeg',
    favorite = false,
  } = data || {};

  if (!image) {
    throw new Error('Missing image data to save');
  }

  ensureDirExists(currentOutputDir);

  let buffer;
  let ext = format === 'png' ? 'png' : 'jpg';

  if (image.startsWith('data:')) {
    const matches = image.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
    if (matches) {
      ext = matches[1] === 'jpeg' ? 'jpg' : matches[1];
      buffer = Buffer.from(matches[2], 'base64');
    } else {
      const commaIdx = image.indexOf(',');
      buffer = Buffer.from(image.substring(commaIdx + 1), 'base64');
    }
  } else {
    buffer = Buffer.from(image, 'base64');
  }

  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const dateStr = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const safeModel = String(model_id).replace(/[^a-zA-Z0-9_-]/g, '_');

  const baseName = `${dateStr}_${safeModel}_s${seed}`;
  let imageFilename = `${baseName}.${ext}`;
  let jsonFilename = `${baseName}.json`;

  // Prevent filename collisions when multiple frames with the same seed are saved in the same second
  let suffix = 1;
  while (
    fs.existsSync(path.join(currentOutputDir, imageFilename)) ||
    fs.existsSync(path.join(currentOutputDir, jsonFilename))
  ) {
    const candidateBase = `${baseName}_${suffix}`;
    imageFilename = `${candidateBase}.${ext}`;
    jsonFilename = `${candidateBase}.json`;
    suffix++;
  }

  const imagePath = path.join(currentOutputDir, imageFilename);
  const jsonPath = path.join(currentOutputDir, jsonFilename);

  // Write image file
  await fs.promises.writeFile(imagePath, buffer);

  // Metadata structure
  const metadata = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    image_file: imageFilename,
    json_file: jsonFilename,
    url: `/output/${encodeURIComponent(imageFilename)}`,
    prompt,
    negative_prompt,
    model_id,
    model_name: model_name || model_id,
    width: Number(width),
    height: Number(height),
    steps: Number(steps),
    cfg: Number(cfg),
    scheduler,
    seed: Number(seed),
    duration_ms: Number(duration_ms),
    timestamp: now.toISOString(),
    format: ext,
    favorite: Boolean(favorite),
  };

  // Write companion JSON file
  await fs.promises.writeFile(jsonPath, JSON.stringify(metadata, null, 2), 'utf-8');

  // Update in-memory cache if populated
  if (historyCache.has(currentOutputDir)) {
    const cached = historyCache.get(currentOutputDir);
    cached.unshift(metadata);
  }

  return {
    ok: true,
    id: metadata.id,
    filename: imageFilename,
    url: metadata.url,
    jsonFilename,
    outputDir: currentOutputDir,
    metadata,
  };
}

/**
 * Loads all history items for the active output directory (with in-memory cache)
 */
async function loadAllHistoryItems() {
  ensureDirExists(currentOutputDir);

  try {
    const files = await fs.promises.readdir(currentOutputDir);
    const jsonFiles = files.filter((f) => f.endsWith('.json'));

    const cached = historyCache.get(currentOutputDir);
    if (cached && cached.length === jsonFiles.length) {
      return cached;
    }

    const items = [];
    for (const jf of jsonFiles) {
      try {
        const fullPath = path.join(currentOutputDir, jf);
        const content = await fs.promises.readFile(fullPath, 'utf-8');
        const meta = JSON.parse(content);

        const imgPath = path.join(currentOutputDir, meta.image_file);
        if (fs.existsSync(imgPath)) {
          meta.url = `/output/${encodeURIComponent(meta.image_file)}`;
          meta.json_file = jf;
          items.push(meta);
        }
      } catch {
        // Skip unparseable files
      }
    }

    items.sort((a, b) => (b.id || 0) - (a.id || 0));
    historyCache.set(currentOutputDir, items);
    return items;
  } catch (err) {
    console.error('[Storage] loadAllHistoryItems error:', err);
    return [];
  }
}

/**
 * Returns saved generations from the output directory sorted newest first
 */
export async function getHistoryList(limit = 100, offset = 0) {
  const all = await loadAllHistoryItems();
  return all.slice(offset, offset + limit);
}

/**
 * Returns paginated history slice with total count and hasMore flag
 */
export async function getHistoryPage(limit = 100, offset = 0) {
  const all = await loadAllHistoryItems();
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 500);
  const safeOffset = Math.max(Number(offset) || 0, 0);
  const items = all.slice(safeOffset, safeOffset + safeLimit);
  return {
    totalCount: all.length,
    hasMore: all.length > safeOffset + safeLimit,
    items,
  };
}

/**
 * Deletes a generation (both image and companion JSON) by ID
 */
export async function deleteGenerationById(id) {
  const numericId = Number(id);
  const all = await loadAllHistoryItems();
  const target = all.find((item) => Number(item.id) === numericId);
  if (!target) {
    return { ok: false, notFound: true };
  }

  const imgPath = path.join(currentOutputDir, target.image_file);
  const jsonFile = target.json_file || target.image_file.replace(/\.[^.]+$/, '.json');
  const jsonPath = path.join(currentOutputDir, jsonFile);

  try {
    if (fs.existsSync(imgPath)) await fs.promises.unlink(imgPath);
    if (fs.existsSync(jsonPath)) await fs.promises.unlink(jsonPath);
  } catch (err) {
    console.error('[Storage] Failed to unlink files:', err.message);
  }

  historyCache.set(
    currentOutputDir,
    all.filter((item) => Number(item.id) !== numericId)
  );

  return { ok: true, id: numericId };
}

/**
 * Toggles favorite status on a generation and persists to companion JSON
 */
export async function toggleFavoriteById(id) {
  const numericId = Number(id);
  const all = await loadAllHistoryItems();
  const target = all.find((item) => Number(item.id) === numericId);
  if (!target) {
    return { ok: false, notFound: true };
  }

  target.favorite = !target.favorite;
  const jsonFile = target.json_file || target.image_file.replace(/\.[^.]+$/, '.json');
  const jsonPath = path.join(currentOutputDir, jsonFile);

  try {
    await fs.promises.writeFile(jsonPath, JSON.stringify(target, null, 2), 'utf-8');
  } catch (err) {
    console.error('[Storage] Failed to update favorite in JSON:', err.message);
  }

  return { ok: true, id: numericId, favorite: target.favorite };
}

/**
 * Opens current output folder safely without shell command injection
 */
export function openOutputFolder() {
  ensureDirExists(currentOutputDir);
  const isWindows = process.platform === 'win32';
  if (isWindows) {
    execFile('explorer.exe', [currentOutputDir]);
  } else if (process.platform === 'darwin') {
    execFile('open', [currentOutputDir]);
  } else {
    execFile('xdg-open', [currentOutputDir]);
  }
  return currentOutputDir;
}

/**
 * Mounts generation storage routes onto an Express application
 */
export function setupStorageRoutes(app) {
  app.use('/output', (req, res, next) => {
    express.static(currentOutputDir)(req, res, next);
  });

  app.post('/api/save-generation', async (req, res) => {
    try {
      const result = await saveGeneration(req.body);
      res.json(result);
    } catch (err) {
      console.error('[Storage Error] save-generation failed:', err);
      res.status(500).json({ error: 'Save Error', message: err.message });
    }
  });

  app.get('/api/history', async (req, res) => {
    try {
      const limit = parseInt(req.query.limit, 10) || 100;
      const offset = parseInt(req.query.offset, 10) || 0;
      const page = await getHistoryPage(limit, offset);
      res.json({
        ok: true,
        outputDir: currentOutputDir,
        count: page.totalCount,
        hasMore: page.hasMore,
        items: page.items,
      });
    } catch (err) {
      res.status(500).json({ error: 'History Error', message: err.message });
    }
  });

  app.delete('/api/history/:id', async (req, res) => {
    try {
      const result = await deleteGenerationById(req.params.id);
      if (result.notFound) {
        return res.status(404).json({ ok: false, error: 'Not Found' });
      }
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: 'Delete Error', message: err.message });
    }
  });

  app.post('/api/history/:id/favorite', async (req, res) => {
    try {
      const result = await toggleFavoriteById(req.params.id);
      if (result.notFound) {
        return res.status(404).json({ ok: false, error: 'Not Found' });
      }
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: 'Favorite Error', message: err.message });
    }
  });

  app.get('/api/config/output-dir', (req, res) => {
    res.json({
      outputDir: currentOutputDir,
      defaultOutputDir: DEFAULT_OUTPUT_DIR,
    });
  });

  app.post('/api/config/output-dir', (req, res) => {
    try {
      const { path: newPath } = req.body || {};
      const updated = setOutputDir(newPath);
      res.json({ ok: true, outputDir: updated });
    } catch (err) {
      res.status(400).json({ error: 'Config Error', message: err.message });
    }
  });

  app.post('/api/open-output-folder', (req, res) => {
    try {
      const opened = openOutputFolder();
      res.json({ ok: true, openedDir: opened });
    } catch (err) {
      res.status(500).json({ error: 'Open Error', message: err.message });
    }
  });
}
