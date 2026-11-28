import danbooruTagsData from '../../server/danbooru_tags.json';
import { RU_DANBOORU_ENTRIES } from './ruDanbooruDictionary.ts';

export type TagCategory =
  | 'quality_prefix'
  | 'subject'
  | 'appearance'
  | 'action_pose'
  | 'environment'
  | 'style_lighting'
  | 'quality_suffix'
  | 'general';

export interface ParsedTag {
  raw: string;
  cleanName: string;
  weight: number;
  category: TagCategory;
  isMatrix?: boolean;
}

const QUALITY_PREFIX_KEYWORDS = new Set([
  'masterpiece',
  'best quality',
  'ultra-detailed',
  'highly detailed',
  'highres',
  'absurdres',
  '8k',
  '8k uhd',
  '4k',
  'top quality',
  'great quality',
  'high quality',
  'flawless',
  'extremely detailed',
  'great composition',
  'masterwork',
  'official art',
  'incredibly absurdres',
  'huge filesize',
  'raw photo',
]);

const QUALITY_SUFFIX_KEYWORDS = new Set([
  'sharp focus',
  'intricate details',
  'intricate',
  'ray tracing',
  'ambient occlusion',
  'subsurface scattering',
  'physically based rendering',
  'dof',
  'smooth gradients',
  'fine details',
]);

const SUBJECT_KEYWORDS = new Set([
  '1girl',
  'solo',
  '1boy',
  '2girls',
  'multiple girls',
  'multiple boys',
  'girl',
  'boy',
  'catgirl',
  'foxgirl',
  'wolfgirl',
  'cyborg',
  'android',
  'cybernetic girl',
  'mecha pilot',
  'dark knight',
  'robot',
  'mecha',
  'angel',
  'demon',
  'fairy',
  'elf',
  'chibi',
  'loli',
  'shota',
  'maid',
  'miko',
  'nun',
  'witch',
  'magical girl',
  'virtual youtuber',
  'horse girl',
  'fox girl',
  'cat girl',
  'bunny girl',
  'demon girl',
  'monster girl',
  'playboy bunny',
  'no humans',
  'solo focus',
  'male focus',
  'female focus',
  '1other',
  'child',
  'siblings',
  'sisters',
  'couple',
  'furry',
  'trap',
  'futanari',
  'bara',
]);

const ACTION_POSE_KEYWORDS = new Set([
  'standing',
  'sitting',
  'looking at viewer',
  'looking away',
  'looking back',
  'looking up',
  'looking down',
  'looking to the side',
  'smile',
  'smiling',
  'blush',
  'blushing',
  'from behind',
  'back view',
  'from below',
  'from above',
  'from side',
  'straight-on',
  'face-to-face',
  'profile',
  'hands on hips',
  'hand on own hip',
  'arms up',
  'arm up',
  'hands up',
  'hand up',
  'walking',
  'running',
  'floating',
  'lying',
  'kneeling',
  'squatting',
  'leaning',
  'leaning forward',
  'holding',
  'crossing arms',
  'crossed arms',
  'arms behind back',
  'arms behind head',
  'open mouth',
  'closed mouth',
  'parted lips',
  'closed eyes',
  'one eye closed',
  'winking',
  'grin',
  'crying',
  'tears',
  'teardrop',
  'sweat',
  'sweatdrop',
  'embarrassed',
  'happy',
  'expressionless',
  'furrowed brow',
  'raised eyebrow',
  'trembling',
  'portrait',
  'upper body',
  'full body',
  'lower body',
  'cowboy shot',
  'close-up',
  'dynamic pose',
  'poses',
  'pov',
  'on back',
  'on stomach',
  'on side',
  'on bed',
  'all fours',
  'wariza',
  'seiza',
  'spread legs',
  'crossed legs',
  'leg up',
  'legs up',
  'knee up',
  'knees up',
  'bent over',
  'straddling',
  'outstretched arm',
  'outstretched arms',
  'own hands together',
  'clenched hand',
  'clenched teeth',
  'upper teeth only',
  'tongue out',
  'index finger raised',
  'v',
  'peace sign',
  'hug',
  'kiss',
  'sleeping',
  'eating',
  'drinking',
  'wading',
  'Upskirt'.toLowerCase(),
  'pantyshot',
  'panty peek',
  'panty pull',
  'clothes lift',
  'lifting own clothes',
  'clothes pull',
  'breast press',
  'arm support',
  'hand on own chest',
  'covering privates',
  'covering face',
  'covered face',
  'two-handed',
  'left-handed',
  'applying lotion',
  'applying pedicure',
]);

const ENVIRONMENT_KEYWORDS = new Set([
  'rain',
  'raining',
  'heavy rain',
  'city',
  'cyberpunk city',
  'night city',
  'alley',
  'street',
  'night street',
  'indoors',
  'outdoors',
  'room',
  'bedroom',
  'window',
  'rooftop',
  'forest',
  'nature',
  'sky',
  'night sky',
  'starry sky',
  'blue sky',
  'clouds',
  'cloud',
  'scenery',
  'landscape',
  'ocean',
  'sea',
  'beach',
  'cherry blossoms',
  'snow',
  'neon signs',
  'ruins',
  'castle',
  'dungeon',
  'night',
  'day',
  'sunset',
  'moon',
  'crescent',
  'sun',
  'cyberpunk',
  'science fiction',
  'simple background',
  'white background',
  'black background',
  'grey background',
  'blue background',
  'pink background',
  'yellow background',
  'red background',
  'gradient background',
  'transparent background',
  'blurry background',
]);

const STYLE_LIGHTING_KEYWORDS = new Set([
  'cinematic lighting',
  'volumetric lighting',
  'rim light',
  'rim lighting',
  'neon glow',
  'soft lighting',
  'dramatic lighting',
  'studio lighting',
  'ambient light',
  'backlighting',
  'octane render',
  'unreal engine 5',
  'anime style',
  'anime key visual',
  'studio ghibli',
  'makoto shinkai',
  'cyberpunk aesthetic',
  'concept art',
  'depth of field',
  'photorealistic',
  'oil painting',
  'watercolor',
  'monochrome',
  'greyscale',
  'sketch',
  'comic',
  'blurry',
  'sparkle',
  'colorful',
  'spot color',
  'gradient text',
  'cyber sigilism',
  'dunhuang style',
  'alphes (style)',
  '1990s (style)',
]);

