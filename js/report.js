// ตารางและกราฟผลรายสัปดาห์ ใช้ทั้งหน้าทีมและหน้าอาจารย์
import { DESTS } from './data.js';
import * as E from './engine.js';
import { esc, baht } from './common.js';

export function resultTable(data) {
  const rows = data.lines.map(l => {
    let tag;
    if (l.deferred) tag = l.finalClaim ? '<span class="tag bad">ไม่ได้ส่งเมื่อจบเกม</span>' : '<span class="tag warn">เลื่อนไปสัปดาห์หน้า</span>';
    else if (!l.shipped) tag = `<span class="tag bad">${esc(l.note || 'ส่งไม่ได้')}</span>`;
    else if (l.spoiled) tag = '<span class="tag bad">ของสดเสียหาย</span>';
    else if (l.lateDays > 0) tag = `<span class="tag bad">ช้า ${l.lateDays} วัน</span>`;
    else tag = '<span class="tag ok">ทันเวลา</span>';
    const est = l.est_cost != null && l.est_cost !== '' ? baht(l.est_cost) : '–';
    const diff = l.shipped && l.est_cost ? Math.abs(Number(l.est_cost) - l.cost) > Math.max(1, l.cost * 0.01) : false;
    const arrive = l.shipped ? `${l.arrive} (กำหนด ${l.due})<div class="small muted">ออก${E.dayLabel(l.depart)}</div>` : '–';
    const sub = [l.units, l.shipped ? l.note : ''].filter(Boolean).map(esc).join(' · ');
    const ded = (l.penalty || 0) + (l.holding || 0);
    return `<tr><th scope="row">${l.order_id} ${esc(DESTS[l.dest])}</th><td>${esc(l.route_name)}${sub ? `<div class="small muted">${sub}</div>` : ''}</td><td>${l.tons}</td>
      <td class="money-in">${l.revenue ? '+' + baht(l.revenue) : '–'}</td><td class="money-out">${l.cost ? baht(-l.cost) : '–'}</td><td class="${diff ? 'bad' : ''}">${est}</td>
      <td class="money-out">${ded ? baht(-ded) : '–'}</td><td style="font-weight:700" class="${l.profit < 0 ? 'money-out' : 'money-in'}">${baht(l.profit)}</td><td>${arrive}</td><td>${tag}</td></tr>`;
  }).join('');
  return `<section class="card tbl"><table class="t" style="min-width:980px"><thead><tr>
    <th scope="col" style="width:11%">งาน</th><th scope="col" style="width:17%">เส้นทาง</th><th scope="col" style="width:5%">ตัน</th><th scope="col" style="width:9%">ค่าจ้าง</th><th scope="col" style="width:9%">ค่าขนส่ง</th><th scope="col" style="width:9%">ทีมคำนวณค่าขนส่ง</th><th scope="col" style="width:10%">ค่าปรับ/ค่าเก็บ</th><th scope="col" style="width:9%">กำไร</th><th scope="col" style="width:11%">ถึงวันที่</th><th scope="col" style="width:10%">ผล</th>
  </tr></thead><tbody>${rows}</tbody></table></section>`;
}

export function modeBar(d) {
  const ded = d.penalty + d.holding;
  const parts = [{ v: d.cost, c: '#E8705E', n: 'ค่าขนส่ง' }, { v: ded, c: '#9B2512', n: 'ค่าปรับและค่าเก็บ' }, { v: Math.max(0, d.total), c: '#238A30', n: 'กำไร' }].filter(p => p.v > 0);
  return `<section class="card pad" style="display:flex;flex-direction:column;gap:10px"><h2 style="font-size:18px">ค่าจ้าง ${baht(d.revenue)} ถูกใช้ไปกับอะไร</h2>
    <div class="stack">${parts.map(p => `<i style="flex:${p.v};background:${p.c}"></i>`).join('')}</div>
    <div class="legend">${parts.map(p => `<span><i style="background:${p.c}"></i>${p.n} ${baht(p.v)}</span>`).join('')}${d.total < 0 ? `<span style="color:#B42A17;font-weight:700">ขาดทุน ${baht(-d.total)}</span>` : ''}</div></section>`;
}


