-- อัปเดตครั้งที่ 2: การ์ดพยากรณ์และประมูลงานด่วน (รันครั้งเดียว)
alter table rooms add column if not exists reveal jsonb;

create table if not exists bids (
  team_id uuid not null references teams(id) on delete cascade,
  week int not null,
  order_id text not null,
  price numeric not null,
  created_at timestamptz not null default now(),
  primary key (team_id, order_id)
);
alter table bids enable row level security;
drop policy if exists "class_all" on bids;
create policy "class_all" on bids for all using (true) with check (true);
grant select, insert, update, delete on bids to anon, authenticated;
