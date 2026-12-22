// ตัวคำนวณเกม: ไม่มีการติดต่อฐานข้อมูล ทดสอบได้ด้วย node
import { RULES, MODES, ROUTES, ORDERS, EVENTS, DAY_NAMES, LINES, CARDS, cardById, CARD_WEEKS, CARDS_PER_WEEK } from './data.js';

export const weekStart = (w) => (w - 1) * 7 + 1;
export const weekEnd = (w) => w * 7;
export const weekday = (day) => (day - 1) % 7;
export const dayLabel = (day) => `${DAY_NAMES[weekday(day)]} (วันที่ ${day})`;

export function findRoute(routeId) {
  const dest = (routeId || '').split('-')[0];
  return (ROUTES[dest] || []).find(r => r.id === routeId) || null;
}
export const orderById = (id) => ORDERS.find(o => o.id === id);
export const isAirOnly = (route) => route.legs.every(l => l[0] === 'air');
export const routeModes = (route) => [...new Set(route.legs.map(l => l[0]))];
export const orderRevenue = (order, tons = order.tons) => order.revPerTon * tons;

// โหมดที่กำหนดวันออก = โหมดแรกที่ไม่ใช่รถบรรทุก
export function scheduleMode(route) {
  const leg = route.legs.find(l => l[0] !== 'road');
  return leg ? leg[0] : 'road';
}
const lineWithDays = (route) => { const m = scheduleMode(route), l = route.legs.find(x => x[0] === m); return LINES[l && legKey(l)]?.days ? LINES[legKey(l)] : MODES[m]; };
export const daysTextOf = (route) => lineWithDays(route).daysText;
// ---------- การต่อโหมด ----------
export const isMulti = (route) => !!(route && route.hubs && route.hubs.length);
// รถหัวท้าย: มีเมื่อขาแรกหรือขาสุดท้ายไม่ใช่รถบรรทุก
export const drayLegs = (route) => (route.legs[0][0] !== 'road') + (route.legs.at(-1)[0] !== 'road');
export const drayCost = (route, tons) => drayLegs(route) * units('road', tons) * RULES.drayCost;
// ลำดับโหมดทุกขา ยาวกว่า hubs อยู่หนึ่งเสมอ
export function routeSteps(route) {
  const main = route.legs.map(l => l[0]), out = [...(main[0] !== 'road' ? ['road'] : []), ...main, ...(main.at(-1) !== 'road' ? ['road'] : [])];
  while (out.length < route.hubs.length + 1) out.splice(out.indexOf('rail'), 0, 'rail'); // เปลี่ยนขบวนรถไฟ
  return out;
}
// ที่ว่างของแต่ละช่วงทาง: key = 'rail:north' หรือ 'air' ฯลฯ, cap null = ไม่จำกัด
export const legKey = (leg) => leg[2] ? leg[0] + ':' + leg[2] : leg[0];
export const capOf = (key) => LINES[key] ? LINES[key].cap : (MODES[key] ? MODES[key].cap : null);
export const capName = (key) => LINES[key] ? LINES[key].name : (MODES[key.split(':')[0]]?.name || key);
export const routeKeys = (route) => [...new Set(route.legs.map(legKey))];
export const units = (mode, tons) => MODES[mode].unitTons ? Math.ceil(tons / MODES[mode].unitTons) : tons;

// hits = การ์ดพยากรณ์ที่เกิดจริงในสัปดาห์นี้ (อ็อบเจกต์การ์ด)
export function cardDelay(route, hits = []) { return hits.reduce((a, c) => a + (c.delayOf ? c.delayOf(route) : 0), 0); }
export function routeTransitDays(route, week, hits = []) {
  let moving = 0;
  for (const [m, km] of route.legs) moving += m === 'air' ? 1 : km / MODES[m].speed;
  let days = Math.ceil(moving - 1e-9);
  if (!isAirOnly(route)) days += route.transfers * RULES.transferDays;
  days += route.borders * RULES.borderDays;
  days += cardDelay(route, Array.isArray(hits) ? hits : []);
  return Math.max(1, days);
}

export function departureDay(route, availableDay, week) {
  const days = lineWithDays(route).days;
  for (let d = availableDay; d <= weekEnd(week); d++) if (days.includes(weekday(d))) return d;
  return null;
}
export const orderAvailableDay = (order, week) => order.rush ? weekStart(week) + 2 : weekStart(week);

