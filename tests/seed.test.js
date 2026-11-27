import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  normalizeName, normalizeBirthday, normalizeSeat, buildSeedInput, sha256, toHex, sfc32FromBytes,
} from '../src/seed.js';
import { traitsFromHash, IMPLEMENTED } from '../src/traits.js';
import { PALETTES } from '../src/palette.js';

test('姓名正規化：半形空白、全形空白、無空白得到相同結果', () => {
  assert.equal(normalizeName('王 小明'), '王小明');
  assert.equal(normalizeName('王　小明'), '王小明');
  assert.equal(normalizeName(' 王小明 '), '王小明');
  assert.equal(normalizeName('ＡＭＹ'), 'AMY'); // 全形英文轉半形
});

test('生日正規化', () => {
  assert.equal(normalizeBirthday('2008-05-12'), '20080512');
  assert.equal(normalizeBirthday('2008/5/12'), '20080512');
  assert.equal(normalizeBirthday('20080512'), '20080512');
  assert.equal(normalizeBirthday('2008-02-30'), null);
  assert.equal(normalizeBirthday(''), null);
});

test('座號正規化', () => {
  assert.equal(normalizeSeat('7'), '07');
  assert.equal(normalizeSeat('７'), '07'); // 全形數字
  assert.equal(normalizeSeat('0'), null);
  assert.equal(normalizeSeat('100'), null);
  assert.equal(normalizeSeat('a'), null);
});

test('種子字串格式與錯誤訊息', () => {
  const ok = buildSeedInput({ classCode: '301', secret: 'ab12', name: '王 小明', birthday: '2008-05-12', seat: '7' });
  assert.equal(ok.input, 'v1|301|AB12|王小明|20080512|07');
  const bad = buildSeedInput({ classCode: '', secret: '', name: '', birthday: 'x', seat: '0' });
  assert.equal(bad.ok, false);
  assert.equal(bad.errors.length, 4);
});

test('SHA-256 與 Node 內建結果一致（含中文、區塊邊界長度）', () => {
  const samples = ['', 'abc', 'v1|301|AB12|王小明|20080512|07', '甲'.repeat(18), 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(64), 'y'.repeat(200)];
  for (const s of samples) {
    assert.equal(toHex(sha256(s)), createHash('sha256').update(s, 'utf8').digest('hex'), `長度 ${s.length}`);
  }
});

test('sfc32 相同種子產生相同序列', () => {
  const h = sha256('seed');
  const a = sfc32FromBytes(h.subarray(16));
  const b = sfc32FromBytes(h.subarray(16));
  for (let i = 0; i < 100; i++) assert.equal(a.next(), b.next());
});

test('特徵分布：1 萬組輸入，對稱數 3～12、每種配色、環帶數都有出現', () => {
  const sym = new Map();
  const pal = new Map();
  const rings = new Map();
  const fam = new Map();
  for (let i = 0; i < 10000; i++) {
    const t = traitsFromHash(sha256(`v1|TEST|K|學生${i}|20080101|${i % 99}`));
    fam.set(t.family, (fam.get(t.family) || 0) + 1);
    sym.set(t.symmetry, (sym.get(t.symmetry) || 0) + 1);
    pal.set(t.paletteIndex, (pal.get(t.paletteIndex) || 0) + 1);
    rings.set(t.rings, (rings.get(t.rings) || 0) + 1);
  }
  assert.deepEqual([...sym.keys()].sort((a, b) => a - b), [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.equal(pal.size, PALETTES.length);
  assert.deepEqual([...rings.keys()].sort(), [2, 3, 4, 5]);
  for (const v of sym.values()) assert.ok(v > 800 && v < 1200, `對稱數分布不均：${v}`);
  assert.deepEqual([...fam.keys()].sort(), [...IMPLEMENTED].sort());
  const even = 10000 / IMPLEMENTED.length;
  for (const v of fam.values()) assert.ok(Math.abs(v - even) < even * 0.1, `類別分布不均：${v}`);
});
