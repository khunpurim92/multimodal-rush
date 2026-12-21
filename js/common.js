import { MODES, MODE_ORDER, NODES, ROUTES, RULES, CARGO, DESTS, EVENTS, LINES, cardById } from './data.js';
import { MOCK } from './db.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const baht = (n) => (n < 0 ? '-' : '') + '฿' + Math.abs(Math.round(n || 0)).toLocaleString('en-US');
export const num = (n) => Math.round(n || 0).toLocaleString('en-US');

export const TEAM_COLORS = [
  { color: '#238A30', label: 'เขียว' }, { color: '#D4351F', label: 'แดง' }, { color: '#F7B500', label: 'เหลือง' },
  { color: '#1D3F8F', label: 'น้ำเงิน' }, { color: '#1A73C9', label: 'ฟ้า' }, { color: '#8E44AD', label: 'ม่วง' }
];

export function logo(size = 'm') {
  const fs = { s: 26, m: 36, l: 44 }[size];
  const w = { s: 150, m: 190, l: 230 }[size];
  return `<div class="logo" style="--fs:${fs}px">
    <div class="logo-word">ขนส่งข้ามแดน</div>
    <svg aria-hidden="true" width="${w}" height="20" viewBox="0 0 220 22"><line x1="12" y1="11" x2="208" y2="11" stroke="#1C1F2A" stroke-width="6"/><g fill="#fff" stroke-width="5"><circle cx="12" cy="11" r="7" stroke="#D4351F"/><circle cx="61" cy="11" r="7" stroke="#F7B500"/><circle cx="110" cy="11" r="7" stroke="#238A30"/><circle cx="159" cy="11" r="7" stroke="#1A73C9"/><circle cx="208" cy="11" r="7" stroke="#1D3F8F"/></g></svg>
    <div class="logo-sub">MULTIMODAL RUSH</div></div>`;
}

export function mockBanner() {
  if (!MOCK) return '';
  return `<div class="mock">โหมดทดลอง: ข้อมูลเก็บในเบราว์เซอร์นี้เท่านั้น เปิดหลายแท็บในเครื่องเดียวเพื่อลองเล่นได้ ใส่ค่า Supabase ใน js/config.js เพื่อเล่นจริงหลายเครื่อง</div>`;
}

export function fmtClock(sec) {
  sec = Math.max(0, Math.floor(sec));
  return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
}
export function secondsLeft(room) {
  if (room.paused_left != null) return room.paused_left;
  if (!room.deadline) return 0;
  return (new Date(room.deadline).getTime() - Date.now()) / 1000;
}

export function routeLegsText(route) {
  const parts = route.legs.map(([m, km]) => m === 'air' ? `บิน ${num(km)} กม.` : `${MODES[m].short} ${num(km)} กม.${MODES[m].unit === 'truck' ? ' (คิดต่อคัน)' : MODES[m].unit === 'container' ? ' (คิดต่อตู้)' : ''}`);
  return `${parts.join(' + ')} · ขนถ่าย ${route.transfers} จุด · ข้ามแดน ${route.borders} ด่าน`;
}

