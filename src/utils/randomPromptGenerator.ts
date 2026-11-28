import danbooruTagsData from '../../server/danbooru_tags.json';
import {
  detectTagCategory,
  extractTagWeight,
  isClothingSubcategory,
  normalizeTagKey,
  splitPromptTags,
} from './promptCanonicalizer.ts';

export type RandomCharacterMode = 'oc_girl' | 'oc_boy' | 'danbooru_char' | 'scene_only';

export type RandomPromptSlot =
  | 'quality'
  | 'subject'
  | 'appearance'
  | 'clothing'
  | 'action_pose'
  | 'environment'
  | 'style_lighting';

export interface RandomGeneratorOptions {
  characterMode?: RandomCharacterMode;
  includeSpicy?: boolean;
  enabledSlots?: Partial<Record<RandomPromptSlot, boolean>>;
}

export interface GeneratedRandomPrompt {
  prompt: string;
  slots: Record<RandomPromptSlot, string[]>;
  totalPoolSize: number;
}

interface RawDanbooruEntry {
  name: string;
  category: number;
  post_count: number;
}

const JUNK_META_RE =
  /\b(commentary|request|bad id|bad pixiv|bad twitter|translated|translation|username|watermark|signature|dated|timestamp|comic|4koma|speech bubble|thought bubble|multiple views|reference sheet|character sheet|model sheet|bar censor|mosaic|censored|uncensored|parody|crossover|meme|tachi-e|inset|zoom layer|subtitles|caption|credits|trading card|album|cover|page|logo|web address|copyright|english text|japanese text|chinese text|sound effect|sfx|notice lines|emphasis lines|anger vein|sweatdrop|spoken|question mark|exclamation|simple background|white background|grey background|black background|transparent background|gradient background|two-tone background|polka dot background|striped background|heart background|border|white border|black border|outside border|letterbox|split screen|cropped|out of frame)\b/i;

const EXPLICIT_NSFW_RE =
  /\b(penis|pussy|anus|testicles|cum|ejaculation|sex|vaginal|anal|oral|fellatio|cunnilingus|paizuri|handjob|footjob|masturbation|fingering|groping|molestation|fucked|orgasm|ahegao|torogao|nipples|areola|cameltoe|nude|completely nude|topless|bottomless|no bra|no panties|no pants|underwear only|panties|bra|lingerie|thong|fundoshi|bondage|bdsm|bound|restrained|strangled|spanking|tentacle|futanari|incest|yuri|yaoi|hetero|threesome|orgy|peeing|blood|gore|guillotine|amputee|skindentation|upskirt|pantyshot|panty peek|panty pull|clothes lift|clothes pull|breast press|grabbing|breasts out|covered nipples|uncensored|erection|saliva|drooling|all fours|doggystyle|girl on top|straddling|spread legs)\b/i;

const SPICY_ALLOWED_RE =
  /\b(bikini|swimsuit|one-piece swimsuit|leotard|bodysuit|bunnysuit|reverse bunnysuit|playboy bunny|cleavage|sideboob|underboob|midriff|navel|bare shoulders|bare legs|bare back|thighs|thick thighs|thigh gap|zettai ryouiki|thigh strap|garter|corset|short shorts|miniskirt|microskirt|off shoulder|see-through|tight|skin tight|alluring|seductive)\b/i;

// Extract popular Danbooru tags from the 6,705-tag database
const rawTags: RawDanbooruEntry[] = Array.isArray(danbooruTagsData)
  ? (danbooruTagsData as RawDanbooruEntry[])
  : [];

const DANBOORU_CHARACTERS: string[] = [];
const DANBOORU_FRANCHISES: string[] = [];
const DANBOORU_ARTISTS: string[] = [];
const DANBOORU_GENERAL_SFW: string[] = [];
const DANBOORU_GENERAL_SPICY: string[] = [];

const DB_CLOTHING_TAGS: string[] = [];
const DB_APPEARANCE_TAGS: string[] = [];
const DB_POSE_TAGS: string[] = [];
const DB_ENVIRONMENT_TAGS: string[] = [];
const DB_STYLE_TAGS: string[] = [];

