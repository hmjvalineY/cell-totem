// 總入口：學生資料 → 種子 → 特徵 → 繪圖 → SVG ＋ 物種卡

import { buildSeedInput, sha256, rngFromHash, toHex } from './seed.js';
import { traitsFromHash } from './traits.js';
import { PALETTES } from './palette.js';
import { toSvg } from './svg.js';
import { describe } from './card.js';
import { drawDiatom } from './draw/diatom.js';
import { drawRadiolarian } from './draw/radiolarian.js';
import { drawPollen } from './draw/pollen.js';

const DRAWERS = { diatom: drawDiatom, radiolarian: drawRadiolarian, pollen: drawPollen };

/** 從已組好的種子字串畫圖（預覽牆、測試用） */
export function renderFromSeedInput(input, { label = null } = {}) {
  const hash = sha256(input);
  const traits = traitsFromHash(hash);
  const drawing = DRAWERS[traits.family](traits, rngFromHash(hash));
  const palette = PALETTES[traits.paletteIndex];
  return {
    svg: toSvg(drawing, palette, { label }),
    traits,
    features: drawing.features,
    card: describe(traits, drawing.features, palette),
    hashHex: toHex(hash),
  };
}

/** 學生資料 → 圖。回傳 { ok, errors } 或 { ok, svg, card, fileBase, ... } */
export function renderTotem(fields, { label = false } = {}) {
  const built = buildSeedInput(fields);
  if (!built.ok) return { ok: false, errors: built.errors };
  const r = renderFromSeedInput(built.input, { label: label ? built.parts.name : null });
  return {
    ok: true,
    ...r,
    fileBase: `${built.parts.classCode}-${built.parts.seat}-細胞圖騰`,
  };
}