export function modeCards() {
  return MODE_ORDER.map(k => {
    const m = MODES[k];
    const rate = m.unit === 'truck' ? `${m.rate} ฿/คัน/กม.` : m.unit === 'container' ? `${m.rate} ฿/ตู้/กม.` : `${m.rate} ฿/ตัน/กม.`;
    const lineCaps = Object.values(LINES).filter(l => l.mode === k).map(l => `${l.name.replace(MODES[k].name, '').replace('รถไฟ', '').trim() || l.name} ${l.cap} ${m.unit === 'container' ? 'ตู้' : 'ตัน'}`);
    const cap = m.unit === 'truck' ? `รถบริษัท ${m.fleet} คัน` : lineCaps.length ? lineCaps.join('<br>') : m.cap == null ? 'ไม่จำกัด' : `${m.cap} ตัน`;
    return `<div class="mcard"><div class="mcard-top" style="background:${m.color};color:${m.ink}"><b>${m.name}</b><span>${m.short}</span></div>
      <div class="mcard-body">
        <div class="row"><span>ค่าขนส่ง</span><b>${rate}</b></div>
        ${m.unit === 'truck' ? `<div class="row"><span>รถเช่าเพิ่ม</span><b>${m.hiredRate} ฿/คัน/กม.</b></div>` : ''}
        ${m.unitTons ? `<div class="row"><span>บรรทุก</span><b>${m.unitTons} ตัน/${m.unit === 'truck' ? 'คัน' : 'ตู้'}</b></div>` : ''}
        <div class="row"><span>ความเร็ว</span><b>${m.speed ? num(m.speed) + ' กม./วัน' : 'ถึงใน 1 วัน'}</b></div>
        <div class="row"><span>วันออก</span><b>${m.daysText}</b></div>
        <div class="row last"><span>ความจุ/สัปดาห์</span><b style="text-align:right">${cap}</b></div>
        <div class="mnote">${m.note}</div>
      </div></div>`;
  }).join('');
}
export const rulesLine = () => `ได้ค่าจ้างเมื่อส่งของ · ส่งช้าหักค่าจ้าง ${RULES.latePct.general * 100}% ต่อวัน (ของสด ${RULES.latePct.perishable * 100}%, สินค้ามูลค่าสูง ${RULES.latePct.highvalue * 100}%) · ของสดเดินทางเกินกำหนด: ไม่ได้ค่าจ้างและชดเชยอีก ${RULES.spoilClaim * 100}% · ขนถ่าย/เปลี่ยนโหมด ${RULES.transferCost} ฿/ตัน +${RULES.transferDays} วัน ต่อจุด (เส้นทางเครื่องบินไม่เสียวัน) · ข้ามแดน ${RULES.borderCost} ฿/ตัน +${RULES.borderDays} วัน ต่อด่าน · เลื่อนส่ง ${RULES.holdingPerDay} ฿/ตัน/วัน · จบเกมยังไม่ส่ง ชดเชย ${RULES.unshippedClaim * 100}% ของค่าจ้าง`;

