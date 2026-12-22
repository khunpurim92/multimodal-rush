import assert from 'node:assert/strict';
import { BASE_ORDERS, ORDERS, RULES, ROUTES, useSet } from '../js/data.js';
import * as E from '../js/engine.js';
import { makePractice } from '../js/practice.js';
import { makeFetch } from '../js/net.js';

const key = (o) => [o.dest, o.tons, o.cargo].join(), base = new Set(BASE_ORDERS.map(key));
const t0 = performance.now(); let worst = 0; const seen = new Set(), stat = { two: 0, n: 0, best: [] };
for (let k = 0; k < 25; k++) {
  const a = performance.now(), set = makePractice(4); worst = Math.max(worst, performance.now() - a);
  seen.add(JSON.stringify(set)); assert.equal(set.orders.length, 22);
  for (const o of set.orders) {
    assert.ok(!base.has(key(o)), 'ห้ามซ้ำกับโจทย์จริง'); assert.ok(o.revPerTon > 0 && o.due >= E.weekStart(o.week));
    const on = ROUTES[o.dest].filter(rt => { const l = E.computeWeek({ week: o.week, orders: [{ ...o, backlog: false }], plans: [{ order_id: o.id, slot: 1, route_id: rt.id, tons: o.tons }], isLastWeek: false }).lines[0]; return l?.shipped && l.tons === o.tons && !l.lateDays && !l.spoiled; }).length;
    assert.ok(on >= 1, o.id); stat.n++; if (on > 1) stat.two++;
  }
}
assert.equal(seen.size, 25);
console.log(`สุ่ม 25 ชุด: มีทางทันเวลา 2 ทางขึ้นไป ${Math.round(stat.two / stat.n * 100)}% ช้าสุด ${Math.round(worst)} ms`);
// สลับโจทย์แล้วกลับมาเหมือนเดิม
const s1 = makePractice(1); useSet(s1); assert.equal(RULES.weeks, 1); assert.equal(ORDERS.length, 5); assert.deepEqual(E.drawDeck(), { 2: [], 3: [], 4: [] });
useSet(null); assert.equal(RULES.weeks, 4); assert.deepEqual(ORDERS, BASE_ORDERS);

// การเชื่อมต่อ: อ่านและ upsert ลองใหม่ การเพิ่มแถวไม่ลองซ้ำ คำขอที่ค้างถูกตัด
{
  const mk = (failN) => { let n = 0; const f = async () => { if (n++ < failN) throw new TypeError('Failed to fetch'); return new Response('[]', { status: 200 }); }; return [makeFetch(f, { timeout: 50, delays: [1, 1] }), () => n]; };
  let [f, n] = mk(2); assert.equal((await f('x')).status, 200); assert.equal(n(), 3);
  [f, n] = mk(2); await f('x', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' } }); assert.equal(n(), 3);
  [f, n] = mk(1); await assert.rejects(f('x', { method: 'POST' })); assert.equal(n(), 1);
  const hang = makeFetch(() => new Promise(() => {}), { timeout: 20, delays: [1] }); await assert.rejects(hang('x'), /timeout/);
  assert.equal((await makeFetch(async () => new Response(null, { status: 204 }))('x', { method: 'DELETE' })).status, 204);
}
console.log('ผ่านรอบซ้อมและการเชื่อมต่อ');