// Mutually exclusive / conflicting anatomy or count words to avoid adding as random bonus tags
const CONFLICT_BONUS_RE =
  /\b(\d+girl|\d+boy|multiple|solo|duo|trio|group|hair|eyes|pupils|breasts|chest|penis|pussy|anus|ass|butt|background|indoors|outdoors|standing|sitting|lying|kneeling|squatting|short|long|small|large|medium|huge|flat)\b/i;

for (const entry of rawTags) {
  if (!entry || !entry.name) continue;
  const clean = normalizeTagKey(entry.name);
  if (clean.length < 3 || JUNK_META_RE.test(clean)) continue;

  if (entry.category === 4) {
    DANBOORU_CHARACTERS.push(clean);
  } else if (entry.category === 3 && clean !== 'original') {
    DANBOORU_FRANCHISES.push(clean);
  } else if (entry.category === 1) {
    DANBOORU_ARTISTS.push(clean);
  } else if (entry.category === 0) {
    if (!EXPLICIT_NSFW_RE.test(clean)) {
      DANBOORU_GENERAL_SFW.push(clean);
      if (SPICY_ALLOWED_RE.test(clean)) {
        DANBOORU_GENERAL_SPICY.push(clean);
      }

      if (!CONFLICT_BONUS_RE.test(clean)) {
        const semCat = detectTagCategory(clean);
        if (semCat === 'appearance') {
          if (isClothingSubcategory(clean)) {
            DB_CLOTHING_TAGS.push(clean);
          } else {
            DB_APPEARANCE_TAGS.push(clean);
          }
        } else if (semCat === 'action_pose') {
          DB_POSE_TAGS.push(clean);
        } else if (semCat === 'environment') {
          DB_ENVIRONMENT_TAGS.push(clean);
        } else if (semCat === 'style_lighting') {
          DB_STYLE_TAGS.push(clean);
        }
      }
    }
  }
}

// Structured non-conflicting sub-pools built from top Danbooru tags
const HAIR_LENGTHS = [
  'long hair',
  'very long hair',
  'short hair',
  'medium hair',
  'floating hair',
];

const HAIR_STYLES = [
  'twintails',
  'low twintails',
  'short twintails',
  'ponytail',
  'side ponytail',
  'high ponytail',
  'braid',
  'single braid',
  'twin braids',
  'french braid',
  'crown braid',
  'bob cut',
  'hime cut',
  'pixie cut',
  'hair bun',
  'double bun',
  'braided bun',
  'half up',
  'two side up',
  'one side up',
  'wavy hair',
  'curly hair',
  'straight hair',
  'messy hair',
  'drill hair',
  'twin drills',
  'ringlets',
];

const HAIR_COLORS = [
  'silver hair',
  'white hair',
  'blue hair',
  'light blue hair',
  'dark blue hair',
  'aqua hair',
  'black hair',
  'blonde hair',
  'platinum blonde hair',
  'pink hair',
  'light purple hair',
  'purple hair',
  'red hair',
  'crimson hair',
  'brown hair',
  'light brown hair',
  'green hair',
  'orange hair',
  'grey hair',
  'multicolored hair',
  'gradient hair',
  'streaked hair',
  'two-tone hair',
];

const HAIR_BANGS_AND_ORNAMENTS = [
  'bangs',
  'blunt bangs',
  'swept bangs',
  'parted bangs',
  'crossed bangs',
  'asymmetrical bangs',
  'hair between eyes',
  'hair over one eye',
  'sidelocks',
  'ahoge',
  'hair intakes',
  'hair ribbon',
  'hair bow',
  'hair flower',
  'hair ornament',
  'hairpin',
  'hairclip',
  'hairband',
  'headband',
];

const EYE_COLORS = [
  'blue eyes',
  'aqua eyes',
  'red eyes',
  'crimson eyes',
  'green eyes',
  'emerald eyes',
  'yellow eyes',
  'golden eyes',
  'amber eyes',
  'purple eyes',
  'violet eyes',
  'pink eyes',
  'brown eyes',
  'grey eyes',
  'silver eyes',
  'orange eyes',
  'heterochromia',
  'glowing eyes',
];