export function rulesHTML() {
  const pct = (v) => Math.round(v * 100) + '%';
  const rd = MODES.road;
  const ex = 2 * 700 * rd.rate;
  return `<div class="rules">
    <div class="rbox"><h3>เป้าหมาย</h3><ul>
      <li>ทำ<b>กำไรสะสม</b>ให้มากที่สุดใน ${RULES.weeks} สัปดาห์</li>
      <li>ทุกงานเริ่มที่กรุงเทพฯ ไปปลายทางในไทย อาเซียน และจีน</li>
      <li>งานใหม่เข้ามาทุกวันจันทร์</li>
      <li>สัปดาห์ 3–4 วันพุธมี<b>บอร์ดงานด่วน</b> เสนอค่าธรรมเนียมต่อตันได้งานละครั้ง ราคาต่ำสุดที่ไม่เกินเพดานชนะ ชนะได้หลายงาน</li></ul></div>
    <div class="rbox"><h3>เงินเข้า–ออก</h3><ul>
      <li class="money-in"><b>รายได้:</b> ค่าจ้างต่อตัน × ตันที่ส่ง ได้ทันทีเมื่อส่งออก</li>
      <li class="money-out"><b>ค่าขนส่ง:</b> ค่ารถ/ตู้/ตัน × กม. + ขนถ่าย ${RULES.transferCost} ฿/ตัน/จุด + ข้ามแดน ${RULES.borderCost} ฿/ตัน/ด่าน</li>
      <li class="money-out"><b>ส่งช้า:</b> หักค่าจ้าง ${pct(RULES.latePct.general)} ต่อวัน (ของสด ${pct(RULES.latePct.perishable)}, มูลค่าสูง ${pct(RULES.latePct.highvalue)})</li>
      <li class="money-out"><b>เลื่อนไปสัปดาห์หน้า:</b> ค่าเก็บ ${RULES.holdingPerDay} ฿/ตัน/วัน และยังต้องส่งตามกำหนดเดิม</li>
      <li>ตัวอย่าง: เชียงใหม่ 40 ตันด้วยรถบรรทุก = 2 คัน × 700 กม. × ${rd.rate} = ${baht(ex)}</li></ul></div>
    <div class="rbox"><h3>ข้อกำหนด</h3><ul>
      <li>รถบรรทุกคิด<b>เต็มคัน</b> ${rd.unitTons} ตัน รถบริษัท ${rd.fleet} คัน/สัปดาห์ เกินนั้นเช่า ${rd.hiredRate} ฿/คัน/กม.</li>
      <li>เรือข้ามประเทศคิด<b>เต็มตู้</b> ${MODES.ocean.unitTons} ตัน ออกวันพฤหัสฯ ตกรอบรอสัปดาห์หน้า</li>
      <li>ที่ว่างรถไฟและเรือแยกตามสาย ดูได้ในแผงวางแผน</li>
      <li>วันถึง = วันออก + วิ่ง + 1 วัน/จุดขนถ่าย + 2 วัน/ด่าน</li>
      <li>ของสดเดินทางเกินกำหนด = เสียหาย ไม่ได้ค่าจ้างและชดเชยอีก ${pct(RULES.spoilClaim)} · สินค้าหนักห้ามบิน</li></ul></div>
    <div class="rbox"><h3>หนึ่งสัปดาห์เล่นอย่างไร</h3><ul>
      <li>เลือกงาน → ดูแผนที่ → เลือกเส้นทาง ใส่ตัน แล้วกด<b>บันทึก</b> (แบ่ง 2 เส้นทาง หรือเลื่อนบางส่วนได้)</li>
      <li>กด<b>ส่งแผนทั้งสัปดาห์</b>ก่อนหมดเวลา</li>
      <li>การ์ดเหตุการณ์มี 2 แบบ: <b>รู้ล่วงหน้า</b> ใช้คำนวณได้เลย กับ<b>พยากรณ์</b> (สัปดาห์ 2–4 สัปดาห์ละ 2 ใบ สุ่มจากสำรับ 14 ใบ) ที่บอกแค่โอกาส มีทั้งข่าวร้ายและข่าวดี ตอนจบสัปดาห์สุ่มทีมมาเปิดการ์ด</li></ul></div>
  </div>`;
}

// สถานะเกมที่เก็บในห้อง (คอลัมน์ reveal): สำรับการ์ด ผู้เปิดการ์ด บอร์ดงานด่วน
export const game = (room) => (room && room.reveal) || {};
export const weekCardIds = (room, week) => (game(room).deck || {})[week] || [];
// ผลการ์ดของสัปดาห์: รวมที่ทีมเปิด (แถว card:… ในตาราง bids) และที่อาจารย์เปิดแทน
export function cardOutcomes(room, week, bids = []) {
  const g = game(room), f = g.flip && g.flip.week === week ? g.flip : null;
  if (!f) return null;
  return f.cards.map(c => {
    const b = bids.find(x => x.order_id === 'card:' + c.id && x.week === week);
    const hit = c.hit === true || c.hit === false ? c.hit : b ? Number(b.price) === 1 : null;
    return { ...c, hit, by: c.hit === true || c.hit === false ? 'host' : b ? b.team_id : null };
  });
}

