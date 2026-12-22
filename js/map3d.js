// แผนที่มุมเอียงแบบเมืองจำลอง วาดด้วย canvas (ไม่ใช้ WebGL จึงเบาพอสำหรับมือถือ)
import { GEO, COUNTRIES } from './geo.js';
import { NODES, WAY, ROUTES, MODES } from './data.js';
import { findRoute, weekStart } from './engine.js';

const R = Math.PI / 180, TAU = Math.PI * 2;
const my = (lat) => Math.log(Math.tan(Math.PI / 4 + lat * R / 2));
const K = GEO.W / ((GEO.lon1 - GEO.lon0) * R), Y0 = my(GEO.lat1);
const proj = ([lat, lon]) => [(lon - GEO.lon0) * R * K, (Y0 - my(lat)) * K];
const pt = (k) => proj(NODES[k] ? NODES[k].ll : WAY[k]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const shadeCache = {};
export function shade(hex, f) {
  const key = hex + f; if (shadeCache[key]) return shadeCache[key];
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f));
  return (shadeCache[key] = `rgb(${c.join(',')})`);
}

// ---------- รูปทรง 3 มิติแบบง่าย ----------
// P = {q: ความเอียงของพื้น, z: ความสูงบนจอ}
function hull(p) {
  p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (pts) => { const h = []; for (const c of pts) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (c[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (c[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(c); } h.pop(); return h; };
  return half(p).concat(half(p.reverse()));
}
const poly = (g, p) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); };
const rect = (x, y, l, w) => [[x - l / 2, y - w / 2], [x + l / 2, y - w / 2], [x + l / 2, y + w / 2], [x - l / 2, y + w / 2]];
const spin = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return p.map(([x, y]) => [x * c - y * s, x * s + y * c]); };

// part: {p: [[x,y]..], z0, z1, c, top, win, layer}
function drawParts(g, X, Y, yaw, u, parts, P) {
  const list = parts.map(a => { const w = spin(a.p, yaw); return { a, w, d: w.reduce((s, q) => s + q[1], 0) / w.length }; })
    .sort((m, n) => (m.a.layer || 0) - (n.a.layer || 0) || m.d - n.d || m.a.z0 - n.a.z0);
  for (const { a, w } of list) {
    const at = (q, z) => [X + q[0] * u, Y + (q[1] * P.q - z * P.z) * u];
    // ด้านข้างที่หันเข้าหาคนดู (ลำดับจุดตามเข็มนาฬิกาบนจอ)
    for (let i = 0; i < w.length; i++) {
      const b = w[i], c = w[(i + 1) % w.length], nx = c[1] - b[1], ny = -(c[0] - b[0]), L = Math.hypot(nx, ny) || 1;
      if (ny / L <= 0.01) continue;
      const f = nx / L; // ซ้ายสว่าง ขวามืด
      const q = [at(b, a.z0), at(c, a.z0), at(c, a.z1), at(b, a.z1)];
      poly(g, q); g.fillStyle = shade(a.c, +(0.84 - f * 0.2).toFixed(2)); g.fill();
      if (a.win) {
        const [cols, rows, wc] = a.win; g.fillStyle = wc || (f > 0 ? '#5E7FA6' : '#9CC6EC');
        for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
          const t0 = (k + .22) / cols, t1 = (k + .78) / cols, z0 = lerp(a.z0, a.z1, (r + .3) / rows), z1 = lerp(a.z0, a.z1, (r + .78) / rows);
          const e = (t, z) => at([lerp(b[0], c[0], t), lerp(b[1], c[1], t)], z);
          poly(g, [e(t0, z0), e(t1, z0), e(t1, z1), e(t0, z1)]); g.fill();
        }
      }
    }
    poly(g, w.map(q => at(q, a.z1))); g.fillStyle = a.top || shade(a.c, 1.18); g.fill();
  }
}
function shadow(g, X, Y, yaw, u, p, h, P, alpha = .26) {
  const w = spin(p, yaw).map(q => [X + q[0] * u, Y + q[1] * P.q * u]);
  poly(g, hull(w.concat(w.map(q => [q[0] + h * .62 * u, q[1] + h * .2 * u])))); g.fillStyle = `rgba(20,50,60,${alpha})`; g.fill();
}
function gable(g, X, Y, yaw, u, l, w, z, rise, c, P) {
  const at = (x, y, h) => { const [q] = spin([[x, y]], yaw); return [X + q[0] * u, Y + (q[1] * P.q - h * P.z) * u, q[1]]; };
  const A = at(-l / 2, -w / 2, z), B = at(l / 2, -w / 2, z), C = at(l / 2, w / 2, z), D = at(-l / 2, w / 2, z), E = at(-l / 2, 0, z + rise), F = at(l / 2, 0, z + rise);
  [[[A, B, F, E], .82], [[D, C, F, E], 1.1], [[A, D, E], .92], [[B, C, F], .7]].sort((m, n) => m[0].reduce((s, q) => s + q[2], 0) / m[0].length - n[0].reduce((s, q) => s + q[2], 0) / n[0].length)
    .forEach(([q, f]) => { poly(g, q); g.fillStyle = shade(c, f); g.fill(); });
}
function tree(g, X, Y, u, v, P) {
  g.fillStyle = 'rgba(20,60,40,.22)'; g.beginPath(); g.ellipse(X + 6 * u, Y + 1.5 * u, 8 * u, 3.6 * u, 0, 0, TAU); g.fill();
  g.fillStyle = '#7A5230'; g.fillRect(X - 1.2 * u, Y - 6 * u, 2.4 * u, 6.5 * u);
  const c = ['#4FA83A', '#5DB844', '#3F9A3C'][v * 3 | 0], r = 7.2 * u, cy = Y - 12 * u, n = 8, ps = [];
  for (let i = 0; i < n; i++) ps.push([X + Math.cos(i / n * TAU + .3) * r, cy + Math.sin(i / n * TAU + .3) * r * 1.12]);
  const m = [X - r * .22, cy - r * .3];
  for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU + .3; poly(g, [m, ps[i], ps[(i + 1) % n]]); g.fillStyle = shade(c, +(1 + clamp(-Math.cos(a) * .22 - Math.sin(a) * .34, -.36, .4)).toFixed(2)); g.fill(); }
}
const TREES = new Map(); // ต้นไม้วาดครั้งเดียวแล้วใช้ซ้ำ
function treeAt(g, X, Y, u, v, P, dpr) {
  const z = Math.round(u * 8) / 8, i = v * 3 | 0, key = z + '|' + i + '|' + dpr; let c = TREES.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = Math.ceil(34 * z * dpr); c.height = Math.ceil(30 * z * dpr); const q = c.getContext('2d'); q.scale(dpr, dpr); tree(q, 11 * z, 24 * z, z, (i + .5) / 3, P); TREES.set(key, c); }
  g.drawImage(c, X - 11 * z, Y - 24 * z, c.width / dpr, c.height / dpr);
}
function mountain(g, X, Y, u, v) {
  const h = (30 + v * 16) * u, w = (26 + v * 9) * u, c = '#7FA66A';
  g.fillStyle = 'rgba(20,60,40,.2)'; poly(g, [[X - w * .4, Y], [X + w * 1.6, Y + h * .1], [X + w * .8, Y + h * .22]]); g.fill();
  const top = [X - w * .06, Y - h];
  poly(g, [top, [X - w, Y], [X - w * .2, Y + h * .17]]); g.fillStyle = shade(c, 1.24); g.fill();
  poly(g, [top, [X - w * .2, Y + h * .17], [X + w * .35, Y + h * .13]]); g.fillStyle = shade(c, .98); g.fill();
  poly(g, [top, [X + w * .35, Y + h * .13], [X + w, Y]]); g.fillStyle = shade(c, .72); g.fill();
  const k = .27; poly(g, [top, [lerp(top[0], X - w, k), lerp(top[1], Y, k)], [lerp(top[0], X - w * .35, k * .75), lerp(top[1], Y + h * .17, k * .75)], [lerp(top[0], X, k * 1.1), lerp(top[1], Y + h * .15, k * 1.1)], [lerp(top[0], X + w * .5, k * .7), lerp(top[1], Y, k * .7)], [lerp(top[0], X + w, k), lerp(top[1], Y, k)]]); g.fillStyle = '#F4F8EE'; g.fill();
}

