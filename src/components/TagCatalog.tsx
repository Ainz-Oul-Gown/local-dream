import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  User,
  Shirt,
  Smile,
  Compass,
  CloudRain,
  SunMedium,
  Award,
  Search,
  Check,
  Plus,
  Minus,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { isTagInPrompt, toggleTagInPrompt, cleanPrompt } from '../../public/sceneBuilderCore.js';

export interface CatalogCategory {
  id: string;
  name: string;
  icon: React.ReactNode;
  tags: Array<{
    tag: string;
    ru: string;
    prio?: number;
  }>;
}

export const CATALOG_CATEGORIES: CatalogCategory[] = [
  {
    id: 'quality',
    name: 'Качество',
    icon: <Award className="w-3.5 h-3.5 text-amber-400" />,
    tags: [
      { tag: 'masterpiece', ru: 'шедевр' },
      { tag: 'best quality', ru: 'лучшее качество' },
      { tag: 'ultra-detailed', ru: 'ультра-детали' },
      { tag: 'highly detailed', ru: 'высокая детализация' },
      { tag: 'highres', ru: 'высокое разрешение' },
      { tag: 'absurdres', ru: 'сверхвысокое рез.' },
      { tag: '8k uhd', ru: '8K UHD' },
      { tag: 'sharp focus', ru: 'четкий фокус' },
      { tag: 'intricate details', ru: 'тонкие детали' },
    ],
  },
  {
    id: 'subject',
    name: 'Персонаж',
    icon: <User className="w-3.5 h-3.5 text-emerald-400" />,
    tags: [
      { tag: '1girl', ru: '1 девушка' },
      { tag: 'solo', ru: 'один персонаж' },
      { tag: '1boy', ru: '1 парень' },
      { tag: '2girls', ru: '2 девушки' },
      { tag: 'catgirl', ru: 'кошкодевочка' },
      { tag: 'foxgirl', ru: 'лисичка' },
      { tag: 'cybernetic girl', ru: 'кибер-девушка' },
      { tag: 'cyborg', ru: 'киборг' },
      { tag: 'mecha pilot', ru: 'меха-пилот' },
      { tag: 'angel', ru: 'ангел' },
      { tag: 'demon', ru: 'демон' },
      { tag: 'elf', ru: 'эльф' },
      { tag: 'dark knight', ru: 'темный рыцарь' },
      { tag: 'chibi', ru: 'чиби' },
    ],
  },
  {
    id: 'clothing',
    name: 'Одежда & Чулки',
    icon: <Shirt className="w-3.5 h-3.5 text-purple-400" />,
    tags: [
      { tag: 'tights', ru: 'колготки' },
      { tag: 'black tights', ru: 'черные колготки' },
      { tag: 'white tights', ru: 'белые колготки' },
      { tag: 'fishnet tights', ru: 'колготки в сетку' },
      { tag: 'pantyhose', ru: 'чулки / капронки' },
      { tag: 'black pantyhose', ru: 'черные капронки' },
      { tag: 'thighhighs', ru: 'чулки выше колен' },
      { tag: 'black thighhighs', ru: 'черные чулки' },
      { tag: 'skirt', ru: 'юбка' },
      { tag: 'pleated skirt', ru: 'плиссированная юбка' },
      { tag: 'miniskirt', ru: 'мини-юбка' },
      { tag: 'dress', ru: 'платье' },
      { tag: 'white dress', ru: 'белое платье' },
      { tag: 'black dress', ru: 'черное платье' },
      { tag: 'school uniform', ru: 'школьная форма' },
      { tag: 'serafuku', ru: 'матроска' },
      { tag: 'hoodie', ru: 'худи с капюшоном' },
      { tag: 'jacket', ru: 'куртка' },
      { tag: 'leather jacket', ru: 'кожаная куртка' },
      { tag: 'sweater', ru: 'свитер' },
      { tag: 'shirt', ru: 'рубашка' },
      { tag: 'bikini', ru: 'бикини' },
      { tag: 'gloves', ru: 'перчатки' },
      { tag: 'boots', ru: 'ботинки / сапоги' },
      { tag: 'choker', ru: 'чокер' },
    ],
  },
  {
    id: 'appearance',
    name: 'Внешность & Волосы',
    icon: <Smile className="w-3.5 h-3.5 text-pink-400" />,
    tags: [
      { tag: 'long hair', ru: 'длинные волосы' },
      { tag: 'short hair', ru: 'короткие волосы' },
      { tag: 'twintails', ru: 'хвостики' },
      { tag: 'ponytail', ru: 'конский хвост' },
      { tag: 'bangs', ru: 'челка' },
      { tag: 'blue hair', ru: 'синие волосы' },
      { tag: 'white hair', ru: 'белые волосы' },
      { tag: 'black hair', ru: 'черные волосы' },
      { tag: 'pink hair', ru: 'розовые волосы' },
      { tag: 'silver hair', ru: 'серебристые волосы' },
      { tag: 'blue eyes', ru: 'голубые глаза' },
      { tag: 'red eyes', ru: 'красные глаза' },
      { tag: 'green eyes', ru: 'зеленые глаза' },
      { tag: 'glowing eyes', ru: 'светящиеся глаза' },
      { tag: 'heterochromia', ru: 'гетерохромия' },
      { tag: 'blush', ru: 'смущение / румянец' },
      { tag: 'smile', ru: 'улыбка' },
      { tag: 'cat ears', ru: 'кошачьи ушки' },
      { tag: 'animal ears', ru: 'звериные ушки' },
      { tag: 'horns', ru: 'рога' },
      { tag: 'wings', ru: 'крылья' },
      { tag: 'cybernetic arm', ru: 'кибер-рука' },
    ],
  },
  {
    id: 'pose',
    name: 'Поза & Ракурс',
    icon: <Compass className="w-3.5 h-3.5 text-teal-400" />,
    tags: [
      { tag: 'standing', ru: 'стоит' },
      { tag: 'sitting', ru: 'сидит' },
      { tag: 'looking at viewer', ru: 'взгляд на зрителя' },
      { tag: 'from behind', ru: 'вид со спины' },
      { tag: 'back view', ru: 'вид сзади' },
      { tag: 'portrait', ru: 'портрет' },
      { tag: 'upper body', ru: 'по пояс' },
      { tag: 'cowboy shot', ru: 'по бедра (cowboy)' },
      { tag: 'full body', ru: 'в полный рост' },
      { tag: 'from below', ru: 'ракурс снизу' },
      { tag: 'from above', ru: 'ракурс сверху' },
      { tag: 'profile', ru: 'профиль сбоку' },
      { tag: 'dynamic pose', ru: 'динамичная поза' },
      { tag: 'hands on hips', ru: 'руки на бедрах' },
      { tag: 'arms up', ru: 'руки подняты' },
      { tag: 'winking', ru: 'подмигивание' },
      { tag: 'depth of field', ru: 'боке / размытие фона' },
    ],
  },
  {
    id: 'environment',
    name: 'Окружение & Локация',
    icon: <CloudRain className="w-3.5 h-3.5 text-sky-400" />,
    tags: [
      { tag: 'rain', ru: 'дождь' },
      { tag: 'heavy rain', ru: 'сильный ливень' },
      { tag: 'cyberpunk city', ru: 'киберпанк город' },
      { tag: 'night street', ru: 'ночная улица' },
      { tag: 'neon signs', ru: 'неоновые вывески' },
      { tag: 'alley', ru: 'переулок' },
      { tag: 'indoors', ru: 'в помещении' },
      { tag: 'outdoors', ru: 'на улице / природе' },
      { tag: 'room', ru: 'комната' },
      { tag: 'window', ru: 'окно' },
      { tag: 'rooftop', ru: 'крыша' },
      { tag: 'cherry blossoms', ru: 'сакура' },
      { tag: 'sky', ru: 'небо' },
      { tag: 'starry sky', ru: 'звездное небо' },
      { tag: 'clouds', ru: 'облака' },
      { tag: 'snow', ru: 'снег / зима' },
      { tag: 'forest', ru: 'лес' },
      { tag: 'scenery', ru: 'пейзаж' },
    ],
  },
  {
    id: 'lighting',
    name: 'Свет & Стиль',
    icon: <SunMedium className="w-3.5 h-3.5 text-indigo-400" />,
    tags: [
      { tag: 'cinematic lighting', ru: 'кинематографичный свет' },
      { tag: 'rim light', ru: 'контровой свет (rim)' },
      { tag: 'volumetric lighting', ru: 'объемные лучи света' },
      { tag: 'neon glow', ru: 'неоновое свечение' },
      { tag: 'soft lighting', ru: 'мягкий свет' },
      { tag: 'dramatic lighting', ru: 'драматичный контраст' },
      { tag: 'studio lighting', ru: 'студийный свет' },
      { tag: 'anime style', ru: 'аниме стиль' },
      { tag: 'anime key visual', ru: 'key visual арт' },
      { tag: 'studio ghibli', ru: 'стиль Ghibli' },
      { tag: 'photorealistic', ru: 'фотореализм' },
      { tag: 'octane render', ru: 'Octane Render' },
      { tag: 'concept art', ru: 'концепт-арт' },
    ],
  },
];

