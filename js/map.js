// แผนที่จริงแบบซูมและเลื่อนได้
import { GEO, COUNTRIES } from './geo.js';
import { NODES, WAY, ROUTES, MODES, DESTS } from './data.js';

const R = Math.PI / 180;
const my = (lat) => Math.log(Math.tan(Math.PI / 4 + lat * R / 2));
const K = GEO.W / ((GEO.lon1 - GEO.lon0) * R);
const Y0 = my(GEO.lat1);
export function proj([lat, lon]) { return [(lon - GEO.lon0) * R * K, (Y0 - my(lat)) * K]; }
const pt = (key) => proj(NODES[key] ? NODES[key].ll : WAY[key]);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => Math.round(n).toLocaleString('en-US');

const COUNTRY_LABELS = [['ไทย', 15.3, 100.9], ['ลาว', 19.2, 102.9], ['เวียดนาม', 13.8, 108.2], ['กัมพูชา', 12.7, 104.6], ['เมียนมา', 21.5, 96.2],
  ['มาเลเซีย', 4.6, 101.9], ['จีน', 29.5, 108.0], ['อินโดนีเซีย', -0.2, 101.0], ['ทะเลจีนใต้', 14.0, 114.5], ['อ่าวไทย', 10.0, 101.6]];

function legLines(route) {
  if (route.path === 'air') return null;
  return route.path.map(keys => keys.map(pt));
}
function airArc(dest) {
  const a = pt('BKK'), b = pt(dest);
  const mx = (a[0] + b[0]) / 2, my2 = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  const off = Math.min(160, len * 0.25);
  const c = [mx + (dy / len) * off, my2 - (dx / len) * off];
  const mid = [(a[0] + 2 * c[0] + b[0]) / 4, (a[1] + 2 * c[1] + b[1]) / 4];
  return { d: `M${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`, mid, pts: [a, c, b] };
}
function midOf(pts) {
  let total = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); total += d; }
  let half = total / 2;
  for (let i = 0; i < seg.length; i++) {
    if (half <= seg[i]) { const t = half / (seg[i] || 1); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; }
    half -= seg[i];
  }
  return pts[0];
}
const pill = (x, y, text, bg, ink, strong) => {
  const w = text.length * 6.6 + 16;
  return `<g class="lab" data-x="${x.toFixed(1)}" data-y="${y.toFixed(1)}" opacity="${strong ? 1 : 0.8}"><rect x="${(-w / 2).toFixed(0)}" y="-11" width="${w.toFixed(0)}" height="22" rx="6" fill="${bg}" stroke="#fff" stroke-width="1.5"/><text x="0" y="4" text-anchor="middle" fill="${ink}" font-size="12" font-weight="600">${esc(text)}</text></g>`;
};

// ถนนกับรางที่วิ่งแนวเดียวกันวาดเป็นเส้นคู่ขนาน (หน่วยแผนที่)
const OFFSET = { road: -2.2, rail: 2.2 };
function offsetLine(pts, off) {
  if (!off || pts.length < 2) return pts;
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    // ไม่ขยับจุดต้นทางและปลายทาง ให้เส้นยังแตะเมือง
    const k = (i === 0 || i === pts.length - 1) ? 0 : off;
    return [p[0] - dy / L * k, p[1] + dx / L * k];
  });
}
// สัญลักษณ์ของแต่ละโหมด (ความหนาคงที่เมื่อซูม)
function lineStyle(mode, d, sel, dim) {
  const m = MODES[mode], op = dim ? 0.45 : 1, ns = 'vector-effect="non-scaling-stroke" fill="none" stroke-linejoin="round"';
  const w = sel ? 1.5 : 1;
  if (mode === 'rail') return `<g opacity="${op}">
    <path d="${d}" ${ns} stroke="#fff" stroke-width="${12 * w}" stroke-linecap="round" opacity=".85"/>
    <path d="${d}" ${ns} stroke="${m.color}" stroke-width="${9 * w}" stroke-dasharray="${2 * w} ${4 * w}"/>
    <path d="${d}" ${ns} stroke="${m.color}" stroke-width="${3 * w}" stroke-linecap="round"/></g>`;
  if (mode === 'road') return `<g opacity="${op}">
    <path d="${d}" ${ns} stroke="#fff" stroke-width="${10 * w}" stroke-linecap="round" opacity=".85"/>
    <path d="${d}" ${ns} stroke="${m.color}" stroke-width="${7 * w}" stroke-linecap="round"/>
    <path d="${d}" ${ns} stroke="#fff" stroke-width="${1.6 * w}" stroke-dasharray="${6 * w} ${5 * w}"/></g>`;
  // เรือ: เส้นประในทะเล
  return `<g opacity="${op}">
    <path d="${d}" ${ns} stroke="#fff" stroke-width="${8 * w}" stroke-linecap="round" opacity=".6"/>
    <path d="${d}" ${ns} stroke="${m.color}" stroke-width="${4.5 * w}" stroke-dasharray="${12 * w} ${7 * w}" stroke-linecap="round"/></g>`;
}
const LEGEND = (() => {
  const row = (mode, label) => {
    const d = 'M4 9H46';
    return `<span><svg width="50" height="18" viewBox="0 0 50 18" aria-hidden="true">${mode === 'air' ? `<path d="${d}" fill="none" stroke="${MODES.air.color}" stroke-width="4" stroke-dasharray="2 7" stroke-linecap="round"/>` : lineStyle(mode, d, false, false)}</svg>${label}</span>`;
  };
  return `<div class="gmap-legend">${row('road', 'ถนน')}${row('rail', 'ราง')}${row('coastal', 'เรือชายฝั่ง')}${row('ocean', 'เรือข้ามประเทศ')}${row('air', 'เครื่องบิน')}</div>`;
})();