export const CARD_KIND = { bad: { bg: '#FFE7A3', label: 'การ์ดพยากรณ์' }, cost: { bg: '#FFD9C2', label: 'การ์ดพยากรณ์ · ค่าขนส่ง' }, good: { bg: '#D6F2D0', label: 'การ์ดพยากรณ์ · ข่าวดี' } };
// events = [{id, hit}] เมื่อรู้ผลแล้ว
export function eventCards(week, cardIds = [], events = null) {
  const ev = EVENTS[week];
  let h = '';
  if (ev && ev.known) h += `<div class="event"><b class="h" style="font-size:16px">การ์ดรู้ล่วงหน้า: ${esc(ev.known.title)}</b><div class="small">${esc(ev.known.text)}</div></div>`;
  for (const id of cardIds) {
    const c = cardById(id); if (!c) continue;
    const k = CARD_KIND[c.kind] || CARD_KIND.bad;
    const e = events && events.find(x => x.id === id);
    const res = e && e.hit === true ? '<div class="small" style="font-weight:700;margin-top:4px">ผลจริง: เกิดขึ้น</div>' : e && e.hit === false ? '<div class="small" style="font-weight:700;margin-top:4px">ผลจริง: ไม่เกิด</div>' : '';
    h += `<div class="event" style="background:${k.bg}"><div class="small" style="font-weight:600">${k.label} · โอกาส ${Math.round(c.prob * 100)}%</div><b class="h" style="font-size:16px">${esc(c.title)}</b><div class="small">${esc(c.text)}</div>${res}</div>`;
  }
  return h;
}

export const cargoText = (o) => o.cargo === 'perishable' ? `ของสด เดินทางไม่เกิน ${o.maxDays} วัน` : CARGO[o.cargo];
export const revText = (o) => `ค่าจ้าง ${baht(o.revPerTon)}/ตัน (รวม ${baht(o.revPerTon * o.tons)})`;

// ---------- แผนที่ ----------
const C30 = Math.cos(Math.PI / 6);
function isoBox(x, y, w, d, h, col, s) {
  const P = (i, j, k) => [x + (i - j) * C30 * s, y + (i + j) * 0.5 * s - k * s];
  const poly = (pts, f) => `<polygon points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="${f}"/>`;
  const shade = (hex, f) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, '0')).join('');
  return poly([P(0, 0, h), P(w, 0, h), P(w, d, h), P(0, d, h)], shade(col, 1.12))
    + poly([P(0, d, 0), P(w, d, 0), P(w, d, h), P(0, d, h)], col)
    + poly([P(w, 0, 0), P(w, d, 0), P(w, d, h), P(w, 0, h)], shade(col, 0.78));
}
const LAND = 'M0 0H600V40C580 70 560 95 535 115C510 135 470 150 430 160C390 170 350 165 330 160L312 152C322 176 345 230 342 285C338 310 312 330 275 352C260 345 250 335 225 322C210 318 195 316 182 312C188 350 176 395 180 440C184 470 192 485 212 530L220 548C210 556 200 556 196 552C176 525 150 488 122 458C112 440 112 420 116 400C124 378 132 340 130 330C126 315 118 305 100 296C80 290 55 300 25 325L0 330Z';
const TREES = [[60,120],[100,240],[190,150],[320,60],[420,90],[470,60],[90,60],[250,140],[150,250],[240,290],[300,220],[130,400],[60,280],[380,140],[30,200],[290,300]];

function routePathD(route, dest) {
  if (route.path === 'arc') {
    const a = NODES.BKK, b = NODES[dest];
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const k = Math.min(140, len * 0.45);
    const cx = mx + (dy / len) * k * (dx > 0 ? 1 : -1), cy = my - Math.abs(dx / len) * k - 20;
    return { d: `M${a.x} ${a.y}Q${cx.toFixed(0)} ${cy.toFixed(0)} ${b.x} ${b.y}`, mid: [(a.x + 2 * cx + b.x) / 4, (a.y + 2 * cy + b.y) / 4] };
  }
  const pts = route.path;
  const mid = pts[Math.floor((pts.length - 1) / 2)];
  const mid2 = pts[Math.ceil((pts.length - 1) / 2)];
  return { d: 'M' + pts.map(p => p.join(' ')).join('L'), mid: [(mid[0] + mid2[0]) / 2, (mid[1] + mid2[1]) / 2] };
}

