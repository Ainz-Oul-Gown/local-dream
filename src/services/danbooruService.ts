import { DanbooruTag } from '../types/index.ts';
import { containsCyrillic, searchRussianConcepts } from '../utils/ruDanbooruDictionary.ts';
import { detectTagCategory, registerKnownDanbooruTags } from '../utils/promptCanonicalizer.ts';
import { getCategoryBadge } from '../utils/tokenRibbonParser.ts';

// In-memory cache for fast repeated queries
const tagCache = new Map<string, DanbooruTag[]>();

/**
 * Local fallback dictionary structure.
 * Will be populated with local tags if the external Danbooru API is unreachable.
 */
const localFallbackDictionary: DanbooruTag[] = [
  // Core starter tags for graceful fallback
  { id: 1, name: '1girl', post_count: 5800000, category: 0 },
  { id: 2, name: 'solo', post_count: 5200000, category: 0 },
  { id: 3, name: 'long_hair', post_count: 3600000, category: 0 },
  { id: 4, name: 'looking_at_viewer', post_count: 3100000, category: 0 },
  { id: 5, name: 'smile', post_count: 2800000, category: 0 },
  { id: 6, name: 'short_hair', post_count: 2200000, category: 0 },
  { id: 7, name: 'blue_eyes', post_count: 2100000, category: 0 },
  { id: 8, name: 'blush', post_count: 1900000, category: 0 },
  { id: 9, name: 'masterpiece', post_count: 1500000, category: 5 },
  { id: 10, name: 'best_quality', post_count: 1400000, category: 5 },
  { id: 11, name: 'hatsune_miku', post_count: 120000, category: 4 },
  { id: 12, name: 'vocaloid', post_count: 210000, category: 3 },
  { id: 13, name: 'genshin_impact', post_count: 340000, category: 3 },
  { id: 14, name: 'cyberpunk', post_count: 45000, category: 0 },
  { id: 15, name: 'scenery', post_count: 670000, category: 0 },
];

/**
 * Fetch tag suggestions for a given search query.
 * 1. If query contains Cyrillic characters, returns immediate Russian-to-Danbooru concept mappings (0ms latency, zero API).
 * 2. Next queries backend local tags proxy (/api/tags/danbooru), with fallback to direct Danbooru API and local dictionary.
 */
export async function fetchDanbooruTags(
  query: string,
  limit = 15
): Promise<{ tags: DanbooruTag[]; source: 'api' | 'local' | 'ru_dict' }> {
  const trimmed = query.trim();
  if (!trimmed || trimmed.length < 2) {
    return { tags: [], source: 'api' };
  }

  // 1. Instant Russian -> Danbooru concept translation
  if (containsCyrillic(trimmed)) {
    const ruMatches = searchRussianConcepts(trimmed, limit);
    if (ruMatches.length > 0) {
      registerKnownDanbooruTags(ruMatches);
      return { tags: ruMatches, source: 'ru_dict' };
    }
  }

  const sanitized = trimmed.toLowerCase().replace(/\s+/g, '_');

  // Check cache
  if (tagCache.has(sanitized)) {
    return { tags: tagCache.get(sanitized)!, source: 'api' };
  }

  // 2. Try server local database proxy first (fastest, offline, 6705+ tags, no CORS issues)
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1500);

    const localProxyUrl = `/api/tags/danbooru?q=${encodeURIComponent(sanitized)}&limit=${limit}`;
    const proxyRes = await fetch(localProxyUrl, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (proxyRes.ok) {
      const data = await proxyRes.json();
      if (Array.isArray(data) && data.length > 0) {
        const mapped: DanbooruTag[] = data.map((item: any, idx: number) => ({
          id: item.id || idx + 1,
          name: item.name,
          post_count: item.post_count || 0,
          category: item.category ?? 0,
        }));
        registerKnownDanbooruTags(mapped);
        tagCache.set(sanitized, mapped);
        return { tags: mapped, source: 'local' };
      }
    }
  } catch (err) {
    // Ignore and proceed to external attempt
  }

  // 3. Try External Danbooru API
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);

    const url = `https://danbooru.donmai.us/tags.json?search[name_matches]=*${encodeURIComponent(sanitized)}*&search[order]=count&limit=${limit}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data)) {
        const mapped: DanbooruTag[] = data.map((item: any) => ({
          id: item.id || Math.random(),
          name: item.name,
          post_count: item.post_count || 0,
          category: item.category ?? 0,
        }));

        registerKnownDanbooruTags(mapped);
        tagCache.set(sanitized, mapped);
        return { tags: mapped, source: 'api' };
      }
    }
  } catch (err: any) {
    // External API failed (CORS, offline, timeout, or rate-limited)
  }

  // 4. Fallback to Local Dictionary
  const localMatches = localFallbackDictionary
    .filter((t) => t.name.toLowerCase().includes(sanitized))
    .sort((a, b) => b.post_count - a.post_count)
    .slice(0, limit);

  registerKnownDanbooruTags(localMatches);
  return { tags: localMatches, source: 'local' };
}

/**
 * Formats tag category to human readable label and color palette.
 * Uses unified semantic classification when tagName is provided so category=0 tags
 * show their exact type (Персонаж, Одежда, Внешность, Поза, Окружение, Свет/Стиль, Качество).
 */
export function getCategoryInfo(
  category: number,
  tagName?: string
): { label: string; bg: string; text: string; border: string } {
  if (category === 1) {
    return { label: 'Автор', bg: 'bg-rose-500/15', text: 'text-rose-300', border: 'border-rose-500/30' };
  }
  if (category === 3) {
    return { label: 'Франшиза', bg: 'bg-cyan-500/15', text: 'text-cyan-300', border: 'border-cyan-500/30' };
  }
  if (category === 4) {
    return { label: 'Персонаж', bg: 'bg-emerald-500/15', text: 'text-emerald-300', border: 'border-emerald-500/30' };
  }
  if (category === 5) {
    return { label: 'Качество', bg: 'bg-amber-500/15', text: 'text-amber-300', border: 'border-amber-500/30' };
  }

  if (tagName) {
    const semanticCat = detectTagCategory(tagName);
    const badge = getCategoryBadge(semanticCat, tagName);
    const parts = badge.color.split(' ');
    const text = parts.find((p) => p.startsWith('text-')) || 'text-indigo-300';
    const bg = parts.find((p) => p.startsWith('bg-')) || 'bg-indigo-500/15';
    const border = parts.find((p) => p.startsWith('border-')) || 'border-indigo-500/30';
    return {
      label: badge.label,
      bg,
      text,
      border,
    };
  }

  return { label: 'Общий', bg: 'bg-slate-700/30', text: 'text-slate-300', border: 'border-slate-600/40' };
}

/**
 * Format post count (e.g. 1.2M, 450k)
 */
export function formatPostCount(count: number): string {
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1)}M`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(0)}k`;
  }
  return String(count);
}
