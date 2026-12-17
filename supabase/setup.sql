-- NaviUrban v0.2 | Execute no SQL Editor de um projeto Supabase novo.
-- Não cria tabelas de senha: autenticação é responsabilidade do Supabase Auth.
-- Tabelas públicas de transporte: leitura liberada; escrita apenas administrativa.
begin;

create table if not exists public.bus_stops (
  id text primary key,
  name text not null check (length(trim(name)) > 0),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  is_demo boolean not null default false
);
create table if not exists public.bus_lines (
  id text primary key,
  code text not null,
  name text not null,
  color text not null default '#124ea0' check (color ~ '^#[0-9a-fA-F]{6}$'),
  is_demo boolean not null default false
);
create table if not exists public.line_stops (
  line_id text not null references public.bus_lines(id) on delete cascade,
  stop_id text not null references public.bus_stops(id) on delete cascade,
  position integer not null check (position > 0),
  primary key (line_id, stop_id),
  unique (line_id, position)
);
create table if not exists public.stop_times (
  line_id text not null,
  stop_id text not null,
  day_type text not null check (day_type in ('daily','weekday','saturday','sunday')),
  departure_time time without time zone not null,
  primary key (line_id, stop_id, day_type, departure_time),
  foreign key (line_id, stop_id) references public.line_stops(line_id, stop_id) on delete cascade
);
create index if not exists line_stops_stop_idx on public.line_stops(stop_id);
create index if not exists stop_times_stop_idx on public.stop_times(stop_id,day_type);

alter table public.bus_stops enable row level security;
alter table public.bus_lines enable row level security;
alter table public.line_stops enable row level security;
alter table public.stop_times enable row level security;

-- Garante leitura pelo aplicativo, mas impede visitantes de editar dados.
revoke all on public.bus_stops, public.bus_lines, public.line_stops, public.stop_times from public, anon, authenticated;
grant select on public.bus_stops, public.bus_lines, public.line_stops, public.stop_times to anon, authenticated;

drop policy if exists navi_public_read on public.bus_stops;
create policy navi_public_read on public.bus_stops for select to anon, authenticated using (true);

drop policy if exists navi_public_read on public.bus_lines;
create policy navi_public_read on public.bus_lines for select to anon, authenticated using (true);

drop policy if exists navi_public_read on public.line_stops;
create policy navi_public_read on public.line_stops for select to anon, authenticated using (true);

drop policy if exists navi_public_read on public.stop_times;
create policy navi_public_read on public.stop_times for select to anon, authenticated using (true);

-- Exemplos de teste (não são pontos, linhas ou horários oficiais).

insert into public.bus_stops (id, name, latitude, longitude, is_demo) values
  ('D01', 'Centro · exemplo 01', -28.3887, -53.914, true),
  ('D02', 'Centro · exemplo 02', -28.3858, -53.9094, true),
  ('D03', 'Setor Norte · exemplo 03', -28.3787, -53.9134, true),
  ('D04', 'Setor Sul · exemplo 04', -28.3991, -53.9156, true),
  ('D05', 'Setor Leste · exemplo 05', -28.3884, -53.9008, true),
  ('D06', 'Setor Oeste · exemplo 06', -28.3894, -53.9287, true),
  ('D07', 'Setor Sul · exemplo 07', -28.4048, -53.9208, true),
  ('D08', 'Setor Norte · exemplo 08', -28.3735, -53.9075, true)
on conflict do nothing;

insert into public.bus_lines (id, code, name, color, is_demo) values
  ('demo-a', 'A', 'Centro — Norte', '#175bb3', true),
  ('demo-b', 'B', 'Centro — Sul', '#157858', true),
  ('demo-c', 'C', 'Leste — Oeste', '#a24e15', true)
on conflict do nothing;

insert into public.line_stops (line_id, stop_id, position) values
  ('demo-a', 'D01', 1),
  ('demo-a', 'D02', 2),
  ('demo-a', 'D03', 3),
  ('demo-a', 'D08', 4),
  ('demo-b', 'D01', 1),
  ('demo-b', 'D04', 2),
  ('demo-b', 'D07', 3),
  ('demo-c', 'D05', 1),
  ('demo-c', 'D02', 2),
  ('demo-c', 'D01', 3),
  ('demo-c', 'D06', 4)
