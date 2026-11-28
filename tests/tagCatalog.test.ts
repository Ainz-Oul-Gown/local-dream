import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CATALOG_CATEGORIES } from '../src/components/TagCatalog.tsx';
import { isTagInPrompt, toggleTagInPrompt } from '../public/sceneBuilderCore.js';
import { detectTagCategory } from '../src/utils/promptCanonicalizer.ts';
import { getCategoryBadge } from '../src/utils/tokenRibbonParser.ts';
import { RU_DANBOORU_ENTRIES } from '../src/utils/ruDanbooruDictionary.ts';
import {
  generateStructuredRandomPrompt,
  rerollSingleSlotInPrompt,
  getDanbooruGeneratorStats,
} from '../src/utils/randomPromptGenerator.ts';

test('TagCatalog categories are properly defined and have tags', () => {
  assert.ok(CATALOG_CATEGORIES.length >= 6);
  const clothing = CATALOG_CATEGORIES.find((c) => c.id === 'clothing');
  assert.ok(clothing);
  assert.ok(clothing.tags.some((t) => t.tag === 'tights'));
  assert.ok(clothing.tags.some((t) => t.tag === 'black tights'));
});

test('TagCatalog tag toggle appends and removes tags cleanly', () => {
  let prompt = 'masterpiece, 1girl';

  // Toggle 'tights' -> adds tights
  prompt = toggleTagInPrompt(prompt, 'tights');
  assert.equal(prompt, 'masterpiece, 1girl, tights');
  assert.equal(isTagInPrompt(prompt, 'tights'), true);

  // Toggle 'tights' again -> removes tights
  prompt = toggleTagInPrompt(prompt, 'tights');
  assert.equal(prompt, 'masterpiece, 1girl');
  assert.equal(isTagInPrompt(prompt, 'tights'), false);
});

test('Zero gray fallback: 100% of TagCatalog, Russian dictionary, and 6705 Danbooru tags have specific types', () => {
  for (const cat of CATALOG_CATEGORIES) {
    for (const item of cat.tags) {
      const detected = detectTagCategory(item.tag);
      assert.notEqual(
        detected,
        'general',
        `TagCatalog tag "${item.tag}" (${cat.id}) should not be generic 'general'`
      );
    }
  }

  for (const entry of RU_DANBOORU_ENTRIES) {
    const detected = detectTagCategory(entry.tag);
    assert.notEqual(
      detected,
      'general',
      `RU_DANBOORU_ENTRIES tag "${entry.tag}" should not be generic 'general'`
    );
  }

  const danbooruTags = JSON.parse(fs.readFileSync('server/danbooru_tags.json', 'utf8'));
  assert.ok(danbooruTags.length >= 6700);
  for (const item of danbooruTags) {
    const detected = detectTagCategory(item.name);
    assert.notEqual(
      detected,
      'general',
      `Danbooru catalog tag "${item.name}" (cat=${item.category}) should not fall back to gray 'general'`
    );
  }
});

test('getCategoryBadge distinguishes Одежда, Внешность, Персонаж, Франшиза, Автор, and Матрица', () => {
  assert.equal(getCategoryBadge(detectTagCategory('black tights'), 'black tights').label, 'Одежда');
  assert.equal(getCategoryBadge(detectTagCategory('long hair'), 'long hair').label, 'Внешность');
  assert.equal(getCategoryBadge(detectTagCategory('hatsune miku'), 'hatsune miku').label, 'Персонаж');
  assert.equal(getCategoryBadge(detectTagCategory('genshin impact'), 'genshin impact').label, 'Франшиза');
  assert.equal(getCategoryBadge(detectTagCategory('haruhisky'), 'haruhisky').label, 'Автор');
  assert.equal(getCategoryBadge('general', '[black tights | white tights]').label, 'Матрица');
});

test('Structured Danbooru Random Prompt Generator creates complete scene with all slots from 6705-tag database', () => {
  const stats = getDanbooruGeneratorStats();
  assert.ok(stats.totalTags >= 6700);
  assert.ok(stats.charactersCount >= 1400);

  const ocResult = generateStructuredRandomPrompt({ characterMode: 'oc_girl', includeSpicy: false });
  assert.ok(ocResult.prompt.length > 50);
  assert.ok(ocResult.slots.quality.length > 0, 'Should include quality slot');
  assert.ok(ocResult.slots.subject.length > 0, 'Should include subject slot');
  assert.ok(ocResult.slots.appearance.length > 0, 'Should include appearance slot');
  assert.ok(ocResult.slots.clothing.length > 0, 'Should include clothing slot');
  assert.ok(ocResult.slots.action_pose.length > 0, 'Should include action_pose slot');
  assert.ok(ocResult.slots.environment.length > 0, 'Should include environment slot');
  assert.ok(ocResult.slots.style_lighting.length > 0, 'Should include style_lighting slot');

  const charResult = generateStructuredRandomPrompt({ characterMode: 'danbooru_char' });
  assert.ok(charResult.slots.subject.includes('1girl'));
  assert.ok(charResult.slots.subject.length >= 3);
});

test('Single-slot reroll updates only the target category while preserving other prompt tags', () => {
  const basePrompt = 'masterpiece, 1girl, silver hair, black tights, standing, rain, cinematic lighting';
  const { newPrompt } = rerollSingleSlotInPrompt(basePrompt, 'environment', { characterMode: 'oc_girl' });

  // Preserves character, hair, clothing, pose, and lighting
  assert.match(newPrompt, /1girl/);
  assert.match(newPrompt, /silver hair/);
  assert.match(newPrompt, /black tights/);
  assert.match(newPrompt, /standing/);
  assert.match(newPrompt, /cinematic lighting/);
});

