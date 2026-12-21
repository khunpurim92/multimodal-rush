// ตัวคำนวณเกม: ไม่มีการติดต่อฐานข้อมูล ทดสอบได้ด้วย node
import { RULES, MODES, ROUTES, ORDERS, EVENTS, DAY_NAMES, LINES } from './data.js';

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
// ที่ว่างของแต่ละช่วงทาง: key = 'rail:north' หรือ 'air' ฯลฯ, cap null = ไม่จำกัด
export const legKey = (leg) => leg[2] ? leg[0] + ':' + leg[2] : leg[0];
export const capOf = (key) => LINES[key] ? LINES[key].cap : (MODES[key] ? MODES[key].cap : null);
export const capName = (key) => LINES[key] ? LINES[key].name : (MODES[key.split(':')[0]]?.name || key);
export const routeKeys = (route) => [...new Set(route.legs.map(legKey))];
export const units = (mode, tons) => MODES[mode].unitTons ? Math.ceil(tons / MODES[mode].unitTons) : tons;

export function routeTransitDays(route, week, riskHit = false) {
  let moving = 0;
  for (const [m, km] of route.legs) moving += m === 'air' ? 1 : km / MODES[m].speed;
  let days = Math.ceil(moving - 1e-9);
  if (!isAirOnly(route)) days += route.transfers * RULES.transferDays;
  days += route.borders * RULES.borderDays;
  const risk = EVENTS[week]?.risk;
  if (riskHit && risk && risk.applies(route)) days += risk.delay;
  return days;
}

export function departureDay(route, availableDay, week) {
  const days = MODES[scheduleMode(route)].days;
  for (let d = availableDay; d <= weekEnd(week); d++) if (days.includes(weekday(d))) return d;
  return null;
}
export const orderAvailableDay = (order, week) => order.rush ? weekStart(week) + 2 : weekStart(week);

export function routeBlockReason(route, order) {
  if (order.cargo === 'heavy' && route.legs.some(l => l[0] === 'air')) return 'สินค้าหนักขึ้นเครื่องบินไม่ได้';
  return null;
}

export function teamOrdersForWeek(week, rushReleased, prevResult) {
  const list = [];
  for (const b of (prevResult && prevResult.backlog) || []) {
    const o = orderById(b.order_id);
    if (o) list.push({ ...o, tons: b.tons, backlog: true, fromWeek: b.fromWeek || o.week });
  }
  for (const o of ORDERS) {
    if (o.week !== week || (o.rush && !rushReleased)) continue;
    list.push({ ...o, backlog: false });
  }
  return list;
}

/**
 * คำนวณผลหนึ่งสัปดาห์ของหนึ่งทีม (คิดเป็นกำไร)
 * plans: [{order_id, slot, route_id, tons, est_cost, est_day}]
 * riskHit: การ์ดเสี่ยงของสัปดาห์นี้เกิดจริงหรือไม่ (ผู้สอนสุ่มครั้งเดียวต่อห้อง)
 */
export function computeWeek({ week, orders, plans, isLastWeek, riskHit = false }) {
  const ev = EVENTS[week] || {};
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
      if (!isLastWeek) backlog.push({ order_id: order.id, tons: remaining, fromWeek: order.fromWeek || order.week });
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
        freight += (o * md.rate + h * md.hiredRate) * km * roadMult;
        unitText.push(`รถ ${t} คัน${h ? ` (เช่า ${h})` : ''}`);
      } else if (md.unit === 'container') {
        const c = units(m, tons);
        freight += c * md.rate * km;
        unitText.push(`${c} ตู้`);
      } else {
        freight += md.rate * km * tons * (m === 'rail' ? railMultOf(legKey(route.legs[j])) : 1);
      }
    });
    const handling = route.transfers * RULES.transferCost * tons;
    const border = route.borders * RULES.borderCost * tons;
    const transit = routeTransitDays(route, week, riskHit);
    const arrive = dep + transit;
    const lateDays = Math.max(0, arrive - order.due);
    const revenue = orderRevenue(order, tons);
    const spoiled = order.cargo === 'perishable' && order.maxDays != null && transit > order.maxDays;
    const penalty = spoiled ? revenue * (1 + RULES.spoilClaim) : Math.min(1, RULES.latePct[order.cargo] * lateDays) * revenue;
    const cost = freight + handling + border;
    const note = [...s.note];
    if (riskHit && ev.risk && ev.risk.applies(route)) note.push(`${ev.risk.title.replace('พยากรณ์: ', '')} เกิดจริง +${ev.risk.delay} วัน`);
    if (route.legs.some(l => l[0] === 'rail' && railMultOf(legKey(l)) < 1)) note.push('ได้ส่วนลดรถไฟเหมาขบวน');
    lines.push({
      order_id: order.id, dest: order.dest, route_id: route.id, route_name: route.name, tons, shipped: true, units: unitText.join(' + '),
      depart: dep, arrive, due: order.due, transit, lateDays, spoiled,
      revenue, freight: Math.round(freight), handling, border, cost: Math.round(cost), penalty: Math.round(penalty), holding: 0,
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
    week, lines, backlog, riskHit,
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
