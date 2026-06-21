import * as XLSX from 'xlsx'

export function exportExcel(type, data, userName) {
  const wb = XLSX.utils.book_new()
  const now = new Date().toISOString().slice(0, 10)

  if (type === 'cases' || type === 'all') {
    const rows = [['HN', 'ชื่อ', 'นามสกุล', 'อายุ', 'เพศ', 'ซี่ฟัน', 'Case Type', 'Diagnosis', 'Status', 'FR Status', 'Owner', 'วันที่เริ่ม', 'วันที่จบ']]
    data.cases.forEach(c => {
      const p = data.patients.find(p => p.hn === c.hn) || {}
      rows.push([c.hn, p.name || '', p.lastname || '', p.age || '', p.sex || '', c.tooth, c.type, c.diagnosis || '', c.status, c.fr_status || 'pending', c.owner, c.start_date || '', c.completion_date || ''])
    })
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Cases')
  }

  if (type === 'visits' || type === 'all') {
    const rows = [['HN', 'ชื่อผู้ป่วย', 'ซี่ฟัน', 'Visit No', 'วันที่', 'Procedure', 'Percussion', 'Palpation', 'EPT', 'Cold test', 'รายละเอียด', 'Material', 'Next Plan', 'Special Note', 'Owner']]
    data.visits.forEach(v => {
      const c = data.cases.find(c => c.id === v.case_id) || {}
      const p = data.patients.find(p => p.hn === c.hn) || {}
      rows.push([c.hn || '', p.name || '', c.tooth || '', v.visit_no, v.date, v.procedure, v.percussion || '', v.palpation || '', v.ept || '', v.cold_test || '', v.detail || '', v.material || '', v.next_plan || '', v.special_note || '', v.owner])
    })
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Visits')
  }

  if (type === 'followups' || type === 'all') {
    const rows = [['HN', 'ชื่อผู้ป่วย', 'ซี่ฟัน', 'ครั้งที่', 'วันที่', 'อาการ', 'Percussion', 'Palpation', 'EPT', 'Cold test', 'Radiographic', 'Next F/U', 'Note']]
    data.followups.forEach(f => {
      const c = data.cases.find(c => c.id === f.case_id) || {}
      const p = data.patients.find(p => p.hn === c.hn) || {}
      rows.push([c.hn || '', p.name || '', c.tooth || '', f.round, f.date, f.symptom || '', f.percussion || '', f.palpation || '', f.ept || '', f.cold_test || '', f.xray || '', f.next_date || '', f.note || ''])
    })
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Follow-Ups')
  }

  if (type === 'fr' || type === 'all') {
    const rows = [['HN', 'ชื่อผู้ป่วย', 'ซี่ฟัน', 'วันที่', 'Restoration Type', 'Material', 'Provider', 'Note']]
    data.finalRest.forEach(f => {
      const c = data.cases.find(c => c.id === f.case_id) || {}
      const p = data.patients.find(p => p.hn === c.hn) || {}
      rows.push([c.hn || '', p.name || '', c.tooth || '', f.date, f.type, f.material || '', f.provider || '', f.note || ''])
    })
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Final Restorations')
  }

  XLSX.writeFile(wb, `SP_Endo_${type}_${now}.xlsx`)
}

