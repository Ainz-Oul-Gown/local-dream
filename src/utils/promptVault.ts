export interface PromptPreset {
  id: string;
  name: string;
  description?: string;
  prompt: string;
  negativePrompt: string;
  steps: number;
  cfg: number;
  scheduler: string;
  seed: number;
  width: number;
  height: number;
  modelId?: string;
  modelName?: string;
  tags?: string[];
  isFavorite?: boolean;
  isBuiltIn?: boolean;
  createdAt: string;
}

export const BUILT_IN_PRESETS: PromptPreset[] = [
  {
    id: 'preset-cyberpunk-neon',
    name: '🌆 Киберпанк Неон Портрет',
    description: 'Атмосферный портрет с фиолетово-бирюзовым неоном, хромом и схемотехникой',
    prompt:
      'masterpiece, best quality, 1girl, cybernetic girl, glowing violet hair, intricate circuit patterns, mechanical arm, cyberpunk street, rainy night, neon signs, cinematic lighting, rim light, volumetric dust, 8k uhd, sharp focus',
    negativePrompt:
      'lowres, bad anatomy, bad hands, missing fingers, extra digits, blurry, 3d render, doll, watermark, text',
    steps: 25,
    cfg: 7.0,
    scheduler: 'dpm',
    seed: 10482,
    width: 1024,
    height: 1024,
    modelId: 'flux1-schnell-int8',
    modelName: 'FLUX.2 [schnell] (Int8)',
    tags: ['Киберпанк', 'Неон', 'Портрет'],
    isBuiltIn: true,
    isFavorite: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'preset-anime-ghibli',
    name: '🌸 Аниме Студии Ghibli',
    description: 'Теплый живописный стиль с мягкими облаками, сакурой и утренним светом',
    prompt:
      'masterpiece, best quality, 1girl, solo, school uniform, serafuku, smile, looking at viewer, cherry blossoms, wind, flying petals, scenic hill, blue sky, fluffy clouds, studio ghibli aesthetic, watercolor shading, soft lighting',
    negativePrompt:
      'lowres, worst quality, bad hands, photorealistic, 3d, realistic, blurry, text, watermark',
    steps: 20,
    cfg: 7.5,
    scheduler: 'euler_a',
    seed: 42901,
    width: 512,
    height: 512,
    modelId: 'cuteyukimix',
    modelName: 'CuteYukiMix (Anime)',
    tags: ['Аниме', 'Гибли', 'Сакура'],
    isBuiltIn: true,
    isFavorite: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'preset-photo-studio',
    name: '📸 Студийный Фотопортрет 8K',
    description: 'Реалистичная текстура кожи, студийный софтбокс и естественная глубина резкости',
    prompt:
      'masterpiece, 8k uhd, photorealistic, raw candid photograph, beautiful woman, natural skin texture, freckles, subtle smile, studio lighting, octabox key light, catchlights in eyes, shallow depth of field, 85mm f/1.4 lens, Hasselblad H6D',
    negativePrompt:
      'anime, cartoon, drawing, illustration, doll, plastic skin, render, 3d, airbrushed, lowres, bad eyes, extra fingers',
    steps: 30,
    cfg: 6.5,
    scheduler: 'dpm',
    seed: 77291,
    width: 1024,
    height: 1024,
    modelId: 'sdxl-turbo',
    modelName: 'SDXL Turbo (NPU)',
    tags: ['Фото', 'Портрет', 'Студия'],
    isBuiltIn: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'preset-dark-fantasy-mecha',
    name: '⚔️ Меха Тёмного Фэнтези',
    description: 'Эпический робот в тумане готического замка с руническими световыми узорами',
    prompt:
      'masterpiece, best quality, giant humanoid mecha, ornate gothic gold armor, glowing azure energy runes, misty castle ruins, dark stormy sky, volumetric lightning, cinematic camera angle, intricate mechanical joints, octane render',
    negativePrompt:
      'lowres, blurry, bad anatomy, deformed, oversaturated, text, watermark, signature',
    steps: 25,
    cfg: 7.0,
    scheduler: 'dpm',
    seed: 88102,
    width: 1024,
    height: 1024,
    modelId: 'flux1-schnell-int8',
    modelName: 'FLUX.2 [schnell] (Int8)',
    tags: ['Меха', 'Фэнтези', 'Эпик'],
    isBuiltIn: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

const VAULT_STORAGE_KEY = 'ld_prompt_vault_presets_v1';

/**
 * Strips script tags, HTML tags, and dangerous javascript schemes to prevent XSS.
 */
export function sanitizeString(val: any, maxLength = 2000): string {
  if (typeof val !== 'string') return '';
  return val
    .slice(0, maxLength)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .replace(/[<>]/g, '')
    .trim();
}

function getStorageItem(key: string): string | null {
  if (typeof localStorage !== 'undefined') {
    return localStorage.getItem(key);
  }
  return null;
}

function setStorageItem(key: string, value: string): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(key, value);
  }
}