export function kpiRow(data, lastLabel) {
  const pos = data.total >= 0;
  return `<div class="kpis">
      <div class="kpi in"><div class="small money-in">รายได้ (ค่าจ้าง)</div><div class="v money-in">+${baht(data.revenue)}</div></div>
      <div class="kpi out"><div class="small money-out">ค่าขนส่ง</div><div class="v money-out">${baht(-data.cost)}</div></div>
      <div class="kpi out"><div class="small money-out">ค่าปรับและค่าเก็บ</div><div class="v money-out">${baht(-(data.penalty + data.holding))}</div></div>
      <div class="kpi ${pos ? 'in' : 'out'}"><div class="small ${pos ? 'money-in' : 'money-out'}">${pos ? 'กำไร' : 'ขาดทุน'}${lastLabel}</div><div class="v ${pos ? 'money-in' : 'money-out'}">${baht(data.total)}</div></div>
    </div>`;
}

// ทีมคำนวณค่าขนส่งเองถูกกี่งาน (คลาดเคลื่อนไม่เกิน 1%)
export function estCheck(data) {
  const shipped = data.lines.filter(l => l.shipped);
  const tried = shipped.filter(l => l.est_cost != null && l.est_cost !== '');
  const ok = tried.filter(l => Math.abs(Number(l.est_cost) - l.cost) <= Math.max(1, l.cost * 0.01));
  return { shipped: shipped.length, tried: tried.length, ok: ok.length };
}

export function summaryLine(data) {
  return `งานถึงตรงเวลา ${data.onTime} จาก ${data.orderCount} งาน · งานค้างยกไปสัปดาห์หน้า ${data.backlogTons} ตัน · ใช้รถบรรทุก ${data.trucks} คัน${data.railBulk ? ' · ได้ส่วนลดรถไฟเหมาขบวน' : ''}`;
}

export const SHIP_NOTE = 'ค่าจ้างได้ทันทีเมื่อส่งของออก แม้ยังเดินทางไม่ถึง ถ้าคาดว่าถึงช้า ระบบหักค่าปรับไว้แล้วในสัปดาห์นั้น';

// ---------- ใช้รถล้วนหรือต่อโหมด ----------
export function mixStats(list) {
  const o = { road: { tons: 0, profit: 0, trips: 0 }, multi: { tons: 0, profit: 0, trips: 0 } };
  for (const d of list) for (const l of d.lines) {
    const r = l.shipped && E.findRoute(l.route_id); if (!r) continue;
    const k = o[E.isMulti(r) ? 'multi' : 'road']; k.tons += l.tons; k.profit += l.profit; k.trips++;
  }
  return o;
}
const perTon = (x) => x.tons ? `${baht(x.profit / x.tons)}/ตัน` : '–';
export function mixBar(list, title = 'รถล้วนหรือต่อโหมด') {
  const m = mixStats(list), all = m.road.tons + m.multi.tons; if (!all) return '';
  return `<section class="card pad" style="display:flex;flex-direction:column;gap:10px"><h2 style="font-size:18px">${title}</h2>
    <div class="stack">${m.road.tons ? `<i style="flex:${m.road.tons};background:#D4351F"></i>` : ''}${m.multi.tons ? `<i style="flex:${m.multi.tons};background:#1D3F8F"></i>` : ''}</div>
    <div class="legend"><span><i style="background:#D4351F"></i>รถล้วน ${m.road.tons} ตัน · กำไรเฉลี่ย ${perTon(m.road)}</span><span><i style="background:#1D3F8F"></i>ต่อโหมด ${m.multi.tons} ตัน · กำไรเฉลี่ย ${perTon(m.multi)}</span></div></section>`;
}
export function mixTable(st) {
  const rows = st.map(t => { const m = mixStats(t.weeks.map(w => w.data)), all = m.road.tons + m.multi.tons;
    return `<tr><th scope="row"><span class="sw" style="background:${t.color}"></span> ${esc(t.name)}</th><td>${all ? Math.round(m.multi.tons / all * 100) + '%' : '–'}</td><td>${m.road.tons} ตัน</td><td>${perTon(m.road)}</td><td>${m.multi.tons} ตัน</td><td>${perTon(m.multi)}</td><td style="font-weight:700" class="${t.cumulative < 0 ? 'money-out' : 'money-in'}">${baht(t.cumulative)}</td></tr>`; }).join('');
  return `<section class="card tbl"><table class="t" style="min-width:760px"><thead><tr><th scope="col" style="width:22%">ทีม</th><th scope="col">สัดส่วนต่อโหมด</th><th scope="col">รถล้วน</th><th scope="col">กำไรต่อตัน</th><th scope="col">ต่อโหมด</th><th scope="col">กำไรต่อตัน</th><th scope="col">กำไรสะสม</th></tr></thead><tbody>${rows}</tbody></table></section>`;
}
