// SVG 路徑小工具。座標一律四捨五入到小數一位，檔案小、輸出穩定。

export const CX = 500;
export const CY = 500;

export function f(v) {
  const r = Math.round(v * 10) / 10;
  return Object.is(r, -0) ? '0' : String(r);
}

export const pt = ([x, y]) => `${f(x)} ${f(y)}`;

/** 圓（用兩段弧線組成，可以和其他圓合併成同一條 path） */
export function circleD(x, y, r) {
  return `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
}

/** 折線；closed = true 時封閉 */
export function polyD(points, closed = true) {
  return 'M' + points.map(pt).join('L') + (closed ? 'Z' : '');
}

/** 以兩端點與寬度畫橢圓（長軸沿 p1→p2） */
export function ellipseD(p1, p2, halfWidth) {
  const rx = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 2;
  const deg = (Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) * 180) / Math.PI;
  const a = `A${f(rx)} ${f(halfWidth)} ${f(deg)} 1 0 `;
  return `M${pt(p1)}${a}${pt(p2)}${a}${pt(p1)}Z`;
}

export function escapeXml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
}

/**
 * 把繪圖結果（色階）套上調色盤，輸出 SVG 字串。
 * drawing.groups = [{ items: [{ d, fill, stroke, sw, rule, cap }] }]
 * 每個 group 依序加 data-step，網頁用它做「由內往外長出來」的動畫。
 */
export function toSvg(drawing, palette, { label = null } = {}) {
  const H = label ? 1140 : 1000;
  const out = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 ${H}" width="1000" height="${H}">`,
  ];
  drawing.groups.forEach((g, i) => {
    out.push(`<g data-step="${i}">`);
    let cur = null;
    const flush = () => {
      if (!cur) return;
      const s = cur.style;
      const attrs = [`d="${cur.d.join('')}"`];
      attrs.push(`fill="${s.fill ? palette[s.fill] : 'none'}"`);
      if (s.rule) attrs.push(`fill-rule="${s.rule}"`);
      if (s.stroke) {
        attrs.push(`stroke="${palette[s.stroke]}"`, `stroke-width="${f(s.sw)}"`, 'stroke-linejoin="round"');
        if (s.cap) attrs.push(`stroke-linecap="${s.cap}"`);
      }
      out.push(`<path ${attrs.join(' ')}/>`);
      cur = null;
    };
    for (const it of g.items) {
      const style = { fill: it.fill || null, stroke: it.stroke || null, sw: it.sw || 0, rule: it.rule || null, cap: it.cap || null };
      const key = JSON.stringify(style);
      if (cur && cur.key === key) cur.d.push(it.d);
      else {
        flush();
        cur = { key, style, d: [it.d] };
      }
    }
    flush();
    out.push('</g>');
  });
  if (label) {
    out.push(
      `<text x="500" y="1098" text-anchor="middle" font-size="76" font-weight="700" letter-spacing="8" ` +
        `font-family="'Noto Sans TC','Microsoft JhengHei','PingFang TC',sans-serif" fill="${palette.label}">${escapeXml(label)}</text>`,
    );
  }
  out.push('</svg>');
  return out.join('\n');
}
