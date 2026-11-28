import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setupProxyRoutes, DEFAULT_HOST } from './localDreamProxy.js';
import { setupStorageRoutes } from './generationStorage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

export function createBaseApp() {
  const app = express();

  // Middleware
  app.use(express.json({ limit: '64mb' }));
  app.use(express.urlencoded({ extended: true, limit: '64mb' }));

  // Global CORS headers
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }
    next();
  });

  // Attach Local Dream proxy routes and generation storage routes
  setupProxyRoutes(app);
  setupStorageRoutes(app);

  return app;
}

const app = createBaseApp();

// Serve static assets from dist/ (if built) and public/
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
}
app.use(express.static(PUBLIC_DIR));

// Fallback to index.html for SPA routing & integration tests
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) {
    return next();
  }
  const distIndex = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(distIndex)) {
    return res.sendFile(distIndex);
  }
  res.sendFile(path.join(ROOT_DIR, 'index.html'));
});

const PORT = Number(process.env.PORT) || 3000;
const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n======================================================`);
    console.log(` ✨ Local Dream Web UI is running!`);
    console.log(` 🚀 Local:   http://localhost:${PORT}`);
    console.log(` 🌐 Network: http://0.0.0.0:${PORT}`);
    console.log(` 📱 Target:  http://${DEFAULT_HOST}:8808 (Local Dream Host)`);
    console.log(`======================================================\n`);
  });
}

export default app;