const APPEARANCE_KEYWORDS = new Set([
  'tights',
  'black tights',
  'white tights',
  'fishnet tights',
  'torn tights',
  'pantyhose',
  'black pantyhose',
  'thighhighs',
  'black thighhighs',
  'white thighhighs',
  'single thighhigh',
  'kneehighs',
  'socks',
  'white socks',
  'black socks',
  'zettai ryouiki',
  'thigh strap',
  'thighlet',
  'asymmetrical legwear',
  'toeless legwear',
  'mismatched legwear',
  'uneven legwear',
  'skirt',
  'pleated skirt',
  'miniskirt',
  'overskirt',
  'dress',
  'white dress',
  'black dress',
  'nightgown',
  'school uniform',
  'serafuku',
  'hoodie',
  'jacket',
  'leather jacket',
  'sweater',
  'cardigan',
  'blazer',
  'vest',
  'black vest',
  'shirt',
  'undershirt',
  'crop top',
  'tank top',
  'turtleneck',
  'halterneck',
  'camisole',
  'bikini',
  'one-piece swimsuit',
  'leotard',
  'black leotard',
  'strapless leotard',
  'highleg leotard',
  'reverse bunnysuit',
  'spacesuit',
  'gloves',
  'wristband',
  'wrist cuffs',
  'armband',
  'boots',
  'high heels',
  'sandals',
  'sneakers',
  'loafers',
  'choker',
  'necktie',
  'red necktie',
  'black necktie',
  'blue necktie',
  'bowtie',
  'tie',
  'neckerchief',
  'red neckerchief',
  'ascot',
  'scarf',
  'obi',
  'sash',
  'belt',
  'black belt',
  'suspenders',
  'apron',
  'white apron',
  'maid apron',
  'cloak',
  'coattails',
  'gradient sarong',
  'pants',
  'black pants',
  'shorts',
  'black shorts',
  'short shorts',
  'denim',
  'underwear',
  'panties',
  'white panties',
  'black panties',
  'panty straps',
  'bra',
  'black bra',
  'no bra',
  'no panties',
  'no pants',
  'underwear only',
  'nude',
  'completely nude',
  'topless female',
  'bottomless',
  'partially undressed',
  'open clothes',
  'tight clothes',
  'see-through clothes',
  'torn clothes',
  'striped clothes',
  'plaid clothes',
  'japanese clothes',
  'chinese clothes',
  'formal clothes',
  'casual',
  'cosplay',
  'crossdressing',
  'crossdressing (mtf)',
  'alternate costume',
  'official alternate costume',
  'kimono',
  'qipao',
  'long sleeves',
  'detached sleeves',
  'puffy sleeves',
  'wide sleeves',
  'frilled sleeves',
  'juliet sleeves',
  'white sleeves',
  'black sleeves',
  'sleeves rolled up',
  'sleeveless',
  'strapless',
  'off shoulder',
  'clothing cutout',
  'cleavage cutout',
  'frills',
  'fur trim',
  'buttons',
  'pocket',
  'tassel',
  'o-ring',
  'spikes',
  'long hair',
  'short hair',
  'twintails',
  'twin drills',
  'ponytail',
  'braid',
  'bangs',
  'blunt ends',
  'ahoge',
  'sidelocks',
  'bob cut',
  'double bun',
  'two side up',
  'one side up',
  'blue hair',
  'white hair',
  'black hair',
  'pink hair',
  'silver hair',
  'blonde hair',
  'orange hair',
  'purple hair',
  'blue eyes',
  'red eyes',
  'green eyes',
  'glowing eyes',
  'heterochromia',
  'bright pupils',
  'white pupils',
  'slit pupils',
  'symbol-shaped pupils',
  'colored sclera',
  'eyeball',
  'one-eyed',
  'eyelashes',
  'v-shaped eyebrows',
  'thick eyebrows',
  'tsurime',
  'tareme',
  'cat ears',
  'animal ears',
  'fox ears',
  'rabbit ears',
  'animal ear fluff',
  'ear covers',
  'horns',
  'wings',
  'angel wings',
  'tail',
  'halo',
  'fins',
  'tentacles',
  'claws',
  'fang',
  'fangs',
  'teeth',
  'tongue',
  'lips',
  'dot nose',
  'facial mark',
  'facepaint',
  'makeup',
  'scar',
  'scar on face',
  'mole',
  'mole under eye',
  'mole under mouth',
  'tattoo',
  'oripathy lesion (arknights)',
  'tan',
  'wet',
  'blood',
  'saliva',
  'drooling',
  'Censored'.toLowerCase(),
  'uncensored',
  'cybernetic arm',
  'mechanical arm',
  'mechabare',
  'breasts',
  'large breasts',
  'medium breasts',
  'small breasts',
  'huge breasts',
  'flat chest',
  'alternate breast size (larger)',
  'cleavage',
  'sideboob',
  'underboob',
  'breasts out',
  'nipples',
  'covered nipples',
  'areola slip',
  'pectorals',
  'navel',
  'covered navel',
  'midriff',
  'stomach',
  'abs',
  'groin',
  'cameltoe',
  'ass',
  'ass visible through thighs',
  'thighs',
  'thick thighs',
  'thigh gap',
  'skindentation',
  'legs',
  'bare legs',
  'feet',
  'barefoot',
  'soles',
  'toes',
  'bare shoulders',
  'bare arms',
  'armpits',
  'back',
  'cropped torso',
  'fingernails',
  'nail polish',
  'black nails',
  'red nails',
  'blue nails',
  'pink nails',
  'muscular',
  'muscular male',
  'toned',
  'curvy',
  'veins',
  'exposed bone',
  'exposed muscle',
  'exposed fat',
  'exposed gusset',
  'faceless',
  'shaded face',
  'androgynous',
  'aged down',
  'genderswap',
  'genderswap (mtf)',
  'glasses',
  'sunglasses',
  'round eyewear',
  'eyewear on head',
  'goggles',
  'eyepatch',
  'mask',
  'veil',
  'headphones',
  'headgear',
  'headband',
  'beret',
  'helmet',
  'crown',
  'tiara',
  'hood',
  'hood up',
  'hood down',
  'hairpin',
  'parallel hairclips',
  'scrunchie',
  'jewelry',
  'earrings',
  'single earring',
  'ear piercing',
  'face piercing',
  'piercing',
  'bracelet',
  'ring',
  'brooch',
  'gem',
  'chain',
  'bag',
  'backpack',
  'bandages',
]);

/**
 * Normalize tag name for consistent dictionary lookup (lowercase, spaces instead of underscores).
 */
export function normalizeTagKey(tagText: string): string {
  return tagText
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * O(1) map of Danbooru raw numeric categories from server/danbooru_tags.json (6,705+ tags)
 * plus any tags dynamically fetched from Danbooru API at runtime:
 * 0 = General, 1 = Artist, 3 = Copyright, 4 = Character, 5 = Meta
 */
const DANBOORU_RAW_CATEGORY_MAP = new Map<string, number>();

function registerTagInRawMap(name: string, category: number) {
  const key = normalizeTagKey(name);
  if (!key) return;
  DANBOORU_RAW_CATEGORY_MAP.set(key, category);

  // For character/copyright/artist tags with franchise qualifier e.g. "artoria pendragon (fate)"
  // also index the base name if not already occupied by a general tag
  if (category === 4 || category === 3 || category === 1) {
    const stripped = key.replace(/\s*\([^)]+\)\s*$/, '').trim();
    if (stripped && stripped.length >= 3 && !DANBOORU_RAW_CATEGORY_MAP.has(stripped)) {
      DANBOORU_RAW_CATEGORY_MAP.set(stripped, category);
    }
  }
}

// Seed from local 6,705 Danbooru tags database
if (Array.isArray(danbooruTagsData)) {
  for (const item of danbooruTagsData as Array<{ name: string; category: number }>) {
    if (item && item.name) {
      registerTagInRawMap(item.name, item.category ?? 0);
    }
  }
}

/**
 * Allows runtime registration of tags fetched from Danbooru API or local proxy.
 */