export function exportPDF(type, data, userName) {
  const now = new Date().toLocaleDateString('th-TH')
  const { cases, patients, visits } = data
  let content = ''

  const tableStyle = 'width:100%;border-collapse:collapse;font-size:12px'
  const thStyle = 'padding:6px 8px;text-align:left;border:1px solid #ddd;background:#f0f0f0'
  const tdStyle = (bg) => `padding:5px 8px;border:1px solid #ddd;background:${bg}`

  if (type === 'cases') {
    const active = cases.filter(c => c.status === 'active').length
    const completed = cases.filter(c => c.status === 'completed').length
    const frPending = cases.filter(c => c.fr_status !== 'done').length
    content = `
      <h1 style="font-size:20px;margin-bottom:4px">SP ENDO CLINIC ZX</h1>
      <h2 style="font-size:14px;color:#555;font-weight:normal;margin-bottom:16px">Case Report — ${userName} — ${now}</h2>
      <div style="display:flex;gap:16px;margin-bottom:16px;flex-wrap:wrap">
        <div style="text-align:center;padding:10px 18px;border:1px solid #ccc;border-radius:8px"><div style="font-size:22px;font-weight:700;color:#1D9E75">${cases.length}</div><div style="font-size:11px;color:#666">Total Cases</div></div>
        <div style="text-align:center;padding:10px 18px;border:1px solid #ccc;border-radius:8px"><div style="font-size:22px;font-weight:700;color:#E8A038">${active}</div><div style="font-size:11px;color:#666">Active</div></div>
        <div style="text-align:center;padding:10px 18px;border:1px solid #ccc;border-radius:8px"><div style="font-size:22px;font-weight:700;color:#1D9E75">${completed}</div><div style="font-size:11px;color:#666">Completed</div></div>
        <div style="text-align:center;padding:10px 18px;border:1px solid #ccc;border-radius:8px"><div style="font-size:22px;font-weight:700;color:#C0392B">${frPending}</div><div style="font-size:11px;color:#666">FR Pending</div></div>
      </div>
      <table style="${tableStyle}">
        <thead><tr>${['HN','ชื่อผู้ป่วย','ซี่','Case Type','Diagnosis','Status','FR','Owner','วันที่เริ่ม'].map(h=>`<th style="${thStyle}">${h}</th>`).join('')}</tr></thead>
        <tbody>${cases.map(c => {
          const p = patients.find(p => p.hn === c.hn) || {}
          const bg = c.status === 'active' ? '#FFFBF4' : '#F5FBF8'
          return `<tr>
            <td style="${tdStyle(bg)}">${c.hn}</td>
            <td style="${tdStyle(bg)}">${p.name || ''}</td>
            <td style="${tdStyle(bg)}">${c.tooth}</td>
            <td style="${tdStyle(bg)}">${c.type}</td>
            <td style="${tdStyle(bg)}">${c.diagnosis || ''}</td>
            <td style="${tdStyle(bg)};color:${c.status==='active'?'#854F0B':'#0F6E56'};font-weight:500">${c.status}</td>
            <td style="${tdStyle(bg)};color:${c.fr_status==='done'?'#0F6E56':'#993C1D'}">${c.fr_status==='done'?'✓ Done':'Pending'}</td>
            <td style="${tdStyle(bg)}">${c.owner}</td>
            <td style="${tdStyle(bg)}">${c.start_date || ''}</td>
          </tr>`
        }).join('')}</tbody>
      </table>`
  }

  if (type === 'visits') {
    content = `
      <h1 style="font-size:20px;margin-bottom:4px">SP ENDO CLINIC ZX</h1>
      <h2 style="font-size:14px;color:#555;font-weight:normal;margin-bottom:16px">Visit Report — ${userName} — ${now}</h2>
      <table style="${tableStyle}">
        <thead><tr>${['HN','ชื่อผู้ป่วย','ซี่','Visit','วันที่','Procedure','รายละเอียด','Material','Next Plan'].map(h=>`<th style="${thStyle}">${h}</th>`).join('')}</tr></thead>
        <tbody>${visits.map(v => {
          const c = cases.find(c => c.id === v.case_id) || {}
          const p = patients.find(p => p.hn === c.hn) || {}
          return `<tr>
            <td style="${tdStyle('#fff')}">${c.hn||''}</td><td style="${tdStyle('#fff')}">${p.name||''}</td>
            <td style="${tdStyle('#fff')}">${c.tooth||''}</td><td style="${tdStyle('#fff')}">${v.visit_no}</td>
            <td style="${tdStyle('#fff')}">${v.date}</td><td style="${tdStyle('#fff')}">${v.procedure}</td>
            <td style="${tdStyle('#fff')}">${v.detail||''}</td><td style="${tdStyle('#fff')}">${v.material||''}</td>
            <td style="${tdStyle('#fff')}">${v.next_plan||''}</td>
          </tr>`
        }).join('')}</tbody>
      </table>`
  }

  const win = window.open('', '_blank')
  win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>SP Endo Report</title>
    <style>body{font-family:Arial,sans-serif;padding:24px;color:#222}@media print{body{padding:12px}}</style></head>
    <body>${content}<script>window.onload=()=>{window.print()}<\/script></body></html>`)
  win.document.close()
}

// ===== CASE LIST EXPORT (ตามฟอร์มกระดาษ) =====
// คอลัมน์: No. | HN | Name | Lastname | Tooth | Charting | FRC | F/U 1..N | Procedure | Subcategory
export function exportCaseList(data, userName) {
  const { cases, patients, visits, followups } = data
  const SURGERY_TYPES = ['Endodontic surgery']
  const CHARTING_PROCS = ['Charting', 'Examination', 'Diagnosis']
  const FRC_PROCS = ['FRC', 'Obturation']

  // เรียงเคสตาม created_at (เก่า→ใหม่) เพื่อให้ No. เรียงตามลำดับการสร้าง
  const sorted = [...cases].sort((a, b) => new Date(a.created_at) - new Date(b.created_at))

  // หาจำนวน F/U มากสุด เพื่อสร้างคอลัมน์ F/U 1..N
  let maxFU = 0
  sorted.forEach(c => {
    const n = followups.filter(f => f.case_id === c.id).length
    if (n > maxFU) maxFU = n
  })
  if (maxFU === 0) maxFU = 1 // อย่างน้อยมี 1 คอลัมน์

  // header
  const fuHeaders = Array.from({ length: maxFU }, (_, i) => `F/U ${i + 1}`)
  const header = ['No.', 'HN', 'Name', 'Lastname', 'Tooth', 'Charting', 'FRC', ...fuHeaders, 'Procedure', 'Subcategory']
  const rows = [header]

  sorted.forEach((c, idx) => {
    const p = patients.find(pt => pt.hn === c.hn) || {}
    const caseVisits = visits.filter(v => v.case_id === c.id)
    const caseFU = followups.filter(f => f.case_id === c.id).sort((a, b) => new Date(a.date) - new Date(b.date))

    // หาวันที่ charting (visit แรกที่เป็น diagnostic) และ FRC/obturation
    const chartingVisit = caseVisits.find(v => CHARTING_PROCS.includes(v.procedure))
    const frcVisit = caseVisits.find(v => FRC_PROCS.includes(v.procedure))

    // Procedure: S-RCT ถ้าเป็น surgery, ไม่งั้น NS-RCT
    const procedure = SURGERY_TYPES.includes(c.type) ? 'S-RCT' : 'NS-RCT'

    const fuDates = Array.from({ length: maxFU }, (_, i) => caseFU[i] ? caseFU[i].date : '')

    rows.push([
      idx + 1,
      c.hn,
      p.name || '',
      p.lastname || '',
      c.tooth,
      chartingVisit ? chartingVisit.date : '',
      frcVisit ? frcVisit.date : '',
      ...fuDates,
      procedure,
      c.type  // Subcategory
    ])
  })

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet(rows)
  // ตั้งความกว้างคอลัมน์
  ws['!cols'] = [
    { wch: 5 }, { wch: 12 }, { wch: 14 }, { wch: 14 }, { wch: 6 },
    { wch: 11 }, { wch: 11 },
    ...Array.from({ length: maxFU }, () => ({ wch: 11 })),
    { wch: 12 }, { wch: 20 }
  ]
  XLSX.utils.book_append_sheet(wb, ws, 'Case List')
  const now = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(wb, `SP_Endo_CaseList_${now}.xlsx`)
}
