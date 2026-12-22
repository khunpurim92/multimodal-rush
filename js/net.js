// การเชื่อมต่อที่ทนเน็ตไม่นิ่ง: ตัดคำขอที่ค้าง ลองใหม่ และบอกหน้าเว็บเมื่อเน็ตหลุด
const wait = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0; const subs = [];
export const onNet = (fn) => subs.push(fn);
const mark = (ok) => { const was = fails >= 2; fails = ok ? 0 : fails + 1; const now = fails >= 2; if (was !== now) subs.forEach(f => f(!now)); };

export const isNetError = (msg) => /fetch|network|abort|timeout|load failed|เน็ตหลุด/i.test(String(msg));
export const NET_MSG = 'เน็ตหลุดหรือช้าเกินไป';

// ลองใหม่เฉพาะคำขอที่ทำซ้ำแล้วผลไม่เปลี่ยน (อ่าน แก้ ลบ และ upsert) ไม่รวมการเพิ่มแถวใหม่
export function canRepeat(init = {}) {
  const m = (init.method || 'GET').toUpperCase();
  return m !== 'POST' || /resolution=/.test(new Headers(init.headers || {}).get('prefer') || '');
}
export function makeFetch(base = (...a) => fetch(...a), { timeout = 8000, delays = [500, 1500] } = {}) {
  return async (url, init = {}) => {
    const tries = canRepeat(init) ? delays.length + 1 : 1;
    for (let i = 0; ; i++) {
      const ctl = new AbortController(); let timer;
      try {
        // อ่านคำตอบให้ครบภายในเวลาที่กำหนด ไม่ให้ค้างกลางทาง
        const res = await Promise.race([
          (async () => { const r = await base(url, { ...init, signal: ctl.signal }); return { r, body: await r.arrayBuffer() }; })(),
          new Promise((_, no) => { timer = setTimeout(() => { no(new TypeError('timeout')); ctl.abort(); }, timeout); })
        ]);
        clearTimeout(timer); const { r, body } = res;
        if (r.status >= 502 && i < tries - 1) { mark(false); await wait(delays[i]); continue; }
        mark(true);
        return new Response([204, 205, 304].includes(r.status) ? null : body, { status: r.status, statusText: r.statusText, headers: r.headers });
      } catch (err) {
        clearTimeout(timer); mark(false);
        if (i >= tries - 1) throw err;
        await wait(delays[i]);
      }
    }
  };
}
// แถบเตือนบนหน้าเว็บ
export function netBar(text) {
  const el = document.createElement('div'); el.id = 'net'; el.setAttribute('role', 'status'); el.hidden = true; el.textContent = text; document.body.appendChild(el);
  onNet(ok => { el.hidden = ok; });
}
// เรียกงานซ้ำโดยรอรอบเก่าให้จบก่อนเสมอ
export function every(ms, fn) { const go = async () => { try { await fn(); } catch (e) { console.warn(e); } setTimeout(go, ms); }; setTimeout(go, ms); }