// ---------- ยานพาหนะ (แกน x = หัวรถ) ----------
const BOX = ['#E8432F', '#F7B500', '#2F8FE0', '#38A04A', '#F2F5F8', '#F08A24'];
export function vehicle(g, mode, X, Y, yaw, u, team, P, z = 0) {
  if (mode === 'road') {
    shadow(g, X, Y, yaw, u, rect(0, 0, 40, 13), 12, P);
    drawParts(g, X, Y, yaw, u, [
      { p: rect(-6, 0, 28, 10), z0: 0, z1: 4, c: '#2A2F3C', layer: 0 }, { p: rect(14, 0, 9, 10), z0: 0, z1: 4, c: '#2A2F3C', layer: 0 },
      { p: rect(-6, 0, 28, 12.5), z0: 4, z1: 18, c: '#F6F8FB', layer: 1 }, { p: rect(-6, 0, 28.4, 12.9), z0: 7, z1: 11, c: team, top: 'transparent', layer: 2 },
      { p: rect(14.5, 0, 9.5, 12), z0: 3, z1: 14, c: team, layer: 1, win: [1, 2, '#BFE3FF'] }], P);
  } else if (mode === 'rail') { // ตู้เดียว เรียกซ้ำต่อขบวน (z = ลำดับตู้)
    shadow(g, X, Y, yaw, u, rect(0, 0, 27, 12), 11, P);
    drawParts(g, X, Y, yaw, u, z === 0 ? [
      { p: rect(0, 0, 25, 9), z0: 0, z1: 4, c: '#2A2F3C' },
      { p: [[-13, -6], [9, -6], [14, -3], [14, 3], [9, 6], [-13, 6]], z0: 3, z1: 16, c: team, layer: 1, win: [4, 2, '#CDEBFF'] },
      { p: rect(-3, 0, 12, 6), z0: 16, z1: 18.5, c: '#39404F', layer: 2 }]
      : [{ p: rect(0, 0, 25, 9), z0: 0, z1: 4, c: '#2A2F3C' }, { p: rect(0, 0, 25, 11), z0: 4, z1: 15, c: BOX[(z * 2 + 1) % 6], layer: 1 }], P);
  } else if (mode === 'air') {
    g.save(); g.globalAlpha = .22; g.fillStyle = '#123'; const f = (p) => { poly(g, spin(p, yaw).map(q => [X + 10 * u + q[0] * u, Y + q[1] * P.q * u])); g.fill(); };
    f(rect(0, 0, 40, 6)); f([[6, 0], [-6, -22], [-11, -22], [-5, 0], [-11, 22], [-6, 22]]); g.restore();
    const Yz = Y - z;
    drawParts(g, X, Yz, yaw, u, [
      { p: [[7, 0], [-5, -24], [-11, -24], [-6, 0], [-11, 24], [-5, 24]], z0: 4, z1: 5.6, c: '#DCE6F0', layer: 0 },
      { p: [[-15, 0], [-20, -9], [-23, -9], [-20, 0], [-23, 9], [-20, 9]], z0: 7, z1: 8.4, c: '#DCE6F0', layer: 0 },
      { p: [[-22, -1.5], [-14, -4], [14, -4], [20, -2], [22, 0], [20, 2], [14, 4], [-14, 4], [-22, 1.5]], z0: 3, z1: 10, c: '#FFFFFF', layer: 1, win: [3, 2, '#7FB7E6'] },
      { p: [[-22, -.9], [-14, -.9], [-14, .9], [-22, .9]], z0: 9, z1: 18, c: team, layer: 2 }], P);
  } else { // เรือ
    const big = mode === 'ocean', L = big ? 62 : 44, W = big ? 17 : 14, h = L / 2, w = W / 2;
    g.fillStyle = 'rgba(255,255,255,.5)'; poly(g, spin([[h + 5, 0], [-h - 16, -w - 7], [-h - 5, 0], [-h - 16, w + 7]], yaw).map(q => [X + q[0] * u, Y + q[1] * P.q * u])); g.fill();
    const hp = (k) => [[-h * k, -w * k], [h * .62 * k, -w * k], [h * k, 0], [h * .62 * k, w * k], [-h * k, w * k]];
    shadow(g, X, Y, yaw, u, hp(1), 12, P, .22);
    const parts = [{ p: hp(1), z0: 0, z1: 3, c: '#B5311F', layer: 0 }, { p: hp(1), z0: 3, z1: 10, c: team, layer: 1, top: '#E9D9B0' }];
    const n = big ? 4 : 2, sx = big ? 9.5 : 10;
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) for (let t = 0; t < (big ? 2 : 1) + ((i + s) % 2 ? 0 : 1); t++)
      parts.push({ p: rect(-h * .32 + i * sx, s * w * .46, sx - 1, w * .86), z0: 10 + t * 5, z1: 14.8 + t * 5, c: BOX[(i * 2 + t + (s > 0 ? 3 : 0)) % 6], layer: 2 + t });
    parts.push({ p: rect(-h * .8, 0, L * .13, W * .82), z0: 10, z1: big ? 26 : 21, c: '#FFFFFF', layer: 2, win: [2, 3, '#4B7FB3'] });
    drawParts(g, X, Y, yaw, u, parts, P);
  }
}

