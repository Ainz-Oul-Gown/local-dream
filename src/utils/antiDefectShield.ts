export interface ShieldLayer {
  id: string;
  name: string;
  icon: string;
  description: string;
  tags: string[];
}

export const SHIELD_LAYERS: ShieldLayer[] = [
  {
    id: 'anatomy',
    name: 'Анатомический щит',
    icon: '🖐️',
    description: 'Блокирует лишние пальцы, деформированные конечности и сломанную анатомию',
    tags: ['bad hands', 'extra fingers', 'missing fingers', 'malformed limbs', 'fused legs', 'bad anatomy'],
  },
  {
    id: 'quality',
    name: 'Анти-мыло и артефакты',
    icon: '🔍',
    description: 'Устраняет размытие, сжатие JPEG и общее падение резкости',
    tags: ['lowres', 'jpeg artifacts', 'blurry', 'bad proportions', 'worst quality'],
  },
  {
    id: 'text',
    name: 'Защита от текста',
    icon: '🔤',
    description: 'Предотвращает появление водяных знаков, логотипов и подписей',
    tags: ['watermark', 'signature', 'text', 'username', 'logo'],
  },
  {
    id: 'anti_3d',
    name: 'Анти-3D (для аниме)',
    icon: '🎨',
    description: 'Отсекает 3D-модели, кукольный пластик и нежелательный гиперреализм',
    tags: ['photorealistic', '3d render', 'doll', 'realism', '3d'],
  },
  {
    id: 'anti_anime',
    name: 'Анти-аниме (для фото)',
    icon: '📷',
    description: 'Отсекает мультяшность и 2D-рисунок для фотореалистичных моделей',
    tags: ['anime', 'cartoon', 'drawing', 'illustration', 'painting'],
  },
];

/**
 * Parses negative prompt string into array of normalized tags
 */
export function parseNegativeTags(negativePrompt: string): string[] {
  if (!negativePrompt || !negativePrompt.trim()) return [];
  return negativePrompt
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
}

/**
 * Checks if a shield layer is fully or mostly active (at least 50% tags present)
 */
export function isShieldLayerActive(negativePrompt: string, layerId: string): boolean {
  const layer = SHIELD_LAYERS.find((l) => l.id === layerId);
  if (!layer) return false;

  const currentTags = parseNegativeTags(negativePrompt).map((t) => t.toLowerCase());
  const matched = layer.tags.filter((tag) => currentTags.includes(tag.toLowerCase()));
  return matched.length >= Math.ceil(layer.tags.length * 0.5);
}

/**
 * Toggles a shield layer on or off in the negative prompt
 */
export function toggleShieldLayer(negativePrompt: string, layerId: string): string {
  const layer = SHIELD_LAYERS.find((l) => l.id === layerId);
  if (!layer) return negativePrompt;

  const currentTags = parseNegativeTags(negativePrompt);
  const layerTagSet = new Set(layer.tags.map((t) => t.toLowerCase()));

  const isActive = isShieldLayerActive(negativePrompt, layerId);

  if (isActive) {
    // Remove layer tags
    const filtered = currentTags.filter((t) => !layerTagSet.has(t.toLowerCase()));
    return filtered.join(', ');
  } else {
    // Add layer tags that are not yet in the prompt
    const lowerCurrentSet = new Set(currentTags.map((t) => t.toLowerCase()));
    const toAdd = layer.tags.filter((t) => !lowerCurrentSet.has(t.toLowerCase()));
    const result = [...currentTags, ...toAdd];
    return result.join(', ');
  }
}

/**
 * Count active shields
 */
export function getActiveShieldCount(negativePrompt: string): { active: number; total: number } {
  let active = 0;
  for (const layer of SHIELD_LAYERS) {
    if (isShieldLayerActive(negativePrompt, layer.id)) {
      active++;
    }
  }
  return { active, total: SHIELD_LAYERS.length };
}

/**
 * Apply full standard anime shield pack
 */
export function applyAnimeShieldPack(negativePrompt: string): string {
  let res = negativePrompt;
  const layersToEnable = ['anatomy', 'quality', 'text', 'anti_3d'];
  for (const lId of layersToEnable) {
    if (!isShieldLayerActive(res, lId)) {
      res = toggleShieldLayer(res, lId);
    }
  }
  return res;
}
