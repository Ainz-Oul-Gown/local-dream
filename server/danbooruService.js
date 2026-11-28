import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// In-memory tags cache
let cachedTags = [];
const TAGS_FILE = path.join(__dirname, 'danbooru_tags.json');

// Essential default tags if file cannot be read
const CORE_TAGS = [
  { name: '1girl', category: 0, post_count: 5800000 },
  { name: 'solo', category: 0, post_count: 5200000 },
  { name: 'long_hair', category: 0, post_count: 3600000 },
  { name: 'looking_at_viewer', category: 0, post_count: 3100000 },
  { name: 'smile', category: 0, post_count: 2800000 },
  { name: 'short_hair', category: 0, post_count: 2200000 },
  { name: 'blue_eyes', category: 0, post_count: 2100000 },
  { name: 'blush', category: 0, post_count: 1900000 },
  { name: 'thighhighs', category: 0, post_count: 1566680 },
  { name: 'masterpiece', category: 5, post_count: 1500000 },
  { name: 'best_quality', category: 5, post_count: 1400000 },
  { name: 'thighs', category: 0, post_count: 858730 },
  { name: 'pantyhose', category: 0, post_count: 755120 },
  { name: 'black_thighhighs', category: 0, post_count: 519830 },
  { name: 'white_thighhighs', category: 0, post_count: 360602 },
  { name: 'black_pantyhose', category: 0, post_count: 306657 },
  { name: 'thigh_strap', category: 0, post_count: 259495 },
  { name: 'tights', category: 0, post_count: 250000 },
  { name: 'black_tights', category: 0, post_count: 180000 },
  { name: 'white_tights', category: 0, post_count: 90000 },
  { name: 'fishnet_tights', category: 0, post_count: 75000 },
  { name: 'torn_tights', category: 0, post_count: 65000 },
  { name: 'skin_tight', category: 0, post_count: 54084 },
  { name: 'tight_clothes', category: 0, post_count: 26318 },
  { name: 'tight_pants', category: 0, post_count: 10216 },
  { name: 'tight_shirt', category: 0, post_count: 4036 },
  { name: 'tight_dress', category: 0, post_count: 3367 },
  { name: 'tiger', category: 0, post_count: 25000 },
  { name: 'tie', category: 0, post_count: 95000 },
  { name: 'necktie', category: 0, post_count: 180000 },
  { name: 'bowtie', category: 0, post_count: 240000 },
  { name: 'hatsune_miku', category: 4, post_count: 120000 },
  { name: 'vocaloid', category: 3, post_count: 210000 },
  { name: 'genshin_impact', category: 3, post_count: 340000 },
  { name: 'cyberpunk', category: 0, post_count: 45000 },
  { name: 'scenery', category: 0, post_count: 670000 },
];

/**
 * Initializes and loads local tag database.
 */
export function initDanbooruDatabase() {
  try {
    if (fs.existsSync(TAGS_FILE)) {
      const content = fs.readFileSync(TAGS_FILE, 'utf8');
      cachedTags = JSON.parse(content);
      console.log(`[Danbooru] Loaded ${cachedTags.length} tags from local database`);
    } else {
      cachedTags = [...CORE_TAGS];
      console.log(`[Danbooru] Loaded ${cachedTags.length} core tags`);
    }
  } catch (err) {
    console.error('[Danbooru] Failed to load tags file, using core tags:', err.message);
    cachedTags = [...CORE_TAGS];
  }
}

// Initial load
initDanbooruDatabase();

/**
 * Performs fast search over local tags with relevance ranking.
 * Rank 1: Prefix match (name.startsWith(q))
 * Rank 2: Word boundary match (name.includes('_' + q))
 * Rank 3: Infix substring match (name.includes(q))
 * Within each rank, sorted by post_count descending.
 */
export function searchLocalTags(query, limit = 15) {
  if (!query) return [];
  const q = String(query).toLowerCase().trim().replace(/\s+/g, '_');
  if (q.length === 0) return [];

  const prefixMatches = [];
  const wordMatches = [];
  const otherMatches = [];

  for (const tag of cachedTags) {
    const name = tag.name.toLowerCase();
    if (name.startsWith(q)) {
      prefixMatches.push(tag);
    } else if (name.includes('_' + q)) {
      wordMatches.push(tag);
    } else if (name.includes(q)) {
      otherMatches.push(tag);
    }
  }

  prefixMatches.sort((a, b) => (b.post_count || 0) - (a.post_count || 0));
  wordMatches.sort((a, b) => (b.post_count || 0) - (a.post_count || 0));
  otherMatches.sort((a, b) => (b.post_count || 0) - (a.post_count || 0));

  const results = [...prefixMatches, ...wordMatches, ...otherMatches].slice(0, limit);
  return results;
}

/**
 * Robust tag resolver:
 * 1. Prepares local results immediately (0ms latency, 100% offline).
 * 2. Attempts upstream fetch with a strict 1200ms timeout.
 * 3. If upstream fails (RKN block, DNS timeout, Cloudflare 403/502), NEVER fails with 502;
 *    gracefully returns local results with HTTP 200.
 */
export async function getDanbooruTags(query, limit = 15) {
  const localResults = searchLocalTags(query, limit);

  // If query is empty or local results are strong, attempt upstream with short timeout
  const q = String(query || '').toLowerCase().trim().replace(/\s+/g, '_');
  if (!q) return [];

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1200);

    const danbooruUrl = `https://danbooru.donmai.us/tags.json?search[name_matches]=*${encodeURIComponent(q)}*&search[order]=count&limit=${limit}`;
    const response = await fetch(danbooruUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'LocalDreamWebUI/3.0.0 (Windows NT 10.0; Win64; x64)',
        'Accept': 'application/json',
      },
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        // Tag with source indicator
        return data.map(item => ({
          ...item,
          _source: 'online',
        }));
      }
    }
  } catch (err) {
    // Upstream failure is completely normal when offline, behind ISP block (RKN), or Cloudflare blocked.
    // Silently fall back to local offline database with zero errors.
  }

  // Graceful offline fallback
  return localResults.map(item => ({
    ...item,
    _source: 'local',
  }));
}
