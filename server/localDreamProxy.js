import http from 'node:http';
import { getDanbooruTags } from './danbooruService.js';

export const DEFAULT_HOST = process.env.LOCAL_DREAM_HOST || '127.0.0.1';
export const CONTROL_PORT = 8808;
export const GENERATION_PORT = 8081;

/**
 * Resolves the target device host from query param, header, or default.
 */
export function resolveHost(req) {
  const queryHost = req.query?.host;
  const headerHost = req.headers?.['x-host-target'];
  const raw = String(queryHost || headerHost || DEFAULT_HOST).trim();
  return raw.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
}

/**
 * Proxy an HTTP request to the Local Dream device.
 * Supports both JSON responses and chunked Server-Sent Events (SSE) streaming.
 */
export function proxyRequest(defaultTargetPort, reqPath, req, res) {
  const host = resolveHost(req);
  let targetHostname = host;
  const customPortHeader = req.headers?.['x-target-port'];
  const customPortQuery = req.query?.port;
  let finalPort = parseInt(customPortQuery || customPortHeader, 10) || defaultTargetPort;

  if (host.includes(':')) {
    const [h, p] = host.split(':');
    targetHostname = h;
    finalPort = parseInt(p, 10) || finalPort;
  }

  const reqHeaders = { ...req.headers };
  reqHeaders['host'] = `${targetHostname}:${finalPort}`;
  delete reqHeaders['content-length'];
  delete reqHeaders['connection'];
  delete reqHeaders['x-host-target'];
  delete reqHeaders['x-target-port'];

  // Control port (8808) uses single worker and requires Connection: close
  if (defaultTargetPort === CONTROL_PORT) {
    reqHeaders['connection'] = 'close';
  }

  let payload = null;
  if (req.body && (typeof req.body === 'object' ? Object.keys(req.body).length > 0 : Boolean(req.body))) {
    payload = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    reqHeaders['content-type'] = 'application/json';
    reqHeaders['content-length'] = Buffer.byteLength(payload);
  }

  const options = {
    hostname: targetHostname,
    port: finalPort,
    path: reqPath,
    method: req.method,
    headers: reqHeaders,
    agent: false,
  };

  // Ensure generation SSE streams and heavy inferences are never prematurely dropped
  req.socket?.setTimeout(0);
  req.socket?.setNoDelay(true);

  const proxyReq = http.request(options, (proxyRes) => {
    proxyRes.socket?.setTimeout(0);
    proxyRes.socket?.setNoDelay(true);

    res.status(proxyRes.statusCode || 200);

    for (const [key, value] of Object.entries(proxyRes.headers)) {
      if (key.toLowerCase() !== 'content-length' && key.toLowerCase() !== 'connection') {
        res.setHeader(key, value);
      }
    }

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');

    if (proxyRes.headers['content-type']?.includes('text/event-stream')) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();
    }

    proxyRes.on('error', (err) => {
      console.error(`[Proxy Stream Error] ${targetHostname}:${finalPort}${reqPath} -`, err.message);
      if (!res.headersSent) {
        res.status(502).json({ error: 'Stream Error', message: err.message });
      } else {
        res.end();
      }
    });

    proxyRes.pipe(res);
  });

  res.on('close', () => {
    if (!res.writableEnded && !proxyReq.destroyed) {
      proxyReq.destroy();
    }
  });

  proxyReq.on('error', (err) => {
    console.error(`[Proxy Error] ${req.method} ${targetHostname}:${finalPort}${reqPath} -`, err.message);
    if (!res.headersSent) {
      res.status(502).json({
        error: 'Proxy Error',
        message: `Failed to reach Local Dream on ${targetHostname}:${finalPort}: ${err.message}`,
        host: targetHostname,
        port: finalPort,
      });
    }
  });

  if (payload) {
    proxyReq.write(payload);
  }

  proxyReq.end();
}

/**
 * Attaches proxy routes to an Express application.
 */
export function setupProxyRoutes(app) {
  // CORS Preflight handler
  app.options('/api/proxy/*', (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
    res.status(204).end();
  });

  // Control API endpoints (default port 8808)
  app.get('/api/proxy/info', (req, res) => proxyRequest(CONTROL_PORT, '/info', req, res));
  app.get('/api/proxy/status', (req, res) => proxyRequest(CONTROL_PORT, '/status', req, res));
  app.get('/api/proxy/models', (req, res) => proxyRequest(CONTROL_PORT, '/models', req, res));
  app.post('/api/proxy/select', (req, res) => proxyRequest(CONTROL_PORT, '/select', req, res));
  app.post('/api/proxy/stop', (req, res) => proxyRequest(CONTROL_PORT, '/stop', req, res));

  // Generation API endpoints (default port 8081)
  app.get('/api/proxy/health', (req, res) => proxyRequest(GENERATION_PORT, '/health', req, res));
  app.post('/api/proxy/generate', (req, res) => proxyRequest(GENERATION_PORT, '/generate', req, res));
  app.post('/api/proxy/upscale', (req, res) => proxyRequest(GENERATION_PORT, '/upscale', req, res));

  // Danbooru tag proxy endpoint with offline database fallback and 0ms latency
  app.get('/api/tags/danbooru', async (req, res) => {
    try {
      const q = String(req.query.q || '').trim();
      const limit = Math.min(parseInt(req.query.limit, 10) || 15, 50);
      if (!q) return res.json([]);
      const tags = await getDanbooruTags(q, limit);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(tags);
    } catch (err) {
      console.error('[Danbooru Route Error]', err.message);
      res.json([]);
    }
  });
}