// ---------- เมือง ----------
const TIER = { BKK: 3, SH: 3, SG: 3, HAN: 2, KM: 2, QD: 2, KL: 2, CS: 2, CM: 2, HY: 2, KK: 2, PK: 1, VTE: 1, SR: 1, KR: 1, HP: 1, LCB: 1, CR: 1, LPB: 1, NK: 0, SK: 1, PB: 0, BT: 0 };
const PORT = new Set(['LCB', 'SG', 'SH', 'QD', 'HP', 'SK']);
const WALL = ['#F1E3CB', '#C9553F', '#DCE6F2', '#E9B24C', '#AFC3DC'], ROOF = ['#D8452F', '#2F79D0', '#E07B2E'];
function city(g, k, X, Y, u, P) {
  const t = TIER[k] ?? 0, seed = k.charCodeAt(0) * 7 + k.charCodeAt(1), yaw = .62;
  // ลานเมือง
  const pad = (r, c, dy) => { g.fillStyle = c; g.beginPath(); g.ellipse(X, Y - 12 * u * (t > 0) + dy, r * u, r * P.q * u, 0, 0, TAU); g.fill(); };
  const r = [16, 30, 40, 50][t]; pad(r, 'rgba(20,60,40,.16)', 3 * u); pad(r, '#E8E2D2', 0); pad(r - 3, '#D9E7BE', 0);
  const spots = [[[0, -4]], [[-15, -6], [2, -15], [15, -4]], [[-24, -8], [-8, -20], [10, -22], [25, -9], [-2, -4]], [[-34, -10], [-19, -23], [0, -30], [19, -24], [34, -10], [-12, -6], [13, -7]]][t];
  spots.map(([x, y], i) => ({ x, y: y * 1.15 - (t > 0 ? 4 : 0), i })).sort((a, b) => a.y - b.y).forEach(({ x, y, i }) => {
    const h = hash(seed, i), px = X + x * u, py = Y + y * P.q * u - 3 * u;
    if (t < 2 ? h < .8 : h < .34) {
      shadow(g, px, py, yaw, u, rect(0, 0, 15, 12), 12, P);
      drawParts(g, px, py, yaw, u, [{ p: rect(0, 0, 15, 12), z0: 0, z1: 8, c: '#F4E9D6', win: [2, 1] }], P);
      gable(g, px, py, yaw, u, 17, 14, 8, 7, ROOF[(seed + i) % 3], P);
    } else {
      const H = (t === 3 ? 30 + h * 38 : 18 + h * 18), c = WALL[(seed + i) % 5];
      shadow(g, px, py, yaw, u, rect(0, 0, 13, 13), H * .8, P);
      drawParts(g, px, py, yaw, u, [{ p: rect(0, 0, 13, 13), z0: 0, z1: H, c, win: [3, Math.round(H / 6)] }, { p: rect(-1, -1, 6, 5), z0: H, z1: H + 3, c: '#8B95A5', layer: 1 }], P);
    }
  });
  if (PORT.has(k)) { // เครนและตู้สินค้า
    const px = X + (t > 1 ? 34 : 24) * u, py = Y + 6 * u;
    drawParts(g, px, py, .3, u, [0, 1, 2, 3].map(i => ({ p: rect(-8 + (i % 2) * 12, i > 1 ? 6 : 0, 11, 5), z0: 0, z1: 5 + (i % 3 ? 0 : 5), c: BOX[i] })), P);
    drawParts(g, px + 12 * u, py - 7 * u, .3, u, [{ p: rect(-4, 0, 2, 2), z0: 0, z1: 26, c: '#F08A24' }, { p: rect(5, 0, 2, 2), z0: 0, z1: 26, c: '#F08A24' }, { p: rect(6, 0, 36, 3), z0: 26, z1: 29, c: '#F7A23A', layer: 1 }], P);
  }
}

// ---------- เส้นทาง ----------
function smooth(p, n = 7) {
  if (p.length < 3) { const [a, b] = p, o = []; for (let i = 0; i <= 12; i++) o.push([lerp(a[0], b[0], i / 12), lerp(a[1], b[1], i / 12)]); return o; }
  const o = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
    for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); }
  }
  o.push(p.at(-1)); return o;
}
function routeLegs(r) {
  const dest = r.id.split('-')[0];
  if (r.path === 'air') return [{ mode: 'air', km: r.legs[0][1], pts: smooth([pt('BKK'), pt(dest)]).flatMap((q, i, a) => i < a.length - 1 ? [q, [(q[0] + a[i + 1][0]) / 2, (q[1] + a[i + 1][1]) / 2]] : [q]) }];
  const legs = r.path.map((keys, j) => ({ mode: r.legs[j][0], km: r.legs[j][1], pts: smooth(keys.map(pt)), keys }));
  const dray = (keys) => ({ mode: 'road', dray: true, pts: smooth(keys.map(pt)), keys }); // รถหัวท้ายที่ยาวพอจะเห็นบนแผนที่
  if (r.path[0][0] === 'LCB') legs.unshift(dray(['BKK', 'LCB']));
  if (r.path.at(-1).at(-1) !== dest) legs.push(dray([r.path.at(-1).at(-1), dest]));
  return legs;
}
const OFF = { road: -7, rail: 7 };
function shift(p, d) {
  if (!d) return p;
  return p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, e = Math.min(1, i / 4, (p.length - 1 - i) / 4); return [q[0] - dy / L * d * e, q[1] + dx / L * d * e]; });
}
function walker(p) {
  const acc = [0]; for (let i = 1; i < p.length; i++) acc.push(acc[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = acc.at(-1);
  return { L, at(d) { d = clamp(d, 0, L); let i = 1; while (i < p.length - 1 && acc[i] < d) i++; const t = (d - acc[i - 1]) / ((acc[i] - acc[i - 1]) || 1); return { x: lerp(p[i - 1][0], p[i][0], t), y: lerp(p[i - 1][1], p[i][1], t), a: Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]) }; } };
}