export function registerKnownDanbooruTags(tags: Array<{ name: string; category: number }>): void {
  if (!Array.isArray(tags)) return;
  for (const t of tags) {
    if (t && t.name) {
      registerTagInRawMap(t.name, t.category ?? 0);
    }
  }
}

/**
 * Returns the raw Danbooru numeric category (0, 1, 3, 4, 5) if known in the database.
 */
export function getDanbooruRawCategory(tagText: string): number | undefined {
  const { cleanName } = extractTagWeight(tagText);
  const norm = normalizeTagKey(cleanName);
  return DANBOORU_RAW_CATEGORY_MAP.get(norm);
}

/**
 * Build O(1) exact semantic lookup map from curated sets and Russian concept dictionary.
 */
const EXACT_SEMANTIC_MAP = new Map<string, TagCategory>();

for (const k of QUALITY_PREFIX_KEYWORDS) EXACT_SEMANTIC_MAP.set(normalizeTagKey(k), 'quality_prefix');
for (const k of QUALITY_SUFFIX_KEYWORDS) EXACT_SEMANTIC_MAP.set(normalizeTagKey(k), 'quality_suffix');
for (const k of SUBJECT_KEYWORDS) EXACT_SEMANTIC_MAP.set(normalizeTagKey(k), 'subject');
for (const k of APPEARANCE_KEYWORDS) EXACT_SEMANTIC_MAP.set(normalizeTagKey(k), 'appearance');
for (const k of ACTION_POSE_KEYWORDS) EXACT_SEMANTIC_MAP.set(normalizeTagKey(k), 'action_pose');
for (const k of ENVIRONMENT_KEYWORDS) EXACT_SEMANTIC_MAP.set(normalizeTagKey(k), 'environment');
for (const k of STYLE_LIGHTING_KEYWORDS) EXACT_SEMANTIC_MAP.set(normalizeTagKey(k), 'style_lighting');

// Also index Russian dictionary concepts (both English tags and Russian keywords)
for (const entry of RU_DANBOORU_ENTRIES) {
  const enKey = normalizeTagKey(entry.tag);
  if (entry.category === 5) {
    if (!EXACT_SEMANTIC_MAP.has(enKey)) EXACT_SEMANTIC_MAP.set(enKey, 'quality_prefix');
  } else if (entry.category === 4) {
    if (!EXACT_SEMANTIC_MAP.has(enKey)) EXACT_SEMANTIC_MAP.set(enKey, 'subject');
  } else if (entry.category === 3 && enKey !== 'studio ghibli') {
    if (!EXACT_SEMANTIC_MAP.has(enKey)) EXACT_SEMANTIC_MAP.set(enKey, 'subject');
  } else if (entry.category === 1) {
    if (!EXACT_SEMANTIC_MAP.has(enKey)) EXACT_SEMANTIC_MAP.set(enKey, 'style_lighting');
  }
}

// Comprehensive semantic regexes covering 100% of Danbooru general tags + Russian input
const ENVIRONMENT_BG_RE =
  /\b(background|scenery|landscape|cityscape|seascape|skyscape|indoors|outdoors|outside|inside|interior|exterior)\b/i;

const QUALITY_META_RE =
  /masterpiece|best quality|great quality|good quality|high quality|top quality|ultra-detailed|highly detailed|extremely detailed|intricate|fine details|sharp focus|highres|absurdres|huge filesize|\b(8k|4k|uhd|hd)\b|raw photo|flawless|masterwork|award-winning|official|commission|request|commentary|translated|translation|bad id|pixiv|twitter|patreon|danbooru|weibo|fanbox|fantia|skeb|source|sample|censored|uncensored|mosaic|bar censor|light censor|steam censor|censoring|novelty censor|parody|crossover|meme|tachi-e|reference sheet|character sheet|model sheet|turnaround|expression sheet|multiple views|zoom layer|inset|copyright|web address|username|watermark|signature|dated|timestamp|logo|cover|gameplay|interface|screenshot|screencap|subtitles|caption|credits|trading card|draw this in your style challenge/i;

const STYLE_LIGHTING_RE =
  /light|lighting|backlight|rim light|sidelight|underlight|spotlight|sunlight|moonlight|starlight|firelight|candlelight|neon|glow|bioluminescen|luminescen|shining|shiny|glossy|reflective|reflection|refraction|caustics|lens flare|bloom|god rays|crepuscular|volumetric|ray tracing|global illumination|ambient occlusion|subsurface scattering|shadow|dappled|shaded|shading|cel shading|flat color|spot color|limited palette|pale color|pastel|vibrant|vivid|saturated|desaturated|muted|monochrome|greyscale|grayscale|sepia|duotone|black and white|contrast|chiaroscuro|silhouette|iridescent|holographic|metallic|chrome|vaporwave|synthwave|retrowave|outrun|lo-fi|gothic|baroque|rococo|art nouveau|art deco|impressionis|expressionis|surrealis|cubism|minimalis|pop art|pixel art|voxel|low poly|isometric|vector|lineart|line art|lineless|outline|sketch|doodle|rough|draft|inking|crosshatching|stippling|watercolor|oil painting|acrylic|gouache|charcoal|graphite|colored pencil|calligraphy|sumi-e|ukiyo-e|woodblock|collage|stained glass|graffiti|airbrush|digital art|\bcg\b|\b3d\b|render|octane|unreal|blender|photorealistic|realistic|hyperrealistic|semi-realistic|stylized|anime|manga|manhwa|manhua|webtoon|cartoon|comic|super deformed|key visual|concept art|illustration|splash art|coloring|artstyle|\(style\)|style|1980s|1990s|2000s|1970s|80s|90s|retro|vintage|studio ghibli|makoto shinkai|blur|bokeh|tilt-shift|depth of field|\bdof\b|focus|vignette|chromatic aberration|film grain|noise|halftone|screentone|dithering|scanlines|glitch|\bvhs\b|\bcrt\b|fisheye|anaglyph|double exposure|long exposure|border|frame|letterbox|pillarbox|split screen|panels|4koma|speech bubble|thought bubble|sound effect|\bsfx\b|english text|japanese text|chinese text|gradient text|kanji|kana|romaji|motion lines|speed lines|emphasis lines|notice lines|sparkle|glitter|shimmer|twinkle|\(symbol\)|musical note|sweatdrop|anger vein|spoken|aura|particles|embers|confetti|polaroid|dslr|35mm|50mm|85mm|wide angle|telephoto|macro|\bhdr\b|exposure|overexposed|underexposed|color grading|\blut\b|cinematic|dramatic|ethereal|dreamy|surreal|atmospheric|moody|aesthetic|vibe|colorful|sigilism/i;

