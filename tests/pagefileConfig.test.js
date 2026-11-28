import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Pagefile configuration utility exists and sets safe bounds for Wan 2.1 14B', () => {
  const batPath = path.resolve('fix_pagefile.bat');
  const ps1Path = path.resolve('fix_pagefile.ps1');
  assert.ok(fs.existsSync(batPath), 'fix_pagefile.bat must exist in project root');
  assert.ok(fs.existsSync(ps1Path), 'fix_pagefile.ps1 must exist in project root');

  const ps1Content = fs.readFileSync(ps1Path, 'utf8');
  assert.ok(ps1Content.includes('32768'), 'Pagefile initial size should be at least 32GB (32768 MB)');
  assert.ok(ps1Content.includes('49152'), 'Pagefile maximum size should be at least 48GB (49152 MB)');
  assert.ok(ps1Content.includes('Win32_PageFileSetting'), 'Script must target Win32_PageFileSetting');
  assert.ok(ps1Content.includes('PagingFiles'), 'Script must persist to Session Manager Memory Management registry');

  const batContent = fs.readFileSync(batPath, 'utf8');
  assert.ok(batContent.includes('fix_pagefile.ps1'), 'fix_pagefile.bat must invoke fix_pagefile.ps1');
});
