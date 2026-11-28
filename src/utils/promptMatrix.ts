export interface MatrixVariation {
  index: number;
  prompt: string;
  label: string;
  diffs: string[];
  steps?: number;
  cfg?: number;
}

export interface MatrixParseResult {
  hasMatrix: boolean;
  totalVariations: number;
  bracketCount: number;
  variations: MatrixVariation[];
}

/**
 * Extracts matrix segments from prompt text.
 * Finds all `[option1 | option2 | option3]` patterns.
 */
export function parsePromptMatrix(prompt: string, maxLimit = 16): MatrixParseResult {
  if (!prompt || !prompt.includes('[') || !prompt.includes('|') || !prompt.includes(']')) {
    return {
      hasMatrix: false,
      totalVariations: 1,
      bracketCount: 0,
      variations: [{ index: 0, prompt: (prompt || '').trim(), label: 'Базовый', diffs: [] }],
    };
  }

  // Regex to match [opt1 | opt2 | ...]
  const matrixRegex = /\[([^\[\]]+?\|[^\[\]]+?)\]/g;
  const matches: Array<{ full: string; options: string[]; index: number }> = [];
  let m: RegExpExecArray | null;

  while ((m = matrixRegex.exec(prompt)) !== null) {
    const rawInner = m[1];
    const options = rawInner.split('|').map((s) => s.trim()).filter(Boolean);
    if (options.length > 1) {
      matches.push({
        full: m[0],
        options,
        index: m.index,
      });
    }
  }

  if (matches.length === 0) {
    return {
      hasMatrix: false,
      totalVariations: 1,
      bracketCount: 0,
      variations: [{ index: 0, prompt: prompt.trim(), label: 'Базовый', diffs: [] }],
    };
  }

  // Calculate Cartesian product of options across all matches
  let combinations: Array<{ prompt: string; diffs: string[] }> = [{ prompt, diffs: [] }];

  for (const match of matches) {
    const nextCombos: Array<{ prompt: string; diffs: string[] }> = [];
    for (const cur of combinations) {
      for (const opt of match.options) {
        const replaced = cur.prompt.replace(match.full, opt);
        nextCombos.push({
          prompt: replaced,
          diffs: [...cur.diffs, opt],
        });
        if (nextCombos.length >= maxLimit) break;
      }
      if (nextCombos.length >= maxLimit) break;
    }
    combinations = nextCombos;
    if (combinations.length >= maxLimit) break;
  }

  const variations: MatrixVariation[] = combinations.map((c, idx) => ({
    index: idx,
    prompt: c.prompt.replace(/\s*,\s*,/g, ', ').replace(/^\s*,\s*/, '').trim(),
    label: c.diffs.join(' + ') || `Вариант #${idx + 1}`,
    diffs: c.diffs,
  }));

  return {
    hasMatrix: true,
    totalVariations: variations.length,
    bracketCount: matches.length,
    variations,
  };
}

/**
 * Generates an X/Y parameter grid over Steps and CFG values (e.g. Steps [4, 8] x CFG [1.0, 2.5]).
 */
export function buildXYParameterMatrix(
  prompt: string,
  stepsValues: number[],
  cfgValues: number[],
  maxLimit = 16
): MatrixVariation[] {
  const cleanPrompt = (prompt || '').trim();
  const validSteps = stepsValues.filter((n) => Number.isFinite(n) && n >= 1 && n <= 50);
  const validCfgs = cfgValues.filter((n) => Number.isFinite(n) && n >= 0.5 && n <= 25);

  if (validSteps.length === 0 || validCfgs.length === 0) return [];

  const variations: MatrixVariation[] = [];
  let idx = 0;

  for (const s of validSteps) {
    for (const c of validCfgs) {
      if (variations.length >= maxLimit) break;
      variations.push({
        index: idx++,
        prompt: cleanPrompt,
        label: `Steps ${s} · CFG ${c.toFixed(1)}`,
        diffs: [`Steps: ${s}`, `CFG: ${c.toFixed(1)}`],
        steps: s,
        cfg: c,
      });
    }
  }

  return variations;
}
