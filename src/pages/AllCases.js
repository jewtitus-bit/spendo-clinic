import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { CaseRow } from './Dashboard'
import { exportExcel, exportPDF } from '../lib/export'

export default function AllCases() {
  const navigate = useNavigate()
  const { displayName, isAdmin } = useAuth()
  const [cases, setCases] = useState([])
  const [patients, setPatients] = useState([])
  const [visits, setVisits] = useState([])
  const [followups, setFollowups] = useState([])
  const [filterUser, setFilterUser] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    const [{ data: c }, { data: p }, { data: v }, { data: fu }] = await Promise.all([
      supabase.from('cases').select('*').order('created_at', { ascending: false }),
      supabase.from('patients').select('*'),
      supabase.from('visits').select('id, case_id'),
      supabase.from('followups').select('id, case_id'),
    ])
    setCases(c || [])
    setPatients(p || [])
    setVisits(v || [])
    setFollowups(fu || [])
    setLoading(false)
  }

  let filtered = isAdmin ? cases : cases.filter(c => c.owner === displayName)
  if (filterUser !== 'all') filtered = filtered.filter(c => c.owner === filterUser)
  if (filterStatus === 'active') filtered = filtered.filter(c => c.status === 'active')
  else if (filterStatus === 'completed') filtered = filtered.filter(c => c.status === 'completed')
  else if (filterStatus === 'fr_pending') filtered = filtered.filter(c => c.status === 'completed' && c.fr_status !== 'done')
  if (search.trim()) {
    const q = search.toLowerCase()
    filtered = filtered.filter(c => {
      const p = patients.find(p => p.hn === c.hn) || {}
      return c.hn.toLowerCase().includes(q) || (p.name || '').toLowerCase().includes(q) || String(c.tooth).includes(q)
    })
  }

  const handleExport = (type) => {
    const allVisits = []
    supabase.from('visits').select('*').then(({ data }) => {
      exportExcel(type, { cases: filtered, patients, visits: data || [], followups: [], finalRest: [] }, displayName)
    })
  }

  const handlePDF = () => {
    supabase.from('visits').select('*').then(({ data }) => {
      exportPDF('cases', { cases: filtered, patients, visits: data || [] }, displayName)
    })
  }

  if (loading) return <div className="loading">กำลังโหลด...</div>

  return (
    <div>
      <h2>All Cases <span className="badge b-gray">{filtered.length}</span></h2>

      <div className="filter-bar">
        {isAdmin && (
          <select value={filterUser} onChange={e => setFilterUser(e.target.value)}>
            <option value="all">All Users</option>
            <option value="Jew">Jew</option>
            <option value="Parn">Parn</option>
          </select>
        )}
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="fr_pending">FR Pending</option>
        </select>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="HN / ชื่อ / ซี่..." />
      </div>

      <div className="export-row">
        <button className="btn-excel btn-sm" onClick={() => handleExport('cases')}>📥 Excel Cases</button>
        <button className="btn-excel btn-sm" onClick={() => handleExport('visits')}>📥 Excel Visits</button>
        <button className="btn-excel btn-sm" onClick={() => handleExport('all')}>📥 Excel All</button>
        <button className="btn-pdf btn-sm" onClick={handlePDF}>🖨 PDF</button>
      </div>

      <div className="legend">
        <span className="legend-dot" style={{ background: '#E8A33D' }} /> Active
        <span className="legend-dot" style={{ background: '#2BB6A3', marginLeft: 8 }} /> Completed
      </div>

      {filtered.length === 0
        ? <div style={{ color: '#7A82A0', fontSize: 13, textAlign: 'center', padding: '2rem' }}>ไม่พบข้อมูล</div>
        : filtered.map(c => (
          <CaseRow key={c.id} c={c} p={patients.find(p => p.hn === c.hn) || {}}
            vn={visits.filter(v => v.case_id === c.id).length}
            recallNeeded={c.status === 'completed' && !followups.some(f => f.case_id === c.id)}
            navigate={navigate} displayName={displayName} isAdmin={isAdmin} onRefresh={fetchData} />
        ))
      }
    </div>
  )
}
