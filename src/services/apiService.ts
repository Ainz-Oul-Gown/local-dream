import { DeviceInfo, DeviceStatus, GenerationItem, GenerationParams, ModelInfo } from '../types/index.ts';

// Default connection settings
export interface ConnectionConfig {
  host: string;
  controlPort: number;
  genPort: number;
  mode: 'proxy' | 'direct';
  pollInterval: number;
  outputDir: string;
}

export const defaultConfig: ConnectionConfig = {
  host: typeof window !== 'undefined' ? localStorage.getItem('ld_host') || '127.0.0.1' : '127.0.0.1',
  controlPort: typeof window !== 'undefined' ? parseInt(localStorage.getItem('ld_control_port') || '8808', 10) : 8808,
  genPort: typeof window !== 'undefined' ? parseInt(localStorage.getItem('ld_gen_port') || '8081', 10) : 8081,
  mode: (typeof window !== 'undefined' ? (localStorage.getItem('ld_mode') as 'proxy' | 'direct') || 'proxy' : 'proxy'),
  pollInterval: typeof window !== 'undefined' ? parseInt(localStorage.getItem('ld_poll_interval') || '2000', 10) : 2000,
  outputDir: typeof window !== 'undefined' ? localStorage.getItem('ld_output_dir') || 'output' : 'output',
};

/**
 * Persists connection settings to localStorage and syncs outputDir with the backend server.
 */
export async function saveConnectionConfig(config: ConnectionConfig): Promise<string | null> {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('ld_host', config.host);
      localStorage.setItem('ld_control_port', String(config.controlPort));
      localStorage.setItem('ld_gen_port', String(config.genPort));
      localStorage.setItem('ld_mode', config.mode);
      localStorage.setItem('ld_poll_interval', String(config.pollInterval));
      localStorage.setItem('ld_output_dir', config.outputDir);
    } catch (e) {
      console.warn('[Config] Failed to persist settings to localStorage:', e);
    }
  }

  try {
    const res = await fetch('/api/config/output-dir', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: config.outputDir }),
    });
    if (res.ok) {
      const data = await res.json();
      return data.outputDir || config.outputDir;
    }
  } catch {
    // Ignore if running in static-only preview
  }
  return null;
}

// Default rich catalog for preview and real device matching
export const defaultModelsCatalog: ModelInfo[] = [
  {
    id: 'flux1-schnell-int8',
    name: 'FLUX.2 [schnell] (Int8)',
    description: '12B parameter Flow-Matching Diffusion Transformer on Qualcomm Snapdragon NPU. Unconstrained resolution canvas.',
    run_on_cpu: false,
    dit_kind: 'flux-schnell',
    is_custom: false,
    defaults: {
      prompt: 'a cinematic portrait of an anime cybernetic girl, glowing violet neon hair, intricate circuit patterns, 8k uhd, masterwork',
      negative_prompt: '',
      steps: 4,
      cfg: 1.0,
      scheduler: 'flow_match',
    },
    resolutions: [
      [1024, 1024],
      [896, 1152],
      [1152, 896],
      [768, 1344],
      [1344, 768],
    ],
  },
  {
    id: 'cuteyukimix',
    name: 'CuteYukiMix (Anime)',
    description: 'Vibrant Cute Style Anime checkpoint tuned for mobile NPU inference.',
    run_on_cpu: false,
    is_sdxl: false,
    generation_size: 512,
    defaults: {
      prompt: '1girl, cute, vibrant lighting, masterpiece, highly detailed, expressive eyes',
      negative_prompt: 'lowres, bad anatomy, bad hands, blurry',
      steps: 20,
      cfg: 7.0,
      scheduler: 'dpm',
    },
    resolutions: [
      [512, 512],
      [512, 768],
      [768, 512],
      [768, 768],
    ],
  },
  {
    id: 'illustrious_v16_dmd2',
    name: 'Illustrious-XL v1.6 (DMD2)',
    description: 'High-speed SDXL distilled model with outstanding anatomy and aesthetic fidelity at 1024px.',
    run_on_cpu: false,
    is_sdxl: true,
    generation_size: 1024,
    defaults: {
      prompt: 'masterpiece, best quality, aesthetic anime key visual, dynamic angle, dramatic sunlight',
      negative_prompt: 'lowres, bad anatomy, deformed limbs',
      steps: 8,
      cfg: 2.5,
      scheduler: 'dpm',
    },
    resolutions: [
      [1024, 1024],
      [896, 1152],
      [1152, 896],
      [768, 1344],
    ],
  },
  {
    id: 'equinox_sdxl',
    name: 'Equinox SDXL Turbo',
    description: 'Photorealistic SDXL turbo engine with 1-step to 4-step ultra fast diffusion.',
    run_on_cpu: false,
    is_sdxl: true,
    generation_size: 1024,
    defaults: {
      prompt: 'photorealistic portrait of a female astronaut in detailed cyberpunk suit, octane render, 8k',
      negative_prompt: 'cartoon, low quality, watermark',
      steps: 6,
      cfg: 2.0,
      scheduler: 'euler_a',
    },
    resolutions: [
      [1024, 1024],
      [768, 1024],
      [1024, 768],
    ],
  },
];