interface TagCatalogProps {
  prompt: string;
  onPromptChange: (newPrompt: string) => void;
}

export const TagCatalog: React.FC<TagCatalogProps> = ({ prompt, onPromptChange }) => {
  const [activeCategoryId, setActiveCategoryId] = useState<string>('clothing');
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  // Filter tags across all categories if search is active
  const filteredTags = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) {
      const activeCat = CATALOG_CATEGORIES.find((c) => c.id === activeCategoryId);
      return activeCat ? activeCat.tags : [];
    }

    const matches: Array<{ tag: string; ru: string; catName: string }> = [];
    for (const cat of CATALOG_CATEGORIES) {
      for (const item of cat.tags) {
        if (item.tag.toLowerCase().includes(q) || item.ru.toLowerCase().includes(q)) {
          matches.push({ ...item, catName: cat.name });
        }
      }
    }
    return matches;
  }, [activeCategoryId, searchFilter]);

  const handleToggleTag = (tag: string) => {
    const next = toggleTagInPrompt(prompt, tag);
    onPromptChange(next);
  };

  // Count active tags in prompt for each category
  const activeCountByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const cat of CATALOG_CATEGORIES) {
      let count = 0;
      for (const item of cat.tags) {
        if (isTagInPrompt(prompt, item.tag)) {
          count++;
        }
      }
      map[cat.id] = count;
    }
    return map;
  }, [prompt]);

  const totalActiveInCatalog = useMemo(() => {
    let total = 0;
    for (const count of Object.values(activeCountByCategory)) {
      total += count;
    }
    return total;
  }, [activeCountByCategory]);

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-slate-950/70 border border-white/10 p-2.5 shadow-sm">
      {/* Header bar */}
      <div className="flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-200 hover:text-white transition-colors cursor-pointer text-[11px]"
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>Каталог тегов Danbooru</span>
          {totalActiveInCatalog > 0 && (
            <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              {totalActiveInCatalog} в промпте
            </span>
          )}
          {isExpanded ? (
            <ChevronUp className="w-3.5 h-3.5 text-slate-400 ml-1" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-1" />
          )}
        </button>

        <span className="text-[10px] text-slate-500 hidden sm:inline">
          Кликните по тегу для добавления/удаления
        </span>
      </div>

      {isExpanded && (
        <div className="flex flex-col gap-2 animate-fade-in">
          {/* Search filter inside catalog */}
          <div className="relative">
            <Search className="w-3 h-3 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Фильтр каталога (например: колготки, 1girl, неон, дождь)..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="w-full pl-7 pr-7 py-1 rounded-lg bg-slate-900 border border-white/10 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
            {searchFilter && (
              <button
                type="button"
                onClick={() => setSearchFilter('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Category Tabs (shown when not searching) */}
          {!searchFilter && (
            <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none">
              {CATALOG_CATEGORIES.map((cat) => {
                const isActive = activeCategoryId === cat.id;
                const count = activeCountByCategory[cat.id] || 0;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategoryId(cat.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                        : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-white/5'
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.name}</span>
                    {count > 0 && (
                      <span
                        className={`text-[9px] px-1 rounded-full font-mono font-bold ${
                          isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-indigo-300'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Tags Grid */}
          <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
            {filteredTags.length === 0 ? (
              <div className="py-4 text-center w-full text-slate-500 text-xs">
                Теги не найдены по фильтру "{searchFilter}"
              </div>
            ) : (
              filteredTags.map((item) => {
                const active = isTagInPrompt(prompt, item.tag);

                return (
                  <button
                    key={item.tag}
                    type="button"
                    onClick={() => handleToggleTag(item.tag)}
                    className={`group relative flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs transition-all cursor-pointer select-none border ${
                      active
                        ? 'bg-indigo-600/30 border-indigo-400 text-white shadow-xs font-semibold'
                        : 'bg-slate-900/80 border-white/5 text-slate-300 hover:border-indigo-500/40 hover:text-white hover:bg-slate-800'
                    }`}
                    title={
                      active
                        ? `«${item.ru}» (${item.tag}) активен в промпте. Кликните, чтобы убрать.`
                        : `Кликните, чтобы добавить «${item.ru}» (${item.tag}) в промпт.`
                    }
                  >
                    <div className="flex flex-col text-left leading-tight">
                      <span className="text-[11px] font-medium text-slate-200 group-hover:text-white">
                        {item.ru}
                      </span>
                      <span className="text-[9px] font-mono text-slate-400 truncate max-w-[120px]">
                        {item.tag}
                      </span>
                    </div>

                    <div
                      className={`w-3.5 h-3.5 rounded-full flex items-center justify-center flex-shrink-0 ml-1 transition-colors ${
                        active
                          ? 'bg-indigo-500 text-white'
                          : 'border border-slate-600 text-slate-500 group-hover:border-slate-400'
                      }`}
                    >
                      {active ? (
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      ) : (
                        <Plus className="w-2.5 h-2.5" />
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