const SUBJECT_RE =
  /\b(\d+\+?(girl|boy|guy|man|woman|men|women|female|male|lady|person|people|child|kid|baby|loli|shota|milf|other)s?|multiple (girls|boys|others)|solo|duo|group|couple|siblings|sisters|brothers|twins|mother|father|parent|family|wife|husband|bride|groom|maid|butler|miko|nun|witch|wizard|mage|knight|dark knight|warrior|samurai|ninja|shinobi|soldier|military|police|officer|detective|doctor|nurse|teacher|student|schoolgirl|idol|singer|musician|dancer|athlete|cheerleader|waitress|bartender|chef|cook|pirate|cowboy|cowgirl|royalty|princess|prince|queen|king|emperor|empress|goddess|god|deity|angel|demon|devil|succubus|incubus|vampire|zombie|ghost|spirit|phantom|skeleton|monster|creature|dragon|goblin|orc|slime|alien|mutant|cyborg|cybernetic girl|android|robot|mecha|mecha pilot|automaton|puppet|magical girl|virtual youtuber|vtuber|vocaloid|furry|kemonomimi|horse girl|cat girl|fox girl|wolf girl|dog girl|bunny girl|rabbit girl|demon girl|monster girl|dragon girl|catgirl|foxgirl|wolfgirl|playboy bunny|harpy|lamia|arachne|mermaid|centaur|minotaur|fairy|pixie|elf|dark elf|dwarf|giant|chibi|no humans|solo focus|male focus|female focus|other focus|character|protagonist|trainer|pilot|swordsman|archer|gunner|healer|priest|priestess|monk|paladin|assassin|thief|rogue|bard|necromancer|summoner|scientist|hacker|gamer|streamer|futanari|trap|crossdresser|gyaru|bishoujo|bishounen|bara|sensei|senpai|kouhai|tsundere|yandere|kuudere|clone|dual persona|personification|animification|gijinka|child)\b/i;

const ACTION_POSE_RE =
  /\b(standing|sitting|lying|kneeling|squatting|crouching|leaning|slouching|bending|bent over|arching|stretching|reaching|pointing|waving|salute|saluting|bowing|curtsy|nodding|tilting|head tilt|turning|looking|staring|glancing|peeking|glaring|gazing|watching|eye contact|wink|winking|blinking|closed eyes|one eye closed|half-closed|narrowed eyes|wide-eyed|rolling eyes|cross-eyed|empty eyes|crazy eyes|crying|tears|teardrop|tearing up|sobbing|weeping|smiling|smile|grin|grinning|smirk|smirking|laughing|giggling|chuckling|chuckle|snickering|frown|frowning|scowl|scowling|pout|pouting|glare|angry|anger|rage|furious|annoyed|disgusted|sad|depressed|lonely|bored|tired|exhausted|sleepy|yawning|sleeping|asleep|waking up|surprised|shocked|startled|amazed|scared|afraid|fear|terrified|panic|nervous|worried|sweat|sweating|embarrassed|shy|bashful|blush|blushing|nosebleed|flustered|confused|thinking|pondering|daydreaming|serious|determined|confident|proud|smug|seductive|flirting|teasing|playful|naughty|innocent|happy|joy|excited|cheerful|ecstatic|pleasure|orgasm|ahegao|torogao|fucked silly|drunk|dizzy|fainting|unconscious|injured|wounded|bleeding|screaming|shouting|yelling|calling out|talking|speaking|chatting|whispering|singing|humming|whistling|sighing|panting|heavy breathing|breathing|gasp|gasping|coughing|sneezing|eating|chewing|biting|licking|sucking|kiss|kissing|blowing|drinking|sipping|swallowing|spitting|drooling|smoking|open mouth|closed mouth|parted lips|puckered lips|bitten lip|wavy mouth|dot mouth|triangle mouth|cat mouth|chestnut mouth|split mouth|sideways mouth|clenched teeth|gritted teeth|upper teeth|tongue out|uvula|walking|running|jogging|sprinting|dashing|jumping|leaping|hopping|skipping|dancing|spinning|twirling|falling|floating|levitating|flying|gliding|soaring|diving|swimming|wading|surfing|skating|skiing|riding|driving|cycling|climbing|crawling|all fours|prostrate|dogeza|seiza|wariza|indian style|lotus position|fetal position|on back|on stomach|on side|on bed|on floor|on ground|on chair|on couch|on sofa|on table|on desk|on bench|on knees|on tiptoes|straddling|mounted|piggyback|princess carry|carrying|lifting|holding|grabbing|grasping|clutching|gripping|squeezing|pinching|poking|touching|caressing|stroking|petting|patting|headpat|rubbing|massaging|scratching|tickling|hugging|hug|embrace|embracing|cuddling|snuggling|spooning|handholding|holding hands|high five|fist bump|handshake|arm around|arms around|linked arms|crossed arms|arms behind|arms at sides|arms up|arm up|hands up|hand up|outstretched|reaching out|hands on|hand on|hand in|hands in|hands together|own hands|clenched|fist|punch|punching|slap|slapping|kick|kicking|fighting|combat|battle|attacking|defending|blocking|dodging|aiming|shooting|firing|slashing|stabbing|thrusting|throwing|catching|casting|summoning|praying|meditating|reading|writing|drawing|painting|typing|playing|gaming|cooking|baking|cleaning|sweeping|washing|bathing|showering|drying|brushing|combing|dressing|undressing|changing clothes|clothes lift|clothes pull|panty pull|skirt lift|dress lift|shirt lift|bra lift|adjusting|unbuttoning|unzipping|tying|untying|wrapping|folding|opening|closing|listening|smelling|pose|poses|stance|peace sign|v sign|\bv\b|thumbs up|thumbs down|ok sign|finger gun|middle finger|pointing at|shushing|finger to|double v|heart hands|claw pose|paw pose|zombie pose|t-pose|split|splits|high kick|leg up|legs up|knee up|knees up|crossed legs|spread legs|knees together|knees apart|pigeon-toed|tiptoes|arched back|head back|head down|looking at|looking away|looking back|looking up|looking down|looking to|sideways glance|over shoulder|from behind|back view|from side|profile|from above|high angle|bird's-eye|from below|low angle|worm's-eye|dutch angle|tilted frame|straight-on|face-to-face|\bpov\b|first-person|portrait|close-up|headshot|bust shot|upper body|cowboy shot|three-quarter|full body|lower body|wide shot|long shot|establishing shot|panoramic|foreshortening|perspective|cropped|out of frame|facing|turned|upside-down|contrapposto|expressionless|furrowed brow|raised eyebrow|trembling|shivering|twitching|covering|covered|index finger|raised|breast press|arm support|head rest|chin rest|cheek bulge|upskirt|pantyshot|panty peek|doggystyle|girl on top|missionary|cowgirl position|reverse cowgirl|sex|vaginal|anal|oral|fellatio|cunnilingus|paizuri|handjob|footjob|masturbation|fingering|groping|bondage|bdsm|bound|restrained|tied up|strangled|spanking|threesome|orgy|yuri|yaoi|hetero|incest|ejaculation|facial|two-handed|left-handed|applying)\b|(:\)|:\(|:d|:p|:o|:3|:<|:>|;d|;\)|>_<|> <|\^_\^|\^ \^|\^\^|@_@|@ @|x_x|o_o|u_u|t_t|\?|\!|\.\.\.)/i;

