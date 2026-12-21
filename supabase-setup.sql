-- วางทั้งไฟล์นี้ใน Supabase > SQL Editor แล้วกด Run ครั้งเดียว

create table if not exists rooms (
  code text primary key,
  pin_hash text not null,
  week int not null default 1,
  phase text not null default 'lobby',      -- lobby | planning | results | ended
  deadline timestamptz,
  paused_left int,
  rush_released boolean not null default false,
  reveal jsonb,                              -- การ์ดพยากรณ์: ทีมที่ได้เปิดและผล
  created_at timestamptz not null default now()
);

create table if not exists teams (
  id uuid primary key default gen_random_uuid(),
  room_code text not null references rooms(code) on delete cascade,
  name text not null,
  color text not null,
  created_at timestamptz not null default now(),
  unique (room_code, name)
);

create table if not exists plans (
  team_id uuid not null references teams(id) on delete cascade,
  week int not null,
  order_id text not null,
  slot int not null,
  route_id text,
  tons int not null default 0,
  est_cost numeric,
  est_day int,
  updated_at timestamptz not null default now(),
  primary key (team_id, week, order_id, slot)
);

create table if not exists submissions (
  team_id uuid not null references teams(id) on delete cascade,
  week int not null,
  submitted_at timestamptz not null default now(),
  primary key (team_id, week)
);

create table if not exists results (
  team_id uuid not null references teams(id) on delete cascade,
  week int not null,
  data jsonb not null,
  week_cost numeric not null,
  cumulative numeric not null,
  primary key (team_id, week)
);

create table if not exists bids (
  team_id uuid not null references teams(id) on delete cascade,
  week int not null,
  order_id text not null,
  price numeric not null,
  created_at timestamptz not null default now(),
  primary key (team_id, order_id)
);

-- เกมในห้องเรียน: ให้ทุกคนที่มีลิงก์อ่านและเขียนได้ (ไม่มีข้อมูลส่วนตัว)
alter table rooms enable row level security;
alter table teams enable row level security;
alter table plans enable row level security;
alter table submissions enable row level security;
alter table results enable row level security;
alter table bids enable row level security;

drop policy if exists "class_all" on rooms;
drop policy if exists "class_all" on teams;
drop policy if exists "class_all" on plans;
drop policy if exists "class_all" on submissions;
drop policy if exists "class_all" on results;
drop policy if exists "class_all" on bids;
create policy "class_all" on rooms for all using (true) with check (true);
create policy "class_all" on teams for all using (true) with check (true);
create policy "class_all" on plans for all using (true) with check (true);
create policy "class_all" on submissions for all using (true) with check (true);
create policy "class_all" on results for all using (true) with check (true);
create policy "class_all" on bids for all using (true) with check (true);

-- ให้หน้าเว็บ (บทบาท anon) เข้าถึงตารางได้ โปรเจกต์ใหม่ของ Supabase ไม่ได้เปิดสิทธิ์นี้ให้เอง
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on rooms, teams, plans, submissions, results, bids to anon, authenticated;

-- ถ้าเคยรันไฟล์นี้ไปแล้ว ให้รันเฉพาะส่วนนี้ (อยู่ในไฟล์ supabase-update-2.sql ด้วย)
alter table rooms add column if not exists reveal jsonb;
