-- =============================================
-- SP ENDO CLINIC ZX — Migration v4
-- รันใน Supabase SQL Editor (ปลอดภัย รันซ้ำได้)
-- เพิ่ม column lastname แยกจาก name
-- =============================================

alter table patients add column if not exists lastname text;

-- เสร็จแล้ว — ไม่มี output ถือว่าสำเร็จ
-- ข้อมูลเก่า: ชื่อเดิมจะอยู่ในช่อง name, lastname ว่าง (มาแก้แยกทีหลังได้)
