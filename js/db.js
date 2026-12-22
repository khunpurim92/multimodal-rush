// ชั้นข้อมูล: Supabase จริง หรือโหมดทดลองที่เก็บใน localStorage
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { makeFetch, isNetError, NET_MSG } from './net.js';

export const MOCK = !SUPABASE_URL || !SUPABASE_ANON_KEY;

async function sha(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mmrush:' + text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export const hashPin = sha;

function makeCode() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

// ---------- โหมดทดลอง ----------
const LS = 'mmrush-db';
const load = () => { try { return JSON.parse(localStorage.getItem(LS)) || { rooms: [], teams: [], plans: [], submissions: [], results: [], bids: [] }; } catch { return { rooms: [], teams: [], plans: [], submissions: [], results: [], bids: [] }; } };
const save = (d) => localStorage.setItem(LS, JSON.stringify(d));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());

const mock = {
  async createRoom(pin) {
    const d = load(); let code = makeCode();
    while (d.rooms.some(r => r.code === code)) code = makeCode();
    d.rooms.push({ code, pin_hash: await sha(pin), week: 1, phase: 'lobby', deadline: null, paused_left: null, rush_released: false });
    save(d); return code;
  },
  async getRoom(code) { return load().rooms.find(r => r.code === code) || null; },
  async updateRoom(code, patch) { const d = load(); const r = d.rooms.find(x => x.code === code); Object.assign(r, patch); save(d); return r; },
  async listTeams(code) { return load().teams.filter(t => t.room_code === code); },
  async addTeam(code, name, color) {
    const d = load();
    if (d.teams.some(t => t.room_code === code && t.name === name)) throw new Error('ชื่อทีมนี้มีแล้วในห้อง');
    const t = { id: uid(), room_code: code, name, color }; d.teams.push(t); save(d); return t;
  },
  async getTeam(id) { return load().teams.find(t => t.id === id) || null; },
  async getPlans(teamIds, week) { return load().plans.filter(p => teamIds.includes(p.team_id) && p.week === week); },
  async savePlans(teamId, week, orderId, rows) {
    const d = load();
    d.plans = d.plans.filter(p => !(p.team_id === teamId && p.week === week && p.order_id === orderId));
    for (const r of rows) d.plans.push({ ...r, team_id: teamId, week, order_id: orderId });
    save(d);
  },
  async listSubmissions(teamIds, week) { return load().submissions.filter(s => teamIds.includes(s.team_id) && s.week === week); },
  async submit(teamId, week) { const d = load(); if (!d.submissions.some(s => s.team_id === teamId && s.week === week)) d.submissions.push({ team_id: teamId, week }); save(d); },
  async unsubmit(teamId, week) { const d = load(); d.submissions = d.submissions.filter(s => !(s.team_id === teamId && s.week === week)); save(d); },
  async listResults(teamIds) { return load().results.filter(r => teamIds.includes(r.team_id)); },
  async listBids(teamIds, week) { return (load().bids || []).filter(b => teamIds.includes(b.team_id) && b.week === week); },
  async addBid(teamId, week, orderId, price) {
    const d = load(); d.bids ||= [];
    if (d.bids.some(b => b.team_id === teamId && b.order_id === orderId)) throw new Error('ทีมนี้เสนอราคางานนี้ไปแล้ว');
    d.bids.push({ team_id: teamId, week, order_id: orderId, price, created_at: new Date().toISOString() }); save(d);
  },
  async saveResults(rows) {
    const d = load();
    for (const r of rows) { d.results = d.results.filter(x => !(x.team_id === r.team_id && x.week === r.week)); d.results.push(r); }
    save(d);
  },
  async clearRound(teamIds) { const d = load(); for (const t of ['submissions', 'plans', 'bids', 'results']) d[t] = (d[t] || []).filter(x => !teamIds.includes(x.team_id)); save(d); }
};

// ---------- Supabase ----------
let sb = null;
function client() {
  if (!sb) sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, db: { retry: false }, global: { fetch: makeFetch() } });
  return sb;
}
const say = (m) => isNetError(m) ? NET_MSG : m;
function ok({ data, error }) { if (error) throw new Error(say(error.message)); return data; }

const real = {
  async createRoom(pin) {
    const pin_hash = await sha(pin);
    for (let i = 0; i < 5; i++) {
      const code = makeCode();
      const { error } = await client().from('rooms').insert({ code, pin_hash });
      if (!error) return code;
      if (error.code !== '23505') throw new Error('สร้างห้องไม่สำเร็จ: ' + say(error.message));
    }
    throw new Error('สร้างห้องไม่สำเร็จ ลองใหม่อีกครั้ง');
  },
  async getRoom(code) { return ok(await client().from('rooms').select('*').eq('code', code).maybeSingle()); },
  async updateRoom(code, patch) { return ok(await client().from('rooms').update(patch).eq('code', code).select().single()); },
  async listTeams(code) { return ok(await client().from('teams').select('*').eq('room_code', code).order('created_at')); },
  async addTeam(code, name, color) {
    const { data, error } = await client().from('teams').insert({ room_code: code, name, color }).select().single();
    if (error) throw new Error(error.code === '23505' ? 'ชื่อทีมนี้มีแล้วในห้อง' : say(error.message));
    return data;
  },
  async getTeam(id) { return ok(await client().from('teams').select('*').eq('id', id).maybeSingle()); },
  async getPlans(teamIds, week) { if (!teamIds.length) return []; return ok(await client().from('plans').select('*').in('team_id', teamIds).eq('week', week)); },
  async savePlans(teamId, week, orderId, rows) {
    // เขียนทับในคำขอเดียว แผนเก่าจึงไม่หายถ้าเน็ตหลุดกลางทาง (rows ต้องครบทุก slot)
    ok(await client().from('plans').upsert(rows.map(r => ({ ...r, team_id: teamId, week, order_id: orderId }))));
  },
  async listSubmissions(teamIds, week) { if (!teamIds.length) return []; return ok(await client().from('submissions').select('*').in('team_id', teamIds).eq('week', week)); },
  async submit(teamId, week) { ok(await client().from('submissions').upsert({ team_id: teamId, week })); },
  async unsubmit(teamId, week) { ok(await client().from('submissions').delete().eq('team_id', teamId).eq('week', week)); },
  async listResults(teamIds) { if (!teamIds.length) return []; return ok(await client().from('results').select('*').in('team_id', teamIds)); },
  async listBids(teamIds, week) { if (!teamIds.length) return []; return ok(await client().from('bids').select('*').in('team_id', teamIds).eq('week', week)); },
  async addBid(teamId, week, orderId, price) {
    const { error } = await client().from('bids').insert({ team_id: teamId, week, order_id: orderId, price });
    if (!error) return;
    // เน็ตหลุดหลังส่ง: เช็คก่อนว่าราคาเข้าไปแล้วหรือยัง
    if (error.code === '23505' || isNetError(error.message)) {
      const mine = ok(await client().from('bids').select('price').eq('team_id', teamId).eq('order_id', orderId).maybeSingle());
      if (mine && Number(mine.price) === Number(price)) return;
      if (mine) throw new Error('ทีมนี้เสนอราคางานนี้ไปแล้ว');
    }
    throw new Error(say(error.message));
  },
  async saveResults(rows) { if (rows.length) ok(await client().from('results').upsert(rows)); },
  // ล้างผลของรอบซ้อม (ทีมยังอยู่ในห้อง)
  async clearRound(teamIds) { if (teamIds.length) for (const t of ['submissions', 'plans', 'bids', 'results']) ok(await client().from(t).delete().in('team_id', teamIds)); }
};

export const db = MOCK ? mock : real;