/**
 * Endpoint URL builder
 */
export function getEndpointUrl(config: ConnectionConfig, type: 'control' | 'generation', endpoint: string): string {
  const port = type === 'control' ? config.controlPort : config.genPort;
  if (config.mode === 'direct') {
    return `http://${config.host}:${port}${endpoint}`;
  }
  return `/api/proxy${endpoint}?host=${encodeURIComponent(config.host)}&port=${encodeURIComponent(String(port))}`;
}

/**
 * Universal fetch to device or proxy
 */
export async function fetchDeviceApi(
  config: ConnectionConfig,
  type: 'control' | 'generation',
  endpoint: string,
  options: RequestInit & { timeout?: number } = {}
): Promise<Response> {
  const url = getEndpointUrl(config, type, endpoint);
  const port = type === 'control' ? config.controlPort : config.genPort;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeout || 10000);

  try {
    const res = await fetch(url, {
      ...options,
      signal: options.signal || controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'X-Host-Target': config.host,
        'X-Target-Port': String(port),
        ...(options.headers || {}),
      },
    });
    clearTimeout(timeoutId);
    return res;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

/**
 * Read SSE stream with progress and completion callbacks
 */
export async function streamGeneration(
  url: string,
  headers: Record<string, string>,
  payload: Record<string, any>,
  signal: AbortSignal,
  onProgress: (step: number, total: number, imageBase64?: string) => void,
  onComplete: (data: any) => void,
  initialTimeoutMs = 8000
): Promise<void> {
  const timeoutCtrl = new AbortController();
  const timeoutId = setTimeout(() => timeoutCtrl.abort(new Error('ConnectionTimeout')), initialTimeoutMs);

  const combinedSignal = (AbortSignal as any).any
    ? (AbortSignal as any).any([signal, timeoutCtrl.signal])
    : signal;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: JSON.stringify(payload),
      signal: combinedSignal,
    });
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Generation error HTTP ${response.status}: ${errText}`);
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const jsonData = await response.json();
    onComplete(jsonData);
    return;
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('ReadableStream not supported on this response');
  }

  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split(/(?:\r?\n){2}/);
      buffer = events.pop() || '';

      for (const raw of events) {
        if (!raw.trim()) continue;
        let eventType = 'message';
        let eventData = '';

        for (const line of raw.split(/\r?\n/)) {
          if (line.startsWith('event:')) {
            eventType = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            eventData += line.slice(5).trim();
          }
        }

        if (eventData) {
          try {
            const parsed = JSON.parse(eventData);
            if (eventType === 'progress' || parsed.type === 'progress') {
              onProgress(parsed.step, parsed.total_steps, parsed.image);
            } else if (eventType === 'complete' || parsed.type === 'complete' || parsed.image) {
              onComplete(parsed);
            }
          } catch {
            // ignore partial JSON parse failure
          }
        }
      }
    }
  } finally {
    reader.releaseLock?.();
  }
}

/**
 * Generates an SVG/Canvas simulation placeholder image if target device is not reachable
 */
export function generateSyntheticImage(
  prompt: string,
  modelName: string,
  seed: number,
  width: number,
  height: number,
  colorScheme: string
): string {
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(width, 1024);
  canvas.height = Math.min(height, 1024);
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  if (colorScheme === 'purple') {
    grad.addColorStop(0, '#1e1b4b');
    grad.addColorStop(0.5, '#4338ca');
    grad.addColorStop(1, '#a21caf');
  } else if (colorScheme === 'cyber') {
    grad.addColorStop(0, '#090d16');
    grad.addColorStop(0.5, '#0284c7');
    grad.addColorStop(1, '#059669');
  } else {
    grad.addColorStop(0, '#18181b');
    grad.addColorStop(0.5, '#3b82f6');
    grad.addColorStop(1, '#ec4899');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const pseudoRandom = (n: number) => Math.abs(Math.sin(seed * 9999 + n));
  for (let i = 0; i < 25; i++) {
    const x = pseudoRandom(i) * canvas.width;
    const y = pseudoRandom(i + 1) * canvas.height;
    const r = 20 + pseudoRandom(i + 2) * 120;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.05 + pseudoRandom(i + 3) * 0.15})`;
    ctx.fill();
  }

  ctx.save();
  ctx.strokeStyle = 'rgba(129, 140, 248, 0.4)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`✨ ${modelName}`, 32, 54);

  ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
  ctx.font = '16px monospace';
  ctx.fillText(`Seed: ${seed} · ${width}×${height}`, 32, 84);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.font = '14px sans-serif';
  const cleanPrompt = (prompt || '').slice(0, 60);
  ctx.fillText(`"${cleanPrompt}${prompt.length > 60 ? '...' : ''}"`, 32, canvas.height - 30);

  return canvas.toDataURL('image/jpeg', 0.9);
}

