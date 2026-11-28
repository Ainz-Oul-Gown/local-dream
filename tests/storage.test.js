process.env.NODE_ENV = 'test';
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import app from '../server/server.js';
import {
  saveGeneration,
  getHistoryList,
  getOutputDir,
  setOutputDir,
} from '../server/generationStorage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('Generation Storage & Companion Metadata Tests', () => {
  let server;
  let baseUrl;
  let tempTestDir;
  let originalOutputDir;

  // Tiny 1x1 transparent PNG in base64
  const testPngB64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  const testDataUrl = `data:image/png;base64,${testPngB64}`;

  before(async () => {
    originalOutputDir = getOutputDir();
    tempTestDir = path.join(os.tmpdir(), `localdream_test_${Date.now()}`);
    fs.mkdirSync(tempTestDir, { recursive: true });
    setOutputDir(tempTestDir);

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(() => {
    server?.close();
    setOutputDir(originalOutputDir);
    try {
      if (fs.existsSync(tempTestDir)) {
        fs.rmSync(tempTestDir, { recursive: true, force: true });
      }
    } catch {}
  });

  test('setOutputDir and getOutputDir correctly manage active output folder', () => {
    assert.strictEqual(getOutputDir(), tempTestDir);
  });

  test('saveGeneration writes both image and companion JSON metadata', async () => {
    const result = await saveGeneration({
      image: testDataUrl,
      prompt: 'cyberpunk street at night',
      negative_prompt: 'blurry, low quality',
      model_id: 'flux1-schnell-int8',
      model_name: 'FLUX.1 [schnell] (Int8)',
      width: 1024,
      height: 768,
      steps: 4,
      cfg: 1,
      scheduler: 'flow_match',
      seed: 42,
      duration_ms: 1250,
      format: 'png',
    });

    assert.strictEqual(result.ok, true);
    assert.ok(result.filename.endsWith('.png'));
    assert.ok(result.jsonFilename.endsWith('.json'));

    const imageFilePath = path.join(tempTestDir, result.filename);
    const jsonFilePath = path.join(tempTestDir, result.jsonFilename);

    assert.ok(fs.existsSync(imageFilePath), 'Image file must exist on disk');
    assert.ok(fs.existsSync(jsonFilePath), 'JSON metadata file must exist on disk');

    const meta = JSON.parse(fs.readFileSync(jsonFilePath, 'utf-8'));
    assert.strictEqual(meta.prompt, 'cyberpunk street at night');
    assert.strictEqual(meta.negative_prompt, 'blurry, low quality');
    assert.strictEqual(meta.model_id, 'flux1-schnell-int8');
    assert.strictEqual(meta.model_name, 'FLUX.1 [schnell] (Int8)');
    assert.strictEqual(meta.width, 1024);
    assert.strictEqual(meta.height, 768);
    assert.strictEqual(meta.steps, 4);
    assert.strictEqual(meta.cfg, 1);
    assert.strictEqual(meta.scheduler, 'flow_match');
    assert.strictEqual(meta.seed, 42);
    assert.strictEqual(meta.duration_ms, 1250);
    assert.ok(meta.timestamp, 'Timestamp must be present');
  });

  test('getHistoryList reads saved items and pairs with image URLs', async () => {
    const history = await getHistoryList(10);
    assert.ok(Array.isArray(history));
    assert.ok(history.length >= 1);

    const first = history[0];
    assert.strictEqual(first.prompt, 'cyberpunk street at night');
    assert.ok(first.url.startsWith('/output/'));
  });

  test('POST /api/save-generation saves image through HTTP API', async () => {
    const res = await fetch(`${baseUrl}/api/save-generation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: testPngB64,
        prompt: 'beautiful anime girl in cherry blossom garden',
        negative_prompt: 'bad anatomy',
        model_id: 'illustrious_v16_dmd2',
        model_name: 'Illustrious-XL v1.6',
        width: 896,
        height: 1152,
        steps: 8,
        cfg: 2,
        scheduler: 'dpm',
        seed: 777,
        duration_ms: 1800,
        format: 'png',
      }),
    });

    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.ok, true);
    assert.strictEqual(body.metadata.seed, 777);
    assert.strictEqual(body.metadata.model_id, 'illustrious_v16_dmd2');
    assert.strictEqual(body.metadata.width, 896);
    assert.strictEqual(body.metadata.height, 1152);

    // Verify static file serves the image
    const imageRes = await fetch(`${baseUrl}${body.url}`);
    assert.strictEqual(imageRes.status, 200);
    assert.strictEqual(imageRes.headers.get('content-type'), 'image/png');
  });

  test('GET /api/history returns list of saved generations with count and outputDir', async () => {
    const res = await fetch(`${baseUrl}/api/history`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();

    assert.strictEqual(data.ok, true);
    assert.ok(data.count >= 2);
    assert.strictEqual(data.outputDir, tempTestDir);
    assert.ok(Array.isArray(data.items));

    // Check that items contain companion settings
    const latest = data.items[0];
    assert.ok(latest.prompt);
    assert.ok(latest.model_id);
    assert.ok(latest.seed != null);
    assert.ok(latest.url);
  });

  test('GET /api/config/output-dir and POST /api/config/output-dir update directory', async () => {
    const getRes = await fetch(`${baseUrl}/api/config/output-dir`);
    assert.strictEqual(getRes.status, 200);
    const getData = await getRes.json();
    assert.strictEqual(getData.outputDir, tempTestDir);

    const subDir = path.join(tempTestDir, 'custom_gallery');
    const postRes = await fetch(`${baseUrl}/api/config/output-dir`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: subDir }),
    });

    assert.strictEqual(postRes.status, 200);
    const postData = await postRes.json();
    assert.strictEqual(postData.ok, true);
    assert.strictEqual(getOutputDir(), subDir);
    assert.ok(fs.existsSync(subDir));

    // Reset back to tempTestDir
    setOutputDir(tempTestDir);
  });

  test('POST /api/save-generation with missing image returns 500 error', async () => {
    const res = await fetch(`${baseUrl}/api/save-generation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'no image provided' }),
    });

    assert.strictEqual(res.status, 500);
    const body = await res.json();
    assert.strictEqual(body.error, 'Save Error');
  });

  test('saveGeneration prevents file collision when two frames share the same seed in the same second', async () => {
    const first = await saveGeneration({
      image: testDataUrl,
      prompt: 'variation A',
      model_id: 'flux1-schnell-int8',
      seed: 99999,
      format: 'png',
    });
    const second = await saveGeneration({
      image: testDataUrl,
      prompt: 'variation B',
      model_id: 'flux1-schnell-int8',
      seed: 99999,
      format: 'png',
    });

    assert.notStrictEqual(first.filename, second.filename);
    assert.ok(fs.existsSync(path.join(tempTestDir, first.filename)));
    assert.ok(fs.existsSync(path.join(tempTestDir, second.filename)));

    // Test POST /api/history/:id/favorite
    const favRes = await fetch(`${baseUrl}/api/history/${second.metadata.id}/favorite`, {
      method: 'POST',
    });
    assert.strictEqual(favRes.status, 200);
    const favBody = await favRes.json();
    assert.strictEqual(favBody.ok, true);
    assert.strictEqual(favBody.favorite, true);

    // Test DELETE /api/history/:id
    const delRes = await fetch(`${baseUrl}/api/history/${second.metadata.id}`, {
      method: 'DELETE',
    });
    assert.strictEqual(delRes.status, 200);
    const delBody = await delRes.json();
    assert.strictEqual(delBody.ok, true);
    assert.strictEqual(fs.existsSync(path.join(tempTestDir, second.filename)), false);
  });
});