const EYE_AND_BODY_FEATURES = [
  'long eyelashes',
  'bright pupils',
  'slit pupils',
  'symbol-shaped pupils',
  'pointy ears',
  'elf ears',
  'cat ears',
  'fox ears',
  'wolf ears',
  'rabbit ears',
  'animal ears',
  'horns',
  'demon horns',
  'dragon horns',
  'wings',
  'angel wings',
  'demon wings',
  'feathered wings',
  'halo',
  'tail',
  'fox tail',
  'cat tail',
  'demon tail',
  'fang',
  'fangs',
  'mole under eye',
  'freckles',
  'facial mark',
  'cybernetic arm',
  'mechanical arm',
];

const GIRL_ARCHETYPES = [
  '1girl, solo',
  '1girl, solo, magical girl',
  '1girl, solo, maid',
  '1girl, solo, miko',
  '1girl, solo, witch',
  '1girl, solo, cyborg, cybernetic girl',
  '1girl, solo, fox girl',
  '1girl, solo, cat girl',
  '1girl, solo, wolf girl',
  '1girl, solo, bunny girl',
  '1girl, solo, angel',
  '1girl, solo, demon girl',
  '1girl, solo, elf',
  '1girl, solo, dark knight, knight',
  '1girl, solo, samurai',
  '1girl, solo, ninja',
  '1girl, solo, princess, royalty',
  '1girl, solo, idol',
  '1girl, solo, mecha pilot',
  '1girl, solo, nun',
  '1girl, solo, shrine maiden',
  '1girl, solo, vampire',
];

const BOY_ARCHETYPES = [
  '1boy, solo, bishounen',
  '1boy, solo, dark knight, armor',
  '1boy, solo, samurai, katana',
  '1boy, solo, cyborg, cyberpunk',
  '1boy, solo, wizard, mage',
  '1boy, solo, demon, horns',
  '1boy, solo, ninja, shinobi',
  '1boy, solo, prince, formal clothes',
  '1boy, solo, mecha pilot',
  '1boy, solo, detective, trench coat',
];

const MAIN_OUTFITS_SFW = [
  'school uniform, serafuku, pleated skirt',
  'school uniform, blazer, pleated skirt, red necktie',
  'white dress, sundress, frilled dress',
  'black dress, gothic dress, lace trim, frills',
  'evening gown, elegant dress, bare shoulders',
  'hoodie, oversized hoodie, denim shorts',
  'leather jacket, open jacket, black shirt, miniskirt',
  'cyberpunk jacket, techwear, crop top, tight pants',
  'kimono, floral print, obi, sash, japanese clothes',
  'yukata, floral pattern, obi, japanese clothes',
  'qipao, chinese clothes, side slit, gold trim',
  'maid uniform, maid apron, white apron, frilled dress, headdress',
  'miko attire, hakama, red hakama, white kimono, japanese clothes',
  'ribbed sweater, turtleneck sweater, pleated miniskirt',
  'off-shoulder sweater, cardigan, short skirt',
  'military uniform, double-breasted jacket, epaulets, pleated skirt',
  'tailcoat, formal suit, vest, collared shirt, bowtie',
  'fantasy armor, plate armor, cape, pauldrons, gauntlets',
  'witch robe, witch hat, capelet, belt, buckle',
  'sleeveless blouse, collared shirt, high-waist skirt, suspenders',
  'sailor dress, white sailor collar, blue neckerchief',
  'winter coat, long coat, scarf, turtleneck',
  'casual outfit, cropped jacket, tank top, jeans',
];

const MAIN_OUTFITS_SPICY = [
  'black bodysuit, plugsuit, skin tight, glowing lines',
  'leotard, black leotard, highleg leotard, detached sleeves',
  'bunnysuit, playboy bunny, black leotard, collar, bowtie, wrist cuffs',
  'bikini, frilled bikini, pareo, sarong',
  'one-piece swimsuit, competition swimsuit, skin tight',
  'corset, gothic corset, off-shoulder blouse, microskirt, garter straps',
  'crop top, cleavage cutout, short shorts, navel, midriff',
  'halterneck dress, side slit, backless dress, bare back',
];

