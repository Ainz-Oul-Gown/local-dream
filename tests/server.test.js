process.env.NODE_ENV = 'test';
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import app from '../server/server.js';

describe('Server & Proxy Integration Tests', () => {
  let server;
  let baseUrl;

  before(async () => {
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
  });

  test('CORS preflight OPTIONS on /api/proxy/status returns 204 with CORS headers', async () => {
    const res = await fetch(`${baseUrl}/api/proxy/status`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://example.com',
        'Access-Control-Request-Method': 'GET',
      },
    });

    assert.strictEqual(res.status, 204);
    assert.strictEqual(res.headers.get('access-control-allow-origin'), '*');
    assert.strictEqual(res.headers.get('access-control-allow-private-network'), 'true');
  });

  test('Static frontend is served on root', async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.strictEqual(res.status, 200);
  });

  test('POST proxy correctly sends body to target without premature socket hang up', async () => {
    // Start a mock target server mimicking Local Dream port 8808
    let mockTargetReceivedBody = null;
    let mockServer;
    const mockPort = await new Promise((resolve) => {
      mockServer = http.createServer((mReq, mRes) => {
        let body = '';
        mReq.on('data', chunk => body += chunk);
        mReq.on('end', () => {
          mockTargetReceivedBody = JSON.parse(body);
          mRes.writeHead(200, { 'Content-Type': 'application/json' });
          mRes.end(JSON.stringify({ ok: true }));
        });
      });
      mockServer.listen(0, '127.0.0.1', () => {
        resolve(mockServer.address().port);
      });
    });

    try {
      // Send POST request through the proxy directing to our mock target
      const res = await fetch(`${baseUrl}/api/proxy/select?host=127.0.0.1:${mockPort}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model_id: 'test_model', width: 512, height: 512 }),
      });

      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.deepStrictEqual(data, { ok: true });
      assert.deepStrictEqual(mockTargetReceivedBody, { model_id: 'test_model', width: 512, height: 512 });
    } finally {
      mockServer?.close();
    }
  });

  test('GET /api/tags/danbooru returns 200 with array and never returns 502', async () => {
    const res = await fetch(`${baseUrl}/api/tags/danbooru?q=tight`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.ok(Array.isArray(data));
    assert.ok(data.length > 0);
    const match = data.some(t => t.name.includes('tight'));
    assert.ok(match, 'Expected results to include tight tag');
  });

  test('GET /api/tags/danbooru with empty query returns empty array', async () => {
    const res = await fetch(`${baseUrl}/api/tags/danbooru`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.deepStrictEqual(data, []);
  });
});
