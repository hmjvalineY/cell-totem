// 主要特徵直接取自雜湊的不同位元組（規格書 4.2），
// 讓種子的任何差異都會反映在大方向的外觀上。

import { PALETTES } from './palette.js';

export const FAMILIES = ['diatom', 'radiolarian', 'pollen'];

/** 已完成的類別（三類都完成；v1 鎖版後順序不可再改）。 */
export const IMPLEMENTED = FAMILIES;

export function traitsFromHash(hash) {
  return {
    family: IMPLEMENTED[hash[0] % IMPLEMENTED.length],
    symmetry: 3 + (hash[1] % 10), // 3～12 輻
    paletteIndex: hash[2] % PALETTES.length,
    rings: 2 + (hash[3] % 4), // 2～5 個環帶
  };
}