// ตัดเกาะเล็กมากออก (เหลือเกาะที่มีเมืองในเกม)
const NP = Object.keys(NODES).map(pt);
const trim = (d) => d.split('Z').filter(p => {
  const q = (p.match(/-?[\d.]+/g) || []).map(Number); if (q.length < 6) return false; let a = 0;
  for (let i = 0; i < q.length; i += 2) { const j = (i + 2) % q.length; a += q[i] * q[j + 1] - q[j] * q[i + 1]; }
  return Math.abs(a / 2) > 45 || NP.some(n => Math.hypot(n[0] - q[0], n[1] - q[1]) < 12);
}).map(p => p + 'Z').join('');
const LAND = COUNTRIES.map(c => ({ n: c.name, p: new Path2D(trim(c.d)) }));
const ALL = new Path2D(); LAND.forEach(c => ALL.addPath(c.p));
const TINT = { Thailand: '#A5DF62', Laos: '#C3E592', Vietnam: '#B2DE86', Cambodia: '#CBE89C', Myanmar: '#BDE08E', Malaysia: '#B2DE86', China: '#C6E596' };
const NEAR = []; // จุดบนเส้นทางทุกเส้น ใช้เว้นที่ไม่ให้ต้นไม้บัง
Object.values(ROUTES).flat().filter(r => r.path !== 'air').forEach(r => routeLegs(r).forEach(l => l.mode === 'road' || l.mode === 'rail' ? NEAR.push(...l.pts) : 0));
const MOUNT = [[19.3, 98], [18.2, 98.1], [17.3, 98.5], [19.6, 100.9], [18.7, 101], [20.6, 103], [19.3, 103.6], [18.1, 104.3], [16.8, 106.6], [15.4, 107.4], [14.4, 108], [22.4, 103.8], [22, 105], [23.6, 101], [24, 99.3], [26, 100.2], [27.5, 101.5], [28.6, 103.2], [25.4, 109.5], [25.2, 112.2], [26.8, 117.6], [28, 119.2], [31.3, 109], [33.6, 107.6], [21.7, 98.6], [22.8, 97.2], [15.3, 98.4], [13.4, 99.05], [12.2, 99.2], [4.7, 101.6], [3.9, 102], [36.1, 113.3], [37.8, 111.4], [27.8, 109], [8.4, 99.3], [14.2, 101.9]];