const LEGWEAR_POOL = [
  'black tights',
  'white tights',
  'tights',
  'black pantyhose',
  'pantyhose',
  'black thighhighs, zettai ryouiki',
  'white thighhighs, zettai ryouiki',
  'thighhighs, thigh strap',
  'striped thighhighs',
  'black kneehighs',
  'white kneehighs',
  'fishnet tights',
  'white socks, bobby socks',
  'black socks, anklets',
  'loose socks',
  'bare legs',
];

const FOOTWEAR_AND_ACCESSORIES = [
  'boots, combat boots',
  'knee-high boots, high-heel boots',
  'ankle boots',
  'high heels, pumps',
  'loafers, school shoes',
  'mary janes',
  'sneakers',
  'sandals, ribbon-trimmed sandals',
  'black gloves, fingerless gloves',
  'white gloves, elbow gloves',
  'choker, black choker',
  'ribbon, neck ribbon',
  'headphones, headset',
  'glasses, round eyewear',
  'sunglasses, eyewear on head',
  'goggles, goggles on head',
  'beret, hat',
  'earrings, jewelry, necklace',
  'detached sleeves, wide sleeves',
  'wrist cuffs, bracelets',
];

const CAMERA_FRAMING_POOL = [
  'cowboy shot',
  'upper body',
  'full body',
  'portrait, close-up',
  'three-quarter view, cowboy shot',
  'from behind, back view, looking back',
  'from side, profile',
  'from above, high angle',
  'from below, low angle',
  'dutch angle, dynamic angle',
  'pov, first-person view',
];

const POSTURE_AND_ACTION_POOL = [
  'standing, dynamic pose',
  'standing, hands on hips',
  'standing, crossed arms',
  'standing, arms behind back',
  'standing, one hand on hip, peace sign, v',
  'sitting, crossed legs',
  'sitting on chair, legs together',
  'sitting on ledge, dangling legs',
  'sitting, hugging knees',
  'kneeling, wariza',
  'leaning forward, hand on knee',
  'leaning against wall, relaxed pose',
  'walking, wind, hair blowing',
  'running, action pose, motion',
  'floating, levitating, weightless',
  'arms up, stretching',
  'reaching out, outstretched hand, foreshortening',
  'hand on own chest, gentle gesture',
  'hand on own cheek, head tilt',
  'adjusting hair, hand in hair',
  'holding katana, sword, ready stance',
  'holding umbrella, transparent umbrella',
  'holding book, open book, reading',
  'holding teacup, drinking tea',
  'holding lantern, glowing lantern',
  'holding staff, magic Circle',
  'holding bouquet, flowers',
];

const EXPRESSION_AND_GAZE_POOL = [
  'looking at viewer, smile, light blush',
  'looking at viewer, gentle smile, parted lips',
  'looking at viewer, confident smirk, grin',
  'looking at viewer, winking, one eye closed, happy',
  'looking at viewer, serious expression, determined',
  'looking at viewer, embarrassed, heavy blush, shy',
  'looking at viewer, expressionless, kuudere, calm',
  'looking at viewer, pout, slightly annoyed, blush',
  'looking away, sideways glance, melancholic',
  'looking up, amazed, parted lips, sparkling eyes',
  'over shoulder, looking at viewer, seductive smile',
  'closed eyes, serene smile, peaceful',
];

