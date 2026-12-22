import { MODES, MODE_ORDER, NODES, ROUTES, RULES, CARGO, DESTS, EVENTS, LINES, cardById } from './data.js';
import { MOCK } from './db.js';
import * as E from './engine.js';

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

// ลำดับการต่อโหมดของเส้นทาง: รถ › ลาดกระบัง › ราง › …
const STEP = { road: 'รถ', rail: 'ราง', coastal: 'เรือชายฝั่ง', ocean: 'เรือ', air: 'บิน' };
export const chainHTML = (route) => `<span class="chain">${E.routeSteps(route).map((m, i) => `<i style="background:${MODES[m].color};color:${MODES[m].ink}">${STEP[m]}</i>${route.hubs[i] ? `<em>${esc(route.hubs[i])}</em>` : ''}`).join('')}</span>`;
export const multiTag = (route) => E.isMulti(route) ? '<span class="mtag on">ต่อโหมด</span>' : '<span class="mtag">รถล้วน</span>';

export function routeLegsText(route) {
  const parts = route.legs.map(([m, km]) => m === 'air' ? `บิน ${num(km)} กม.` : `${MODES[m].short} ${num(km)} กม.${MODES[m].unit === 'truck' ? ' (คิดต่อคัน)' : MODES[m].unit === 'container' ? ' (คิดต่อตู้)' : ''}`);
  return `${parts.join(' + ')} ${E.drayLegs(route) ? ` + รถหัวท้าย ${E.drayLegs(route)} ขา` : ''} · ขนถ่าย ${route.transfers} จุด · ข้ามแดน ${route.borders} ด่าน`;
}

