import {
  detectTagCategory,
  extractTagWeight,
  formatTagWithWeight,
  getDanbooruRawCategory,
  isClothingSubcategory,
  splitPromptTags,
  TagCategory,
} from './promptCanonicalizer.ts';

export interface RibbonToken {
  id: string;
  raw: string;
  cleanName: string;
  weight: number;
  category: TagCategory;
  estimatedTokens: number;
  cumulativeTokensBefore: number;
  cumulativeTokensAfter: number;
  isBeyond77: boolean;
  isMatrix: boolean;
}

/**
 * Estimate CLIP tokens for a string tag.
 * Follows byte-pair encoding (BPE) approximation:
 * Special characters/punctuation and words > 4 chars consume multiple tokens.
 */
export function estimateClipTokensForTag(tag: string): number {
  if (!tag || !tag.trim()) return 0;
  const words = tag.trim().split(/[\s_-]+/);
  let count = 0;
  for (const w of words) {
    if (w.length <= 4) {
      count += 1;
    } else if (w.length <= 8) {
      count += 2;
    } else {
      count += Math.ceil(w.length / 3.5);
    }
  }
  // Commas and weight syntax take token slots
  if (tag.includes(':')) count += 2;
  return Math.max(1, count);
}

export function parsePromptForRibbon(prompt: string): RibbonToken[] {
  const rawTags = splitPromptTags(prompt);
  let currentTokensCount = 0;

  return rawTags.map((raw, index) => {
    const isMatrix = raw.startsWith('[') && raw.includes('|') && raw.endsWith(']');
    const { cleanName, weight } = extractTagWeight(raw);
    const category = isMatrix ? 'general' : detectTagCategory(cleanName);
    const estimated = estimateClipTokensForTag(cleanName);

    const cumulativeBefore = currentTokensCount;
    const cumulativeAfter = currentTokensCount + estimated;
    currentTokensCount = cumulativeAfter;

    // CLIP standard context window is 77 tokens (with BOS and EOS tokens reserved, effective ~75)
    const isBeyond77 = cumulativeAfter > 77;

    return {
      id: `token-${index}-${cleanName.replace(/\W+/g, '')}`,
      raw,
      cleanName,
      weight,
      category,
      estimatedTokens: estimated,
      cumulativeTokensBefore: cumulativeBefore,
      cumulativeTokensAfter: cumulativeAfter,
      isBeyond77,
      isMatrix,
    };
  });
}

export function updateTagWeight(
  tokens: RibbonToken[],
  index: number,
  delta: number
): { updatedTokens: RibbonToken[]; newPrompt: string } {
  if (index < 0 || index >= tokens.length) {
    return {
      updatedTokens: tokens,
      newPrompt: tokens.map((t) => (t.isMatrix ? t.cleanName : formatTagWithWeight(t.cleanName, t.weight))).join(', '),
    };
  }

  const target = tokens[index];
  if (target.isMatrix) {
    return {
      updatedTokens: tokens,
      newPrompt: tokens.map((t) => (t.isMatrix ? t.cleanName : formatTagWithWeight(t.cleanName, t.weight))).join(', '),
    };
  }

  let nextWeight = Math.round((target.weight + delta) * 20) / 20; // 0.05 step
  nextWeight = Math.max(0.1, Math.min(2.0, nextWeight));

  const updatedTokens = tokens.map((t, i) => (i === index ? { ...t, weight: nextWeight } : t));
  const newPrompt = updatedTokens
    .map((t) => (t.isMatrix ? t.cleanName : formatTagWithWeight(t.cleanName, t.weight)))
    .join(', ');

  return { updatedTokens, newPrompt };
}

export function reorderRibbonTokens(
  tokens: RibbonToken[],
  fromIndex: number,
  toIndex: number
): { reorderedTokens: RibbonToken[]; newPrompt: string } {
  if (fromIndex === toIndex || fromIndex < 0 || fromIndex >= tokens.length || toIndex < 0 || toIndex >= tokens.length) {
    return {
      updatedTokens: tokens,
      newPrompt: tokens.map((t) => (t.isMatrix ? t.cleanName : formatTagWithWeight(t.cleanName, t.weight))).join(', '),
    } as any;
  }

  const next = [...tokens];
  const [removed] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, removed);

  const newPrompt = next.map((t) => (t.isMatrix ? t.cleanName : formatTagWithWeight(t.cleanName, t.weight))).join(', ');
  return {
    reorderedTokens: parsePromptForRibbon(newPrompt),
    newPrompt,
  };
}

export function removeRibbonToken(tokens: RibbonToken[], index: number): { updatedTokens: RibbonToken[]; newPrompt: string } {
  const next = tokens.filter((_, i) => i !== index);
  const newPrompt = next.map((t) => (t.isMatrix ? t.cleanName : formatTagWithWeight(t.cleanName, t.weight))).join(', ');
  return {
    updatedTokens: parsePromptForRibbon(newPrompt),
    newPrompt,
  };
}

/**
 * Category styling for Danbooru & semantic tags, including fine sub-types
 * (Франшиза, Автор, Одежда vs Внешность, Матрица).
 */
