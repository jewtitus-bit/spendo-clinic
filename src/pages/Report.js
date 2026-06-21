import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { exportExcel, exportPDF, exportCaseList } from '../lib/export'

export default function Report() {
  const { displayName, isAdmin } = useAuth()
  const [data, setData] = useState({ cases: [], patients: [], visits: [], followups: [], finalRest: [] })
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchAll() }, [])

  async function fetchAll() {
    const [{ data: c }, { data: p }, { data: v }, { data: fu }, { data: fr }] = await Promise.all([
      supabase.from('cases').select('*'),
      supabase.from('patients').select('*'),
      supabase.from('visits').select('*'),
      supabase.from('followups').select('*'),
      supabase.from('final_restorations').select('*'),
    ])
    setData({ cases: c || [], patients: p || [], visits: v || [], followups: fu || [], finalRest: fr || [] })
    setLoading(false)
  }

  const myC = isAdmin ? data.cases : data.cases.filter(c => c.owner === displayName)
  const myV = isAdmin ? data.visits : data.visits.filter(v => {
    const c = data.cases.find(c => c.id === v.case_id)
    return c && c.owner === displayName
  })
  const myP = isAdmin ? data.patients : data.patients.filter(p => p.owner === displayName)

  const procCount = {}
  myV.forEach(v => { procCount[v.procedure] = (procCount[v.procedure] || 0) + 1 })
  const toothCount = {}
  myC.forEach(c => { toothCount[c.tooth] = (toothCount[c.tooth] || 0) + 1 })

  const filtered = { ...data, cases: myC, patients: myP, visits: myV }

  if (loading) return <div className="loading">กำลังโหลด...</div>

  return (
    <div>
      <h2>Report</h2>
      <div className="stat-grid">
        <div className="stat-card"><div className="stat-num">{myP.length}</div><div className="stat-lbl">ผู้ป่วย</div></div>
        <div className="stat-card"><div className="stat-num">{myC.length}</div><div className="stat-lbl">Cases</div></div>
        <div className="stat-card"><div className="stat-num">{myV.length}</div><div className="stat-lbl">Visits</div></div>
      </div>
      <div className="stat-grid">
        <div className="stat-card"><div className="stat-num" style={{ color: '#E8A33D' }}>{myC.filter(c => c.status === 'active').length}</div><div className="stat-lbl">Active</div></div>
        <div className="stat-card"><div className="stat-num" style={{ color: '#2BB6A3' }}>{myC.filter(c => c.status === 'completed').length}</div><div className="stat-lbl">Completed</div></div>
        <div className="stat-card"><div className="stat-num" style={{ color: '#EE6C5A' }}>{myC.filter(c => c.status === 'completed' && c.fr_status !== 'done').length}</div><div className="stat-lbl">FR Pending</div></div>
      </div>

      <div className="export-row">
        <button className="btn-primary btn-sm" onClick={() => exportCaseList(filtered, displayName)}>📋 Case List (ฟอร์มเต็ม)</button>
        <button className="btn-excel btn-sm" onClick={() => exportExcel('cases', filtered, displayName)}>📥 Excel Cases</button>
        <button className="btn-excel btn-sm" onClick={() => exportExcel('visits', filtered, displayName)}>📥 Excel Visits</button>
        <button className="btn-excel btn-sm" onClick={() => exportExcel('followups', filtered, displayName)}>📥 Excel F/U</button>
        <button className="btn-excel btn-sm" onClick={() => exportExcel('all', filtered, displayName)}>📥 Excel All</button>
        <button className="btn-pdf btn-sm" onClick={() => exportPDF('cases', filtered, displayName)}>🖨 PDF Cases</button>
        <button className="btn-pdf btn-sm" onClick={() => exportPDF('visits', filtered, displayName)}>🖨 PDF Visits</button>
      </div>

      <div className="row2">
        <div className="card" style={{ flex: 1 }}>
          <h3>Top Procedures</h3>
          <table className="admin-table">
            <thead><tr><th>Procedure</th><th>Count</th></tr></thead>
            <tbody>
              {Object.entries(procCount).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => (
                <tr key={k}><td>{k}</td><td><b>{v}</b></td></tr>
              ))}
              {Object.keys(procCount).length === 0 && <tr><td colSpan={2} style={{ color: '#7A82A0' }}>ยังไม่มีข้อมูล</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="card" style={{ flex: 1 }}>
          <h3>Top Treated Teeth</h3>
          <table className="admin-table">
            <thead><tr><th>ซี่</th><th>Count</th></tr></thead>
            <tbody>
              {Object.entries(toothCount).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => (
                <tr key={k}><td>ซี่ {k}</td><td><b>{v}</b></td></tr>
              ))}
              {Object.keys(toothCount).length === 0 && <tr><td colSpan={2} style={{ color: '#7A82A0' }}>ยังไม่มีข้อมูล</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
