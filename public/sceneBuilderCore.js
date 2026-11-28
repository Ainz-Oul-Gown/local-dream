/**
 * Scene Builder Core - High-performance token manipulation and prompt algebra
 * Zero-dependency, purely functional, safe against regex injection
 */

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Normalizes tag for flexible matching (spaces vs underscores, case insensitive)
 */
function createTagPattern(tag) {
  // Support matching either space or underscore interchangeably
  const parts = tag.split(/[\s_]+/).map(p => escapeRegex(p));
  const flexible = parts.join('[\\s_]+');
  return flexible;
}

/**
 * Cleans extra commas, redundant spaces, and trailing separators from prompt
 */
export function cleanPrompt(prompt) {
  if (!prompt || typeof prompt !== 'string') return '';
  return prompt
    .split(',')
    .map(chunk => chunk.trim())
    .filter(chunk => chunk.length > 0)
    .join(', ');
}

/**
 * Parses all prompt tokens with weights and ranges
 */
export function parsePromptTokens(prompt) {
  if (!prompt || typeof prompt !== 'string') return [];
  const tokens = [];
  const chunks = prompt.split(',');
  let currentOffset = 0;

  for (const rawChunk of chunks) {
    const trimmed = rawChunk.trim();
    if (trimmed.length > 0) {
      // Check for weighted pattern: (tag:weight)
      const weightMatch = trimmed.match(/^\((.+?):([0-9.]+)\)$/);
      if (weightMatch) {
        tokens.push({
          raw: trimmed,
          tag: weightMatch[1].trim(),
          weight: parseFloat(weightMatch[2]) || 1.0
        });
      } else {
        // Parentheses without colon: ((tag)) or (tag)
        const parenMatch = trimmed.match(/^\(+([^(]+?)\)+$/);
        if (parenMatch) {
          tokens.push({
            raw: trimmed,
            tag: parenMatch[1].trim(),
            weight: 1.0
          });
        } else {
          tokens.push({
            raw: trimmed,
            tag: trimmed,
            weight: 1.0
          });
        }
      }
    }
  }

  return tokens;
}

/**
 * Checks if a tag is present in the prompt (as bare tag or with weight)
 */
export function isTagInPrompt(prompt, tag) {
  if (!prompt || !tag) return false;
  const pattern = createTagPattern(tag);
  // Match as complete tag delimited by comma, paren, colon or string boundary
  const regex = new RegExp(`(?:^|[,(])\\s*(?:\\(${pattern}(?::[0-9.]+)?\\)|${pattern})\\s*(?=[,):]|$)`, 'i');
  return regex.test(prompt);
}

/**
 * Retrieves the weight of a tag if present in the prompt, or null if absent
 */
export function getTagWeight(prompt, tag) {
  if (!prompt || !tag) return null;
  const pattern = createTagPattern(tag);
  // Look for weighted format first: (tag:1.2)
  const weightedRegex = new RegExp(`(?:^|[,(])\\s*\\(${pattern}\\s*:\\s*([0-9.]+)\\)\\s*(?=[,):]|$)`, 'i');
  const match = prompt.match(weightedRegex);
  if (match) {
    const val = parseFloat(match[1]);
    return isNaN(val) ? 1.0 : val;
  }

  // Look for unweighted format
  if (isTagInPrompt(prompt, tag)) {
    return 1.0;
  }

  return null;
}

/**
 * Toggles a tag in the prompt. If present, removes it. If absent, appends it.
 */
export function toggleTagInPrompt(prompt, tag, defaultWeight = 1.0) {
  if (!tag) return prompt || '';
  const currentPrompt = prompt || '';

  if (isTagInPrompt(currentPrompt, tag)) {
    // Remove the tag cleanly along with its bounding comma
    const pattern = createTagPattern(tag);
    const regex = new RegExp(`(?:^|[,(])\\s*(?:\\(${pattern}(?::[0-9.]+)?\\)|${pattern})\\s*(?=[,):]|$)`, 'gi');
    const removed = currentPrompt.replace(regex, ',');
    return cleanPrompt(removed);
  } else {
    // Append the tag
    const tagToAppend = defaultWeight !== 1.0 ? `(${tag}:${defaultWeight.toFixed(1)})` : tag;
    return cleanPrompt(currentPrompt ? `${currentPrompt}, ${tagToAppend}` : tagToAppend);
  }
}

/**
 * Updates the weight of a tag in the prompt, or adds it if not present
 */
export function setTagWeightInPrompt(prompt, tag, newWeight) {
  if (!tag) return prompt || '';
  const currentPrompt = prompt || '';
  const pattern = createTagPattern(tag);
  const rounded = Math.round(newWeight * 10) / 10;
  const replacement = rounded === 1.0 ? tag : `(${tag}:${rounded.toFixed(1)})`;

  if (isTagInPrompt(currentPrompt, tag)) {
    // Replace existing instance cleanly
    const regex = new RegExp(`\\(${pattern}(?::[0-9.]+)?\\)|(?:(?<=^|[,(])\\s*${pattern}\\s*(?=[,):]|$))`, 'gi');
    const updated = currentPrompt.replace(regex, replacement);
    return cleanPrompt(updated);
  } else {
    // Append with weight
    return cleanPrompt(currentPrompt ? `${currentPrompt}, ${replacement}` : replacement);
  }
}

/**
 * Applies a list of preset tags to the prompt, avoiding duplicates
 */
export function applyPresetToPrompt(prompt, presetTags) {
  let result = prompt || '';
  for (const tag of presetTags) {
    if (!isTagInPrompt(result, tag)) {
      result = cleanPrompt(result ? `${result}, ${tag}` : tag);
    }
  }
  return result;
}
