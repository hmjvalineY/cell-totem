import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { renderTotem } from '../src/render.js';
import { FIXTURES } from './fixtures.js';
import { IMPLEMENTED } from '../src/traits.js';

test('同一組資料畫兩次，SVG 一字不差', () => {
  const a = renderTotem(FIXTURES[0]);
  const b = renderTotem(FIXTURES[0]);
  assert.equal(a.svg, b.svg);
});

test('姓名寫法不同（多空白）仍是同一張圖', () => {
  const a = renderTotem({ ...FIXTURES[0], name: '王小明' });
  const b = renderTotem({ ...FIXTURES[0], name: '王 小 明' });
  assert.equal(a.svg, b.svg);
});

test('全班 40 人：種子雜湊都不同，SVG 都不同', () => {
  const hashes = new Set();
  const svgs = new Set();
  for (let i = 1; i <= 40; i++) {
    // 刻意讓全班同名同生日，只靠座號區分
    const r = renderTotem({ classCode: '301', secret: 'K', name: '同名', birthday: '2008-01-01', seat: String(i) });
    hashes.add(r.hashHex);
    svgs.add(r.svg);
  }
  assert.equal(hashes.size, 40);
  assert.equal(svgs.size, 40);
});

test('密語不同，圖就不同', () => {
  const a = renderTotem({ ...FIXTURES[0], secret: 'AAA' });
  const b = renderTotem({ ...FIXTURES[0], secret: 'BBB' });
  assert.notEqual(a.svg, b.svg);
});

test('SVG 與檔名不含個資（未勾選加印姓名時）', () => {
  for (const fx of FIXTURES) {
    const r = renderTotem(fx);
    assert.ok(!r.svg.includes(fx.name.replace(/\s/g, '')), '不應含姓名');
    assert.ok(!r.svg.includes(fx.birthday.replace(/-/g, '')), '不應含生日');
    assert.ok(!r.svg.includes('<metadata') && !r.svg.includes('<!--'));
    assert.ok(!r.fileBase.includes(fx.birthday.replace(/-/g, '')));
  }
});

test('加印姓名時只多姓名，且會跳脫特殊字元', () => {
  const r = renderTotem({ ...FIXTURES[0], name: '<b>&小明' }, { label: true });
  assert.ok(r.svg.includes('&lt;b&gt;&amp;小明'));
  assert.ok(r.svg.includes('viewBox="0 0 1000 1140"'));
});

test('每個類別都畫得出來，物種卡欄位齊全', () => {
  const seen = new Set();
  for (let i = 1; i <= 80; i++) {
    const r = renderTotem({ classCode: 'F', secret: 'K', name: `類${i}`, birthday: '2008-04-04', seat: String(i) });
    seen.add(r.traits.family);
    assert.ok(r.card.zhName && r.card.latinName);
    for (const [k, v] of r.card.lines) assert.ok(k && v && !v.includes('undefined'), `${r.traits.family} 卡片欄位：${k}=${v}`);
  }
  assert.deepEqual([...seen].sort(), [...IMPLEMENTED].sort());
});

test('圖案不超出畫布（座標都在 0～1000 內）', () => {
  for (let i = 1; i <= 200; i++) {
    const r = renderTotem({ classCode: 'B', secret: 'K', name: `測${i}`, birthday: '2008-03-03', seat: String(((i - 1) % 99) + 1) });
    // 只檢查絕對座標（M、L 指令後的數字）
    for (const m of r.svg.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) {
      const x = Number(m[1]);
      const y = Number(m[2]);
      assert.ok(x >= 0 && x <= 1000 && y >= 0 && y <= 1000, `第 ${i} 張超出：${x},${y}`);
    }
  }
});

test('黃金測試：20 組固定資料與存檔一字不差', () => {
  FIXTURES.forEach((fx, i) => {
    const file = new URL(`./golden/${String(i + 1).padStart(2, '0')}.svg`, import.meta.url);
    assert.ok(existsSync(file), '缺少黃金檔，請先執行 npm run golden:update');
    assert.equal(renderTotem(fx).svg, readFileSync(file, 'utf8'), `第 ${i + 1} 組輸出變了`);
  });
});