const APPEARANCE_RE =
  /hair|bangs|twintails|ponytail|braid|bun\b|ahoge|sidelocks|ringlets|afro|dreadlocks|mohawk|bob cut|pixie cut|hime cut|undercut|crew cut|bowl cut|mullet|pompadour|updo|half up|two side up|one side up|low tied|multi-tied|drill|blunt ends|antenna|ornament|hairband|hairpin|hairclip|bobbles|scrunchie|headband|headgear|headpiece|headdress|headset|headphones|earphones|earmuffs|ear covers|helmet|crown|tiara|diadem|halo|horn|horns|antlers|ears|piercing|earring|eyewear|glasses|sunglasses|goggles|monocle|eyepatch|blindfold|mask|veil|hood|hat\b|cap\b|beret|beanie|fedora|visor|bandana|kerchief|headscarf|hijab|turban|habit|mitre|bonnet|coif|eye|eyes|pupil|sclera|heterochromia|eyelash|eyebrow|eyeshadow|eyeliner|mascara|makeup|lipstick|lip gloss|lips|mouth|teeth|tooth|fang|tusk|tongue|saliva|drool|freckle|mole|scar|tattoo|lesion|birthmark|facial mark|facepaint|beard|mustache|stubble|sideburns|wrinkle|dimple|nose|cheek|chin|jaw|forehead|face|faceless|tsurime|tareme|sanpaku|neck|throat|collarbone|clavicle|shoulder|arm\b|arms\b|prosthe|hand\b|hands\b|finger|nail|claw|thumb|wrist|elbow|armpit|chest|breast|boob|bosom|bust|cleavage|sideboob|underboob|pectoral|nipple|areola|torso|stomach|belly|abdomen|\babs\b|midriff|navel|waist|hip|hips|pelvis|groin|crotch|pubic|ass\b|butt|back\b|spine|leg\b|legs\b|thigh|knee|calf|calves|shin|ankle|feet|foot|barefoot|sole|toe|hoof|hooves|paw|paws|wing|wings|tail|feather|scale|fur\b|furry|fluff|fin|fins|tentacle|skin|tan|sunburn|pale|wet|oily|muscular|toned|plump|curvy|chubby|skinny|slender|tall|short|petite|body|physique|figure|anatom|vein|blood|cum|penis|pussy|anus|testicle|erection|cameltoe|skindentation|genderswap|aged down|aged up|androgynous|mechabare|exposed|gusset|cloth|outfit|attire|garb|costume|cosplay|crossdress|casual|formal|uniform|serafuku|sailor|swimwear|swimsuit|bikini|rash guard|wetsuit|lingerie|underwear|panties|panty|bra\b|bandeau|pasties|thong|g-string|fundoshi|boxers|briefs|bloomers|buruma|leotard|bodysuit|catsuit|plugsuit|divesuit|jumpsuit|overalls|dungarees|romper|unitard|bunnysuit|spacesuit|corset|bustier|girdle|garter|strap|suspenders|braces|belt|buckle|sash|\bobi\b|cummerbund|apron|tabard|cape|cloak|mantle|poncho|shawl|stole|scarf|muffler|neckerchief|ascot|necktie|tie\b|bowtie|ribbon|bow\b|choker|collar|necklace|pendant|locket|amulet|talisman|chain|beads|rosary|pearl|brooch|pin\b|badge|button|zipper|lace|frill|ruffle|pleat|trim|embroidery|print|pattern|plaid|tartan|checkered|striped|stripes|polka dot|floral|argyle|camo|tie-dye|see-through|transparent|translucent|sheer|mesh|fishnet|torn|ripped|tattered|damaged|stained|dirty|tight|loose|baggy|oversized|sleeveless|strapless|backless|bottomless|topless|pantless|shirtless|nude|naked|undressed|cutout|vent|slit|highleg|lowleg|cropped|crop top|tube top|tank top|camisole|halter|off-shoulder|one-shoulder|turtleneck|v-neck|neckline|collared|lapel|sleeve|hoodie|sweatshirt|sweater|pullover|cardigan|jumper|jersey|vest|waistcoat|jacket|coat|parka|windbreaker|blazer|suit|tuxedo|haori|happi|hanten|kimono|yukata|furisode|hakama|kosode|tasuki|sarashi|qipao|cheongsam|hanfu|ao dai|hanbok|dirndl|sari|sarong|toga|tunic|robe|cassock|armor|armour|chainmail|gauntlet|pauldron|greave|cuirass|breastplate|shirt|blouse|tee\b|top\b|undershirt|dress|gown|sundress|pinafore|nightgown|skirt|miniskirt|microskirt|overskirt|petticoat|crinoline|pants|trousers|jeans|denim|slacks|leggings|sweatpants|shorts|culottes|tights|pantyhose|stockings|thighhigh|kneehigh|legwear|sock|tabi|leg warmers|zettai ryouiki|thighlet|glove|mitten|wristband|cuff|armband|armlet|bracelet|bangle|watch|ring\b|rings\b|anklet|shoe|boot|heel|stiletto|pumps|mary janes|loafer|oxford|moccasin|sneaker|sandal|flip-flop|slipper|geta|zori|waraji|uwabaki|clog|crocs|flats|wedge|skates|bandage|bandaid|plaster|eyepatch|bag|handbag|purse|backpack|rucksack|randoseru|satchel|briefcase|suitcase|pouch|pocket|holster|scabbard|sheath|quiver|wallet|jewelry|jewel|gem|diamond|ruby|sapphire|emerald|crystal|gold|silver|handcuffs|shackles|gag|leash|tassel|spike|o-ring|bell/i;