on conflict do nothing;

insert into public.stop_times (line_id, stop_id, day_type, departure_time) values
  ('demo-a', 'D01', 'daily', '07:04:00'),
  ('demo-a', 'D01', 'daily', '08:34:00'),
  ('demo-a', 'D01', 'daily', '11:34:00'),
  ('demo-a', 'D01', 'daily', '13:19:00'),
  ('demo-a', 'D01', 'daily', '17:34:00'),
  ('demo-a', 'D02', 'daily', '07:08:00'),
  ('demo-a', 'D02', 'daily', '08:38:00'),
  ('demo-a', 'D02', 'daily', '11:38:00'),
  ('demo-a', 'D02', 'daily', '13:23:00'),
  ('demo-a', 'D02', 'daily', '17:38:00'),
  ('demo-a', 'D03', 'daily', '07:12:00'),
  ('demo-a', 'D03', 'daily', '08:42:00'),
  ('demo-a', 'D03', 'daily', '11:42:00'),
  ('demo-a', 'D03', 'daily', '13:27:00'),
  ('demo-a', 'D03', 'daily', '17:42:00'),
  ('demo-a', 'D08', 'daily', '07:16:00'),
  ('demo-a', 'D08', 'daily', '08:46:00'),
  ('demo-a', 'D08', 'daily', '11:46:00'),
  ('demo-a', 'D08', 'daily', '13:31:00'),
  ('demo-a', 'D08', 'daily', '17:46:00'),
  ('demo-b', 'D01', 'daily', '07:04:00'),
  ('demo-b', 'D01', 'daily', '08:34:00'),
  ('demo-b', 'D01', 'daily', '11:34:00'),
  ('demo-b', 'D01', 'daily', '13:19:00'),
  ('demo-b', 'D01', 'daily', '17:34:00'),
  ('demo-b', 'D04', 'daily', '07:08:00'),
  ('demo-b', 'D04', 'daily', '08:38:00'),
  ('demo-b', 'D04', 'daily', '11:38:00'),
  ('demo-b', 'D04', 'daily', '13:23:00'),
  ('demo-b', 'D04', 'daily', '17:38:00'),
  ('demo-b', 'D07', 'daily', '07:12:00'),
  ('demo-b', 'D07', 'daily', '08:42:00'),
  ('demo-b', 'D07', 'daily', '11:42:00'),
  ('demo-b', 'D07', 'daily', '13:27:00'),
  ('demo-b', 'D07', 'daily', '17:42:00'),
  ('demo-c', 'D05', 'daily', '07:04:00'),
  ('demo-c', 'D05', 'daily', '08:34:00'),
  ('demo-c', 'D05', 'daily', '11:34:00'),
  ('demo-c', 'D05', 'daily', '13:19:00'),
  ('demo-c', 'D05', 'daily', '17:34:00'),
  ('demo-c', 'D02', 'daily', '07:08:00'),
  ('demo-c', 'D02', 'daily', '08:38:00'),
  ('demo-c', 'D02', 'daily', '11:38:00'),
  ('demo-c', 'D02', 'daily', '13:23:00'),
  ('demo-c', 'D02', 'daily', '17:38:00'),
  ('demo-c', 'D01', 'daily', '07:12:00'),
  ('demo-c', 'D01', 'daily', '08:42:00'),
  ('demo-c', 'D01', 'daily', '11:42:00'),
  ('demo-c', 'D01', 'daily', '13:27:00'),
  ('demo-c', 'D01', 'daily', '17:42:00'),
  ('demo-c', 'D06', 'daily', '07:16:00'),
  ('demo-c', 'D06', 'daily', '08:46:00'),
  ('demo-c', 'D06', 'daily', '11:46:00'),
  ('demo-c', 'D06', 'daily', '13:31:00'),
  ('demo-c', 'D06', 'daily', '17:46:00')
on conflict do nothing;

commit;
