import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { cardById, ORDERS } from '../js/data.js';
import { ROUTES } from '../js/data.js';

const run = (week, plans, opts = {}) => E.computeWeek({ week, orders: E.teamOrdersForWeek(week, true, opts.prev || null), plans, isLastWeek: week === 4, events: opts.events || [] });
const line = (r, id) => r.lines.find(l => l.order_id === id && l.shipped);

// รถบรรทุกคิดเต็มคัน: A3 ภูเก็ต 8 ตัน = 1 คัน × 860 กม. × 50 บาท
let r = run(1, [{ order_id: 'A3', slot: 1, route_id: 'PK-road', tons: 8 }]);
assert.equal(line(r, 'A3').freight, 43000);
assert.equal(line(r, 'A3').revenue, 64000);

// รถบริษัท 8 คัน ใช้กับเที่ยวไกลก่อน ที่เหลือเช่า
r = run(1, [
  { order_id: 'A1', slot: 1, route_id: 'CM-road', tons: 40 },   // 2 คัน 700 กม.
  { order_id: 'A2', slot: 1, route_id: 'KK-road', tons: 60 },   // 3 คัน 450 กม.
  { order_id: 'A4', slot: 1, route_id: 'HY-road', tons: 50 },   // 3 คัน 950 กม.
  { order_id: 'A5', slot: 1, route_id: 'VTE-road', tons: 30 }   // 2 คัน 640 กม.
]);
assert.equal(line(r, 'A4').freight, 3 * 930 * 50);
assert.equal(line(r, 'A1').freight, 2 * 690 * 50);
assert.equal(line(r, 'A5').freight, 2 * 640 * 50);
assert.equal(line(r, 'A2').freight, (1 * 50 + 2 * 75) * 445);   // เหลือรถบริษัท 1 คัน
assert.equal(r.trucks, 10);

// ส่งช้าหักค่าจ้าง 10% ต่อวัน: A1 รถไฟถึงวันที่ 6 กำหนด 5
r = run(1, [{ order_id: 'A1', slot: 1, route_id: 'CM-rail', tons: 40 }]);
assert.equal(line(r, 'A1').arrive, 6);
assert.equal(line(r, 'A1').penalty, Math.round(0.08 * 2600 * 40));

// ไม่วางแผน = ขาดทุนจากค่าเก็บ
r = run(1, []);
assert.ok(r.total < 0 && r.revenue === 0);

// น้ำมันขึ้นสัปดาห์ 2: รถบรรทุก +20%
r = run(2, [{ order_id: 'B4', slot: 1, route_id: 'KK-road', tons: 25 }]);
assert.equal(line(r, 'B4').freight, Math.round(2 * 445 * 50 * 1.2));

// เรือคิดต่อตู้ และมี 8 ตู้: C1 6 ตู้ + C3 3 ตู้ → C3 ได้ 2 ตู้ (40 ตัน)
r = run(3, [{ order_id: 'C1', slot: 1, route_id: 'SH-sea', tons: 120 }, { order_id: 'C3', slot: 1, route_id: 'QD-sea', tons: 60 }]);
assert.equal(line(r, 'C1').freight, 6 * 4100 * 9);
assert.equal(line(r, 'C3').tons, 40);
assert.equal(r.backlog.find(b => b.order_id === 'C3').tons, 20);

// การ์ดพยากรณ์สัปดาห์ 3: เกิดจริงรถไปภูเก็ตช้า 3 วัน
const a = line(run(3, [{ order_id: 'C4', slot: 1, route_id: 'PK-road', tons: 15 }]), 'C4');
const b = line(run(3, [{ order_id: 'C4', slot: 1, route_id: 'PK-road', tons: 15 }], { events: [{ id: 'storm', hit: true }] }), 'C4');
assert.equal(b.arrive - a.arrive, 3);

// สัปดาห์ 4: เซี่ยงไฮ้แออัดทำให้ของสด D2 ทางเรือเสียหาย
const d2 = line(run(4, [{ order_id: 'D2', slot: 1, route_id: 'SH-sea', tons: 30 }], { events: [{ id: 'shport', hit: true }] }), 'D2');
assert.ok(d2.spoiled && d2.profit < 0);

// รถไฟเหมาขบวน: สายเดียวกันครบ 40 ตันลด 25%
r = run(4, [{ order_id: 'D1', slot: 1, route_id: 'QD-rail', tons: 40 }]);
assert.equal(line(r, 'D1').freight, Math.round(1.3 * 4300 * 40 * 0.75));
// ที่ว่างรถไฟแยกสาย: สายเหนือ 40 ตันเต็ม ไม่กระทบสายอีสาน
r = run(1, [{ order_id: 'A1', slot: 1, route_id: 'CM-rail', tons: 40 }, { order_id: 'A2', slot: 1, route_id: 'KK-rail', tons: 60 }]);
assert.equal(line(r, 'A1').tons, 40); assert.equal(line(r, 'A2').tons, 60);
r = run(1, [{ order_id: 'A2', slot: 1, route_id: 'KK-rail', tons: 60 }, { order_id: 'A5', slot: 1, route_id: 'VTE-rail', tons: 30 }]);
assert.equal(r.backlog.find(b => b.order_id === 'A5').tons, 30); // สายอีสานเต็มที่ 60
// แถวบันทึกการตัดสินใจ (slot 0) ไม่นับเป็นการส่ง
r = run(1, [{ order_id: 'A1', slot: 0, route_id: null, tons: 0 }]);
assert.ok(!line(r, 'A1'));

