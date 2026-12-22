// สุ่มโจทย์สำหรับรอบซ้อม: ค่าจ้างและกำหนดส่งคิดจากต้นทุนจริงของโจทย์ แล้วตรวจว่าเล่นได้ก่อนใช้
import { ROUTES, BASE_ORDERS } from './data.js';
import * as E from './engine.js';

const LETTER = ['', 'E', 'F', 'G', 'H'];
const MARGIN = { general: [1.4, 1.8], heavy: [1.35, 1.6], perishable: [1.4, 1.7], highvalue: [1.5, 1.8] };
// โครงงานแต่ละสัปดาห์: [ชนิดสินค้า, ปลายทางที่เป็นไปได้, ตันต่ำสุด, ตันสูงสุด, ขั้น, งานด่วน]
const TH = ['CM', 'KK', 'HY', 'PK'], ASEAN = ['VTE', 'HAN', 'SG'], CN = ['SH', 'QD', 'KM'];
const PLAN = {
  1: [['general', ['CM', 'KK'], 25, 70, 5], ['general', ['HY', 'PK'], 25, 60, 5], ['general', ['VTE'], 20, 50, 5], ['perishable', TH, 6, 18, 2], ['general', TH, 15, 45, 5]],
  2: [['general', ['HAN', 'SG'], 40, 100, 10], ['general', ASEAN, 30, 80, 10], ['highvalue', ['CM', 'PK', 'HY', 'SG'], 2, 4, 1], ['perishable', TH, 10, 30, 5], ['general', TH, 25, 60, 5]],
  3: [['general', ['SH', 'QD'], 60, 120, 20], ['heavy', ['SH', 'QD', 'KM'], 40, 60, 20], ['perishable', ['KM', 'SG', 'HAN'], 15, 40, 5], ['general', TH, 10, 40, 5], ['highvalue', ['SH', 'KM', 'QD'], 1, 3, 1, 1], ['general', TH, 15, 30, 5, 1]],
  4: [['general', ['SH', 'QD'], 60, 100, 20], ['perishable', ['SH', 'KM', 'SG'], 15, 40, 5], ['general', ['HAN', 'VTE'], 20, 50, 5], ['general', ['SG', 'HAN'], 40, 80, 10], ['highvalue', ['KM', 'SH', 'QD'], 2, 4, 1, 1], ['highvalue', ['SG', 'CM', 'PK'], 4, 12, 2, 1]]
};

export function makePractice(weeks, rand = Math.random) {
  const pick = (a) => a[Math.floor(rand() * a.length)], between = (a, b) => a + rand() * (b - a);
  // ต้นทุนและวันถึงของทุกเส้นทาง เมื่อส่งงานนี้งานเดียว
  const options = (o) => ROUTES[o.dest].map(rt => {
    const l = E.computeWeek({ week: o.week, orders: [{ ...o, due: 999, maxDays: null, revPerTon: 0, backlog: false }], plans: [{ order_id: o.id, slot: 1, route_id: rt.id, tons: o.tons }], isLastWeek: false }).lines[0];
    return l && l.shipped && l.tons === o.tons ? { id: rt.id, cost: l.cost, arrive: l.arrive, transit: l.transit } : null;
  }).filter(Boolean);
  function job(week, i, [cargo, dests, lo, hi, step, rush], used) {
    for (let k = 0; k < 60; k++) {
      const dest = pick(dests.filter(d => (used[d] || 0) < 1).length && k < 40 ? dests.filter(d => (used[d] || 0) < 1) : dests);
      const o = { id: LETTER[week] + (i + 1), week, dest, tons: lo + step * Math.floor(rand() * (Math.floor((hi - lo) / step) + 1)), cargo, ...(rush ? { rush: true } : {}) };
      if (BASE_ORDERS.some(b => b.dest === dest && b.cargo === cargo && b.tons === o.tons)) continue;
      let opts = options(o); if (opts.length < 2) continue;
      const cheap = Math.min(...opts.map(x => x.cost)), near = opts.filter(x => x.cost <= cheap * 3.5 || cargo === 'highvalue');
      if (cargo === 'perishable') {
        const t = near.map(x => x.transit).sort((a, b) => a - b); o.maxDays = t[Math.min(t.length - 1, rand() < .6 ? 1 : 0)];
        opts = opts.filter(x => x.transit <= o.maxDays); if (!opts.length) continue;
      }
      // กำหนดส่ง: ให้ทันได้อย่างน้อยหนึ่งทาง ส่วนใหญ่สองทาง ทางที่ถูกที่สุดไม่จำเป็นต้องทัน
      const days = opts.filter(x => near.includes(x)).map(x => x.arrive).sort((a, b) => a - b); if (!days.length) continue;
      o.due = days[Math.min(days.length - 1, rand() < .25 ? 0 : 1)] + (rand() < .35 ? 1 : 0);
      const best = Math.min(...opts.filter(x => x.arrive <= o.due).map(x => x.cost));
      o.revPerTon = Math.round(best / o.tons * between(...MARGIN[cargo]) / 100) * 100;
      if (o.revPerTon * o.tons > 620000) continue; // ไม่ให้งานเดียวชี้ขาดทั้งรอบ (โจทย์หลักสูงสุดราว 5.8 แสน)
      used[dest] = (used[dest] || 0) + 1;
      return o;
    }
    return null;
  }
  // ทั้งสัปดาห์ต้องส่งทันทุกงานได้จริงภายใต้ที่ว่าง มีกำไร และใช้รถบรรทุกล้วนไม่ใช่คำตอบที่ดีที่สุด
  function playable(week, orders) {
    const list = orders.map(o => ({ ...o, backlog: false })), rts = list.map(o => ROUTES[o.dest].filter(r => !E.routeBlockReason(r, o)));
    const total = rts.reduce((a, r) => a * r.length, 1); let best = null, bestIds = [], clean = false;
    const score = (ids) => E.computeWeek({ week, orders: list, plans: list.map((o, i) => ({ order_id: o.id, slot: 1, route_id: ids[i], tons: o.tons })), isLastWeek: false });
    for (let n = 0; n < total; n++) {
      let k = n; const ids = rts.map(r => { const x = r[k % r.length].id; k = Math.floor(k / r.length); return x; }), res = score(ids);
      if (!best || res.total > best.total) { best = res; bestIds = ids; }
      if (res.total > 0 && res.onTime === list.length) clean = true;
    }
    const road = score(rts.map(r => (r.find(x => x.legs.every(l => l[0] === 'road')) || r[0]).id));
    // สัปดาห์ท้ายๆ คำตอบที่ดีต้องใช้การต่อโหมดเป็นหลัก
    const multi = bestIds.filter(id => E.isMulti(E.findRoute(id))).length;
    return clean && multi >= (week < 3 ? 1 : 3) && best.total > best.revenue * .15 && road.total < best.total * .9 && road.total > -best.revenue * 1.5;
  }
  const out = [];
  for (let w = 1; w <= weeks; w++) {
    let ok = null;
    for (let t = 0; t < 80 && !ok; t++) {
      const used = {}, list = PLAN[w].map((p, i) => job(w, i, p, used));
      if (list.every(Boolean) && playable(w, list)) ok = list;
    }
    if (!ok) throw new Error('สุ่มโจทย์ไม่สำเร็จ ลองกดอีกครั้ง');
    out.push(...ok);
  }
  return { weeks, orders: out };
}