export function mapSVG(dest, selectedId) {
  const routes = ROUTES[dest] || [];
  const stops = new Map();
  let paths = '', pills = '';
  const order = [...routes].sort((a, b) => (a.id === selectedId) - (b.id === selectedId));
  for (const r of order) {
    const main = r.legs[0][0];
    const m = MODES[main];
    const { d, mid } = routePathD(r, dest);
    const sel = r.id === selectedId;
    const dash = main === 'air' ? ' stroke-dasharray="1 12"' : '';
    paths += `<path d="${d}" fill="none" stroke="${m.color}" stroke-width="${sel ? 9 : 4}" stroke-linecap="round" stroke-linejoin="round" opacity="${selectedId && !sel ? 0.55 : 1}"${dash}/>`;
    const km = r.legs.reduce((s, l) => s + l[1], 0);
    const label = main === 'air' ? `บิน ${num(km)} กม.` : `${m.short} ${num(km)} กม.`;
    const w = label.length * 6.6 + 16;
    pills += `<g opacity="${selectedId && !sel ? 0.75 : 1}"><rect x="${(mid[0] - w / 2).toFixed(0)}" y="${(mid[1] - 11).toFixed(0)}" width="${w.toFixed(0)}" height="22" rx="6" fill="${m.color}"/><text x="${mid[0].toFixed(0)}" y="${(mid[1] + 4).toFixed(0)}" fill="${m.ink}" text-anchor="middle">${label}</text></g>`;
    if (Array.isArray(r.path)) for (const p of r.path) for (const [k, n] of Object.entries(NODES)) if (n.x === p[0] && n.y === p[1]) stops.set(k, n);
  }
  stops.delete('BKK'); stops.delete(dest);
  let nodes = '';
  for (const [k, n] of stops) nodes += `<circle cx="${n.x}" cy="${n.y}" r="6" fill="#fff" stroke="#1C1F2A" stroke-width="3"/><text class="lbl" x="${n.x + 9}" y="${n.y + 16}">${n.name}</text>`;
  const o = NODES.BKK, t = NODES[dest];
  const trees = TREES.map(([x, y]) => `<rect x="${x - 1}" y="${y}" width="3" height="7" fill="#8A5A34"/><circle cx="${x + 0.5}" cy="${y - 1}" r="7" fill="#3FA33A"/><circle cx="${x - 1}" cy="${y - 3}" r="4" fill="#62C44A"/>`).join('');
  return `<svg class="map" role="img" aria-label="แผนที่เส้นทางจากกรุงเทพฯ ไป${esc(DESTS[dest])}" viewBox="0 0 600 570">
    <rect width="600" height="570" fill="#2F96E8"/>
    <g fill="none" stroke="#8FD0FF" stroke-width="3" stroke-linecap="round"><path d="M300 420c20 6 40 6 60 0M420 300c20 6 40 6 60 0M60 420c16 5 32 5 48 0M480 440c20 6 40 6 60 0M300 520c16 5 32 5 48 0"/></g>
    <path d="${LAND}" transform="translate(0 8)" fill="#4E9A33"/>
    <path d="${LAND}" fill="#8CD15A" stroke="#F2E3B8" stroke-width="6" stroke-linejoin="round"/>
    ${trees}${paths}${nodes}
    <g>${isoBox(o.x - 4, o.y - 14, 3, 2, 1.4, '#F7B500', 7)}</g>
    <g>${isoBox(t.x - 2, t.y - 20, 1.6, 1.4, 3.2, '#E8432F', 7)}</g>
    <text class="lbl" x="${o.x - 70}" y="${o.y + 4}">กรุงเทพฯ</text>
    <text class="lbl big" x="${t.x + 12}" y="${t.y - 18}" text-anchor="${t.x > 480 ? 'end' : 'start'}">${esc(DESTS[dest])}</text>
    <g class="pill">${pills}</g>
  </svg>`;
}

// อันดับจากผลสะสม
export function standings(teams, results) {
  return teams.map(t => {
    const rs = results.filter(r => r.team_id === t.id).sort((a, b) => a.week - b.week);
    const last = rs[rs.length - 1];
    return { ...t, cumulative: last ? Number(last.cumulative) : 0, weeks: rs };
  }).sort((a, b) => b.cumulative - a.cumulative || a.name.localeCompare(b.name));
}
