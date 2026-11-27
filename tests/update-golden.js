// 重新產生黃金檔。⚠ v1 鎖版後不可再執行，除非是刻意開新版本。
import { mkdirSync, writeFileSync } from 'node:fs';
import { renderTotem } from '../src/render.js';
import { FIXTURES } from './fixtures.js';

const dir = new URL('./golden/', import.meta.url);
mkdirSync(dir, { recursive: true });
FIXTURES.forEach((fx, i) => {
  const r = renderTotem(fx);
  writeFileSync(new URL(`${String(i + 1).padStart(2, '0')}.svg`, dir), r.svg);
});
console.log(`已寫入 ${FIXTURES.length} 個黃金檔`);