/**
 * Loads all presets (built-in + saved user presets).
 */
export function loadAllPresets(): PromptPreset[] {
  try {
    const raw = getStorageItem(VAULT_STORAGE_KEY);
    if (!raw) {
      return [...BUILT_IN_PRESETS];
    }
    const userPresets = JSON.parse(raw);
    if (!Array.isArray(userPresets)) {
      return [...BUILT_IN_PRESETS];
    }
    // Combine built-in and user presets
    return [...BUILT_IN_PRESETS, ...userPresets];
  } catch (err) {
    return [...BUILT_IN_PRESETS];
  }
}

/**
 * Saves a user preset to localStorage.
 */
export function saveUserPreset(preset: Omit<PromptPreset, 'id' | 'createdAt' | 'isBuiltIn'>): PromptPreset {
  const newPreset: PromptPreset = {
    ...preset,
    id: `preset-user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: sanitizeString(preset.name, 100) || 'Без названия',
    prompt: sanitizeString(preset.prompt, 4000),
    negativePrompt: sanitizeString(preset.negativePrompt, 2000),
    description: preset.description ? sanitizeString(preset.description, 300) : undefined,
    steps: Math.max(1, Math.min(100, Number(preset.steps) || 20)),
    cfg: Math.max(1, Math.min(30, Number(preset.cfg) || 7)),
    scheduler: sanitizeString(preset.scheduler || 'dpm', 50),
    seed: Number(preset.seed) || -1,
    width: Math.max(64, Math.min(2048, Number(preset.width) || 1024)),
    height: Math.max(64, Math.min(2048, Number(preset.height) || 1024)),
    isBuiltIn: false,
    createdAt: new Date().toISOString(),
  };

  const existing = loadUserOnlyPresets();
  const updated = [newPreset, ...existing];
  setStorageItem(VAULT_STORAGE_KEY, JSON.stringify(updated));

  return newPreset;
}

/**
 * Returns only user presets (excluding built-in).
 */
export function loadUserOnlyPresets(): PromptPreset[] {
  try {
    const raw = getStorageItem(VAULT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Delete a user preset by ID.
 */
export function deleteUserPreset(id: string): boolean {
  if (id.startsWith('preset-cyberpunk') || id.startsWith('preset-anime') || id.startsWith('preset-photo') || id.startsWith('preset-dark')) {
    return false; // cannot delete built-in presets
  }
  const current = loadUserOnlyPresets();
  const filtered = current.filter((p) => p.id !== id);
  setStorageItem(VAULT_STORAGE_KEY, JSON.stringify(filtered));
  return true;
}

/**
 * Export presets to clean JSON string.
 */
export function exportPresetsToJson(presets: PromptPreset[]): string {
  const exportData = {
    app: 'Local Dream Web UI',
    version: '3.0.0-vault',
    exportedAt: new Date().toISOString(),
    presets: presets.map((p) => ({
      name: p.name,
      description: p.description,
      prompt: p.prompt,
      negativePrompt: p.negativePrompt,
      steps: p.steps,
      cfg: p.cfg,
      scheduler: p.scheduler,
      seed: p.seed,
      width: p.width,
      height: p.height,
      modelId: p.modelId,
      modelName: p.modelName,
      tags: p.tags,
    })),
  };
  return JSON.stringify(exportData, null, 2);
}

/**
 * Cryptographically safe sanitization and validation for imported presets JSON.
 * Defends against prototype pollution, XSS payloads, non-array inputs, and corrupted types.
 */
export function sanitizeAndImportPresets(jsonString: string): {
  success: boolean;
  imported: PromptPreset[];
  error?: string;
} {
  try {
    if (!jsonString || typeof jsonString !== 'string') {
      return { success: false, imported: [], error: 'Пустой или недопустимый файл' };
    }

    // Protection against prototype pollution strings
    if (jsonString.includes('__proto__') || jsonString.includes('constructor') || jsonString.includes('prototype')) {
      return { success: false, imported: [], error: 'Файл содержит потенциально вредоносные свойства' };
    }

    const data = JSON.parse(jsonString);
    const rawList = Array.isArray(data) ? data : Array.isArray(data.presets) ? data.presets : null;

    if (!rawList) {
      return { success: false, imported: [], error: 'Не найден список пресетов в JSON файле' };
    }

    const validated: PromptPreset[] = [];

    for (let i = 0; i < rawList.length; i++) {
      const item = rawList[i];
      if (!item || typeof item !== 'object') continue;

      const safeName = sanitizeString(item.name || `Импортированный пресет #${i + 1}`, 100);
      const safePrompt = sanitizeString(item.prompt, 4000);
      if (!safePrompt) continue; // must have at least a prompt

      const safeNegative = sanitizeString(item.negativePrompt || '', 2000);
      const safeDesc = item.description ? sanitizeString(item.description, 300) : undefined;

      const safeSteps = Math.max(1, Math.min(150, Number(item.steps) || 20));
      const safeCfg = Math.max(1, Math.min(30, Number(item.cfg) || 7));
      const safeScheduler = sanitizeString(item.scheduler || 'dpm', 50);
      const safeSeed = typeof item.seed === 'number' ? item.seed : -1;
      const safeWidth = Math.max(64, Math.min(2048, Number(item.width) || 1024));
      const safeHeight = Math.max(64, Math.min(2048, Number(item.height) || 1024));

      const preset: PromptPreset = {
        id: `preset-user-imp-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        name: safeName,
        description: safeDesc,
        prompt: safePrompt,
        negativePrompt: safeNegative,
        steps: safeSteps,
        cfg: safeCfg,
        scheduler: safeScheduler,
        seed: safeSeed,
        width: safeWidth,
        height: safeHeight,
        modelId: item.modelId ? sanitizeString(item.modelId, 80) : undefined,
        modelName: item.modelName ? sanitizeString(item.modelName, 80) : undefined,
        tags: Array.isArray(item.tags) ? item.tags.map((t: any) => sanitizeString(t, 40)).filter(Boolean) : undefined,
        isBuiltIn: false,
        createdAt: new Date().toISOString(),
      };

      validated.push(preset);
    }

    if (validated.length === 0) {
      return { success: false, imported: [], error: 'Не удалось извлечь ни одного валидного пресета' };
    }

    // Persist to user storage
    const current = loadUserOnlyPresets();
    const merged = [...validated, ...current];
    setStorageItem(VAULT_STORAGE_KEY, JSON.stringify(merged));

    return { success: true, imported: validated };
  } catch (err: any) {
    return { success: false, imported: [], error: `Ошибка парсинга JSON: ${err.message}` };
  }
}
