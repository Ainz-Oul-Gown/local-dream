import { DanbooruTag } from '../types/index.ts';

export interface RuTagMapping {
  ruKeywords: string[];
  tag: string;
  category: number;
  postCount: number;
  ruLabel: string;
}

export const RU_DANBOORU_ENTRIES: RuTagMapping[] = [
  // Одежда и аксессуары
  { ruKeywords: ['колготки', 'колготы'], tag: 'tights', category: 0, postCount: 250000, ruLabel: 'колготки' },
  { ruKeywords: ['черные колготки', 'колготки черные'], tag: 'black_tights', category: 0, postCount: 180000, ruLabel: 'черные колготки' },
  { ruKeywords: ['белые колготки'], tag: 'white_tights', category: 0, postCount: 90000, ruLabel: 'белые колготки' },
  { ruKeywords: ['капронки', 'чулки с поясом', 'колготки пантохос'], tag: 'pantyhose', category: 0, postCount: 755120, ruLabel: 'чулки/колготки' },
  { ruKeywords: ['черные капронки', 'черные колготки пантохос'], tag: 'black_pantyhose', category: 0, postCount: 306657, ruLabel: 'черные капронки' },
  { ruKeywords: ['колготки в сетку', 'сетка'], tag: 'fishnet_tights', category: 0, postCount: 75000, ruLabel: 'сетчатые колготки' },
  { ruKeywords: ['рваные колготки', 'порванные колготки'], tag: 'torn_tights', category: 0, postCount: 65000, ruLabel: 'рваные колготки' },
  { ruKeywords: ['чулки', 'гольфы', 'ботфорты'], tag: 'thighhighs', category: 0, postCount: 1566680, ruLabel: 'чулки выше колен' },
  { ruKeywords: ['черные чулки'], tag: 'black_thighhighs', category: 0, postCount: 519830, ruLabel: 'черные чулки' },
  { ruKeywords: ['белые чулки'], tag: 'white_thighhighs', category: 0, postCount: 360602, ruLabel: 'белые чулки' },
  { ruKeywords: ['носки', 'носочки'], tag: 'socks', category: 0, postCount: 380000, ruLabel: 'носки' },
  { ruKeywords: ['платье', 'сарафан'], tag: 'dress', category: 0, postCount: 1450000, ruLabel: 'платье' },
  { ruKeywords: ['белое платье'], tag: 'white_dress', category: 0, postCount: 420000, ruLabel: 'белое платье' },
  { ruKeywords: ['черное платье'], tag: 'black_dress', category: 0, postCount: 390000, ruLabel: 'черное платье' },
  { ruKeywords: ['юбка', 'мини-юбка'], tag: 'skirt', category: 0, postCount: 1250000, ruLabel: 'юбка' },
  { ruKeywords: ['школьная форма', 'сейлорфуку', 'школьница'], tag: 'school_uniform', category: 0, postCount: 980000, ruLabel: 'школьная форма' },
  { ruKeywords: ['сейлор фуку', 'матроска'], tag: 'serafuku', category: 0, postCount: 450000, ruLabel: 'матроска (серафуку)' },
  { ruKeywords: ['куртка', 'ветровка'], tag: 'jacket', category: 0, postCount: 650000, ruLabel: 'куртка' },
  { ruKeywords: ['кожаная куртка'], tag: 'leather_jacket', category: 0, postCount: 95000, ruLabel: 'кожаная куртка' },
  { ruKeywords: ['худи', 'толстовка', 'балахон'], tag: 'hoodie', category: 0, postCount: 320000, ruLabel: 'худи с капюшоном' },
  { ruKeywords: ['свитер', 'джемпер'], tag: 'sweater', category: 0, postCount: 410000, ruLabel: 'свитер' },
  { ruKeywords: ['рубашка', 'блузка'], tag: 'shirt', category: 0, postCount: 890000, ruLabel: 'рубашка' },
  { ruKeywords: ['купальник', 'бикини'], tag: 'bikini', category: 0, postCount: 780000, ruLabel: 'бикини' },
  { ruKeywords: ['слитный купальник'], tag: 'one-piece_swimsuit', category: 0, postCount: 210000, ruLabel: 'слитный купальник' },
  { ruKeywords: ['перчатки'], tag: 'gloves', category: 0, postCount: 840000, ruLabel: 'перчатки' },
  { ruKeywords: ['ботинки', 'сапоги'], tag: 'boots', category: 0, postCount: 520000, ruLabel: 'сапоги/ботинки' },
  { ruKeywords: ['очки'], tag: 'glasses', category: 0, postCount: 670000, ruLabel: 'очки' },
  { ruKeywords: ['солнцезащитные очки'], tag: 'sunglasses', category: 0, postCount: 85000, ruLabel: 'темные очки' },
  { ruKeywords: ['галстук'], tag: 'necktie', category: 0, postCount: 180000, ruLabel: 'галстук' },
  { ruKeywords: ['бабочка', 'бантик'], tag: 'bowtie', category: 0, postCount: 240000, ruLabel: 'бабочка' },
  { ruKeywords: ['чокер', 'ошейник'], tag: 'choker', category: 0, postCount: 290000, ruLabel: 'чокер' },
  { ruKeywords: ['наушники'], tag: 'headphones', category: 0, postCount: 210000, ruLabel: 'наушники' },

  // Анатомия и внешность
  { ruKeywords: ['девушка', 'девочка', 'тян'], tag: '1girl', category: 0, postCount: 8624597, ruLabel: '1 девушка' },
  { ruKeywords: ['одна', 'соло'], tag: 'solo', category: 0, postCount: 7231315, ruLabel: 'один персонаж' },
  { ruKeywords: ['парень', 'мальчик', 'кун'], tag: '1boy', category: 0, postCount: 1450000, ruLabel: '1 парень' },
  { ruKeywords: ['две девушки', 'две девочки'], tag: '2girls', category: 0, postCount: 980000, ruLabel: '2 девушки' },
  { ruKeywords: ['длинные волосы'], tag: 'long_hair', category: 0, postCount: 6377396, ruLabel: 'длинные волосы' },
  { ruKeywords: ['короткие волосы'], tag: 'short_hair', category: 0, postCount: 2200000, ruLabel: 'короткие волосы' },
  { ruKeywords: ['хвостики', 'два хвостика'], tag: 'twintails', category: 0, postCount: 950000, ruLabel: 'два хвостика' },
  { ruKeywords: ['конский хвост', 'хвост волосы'], tag: 'ponytail', category: 0, postCount: 890000, ruLabel: 'конский хвост' },
  { ruKeywords: ['челка'], tag: 'bangs', category: 0, postCount: 1100000, ruLabel: 'челка' },
  { ruKeywords: ['синие волосы', 'голубые волосы'], tag: 'blue_hair', category: 0, postCount: 1350000, ruLabel: 'синие волосы' },
  { ruKeywords: ['белые волосы', 'седые волосы'], tag: 'white_hair', category: 0, postCount: 1200000, ruLabel: 'белые волосы' },
  { ruKeywords: ['черные волосы', 'темные волосы'], tag: 'black_hair', category: 0, postCount: 1400000, ruLabel: 'черные волосы' },
  { ruKeywords: ['розовые волосы'], tag: 'pink_hair', category: 0, postCount: 870000, ruLabel: 'розовые волосы' },
  { ruKeywords: ['рыжие волосы'], tag: 'orange_hair', category: 0, postCount: 420000, ruLabel: 'рыжие волосы' },
  { ruKeywords: ['фиолетовые волосы'], tag: 'purple_hair', category: 0, postCount: 810000, ruLabel: 'фиолетовые волосы' },
  { ruKeywords: ['голубые глаза', 'синие глаза'], tag: 'blue_eyes', category: 0, postCount: 2100000, ruLabel: 'голубые глаза' },
  { ruKeywords: ['красные глаза'], tag: 'red_eyes', category: 0, postCount: 1650000, ruLabel: 'красные глаза' },
  { ruKeywords: ['зеленые глаза'], tag: 'green_eyes', category: 0, postCount: 950000, ruLabel: 'зеленые глаза' },
  { ruKeywords: ['светящиеся глаза'], tag: 'glowing_eyes', category: 0, postCount: 190000, ruLabel: 'светящиеся глаза' },
  { ruKeywords: ['разноцветные глаза', 'гетерохромия'], tag: 'heterochromia', category: 0, postCount: 180000, ruLabel: 'гетерохромия' },
  { ruKeywords: ['ушки', 'кошачьи ушки', 'неко'], tag: 'cat_ears', category: 0, postCount: 450000, ruLabel: 'кошачьи ушки' },
  { ruKeywords: ['звериные ушки', 'уши животных'], tag: 'animal_ears', category: 0, postCount: 680000, ruLabel: 'звериные ушки' },
  { ruKeywords: ['лисьи ушки'], tag: 'fox_ears', category: 0, postCount: 210000, ruLabel: 'лисьи ушки' },
  { ruKeywords: ['кроличьи ушки'], tag: 'rabbit_ears', category: 0, postCount: 175000, ruLabel: 'кроличьи ушки' },
  { ruKeywords: ['хвост'], tag: 'tail', category: 0, postCount: 480000, ruLabel: 'хвост' },
  { ruKeywords: ['крылья'], tag: 'wings', category: 0, postCount: 380000, ruLabel: 'крылья' },
  { ruKeywords: ['ангельские крылья'], tag: 'angel_wings', category: 0, postCount: 140000, ruLabel: 'ангельские крылья' },
  { ruKeywords: ['рога'], tag: 'horns', category: 0, postCount: 310000, ruLabel: 'рога' },
  { ruKeywords: ['кибер-рука', 'киберрука', 'механическая рука', 'протез'], tag: 'cybernetic_arm', category: 0, postCount: 42000, ruLabel: 'кибернетическая рука' },
  { ruKeywords: ['механическая рука'], tag: 'mechanical_arm', category: 0, postCount: 38000, ruLabel: 'механическая рука' },
  { ruKeywords: ['киборг', 'киборгизация'], tag: 'cyborg', category: 0, postCount: 85000, ruLabel: 'киборг' },

  // Позы, эмоции и ракурсы
  { ruKeywords: ['смущение', 'румянец', 'стеснение'], tag: 'blush', category: 0, postCount: 1900000, ruLabel: 'румянец/смущение' },
  { ruKeywords: ['улыбка', 'улыбается'], tag: 'smile', category: 0, postCount: 2800000, ruLabel: 'улыбка' },
  { ruKeywords: ['смотрит на зрителя', 'взгляд в камеру'], tag: 'looking_at_viewer', category: 0, postCount: 3100000, ruLabel: 'смотрит на зрителя' },
  { ruKeywords: ['вид сзади', 'со спины'], tag: 'from_behind', category: 0, postCount: 420000, ruLabel: 'вид сзади' },
  { ruKeywords: ['вид сзади персонаж', 'сзади'], tag: 'back_view', category: 0, postCount: 180000, ruLabel: 'вид сзади' },
  { ruKeywords: ['стоит', 'стоя'], tag: 'standing', category: 0, postCount: 1420000, ruLabel: 'стоит' },
  { ruKeywords: ['сидит', 'сидя'], tag: 'sitting', category: 0, postCount: 1150000, ruLabel: 'сидит' },
  { ruKeywords: ['лежит', 'лежа'], tag: 'lying', category: 0, postCount: 360000, ruLabel: 'лежит' },
  { ruKeywords: ['на коленях'], tag: 'kneeling', category: 0, postCount: 280000, ruLabel: 'на коленях' },
  { ruKeywords: ['руки на бедрах'], tag: 'hands_on_hips', category: 0, postCount: 240000, ruLabel: 'руки на бедрах' },
  { ruKeywords: ['подмигивание'], tag: 'winking', category: 0, postCount: 290000, ruLabel: 'подмигивает' },
  { ruKeywords: ['открытый рот'], tag: 'open_mouth', category: 0, postCount: 880000, ruLabel: 'открытый рот' },
  { ruKeywords: ['портрет', 'крупный план'], tag: 'portrait', category: 0, postCount: 750000, ruLabel: 'портрет' },
  { ruKeywords: ['в полный рост'], tag: 'full_body', category: 0, postCount: 920000, ruLabel: 'в полный рост' },
  { ruKeywords: ['по пояс'], tag: 'upper_body', category: 0, postCount: 1600000, ruLabel: 'по пояс' },

  // Окружение и фон
  { ruKeywords: ['дождь', 'ливень'], tag: 'rain', category: 0, postCount: 290000, ruLabel: 'дождь' },
  { ruKeywords: ['сильный дождь'], tag: 'heavy_rain', category: 0, postCount: 85000, ruLabel: 'сильный ливень' },
  { ruKeywords: ['город', 'улица'], tag: 'city', category: 0, postCount: 420000, ruLabel: 'город' },
  { ruKeywords: ['киберпанк', 'киберпанк город'], tag: 'cyberpunk', category: 0, postCount: 95000, ruLabel: 'киберпанк' },
  { ruKeywords: ['улица', 'переулок'], tag: 'street', category: 0, postCount: 210000, ruLabel: 'улица' },
  { ruKeywords: ['ночной город'], tag: 'night_city', category: 0, postCount: 88000, ruLabel: 'ночной город' },
  { ruKeywords: ['в помещении', 'комната', 'интерьер'], tag: 'indoors', category: 0, postCount: 950000, ruLabel: 'в помещении' },
  { ruKeywords: ['на улице', 'снаружи', 'природа'], tag: 'outdoors', category: 0, postCount: 1100000, ruLabel: 'на открытом воздухе' },
  { ruKeywords: ['спальня'], tag: 'bedroom', category: 0, postCount: 160000, ruLabel: 'спальня' },
  { ruKeywords: ['окно'], tag: 'window', category: 0, postCount: 340000, ruLabel: 'окно' },
  { ruKeywords: ['лес'], tag: 'forest', category: 0, postCount: 190000, ruLabel: 'лес' },
  { ruKeywords: ['пляж', 'море', 'океан'], tag: 'beach', category: 0, postCount: 280000, ruLabel: 'пляж' },
  { ruKeywords: ['небо', 'облака'], tag: 'sky', category: 0, postCount: 710000, ruLabel: 'небо' },
  { ruKeywords: ['ночь', 'ночное небо'], tag: 'night', category: 0, postCount: 520000, ruLabel: 'ночь' },
  { ruKeywords: ['звездное небо', 'звезды'], tag: 'starry_sky', category: 0, postCount: 210000, ruLabel: 'звездное небо' },
  { ruKeywords: ['закат'], tag: 'sunset', category: 0, postCount: 260000, ruLabel: 'закат' },
  { ruKeywords: ['луна', 'полнолуние'], tag: 'moon', category: 0, postCount: 240000, ruLabel: 'луна' },
  { ruKeywords: ['сакура', 'вишня'], tag: 'cherry_blossoms', category: 0, postCount: 190000, ruLabel: 'цветущая сакура' },
  { ruKeywords: ['снег', 'зима'], tag: 'snow', category: 0, postCount: 220000, ruLabel: 'снег' },
  { ruKeywords: ['пейзаж', 'фон'], tag: 'scenery', category: 0, postCount: 670000, ruLabel: 'пейзаж' },

  // Свет, стиль и качество
  { ruKeywords: ['свет', 'кинематографичный свет', 'освещение'], tag: 'cinematic_lighting', category: 0, postCount: 180000, ruLabel: 'кинематографичный свет' },
  { ruKeywords: ['контровой свет', 'римлайт'], tag: 'rim_light', category: 0, postCount: 120000, ruLabel: 'контровой свет' },
  { ruKeywords: ['объемный свет', 'лучи света'], tag: 'volumetric_lighting', category: 0, postCount: 95000, ruLabel: 'объемный свет' },
  { ruKeywords: ['неон', 'неоновый свет', 'неоновое свечение'], tag: 'neon_glow', category: 0, postCount: 88000, ruLabel: 'неоновое свечение' },
  { ruKeywords: ['шедевр'], tag: 'masterpiece', category: 5, postCount: 1500000, ruLabel: 'шедевр (качество)' },
  { ruKeywords: ['лучшее качество', 'высокое качество'], tag: 'best_quality', category: 5, postCount: 1400000, ruLabel: 'лучшее качество' },
  { ruKeywords: ['высокое разрешение'], tag: 'highres', category: 5, postCount: 8422113, ruLabel: 'высокое разрешение' },
  { ruKeywords: ['высокая детализация', 'ультра детализация'], tag: 'highly_detailed', category: 5, postCount: 650000, ruLabel: 'высокая детализация' },
  { ruKeywords: ['размытие фона', 'боке'], tag: 'depth_of_field', category: 0, postCount: 420000, ruLabel: 'глубина резкости (боке)' },
  { ruKeywords: ['октановый рендер', 'октан'], tag: 'octane_render', category: 0, postCount: 140000, ruLabel: 'Octane Render' },
  { ruKeywords: ['аниме стиль'], tag: 'anime_style', category: 0, postCount: 310000, ruLabel: 'аниме стиль' },
  { ruKeywords: ['гибли', 'студия гибли'], tag: 'studio_ghibli', category: 3, postCount: 45000, ruLabel: 'стиль Studio Ghibli' },
];

