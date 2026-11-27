// 各類生物共用的極座標幾何工具。
//
// 對稱：所有角度都取 2π·j/N（或再加半格），N 是對稱數 n 的倍數，
// 外形函數對 t = 0 左右對稱，所以整張圖同時具有 n 輻旋轉對稱和 n 條鏡像對稱軸。
//
// 可重現性：亂數只用 sfc32（整數運算）。各種「數量」只用加減乘除計算，
// 不經過 sin/cos（不同瀏覽器的 sin/cos 末位可能不同），確保每支手機長出同一張圖。

import { CX, CY, circleD, polyD } from '../svg.js';

export const TAU = Math.PI * 2;

/** 外形：回傳 rOut(t)，t 是與正上方的夾角（順時針） */
function makeOutline(shape, n, lobe, R) {
  if (shape === 'circle') return () => R;
  if (shape === 'lobed') return (t) => R * (1 - (lobe * (1 - Math.cos(n * t))) / 2);
  // polygon：圓角多邊形
  const step = TAU / n;
  const half = step / 2;
  const apothem = R * Math.cos(half * 0.82);
  return (t) => {
    const u = (((t + half) % step) + step) % step - half; // 與最近頂點的夾角
    return Math.min(R, apothem / Math.cos(half - Math.abs(u)));
  };
}

/** 平均半徑的近似值（只用乘法，給「數量」計算用） */
function meanRadius(shape, n, lobe, R) {
  if (shape === 'circle') return R;
  if (shape === 'lobed') return R * (1 - lobe / 2);
  return R * (0.74 + 0.015 * n);
}

/** N 個等分角度；off = 0.5 表示錯開半格 */
export const angles = (N, off = 0) => Array.from({ length: N }, (_, j) => ((j + off) * TAU) / N);

/** 沿 t 方向的單位向量 */
export const dir = (t) => [Math.sin(t), -Math.cos(t)];

/** 向量相加：p + q·s */
export const add = (p, q, s = 1) => [p[0] + q[0] * s, p[1] + q[1] * s];

/** 正六邊形，一個頂點朝徑向 t（鏡像後仍朝徑向，維持對稱） */
export function hexD(x, y, r, t) {
  const pts = [];
  for (let k = 0; k < 6; k++) {
    const a = t + (k * Math.PI) / 3;
    pts.push([x + r * Math.sin(a), y - r * Math.cos(a)]);
  }
  return polyD(pts);
}

/** 沿圓周排成一列列的點（蜂巢狀交錯），回傳 [{ rho, t, N, row }] */
export function hexRows(n, Rbar, a, b, spacing) {
  const rows = Math.max(1, Math.floor(((b - a) * Rbar) / (spacing * 0.9)));
  const out = [];
  for (let i = 0; i < rows; i++) {
    const rho = a + ((i + 0.5) * (b - a)) / rows;
    const N = n * Math.max(1, Math.round((TAU * rho * Rbar) / (n * spacing)));
    for (const t of angles(N, i % 2 === 0 ? 0 : 0.5)) out.push({ rho, t, N, row: i });
  }
  return out;
}

/** 極座標空間：ρ = 1 是外形邊緣 */
export function makeSpace({ shape, n, lobe = 0, R }) {
  const rOut = makeOutline(shape, n, lobe, R);
  const Rbar = meanRadius(shape, n, lobe, R);
  const P = (rho, t) => {
    const r = rho * rOut(t);
    return [CX + r * Math.sin(t), CY - r * Math.cos(t)];
  };
  const ring = (rho) => {
    if (shape === 'circle') return circleD(CX, CY, rho * R);
    const pts = [];
    for (let i = 0; i < 360; i++) pts.push(P(rho, (i / 360) * TAU));
    return polyD(pts);
  };
  const annulus = (a, b) => ring(b) + ring(a);
  const wedge = (a, b, t0, t1) => {
    const m = Math.max(6, Math.ceil(((t1 - t0) / TAU) * 240));
    const pts = [];
    for (let i = 0; i <= m; i++) pts.push(P(b, t0 + ((t1 - t0) * i) / m));
    for (let i = m; i >= 0; i--) pts.push(P(a, t0 + ((t1 - t0) * i) / m));
    return polyD(pts);
  };
  return { rOut, Rbar, P, ring, annulus, wedge };
}

/** 把 [ρa, ρb] 依隨機權重切成 count 段，回傳 count+1 個邊界 */
export function splitBounds(rng, count, a, b) {
  const weights = Array.from({ length: count }, () => rng.range(0.7, 1.5));
  const wsum = weights.reduce((s, w) => s + w, 0);
  const bounds = [a];
  let acc = 0;
  for (const w of weights) {
    acc += w;
    bounds.push(a + ((b - a) * acc) / wsum);
  }
  bounds[count] = b;
  return bounds;
}
