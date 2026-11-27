// 中心目矽藻：外殼輪廓 → 中央區 → 數個同心環帶（各有花紋）→ 邊緣帶 → 外框。
// 對稱與可重現性的原則見 geometry.js。

import { CX, CY, circleD, polyD, ellipseD } from '../svg.js';
import { TAU, angles, makeSpace, splitBounds } from './geometry.js';

const R = 420; // 外殼半徑（viewBox 1000，外圍留空間給細刺）

export function drawDiatom(traits, rng) {
  const n = traits.symmetry;

  // ---- 外形 ----
  let shape = 'circle';
  let lobe = 0;
  const sr = rng.next();
  if (n <= 6 && sr < 0.45) shape = 'polygon';
  else if (sr < 0.72) {
    shape = 'lobed';
    lobe = rng.range(0.05, n <= 6 ? 0.16 : 0.1);
  }
  const { Rbar, P, ring, annulus, wedge } = makeSpace({ shape, n, lobe, R });

  // ---- 分區 ----
  const rings = traits.rings;
  const rho0 = rng.range(0.13, 0.24); // 中央區半徑
  const rhoM = rng.range(0.85, 0.9); // 邊緣帶內緣
  const bounds = splitBounds(rng, rings, rho0, rhoM);
  const fillStart = rng.chance(0.5) ? 0 : 1;
  const zoneFill = (i) => ((i + fillStart) % 2 === 0 ? null : 'alt'); // null = 沿用主體 valve

  const groups = [];
  const features = { shape, lobe, zones: [] };

  // ---- 主體 ----
  groups.push({ items: [{ d: ring(1), fill: 'valve' }] });

  // ---- 中央區 ----
  const center = [];
  const centerType = rng.pick(['rosette', 'star', 'dots', 'hyaline']);
  features.center = centerType;
  const centerFill = zoneFill(0) === 'alt' ? null : 'alt'; // 與第一個環帶相反
  if (centerFill) center.push({ d: ring(rho0), fill: centerFill });
  if (centerType === 'rosette') {
    const petalW = rng.range(0.35, 0.6);
    for (const t of angles(n)) {
      const p1 = P(rho0 * 0.12, t);
      const p2 = P(rho0 * 0.9, t);
      const hw = Math.min(rho0 * Rbar * 0.39 * petalW, ((rho0 * Rbar * Math.PI) / n) * 0.42);
      center.push({ d: ellipseD(p1, p2, hw), fill: 'accent', stroke: 'ink', sw: 3 });
    }
    center.push({ d: circleD(CX, CY, rho0 * Rbar * 0.14), fill: 'ink' });
  } else if (centerType === 'star') {
    const inner = rng.range(0.3, 0.5);
    const pts = [];
    for (const t of angles(n)) {
      pts.push(P(rho0 * 0.86, t));
      pts.push(P(rho0 * 0.86 * inner, t + Math.PI / n));
    }
    center.push({ d: polyD(pts), fill: 'accent', stroke: 'ink', sw: 3.5 });
  } else if (centerType === 'dots') {
    const r = Math.min(rho0 * Rbar * 0.14, ((rho0 * Rbar * 0.6 * Math.PI) / n) * 0.7);
    for (const t of angles(n)) {
      const [x, y] = P(rho0 * 0.6, t);
      center.push({ d: circleD(x, y, r), fill: 'ink' });
    }
    center.push({ d: circleD(CX, CY, rho0 * Rbar * 0.2), fill: 'accent', stroke: 'ink', sw: 3 });
  } else {
    center.push({ d: circleD(CX, CY, rho0 * Rbar * 0.45), stroke: 'ink', sw: 3 });
    center.push({ d: circleD(CX, CY, rho0 * Rbar * 0.16), fill: 'accent' });
  }
  center.push({ d: ring(rho0), stroke: 'ink', sw: 4.5 });
  groups.push({ items: center });

  // ---- 環帶 ----
  const PATTERNS = ['hex', 'radial', 'costae', 'sectors', 'ripple', 'chambers', 'beads'];
  let prev = null;
  for (let z = 0; z < rings; z++) {
    const a = bounds[z];
    const b = bounds[z + 1];
    const width = (b - a) * Rbar; // 環帶寬度（像素）
    let pattern = rng.pick(PATTERNS);
    if (pattern === prev) pattern = rng.pick(PATTERNS.filter((p) => p !== prev));
    if (width < 34 && (pattern === 'chambers' || pattern === 'ripple')) pattern = 'costae';
    prev = pattern;
    features.zones.push(pattern);

    const items = [];
    const base = zoneFill(z);
    const other = base === 'alt' ? 'valve' : 'alt';
    if (base) items.push({ d: annulus(a, b), fill: base, rule: 'evenodd' });

    if (pattern === 'hex' || pattern === 'radial') {
      const s = rng.range(17, 28); // 孔距
      const rows = Math.max(1, Math.floor(width / (s * 0.9)));
      const k = rng.int(2, 5);
      for (let i = 0; i < rows; i++) {
        const rho = a + ((i + 0.5) * (b - a)) / rows;
        let N;
        let r;
        let off;
        if (pattern === 'hex') {
          N = n * Math.max(1, Math.round((TAU * rho * Rbar) / (n * s)));
          r = s * 0.33;
          off = i % 2 === 0 ? 0 : 0.5;
        } else {
          N = n * k;
          r = Math.min(s * 0.42, ((rho * Rbar * Math.PI) / N) * 0.62);
          off = 0.5;
        }
        if (r < 2.6) continue;
        for (const t of angles(N, off)) {
          const [x, y] = P(rho, t);
          items.push({ d: circleD(x, y, r), fill: 'ink' });
        }
      }
    } else if (pattern === 'costae') {
      const N = n * rng.int(2, 6);
      const sw = rng.range(3, 5);
      const tip = rng.chance(0.5);
      const pad = Math.min(0.012, (b - a) * 0.15);
      for (const t of angles(N, 0.5)) {
        items.push({ d: polyD([P(a + pad, t), P(b - pad, t)], false), stroke: 'ink', sw, cap: 'round' });
      }
      if (tip) {
        for (const t of angles(N, 0.5)) {
          const [x, y] = P(b - pad * 2.5, t);
          items.push({ d: circleD(x, y, sw * 1.3), fill: 'ink' });
        }
      }
    } else if (pattern === 'sectors') {
      const N = 2 * n;
      for (let j = 0; j < N; j += 2) {
        const t = (j * TAU) / N;
        items.push({ d: wedge(a, b, t - TAU / N / 2, t + TAU / N / 2), fill: other });
      }
      for (const t of angles(N, 0.5)) {
        items.push({ d: polyD([P(a, t), P(b, t)], false), stroke: 'ink', sw: 3 });
      }
    } else if (pattern === 'ripple') {
      const lines = rng.int(1, 3);
      const q = rng.int(1, 2);
      const amp = ((b - a) / (lines + 1)) * 0.38;
      for (let i = 1; i <= lines; i++) {
        const mid = a + ((b - a) * i) / (lines + 1);
        const pts = [];
        for (let s = 0; s < 480; s++) {
          const t = (s / 480) * TAU;
          pts.push(P(mid + amp * Math.cos(q * n * t), t));
        }
        items.push({ d: polyD(pts), stroke: 'ink', sw: 3.5 });
      }
    } else if (pattern === 'chambers') {
      // 小室以對稱軸為中心：第 j 格涵蓋 (j±0.5)·2π/N，鏡像後 j → −j，奇偶不變
      const N = n * rng.int(1, 3);
      const mid = (a + b) / 2;
      for (let j = 0; j < N; j++) {
        const t0 = ((j - 0.5) * TAU) / N;
        const t1 = t0 + TAU / N;
        if (N % 2 === 0) {
          if (j % 2 === 0) items.push({ d: wedge(a, b, t0, t1), fill: other }); // 偶數格整格上色
        } else {
          items.push({ d: wedge(a, mid, t0, t1), fill: other }); // N 為奇數：每格只填內半部
        }
      }
      for (const t of angles(N, 0.5)) {
        items.push({ d: polyD([P(a, t), P(b, t)], false), stroke: 'ink', sw: 4 });
      }
      items.push({ d: ring(mid), stroke: 'ink', sw: 3 });
      for (const t of angles(N, 0)) {
        const [x, y] = P((mid + b) / 2, t);
        items.push({ d: circleD(x, y, Math.min(width * 0.12, 7)), fill: 'ink' });
      }
    } else if (pattern === 'beads') {
      const mid = (a + b) / 2;
      const N = n * rng.int(1, 4);
      const r = Math.min(width * 0.36, ((mid * Rbar * Math.PI) / N) * 0.78);
      for (const t of angles(N, 0)) {
        const [x, y] = P(mid, t);
        items.push({ d: circleD(x, y, r), fill: 'accent', stroke: 'ink', sw: 3 });
      }
    }
    items.push({ d: ring(b), stroke: 'ink', sw: 4 });
    groups.push({ items });
  }

  // ---- 邊緣帶 ----
  const margin = [];
  const marginType = rng.pick(['dots', 'striae']);
  const mid = (rhoM + 1) / 2;
  const mw = (1 - rhoM) * Rbar;
  if (rng.chance(0.5)) margin.push({ d: annulus(rhoM, 1), fill: 'alt', rule: 'evenodd' });
  const Nm = n * Math.max(2, Math.round((TAU * Rbar) / (n * rng.range(18, 30))));
  if (marginType === 'dots') {
    for (const t of angles(Nm, 0.5)) {
      const [x, y] = P(mid, t);
      margin.push({ d: circleD(x, y, Math.min(mw * 0.2, 6)), fill: 'ink' });
    }
  } else {
    for (const t of angles(Nm, 0.5)) {
      margin.push({ d: polyD([P(rhoM + 0.012, t), P(1 - 0.012, t)], false), stroke: 'ink', sw: 3, cap: 'round' });
    }
  }
  // 唇形突（rimoportula）：每一輻一個，用重點色
  const procOff = rng.chance(0.5) ? 0 : 0.5;
  const procR = Math.min(mw * 0.36, 13);
  for (const t of angles(n, procOff)) {
    const [x, y] = P(mid, t);
    margin.push({ d: circleD(x, y, procR), fill: 'accent', stroke: 'ink', sw: 3 });
  }
  features.margin = marginType;
  features.processes = n;

  // ---- 外框與細刺 ----
  const rim = [{ d: ring(1), stroke: 'ink', sw: 10 }];
  features.spines = 0;
  if (rng.chance(0.4)) {
    const Ns = n * rng.int(1, 3);
    const len = rng.range(0.05, 0.09);
    for (const t of angles(Ns, procOff)) {
      rim.push({ d: polyD([P(1, t), P(1 + len, t)], false), stroke: 'ink', sw: 5, cap: 'round' });
    }
    features.spines = Ns;
  }
  groups.push({ items: margin });
  groups.push({ items: rim });

  features.rings = rings;
  return { groups, features };
}