export function routeBlockReason(route, order) {
  if (order.cargo === 'heavy' && route.legs.some(l => l[0] === 'air')) return 'สินค้าหนักขึ้นเครื่องบินไม่ได้';
  return null;
}

// won = งานด่วนที่ทีมชนะประมูล { orderId: ราคาต่อตัน } หรือ true = ได้ทุกงานที่ราคาเพดาน (ใช้ทดสอบ)
export function teamOrdersForWeek(week, won, prevResult) {
  const list = [];
  for (const b of (prevResult && prevResult.backlog) || []) {
    const o = orderById(b.order_id);
    if (o) list.push({ ...o, tons: b.tons, backlog: true, fromWeek: b.fromWeek || o.week, revPerTon: b.revPerTon ?? o.revPerTon, bid: b.bid });
  }
  for (const o of ORDERS) {
    if (o.week !== week) continue;
    if (o.rush) {
      const price = won === true ? o.revPerTon : won && won[o.id];
      if (!price) continue;
      list.push({ ...o, revPerTon: Number(price), bid: true, backlog: false });
    } else list.push({ ...o, backlog: false });
  }
  return list;
}

// ---------- สำรับการ์ดพยากรณ์ ----------
export function drawDeck(rand = Math.random) {
  const deck = {}, used = new Set();
  for (const w of CARD_WEEKS) {
    const dests = new Set(ORDERS.filter(o => o.week === w).map(o => o.dest));
    const pool = CARDS.filter(c => !used.has(c.id) && c.dests.some(d => dests.has(d)));
    const pick = [];
    while (pick.length < CARDS_PER_WEEK && pool.length) pick.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    pick.forEach(c => used.add(c.id));
    deck[w] = pick.map(c => c.id);
  }
  return deck;
}
export const hitCards = (events = []) => events.filter(e => e.hit).map(e => cardById(e.id)).filter(Boolean);

// ---------- ประมูลงานด่วน: ราคาต่ำสุดที่ไม่เกินเพดานชนะ เท่ากันดูใครส่งก่อน ----------
export function bidWinners(bids, week) {
  const out = {};
  for (const o of ORDERS.filter(x => x.rush && x.week === week)) {
    const valid = bids.filter(b => b.order_id === o.id && Number(b.price) > 0 && Number(b.price) <= o.revPerTon)
      .sort((a, b) => Number(a.price) - Number(b.price) || String(a.created_at).localeCompare(String(b.created_at)));
    if (valid.length) out[o.id] = { team_id: valid[0].team_id, price: Number(valid[0].price) };
  }
  return out;
}
export function wonFor(winners, teamId) {
  const m = {};
  for (const [id, w] of Object.entries(winners || {})) if (w.team_id === teamId) m[id] = w.price;
  return m;
}

/**
 * คำนวณผลหนึ่งสัปดาห์ของหนึ่งทีม (คิดเป็นกำไร)
 * plans: [{order_id, slot, route_id, tons, est_cost, est_day}]
 * events: การ์ดพยากรณ์ของสัปดาห์นี้ [{id, hit}] (สุ่มครั้งเดียวต่อห้อง ทุกทีมได้ผลเดียวกัน)
 */
