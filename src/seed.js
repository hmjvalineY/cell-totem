// 種子計算：正規化 → 組字串 → SHA-256 → sfc32 亂數
// 規則一旦鎖版（v1）就不能再改，否則學生的圖會變。

export const ALGO_VERSION = 'v1';

/** 姓名正規化：NFKC（全形英數轉半形）、去掉所有空白（含全形空白）。 */
export function normalizeName(name) {
  return String(name ?? '').normalize('NFKC').replace(/\s+/gu, '');
}

/** 班級代碼與密語：NFKC、去前後空白、英文轉大寫。 */
export function normalizeCode(code) {
  return String(code ?? '').normalize('NFKC').trim().toUpperCase();
}

/** 生日：接受 2008-05-12、2008/5/12、20080512，回傳 YYYYMMDD；不合法回傳 null。 */
export function normalizeBirthday(text) {
  const s = String(text ?? '').normalize('NFKC').trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/) || s.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return `${y}${String(mo).padStart(2, '0')}${String(d).padStart(2, '0')}`;
}

/** 座號：1～99，回傳兩位數字串；不合法回傳 null。 */
export function normalizeSeat(seat) {
  const s = String(seat ?? '').normalize('NFKC').trim();
  if (!/^\d{1,2}$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 && n <= 99 ? String(n).padStart(2, '0') : null;
}

/**
 * 檢查並組出種子字串。回傳 { ok, errors, input }。
 * input = "v1|班級代碼|密語|姓名|YYYYMMDD|座號"
 */
export function buildSeedInput({ classCode, secret, name, birthday, seat }) {
  const errors = [];
  const c = normalizeCode(classCode);
  const k = normalizeCode(secret);
  const nm = normalizeName(name);
  const bd = normalizeBirthday(birthday);
  const st = normalizeSeat(seat);
  if (!c) errors.push('缺少班級代碼');
  if (!nm) errors.push('請輸入姓名');
  if (!bd) errors.push('生日格式不對');
  if (!st) errors.push('座號要是 1～99');
  if ([c, k, nm].some((v) => v.includes('|'))) errors.push('資料裡不能有「|」符號');
  return {
    ok: errors.length === 0,
    errors,
    input: [ALGO_VERSION, c, k, nm, bd, st].join('|'),
    parts: { classCode: c, name: nm, seat: st },
  };
}

// ---- SHA-256（純 JS，不依賴 crypto.subtle：區網 http 連線時 crypto.subtle 不能用）----

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/** 字串（UTF-8）的 SHA-256，回傳 32 bytes 的 Uint8Array。 */
export function sha256(text) {
  const msg = new TextEncoder().encode(text);
  const bitLen = msg.length * 8;
  const total = Math.ceil((msg.length + 9) / 64) * 64;
  const buf = new Uint8Array(total);
  buf.set(msg);
  buf[msg.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(total - 8, Math.floor(bitLen / 0x100000000));
  dv.setUint32(total - 4, bitLen >>> 0);

  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const W = new Uint32Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) W[i] = dv.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  const out = new Uint8Array(32);
  const odv = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) odv.setUint32(i * 4, H[i]);
  return out;
}

export function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

// ---- sfc32 亂數產生器（純整數運算，各瀏覽器結果一致）----

/** 以 16 bytes 起始 sfc32，回傳 rng 物件。 */
export function sfc32FromBytes(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, 16);
  let a = dv.getUint32(0), b = dv.getUint32(4), c = dv.getUint32(8), d = dv.getUint32(12);
  const next = () => {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    const t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    const r = (t + d) | 0;
    c = (c + r) | 0;
    return (r >>> 0) / 4294967296;
  };
  for (let i = 0; i < 15; i++) next(); // 暖機
  const rng = {
    next,
    /** [lo, hi) 的小數 */
    range: (lo, hi) => lo + (hi - lo) * next(),
    /** [lo, hi] 的整數 */
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
  };
  return rng;
}

/** 由種子雜湊得到亂數：用 byte 16～31，前 16 bytes 保留給主要特徵。 */
export function rngFromHash(hash) {
  return sfc32FromBytes(hash.subarray(16, 32));
}
