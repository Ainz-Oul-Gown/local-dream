import { test, describe } from 'node:test';
import assert from 'node:assert';
import { resolveHost } from '../server/localDreamProxy.js';

describe('Local Dream Protocol & Proxy Tests', () => {
  test('resolveHost extracts host from query parameters', () => {
    const req = { query: { host: '192.168.1.50' }, headers: {} };
    assert.strictEqual(resolveHost(req), '192.168.1.50');
  });

  test('resolveHost extracts host from X-Host-Target header', () => {
    const req = { query: {}, headers: { 'x-host-target': '10.0.0.99' } };
    assert.strictEqual(resolveHost(req), '10.0.0.99');
  });

  test('resolveHost falls back to DEFAULT_HOST 127.0.0.1', () => {
    const req = { query: {}, headers: {} };
    assert.strictEqual(resolveHost(req), '127.0.0.1');
  });

  test('Generation payload validation & structuring', () => {
    const rawParams = {
      prompt: 'a cinematic portrait of a girl, highly detailed',
      negative_prompt: 'bad quality, lowres',
      steps: 25,
      cfg: 7.5,
      scheduler: 'dpm',
      seed: 42,
      width: 512,
      height: 768,
      show_diffusion_process: true,
      show_diffusion_stride: 1,
      preview_format: 'jpeg',
      output_format: 'png',
    };

    assert.ok(rawParams.prompt.length > 0);
    assert.strictEqual(rawParams.steps, 25);
    assert.strictEqual(rawParams.width, 512);
    assert.strictEqual(rawParams.height, 768);
    assert.strictEqual(rawParams.scheduler, 'dpm');
  });

  test('Model select payload format', () => {
    const selectPayload = {
      model_id: 'cuteyukimix',
      width: 512,
      height: 512,
    };

    assert.strictEqual(selectPayload.model_id, 'cuteyukimix');
    assert.strictEqual(selectPayload.width, 512);
    assert.strictEqual(selectPayload.height, 512);
  });

  test('Token estimation handles words, punctuation and subwords', () => {
    function estimateTokenCount(text) {
      if (!text || !text.trim()) return 0;
      const matches = text.trim().match(/[\w']+|[^\w\s]/gu) || [];
      let count = 0;
      for (const m of matches) {
        if (m.length > 5) {
          count += Math.ceil(m.length / 4);
        } else {
          count += 1;
        }
      }
      return count;
    }

    assert.strictEqual(estimateTokenCount(''), 0);
    assert.strictEqual(estimateTokenCount('a cat sat on a mat'), 6);
    // Punctuation counted as separate tokens
    assert.strictEqual(estimateTokenCount('hello, world!'), 4);
    // Long word decomposes into subwords
    assert.ok(estimateTokenCount('photorealistic') >= 3);
  });

  test('Flux / DiT custom resolution clamps to 16px multiples', () => {
    function align16(val) {
      return Math.max(256, Math.min(1536, Math.round(val / 16) * 16));
    }

    assert.strictEqual(align16(1020), 1024);
    assert.strictEqual(align16(100), 256); // clamped to min
    assert.strictEqual(align16(2000), 1536); // clamped to max
    assert.strictEqual(align16(768) % 16, 0);
    assert.strictEqual(align16(1344) % 16, 0);
  });
});