export function getCategoryBadge(
  category: TagCategory,
  cleanName?: string
): {
  color: string;
  label: string;
  dotColor: string;
  chipGlowClass: string;
  chipBorderClass: string;
} {
  if (cleanName && cleanName.startsWith('[') && cleanName.includes('|') && cleanName.endsWith(']')) {
    return {
      color: 'text-fuchsia-300 bg-fuchsia-500/15 border-fuchsia-500/30',
      label: 'Матрица',
      dotColor: 'bg-fuchsia-400',
      chipGlowClass: 'bg-fuchsia-950/35 text-fuchsia-100',
      chipBorderClass: 'border-fuchsia-500/35',
    };
  }

  const rawDanbooruCat = cleanName ? getDanbooruRawCategory(cleanName) : undefined;

  if (rawDanbooruCat === 3 && category === 'subject') {
    return {
      color: 'text-cyan-300 bg-cyan-500/15 border-cyan-500/30',
      label: 'Франшиза',
      dotColor: 'bg-cyan-400',
      chipGlowClass: 'bg-cyan-950/35 text-cyan-100',
      chipBorderClass: 'border-cyan-500/35',
    };
  }

  if (rawDanbooruCat === 1 && category === 'style_lighting') {
    return {
      color: 'text-rose-300 bg-rose-500/15 border-rose-500/30',
      label: 'Автор',
      dotColor: 'bg-rose-400',
      chipGlowClass: 'bg-rose-950/35 text-rose-100',
      chipBorderClass: 'border-rose-500/35',
    };
  }

  switch (category) {
    case 'subject':
      return {
        color: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        label: 'Персонаж',
        dotColor: 'bg-emerald-400',
        chipGlowClass: 'bg-emerald-950/35 text-emerald-100',
        chipBorderClass: 'border-emerald-500/35',
      };
    case 'appearance': {
      const isClothing = cleanName ? isClothingSubcategory(cleanName) : false;
      if (isClothing) {
        return {
          color: 'text-purple-300 bg-purple-500/15 border-purple-500/30',
          label: 'Одежда',
          dotColor: 'bg-purple-400',
          chipGlowClass: 'bg-purple-950/35 text-purple-100',
          chipBorderClass: 'border-purple-500/35',
        };
      }
      return {
        color: 'text-pink-300 bg-pink-500/15 border-pink-500/30',
        label: 'Внешность',
        dotColor: 'bg-pink-400',
        chipGlowClass: 'bg-pink-950/35 text-pink-100',
        chipBorderClass: 'border-pink-500/35',
      };
    }
    case 'environment':
      return {
        color: 'text-sky-300 bg-sky-500/15 border-sky-500/30',
        label: 'Окружение',
        dotColor: 'bg-sky-400',
        chipGlowClass: 'bg-sky-950/35 text-sky-100',
        chipBorderClass: 'border-sky-500/35',
      };
    case 'quality_prefix':
    case 'quality_suffix':
      return {
        color: 'text-amber-300 bg-amber-500/15 border-amber-500/30',
        label: 'Качество',
        dotColor: 'bg-amber-400',
        chipGlowClass: 'bg-amber-950/35 text-amber-100',
        chipBorderClass: 'border-amber-500/35',
      };
    case 'style_lighting':
      return {
        color: 'text-indigo-300 bg-indigo-500/15 border-indigo-500/30',
        label: 'Свет/Стиль',
        dotColor: 'bg-indigo-400',
        chipGlowClass: 'bg-indigo-950/35 text-indigo-100',
        chipBorderClass: 'border-indigo-500/35',
      };
    case 'action_pose':
      return {
        color: 'text-teal-300 bg-teal-500/15 border-teal-500/30',
        label: 'Поза',
        dotColor: 'bg-teal-400',
        chipGlowClass: 'bg-teal-950/35 text-teal-100',
        chipBorderClass: 'border-teal-500/35',
      };
    case 'general':
    default:
      return {
        color: 'text-slate-300 bg-slate-700/30 border-slate-600/40',
        label: 'Общий',
        dotColor: 'bg-slate-400',
        chipGlowClass: 'bg-slate-800/80 text-slate-200',
        chipBorderClass: 'border-white/10',
      };
  }
}

/**
 * Returns attention heatmap styling classes based on tag weight and category
 */
export function getAttentionHeatmapClasses(
  weight: number,
  isBeyond77: boolean,
  category: TagCategory = 'general',
  cleanName?: string
): {
  glowClass: string;
  borderClass: string;
  badgeClass: string;
  weightLabel: string;
} {
  if (isBeyond77) {
    return {
      glowClass: 'bg-slate-900/60 opacity-40 line-through text-slate-500',
      borderClass: 'border-dashed border-red-500/40',
      badgeClass: 'bg-red-950/60 text-red-400 border border-red-800/40',
      weightLabel: 'Cut-off (>77)',
    };
  }

  if (weight > 1.35) {
    return {
      glowClass: 'bg-rose-500/25 text-rose-100 shadow-[0_0_12px_rgba(244,63,94,0.4)]',
      borderClass: 'border-rose-500/70 ring-1 ring-rose-500/40',
      badgeClass: 'bg-rose-600/40 text-rose-200 border-rose-500/50',
      weightLabel: 'Ultra high',
    };
  }

  if (weight > 1.05) {
    return {
      glowClass: 'bg-amber-500/20 text-amber-100 shadow-[0_0_8px_rgba(245,158,11,0.25)]',
      borderClass: 'border-amber-500/60',
      badgeClass: 'bg-amber-600/30 text-amber-200 border-amber-500/40',
      weightLabel: 'Boosted',
    };
  }

  if (weight < 0.95) {
    return {
      glowClass: 'bg-slate-800/40 text-slate-400 opacity-75',
      borderClass: 'border-slate-700/50',
      badgeClass: 'bg-slate-800/60 text-slate-400 border-slate-700/50',
      weightLabel: 'Dampened',
    };
  }

  const catStyle = getCategoryBadge(category, cleanName);
  return {
    glowClass: catStyle.chipGlowClass,
    borderClass: catStyle.chipBorderClass,
    badgeClass: 'bg-slate-700/40 text-slate-400 border-white/5',
    weightLabel: 'Normal',
  };
}