// สินค้าหนักห้ามบิน
r = run(3, [{ order_id: 'C3', slot: 1, route_id: 'QD-air', tons: 5 }]);
assert.ok(!line(r, 'C3'));

// งานค้างยกไปสัปดาห์ถัดไป
const w3 = run(3, [{ order_id: 'C1', slot: 1, route_id: 'SH-sea', tons: 120 }]);
assert.ok(E.teamOrdersForWeek(4, {}, w3).some(o => o.id === 'C3' && o.backlog));

// การต่อโหมด: จุดเปลี่ยนเท่ากับ transfers รถหัวท้ายคิดต่อคันต่อขา ไม่กินโควตารถบริษัท
for (const d in ROUTES) for (const rt of ROUTES[d]) { assert.equal(rt.hubs.length, rt.transfers, rt.id); assert.equal(E.routeSteps(rt).length, rt.hubs.length + 1, rt.id); if (rt.path !== 'air') assert.equal(rt.path.length, rt.legs.length, rt.id); }
r = run(1, [{ order_id: 'A1', slot: 1, route_id: 'CM-rail', tons: 40 }]);
assert.equal(line(r, 'A1').dray, 2 * 2 * 1500); assert.equal(line(r, 'A1').cost, 1.3 * 750 * 40 + 2 * 400 * 40 + 6000); assert.equal(r.trucks, 0);
r = run(3, [{ order_id: 'C2', slot: 1, route_id: 'KM-mix', tons: 40 }]);
assert.equal(line(r, 'C2').arrive, 25); assert.ok(!line(r, 'C2').spoiled && !line(r, 'C2').lateDays); assert.equal(line(r, 'C2').dray, 3000); assert.equal(line(r, 'C2').depart, 15);
// ทุกเส้นทางคำนวณได้
for (const d in ROUTES) for (const rt of ROUTES[d]) assert.ok(E.routeTransitDays(rt, 1) > 0);
console.log('ผ่านทุกข้อ');

// การ์ดค่าขนส่ง: ค่าระวางเรือ +30%
{
  const base = line(run(3, [{ order_id: 'C1', slot: 1, route_id: 'SH-sea', tons: 120 }]), 'C1').freight;
  const up = line(run(3, [{ order_id: 'C1', slot: 1, route_id: 'SH-sea', tons: 120 }], { events: [{ id: 'oceanrate', hit: true }] }), 'C1').freight;
  assert.equal(up, Math.round(base * 1.3));
}
// การ์ดข่าวดี: ช่องทางพิเศษลด 1 วันต่อด่าน
{
  const r0 = E.findRoute('VTE-road');
  assert.equal(E.routeTransitDays(r0, 1, [cardById('fastlane')]), E.routeTransitDays(r0, 1) - 1);
}
// โบนัสลูกค้าจีน: ถึงตรงเวลาได้ค่าจ้างเพิ่ม 10%
{
  const l = line(run(3, [{ order_id: 'C5', slot: 1, route_id: 'SH-air', tons: 2 }], { events: [{ id: 'cnbonus', hit: true }] }), 'C5');
  assert.equal(l.revenue, Math.round(2 * 69000 * 1.1));
}
// สำรับ: สัปดาห์ละ 2 ใบ ไม่ซ้ำกัน และตรงกับปลายทางของสัปดาห์นั้น
{
  for (let k = 0; k < 50; k++) {
    const deck = E.drawDeck();
    const all = Object.values(deck).flat();
    assert.equal(new Set(all).size, all.length);
    for (const w of [2, 3, 4]) {
      assert.equal(deck[w].length, 2);
      const dests = new Set(ORDERS.filter(o => o.week === w).map(o => o.dest));
      for (const id of deck[w]) assert.ok(cardById(id).dests.some(d => dests.has(d)));
    }
  }
}
// ประมูล: ราคาต่ำสุดที่ไม่เกินเพดานชนะ เท่ากันดูเวลาส่ง
{
  const w = E.bidWinners([
    { order_id: 'C6', team_id: 'a', price: 5000, created_at: '2026-01-01T00:00:02Z' },
    { order_id: 'C6', team_id: 'b', price: 4000, created_at: '2026-01-01T00:00:03Z' },
    { order_id: 'C6', team_id: 'c', price: 4000, created_at: '2026-01-01T00:00:01Z' },
    { order_id: 'C5', team_id: 'a', price: 99999, created_at: '2026-01-01T00:00:01Z' }
  ], 3);
  assert.deepEqual(w.C6, { team_id: 'c', price: 4000 });
  assert.ok(!w.C5);
  const mine = E.teamOrdersForWeek(3, E.wonFor(w, 'c'), null);
  assert.equal(mine.find(o => o.id === 'C6').revPerTon, 4000);
  assert.ok(!E.teamOrdersForWeek(3, E.wonFor(w, 'a'), null).some(o => o.rush));
  // งานประมูลที่เลื่อนไปสัปดาห์หน้าคงราคาที่ประมูล
  const r3 = E.computeWeek({ week: 3, orders: mine, plans: [], isLastWeek: false });
  const nxt = E.teamOrdersForWeek(4, {}, r3).find(o => o.id === 'C6');
  assert.equal(nxt.revPerTon, 4000);
}
console.log('ผ่านการ์ดและประมูล');
