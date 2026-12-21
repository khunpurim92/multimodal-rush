// ลูกเล่นของเกม: อันดับวิ่งแข่ง วงล้อสุ่มทีม การ์ดพลิก พลุ และเหรียญรางวัล
import { EVENTS, ORDERS } from './data.js';
import * as E from './engine.js';
import { esc, baht } from './common.js';

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ROW = 66;

// ---------- อันดับวิ่งแข่ง ----------
// rows: [{id, name, color, prev, now}]
export function raceHTML(rows) {
  const byPrev = [...rows].sort((a, b) => b.prev - a.prev);
  const max = Math.max(1, ...rows.map(r => Math.abs(r.prev)));
  return `<div class="race" style="height:${rows.length * ROW}px">${byPrev.map((r, i) => `
    <div class="lbrow click race-row" data-team="${r.id}" data-id="${r.id}" role="button" tabindex="0" aria-label="ดูรายละเอียดทีม ${esc(r.name)}" style="transform:translateY(${i * ROW}px)">
      <span class="rk">${i + 1}</span><span class="sw" style="background:${r.color}"></span>
      <div class="mid"><div class="nm"><span>${esc(r.name)}</span><span class="num ${r.prev < 0 ? 'money-out' : 'money-in'}">${baht(r.prev)}</span></div>
      <div class="bar"><i style="width:${Math.round(Math.abs(r.prev) / max * 100)}%;background:${r.prev < 0 ? 'repeating-linear-gradient(45deg,' + r.color + ' 0 6px,#fff 6px 9px)' : r.color}"></i></div></div>
      <span class="tag delta" style="visibility:hidden"></span></div>`).join('')}</div>`;
}
export function runRace(root, rows, ms = 2200) {
  if (!root) return;
  const byNow = [...rows].sort((a, b) => b.now - a.now);
  const max = Math.max(1, ...rows.map(r => Math.abs(r.now)));
  const t = reduce() ? 0 : ms;
  byNow.forEach((r, i) => {
    const el = root.querySelector(`[data-id="${r.id}"]`); if (!el) return;
    el.style.transition = `transform ${t}ms cubic-bezier(.3,.9,.3,1)`;
    el.style.transform = `translateY(${i * ROW}px)`;
    el.querySelector('.rk').textContent = i + 1;
    const bar = el.querySelector('.bar i');
    bar.style.transition = `width ${t}ms ease`;
    bar.style.width = Math.round(Math.abs(r.now) / max * 100) + '%';
    bar.style.background = r.now < 0 ? `repeating-linear-gradient(45deg,${r.color} 0 6px,#fff 6px 9px)` : r.color;
    const num = el.querySelector('.num');
    countTo(num, r.prev, r.now, t);
    const d = r.now - r.prev, tag = el.querySelector('.delta');
    tag.textContent = (d >= 0 ? '+' : '') + baht(d);
    tag.className = 'tag delta ' + (d >= 0 ? 'ok' : 'bad');
    setTimeout(() => { tag.style.visibility = 'visible'; }, t);
  });
}
function countTo(el, from, to, ms) {
  if (!ms) { el.textContent = baht(to); el.className = 'num ' + (to < 0 ? 'money-out' : 'money-in'); return; }
  const t0 = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - t0) / ms), v = from + (to - from) * (1 - Math.pow(1 - p, 3));
    el.textContent = baht(v); el.className = 'num ' + (v < 0 ? 'money-out' : 'money-in');
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------- วงล้อสุ่มทีม ----------
export function wheelHTML(teams) {
  return `<div class="wheel" id="wheel">${teams.map(t => `<div class="wslot" data-id="${t.id}"><span class="sw" style="background:${t.color}"></span>${esc(t.name)}</div>`).join('')}</div>`;
}
export function runWheel(root, pickId, ms = 3200, onDone) {
  const slots = [...(root?.querySelectorAll('.wslot') || [])];
  if (!slots.length) { onDone && onDone(); return; }
  const target = Math.max(0, slots.findIndex(s => s.dataset.id === pickId));
  if (reduce()) { slots[target].classList.add('on', 'win'); onDone && onDone(); return; }
  const steps = slots.length * 3 + target;
  let i = 0;
  const tick = () => {
    slots.forEach(s => s.classList.remove('on'));
    slots[i % slots.length].classList.add('on');
    if (i >= steps) { slots[target].classList.add('win'); onDone && onDone(); return; }
    const p = i / steps; i++;
    setTimeout(tick, 60 + Math.pow(p, 3) * (ms / slots.length));
  };
  tick();
}

// ---------- การ์ดพยากรณ์แบบพลิก ----------
export function flipCardHTML(week, hit, big) {
  const r = EVENTS[week]?.risk; if (!r) return '';
  const flipped = hit === true || hit === false;
  const result = hit ? `<div class="fc-res bad">เกิดขึ้นจริง</div><div>${esc(riskEffect(week))}</div>` : `<div class="fc-res ok">ไม่เกิด รอดไป</div><div>ทุกเส้นทางใช้เวลาตามปกติ</div>`;
  return `<div class="fcard ${big ? 'big' : ''} ${flipped ? 'flipped' : ''}" aria-live="polite">
    <div class="fc-in">
      <div class="fc-face fc-back"><div class="fc-q">?</div><b>${esc(r.title)}</b><div class="small">${esc(r.text)}</div></div>
      <div class="fc-face fc-front ${hit ? 'hit' : 'miss'}"><b>${esc(r.title.replace('พยากรณ์: ', ''))}</b>${flipped ? result : ''}</div>
    </div></div>`;
}
function riskEffect(week) {
  const r = EVENTS[week].risk;
  return week === 3 ? `รถบรรทุกไปหาดใหญ่ ภูเก็ต และสิงคโปร์ ใช้เวลาเพิ่ม ${r.delay} วัน` : `เรือที่ไปหรือผ่านเซี่ยงไฮ้ ใช้เวลาเพิ่ม ${r.delay} วัน`;
}

