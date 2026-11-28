import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanPrompt,
  parsePromptTokens,
  isTagInPrompt,
  getTagWeight,
  toggleTagInPrompt,
  setTagWeightInPrompt,
  applyPresetToPrompt
} from '../public/sceneBuilderCore.js';

describe('Scene Builder Core - Prompt Token Engine', () => {
  it('cleanPrompt properly collapses commas and removes edge spaces', () => {
    assert.equal(cleanPrompt('masterpiece, , best quality, , , 1girl, '), 'masterpiece, best quality, 1girl');
    assert.equal(cleanPrompt(', 1girl, , 8k uhd , ,'), '1girl, 8k uhd');
    assert.equal(cleanPrompt(''), '');
  });

  it('isTagInPrompt correctly identifies bare and weighted tags', () => {
    const prompt = 'masterpiece, (1girl:1.2), black tights, (cinematic lighting:0.9)';
    assert.equal(isTagInPrompt(prompt, '1girl'), true);
    assert.equal(isTagInPrompt(prompt, 'black tights'), true);
    assert.equal(isTagInPrompt(prompt, 'cinematic lighting'), true);
    assert.equal(isTagInPrompt(prompt, 'masterpiece'), true);
    assert.equal(isTagInPrompt(prompt, 'cyberpunk'), false);
    // Sub-phrase test: 'tights' must NOT match inside 'black tights'
    assert.equal(isTagInPrompt(prompt, 'tights'), false);
  });

  it('getTagWeight returns parsed weight or null if absent', () => {
    const prompt = 'masterpiece, (1girl:1.2), black tights, (cinematic lighting:0.85)';
    assert.equal(getTagWeight(prompt, '1girl'), 1.2);
    assert.equal(getTagWeight(prompt, 'cinematic lighting'), 0.85);
    assert.equal(getTagWeight(prompt, 'black tights'), 1.0);
    assert.equal(getTagWeight(prompt, 'absent_tag'), null);
  });

  it('toggleTagInPrompt appends tag when absent and removes when present', () => {
    let p = 'masterpiece, best quality';
    p = toggleTagInPrompt(p, 'tights');
    assert.equal(p, 'masterpiece, best quality, tights');

    // Toggling again should remove it cleanly
    p = toggleTagInPrompt(p, 'tights');
    assert.equal(p, 'masterpiece, best quality');

    // Should remove weighted tag cleanly
    p = 'masterpiece, (tights:1.3), best quality';
    p = toggleTagInPrompt(p, 'tights');
    assert.equal(p, 'masterpiece, best quality');
  });

  it('setTagWeightInPrompt updates existing tag weight or appends if new', () => {
    let p = 'masterpiece, tights, best quality';
    p = setTagWeightInPrompt(p, 'tights', 1.2);
    assert.equal(p, 'masterpiece, (tights:1.2), best quality');

    // Setting back to 1.0 removes parentheses
    p = setTagWeightInPrompt(p, 'tights', 1.0);
    assert.equal(p, 'masterpiece, tights, best quality');

    // Setting weight on absent tag appends it with weight
    p = setTagWeightInPrompt(p, 'cinematic lighting', 1.3);
    assert.equal(p, 'masterpiece, tights, best quality, (cinematic lighting:1.3)');
  });

  it('applyPresetToPrompt adds preset tags without duplicates', () => {
    const prompt = 'masterpiece, 1girl';
    const presetTags = ['1girl', 'cyberpunk warrior', 'neon rim lighting', 'rainy city'];
    const result = applyPresetToPrompt(prompt, presetTags);
    assert.equal(result, 'masterpiece, 1girl, cyberpunk warrior, neon rim lighting, rainy city');
  });
});
