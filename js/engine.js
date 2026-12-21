// ตัวคำนวณเกม: ไม่มีการติดต่อฐานข้อมูล ทดสอบได้ด้วย node
import { RULES, MODES, ROUTES, ORDERS, EVENTS, DAY_NAMES } from './data.js';

export const weekStart = (w) => (w - 1) * 7 + 1;
export const weekEnd = (w) => w * 7;
export const weekday = (day) => (day - 1) % 7;
export const dayLabel = (day) => `${DAY_NAMES[weekday(day)]} (วันที่ ${day})`;

export function findRoute(routeId) {
  const dest = routeId.split('-')[0];
  return (ROUTES[dest] || []).find(r => r.id === routeId) || null;
}
export const orderById = (id) => ORDERS.find(o => o.id === id);
export const isAirOnly = (route) => route.legs.every(l => l[0] === 'air');
export const routeModes = (route) => [...new Set(route.legs.map(l => l[0]))];

// โหมดที่กำหนดวันออก = โหมดแรกที่ไม่ใช่รถบรรทุก
export function scheduleMode(route) {
  const leg = route.legs.find(l => l[0] !== 'road');
  return leg ? leg[0] : 'road';
}

export function routeCostPerTon(route) {
  let c = 0;
  for (const [m, km] of route.legs) c += MODES[m].rate * km;
  c += route.transfers * RULES.transferCost + route.borders * RULES.borderCost;
  return c;
}

export function routeTransitDays(route, week) {
  let moving = 0;
  for (const [m, km] of route.legs) moving += m === 'air' ? 1 : km / MODES[m].speed;
  let days = Math.ceil(moving - 1e-9);
  if (!isAirOnly(route)) days += route.transfers * RULES.transferDays;
  days += route.borders * RULES.borderDays;
  const ev = EVENTS[week];
  if (ev && ev.applies(route)) days += ev.delay;
  return days;
}

// วันออกเดินทางครั้งแรกที่ทำได้ ตั้งแต่ availableDay จนถึงสิ้นสัปดาห์ ไม่มี = null
export function departureDay(route, availableDay, week) {
  const days = MODES[scheduleMode(route)].days;
  for (let d = availableDay; d <= weekEnd(week); d++) if (days.includes(weekday(d))) return d;
  return null;
}

export function orderAvailableDay(order, week) {
  return order.rush ? weekStart(week) + 2 : weekStart(week);
}

// ปัญหาของการเลือกเส้นทางนี้ให้งานนี้ (ข้อความ) หรือ null
export function routeBlockReason(route, order) {
  if (order.cargo === 'heavy' && route.legs.some(l => l[0] === 'air')) return 'สินค้าหนักขึ้นเครื่องบินไม่ได้';
  return null;
}

// งานของทีมในสัปดาห์นี้: งานใหม่ + งานด่วน (ถ้าปล่อยแล้ว) + งานค้างจากสัปดาห์ก่อน
export function teamOrdersForWeek(week, rushReleased, prevResult) {
  const list = [];
  const backlog = (prevResult && prevResult.backlog) || [];
  for (const b of backlog) {
    const o = orderById(b.order_id);
    if (o) list.push({ ...o, tons: b.tons, backlog: true, fromWeek: b.fromWeek || o.week });
  }
  for (const o of ORDERS) {
    if (o.week !== week) continue;
    if (o.rush && !rushReleased) continue;
    list.push({ ...o, backlog: false });
  }
  return list;
}

/**
 * คำนวณผลหนึ่งสัปดาห์ของหนึ่งทีม
 * orders: จาก teamOrdersForWeek
 * plans: [{order_id, slot, route_id, tons, est_cost, est_day}]
 * isLastWeek: true ในสัปดาห์สุดท้าย (งานค้างถูกปรับ)
 */
