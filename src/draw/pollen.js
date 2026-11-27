// 花粉粒（極面觀）：外形 → 外壁紋飾 → 外壁層（柱狀層）→ 萌發孔／萌發溝 → 外框與外壁刺。
// 對稱與可重現性的原則見 geometry.js。

import { CX, CY, circleD, polyD, ellipseD } from '../svg.js';
import { TAU, angles, dir, add, hexD, hexRows, makeSpace } from './geometry.js';

const R = 400; // 外框半徑，外圍留給外壁刺

export function drawPollen(traits, rng) {
  const n = traits.symmetry;

  // ---- 外形與萌發器官 ----
  // 瓣狀外形 → 萌發溝在凹口；多邊形 → 萌發孔在頂點（像山龍眼科的三孔花粉）
  let shape = 'circle';
  let lobe = 0;
  const sr = rng.next();
  if (n <= 6 && sr < 0.3) shape = 'polygon';
  else if (sr < 0.65) {
    shape = 'lobed';
    lobe = n <= 6 ? rng.range(0.12, 0.24) : rng.range(0.06, 0.12);
  }
  let aperture;
  if (shape === 'lobed') aperture = rng.pick(['colpi', 'colporate']);
  else if (shape === 'polygon') aperture = rng.pick(['pores', 'pores', 'colporate']);
  else aperture = rng.pick(['pores', 'colpi', 'colporate']);
  const apOff = shape === 'lobed' ? 0.5 : 0; // 瓣狀時溝在兩瓣之間

  const { Rbar, rOut, P, ring, annulus } = makeSpace({ shape, n, lobe, R });
  const rhoW = rng.range(0.84, 0.89); // 外壁層內緣
  const sculpture = rng.pick(['reticulate', 'echinate', 'verrucate', 'striate', 'foveolate']);

  const groups = [];
  const features = { shape, aperture, sculpture };

  // ---- 本體 ----
  groups.push({ items: [{ d: ring(1), fill: 'valve' }] });

  // ---- 外壁紋飾 ----
  const sc = [];
  if (sculpture === 'reticulate') {
    // 網紋：網眼（lumina）填第二底色，網脊（muri）就是留下的主體色；越靠邊緣網眼越小
    const s = rng.range(28, 44);
    const hex = rng.chance(0.5);
    sc.push({ d: circleD(CX, CY, s * 0.36), fill: 'alt' });
    for (const { rho, t } of hexRows(n, Rbar, 0.04 + s / Rbar / 2, rhoW - 0.01, s)) {
      const r = s * (hex ? 0.55 : 0.47) * (1 - (0.22 * rho) / rhoW);
      const [x, y] = P(rho, t);
      sc.push({ d: hex ? hexD(x, y, r, t) : circleD(x, y, r), fill: 'alt' });
    }
  } else if (sculpture === 'echinate') {
    // 刺狀：表面每根刺從上方看是一個圓點，外圍一圈暈
    const s = rng.range(42, 60);
    const spots = hexRows(n, Rbar, 0.1, rhoW - 0.04, s);
    for (const { rho, t } of spots) {
      const [x, y] = P(rho, t);
      sc.push({ d: circleD(x, y, 12), stroke: 'alt', sw: 4 });
    }
    sc.push({ d: circleD(CX, CY, 7), fill: 'accent', stroke: 'ink', sw: 2 });
    for (const { rho, t } of spots) {
      const [x, y] = P(rho, t);
      sc.push({ d: circleD(x, y, 6.5), fill: 'accent', stroke: 'ink', sw: 2 });
    }
    features.spineSpacing = s;
  } else if (sculpture === 'verrucate') {
    // 瘤狀：大小不一的圓瘤（同一圈大小相同，維持對稱）
    const s = rng.range(30, 46);
    const big = rng.range(0.28, 0.36);
    for (const { rho, t, row } of hexRows(n, Rbar, 0.05, rhoW - 0.02, s)) {
      const [x, y] = P(rho, t);
      sc.push({ d: circleD(x, y, s * big * (row % 2 === 0 ? 1 : 0.7)), fill: 'alt', stroke: 'ink', sw: 2.5 });
    }
  } else if (sculpture === 'striate') {
    // 條紋：沿外形平行的細脊
    const gap = rng.range(0.04, 0.07);
    for (let rho = rhoW - gap; rho > 0.08; rho -= gap) sc.push({ d: ring(rho), stroke: 'ink', sw: 3 });
    sc.push({ d: circleD(CX, CY, 0.06 * Rbar), fill: 'alt', stroke: 'ink', sw: 3 });
  } else {
    // 穴狀：平滑表面上稀疏的小穴
    const s = rng.range(22, 32);
    for (const { rho, t } of hexRows(n, Rbar, 0.03, rhoW - 0.02, s)) {
      const [x, y] = P(rho, t);
      sc.push({ d: circleD(x, y, 3.6), fill: 'ink' });
    }
  }
  groups.push({ items: sc });

  // ---- 外壁層：外層＋柱狀層（細小的放射柱）----
  const wall = [{ d: annulus(rhoW, 1), fill: 'alt', rule: 'evenodd' }];
  const Nc = n * Math.max(4, Math.round((TAU * Rbar) / (n * rng.range(9, 13))));
  for (const t of angles(Nc, 0.5)) {
    wall.push({ d: polyD([P(rhoW + 0.012, t), P(1 - 0.02, t)], false), stroke: 'ink', sw: 2 });
  }
  wall.push({ d: ring(rhoW), stroke: 'ink', sw: 3 });
  groups.push({ items: wall });

  // ---- 萌發孔／萌發溝 ----
  const ap = [];
  const tang = (TAU * 0.9 * Rbar) / n; // 相鄰萌發器官的距離
  if (aperture === 'pores') {
    const rp = Math.min(rng.range(22, 34), tang * 0.22);
    const rhoP = shape === 'polygon' ? 0.84 : 0.9;
    const operculum = rng.chance(0.5);
    for (const t of angles(n, apOff)) {
      const [x, y] = P(rhoP, t);
      ap.push({ d: circleD(x, y, rp * 1.5), fill: 'alt', stroke: 'ink', sw: 3 }); // 孔環
    }
    for (const t of angles(n, apOff)) {
      const [x, y] = P(rhoP, t);
      ap.push({ d: circleD(x, y, rp), fill: 'accent', stroke: 'ink', sw: 3 });
    }
    if (operculum) {
      for (const t of angles(n, apOff)) {
        const [x, y] = P(rhoP, t);
        ap.push({ d: circleD(x, y, rp * 0.38), fill: 'valve', stroke: 'ink', sw: 2 }); // 孔蓋
      }
    }
    features.operculum = operculum;
  } else {
    const c0 = rng.range(0.42, 0.66); // 萌發溝內端（越小溝越長）
    const w = Math.min(rng.range(10, 18), tang * 0.16);
    for (const t of angles(n, apOff)) {
      ap.push({ d: ellipseD(P(c0, t), P(1.005, t), w), fill: 'alt', stroke: 'ink', sw: 3 });
    }
    if (aperture === 'colporate') {
      const rho = (c0 + 1) / 2 + 0.03;
      for (const t of angles(n, apOff)) {
        const [x, y] = P(rho, t);
        ap.push({ d: circleD(x, y, w * 1.35), fill: 'accent', stroke: 'ink', sw: 2.5 }); // 內孔
      }
    }
    features.colpusLength = 1 - c0;
  }
  groups.push({ items: ap });

  // ---- 外框與外壁刺 ----
  const rim = [{ d: ring(1), stroke: 'ink', sw: 7 }];
  features.spines = 0;
  if (sculpture === 'echinate') {
    const s = features.spineSpacing;
    const N = n * Math.max(2, Math.round((TAU * Rbar) / (n * s * 0.7)));
    const len = rng.range(22, 38);
    const hw = rng.range(6, 9);
    for (const t of angles(N, 0.5)) {
      const u = dir(t);
      const v = [-u[1], u[0]];
      const rb = rOut(t) * 0.985;
      const B = [CX + rb * u[0], CY + rb * u[1]];
      rim.push({ d: polyD([add(B, v, hw), add(B, u, len), add(B, v, -hw)]), fill: 'valve', stroke: 'ink', sw: 2.5 });
    }
    features.spines = N;
  }
  groups.push({ items: rim });

  return { groups, features };
}
