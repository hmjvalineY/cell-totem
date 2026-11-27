// 球形放射蟲（泡沫蟲目）：原生質 → 中央囊 → 數層同心格孔殼 → 外殼 → 輻射棘。
// 格孔用 evenodd 挖空，透出底下的原生質，看起來像鏤空的矽質骨骼。
// 對稱與可重現性的原則見 geometry.js。

import { CX, CY, circleD, polyD } from '../svg.js';
import { TAU, angles, dir, add, hexD, makeSpace, splitBounds } from './geometry.js';

export function drawRadiolarian(traits, rng) {
  const n = traits.symmetry;

  // ---- 外形 ----
  const Rs = rng.range(290, 340); // 外殼半徑，外面留給棘刺
  const shape = n <= 6 && rng.chance(0.4) ? 'polygon' : 'circle';
  const { Rbar, rOut, P, ring, annulus } = makeSpace({ shape, n, R: Rs });

  const rho0 = rng.range(0.14, 0.22);
  const shells = traits.rings;
  const bounds = splitBounds(rng, shells, rho0, 1);

  const groups = [];
  const features = { shape, shells: [] };

  // ---- 原生質（格孔透出來的底色）----
  groups.push({ items: [{ d: ring(1), fill: 'alt' }] });

  // ---- 中央囊 ----
  const center = [];
  const centerType = rng.pick(['nucleus', 'medulla', 'star']);
  features.center = centerType;
  const rc = rho0 * Rbar;
  if (centerType === 'nucleus') {
    center.push({ d: circleD(CX, CY, rc * 0.82), fill: 'accent', stroke: 'ink', sw: 3.5 });
    center.push({ d: circleD(CX, CY, rc * 0.3), fill: 'ink' });
  } else if (centerType === 'medulla') {
    const r = rc * 0.85;
    const pr = Math.min(r * 0.24, ((r * 0.55 * Math.PI) / n) * 0.75);
    center.push({ d: circleD(CX, CY, r), fill: 'valve', stroke: 'ink', sw: 2.5, rule: 'evenodd' });
    for (const t of angles(n)) {
      const [x, y] = P(rho0 * 0.5, t);
      center.push({ d: circleD(x, y, pr), fill: 'valve', stroke: 'ink', sw: 2.5, rule: 'evenodd' });
    }
    center.push({ d: circleD(CX, CY, r * 0.2), fill: 'accent' });
  } else {
    const inner = rng.range(0.3, 0.5);
    const pts = [];
    for (const t of angles(n)) {
      pts.push(P(rho0 * 0.86, t));
      pts.push(P(rho0 * 0.86 * inner, t + Math.PI / n));
    }
    center.push({ d: polyD(pts), fill: 'accent', stroke: 'ink', sw: 3.5 });
  }
  center.push({ d: ring(rho0), stroke: 'ink', sw: 3 });
  groups.push({ items: center });

  // ---- 同心殼層 ----
  const PATTERNS = ['hex', 'round', 'beams', 'chambers'];
  let prev = null;
  for (let z = 0; z < shells; z++) {
    const a = bounds[z];
    const b = bounds[z + 1];
    const width = (b - a) * Rbar;
    const last = z === shells - 1;
    let pattern = rng.pick(last ? ['hex', 'round'] : PATTERNS); // 最外層一定是格孔殼
    if (pattern === prev) pattern = rng.pick((last ? ['hex', 'round'] : PATTERNS).filter((p) => p !== prev));
    prev = pattern;
    features.shells.push(pattern);
    const items = [];

    if (pattern === 'hex' || pattern === 'round') {
      // 整圈殼和所有孔用同一個樣式，合併成一條 evenodd 路徑 → 孔是真的鏤空
      const style = { fill: 'valve', stroke: 'ink', sw: 2.5, rule: 'evenodd' };
      items.push({ d: annulus(a, b), ...style });
      const s = rng.range(24, 40);
      const rows = Math.max(1, Math.floor(width / (s * 0.95)));
      const cell = Math.min(s, width / rows);
      for (let i = 0; i < rows; i++) {
        const rho = a + ((i + 0.5) * (b - a)) / rows;
        const N = n * Math.max(1, Math.round((TAU * rho * Rbar) / (n * s)));
        const tang = (TAU * rho * Rbar) / N; // 沿圓周的孔距
        const r = Math.min(cell * (pattern === 'hex' ? 0.42 : 0.36), tang * (pattern === 'hex' ? 0.46 : 0.38));
        if (r < 4) continue;
        for (const t of angles(N, i % 2 === 0 ? 0.5 : 0)) {
          const [x, y] = P(rho, t);
          items.push({ d: pattern === 'hex' ? hexD(x, y, r, t) : circleD(x, y, r), ...style });
        }
      }
    } else if (pattern === 'beams') {
      // 殼與殼之間的空腔，只有放射梁相連
      const N = n * rng.int(1, 2);
      const beam = (t) => polyD([P(a, t), P(b, t)], false);
      for (const t of angles(N)) items.push({ d: beam(t), stroke: 'ink', sw: 11 });
      for (const t of angles(N)) items.push({ d: beam(t), stroke: 'valve', sw: 6 });
      if (rng.chance(0.5)) {
        for (const t of angles(N)) {
          const [x, y] = P((a + b) / 2, t);
          items.push({ d: circleD(x, y, 7), fill: 'accent', stroke: 'ink', sw: 2.5 });
        }
      }
    } else {
      // 同心小室：像磚牆一樣一圈圈排列
      items.push({ d: annulus(a, b), fill: 'valve', rule: 'evenodd' });
      const sub = Math.min(3, Math.max(1, Math.floor(width / 22)));
      const cellW = rng.range(26, 40);
      const walls = [];
      const dots = [];
      for (let i = 0; i < sub; i++) {
        const ra = a + ((b - a) * i) / sub;
        const rb = a + ((b - a) * (i + 1)) / sub;
        const mid = (ra + rb) / 2;
        const N = n * Math.max(1, Math.round((TAU * mid * Rbar) / (n * cellW)));
        const off = i % 2 === 0 ? 0.5 : 0;
        for (const t of angles(N, off)) walls.push({ d: polyD([P(ra, t), P(rb, t)], false), stroke: 'ink', sw: 2.5 });
        for (const t of angles(N, off + 0.5)) {
          const [x, y] = P(mid, t);
          dots.push({ d: circleD(x, y, Math.min(4.5, ((rb - ra) * Rbar) / 5)), fill: 'alt' });
        }
        if (i > 0) walls.push({ d: ring(ra), stroke: 'ink', sw: 2.5 });
      }
      items.push(...walls, ...dots);
    }
    items.push({ d: ring(b), stroke: 'ink', sw: z === shells - 1 ? 7 : 3.5 });
    groups.push({ items });
  }

  // ---- 外殼表面細刺 ----
  const surface = [];
  features.bySpines = rng.chance(0.5);
  if (features.bySpines) {
    const N = n * Math.max(2, Math.round((TAU * Rbar) / (n * rng.range(16, 26))));
    for (const t of angles(N, 0.5)) {
      surface.push({ d: polyD([P(1, t), P(1.045, t)], false), stroke: 'ink', sw: 2.5, cap: 'round' });
    }
  }

  // ---- 輻射棘 ----
  const spineStyle = rng.pick(['needle', 'bladed', 'barbed', 'forked']);
  const Rtip = rng.range(440, 476);
  const w0 = rng.range(8, 15);
  const barbLen = rng.range(12, 22);
  const hasSecondary = rng.chance(0.55);
  const secLen = rng.range(0.35, 0.6);
  features.spineStyle = spineStyle;
  features.spines = n;
  features.secondary = hasSecondary ? n : 0;

  const spines = [];
  const fills = [];
  const strokes = [];
  for (const t of angles(n)) {
    const u = dir(t);
    const v = [-u[1], u[0]]; // 垂直於棘刺的方向
    const rb = rOut(t) * 0.97;
    const L = Rtip - rb;
    const B = [CX + rb * u[0], CY + rb * u[1]];
    const tipLen = spineStyle === 'forked' ? L * 0.8 : L;
    const T = add(B, u, tipLen);
    const tri = polyD([add(B, v, w0), T, add(B, v, -w0)]);
    if (spineStyle === 'bladed') {
      fills.push({ d: tri, fill: 'accent', stroke: 'ink', sw: 3 });
      strokes.push({ d: polyD([B, T], false), stroke: 'ink', sw: 2.5, cap: 'round' });
    } else {
      fills.push({ d: tri, fill: 'ink' });
    }
    if (spineStyle === 'barbed') {
      for (const f of [0.3, 0.55, 0.78]) {
        const Q = add(B, u, L * f);
        const w = w0 * (1 - f);
        for (const sgn of [1, -1]) {
          const end = add(add(Q, v, sgn * (w + barbLen * 0.8)), u, -barbLen * 0.55);
          strokes.push({ d: polyD([add(Q, v, sgn * w * 0.5), end], false), stroke: 'ink', sw: 3.5, cap: 'round' });
        }
      }
    } else if (spineStyle === 'forked') {
      for (const sgn of [1, -1]) {
        const end = add(add(T, u, L * 0.22), v, sgn * L * 0.14);
        strokes.push({ d: polyD([T, end], false), stroke: 'ink', sw: Math.max(3, w0 * 0.45), cap: 'round' });
      }
    }
  }
  if (hasSecondary) {
    for (const t of angles(n, 0.5)) {
      const u = dir(t);
      const v = [-u[1], u[0]];
      const rb = rOut(t) * 0.97;
      const B = [CX + rb * u[0], CY + rb * u[1]];
      const T = add(B, u, (Rtip - Rs) * secLen + (Rs - rb));
      fills.push({ d: polyD([add(B, v, w0 * 0.55), T, add(B, v, -w0 * 0.55)]), fill: 'ink' });
    }
  }
  spines.push(...fills, ...strokes);

  groups.push({ items: surface });
  groups.push({ items: spines });
  return { groups, features };
}