export function computeWeek({ week, orders, plans, isLastWeek }) {
  const used = { road: 0, rail: 0, coastal: 0, ocean: 0, air: 0 };
  const lines = [];
  const backlog = [];
  const byMode = { road: 0, rail: 0, coastal: 0, ocean: 0, air: 0, penalty: 0, holding: 0 };
  let total = 0;

  // งานค้างและงานที่ใกล้กำหนดก่อน ได้ใช้ที่ว่างก่อน
  const sorted = [...orders].sort((a, b) => (b.backlog - a.backlog) || (a.due - b.due) || a.id.localeCompare(b.id));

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
      if (blocked) { note.push(blocked + ' จึงเลื่อนไปสัปดาห์หน้า'); tons = 0; }

      // ที่ว่างของทุกโหมดที่เส้นทางใช้
      for (const m of routeModes(route)) {
        const cap = MODES[m].cap;
        if (cap == null) continue;
        const free = Math.max(0, cap - used[m]);
        if (tons > free) { note.push(`${MODES[m].name}เต็ม ส่งได้ ${free} ตัน`); tons = free; }
      }
      const dep = tons > 0 ? departureDay(route, avail, week) : null;
      if (tons > 0 && dep == null) { note.push('ไม่มีรอบออกเดินทางในสัปดาห์นี้'); tons = 0; }
      if (tons <= 0) {
        lines.push({ order_id: order.id, dest: order.dest, route_id: route.id, route_name: route.name, tons: 0, shipped: false, note: note.join(' · '), est_cost: p.est_cost ?? null, est_day: p.est_day ?? null, cost: 0 });
        continue;
      }
      for (const m of routeModes(route)) used[m] += tons;

      const transit = routeTransitDays(route, week);
      const arrive = dep + transit;
      const lateDays = Math.max(0, arrive - order.due);
      let freight = 0;
      for (const [m, km] of route.legs) { const c = MODES[m].rate * km * tons; freight += c; byMode[m] += c; }
      const handling = route.transfers * RULES.transferCost * tons;
      const border = route.borders * RULES.borderCost * tons;
      // ค่าขนถ่ายและด่านนับรวมกับโหมดหลักของเส้นทาง
      byMode[scheduleMode(route)] += handling + border;
      const latePenalty = lateDays * RULES.latePenalty[order.cargo] * tons;
      const spoiled = order.cargo === 'perishable' && order.maxDays != null && transit > order.maxDays;
      const spoilLoss = spoiled ? RULES.spoilLoss * tons : 0;
      byMode.penalty += latePenalty + spoilLoss;
      const cost = freight + handling + border + latePenalty + spoilLoss;
      total += cost;
      const ev = EVENTS[week];
      if (ev && ev.applies(route)) note.push(`${ev.title} +${ev.delay} วัน`);
      lines.push({
        order_id: order.id, dest: order.dest, route_id: route.id, route_name: route.name, tons, shipped: true,
        depart: dep, arrive, due: order.due, transit, lateDays, spoiled,
        freight, handling, border, latePenalty, spoilLoss, cost,
        est_cost: p.est_cost ?? null, est_day: p.est_day ?? null, note: note.join(' · ')
      });
      remaining -= tons;
    }

    if (remaining > 0) {
      const holding = RULES.holdingPerDay * 7 * remaining;
      const final = isLastWeek ? RULES.unshippedPenalty * remaining : 0;
      byMode.holding += holding;
      byMode.penalty += final;
      total += holding + final;
      lines.push({ order_id: order.id, dest: order.dest, route_id: null, route_name: isLastWeek ? 'ค้างส่งเมื่อจบเกม' : 'เลื่อนไปสัปดาห์หน้า', tons: remaining, shipped: false, deferred: true, holding, finalPenalty: final, cost: holding + final, note: '' });
      if (!isLastWeek) backlog.push({ order_id: order.id, tons: remaining, fromWeek: order.fromWeek || order.week });
    }
  }

  const shippedLines = lines.filter(l => l.shipped);
  const onTimeOrders = new Set(), allOrders = new Set(orders.map(o => o.id));
  const lateOrders = new Set();
  for (const l of lines) {
    if (l.shipped && (l.lateDays > 0 || l.spoiled)) lateOrders.add(l.order_id);
    if (!l.shipped && l.tons > 0) lateOrders.add(l.order_id);
  }
  for (const id of allOrders) if (!lateOrders.has(id) && shippedLines.some(l => l.order_id === id)) onTimeOrders.add(id);

  return {
    week, lines, backlog, byMode, total: Math.round(total),
    onTime: onTimeOrders.size, orderCount: allOrders.size,
    backlogTons: backlog.reduce((s, b) => s + b.tons, 0), used
  };
}

// ที่ใช้ไปแล้วของแต่ละโหมดจากแผนที่บันทึก (ใช้แสดงผลก่อนส่ง)
export function capacityUse(plans) {
  const used = { road: 0, rail: 0, coastal: 0, ocean: 0, air: 0 };
  for (const p of plans) {
    const r = p.route_id && findRoute(p.route_id);
    if (!r || !(p.tons > 0)) continue;
    for (const m of routeModes(r)) used[m] += p.tons;
  }
  return used;
}

export const baht = (n) => '฿' + Math.round(n || 0).toLocaleString('en-US');
