-- =============================================
-- SP ENDO CLINIC ZX — Security Update (RLS by owner)
-- รันใน Supabase SQL Editor ทับของเดิมได้เลย
-- ผล: Jew เห็นเฉพาะข้อมูล Jew, Parn เห็นเฉพาะ Parn, admin เห็นทั้งหมด
-- =============================================

-- helper: ดึง display name จาก email (jew@spendo.com -> Jew)
create or replace function current_owner()
returns text language sql stable as $$
  select initcap(split_part(auth.jwt() ->> 'email', '@', 1))
$$;

create or replace function is_admin()
returns boolean language sql stable as $$
  select coalesce(position('admin' in (auth.jwt() ->> 'email')) > 0, false)
$$;

-- ลบ policy เดิมทั้งหมดก่อน
drop policy if exists "users can manage own patients" on patients;
drop policy if exists "users can manage cases" on cases;
drop policy if exists "users can manage visits" on visits;
drop policy if exists "users can manage followups" on followups;
drop policy if exists "users can manage fr" on final_restorations;
drop policy if exists "users can manage sn" on special_notes;
drop policy if exists "users can read form_options" on form_options;

-- PATIENTS: เจ้าของหรือ admin
create policy "patients_owner" on patients
  for all using (is_admin() or owner = current_owner())
  with check (is_admin() or owner = current_owner());

-- CASES
create policy "cases_owner" on cases
  for all using (is_admin() or owner = current_owner())
  with check (is_admin() or owner = current_owner());

-- VISITS
create policy "visits_owner" on visits
  for all using (is_admin() or owner = current_owner())
  with check (is_admin() or owner = current_owner());

-- FOLLOWUPS
create policy "followups_owner" on followups
  for all using (is_admin() or owner = current_owner())
  with check (is_admin() or owner = current_owner());

-- FINAL RESTORATIONS
create policy "fr_owner" on final_restorations
  for all using (is_admin() or owner = current_owner())
  with check (is_admin() or owner = current_owner());

-- SPECIAL NOTES
create policy "sn_owner" on special_notes
  for all using (is_admin() or owner = current_owner())
  with check (is_admin() or owner = current_owner());

-- FORM OPTIONS: ทุกคน login อ่านได้, เฉพาะ admin แก้ได้
create policy "form_options_read" on form_options
  for select using (auth.jwt() ->> 'email' is not null);

create policy "form_options_admin_write" on form_options
  for insert with check (is_admin());

create policy "form_options_admin_update" on form_options
  for update using (is_admin());

create policy "form_options_admin_delete" on form_options
  for delete using (is_admin());
