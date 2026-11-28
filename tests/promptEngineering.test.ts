import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalizePrompt } from '../src/utils/promptCanonicalizer.ts';
import { parsePromptForRibbon, updateTagWeight, reorderRibbonTokens } from '../src/utils/tokenRibbonParser.ts';
import { isShieldLayerActive, toggleShieldLayer } from '../src/utils/antiDefectShield.ts';
import { containsCyrillic, searchRussianConcepts } from '../src/utils/ruDanbooruDictionary.ts';
import { parsePromptMatrix, buildXYParameterMatrix } from '../src/utils/promptMatrix.ts';
import { sanitizeAndImportPresets, sanitizeString } from '../src/utils/promptVault.ts';
import { buildBinaryMaskFromOverlayRgba, invertOverlayMaskRgba } from '../src/components/InpaintCanvas.tsx';
import { calculateAdaptiveCooldown } from '../src/utils/npuThermalGuard.ts';

test('1. Prompt Canonicalizer orders tags according to SD/NPU pipeline', () => {
  const raw = 'rain, 1girl, masterpiece, tights, cinematic light, standing';
  const result = canonicalizePrompt(raw);

  assert.equal(
    result.formatted,
    'masterpiece, 1girl, tights, standing, rain, cinematic light'
  );
  assert.equal(result.changedCount > 0, true);
});

test('1b. Canonicalizer preserves weights and deduplicates tags', () => {
  const rawWithWeights = '(masterpiece:1.2), 1girl, rain, (tights:1.15), 1girl, rain';
  const result = canonicalizePrompt(rawWithWeights);

  assert.equal(
    result.formatted,
    '(masterpiece:1.2), 1girl, (tights:1.15), rain'
  );
});

test('2. Token Ribbon correctly parses tags, weights, and categories', () => {
  const prompt = 'masterpiece, (1girl:1.2), [cyberpunk city | tokyo street]';
  const tokens = parsePromptForRibbon(prompt);

  assert.equal(tokens.length, 3);
  assert.equal(tokens[0].cleanName, 'masterpiece');
  assert.equal(tokens[0].category, 'quality_prefix');
  assert.equal(tokens[0].weight, 1.0);

  assert.equal(tokens[1].cleanName, '1girl');
  assert.equal(tokens[1].category, 'subject');
  assert.equal(tokens[1].weight, 1.2);

  assert.equal(tokens[2].isMatrix, true);
});

test('2b. Token Ribbon weight adjustment and reordering', () => {
  const prompt = '1girl, tights, city';
  const tokens = parsePromptForRibbon(prompt);

  const adjusted = updateTagWeight(tokens, 1, 0.1);
  assert.equal(adjusted.newPrompt, '1girl, (tights:1.1), city');

  const reordered = reorderRibbonTokens(tokens, 2, 0);
  assert.equal(reordered.newPrompt, 'city, 1girl, tights');
});

test('3. Anti-Defect Shield toggles layers cleanly without corrupting prompt', () => {
  let neg = 'custom_bad_tag, lowres';
  assert.equal(isShieldLayerActive(neg, 'anatomy'), false);

  neg = toggleShieldLayer(neg, 'anatomy');
  assert.equal(isShieldLayerActive(neg, 'anatomy'), true);
  assert.match(neg, /bad hands/);
  assert.match(neg, /custom_bad_tag/);

  neg = toggleShieldLayer(neg, 'anatomy');
  assert.equal(isShieldLayerActive(neg, 'anatomy'), false);
  assert.match(neg, /custom_bad_tag/);
  assert.doesNotMatch(neg, /bad hands/);
});

test('4. Russian to Danbooru dictionary matches Russian terms', () => {
  assert.equal(containsCyrillic('колготки'), true);
  assert.equal(containsCyrillic('tights'), false);

  const resultsTights = searchRussianConcepts('колготки');
  assert.equal(resultsTights.length > 0, true);
  assert.equal(resultsTights[0].name, 'tights');

  const resultsRain = searchRussianConcepts('дождь');
  assert.equal(resultsRain.length > 0, true);
  assert.equal(resultsRain[0].name, 'rain');

  const resultsBack = searchRussianConcepts('вид сзади');
  assert.equal(resultsBack.length > 0, true);
  assert.equal(resultsBack[0].name, 'from_behind');

  const resultsArm = searchRussianConcepts('кибер-рука');
  assert.equal(resultsArm.length > 0, true);
  assert.equal(resultsArm[0].name, 'cybernetic_arm');
});