export class Map3D {
  constructor(cv, opt = {}) {
    this.cv = cv; this.g = cv.getContext('2d'); this.st = document.createElement('canvas'); this.sg = this.st.getContext('2d');
    this.v = { x: 250, y: 720, s: 2 }; this.tilt = 1; this.tiltTo = 1; this.inset = { l: 0, r: 0, t: 0, b: 0 };
    this.team = opt.team || '#E8432F'; this.go = null; this.dirty = true; this.last = 0; this.dest = null; this.sel = null;
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.sels = []; this.on = false; this.seaCache = new Map(); this.landCache = new Map();
    this.bind(); new ResizeObserver(() => this.size()).observe(cv); this.size();
  }
  // เปิดภาพเคลื่อนไหวเฉพาะตอนใช้งาน (ไม่กินแบตในหน้าอื่น)
  play() { if (this.on) return; this.on = true; this.dirty = true; const loop = (t) => { if (!this.on) return; if (t - (this.lf || 0) > 24 || this.dirty) { this.lf = t; try { this.frame(t); } catch (e) { console.error(e); this.dirty = true; this.last = -1e9; } } requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  // ภาพฉากหลังนิ่ง
  backdrop() { this.on = false; this.dest = null; this.rep = null; this.sels = []; this.go = null; this.anim = null; this.tilt = this.tiltTo = 1; this.size(); if (!this.W) return; this.v = { x: 330, y: 760, s: Math.max(this.W / 520, this.H / 420) }; this.dirty = true; this.last = -1e9; this.frame(performance.now()); }
  size() {
    const q = this.cv.getBoundingClientRect(); if (!q.width) return;
    const wide = q.width !== this.W, same = !wide && q.height === this.H; if (same) return;
    this.W = q.width; this.H = q.height; this.dpr = Math.min(2, devicePixelRatio || 1);
    for (const c of [this.cv, this.st]) { c.width = this.W * this.dpr; c.height = this.H * this.dpr; }
    this.dirty = true;
    if (this.dest || this.rep) { if (wide) this.fit(true); } else if (!this.on && this.sv) this.backdrop();
  }
  get P() { return { q: lerp(1, .64, this.tilt), z: this.tilt * .82 }; }
  X(x) { return (x - this.v.x) * this.v.s + this.W / 2; }
  Y(y) { return (y - this.v.y) * this.v.s * this.P.q + this.H / 2; }
  setInset(i) { const ch = JSON.stringify(i) !== JSON.stringify(this.inset); this.inset = i; if (ch && (this.dest || this.rep)) this.fit(); }
  // sels = เส้นทางที่เลือก (แบ่งส่งได้ 2 เส้นทาง)
  show(dest, sels) { const ch = dest !== this.dest || this.rep; const k = sels.join(); this.rep = null; if (!ch && k === this.sels.join()) return; const first = !this.dest; this.dest = dest; this.sels = sels; this.go = null; this.dirty = true; this.last = -1e9; if (ch) this.fit(first); }
  run(cb) { this.go = { t: performance.now(), cb }; }
  setTilt(on) { this.tiltTo = on ? 1 : 0; this.fit(); }
  shown() { return this.rep ? this.rep.routes : ROUTES[this.dest] || []; }
  fit(now) {
    if (!this.W) return; const xs = [pt('BKK')[0]], ys = [pt('BKK')[1]]; for (const r of this.shown()) for (const l of routeLegs(r)) l.pts.forEach(p => { xs.push(p[0]); ys.push(p[1]); });
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), i = this.inset, q = lerp(1, .64, this.tiltTo);
    const w = Math.max(80, this.W - i.l - i.r - 110), h = Math.max(80, this.H - i.t - i.b - 120), s = clamp(Math.min(w / (x1 - x0 + 1), h / ((y1 - y0) * q + 1)), .5, 6.5);
    const to = { s, x: (x0 + x1) / 2 - (i.l - i.r) / 2 / s, y: (y0 + y1) / 2 - (i.t - i.b + 34) / 2 / s / q };
    if (now || this.still) { this.v = to; this.anim = null; this.dirty = true; } else this.anim = { from: { ...this.v }, to, t: performance.now() };
  }
  zoom(f, px = this.W / 2, py = this.H / 2) { this.anim = null; const v = this.v, q = this.P.q, s = clamp(v.s * f, .55, 12), wx = v.x + (px - this.W / 2) / v.s, wy = v.y + (py - this.H / 2) / v.s / q; v.x = wx - (px - this.W / 2) / s; v.y = wy - (py - this.H / 2) / s / q; v.s = s; this.dirty = true; }
  bind() {
    const c = this.cv, ps = new Map(); let pinch = 0;
    const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoom(e.deltaY > 0 ? .88 : 1.14, ...pos(e)); }, { passive: false });
    c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); ps.set(e.pointerId, pos(e)); pinch = 0; this.anim = null; });
    c.addEventListener('pointermove', e => {
      if (!ps.has(e.pointerId)) return; const old = ps.get(e.pointerId), n = pos(e); ps.set(e.pointerId, n);
      if (ps.size === 1) { this.v.x -= (n[0] - old[0]) / this.v.s; this.v.y -= (n[1] - old[1]) / this.v.s / this.P.q; this.v.x = clamp(this.v.x, 0, GEO.W); this.v.y = clamp(this.v.y, 0, GEO.H); this.dirty = true; }
      else if (ps.size === 2) { const [a, b] = [...ps.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) this.zoom(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; }
    });
    const up = e => { ps.delete(e.pointerId); pinch = 0; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  }
  // พื้น ทะเล ภูเขา เมือง และเส้นทาง: วาดเก็บไว้ วาดใหม่เมื่อมุมมองเปลี่ยน
  still3d() {
    const g = this.sg, { W, H, dpr, v, P } = this, T = this.tilt;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sea = g.createLinearGradient(0, 0, W * .4, H); sea.addColorStop(0, '#48B4F2'); sea.addColorStop(1, '#1C7FD6'); g.fillStyle = sea; g.fillRect(0, 0, W, H);
    const land = (dx, dy, fn) => { g.save(); g.translate(W / 2 + dx, H / 2 + dy); g.scale(v.s, v.s * P.q); g.translate(-v.x, -v.y); fn(); g.restore(); };
    const e = clamp(5 + v.s * 2, 7, 16) * T;
    g.lineJoin = 'round';
    for (const [w, c] of [[30, 'rgba(120,215,250,.28)'], [17, 'rgba(150,228,252,.42)'], [7, 'rgba(225,248,255,.75)']]) land(0, e, () => { g.lineWidth = w / v.s; g.strokeStyle = c; g.stroke(ALL); });
    if (T > .05) {
      land(e * .9, e * 1.9, () => { g.fillStyle = 'rgba(8,55,105,.26)'; g.fill(ALL); });
      for (let k = e; k > 0; k -= 1.4) land(0, k, () => { g.fillStyle = k > e * .55 ? '#B98A54' : '#DDB87C'; g.fill(ALL); g.lineWidth = .8 / v.s; g.strokeStyle = g.fillStyle; g.stroke(ALL); });
    }
    land(0, 0, () => { for (const c of LAND) { g.fillStyle = TINT[c.n] || '#C6E3A0'; g.fill(c.p); } g.lineWidth = 2 / v.s; g.strokeStyle = 'rgba(255,255,255,.75)'; for (const c of LAND) g.stroke(c.p); });
    // เส้นทาง
    const rs = [...this.shown()].sort((a, b) => this.sels.includes(a.id) - this.sels.includes(b.id));
    this.legs = [];
    for (const r of rs) for (const l of routeLegs(r)) {
      const sel = this.sels.includes(r.id), sp = l.pts.map(p => [this.X(p[0]), this.Y(p[1])]);
      let line = l.mode === 'air' ? sp : shift(sp, (OFF[l.mode] || 0));
      const arch = l.mode === 'air' ? Math.min(150, Math.hypot(sp.at(-1)[0] - sp[0][0], sp.at(-1)[1] - sp[0][1]) * .26) : 0;
      const up = arch ? line.map((p, i) => [p[0] + Math.sin(i / (line.length - 1) * Math.PI) * arch * .45 * (1 - T * .5), p[1] - Math.sin(i / (line.length - 1) * Math.PI) * arch * (T * .8 + .2)]) : line;
      this.legs.push({ r, ...l, sel, ground: line, line: up, arch }); this.road(g, l.mode, line, up, sel, v.s);
    }
    if (T < .5) { this.dirty = false; return; }
    // ของที่ตั้งบนพื้น เรียงจากไกลมาใกล้
    const u = clamp(.42 + v.s * .13, .5, 1.25), items = [], keep = [];
    const show = Object.keys(NODES).map(k => { const p = pt(k); return { k, X: this.X(p[0]), Y: this.Y(p[1]) }; }).sort((a, b) => (b.k === this.dest) - (a.k === this.dest) || (b.k === 'BKK') - (a.k === 'BKK') || PORT.has(b.k) * (b.k === 'LCB') - PORT.has(a.k) * (a.k === 'LCB') || (TIER[b.k] || 0) - (TIER[a.k] || 0));
    for (const c of show) { if (c.X < -80 || c.X > W + 80 || c.Y < -60 || c.Y > H + 90) continue; if (keep.some(o => Math.hypot(o.X - c.X, (o.Y - c.Y) * 1.3) < 52 * u)) continue; keep.push(c); items.push({ y: c.Y, f: () => city(g, c.k, c.X, c.Y, u, P) }); }
    const clear = (x, y, d) => !keep.some(o => Math.hypot(o.X - x, (o.Y - y - 10 * u) * 1.2) < 54 * u) && !this.near.some(n => Math.hypot(n[0] - x, (n[1] - y) * 1.2) < d);
    this.near = NEAR.map(p => [this.X(p[0]), this.Y(p[1])]).filter(p => p[0] > -40 && p[0] < W + 40 && p[1] > -40 && p[1] < H + 60);
    MOUNT.forEach(([la, lo], i) => { const p = proj([la, lo]); for (let j = 0; j < 3; j++) { const X = this.X(p[0]) + (j - 1) * 24 * u, Y = this.Y(p[1]) + (j === 1 ? 7 : 0) * u, h = hash(i, j); if (X > -60 && X < W + 60 && Y > -10 && Y < H + 60 && clear(X, Y - 6 * u, 32 * u)) items.push({ y: Y, f: () => mountain(g, X, Y, u, h) }); } });
    const lv = 2 ** Math.round(Math.log2(30 / v.s)); // ระยะห่างต้นไม้ตามระดับซูม
    const gx0 = Math.floor((v.x - W / 2 / v.s) / lv), gx1 = (v.x + W / 2 / v.s) / lv, gy0 = Math.floor((v.y - H / 2 / v.s / P.q) / lv), gy1 = (v.y + H / 2 / v.s / P.q) / lv + 1;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = gx0; i <= gx1; i++) for (let j = gy0; j <= gy1; j++) {
      const h = hash(i, j + lv); if (h > .4) continue;
      const x = (i + hash(j, i)) * lv, y = (j + hash(i + 9, j)) * lv, X = this.X(x), Y = this.Y(y);
      const key = lv + ',' + i + ',' + j; let ok = this.landCache.get(key);
      if (ok === undefined) { ok = g.isPointInPath(ALL, x, y) && g.isPointInPath(ALL, x + lv * .24, y + lv * .27) && g.isPointInPath(ALL, x - lv * .27, y); this.landCache.set(key, ok); }
      if (!ok || !clear(X, Y, 17 * u)) continue;
      items.push({ y: Y, f: () => treeAt(g, X, Y, u * (.75 + h), hash(i, j * 3), P, dpr) });
    }
    g.restore();
    items.sort((a, b) => a.y - b.y).forEach(o => o.f());
    this.u = u; this.dirty = false;
  }
  road(g, m, line, up, sel, s) {
    const path = (p) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); }, k = clamp(.62 + s * .09, .7, 1.15) * (sel ? 1.2 : .92);
    const st = (w, c, d = [], cap = 'round') => { g.lineWidth = w * k; g.strokeStyle = c; g.setLineDash(d.map(x => x * k)); g.lineCap = cap; g.stroke(); };
    g.save(); const col = MODES[m].color;
    if (sel && m !== 'air') { path(line); g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = 12; st(m === 'road' || m === 'rail' ? 19 : 9, m === 'road' || m === 'rail' ? '#FFF6C9' : 'rgba(255,255,255,.55)'); g.shadowBlur = 0; }
    else g.globalAlpha = this.rep ? .95 : .8;
    if (m === 'road') { path(line.map(p => [p[0] + 1.5, p[1] + 2.5])); st(12, 'rgba(30,60,40,.22)'); path(line); st(12, '#F3EEDF'); st(8.6, '#5B6473'); st(1.4, '#FFFFFF', [6, 6], 'butt'); if (sel) { path(shift(line, 0)); } }
    else if (m === 'rail') { path(line.map(p => [p[0] + 1.5, p[1] + 2.5])); st(12, 'rgba(30,60,40,.22)'); path(line); st(12, '#DCCBA8'); st(9.5, '#7A5230', [2.4, 4], 'butt'); st(6, '#4A5160'); st(3.6, '#DCCBA8'); path(line); st(3.6, '#7A5230', [2.4, 4], 'butt'); }
    else if (m === 'air') { path(line); st(3, 'rgba(20,50,80,.25)', [3, 8]); path(up); st(sel ? 5.5 : 4, '#fff'); st(sel ? 3.6 : 2.6, col, [9, 7]); }
    else { path(line); st(9, 'rgba(255,255,255,.35)'); st(4.2, '#fff', [12, 9]); st(2.4, m === 'coastal' ? '#0E63B5' : '#1D3F8F', [12, 9]); }
    g.restore();
  }
  frame(t) {
    if (!this.W) return;
    const g = this.g, { W, H, dpr } = this;
    if (this.anim) { const k = clamp((t - this.anim.t) / 620, 0, 1), e = 1 - (1 - k) ** 3, { from, to } = this.anim; this.v = { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e), s: from.s * (to.s / from.s) ** e }; this.dirty = true; if (k === 1) this.anim = null; }
    if (this.tilt !== this.tiltTo) { const d = this.tiltTo - this.tilt; this.tilt = Math.abs(d) < .04 || this.still ? this.tiltTo : this.tilt + d * .2; this.dirty = true; }
    // ระหว่างลากหรือซูม ใช้ภาพเดิมเลื่อนตามไปก่อน แล้ววาดใหม่เป็นช่วงๆ
    if (this.dirty && t - this.last > (this.cost || 0) * 1.6) { const a = performance.now(); this.still3d(); this.sv = { ...this.v }; this.cost = performance.now() - a; this.last = t; }
    const v = this.v, o = this.sv, k = v.s / o.s, P = this.P;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#2C93E2'; g.fillRect(0, 0, W, H);
    const dx = (o.x - v.x) * v.s, dy = (o.y - v.y) * v.s * P.q; g.drawImage(this.st, W / 2 - W / 2 * k + dx, H / 2 - H / 2 * k + dy, W * k, H * k);
    const moved = (p) => [(p[0] - W / 2) * k + W / 2 + dx, (p[1] - H / 2) * k + H / 2 + dy];
    // คลื่น
    if (!this.anim && k === 1) {
      const tag = v.s.toFixed(4) + P.q; if (tag !== this.seaTag) { this.seaTag = tag; this.seaCache.clear(); }
      g.lineCap = 'round'; g.lineWidth = 1.8; const cw = 74, ch = 46, wx = v.x * v.s, wy = v.y * v.s * P.q, bx = Math.floor((wx - W / 2) / cw), by = Math.floor((wy - H / 2) / ch);
      for (let i = bx - 1; i <= bx + W / cw + 1; i++) for (let j = by - 1; j <= by + H / ch + 1; j++) {
        const h = hash(i, j); if (h > .55) continue; const a = Math.sin((this.still || !this.on ? 1 : t / 900) + h * 20); if (a < 0) continue;
        const ax = i * cw + h * 60, ay = j * ch + h * 30, key = i + ',' + j; let sea = this.seaCache.get(key);
        if (sea === undefined) { g.setTransform(1, 0, 0, 1, 0, 0); const t2 = (dx, dy) => g.isPointInPath(ALL, (ax + dx) / v.s, (ay + dy) / v.s / P.q); sea = !(t2(0, 0) || t2(24, 0) || t2(4, -18)); g.setTransform(dpr, 0, 0, dpr, 0, 0); this.seaCache.set(key, sea); }
        if (!sea) continue; const x = ax - wx + W / 2 + a * 5, y = ay - wy + H / 2;
        g.strokeStyle = `rgba(255,255,255,${(a * .5).toFixed(2)})`; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 7, y - 4, x + 14, y); g.quadraticCurveTo(x + 19, y + 3, x + 24, y); g.stroke();
      }
    }
    if (this.rep) { this.convoy(g, moved, P); this.arrivals(g); return; }
    this.fleet(g, t, moved, P); this.labels(g, moved);
  }
  fleet(g, t, mv, P) {
    const u = (this.u || .8) * 1.16;
    if (!this.on && !this.dest) return;
    for (const id of this.sels) this.fleetOf(g, t, mv, P, u, (this.legs || []).filter(l => l.r.id === id));
    if (this.go && t - this.go.t > 4300) { const f = this.go.cb; this.go = null; f && f(); }
  }
  fleetOf(g, t, mv, P, u, sel) {
    if (!sel.length) return;
    const ws = sel.map(l => ({ l, w: walker(l.ground.map(mv)) })), total = ws.reduce((s, x) => s + x.w.L, 0);
    let runs;
    if (this.go) { // ออกเดินทางหลังบันทึก
      const p = clamp((t - this.go.t) / 4200, 0, 1), e = p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2; runs = [0, 1, 2].map(i => e * (total + 120) - i * 60).filter(d => d >= 0 || p === 0).map(d => Math.min(total, d));
    } else { const n = clamp(Math.round(total / 230), 1, 3); runs = Array.from({ length: n }, (_, i) => ((this.still ? .5 : t / 1000 * 26 / total) + i / n) % 1 * total); }
    for (const d of runs) this.draw1(g, ws, d, u, this.team, P, mv, 4);
  }
  // วาดยานพาหนะหนึ่งคันที่ระยะ d (พิกเซล) บนเส้นทาง
  draw1(g, ws, d, u, team, P, mv, cars) {
    let i = 0; while (i < ws.length - 1 && d > ws[i].w.L) { d -= ws[i].w.L; i++; }
    const { l, w } = ws[i], yaw = (a) => Math.atan2(Math.sin(a) / P.q, Math.cos(a));
    if (l.mode === 'rail') Array.from({ length: cars }, (_, c) => ({ c, q: w.at(d - c * 25 * u) })).filter(x => d - x.c * 25 * u >= 0 || x.c === 0).sort((a, b) => a.q.y - b.q.y).forEach(({ c, q }) => vehicle(g, 'rail', q.x, q.y, yaw(q.a), u, team, P, c));
    else if (l.mode === 'air') { const f = d / w.L, q = w.at(d), n = l.line.length - 1, j = clamp(f * n, 0, n - .001), a = mv(l.line[j | 0]), b = mv(l.line[(j | 0) + 1]), x = lerp(a[0], b[0], j % 1), y = lerp(a[1], b[1], j % 1); vehicle(g, 'air', x, Math.max(y, q.y), yaw(Math.atan2(b[1] - a[1], b[0] - a[0])), u * 1.05, team, P, Math.max(0, q.y - y)); }
    else { const q = w.at(d); vehicle(g, l.mode, q.x, q.y, yaw(q.a), u, team, P); }
  }
  // ---------- ฉากเล่นซ้ำ: ยานพาหนะของทุกทีมวิ่งตามวันจริง ----------
  replay(items, week, { duration = 15000, day, onDone } = {}) {
    const ships = items.filter(i => i.line.shipped && i.line.route_id).map(i => ({ ...i, r: findRoute(i.line.route_id) })).filter(i => i.r), start = weekStart(week);
    const routes = [...new Map(ships.map(s => [s.r.id, s.r])).values()], teams = [...new Set(ships.map(s => s.team))];
    const by = {}; ships.forEach(s => { s.lane = by[s.r.id + s.line.depart] = (by[s.r.id + s.line.depart] ?? -1) + 1; s.ti = teams.indexOf(s.team); });
    this.dest = null; this.sels = []; this.go = null; this.rep = { ships, routes, start, end: Math.max(start + 6, ...ships.map(s => s.line.arrive)), day: start }; this.dirty = true; this.last = -1e9; this.legs = []; this.fit(true); this.play();
    const t0 = performance.now(), me = this.rep; let done = false;
    const tick = () => { if (done || this.rep !== me) return; const p = this.still ? 1 : clamp((performance.now() - t0) / duration, 0, 1); me.day = start + p * (me.end - start + 1.2); day && day(me.day, me); if (p < 1) requestAnimationFrame(tick); else { done = true; onDone && onDone(); } };
    tick();
    return () => { if (done || this.rep !== me) return; done = true; me.day = me.end + 2; day && day(me.day, me); onDone && onDone(); };
  }
  convoy(g, mv, P) {
    const { ships, day } = this.rep, u = (this.u || .7) * 1.12, cache = {};
    ships.map(s => {
      const ws = cache[s.r.id] ||= this.legs.filter(l => l.r.id === s.r.id).map(l => ({ l, w: walker(l.ground.map(mv)) })), L = ws.reduce((a, x) => a + x.w.L, 0);
      const f = (day - s.line.depart) / Math.max(.6, s.line.arrive - s.line.depart); if (f <= 0 || f >= 1 || !ws.length) return null;
      return { s, ws, d: clamp(f * L - s.lane * 46 * u * (1 - f), 0, L) };
    }).filter(Boolean).forEach(x => this.draw1(g, x.ws, x.d, u, x.s.color, P, mv, 3));
  }
  // ป้ายเมืองพร้อมผลการส่งของแต่ละทีม
  arrivals(g) {
    const { ships, day } = this.rep, dests = [...new Set(ships.map(s => s.r.id.split('-')[0]))], used = [];
    const rr = (x, y, w, h, q) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, q) : g.rect(x, y, w, h); };
    g.textAlign = 'center'; g.textBaseline = 'middle';
    [['BKK', '#FFC93A', '#1C2A44'], ...dests.map(k => [k, '#fff', '#1C2A44'])].map(([k, bg, ink]) => { const p = pt(k); return { k, bg, ink, X: this.X(p[0]), Y: this.Y(p[1]) }; }).sort((a, b) => a.Y - b.Y).forEach(({ k, bg, ink, X, Y }) => {
      const list = ships.filter(s => s.r.id.split('-')[0] === k && day >= s.line.arrive).sort((a, b) => a.ti - b.ti), cols = Math.min(6, Math.max(1, list.length)), rows = Math.ceil(list.length / cols);
      g.font = '600 15px Kanit, sans-serif'; const w = Math.max(g.measureText(NODES[k].name).width + 22, list.length ? cols * 27 + 12 : 0), h = 26 + rows * 27 + (rows ? 4 : 0);
      let x = clamp(X - w / 2, this.inset.l + 4, this.W - this.inset.r - w - 4), y = Y + 12; while (used.some(o => x < o[0] + o[2] && x + w > o[0] && y < o[1] + o[3] && y + h > o[1])) y += 8; used.push([x, y, w, h]);
      rr(x, y + 3, w, h, 10); g.fillStyle = 'rgba(15,40,80,.32)'; g.fill(); rr(x, y, w, h, 10); g.fillStyle = bg; g.fill(); g.fillStyle = ink; g.fillText(NODES[k].name, x + w / 2, y + 14);
      list.forEach((s, i) => {
        const cx = x + w / 2 + ((i % cols) - (Math.min(cols, list.length - (i / cols | 0) * cols) - 1) / 2) * 27, cy = y + 40 + (i / cols | 0) * 27, bad = s.line.spoiled || s.line.lateDays > 0, pop = this.still ? 1 : clamp((day - s.line.arrive) * 3, 0, 1), rad = 11 * (1 + Math.sin(pop * Math.PI) * .5);
        g.beginPath(); g.arc(cx, cy, rad, 0, TAU); g.fillStyle = s.color; g.fill(); g.lineWidth = 2.5; g.strokeStyle = bad ? '#C9230F' : '#2E9E3F'; g.stroke();
        g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.45)'; g.font = `700 ${s.line.spoiled ? 10 : 12}px Kanit, sans-serif`; const tx = s.line.spoiled ? 'เสีย' : bad ? '+' + s.line.lateDays : '✓'; g.strokeText(tx, cx, cy + 1); g.fillStyle = '#fff'; g.fillText(tx, cx, cy + 1);
      });
    });
  }
  labels(g, mv) {
    const used = [], i = this.inset; const hit = (r) => used.some(o => r[0] < o[0] + o[2] && r[0] + r[2] > o[0] && r[1] < o[1] + o[3] && r[1] + r[3] > o[1]);
    const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
    if (!this.dest) return;
    const L = this.legs || [], swap = new Set(L.filter((l, i) => l.sel && l.keys && L[i + 1]?.r === l.r).map(l => l.keys.at(-1)));
    const title = (k) => (swap.has(k) ? '⇄ ' : '') + NODES[k].name;
    const names = new Set(['BKK', this.dest]); (this.legs || []).forEach(l => (l.keys || []).forEach(k => NODES[k] && (l.sel || PORT.has(k) || (TIER[k] || 0) > 1) && names.add(k)));
    g.textBaseline = 'middle'; g.textAlign = 'center'; const T = this.tilt;
    names.forEach(k => { const p = pt(k), main = k === this.dest || k === 'BKK'; g.fillStyle = main ? (k === 'BKK' ? '#F7B500' : '#E8432F') : '#fff'; g.strokeStyle = '#1C2A44'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(this.X(p[0]), this.Y(p[1]), main ? 8 : 5, (main ? 8 : 5) * lerp(1, .7, T), 0, 0, TAU); g.fill(); g.stroke(); });
    [...names].sort((a, b) => (b === this.dest || b === 'BKK') - (a === this.dest || a === 'BKK')).forEach(k => {
      const p = pt(k), X = this.X(p[0]), Y = this.Y(p[1]), main = k === this.dest || k === 'BKK'; g.font = `600 ${main ? 15 : 12.5}px Kanit, sans-serif`;
      const w = g.measureText(title(k)).width + (main ? 22 : 14), h = main ? 27 : 21, r = [X - w / 2, Y + (main ? 13 : 9), w, h];
      if (hit(r)) return; used.push(r);
      rr(r[0], r[1] + 2.5, w, h, 8); g.fillStyle = 'rgba(15,40,80,.3)'; g.fill(); rr(...r, 8); g.fillStyle = main ? (k === 'BKK' ? '#FFC93A' : '#E8432F') : '#fff'; g.fill(); g.fillStyle = main && k !== 'BKK' ? '#fff' : '#1C2A44'; g.fillText(title(k), X, r[1] + h / 2 + 1);
    });
    [...(this.legs || [])].reverse().filter(l => !l.dray).forEach(l => {
      const m = MODES[l.mode], txt = `${m.short} ${l.km.toLocaleString('en-US')} กม.`; g.font = '600 13px Kanit, sans-serif'; const w = g.measureText(txt).width + 20, h = 25, wk = walker(l.line.map(mv));
      for (const f of [.5, .38, .62, .28, .72, .2, .82]) {
        const q = wk.at(wk.L * f); for (const sx of [0, -1, 1]) { const r = [q.x - w / 2 + sx * (w / 2 + 14), q.y - 12, w, h];
          if (hit(r) || r[0] < i.l + 4 || r[0] + w > this.W - i.r - 4 || r[1] < i.t || r[1] + h > this.H - i.b) continue; used.push(r);
          g.globalAlpha = 1; rr(r[0], r[1] + 3, w, h, 8); g.fillStyle = 'rgba(15,40,80,.32)'; g.fill(); rr(...r, 8); g.fillStyle = m.color; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.fillStyle = m.ink; g.fillText(txt, r[0] + w / 2, r[1] + h / 2 + 1); return; }
      }
    });
  }
}
export function icon(cv, mode, team) {
  const d = 2; cv.width = 72 * d; cv.height = 48 * d; const g = cv.getContext('2d'); g.scale(d, d); const P = { q: .64, z: .82 };
  if (mode === 'rail') { [[2, -20], [1, -2], [0, 16]].forEach(([c, x]) => vehicle(g, 'rail', 35 + x * .88, 31 + x * .28, .45, .82, team, P, c)); }
  else vehicle(g, mode, 34, mode === 'air' ? 32 : 32, .45, mode === 'ocean' ? .88 : mode === 'coastal' ? 1.05 : mode === 'air' ? 1.05 : 1.3, team, P, 0);
}
const URLS = {};
export function iconURL(mode, team) { return URLS[mode + team] ||= (() => { const c = document.createElement('canvas'); icon(c, mode, team); return c.toDataURL(); })(); }
