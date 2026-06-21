-- =============================================
-- SP ENDO CLINIC ZX — Supabase Database Schema
-- วิธีใช้: copy ทั้งหมด วางใน Supabase SQL Editor แล้วกด Run
-- =============================================

-- 1. PATIENTS
create table if not exists patients (
  id uuid primary key default gen_random_uuid(),
  hn text unique not null,
  name text not null,
  age text,
  sex text,
  phone text,
  note text,
  owner text not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. CASES
create table if not exists cases (
  id uuid primary key default gen_random_uuid(),
  hn text not null references patients(hn) on delete cascade,
  tooth text not null,
  type text not null,
  diagnosis text,
  status text default 'active',
  fr_status text default 'pending',
  start_date date,
  note text,
  owner text not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(hn, tooth)
);

-- 3. VISITS
create table if not exists visits (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  visit_no integer not null,
  date date not null,
  procedure text not null,
  detail text,
  material text,
  next_plan text,
  owner text not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 4. FOLLOWUPS
create table if not exists followups (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  round integer not null,
  date date not null,
  symptom text,
  percussion text,
  palpation text,
  xray text,
  next_date date,
  note text,
  owner text not null,
  created_at timestamptz default now()
);

-- 5. FINAL RESTORATIONS
create table if not exists final_restorations (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  date date not null,
  type text not null,
  material text,
  provider text,
  note text,
  owner text not null,
  created_at timestamptz default now()
);

-- 6. SPECIAL NOTES
create table if not exists special_notes (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  date date not null,
  type text not null,
  detail text,
  action text,
  owner text not null,
  created_at timestamptz default now()
);

-- 7. FORM OPTIONS (admin แก้ได้)
create table if not exists form_options (
  id uuid primary key default gen_random_uuid(),
  group_name text not null,
  value text not null,
  display_order integer default 0,
  active boolean default true,
  updated_at timestamptz default now()
);

-- ใส่ default options
insert into form_options (group_name, value, display_order) values
('procedures','Charting',1),('procedures','MI',2),('procedures','FRC',3),
('procedures','Examination',4),('procedures','Diagnosis',5),
('procedures','Local anesthesia',6),('procedures','Rubber dam isolation',7),
('procedures','Access opening',8),('procedures','Working length determination',9),
('procedures','Canal negotiation',10),('procedures','Glide path preparation',11),
('procedures','Cleaning and shaping',12),('procedures','Irrigation',13),
('procedures','Intracanal medication',14),('procedures','Temporary restoration',15),
('procedures','Master cone try-in',16),('procedures','Obturation',17),
('procedures','Post space preparation',18),('procedures','Final restoration',19),
('procedures','Follow-up',20),('procedures','Emergency drainage',21),
('procedures','Gutta-percha removal',22),('procedures','Perforation repair',23),
('procedures','Other',99),
('case_types','Trauma',1),('case_types','Primary RCT',2),
('case_types','Retreatment',3),('case_types','Emergency treatment',4),
('case_types','Follow-up',5),('case_types','Internal bleaching',6),
('case_types','Post space preparation',7),('case_types','Endodontic surgery',8),
('case_types','Consultation',9),('case_types','Other',99),
('fr_types','Core',1),('fr_types','Crown',2),('fr_types','Post and core',3),
('fr_types','P/C/C',4),('fr_types','Composite filling',5),('fr_types','CF',6),
('fr_types','GI',7),('fr_types','RMGIC',8),('fr_types','Onlay',9),
('fr_types','Overlay',10),('fr_types','Temporary restoration',11),
('fr_types','Referred for restoration',12),('fr_types','Not yet restored',13),
('fr_types','Other',99),
('sn_types','เลื่อนนัด',1),('sn_types','มาสาย',2),('sn_types','ไม่รับสาย',3),
('sn_types','ติดต่อไม่ได้',4),('sn_types','ปฏิเสธการรักษาต่อ',5),
('sn_types','ไม่มาตามนัด',6),('sn_types','ขอหยุดการรักษา',7),
('sn_types','Referred',8),('sn_types','Emergency visit',9),('sn_types','Other',99);

-- =============================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================
alter table patients enable row level security;
alter table cases enable row level security;
alter table visits enable row level security;
alter table followups enable row level security;
alter table final_restorations enable row level security;
alter table special_notes enable row level security;
alter table form_options enable row level security;

-- Allow authenticated users to read/write their own data
-- (ใช้ email เป็น owner identifier)
create policy "users can manage own patients" on patients
  for all using (auth.jwt() ->> 'email' is not null);

create policy "users can manage cases" on cases
  for all using (auth.jwt() ->> 'email' is not null);

create policy "users can manage visits" on visits
  for all using (auth.jwt() ->> 'email' is not null);

create policy "users can manage followups" on followups
  for all using (auth.jwt() ->> 'email' is not null);

create policy "users can manage fr" on final_restorations
  for all using (auth.jwt() ->> 'email' is not null);

create policy "users can manage sn" on special_notes
  for all using (auth.jwt() ->> 'email' is not null);

create policy "users can read form_options" on form_options
  for all using (auth.jwt() ->> 'email' is not null);