export function modeCards() {
  return MODE_ORDER.map(k => {
    const m = MODES[k];
    const rate = m.unit === 'truck' ? `${m.rate} ฿/คัน/กม.` : m.unit === 'container' ? `${m.rate} ฿/ตู้/กม.` : `${m.rate} ฿/ตัน/กม.`;
    const lineCaps = Object.values(LINES).filter(l => l.mode === k).map(l => `${l.name.replace(MODES[k].name, '').replace('รถไฟ', '').trim() || l.name} ${l.cap} ${m.unit === 'container' ? 'ตู้' : 'ตัน'}${l.daysText ? ` (ออก${l.daysText})` : ''}`);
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
      ${RULES.weeks < 3 ? '' : `<li>สัปดาห์ 3–4 วันพุธมี<b>บอร์ดงานด่วน</b> เสนอค่าธรรมเนียมต่อตันได้งานละครั้ง ราคาต่ำสุดที่ไม่เกินเพดานชนะ ชนะได้หลายงาน</li>`}</ul></div>
    <div class="rbox"><h3>เงินเข้า–ออก</h3><ul>
      <li class="money-in"><b>รายได้:</b> ค่าจ้างต่อตัน × ตันที่ส่ง ได้ทันทีเมื่อส่งออก</li>
      <li class="money-out"><b>ค่าขนส่ง:</b> ค่ารถ/ตู้/ตัน × กม. + รถหัวท้าย ${num(RULES.drayCost)} ฿/คัน/ขา + ขนถ่าย ${RULES.transferCost} ฿/ตัน/จุด + ข้ามแดน ${RULES.borderCost} ฿/ตัน/ด่าน</li>
      <li class="money-out"><b>ส่งช้า:</b> หักค่าจ้าง ${pct(RULES.latePct.general)} ต่อวัน (ของสด ${pct(RULES.latePct.perishable)}, มูลค่าสูง ${pct(RULES.latePct.highvalue)})</li>
      <li class="money-out"><b>เลื่อนไปสัปดาห์หน้า:</b> ค่าเก็บ ${RULES.holdingPerDay} ฿/ตัน/วัน และยังต้องส่งตามกำหนดเดิม</li>
      <li>ตัวอย่าง: เชียงใหม่ 40 ตันด้วยรถบรรทุก = 2 คัน × 700 กม. × ${rd.rate} = ${baht(ex)}</li></ul></div>
    <div class="rbox"><h3>ข้อกำหนด</h3><ul>
      <li>รถบรรทุกคิด<b>เต็มคัน</b> ${rd.unitTons} ตัน รถบริษัท ${rd.fleet} คัน/สัปดาห์ เกินนั้นเช่า ${rd.hiredRate} ฿/คัน/กม.</li>
      <li>เรือข้ามประเทศคิด<b>เต็มตู้</b> ${MODES.ocean.unitTons} ตัน ออกวันพฤหัสฯ ตกรอบรอสัปดาห์หน้า</li>
      <li>ที่ว่างรถไฟและเรือแยกตามสาย ดูได้ในแผงวางแผน</li>
      <li>วันถึง = วันออก + วิ่ง + 1 วัน/จุดขนถ่าย + 2 วัน/ด่าน</li>
      <li>ของสดเดินทางเกินกำหนด = เสียหาย ไม่ได้ค่าจ้างและชดเชยอีก ${pct(RULES.spoilClaim)} · สินค้าหนักห้ามบิน</li></ul></div>
    <div class="rbox"><h3>การต่อโหมด (multimodal)</h3><ul>
      <li>รถไฟ เรือ และเครื่องบินไปไม่ถึงหน้าประตูลูกค้า ต้องมี<b>รถหัวท้าย</b>รับและส่ง คิด ${num(RULES.drayCost)} ฿/คัน/ขา (คันละ ${rd.unitTons} ตัน) ไม่นับโควตารถบริษัท</li>
      <li>ทุกจุดที่เปลี่ยนโหมดเสียค่าขนถ่ายและเวลา แลกกับค่าขนส่งช่วงไกลที่ถูกลง ระยะยิ่งไกลยิ่งมีโอกาสคุ้ม แต่ต้องคำนวณ</li>
      <li>"แบ่งส่ง 2 เส้นทาง" คือแยกของไปคนละทาง <b>ไม่ใช่</b>การต่อโหมด</li></ul></div>
    <div class="rbox"><h3>หนึ่งสัปดาห์เล่นอย่างไร</h3><ul>
      <li>เลือกงาน → ดูแผนที่ → เลือกเส้นทาง ใส่ตัน แล้วกด<b>บันทึก</b> (แบ่ง 2 เส้นทาง หรือเลื่อนบางส่วนได้)</li>
      <li>กด<b>ส่งแผนทั้งสัปดาห์</b>ก่อนหมดเวลา</li>
      <li>การ์ดเหตุการณ์มี 2 แบบ: <b>รู้ล่วงหน้า</b> ใช้คำนวณได้เลย กับ<b>พยากรณ์</b> (สัปดาห์ 2–4 สัปดาห์ละ 2 ใบ สุ่มจากสำรับ 14 ใบ) ที่บอกแค่โอกาส มีทั้งข่าวร้ายและข่าวดี ตอนจบสัปดาห์สุ่มทีมมาเปิดการ์ด</li></ul></div>
  </div>`;
}

// สถานะเกมที่เก็บในห้อง (คอลัมน์ reveal): สำรับการ์ด ผู้เปิดการ์ด บอร์ดงานด่วน
export const game = (room) => (room && room.reveal) || {};
// set = โจทย์สุ่มของรอบซ้อม (ไม่มี = รอบจริง), round = เลขรอบ เพิ่มทุกครั้งที่ล้างผลเริ่มใหม่
export const isPractice = (room) => !!game(room).set;
export const roundOf = (room) => game(room).round || 0;
export const pracTag = (room) => isPractice(room) ? '<span class="prac">รอบซ้อม</span>' : '';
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

// อันดับจากผลสะสม
export function standings(teams, results) {
  return teams.map(t => {
    const rs = results.filter(r => r.team_id === t.id).sort((a, b) => a.week - b.week);
    const last = rs[rs.length - 1];
    return { ...t, cumulative: last ? Number(last.cumulative) : 0, weeks: rs };
  }).sort((a, b) => b.cumulative - a.cumulative || a.name.localeCompare(b.name));
}

// ---------- ไอคอนสินค้าแบบกล่อง 3 มิติ ----------
const crate = (a, b, c) => `<path d="M24 6 42 15v19L24 43 6 34V15z" fill="${b}"/><path d="M24 6 42 15 24 24 6 15z" fill="${a}"/><path d="M24 24 42 15v19L24 43z" fill="${c}"/>`;
const ART = {
  general: crate('#F0C48A', '#D79A55', '#B97C3B') + '<path d="M15 10.500 33 19.500v7l-4-1.600v-4L11 12.500z" fill="#fff" opacity=".75"/>',
  perishable: crate('#BFEFFF', '#7CCBF0', '#4FA5D6') + '<path d="M15 24v9m-4-7 8 5m0-5-8 5" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>',
  highvalue: crate('#8C7BE0', '#6A57C9', '#4E3DA6') + '<path d="m24 11 6 4-6 5-6-5z" fill="#FFE27A"/>',
  heavy: crate('#A9B4C2', '#7E8B9C', '#5D6979') + '<circle cx="15" cy="28" r="6" fill="none" stroke="#FFC93A" stroke-width="3" stroke-dasharray="3 1.700"/><circle cx="15" cy="28" r="2" fill="#FFC93A"/>'
};
export const cargoIcon = (c) => `<svg class="cargo" viewBox="0 0 48 48" fill="none" aria-hidden="true">${ART[c] || ART.general}</svg>`;
export const CARGO_SHORT = { general: 'สินค้าทั่วไป', perishable: 'ของสด', heavy: 'เครื่องจักรหนัก', highvalue: 'มูลค่าสูง' };