export function routeBounds(dest) {
  const xs = [], ys = [];
  const add = ([x, y]) => { xs.push(x); ys.push(y); };
  add(pt('BKK')); add(pt(dest));
  for (const r of ROUTES[dest] || []) {
    const ls = legLines(r);
    if (ls) ls.flat().forEach(add); else airArc(dest).pts.forEach(add);
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

export function mapHTML(dest, selectedId) {
  const routes = [...(ROUTES[dest] || [])].sort((a, b) => (a.id === selectedId) - (b.id === selectedId));
  let lines = '', labels = '';
  const used = new Set(['BKK', dest]);
  for (const r of routes) {
    const sel = r.id === selectedId, dim = selectedId && !sel;
    const ls = legLines(r);
    if (!ls) {
      const m = MODES.air, arc = airArc(dest);
      lines += `<path d="${arc.d}" fill="none" stroke="${m.color}" stroke-width="${sel ? 7 : 4}" stroke-dasharray="${sel ? '2 10' : '2 8'}" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity="${dim ? 0.45 : 1}"/>`;
      labels += pill(arc.mid[0], arc.mid[1], `บิน ${fmt(r.legs[0][1])} กม.`, m.color, m.ink, sel || !selectedId);
      continue;
    }
    ls.forEach((raw, j) => {
      const [mode, km] = r.legs[j]; const m = MODES[mode];
      const pts = offsetLine(raw, OFFSET[mode] || 0);
      const d = 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
      lines += lineStyle(mode, d, sel, dim);
      const mid = midOf(pts);
      labels += pill(mid[0], mid[1], `${m.short} ${fmt(km)} กม.`, m.color, m.ink, sel || !selectedId);
      r.path[j].forEach(k => { if (NODES[k]) used.add(k); });
    });
  }
  let nodes = '';
  for (const k of used) {
    const [x, y] = pt(k); const big = k === dest || k === 'BKK';
    const fill = k === dest ? '#E8432F' : k === 'BKK' ? '#F7B500' : '#fff';
    nodes += `<g class="lab" data-x="${x.toFixed(1)}" data-y="${y.toFixed(1)}"><circle r="${big ? 8 : 5}" fill="${fill}" stroke="#1C1F2A" stroke-width="2.5"/><text x="${big ? 12 : 9}" y="${big ? -9 : -7}" font-size="${big ? 15 : 12}" font-weight="600" fill="#1C1F2A" stroke="#fff" stroke-width="3.5" paint-order="stroke">${esc(NODES[k].name)}</text></g>`;
  }
  const countries = COUNTRIES.map(c => `<path d="${c.d}" fill="${c.name === 'Thailand' ? '#8CD15A' : '#B6E08F'}" stroke="#F2E3B8" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`).join('');
  const clabels = COUNTRY_LABELS.map(([n, la, lo]) => { const [x, y] = proj([la, lo]); return `<g class="lab" data-x="${x.toFixed(1)}" data-y="${y.toFixed(1)}"><text text-anchor="middle" font-size="13" font-weight="600" fill="${n.startsWith('ทะเล') || n.startsWith('อ่าว') ? '#E4F4FF' : '#4E7A36'}" letter-spacing="2">${n}</text></g>`; }).join('');
  return `<div class="gmap-wrap">
    <svg class="map gmap" id="gmap" role="img" aria-label="แผนที่เส้นทางจากกรุงเทพฯ ไป${esc(DESTS[dest] || '')} ซูมและเลื่อนได้" viewBox="0 0 ${GEO.W} ${GEO.H}" preserveAspectRatio="xMidYMid meet">
      <rect x="-2000" y="-2000" width="${GEO.W + 4000}" height="${GEO.H + 4000}" fill="#2F96E8"/>
      ${countries}<g>${clabels}</g>${lines}<g>${nodes}</g><g>${labels}</g>
      <g id="gscale" class="lab" data-x="0" data-y="0"></g>
    </svg>
    <div class="gmap-ctl"><button type="button" class="btn" data-z="in" aria-label="ซูมเข้า">+</button><button type="button" class="btn" data-z="out" aria-label="ซูมออก">−</button><button type="button" class="btn" data-z="fit">ดูทั้งเส้นทาง</button></div>
    ${LEGEND}
    <div class="small muted gmap-hint">ลากเพื่อเลื่อน · หมุนล้อเมาส์หรือถ่างนิ้วเพื่อซูม</div>
  </div>`;
}

// ---------- ซูมและเลื่อน ----------
const state = { dest: null, vb: null };
function fitVB(dest, el) {
  const [x0, y0, x1, y1] = routeBounds(dest);
  const pad = 0.12;
  let w = (x1 - x0) * (1 + 2 * pad), h = (y1 - y0) * (1 + 2 * pad);
  const r = el.getBoundingClientRect(); const ar = (r.width || 600) / (r.height || 500);
  if (w / h < ar) w = h * ar; else h = w / ar;
  w = Math.max(w, 160); h = Math.max(h, 160 / ar);
  // เว้นที่ด้านบนให้ปุ่มซูม และด้านล่างให้มาตราส่วน
  const top = 70 / (r.height || 500) * h, bot = 40 / (r.height || 500) * h;
  const H = h + top + bot, W = H * ar;
  return [(x0 + x1) / 2 - W / 2, (y0 + y1) / 2 - h / 2 - top, W, H];
}
function apply(svg) {
  const [x, y, w, h] = state.vb;
  svg.setAttribute('viewBox', `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
  const s = w / (svg.getBoundingClientRect().width || 600);
  svg.querySelectorAll('.lab').forEach(g => g.setAttribute('transform', `translate(${g.dataset.x} ${g.dataset.y}) scale(${s.toFixed(3)})`));
  // มาตราส่วน 500 กม. ที่ละติจูดกลางจอ
  const latMid = 2 * Math.atan(Math.exp(Y0 - (y + h / 2) / K)) / R - 90;
  const px500 = (500 / (111.32 * Math.cos(latMid * R))) * R * K;
  const sc = svg.querySelector('#gscale');
  sc.dataset.x = (x + 16 * s).toFixed(1); sc.dataset.y = (y + h - 18 * s).toFixed(1);
  sc.setAttribute('transform', `translate(${sc.dataset.x} ${sc.dataset.y}) scale(${s.toFixed(3)})`);
  const L = px500 / s;
  sc.innerHTML = `<rect x="-6" y="-22" width="${(L + 12).toFixed(0)}" height="30" rx="6" fill="#fff" opacity=".9"/><path d="M0 0H${L.toFixed(1)}M0 -5V0M${L.toFixed(1)} -5V0" stroke="#1C1F2A" stroke-width="2.5" fill="none"/><text x="${(L / 2).toFixed(0)}" y="-8" text-anchor="middle" font-size="11" font-weight="600" fill="#1C1F2A">500 กม.</text>`;
}
function zoomAt(svg, factor, cx, cy) {
  let [x, y, w, h] = state.vb;
  const nw = Math.min(GEO.W * 1.2, Math.max(60, w * factor)), nh = nw * (h / w);
  const fx = (cx - x) / w, fy = (cy - y) / h;
  state.vb = [cx - fx * nw, cy - fy * nh, nw, nh];
  apply(svg);
}
function toMap(svg, clientX, clientY) {
  const r = svg.getBoundingClientRect(); const [x, y, w, h] = state.vb;
  return [x + (clientX - r.left) / r.width * w, y + (clientY - r.top) / r.height * h];
}

export function bindMap(dest) {
  const svg = document.getElementById('gmap'); if (!svg) return;
  if (state.dest !== dest || !state.vb) { state.dest = dest; state.vb = fitVB(dest, svg); }
  apply(svg);
  const wrap = svg.parentElement;
  wrap.querySelectorAll('[data-z]').forEach(b => b.addEventListener('click', () => {
    const [x, y, w, h] = state.vb;
    if (b.dataset.z === 'fit') { state.vb = fitVB(dest, svg); apply(svg); }
    else zoomAt(svg, b.dataset.z === 'in' ? 0.7 : 1.4, x + w / 2, y + h / 2);
  }));
  svg.addEventListener('wheel', e => { e.preventDefault(); const [cx, cy] = toMap(svg, e.clientX, e.clientY); zoomAt(svg, e.deltaY > 0 ? 1.15 : 0.87, cx, cy); }, { passive: false });
  const ptrs = new Map(); let last = null, pinch = null;
  svg.addEventListener('pointerdown', e => { svg.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  svg.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 2 && pinch) {
      const [a, b] = [...ptrs.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const [cx, cy] = toMap(svg, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      zoomAt(svg, pinch / d, cx, cy); pinch = d; return;
    }
    if (ptrs.size === 1 && last) {
      const r = svg.getBoundingClientRect(); const [x, y, w, h] = state.vb;
      state.vb = [x - (e.clientX - last[0]) / r.width * w, y - (e.clientY - last[1]) / r.height * h, w, h];
      last = [e.clientX, e.clientY]; apply(svg);
    }
  });
  const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; last = ptrs.size ? [...ptrs.values()][0] : null; };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
}
window.addEventListener('resize', () => { const svg = document.getElementById('gmap'); if (svg && state.vb) apply(svg); });

// ---------- ฉากเล่นซ้ำตอนจบสัปดาห์ (จออาจารย์) ----------
import { findRoute, weekStart } from './engine.js';

function routePoints(route) {
  if (route.path === 'air') {
    const [a, c, b] = airArc(route.id.split('-')[0]).pts, out = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24; out.push([(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]); }
    return out;
  }
  const pts = [];
  route.path.forEach((keys, j) => offsetLine(keys.map(pt), OFFSET[route.legs[j][0]] || 0).forEach(p => pts.push(p)));
  return pts;
}
function along(pts, f) {
  const seg = []; let total = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); total += d; }
  let t = Math.max(0, Math.min(1, f)) * total;
  for (let i = 0; i < seg.length; i++) { if (t <= seg[i]) { const k = t / (seg[i] || 1); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } t -= seg[i]; }
  return pts[pts.length - 1];
}

// items: [{team, color, line}] line = ผลรายงานจาก engine (shipped)
export function replayHTML() {
  const countries = COUNTRIES.map(c => `<path d="${c.d}" fill="${c.name === 'Thailand' ? '#8CD15A' : '#B6E08F'}" stroke="#F2E3B8" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`).join('');
  return `<div class="replay"><svg class="map rmap" id="rmap" role="img" aria-label="ฉากเล่นซ้ำการขนส่งของทุกทีมในสัปดาห์นี้" viewBox="0 0 ${GEO.W} ${GEO.H}" preserveAspectRatio="xMidYMid meet">
    <rect x="-2000" y="-2000" width="${GEO.W + 4000}" height="${GEO.H + 4000}" fill="#2F96E8"/>${countries}<g id="rroutes"></g><g id="rnodes"></g><g id="rdots"></g></svg>
    <div class="rday" id="rday">วันที่ –</div></div>`;
}

export function runReplay(items, week, { duration = 14000, onDone } = {}) {
  const svg = document.getElementById('rmap'); if (!svg) return () => {};
  const ships = items.filter(it => it.line.shipped && it.line.route_id).map(it => ({ ...it, route: findRoute(it.line.route_id) })).filter(it => it.route);
  const start = weekStart(week);
  const end = Math.max(start + 6, ...ships.map(s => s.line.arrive));
  // ขอบเขตภาพ
  const xs = [], ys = [], used = new Set(['BKK']);
  const drawn = new Set(); let routes = '';
  ships.forEach(s => {
    s.pts = routePoints(s.route); s.pts.forEach(([x, y]) => { xs.push(x); ys.push(y); });
    used.add(s.route.id.split('-')[0]);
    if (!drawn.has(s.route.id)) {
      drawn.add(s.route.id);
      if (s.route.path === 'air') routes += `<path d="${airArc(s.route.id.split('-')[0]).d}" fill="none" stroke="${MODES.air.color}" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity=".8"/>`;
      else s.route.path.forEach((keys, j) => { const p = offsetLine(keys.map(pt), OFFSET[s.route.legs[j][0]] || 0); routes += `<g opacity=".7">${lineStyle(s.route.legs[j][0], 'M' + p.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'), false, false)}</g>`; });
    }
  });
  if (!xs.length) { const b = pt('BKK'); xs.push(b[0] - 150, b[0] + 150); ys.push(b[1] - 150, b[1] + 150); }
  const r = svg.getBoundingClientRect(), ar = (r.width || 800) / (r.height || 600);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  let w = (x1 - x0) * 1.15 + 60, h = (y1 - y0) * 1.15 + 60; if (w / h < ar) w = h * ar; else h = w / ar;
  const vb = [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2, w, h];
  svg.setAttribute('viewBox', vb.map(v => v.toFixed(1)).join(' '));
  const s = w / (r.width || 800);
  svg.querySelector('#rroutes').innerHTML = routes;
  svg.querySelector('#rnodes').innerHTML = [...used].map(k => { const [x, y] = pt(k); return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)})"><circle r="6" fill="${k === 'BKK' ? '#F7B500' : '#fff'}" stroke="#1C1F2A" stroke-width="2.5"/><text x="9" y="-8" font-size="13" font-weight="600" fill="#1C1F2A" stroke="#fff" stroke-width="3.5" paint-order="stroke">${esc(NODES[k].name)}</text></g>`; }).join('');
  // จุดของแต่ละทีม: แยกตำแหน่งเล็กน้อยไม่ให้ทับกัน
  const teams = [...new Set(ships.map(x => x.team))];
  const dots = svg.querySelector('#rdots');
  dots.innerHTML = ships.map((x, i) => `<g class="rdot" data-i="${i}"><circle r="8" fill="${x.color}" stroke="#fff" stroke-width="2.5"/><g class="rmark"></g></g>`).join('');
  const els = [...dots.querySelectorAll('.rdot')];
  const dayEl = document.getElementById('rday');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0, t0 = performance.now(), stopped = false;
  const draw = (day) => {
    dayEl.textContent = `วันที่ ${Math.min(end, Math.floor(day))} · ${day <= start + 6 ? 'สัปดาห์นี้' : 'เดินทางต่อหลังจบสัปดาห์'}`;
    ships.forEach((x, i) => {
      const L = x.line, ti = teams.indexOf(x.team);
      const f = day <= L.depart ? 0 : (day - L.depart) / Math.max(0.5, L.arrive - L.depart);
      const [px, py] = along(x.pts, f);
      const ang = ti / Math.max(1, teams.length) * Math.PI * 2, rad = f >= 1 ? 12 * s : (f <= 0 ? 9 * s : 0);
      const el = els[i];
      el.setAttribute('transform', `translate(${(px + Math.cos(ang) * rad).toFixed(1)} ${(py + Math.sin(ang) * rad).toFixed(1)}) scale(${s.toFixed(3)})`);
      el.setAttribute('opacity', f <= 0 ? 0.5 : 1);
      const mk = el.querySelector('.rmark');
      if (f >= 1 && !el.dataset.done) {
        el.dataset.done = 1;
        const bad = L.spoiled || L.lateDays > 0;
        mk.innerHTML = bad ? `<circle r="13" fill="none" stroke="#E8432F" stroke-width="3"/><text y="-15" text-anchor="middle" font-size="12" font-weight="700" fill="#B42A17" stroke="#fff" stroke-width="3" paint-order="stroke">${L.spoiled ? 'เสีย' : 'ช้า ' + L.lateDays}</text>` : `<text y="-12" text-anchor="middle" font-size="14" font-weight="700" fill="#1F7A2C" stroke="#fff" stroke-width="3" paint-order="stroke">✓</text>`;
        if (!reduce) el.querySelector('circle').animate([{ r: 14 }, { r: 8 }], { duration: 400 });
      }
    });
  };
  const loop = (now) => {
    if (stopped) return;
    const p = reduce ? 1 : Math.min(1, (now - t0) / duration);
    draw(start + p * (end - start + 0.999));
    if (p < 1) raf = requestAnimationFrame(loop); else { stopped = true; onDone && onDone(); }
  };
  raf = requestAnimationFrame(loop);
  return () => { if (stopped) return; stopped = true; cancelAnimationFrame(raf); draw(end + 1); onDone && onDone(); };
}
