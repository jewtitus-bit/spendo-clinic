// แปลงวันที่ให้แสดงเป็น ค.ศ. แบบ readable (เช่น 14 Jun 2026)
// บังคับ locale en-GB เพื่อกัน browser แสดง พ.ศ. อัตโนมัติ
export function formatDate(dateStr) {
  if (!dateStr) return ''
  try {
    const d = new Date(dateStr)
    if (isNaN(d)) return dateStr
    return d.toLocaleDateString('en-GB', {
      day: 'numeric', month: 'short', year: 'numeric', calendar: 'gregory'
    })
  } catch {
    return dateStr
  }
}

export function today() {
  return new Date().toISOString().slice(0, 10)
}