const ENVIRONMENT_PROPS_RE =
  /room|bedroom|bathroom|kitchen|classroom|hallway|corridor|office|library|laboratory|hospital|clinic|infirmary|prison|jail|cell|dungeon|basement|attic|garage|warehouse|factory|workshop|studio|gym|shower|bath|onsen|hot spring|pool|waterpark|sauna|spa|cafe|bakery|restaurant|bar\b|pub\b|tavern|inn|hotel|casino|club|theater|cinema|museum|gallery|mall|shop|store|supermarket|bookstore|pharmacy|bank|station|subway|airport|harbor|port|dock|pier|lighthouse|bridge|tunnel|overpass|underpass|road|street|alley|sidewalk|pavement|crosswalk|intersection|highway|path|trail|track|railroad|railway|train|bus|car\b|truck|van\b|taxi|vehicle|motorcycle|scooter|bicycle|bike|skateboard|carriage|cart|wagon|boat|ship|yacht|canoe|kayak|raft|watercraft|submarine|airplane|aircraft|jet|helicopter|airship|blimp|spaceship|spacecraft|ufo|rocket|satellite|cockpit|cabin|deck|balcony|terrace|veranda|porch|patio|courtyard|garden|yard|park|playground|zoo|aquarium|greenhouse|farm|ranch|field|meadow|pasture|prairie|grassland|savanna|steppe|tundra|desert|oasis|canyon|gorge|valley|ravine|cliff|ledge|rock|boulder|stone|pebble|gravel|sand|dirt|mud|soil|clay|dust|ash|mountain|peak|summit|hill|slope|volcano|crater|cave|cavern|grotto|mine|ruins|castle|palace|mansion|manor|villa|house|cottage|hut|shack|tent|camp|bonfire|campfire|tower|skyscraper|building|rooftop|roof|chimney|wall|fence|gate|arch|pillar|column|statue|monument|fountain|well|bench|lamp|streetlamp|traffic light|sign|billboard|banner|flag|pennant|torii|shrine|temple|church|cathedral|chapel|mosque|pagoda|altar|grave|cemetery|tomb|crypt|coffin|forest|woods|jungle|rainforest|bamboo|grove|orchard|tree|branch|trunk|stump|log|root|vine|ivy|moss|fern|bush|shrub|hedge|grass|lawn|weed|reed|flower|rose|lily|tulip|sunflower|daisy|dandelion|lotus|hibiscus|orchid|iris|violet|lavender|hydrangea|camellia|peony|chrysanthemum|cosmos|morning glory|blossom|sakura|maple|leaf|leaves|petal|bouquet|wreath|garland|plant|cactus|mushroom|fungi|nature|world|planet|earth|globe|space|universe|galaxy|nebula|star|constellation|meteor|comet|asteroid|moon|crescent|eclipse|sun|sunrise|dawn|morning|\bday\b|daytime|noon|afternoon|dusk|twilight|sunset|evening|night|midnight|sky|overcast|cloud|fog|mist|haze|smog|smoke|steam|vapor|rain|drizzle|storm|thunder|lightning|rainbow|aurora|wind|breeze|gale|tornado|typhoon|hurricane|blizzard|snow|icicle|frost|hail|sleet|water|droplet|splash|ripple|wave|tide|surf|foam|bubble|underwater|ocean|sea|bay|lagoon|reef|island|coast|shore|beach|sandbar|dune|river|stream|creek|brook|canal|channel|waterfall|cascade|lake|pond|puddle|swamp|marsh|bog|fire|flame|blaze|inferno|ember|spark|explosion|blast|lava|magma|cyberpunk|steampunk|dieselpunk|biopunk|solarpunk|post-apocalyptic|dystopian|utopian|fantasy|sci-fi|science fiction|futuristic|modern|historical|medieval|victorian|ancient|western|oriental|japanese|chinese|tropical|urban|rural|suburban|industrial|furniture|bed|mattress|pillow|cushion|blanket|quilt|duvet|futon|hammock|couch|sofa|armchair|chair|stool|throne|wheelchair|table|desk|kotatsu|counter|shelf|bookshelf|bookcase|cabinet|cupboard|wardrobe|closet|dresser|nightstand|drawer|mirror|clock|painting|tapestry|rug|carpet|mat|tatami|curtain|drapes|blinds|shutter|shoji|fusuma|byoubu|door|window|ceiling|chandelier|lantern|flashlight|torch|candle|lightbulb|fireplace|hearth|stove|oven|microwave|refrigerator|fridge|sink|faucet|bathtub|toilet|washing machine|vacuum|broom|mop|bucket|trash|television|\btv\b|monitor|screen|computer|\bpc\b|laptop|keyboard|mouse|printer|phone|smartphone|cellphone|telephone|tablet|camera|projector|radio|speaker|microphone|turntable|console|controller|gamepad|joystick|arcade|vending machine|fan|air conditioner|heater|radiator|umbrella|parasol|cane|walking stick|staff|wand|scepter|rod|net|lasso|whip|weapon|sword|katana|wakizashi|tanto|nodachi|tachi|claymore|broadsword|rapier|sabre|scimitar|dagger|knife|blade|axe|hatchet|tomahawk|halberd|glaive|naginata|spear|lance|pike|polearm|javelin|trident|harpoon|scythe|sickle|kama|hammer|mallet|mace|flail|club|bat|crowbar|pipe|tonfa|nunchaku|shuriken|kunai|chakram|boomerang|crossbow|arrow|gun|firearm|handgun|pistol|revolver|rifle|shotgun|machine gun|minigun|cannon|artillery|mortar|launcher|flamethrower|laser|blaster|turret|grenade|bomb|dynamite|missile|torpedo|nuke|ammo|ammunition|bullet|shell|cartridge|magazine|shield|barricade|instrument|piano|organ|accordion|guitar|ukulele|banjo|mandolin|lute|harp|lyre|shamisen|koto|biwa|violin|fiddle|viola|cello|flute|piccolo|recorder|ocarina|shakuhachi|clarinet|oboe|bassoon|saxophone|trumpet|trombone|tuba|bugle|harmonica|bagpipes|drum|taiko|tambourine|cymbal|gong|xylophone|marimba|chime|maracas|food|meal|dish|breakfast|lunch|dinner|snack|dessert|sweet|candy|lollipop|chocolate|caramel|marshmallow|gum|jelly|jam|honey|syrup|sugar|salt|spice|sauce|ketchup|mustard|mayonnaise|vinegar|butter|cheese|cream|yogurt|milk|ice cream|popsicle|sundae|parfait|pudding|custard|flan|cake|cupcake|muffin|shortcake|pancake|waffle|crepe|pie|tart|pastry|croissant|donut|doughnut|churro|eclair|macaron|cookie|biscuit|cracker|pretzel|chips|popcorn|nut|bread|toast|sandwich|burger|hamburger|hot dog|taco|burrito|pizza|pasta|spaghetti|noodle|ramen|udon|soba|yakisoba|rice|onigiri|sushi|sashimi|bento|curry|stew|soup|salad|steak|meat|beef|pork|bacon|ham|sausage|chicken|turkey|duck|seafood|shrimp|prawn|lobster|crab|octopus|squid|takoyaki|okonomiyaki|taiyaki|dango|mochi|manju|senbei|pocky|egg|omelet|tofu|vegetable|potato|fries|carrot|onion|garlic|tomato|cucumber|lettuce|cabbage|spinach|broccoli|corn|pea|bean|pepper|chili|pumpkin|squash|eggplant|radish|daikon|turnip|bamboo shoot|seaweed|nori|fruit|apple|orange|lemon|lime|grapefruit|banana|grape|strawberry|raspberry|blueberry|blackberry|cherry|cherries|peach|plum|apricot|pear|mango|pineapple|watermelon|melon|kiwi|pomegranate|fig|coconut|avocado|olive|drink|beverage|tea|boba|coffee|espresso|latte|cocoa|juice|lemonade|soda|cola|smoothie|milkshake|alcohol|beer|wine|champagne|sake|whiskey|vodka|rum|gin|cocktail|martini|cup|mug|teacup|glass|pitcher|jug|teapot|kettle|thermos|bottle|can\b|jar|straw|plate|bowl|tray|platter|saucer|coaster|chopsticks|fork|spoon|spork|ladle|spatula|whisk|tongs|pot|pan|skillet|wok|cauldron|grill|napkin|tablecloth|book|notebook|diary|journal|sketchbook|newspaper|novel|textbook|dictionary|bible|grimoire|scroll|paper|sheet|note|tarot|mahjong|chess|shogi|dice|puzzle|toy|plush|teddy|doll|figurine|yo-yo|kite|balloon|fireworks|sparkler|glowstick|ball|volleyball|basketball|soccer|football|baseball|tennis|golf|bowling|billiard|racket|trophy|medal|pen\b|pencil|crayon|marker|highlighter|brush|paintbrush|ink|palette|easel|canvas|chalk|blackboard|chalkboard|whiteboard|eraser|ruler|scissors|glue|tape|stapler|paperclip|folder|binder|clipboard|calculator|compass|magnifying glass|telescope|microscope|binoculars|hourglass|stopwatch|timer|thermometer|syringe|scalpel|stethoscope|potion|vial|flask|beaker|test tube|crystal ball|ofuda|omamori|ema|suzu|gohei|cross|crucifix|pentagram|hexagram|magic circle|spell|magic|fireball|energy|electricity|treasure|chest|key|lock|padlock|rope|wire|cable|gear|cog|spring|screw|bolt|wrench|pliers|screwdriver|shovel|spade|pickaxe|hoe|rake|watering can|hose|ladder|cone|signpost|mailbox|hydrant|dumpster|christmas|santa|halloween|jack-o|valentine|easter|new year|birthday|wedding|festival|matsuri|tanabata|hanami|towel|soap|sponge|toothbrush|comb|razor|perfume|cosmetics|compact|tissue|handkerchief|folding fan|uchiwa|sensu|chochin|wind chime|furin|zabuton|noren|daruma|maneki-neko|koinobori|kadomatsu|shimenawa|gift|present|box|package|letter|envelope|money|coin|cash|credit card|ticket|heart|animal|cat\b|dog\b|fox\b|wolf\b|rabbit\b|bunny\b|horse\b|bird\b|crow\b|raven\b|owl\b|eagle\b|dove\b|bat\b|snake\b|frog\b|fish\b|shark\b|whale\b|dolphin\b|butterfly\b|bee\b|spider\b|insect\b|bug\b|bear\b|lion\b|tiger\b|deer\b|sheep\b|goat\b|pig\b|cow\b|monkey\b|mouse\b|rat\b|squirrel\b|hamster\b|panda\b|penguin\b/i;