const SCENE_ENVIRONMENTS = [
  'outdoors, cyberpunk city, night street, neon signs, wet pavement, puddles, rain, reflection',
  'outdoors, japanese street, sunset, twilight, orange sky, power lines, warm glow',
  'outdoors, cherry blossoms, sakura tree, falling petals, spring, blue sky, clouds, park',
  'outdoors, starry sky, night sky, milky way, full moon, rooftop, city lights below, breeze',
  'outdoors, beach, ocean, turquoise sea, waves, seashore, summer, blue sky, cumulus clouds, horizon',
  'outdoors, ancient forest, woods, giant trees, sunbeams, dappled sunlight, moss, ferns, fireflies',
  'outdoors, shinto shrine, torii gate, stone lantern, stone stairs, autumn leaves, maple tree',
  'outdoors, snowing, winter street, snow, frost, warm streetlamp, night, breath vapor',
  'outdoors, flower field, meadow, blooming flowers, white lilies, wind, hills, dramatic clouds',
  'outdoors, fantasy castle, floating islands, ruins,stone arch, waterfalls, distant mountains',
  'outdoors, rainy alley, heavy rain, neon reflections, cybernetic city, fog, mist',
  'indoors, cozy bedroom, window, sunlight through curtains, bed, pillows, potted plant, bookshelf',
  'indoors, classroom, school desk, window, afternoon sunset, dust motes, blackboard',
  'indoors, vintage cafe, coffee shop, wooden table, warm lamp light, rainy window, bokeh city',
  'indoors, grand library, towering bookshelves, spiral staircase, stained glass window, magic books',
  'indoors, traditional japanese room, tatami, shoji screen, view of garden, bonsai, tea set',
  'indoors, gothic cathedral, stained glass, light rays, marble pillars, candles, rose petals',
  'indoors, high-tech laboratory, holographic monitors, glowing tubes, sci-fi corridor',
];

const LIGHTING_AND_STYLE_POOL = [
  'cinematic lighting, volumetric lighting, rim light, depth of field, bokeh',
  'dramatic lighting, backlighting, lens flare, bloom, atmospheric perspective',
  'soft lighting, ambient occlusion, ray tracing, subsurface scattering, vibrant colors',
  'neon glow, rim lighting, high contrast, chromatic aberration, cyberpunk aesthetic',
  'golden hour, warm sunlight, god rays, crepuscular rays, floating particles, dreamy',
  'moonlight, cool lighting, bioluminescence, glowing particles, ethereal atmosphere, sparkles',
  'anime key visual, makoto shinkai style, detailed background, crisp lineart, vivid lighting',
  'studio lighting, sharp focus, intricate details, fine details, smooth gradients, 8k uhd',
];

const QUALITY_POOL = [
  ['masterpiece', 'best quality', 'highres', 'ultra-detailed'],
  ['masterpiece', 'best quality', 'absurdres', 'highly detailed', 'sharp focus'],
  ['masterpiece', 'best quality', '8k uhd', 'extremely detailed', 'intricate details'],
];

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Picks a top popular tag from a filtered slice of Danbooru tags to inject authentic variety.
 */
function pickPopularDanbooruCharacter(): string[] {
  if (DANBOORU_CHARACTERS.length === 0) {
    return ['1girl', 'solo', 'hatsune miku', 'vocaloid'];
  }
  // Prefer top 400 most popular characters for high model recognition
  const poolSize = Math.min(400, DANBOORU_CHARACTERS.length);
  const rawChar = DANBOORU_CHARACTERS[Math.floor(Math.random() * poolSize)];
  const matchFranchise = rawChar.match(/^(.+?)\s*\(([^)]+)\)$/);
  if (matchFranchise) {
    return ['1girl', 'solo', matchFranchise[1].trim(), matchFranchise[2].trim()];
  }
  return ['1girl', 'solo', rawChar];
}

