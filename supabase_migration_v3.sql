-- =============================================
-- SP ENDO CLINIC ZX — Migration v3
-- รันใน Supabase SQL Editor (ปลอดภัย รันซ้ำได้)
-- เพิ่ม column ใหม่สำหรับ clinical findings, EPT/cold test, special note ใน visit
-- =============================================

-- VISITS: เพิ่ม clinical findings (สำหรับ charting/diagnostic visit) + special note
alter table visits add column if not exists percussion text;
alter table visits add column if not exists palpation text;
alter table visits add column if not exists ept text;          -- response / non-response
alter table visits add column if not exists cold_test text;    -- response / non-response
alter table visits add column if not exists special_note text; -- หมายเหตุพิเศษของ visit นั้น

-- FOLLOWUPS: เพิ่ม EPT, cold test
alter table followups add column if not exists ept text;
alter table followups add column if not exists cold_test text;

-- CASES: เพิ่ม completion_date (วันที่จบเคส = วัน obturation)
alter table cases add column if not exists completion_date date;

-- เสร็จแล้ว — ไม่มี output ถือว่าสำเร็จ