export function detectTagCategory(tagText: string): TagCategory {
  const norm = normalizeTagKey(tagText);
  if (!norm) return 'general';

  // Matrix bracket e.g. [black tights | white tights]
  if (norm.startsWith('[') && norm.includes('|')) {
    return 'general';
  }

  // 1. Exact curated priority sets (Quality, Subject, Appearance, Pose, Environment, Style)
  const exactMatch = EXACT_SEMANTIC_MAP.get(norm);
  if (exactMatch) {
    return exactMatch;
  }

  // 2. Official Danbooru database category lookup (6,705+ local tags & runtime API tags)
  const rawDanbooruCat = DANBOORU_RAW_CATEGORY_MAP.get(norm);
  if (rawDanbooruCat === 4 || rawDanbooruCat === 3) {
    // 4 = Character (e.g. hatsune miku), 3 = Copyright/Franchise (e.g. genshin impact)
    return 'subject';
  }
  if (rawDanbooruCat === 1) {
    // 1 = Artist (e.g. wlop, makoto shinkai)
    return 'style_lighting';
  }
  if (rawDanbooruCat === 5) {
    // 5 = Meta / Quality (e.g. highres, absurdres, official art)
    return 'quality_prefix';
  }

  // 3. Explicit "* background" / indoor / outdoor environment tags first
  if (ENVIRONMENT_BG_RE.test(norm)) {
    return 'environment';
  }

  // 4. Heuristics for Subject / Character count & archetypes
  if (SUBJECT_RE.test(norm)) {
    return 'subject';
  }

  // 5. Heuristics for Action, Pose, Expression & Camera Angles
  // Checked before appearance when explicit pose/action verbs are present (e.g. "arms up", "closed eyes", "holding sword")
  if (
    ACTION_POSE_RE.test(norm) &&
    !/\b(hair|dress|skirt|shirt|jacket|coat|sweater|hoodie|uniform|serafuku|bikini|swimsuit|leotard|tights|pantyhose|thighhighs|kneehighs|socks|boots|shoes|heels|gloves|hat|cap|glasses|sunglasses|earrings|necklace|choker|ribbon|bow|wings|horns|tail|ears)\b/i.test(
      norm
    )
  ) {
    return 'action_pose';
  }

  // 6. Heuristics for Appearance, Clothing, Anatomy & Wearable Accessories
  if (APPEARANCE_RE.test(norm)) {
    return 'appearance';
  }

  // 7. Re-check Action/Pose if it contained a wearable/body noun with a pose modifier (e.g. "clothes lift", "eyewear on head")
  if (ACTION_POSE_RE.test(norm)) {
    return 'action_pose';
  }

  // 8. Heuristics for Environment, Props, Locations, Weather, Nature
  if (ENVIRONMENT_PROPS_RE.test(norm)) {
    return 'environment';
  }

  // 9. Heuristics for Style, Lighting, Medium & Effects
  if (STYLE_LIGHTING_RE.test(norm)) {
    return 'style_lighting';
  }

  // 10. Heuristics for Quality & Meta
  if (QUALITY_META_RE.test(norm)) {
    return 'quality_prefix';
  }

  // 11. Russian Cyrillic morphological fallback (when user types Russian words directly into prompt)
  if (/[\u0400-\u04FF]/i.test(norm)) {
    if (/шедевр|качеств|детализ|разреш|фокус|ультра|четк/i.test(norm)) return 'quality_prefix';
    if (/девушк|девочк|парн|мальчик|персонаж|соло|ангел|демон|эльф|рыцар|киборг|робот|меха|чиби|кошкодев|лисичк/i.test(norm))
      return 'subject';
    if (
      /волос|глаз|колгот|чулк|капрон|плать|юбк|куртк|рубашк|блуз|свитер|худи|костюм|форм|матроск|серафук|бикини|купальн|перчатк|сапог|ботин|туфл|носк|чокер|галстук|бабочк|очк|наушник|ушк|крыл|рог|хвост|рука|кибер|груд|бедр|ног|тел|кожа|губ|одежд/i.test(
        norm
      )
    )
      return 'appearance';
    if (/стоит|стоя|сидит|сидя|лежит|лежа|коленях|смотрит|взгляд|улыб|смущ|румян|подмиг|рот|поза|ракурс|спин|сзади|сверху|снизу|сбоку|профил|портрет|рост|пояс|бедрах|руки/i.test(norm))
      return 'action_pose';
    if (/дожд|ливень|город|улиц|переул|комнат|помещ|спальн|окн|крыш|лес|природ|неб|звезд|облак|снег|зим|пейзаж|фон|ноч|закат|лун|солнц|пляж|мор|океан|сакур|вишн|киберпанк/i.test(norm))
      return 'environment';
    if (/свет|освещ|римлайт|неон|свечен|рендер|октан|стил|гибли|визуал|арт|боке|размыт|контраст|тени|фотореал/i.test(norm))
      return 'style_lighting';
  }

  // 12. If the tag is a known Danbooru general tag (category 0) in danbooru_tags.json, default to 'appearance' so catalog tags are never gray
  if (rawDanbooruCat === 0) {
    return 'appearance';
  }

  return 'general';
}

/**
 * Checks whether an 'appearance' tag specifically refers to clothing/footwear/wearables vs hair/eyes/body.
 */