export function computeWeek({ week, orders, plans, isLastWeek, events = [] }) {
  const ev = EVENTS[week] || {};
  const hits = hitCards(events);
  const modeMult = (m) => hits.reduce((a, c) => a * ((c.mult && c.mult[m]) || 1), 1);
  const capUsed = {};
  const ships = [];
  const lines = [];
  const backlog = [];
  const sorted = [...orders].sort((a, b) => (b.backlog - a.backlog) || (a.due - b.due) || a.id.localeCompare(b.id));

  // 1) จัดที่ว่างตามลำดับความสำคัญ
  for (const order of sorted) {
    const myPlans = plans.filter(p => p.order_id === order.id && p.route_id && p.tons > 0).sort((a, b) => a.slot - b.slot);
    let remaining = order.tons;
    const avail = orderAvailableDay(order, week);
    for (const p of myPlans) {
      if (remaining <= 0) break;
      const route = findRoute(p.route_id);
      if (!route || route.id.split('-')[0] !== order.dest) continue;
      let tons = Math.min(p.tons, remaining);
      const note = [];
      const blocked = routeBlockReason(route, order);
      if (blocked) { note.push(blocked); tons = 0; }
      for (const k of routeKeys(route)) {
        const cap = capOf(k), m = k.split(':')[0];
        if (cap == null || tons <= 0) continue;
        const free = Math.max(0, cap - (capUsed[k] || 0));
        if (MODES[m].unit === 'container') {
          if (units(m, tons) > free) { tons = free * MODES[m].unitTons; note.push(`${capName(k)}เหลือ ${free} ตู้`); }
        } else if (tons > free) { tons = free; note.push(`${capName(k)}เหลือที่ ${free} ตัน`); }
      }
      tons = Math.min(tons, remaining);
      const dep = tons > 0 ? departureDay(route, avail, week) : null;
      if (tons > 0 && dep == null) { note.push('ไม่มีรอบออกเดินทางในสัปดาห์นี้'); tons = 0; }
      if (tons <= 0) {
        lines.push({ order_id: order.id, dest: order.dest, route_id: route.id, route_name: route.name, tons: 0, shipped: false, note: note.join(' · ') + ' จึงเลื่อนไปสัปดาห์หน้า', revenue: 0, cost: 0, penalty: 0, holding: 0, profit: 0, est_cost: p.est_cost ?? null, est_day: p.est_day ?? null });
        continue;
      }
      for (const k of routeKeys(route)) if (capOf(k) != null) { const m = k.split(':')[0]; capUsed[k] = (capUsed[k] || 0) + (MODES[m].unit === 'container' ? units(m, tons) : tons); }
      ships.push({ order, route, tons, dep, note, p });
      remaining -= tons;
    }
    if (remaining > 0) {
      const holding = RULES.holdingPerDay * 7 * remaining;
      const claim = isLastWeek ? RULES.unshippedClaim * orderRevenue(order, remaining) : 0;
      lines.push({ order_id: order.id, dest: order.dest, route_id: null, route_name: isLastWeek ? 'ยังไม่ได้ส่งเมื่อจบเกม' : 'เลื่อนไปสัปดาห์หน้า', tons: remaining, shipped: false, deferred: true, revenue: 0, cost: 0, penalty: claim, holding, profit: -(holding + claim), finalClaim: claim, note: '' });
      if (!isLastWeek) backlog.push({ order_id: order.id, tons: remaining, fromWeek: order.fromWeek || order.week, revPerTon: order.revPerTon, bid: order.bid });
    }
  }

  // 2) รถไฟเหมาขบวน: แยกตามสาย
  const railByLine = {};
  for (const s of ships) for (const leg of s.route.legs) if (leg[0] === 'rail') railByLine[legKey(leg)] = (railByLine[legKey(leg)] || 0) + s.tons;
  const bulk = ev.known?.railBulk;
  const railMultOf = (key) => bulk && (railByLine[key] || 0) >= bulk.minTons ? bulk.mult : 1;
  const railMult = Object.keys(railByLine).some(k => railMultOf(k) < 1) ? bulk.mult : 1;
  const roadMult = ev.known?.roadMult || 1;

  // 3) รถบริษัทใช้กับเที่ยวที่ไกลที่สุดก่อน ที่เหลือเช่า
  const roadLegs = [];
  ships.forEach((s, i) => s.route.legs.forEach(([m, km], j) => { if (m === 'road') roadLegs.push({ i, j, km, trucks: units('road', s.tons) }); }));
  roadLegs.sort((a, b) => b.km - a.km);
  let fleet = MODES.road.fleet;
  const own = {};
  for (const l of roadLegs) { const k = Math.min(fleet, l.trucks); own[l.i + ':' + l.j] = k; fleet -= k; }

  // 4) คิดเงินแต่ละเที่ยว
  ships.forEach((s, i) => {
    const { order, route, tons, dep } = s;
    let freight = 0; const unitText = [];
    route.legs.forEach(([m, km], j) => {
      const md = MODES[m];
      if (md.unit === 'truck') {
        const t = units(m, tons), o = own[i + ':' + j] || 0, h = t - o;
        freight += (o * md.rate + h * md.hiredRate) * km * roadMult * modeMult('road');
        unitText.push(`รถ ${t} คัน${h ? ` (เช่า ${h})` : ''}`);
      } else if (md.unit === 'container') {
        const c = units(m, tons);
        freight += c * md.rate * km * modeMult(m);
        unitText.push(`${c} ตู้`);
      } else {
        freight += md.rate * km * tons * (m === 'rail' ? railMultOf(legKey(route.legs[j])) : 1) * modeMult(m);
      }
    });
    const handling = route.transfers * RULES.transferCost * tons;
    const border = route.borders * RULES.borderCost * tons;
    const transit = routeTransitDays(route, week, hits);
    const arrive = dep + transit;
    const lateDays = Math.max(0, arrive - order.due);
    const spoiledPre = order.cargo === 'perishable' && order.maxDays != null && transit > order.maxDays;
    const bonusCard = hits.find(c => c.bonus && c.bonus.dests.includes(order.dest));
    const bonus = bonusCard && !lateDays && !spoiledPre ? Math.round(orderRevenue(order, tons) * bonusCard.bonus.pct) : 0;
    const revenue = orderRevenue(order, tons) + bonus;
    const spoiled = order.cargo === 'perishable' && order.maxDays != null && transit > order.maxDays;
    const penalty = spoiled ? revenue * (1 + RULES.spoilClaim) : Math.min(1, RULES.latePct[order.cargo] * lateDays) * revenue;
    const dray = drayCost(route, tons), cost = freight + handling + border + dray;
    if (dray) unitText.push(`รถหัวท้าย ${units('road', tons)} คัน ${drayLegs(route)} ขา`);
    const note = [...s.note];
    for (const c of hits) {
      const d = c.delayOf ? c.delayOf(route) : 0;
      if (d) note.push(`${c.title} ${d > 0 ? '+' : ''}${d} วัน`);
      if (c.mult && route.legs.some(l => c.mult[l[0]])) note.push(`${c.title} ค่าขนส่งเพิ่ม`);
    }
    if (bonus) note.push(`โบนัสลูกค้าจีน +${bonus.toLocaleString('en-US')} บาท`);
    if (order.bid) note.push(`งานประมูล ราคา ${Number(order.revPerTon).toLocaleString('en-US')} บาท/ตัน`);
    if (route.legs.some(l => l[0] === 'rail' && railMultOf(legKey(l)) < 1)) note.push('ได้ส่วนลดรถไฟเหมาขบวน');
    lines.push({
      order_id: order.id, dest: order.dest, route_id: route.id, route_name: route.name, tons, shipped: true, units: unitText.join(' + '),
      depart: dep, arrive, due: order.due, transit, lateDays, spoiled,
      revenue, freight: Math.round(freight), handling, border, dray, cost: Math.round(cost), penalty: Math.round(penalty), holding: 0,
      profit: Math.round(revenue - cost - penalty), est_cost: s.p.est_cost ?? null, est_day: s.p.est_day ?? null, note: note.join(' · ')
    });
  });

  const order = (id) => sorted.findIndex(o => o.id === id);
  lines.sort((a, b) => order(a.order_id) - order(b.order_id) || (b.shipped - a.shipped));
  const sum = (k) => Math.round(lines.reduce((a, l) => a + (l[k] || 0), 0));
  const late = new Set(), all = new Set(orders.map(o => o.id));
  for (const l of lines) if ((l.shipped && (l.lateDays > 0 || l.spoiled)) || (!l.shipped && l.tons > 0)) late.add(l.order_id);
  const onTime = [...all].filter(id => !late.has(id) && lines.some(l => l.order_id === id && l.shipped)).length;
  return {
    week, lines, backlog, events,
    revenue: sum('revenue'), cost: sum('cost'), penalty: sum('penalty'), holding: sum('holding'),
    total: sum('revenue') - sum('cost') - sum('penalty') - sum('holding'),
    onTime, orderCount: all.size, backlogTons: backlog.reduce((s, b) => s + b.tons, 0),
    trucks: roadLegs.reduce((a, l) => a + l.trucks, 0), railBulk: railMult < 1
  };
}

// ที่ใช้ไปแล้วจากแผน: { road: คัน, 'rail:north': ตัน, 'ocean:china': ตู้, coastal: ตัน, air: ตัน }
export function capacityUse(plans) {
  const used = {};
  for (const p of plans) {
    const r = p.route_id && findRoute(p.route_id);
    if (!r || !(p.tons > 0)) continue;
    for (const leg of r.legs) {
      const k = leg[0] === 'road' ? 'road' : legKey(leg), m = leg[0];
      used[k] = (used[k] || 0) + (MODES[m].unitTons ? units(m, p.tons) : p.tons);
    }
  }
  return used;
}

export const baht = (n) => (n < 0 ? '-' : '') + '฿' + Math.abs(Math.round(n || 0)).toLocaleString('en-US');