/**
 * Saves generation item into localStorage with automatic quota eviction
 */
export function persistGenerationItem(item: GenerationItem): void {
  if (typeof window === 'undefined') return;
  try {
    const existing: GenerationItem[] = JSON.parse(localStorage.getItem('ld_history') || '[]');
    const filtered = existing.filter((i) => i.id !== item.id);
    filtered.unshift(item);

    let maxItems = Math.min(filtered.length, 50);
    while (maxItems > 0) {
      try {
        localStorage.setItem('ld_history', JSON.stringify(filtered.slice(0, maxItems)));
        return;
      } catch {
        maxItems = Math.floor(maxItems / 2);
      }
    }
  } catch (e) {
    console.warn('Failed to save generation into localStorage:', e);
  }
}

/**
 * Sends generation to the server for on-disk persistence (image + JSON metadata in output/).
 */
export async function saveGenerationToServer(
  item: GenerationItem
): Promise<{ url: string; id: number; filename: string } | null> {
  try {
    const res = await fetch('/api/save-generation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: item.url,
        prompt: item.prompt,
        negative_prompt: item.negative_prompt,
        model_id: item.model_id,
        model_name: item.model_name,
        width: item.width,
        height: item.height,
        steps: item.steps,
        cfg: item.cfg,
        scheduler: item.scheduler,
        seed: item.seed,
        duration_ms: item.duration_ms,
        format: item.format,
        favorite: item.favorite,
      }),
    });
    if (!res.ok) {
      return null;
    }
    const data = await res.json();
    if (data && data.ok && data.url) {
      return { url: data.url, id: data.id, filename: data.filename };
    }
  } catch {}
  return null;
}

/**
 * Deletes a generation from server disk storage
 */
export async function deleteGenerationOnServer(id: number): Promise<boolean> {
  try {
    const res = await fetch(`/api/history/${id}`, { method: 'DELETE' });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Toggles favorite status on server disk storage
 */
export async function toggleFavoriteOnServer(id: number): Promise<boolean | null> {
  try {
    const res = await fetch(`/api/history/${id}/favorite`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      return Boolean(data.favorite);
    }
  } catch {}
  return null;
}

/**
 * Plays a subtle harmonic Web Audio chime when batch or queue completes
 */
export function playCompletionChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const freqs = [523.25, 659.25, 783.99]; // C5 - E5 - G5 chord
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.08);
      gain.gain.setValueAtTime(0.06, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.36);
    });
  } catch {}
}

/**
 * Loads history from localStorage
 */
export function loadPersistedHistory(): GenerationItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const existing = localStorage.getItem('ld_history');
    if (existing) {
      return JSON.parse(existing);
    }
  } catch {}
  return [];
}

/**
 * Fetches a paginated page of generations from the server (output/ on disk).
 */
export async function fetchHistoryPage(
  offset = 0,
  limit = 100
): Promise<{ items: GenerationItem[]; hasMore: boolean; count: number; outputDir?: string }> {
  try {
    const res = await fetch(`/api/history?limit=${limit}&offset=${offset}`);
    if (!res.ok) {
      throw new Error(`History HTTP ${res.status}`);
    }
    const data = await res.json();
    return {
      items: Array.isArray(data.items) ? data.items : [],
      hasMore: Boolean(data.hasMore),
      count: typeof data.count === 'number' ? data.count : 0,
      outputDir: data.outputDir,
    };
  } catch (err: any) {
    console.warn('[History] Failed to fetch page from server:', err.message);
    return { items: [], hasMore: false, count: 0 };
  }
}