export function isClothingSubcategory(tagText: string): boolean {
  const norm = normalizeTagKey(tagText);
  return /tights|pantyhose|thighhigh|kneehigh|stocking|sock|legwear|zettai ryouiki|thigh strap|thighlet|skirt|miniskirt|overskirt|dress|gown|nightgown|uniform|serafuku|sailor|hoodie|jacket|coat|coattails|sweater|cardigan|blazer|vest|shirt|undershirt|blouse|top\b|crop top|tank top|turtleneck|halter|camisole|bikini|swimsuit|swimwear|leotard|bunnysuit|bodysuit|catsuit|plugsuit|spacesuit|jumpsuit|overalls|corset|garter|suspenders|belt|obi\b|sash|apron|cape|cloak|scarf|necktie|bowtie|\btie\b|neckerchief|ascot|choker|collar|gloves|mittens|wristband|cuffs|armband|sleeve|boots|shoes|heels|sandals|sneakers|loafers|slippers|geta|uwabaki|pants|trousers|jeans|denim|shorts|bloomers|buruma|underwear|panties|panty|bra\b|lingerie|kimono|yukata|hakama|qipao|cheongsam|hanfu|sarong|robe|armor|armour|clothes|clothing|outfit|attire|costume|cosplay|crossdress|casual|formal|frills|lace|fur trim|buttons|pocket|ribbon|bow\b|hat\b|cap\b|beret|helmet|crown|tiara|headgear|headband|hairpin|hairclip|scrunchie|glasses|sunglasses|eyewear|goggles|eyepatch|mask|veil|headphones|jewelry|earring|bracelet|ring\b|brooch|bag|backpack|колгот|чулк|капрон|плать|юбк|куртк|рубашк|свитер|худи|костюм|форм|матроск|бикини|купальн|перчатк|сапог|ботин|носк|чокер|галстук|очк|наушник|одежд/i.test(
    norm
  );
}

/**
 * Extracts clean tag name and numeric weight.
 * Handles:
 * (tag:1.2) -> clean="tag", weight=1.2
 * ((tag)) -> clean="tag", weight=1.21
 * [tag] -> clean="tag", weight=0.9
 * (tag) -> clean="tag", weight=1.1
 */
export function extractTagWeight(rawTag: string): { cleanName: string; weight: number } {
  let text = rawTag.trim();
  let weight = 1.0;

  // Preserve prompt matrix options verbatim: [a | b]
  if (text.startsWith('[') && text.endsWith(']') && text.includes('|')) {
    return { cleanName: text, weight: 1.0 };
  }

  // Match (tag:1.25)
  const weightedMatch = text.match(/^\((.+):([0-9.]+)\)$/);
  if (weightedMatch) {
    const val = parseFloat(weightedMatch[2]);
    return {
      cleanName: weightedMatch[1].trim(),
      weight: isNaN(val) ? 1.0 : Math.round(val * 100) / 100,
    };
  }

  // Count leading/trailing parenthesis
  let openParens = 0;
  while (text.startsWith('(') && text.endsWith(')') && text.length > 2) {
    text = text.slice(1, -1).trim();
    openParens++;
  }
  if (openParens > 0) {
    weight = Math.round(Math.pow(1.1, openParens) * 100) / 100;
    return { cleanName: text, weight };
  }

  // Count leading/trailing square brackets for de-emphasis: [tag]
  let openBrackets = 0;
  while (text.startsWith('[') && text.endsWith(']') && text.length > 2 && !text.includes('|')) {
    text = text.slice(1, -1).trim();
    openBrackets++;
  }
  if (openBrackets > 0) {
    weight = Math.round(Math.pow(0.9, openBrackets) * 100) / 100;
    return { cleanName: text, weight };
  }

  return { cleanName: text, weight: 1.0 };
}

/**
 * Splits raw prompt string into individual tags respecting matrix brackets and parenthesized weights.
 */
export function splitPromptTags(prompt: string): string[] {
  if (!prompt || !prompt.trim()) return [];

  const tags: string[] = [];
  let current = '';
  let inBracket = 0;
  let inParen = 0;

  for (let i = 0; i < prompt.length; i++) {
    const ch = prompt[i];

    if (ch === '[') inBracket++;
    else if (ch === ']') inBracket = Math.max(0, inBracket - 1);
    else if (ch === '(') inParen++;
    else if (ch === ')') inParen = Math.max(0, inParen - 1);

    if (ch === ',' && inBracket === 0 && inParen === 0) {
      const trimmed = current.trim();
      if (trimmed) tags.push(trimmed);
      current = '';
    } else {
      current += ch;
    }
  }

  const finalTrimmed = current.trim();
  if (finalTrimmed) tags.push(finalTrimmed);

  return tags;
}

export function formatTagWithWeight(cleanName: string, weight: number): string {
  if (Math.abs(weight - 1.0) < 0.001) {
    return cleanName;
  }
  // If cleanName already has parenthesis or brackets, don't double wrap
  return `(${cleanName}:${weight.toFixed(2).replace(/\.?0+$/, '')})`;
}

/**
 * Reorders and canonicalizes prompt tags following standard NPU/SD pipeline order:
 * 1. Quality Prefixes (masterpiece, best quality)
 * 2. Subject & Count (1girl, solo)
 * 3. Appearance & Clothing (blue hair, tights, dress)
 * 4. Pose & Expression (standing, smile, looking at viewer)
 * 5. Environment & Background (rain, neon city)
 * 6. Style & Lighting (cinematic lighting, rim light)
 * 7. Quality Suffixes & Details (sharp focus, intricate details)
 * 8. Other general tags
 */
export function canonicalizePrompt(rawPrompt: string): { formatted: string; changedCount: number } {
  const rawTags = splitPromptTags(rawPrompt);
  if (rawTags.length === 0) return { formatted: '', changedCount: 0 };

  const parsedTags: ParsedTag[] = [];
  const seenNames = new Set<string>();

  for (const raw of rawTags) {
    const isMatrix = raw.startsWith('[') && raw.includes('|') && raw.endsWith(']');
    const { cleanName, weight } = extractTagWeight(raw);
    const lowerKey = cleanName.toLowerCase();

    // Deduplicate identical tags unless it's a matrix variation
    if (!isMatrix && seenNames.has(lowerKey)) {
      continue;
    }
    if (!isMatrix) seenNames.add(lowerKey);

    const category = isMatrix ? 'general' : detectTagCategory(cleanName);
    parsedTags.push({
      raw,
      cleanName,
      weight,
      category,
      isMatrix,
    });
  }

  // Priority order by NPU/SD textual encoder pipeline
  const categoryPriority: Record<TagCategory, number> = {
    quality_prefix: 1,
    subject: 2,
    appearance: 3,
    action_pose: 4,
    environment: 5,
    style_lighting: 6,
    quality_suffix: 7,
    general: 8,
  };

  // Stable sort by category priority
  const sorted = [...parsedTags].sort((a, b) => {
    const prioA = categoryPriority[a.category];
    const prioB = categoryPriority[b.category];
    if (prioA !== prioB) return prioA - prioB;
    return 0; // preserve relative order within same category
  });

  const formattedTags = sorted.map((t) => {
    if (t.isMatrix) return t.cleanName;
    return formatTagWithWeight(t.cleanName, t.weight);
  });

  const formatted = formattedTags.join(', ');
  const changedCount = rawTags.length - sorted.length + (rawPrompt.trim() !== formatted ? 1 : 0);

  return { formatted, changedCount };
}