// ---------- พลุ ----------
export function confetti(n = 120) {
  if (reduce()) return;
  const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
  const cols = ['#E8432F', '#F7B500', '#238A30', '#1E73D8', '#1C3F8F', '#FF8FB1'];
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    s.style.left = Math.random() * 100 + '%';
    s.style.background = cols[i % cols.length];
    s.style.animationDelay = Math.random() * 0.8 + 's';
    s.style.animationDuration = 2.4 + Math.random() * 1.8 + 's';
    s.style.transform = `rotate(${Math.random() * 360}deg)`;
    box.appendChild(s);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 5000);
}

// ---------- เหรียญรางวัล ----------
// st = standings(...) ; คืน [{key, icon, title, desc, teamId, value}]
export function awards(st) {
  const stat = st.map(t => {
    let onTime = 0, tried = 0, ok = 0, riskTons = 0, shippedTons = 0, profitShip = 0;
    for (const w of t.weeks) {
      const ev = EVENTS[w.week]?.risk;
      for (const l of w.data.lines) {
        if (!l.shipped) continue;
        shippedTons += l.tons; profitShip += l.profit;
        if (!l.lateDays && !l.spoiled) onTime++;
        if (l.est_cost != null && l.est_cost !== '') { tried++; if (Math.abs(Number(l.est_cost) - l.cost) <= Math.max(1, l.cost * 0.01)) ok++; }
        const route = l.route_id && E.findRoute(l.route_id);
        if (ev && route && ev.applies(route)) riskTons += l.tons;
      }
    }
    return { t, onTime, ok, riskTons, perTon: shippedTons ? profitShip / shippedTons : -Infinity };
  });
  const best = (key, min = 1) => { const s = stat.filter(x => x[key] >= min).sort((a, b) => b[key] - a[key])[0]; return s ? s : null; };
  const out = [];
  const a1 = best('onTime'); if (a1) out.push({ icon: '⏱', title: 'ตรงเวลาที่สุด', desc: `ส่งถึงทันเวลา ${a1.onTime} เที่ยว`, team: a1.t });
  const a2 = best('ok'); if (a2) out.push({ icon: '🧮', title: 'คิดค่าขนส่งแม่นที่สุด', desc: `คำนวณถูก ${a2.ok} เที่ยว`, team: a2.t });
  const a3 = best('riskTons'); if (a3) out.push({ icon: '🎲', title: 'กล้าเสี่ยงที่สุด', desc: `ส่ง ${a3.riskTons} ตันผ่านเส้นทางที่มีการ์ดพยากรณ์`, team: a3.t });
  const a4 = stat.filter(x => x.perTon > -Infinity).sort((a, b) => b.perTon - a.perTon)[0];
  if (a4 && a4.perTon > 0) out.push({ icon: '💰', title: 'คุ้มที่สุดต่อตัน', desc: `กำไรเฉลี่ย ${baht(a4.perTon)} ต่อตันที่ส่ง`, team: a4.t });
  return out;
}

export function podiumHTML(st) {
  const top = st.slice(0, 3);
  const order = [top[1], top[0], top[2]].filter(Boolean);
  return `<div class="podium">${order.map(t => {
    const rank = st.indexOf(t) + 1;
    return `<div class="pod p${rank}" data-team="${t.id}" role="button" tabindex="0" aria-label="ดูรายละเอียดทีม ${esc(t.name)}">
      <div class="pname"><span class="sw" style="background:${t.color}"></span>${esc(t.name)}</div>
      <div class="pmoney ${t.cumulative < 0 ? 'money-out' : 'money-in'}">${baht(t.cumulative)}</div>
      <div class="pblock" style="background:${t.color}"><span>${rank}</span></div></div>`;
  }).join('')}</div>`;
}

export function awardsHTML(list, myId) {
  if (!list.length) return '';
  return `<div class="awards">${list.map(a => `<div class="award ${myId && a.team.id === myId ? 'mine' : ''}">
    <div class="aicon" aria-hidden="true">${a.icon}</div><div><div class="small" style="font-weight:600">${esc(a.title)}</div>
    <div class="h" style="font-size:18px"><span class="sw" style="background:${a.team.color}"></span>${esc(a.team.name)}</div><div class="small muted">${esc(a.desc)}</div></div></div>`).join('')}</div>`;
}

// ทีมที่ยังไม่เคยเป็นคนเปิดการ์ด
export function pickRevealTeam(teams, used = []) {
  const pool = teams.filter(t => !used.includes(t.id));
  const list = pool.length ? pool : teams;
  return list[Math.floor(Math.random() * list.length)];
}
export const ORDERS_COUNT = ORDERS.length;
