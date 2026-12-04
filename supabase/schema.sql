-- ============================================================================
-- AquaSense — Autonomous floating water quality & spectroradiometric platform
-- Run this entire file in the Supabase SQL Editor.
-- ============================================================================

-- pgcrypto for gen_random_uuid() (enabled by default on Supabase, safe to re-run)
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. telemetry_logs — one row per sensor sample sent by the ESP32
-- ---------------------------------------------------------------------------
create table if not exists telemetry_logs (
  id uuid default gen_random_uuid() primary key,
  device_id text not null,
  created_at timestamptz default now() not null,

  -- Water chemistry
  ph double precision,                 -- 0 – 14
  turbidity_ntu double precision,      -- NTU
  chl_raw double precision,            -- µg/L raw chlorophyll-a
  chl_corrected double precision,      -- µg/L turbidity-corrected chlorophyll-a

  -- Physico-chemical
  dissolved_oxygen double precision,   -- mg/L
  tds double precision,                -- ppm
  temp_c double precision,             -- °C

  -- Spectroradiometry (AS7341) stored as JSONB: { f1_415, f2_445, ..., f8_680, clear, nir }
  spectral_json jsonb,

  -- GNSS
  lat double precision,
  lng double precision,
  battery_pct double precision         -- 0 – 100 (%)
);

create index if not exists telemetry_logs_device_created_idx
  on telemetry_logs (device_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 2. device_commands — two-way command state polled/subscribed by the ESP32
-- ---------------------------------------------------------------------------
create table if not exists device_commands (
  device_id text primary key,
  updated_at timestamptz default now() not null,

  sampling_interval_sec integer default 300 check (sampling_interval_sec between 60 and 3600),
  nav_mode text default 'Station-Keeping'
    check (nav_mode in ('Station-Keeping', 'Waypoint Patrol', 'Manual Hold')),
  relay_state text default 'OFF' check (relay_state in ('ON', 'OFF')),
  trigger_sample boolean default false,
  chl_k_factor double precision default 1.0,
  ph_offset double precision default 0.0
);

-- ---------------------------------------------------------------------------
-- 3. Realtime — enable Supabase Realtime on both tables
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table telemetry_logs;
alter publication supabase_realtime add table device_commands;

-- ---------------------------------------------------------------------------
-- 4. Seed default command row for the floating pod
-- ---------------------------------------------------------------------------
insert into device_commands (
  device_id, sampling_interval_sec, nav_mode, relay_state,
  trigger_sample, chl_k_factor, ph_offset
) values (
  'ESP32-AQUASENSE-01', 300, 'Station-Keeping', 'OFF', false, 1.0, 0.0
)
on conflict (device_id) do nothing;

-- ---------------------------------------------------------------------------
-- 5. Row Level Security (dev-friendly; tighten for production)
-- ---------------------------------------------------------------------------
alter table telemetry_logs enable row level security;
alter table device_commands enable row level security;

create policy "dev telemetry_logs all" on telemetry_logs
  for all using (true) with check (true);

create policy "dev device_commands all" on device_commands
  for all using (true) with check (true);

-- ---------------------------------------------------------------------------
-- 6. Helpful views / comments
-- ---------------------------------------------------------------------------
comment on table telemetry_logs is 'Water quality & spectroradiometric telemetry from ESP32';
comment on table device_commands is 'Two-way command and control state for ESP32';

-- Example: latest reading per device (useful for dashboard polling fallback)
create or replace view latest_telemetry as
select distinct on (device_id) *
from telemetry_logs
order by device_id, created_at desc;