function splitCommaList(str: string): string[] {
  return str
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Generates a single slot's tags without contradictions.
 */
export function generateSlotTags(
  slot: RandomPromptSlot,
  options: RandomGeneratorOptions = {}
): string[] {
  const mode = options.characterMode || 'oc_girl';
  const spicy = Boolean(options.includeSpicy);

  switch (slot) {
    case 'quality':
      return ['masterpiece', 'best quality', pickRandom(['highres', 'absurdres', 'ultra-detailed', '8k uhd'])];

    case 'subject': {
      if (mode === 'scene_only') return [];
      if (mode === 'danbooru_char') {
        return pickPopularDanbooruCharacter();
      }
      if (mode === 'oc_boy') {
        return splitCommaList(pickRandom(BOY_ARCHETYPES));
      }
      return splitCommaList(pickRandom(GIRL_ARCHETYPES));
    }

    case 'appearance': {
      if (mode === 'scene_only') return [];
      if (mode === 'danbooru_char') {
        const bang = pickRandom(HAIR_BANGS_AND_ORNAMENTS);
        const eyeDetail = pickRandom(['detailed eyes', 'long eyelashes', 'bright pupils', 'sparkling eyes']);
        return [bang, eyeDetail];
      }

      const length =
        mode === 'oc_boy' ? pickRandom(['short hair', 'medium hair', 'messy hair']) : pickRandom(HAIR_LENGTHS);
      const style =
        mode === 'oc_boy'
          ? pickRandom(['spiky hair', 'parted bangs', 'swept bangs'])
          : pickRandom(HAIR_STYLES);
      const color = pickRandom(HAIR_COLORS);
      const eyes = pickRandom(EYE_COLORS);

      const result = [length, style, color, eyes];
      if (Math.random() < 0.45) {
        result.push(pickRandom(EYE_AND_BODY_FEATURES));
      }
      return Array.from(new Set(result));
    }

    case 'clothing': {
      if (mode === 'scene_only') return [];
      const outfitPool = spicy
        ? [...MAIN_OUTFITS_SFW, ...MAIN_OUTFITS_SPICY, ...MAIN_OUTFITS_SPICY]
        : MAIN_OUTFITS_SFW;
      const outfit = splitCommaList(pickRandom(outfitPool)).slice(0, 3);
      const legwear =
        mode === 'oc_boy'
          ? ['black pants']
          : splitCommaList(pickRandom(LEGWEAR_POOL)).slice(0, 2);
      const acc = splitCommaList(pickRandom(FOOTWEAR_AND_ACCESSORIES)).slice(0, 1);
      const bonusClothing =
        DB_CLOTHING_TAGS.length > 0 && Math.random() < 0.5
          ? [DB_CLOTHING_TAGS[Math.floor(Math.random() * Math.min(250, DB_CLOTHING_TAGS.length))]]
          : [];

      return Array.from(new Set([...outfit, ...legwear, ...acc, ...bonusClothing]));
    }

    case 'action_pose': {
      const framing = splitCommaList(pickRandom(CAMERA_FRAMING_POOL)).slice(0, 2);
      const action = splitCommaList(pickRandom(POSTURE_AND_ACTION_POOL)).slice(0, 2);
      const expr = splitCommaList(pickRandom(EXPRESSION_AND_GAZE_POOL)).slice(0, 2);
      return Array.from(new Set([...framing, ...action, ...expr]));
    }

    case 'environment': {
      const baseScene = splitCommaList(pickRandom(SCENE_ENVIRONMENTS)).slice(0, 5);
      const bonusEnv =
        DB_ENVIRONMENT_TAGS.length > 0 && Math.random() < 0.5
          ? [DB_ENVIRONMENT_TAGS[Math.floor(Math.random() * Math.min(220, DB_ENVIRONMENT_TAGS.length))]]
          : [];
      return Array.from(new Set([...baseScene, ...bonusEnv]));
    }

    case 'style_lighting': {
      return splitCommaList(pickRandom(LIGHTING_AND_STYLE_POOL)).slice(0, 3);
    }
  }
}

/**
 * Generates a complete, well-structured, canonical prompt from the 6,705-tag Danbooru database
 * covering Quality, Subject, Hair/Eyes, Outfit/Legwear, Pose/Framing/Expression, Background, and Lighting.
 */
export function generateStructuredRandomPrompt(
  options: RandomGeneratorOptions = {}
): GeneratedRandomPrompt {
  const enabled = {
    quality: options.enabledSlots?.quality ?? true,
    subject: options.enabledSlots?.subject ?? true,
    appearance: options.enabledSlots?.appearance ?? true,
    clothing: options.enabledSlots?.clothing ?? true,
    action_pose: options.enabledSlots?.action_pose ?? true,
    environment: options.enabledSlots?.environment ?? true,
    style_lighting: options.enabledSlots?.style_lighting ?? true,
  };

  const slots: Record<RandomPromptSlot, string[]> = {
    quality: enabled.quality ? generateSlotTags('quality', options) : [],
    subject: enabled.subject ? generateSlotTags('subject', options) : [],
    appearance: enabled.appearance ? generateSlotTags('appearance', options) : [],
    clothing: enabled.clothing ? generateSlotTags('clothing', options) : [],
    action_pose: enabled.action_pose ? generateSlotTags('action_pose', options) : [],
    environment: enabled.environment ? generateSlotTags('environment', options) : [],
    style_lighting: enabled.style_lighting ? generateSlotTags('style_lighting', options) : [],
  };

  const ordered = [
    ...slots.quality,
    ...slots.subject,
    ...slots.appearance,
    ...slots.clothing,
    ...slots.action_pose,
    ...slots.environment,
    ...slots.style_lighting,
  ];

  // Deduplicate while preserving canonical order
  const seen = new Set<string>();
  const finalTags: string[] = [];
  for (const t of ordered) {
    const k = normalizeTagKey(t);
    if (k && !seen.has(k)) {
      seen.add(k);
      finalTags.push(t);
    }
  }

  return {
    prompt: finalTags.join(', '),
    slots,
    totalPoolSize:
      DANBOORU_GENERAL_SFW.length +
      DANBOORU_CHARACTERS.length +
      DANBOORU_FRANCHISES.length +
      DANBOORU_ARTISTS.length,
  };
}

/**
 * Determines which generator slot an existing prompt tag belongs to so we can re-roll
 * a single slot (e.g. only Pose, only Background, or only Clothing) inside an existing prompt!
 */
export function classifyTagToGeneratorSlot(tagText: string): RandomPromptSlot {
  const { cleanName } = extractTagWeight(tagText);
  const cat = detectTagCategory(cleanName);

  switch (cat) {
    case 'quality_prefix':
    case 'quality_suffix':
      return 'quality';
    case 'subject':
      return 'subject';
    case 'appearance':
      return isClothingSubcategory(cleanName) ? 'clothing' : 'appearance';
    case 'action_pose':
      return 'action_pose';
    case 'environment':
      return 'environment';
    case 'style_lighting':
      return 'style_lighting';
    default:
      return 'appearance';
  }
}

/**
 * Re-rolls ONLY a single target slot (e.g. 'environment', 'action_pose', 'clothing', 'appearance', 'subject')
 * within an existing prompt while keeping all other user tags intact!
 */
export function rerollSingleSlotInPrompt(
  currentPrompt: string,
  targetSlot: RandomPromptSlot,
  options: RandomGeneratorOptions = {}
): { newPrompt: string; addedTags: string[] } {
  const existingRawTags = splitPromptTags(currentPrompt);
  const newSlotTags = generateSlotTags(targetSlot, options);

  if (existingRawTags.length === 0) {
    return { newPrompt: newSlotTags.join(', '), addedTags: newSlotTags };
  }

  // Bucket existing tags by slot
  const buckets: Record<RandomPromptSlot, string[]> = {
    quality: [],
    subject: [],
    appearance: [],
    clothing: [],
    action_pose: [],
    environment: [],
    style_lighting: [],
  };

  for (const raw of existingRawTags) {
    const slot = classifyTagToGeneratorSlot(raw);
    if (slot !== targetSlot) {
      buckets[slot].push(raw);
    }
  }

  buckets[targetSlot] = newSlotTags;

  const merged = [
    ...buckets.quality,
    ...buckets.subject,
    ...buckets.appearance,
    ...buckets.clothing,
    ...buckets.action_pose,
    ...buckets.environment,
    ...buckets.style_lighting,
  ];

  const seen = new Set<string>();
  const deduplicated: string[] = [];
  for (const t of merged) {
    const k = normalizeTagKey(t);
    if (k && !seen.has(k)) {
      seen.add(k);
      deduplicated.push(t);
    }
  }

  return {
    newPrompt: deduplicated.join(', '),
    addedTags: newSlotTags,
  };
}

/**
 * Returns database statistics for the UI badge.
 */
export function getDanbooruGeneratorStats(): {
  totalTags: number;
  charactersCount: number;
  franchisesCount: number;
  generalSfwCount: number;
} {
  return {
    totalTags: rawTags.length,
    charactersCount: DANBOORU_CHARACTERS.length,
    franchisesCount: DANBOORU_FRANCHISES.length,
    generalSfwCount: DANBOORU_GENERAL_SFW.length,
  };
}
