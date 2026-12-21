import assert from 'node:assert/strict';
import { ROUTES } from '../js/data.js';
import * as E from '../js/engine.js';
// ตารางเฉลยในเอกสาร (บาท/ตัน, วัน)
const key = {
 'CM-road':[1750,2],'CM-rail':[1700,4],'CM-air':[9800,1],'KK-road':[1125,1],'KK-rail':[1340,4],
 'HY-road':[2375,2],'HY-rail':[1940,5],'HY-coastal':[1340,5],'HY-air':[12800,1],
 'PK-road':[2125,2],'PK-rail':[2305,5],'PK-air':[11300,1],'VTE-road':[2100,4],'VTE-rail':[2068,6],
 'HAN-road':[4750,7],'HAN-sea':[2680,10],'SG-road':[5750,8],'SG-rail':[4140,11],'SG-sea':[1900,7],'SG-air':[22300,3],
 'KM-road':[5500,7],'KM-rail':[4216,12],'KM-air':[25300,3],'SH-sea':[2940,13],'SH-road':[10500,11],'SH-rail':[6640,17],'SH-air':[44800,3],
 'QD-sea':[3300,14],'QD-searail':[4180,15],'QD-rail':[7360,18],'QD-air':[50800,3]};
for (const d in ROUTES) for (const r of ROUTES[d]) {
  const [c,t]=key[r.id]; const cc=E.routeCostPerTon(r), tt=E.routeTransitDays(r,1);
  assert.ok(Math.abs(cc-c)<=10, r.id+' cost '+cc+' vs '+c); assert.equal(tt,t,r.id+' days');
}
// ตัวอย่างหน้าสรุปสัปดาห์ 3
const orders=E.teamOrdersForWeek(3,true,null);
const plans=[{order_id:'C1',slot:1,route_id:'SH-sea',tons:120},{order_id:'C2',slot:1,route_id:'KM-road',tons:40},
 {order_id:'C3',slot:1,route_id:'QD-rail',tons:60},{order_id:'C4',slot:1,route_id:'PK-road',tons:15},{order_id:'C5',slot:1,route_id:'SH-air',tons:2}];
const r=E.computeWeek({week:3,orders,plans,isLastWeek:false});
const by=id=>r.lines.find(l=>l.order_id===id);
assert.equal(by('C1').arrive,31); assert.equal(Math.round(by('C1').cost),352800);
assert.equal(by('C2').arrive,22); assert.equal(by('C3').arrive,34); assert.equal(Math.round(by('C3').cost),441600);
assert.equal(by('C4').arrive,19); assert.equal(Math.round(by('C4').cost),36375);
assert.equal(by('C5').arrive,20); assert.equal(r.total, 352800+220000+441600+36375+89600);
// ความจุเรือ: ชิงเต่าทางเรือในสัปดาห์เดียวกับเซี่ยงไฮ้ ได้แค่ 30 ตัน ที่เหลือค้าง
const r2=E.computeWeek({week:3,orders,plans:[{order_id:'C1',slot:1,route_id:'SH-sea',tons:120},{order_id:'C3',slot:1,route_id:'QD-sea',tons:60}],isLastWeek:false});
const c3=r2.lines.filter(l=>l.order_id==='C3');
assert.equal(c3.find(l=>l.shipped).tons,30); assert.equal(r2.backlog.find(b=>b.order_id==='C3').tons,30);
// งานค้างไปสัปดาห์ถัดไป
const o4=E.teamOrdersForWeek(4,false,r2); assert.ok(o4.some(o=>o.id==='C3'&&o.backlog&&o.tons===30));
// สินค้าหนักห้ามบิน
const r3=E.computeWeek({week:3,orders,plans:[{order_id:'C3',slot:1,route_id:'QD-air',tons:5}],isLastWeek:false});
assert.ok(!r3.lines.some(l=>l.shipped));
// ของสดเกินเวลา
const r4=E.computeWeek({week:3,orders,plans:[{order_id:'C2',slot:1,route_id:'KM-rail',tons:40}],isLastWeek:false});
assert.ok(r4.lines.find(l=>l.shipped).spoiled);
// สัปดาห์ 4 เซี่ยงไฮ้แออัด D2 ถึงวันที่ 41
const r5=E.computeWeek({week:4,orders:E.teamOrdersForWeek(4,true,null),plans:[{order_id:'D2',slot:1,route_id:'SH-sea',tons:30}],isLastWeek:true});
assert.equal(r5.lines.find(l=>l.order_id==='D2'&&l.shipped).arrive,41);
assert.ok(r5.lines.some(l=>l.route_name==='ค้างส่งเมื่อจบเกม'));
console.log('ผ่านทุกข้อ');
