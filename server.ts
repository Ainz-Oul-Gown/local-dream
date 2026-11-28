import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
// @ts-ignore
import { createBaseApp } from './server/server.js';
// @ts-ignore
import { DEFAULT_HOST } from './server/localDreamProxy.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.join(__dirname, 'dist');

async function startServer() {
  const app = createBaseApp();
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV === 'production' && fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  } else {
    // Mount Vite middleware in development mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n======================================================`);
    console.log(` ✨ Local Dream Web UI is running!`);
    console.log(` 🚀 Local:   http://localhost:${PORT}`);
    console.log(` 🌐 Network: http://0.0.0.0:${PORT}`);
    console.log(` 📱 Target:  http://${DEFAULT_HOST}:8808`);
    console.log(`======================================================\n`);
  });
}

startServer().catch((err) => {
  console.error('[Server Start Error]', err);
});