/**
 * Checks if the text contains any Cyrillic characters.
 */
export function containsCyrillic(text: string): boolean {
  return /[\u0400-\u04FF]/i.test(text);
}

/**
 * Fast local search in Russian concept dictionary.
 * Returns DanbooruTag items with bilingual labels.
 */
export function searchRussianConcepts(query: string, limit = 10): DanbooruTag[] {
  if (!query) return [];
  const cleanQ = query.trim().toLowerCase().replace(/ё/g, 'е');
  if (cleanQ.length === 0) return [];

  const results: Array<{ entry: RuTagMapping; score: number }> = [];

  for (const item of RU_DANBOORU_ENTRIES) {
    let bestScore = 0;

    for (const kw of item.ruKeywords) {
      const normKw = kw.toLowerCase().replace(/ё/g, 'е');
      if (normKw === cleanQ) {
        bestScore = Math.max(bestScore, 100);
      } else if (normKw.startsWith(cleanQ)) {
        bestScore = Math.max(bestScore, 80);
      } else if (normKw.includes(cleanQ)) {
        bestScore = Math.max(bestScore, 50);
      } else if (cleanQ.length >= 3 && cleanQ.includes(normKw)) {
        bestScore = Math.max(bestScore, 40);
      }
    }

    if (bestScore > 0) {
      results.push({ entry: item, score: bestScore });
    }
  }

  // Sort by score then postCount
  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.entry.postCount - a.entry.postCount;
  });

  return results.slice(0, limit).map((r, i) => ({
    id: 900000 + i,
    name: r.entry.tag,
    post_count: r.entry.postCount,
    category: r.entry.category,
    // Custom property consumed by UI for bilingual hint
    ru_hint: r.entry.ruLabel,
  } as DanbooruTag & { ru_hint?: string }));
}