test('5. Prompt Matrix generates combinations for A/B testing', () => {
  const prompt = '1girl, [black tights | white tights], cyberpunk street';
  const result = parsePromptMatrix(prompt);

  assert.equal(result.hasMatrix, true);
  assert.equal(result.totalVariations, 2);
  assert.equal(result.variations[0].prompt, '1girl, black tights, cyberpunk street');
  assert.equal(result.variations[1].prompt, '1girl, white tights, cyberpunk street');
  assert.equal(result.variations[0].label, 'black tights');
  assert.equal(result.variations[1].label, 'white tights');
});

test('6. Prompt Vault sanitization prevents XSS and prototype pollution', () => {
  const clean = sanitizeString('<script>alert("xss")</script>Hello <b>World</b>');
  assert.equal(clean.includes('<script>'), false);
  assert.equal(clean.includes('<b>'), false);
  assert.equal(clean.includes('Hello World'), true);

  const maliciousJson = '{"__proto__": {"admin": true}, "presets": [{"name": "Test", "prompt": "masterpiece"}]}';
  const res = sanitizeAndImportPresets(maliciousJson);
  assert.equal(res.success, false);
  assert.match(res.error || '', /потенциально вредоносные/);
});

test('7. Inpaint mask generator outputs black for unpainted pixels and white only for brush strokes', () => {
  const overlay = new Uint8ClampedArray([
    0, 0, 0, 0,
    255, 255, 255, 216,
  ]);
  const binaryMask = buildBinaryMaskFromOverlayRgba(overlay);

  assert.equal(binaryMask[0], 0);
  assert.equal(binaryMask[1], 0);
  assert.equal(binaryMask[2], 0);
  assert.equal(binaryMask[3], 255);

  assert.equal(binaryMask[4], 255);
  assert.equal(binaryMask[5], 255);
  assert.equal(binaryMask[6], 255);
  assert.equal(binaryMask[7], 255);
});

test('8. Cold-Start Aware NPU Thermal Guard ignores slow Frame 1 (20s) and uses Frame 2+ (10s) as warm baseline', () => {
  // Frame 1 takes 20,000ms (cold start: QNN graph init + weight load)
  const afterFrame1 = calculateAdaptiveCooldown([20000], 600, true);
  assert.equal(afterFrame1.coldStartMs, 20000);
  assert.equal(afterFrame1.warmBaselineMs, null);
  assert.equal(afterFrame1.status, 'warmup');
  assert.equal(afterFrame1.cooldownMs, 600);

  // Frame 2 takes 10,000ms (warm NPU execution) -> becomes warm baseline!
  const afterFrame2 = calculateAdaptiveCooldown([20000, 10000], 600, true);
  assert.equal(afterFrame2.coldStartMs, 20000);
  assert.equal(afterFrame2.warmBaselineMs, 10000);
  assert.equal(afterFrame2.status, 'optimal');
  assert.equal(afterFrame2.cooldownMs, 600);

  // Frame 3 takes 10,500ms (+5% vs 10s warm baseline) -> still optimal
  const afterFrame3 = calculateAdaptiveCooldown([20000, 10000, 10500], 600, true);
  assert.equal(afterFrame3.status, 'optimal');
  assert.equal(afterFrame3.cooldownMs, 600);

  // Frame 4 slows down to 15,000ms (+50% vs ~10s warm baseline) -> thermal throttling detected!
  const afterFrame4 = calculateAdaptiveCooldown([20000, 10000, 10000, 15000], 600, true);
  assert.equal(afterFrame4.status, 'throttling');
  assert.equal(afterFrame4.slowdownPct, 50);
  assert.equal(afterFrame4.cooldownMs > 600, true);
});

test('9. X/Y Parameter Matrix builds Steps × CFG grid combinations', () => {
  const vars = buildXYParameterMatrix('1girl, cyberpunk', [4, 8], [1.0, 2.5]);
  assert.equal(vars.length, 4);
  assert.equal(vars[0].steps, 4);
  assert.equal(vars[0].cfg, 1.0);
  assert.equal(vars[3].steps, 8);
  assert.equal(vars[3].cfg, 2.5);
});

test('10. Inpaint invertOverlayMaskRgba swaps painted and unpainted pixels', () => {
  const overlay = new Uint8ClampedArray([
    0, 0, 0, 0,       // Unpainted pixel
    255, 255, 255, 216 // Painted pixel
  ]);
  const inverted = invertOverlayMaskRgba(overlay);
  assert.equal(inverted[3], 216); // Unpainted became painted
  assert.equal(inverted[7], 0);   // Painted became unpainted
});

