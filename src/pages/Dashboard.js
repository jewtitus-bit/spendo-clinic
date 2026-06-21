import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'

export default function Dashboard() {
  const { displayName, signOut, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [cases, setCases] = useState([])
  const [patients, setPatients] = useState([])
  const [visits, setVisits] = useState([])
  const [followups, setFollowups] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    const [{ data: c }, { data: p }, { data: v }, { data: fu }] = await Promise.all([
      supabase.from('cases').select('*').order('created_at', { ascending: false }),
      supabase.from('patients').select('*'),
      supabase.from('visits').select('id, case_id, owner'),
      supabase.from('followups').select('id, case_id'),
    ])
    setCases(c || [])
    setPatients(p || [])
    setVisits(v || [])
    setFollowups(fu || [])
    setLoading(false)
  }

  const myC = isAdmin ? cases : cases.filter(c => c.owner === displayName)
  const myP = isAdmin ? patients : patients.filter(p => p.owner === displayName)
  const myV = isAdmin ? visits : visits.filter(v => v.owner === displayName)
  const active = myC.filter(c => c.status === 'active').length
  const completed = myC.filter(c => c.status === 'completed').length
  const frPending = myC.filter(c => c.status === 'completed' && c.fr_status !== 'done').length

  const searchResults = search.trim()
    ? patients.filter(p => {
        const q = search.trim().toLowerCase()
        return p.hn.toLowerCase().includes(q) || (p.name || '').toLowerCase().includes(q)
      })
    : []

  const recent = myC.slice(0, 8)

  if (loading) return <div className="loading">กำลังโหลด...</div>

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 500 }}>สวัสดี, {displayName} 👋</div>
          <div style={{ fontSize: 13, color: '#7A82A0' }}>SP ENDO CLINIC ZX</div>
        </div>
        <button onClick={signOut} style={{ fontSize: 13 }}>ออกจากระบบ</button>
      </div>

      <div className="stat-grid">
        <div className="stat-card"><div className="stat-num">{myP.length}</div><div className="stat-lbl">ผู้ป่วย</div></div>
        <div className="stat-card"><div className="stat-num">{myC.length}</div><div className="stat-lbl">Tooth Cases</div></div>
        <div className="stat-card"><div className="stat-num">{myV.length}</div><div className="stat-lbl">Visits</div></div>
      </div>
      <div className="stat-grid">
        <div className="stat-card"><div className="stat-num" style={{ color: '#E8A33D' }}>{active}</div><div className="stat-lbl">Active</div></div>
        <div className="stat-card"><div className="stat-num" style={{ color: '#2BB6A3' }}>{completed}</div><div className="stat-lbl">Completed</div></div>
        <div className="stat-card"><div className="stat-num" style={{ color: '#EE6C5A' }}>{frPending}</div><div className="stat-lbl">Pending FR</div></div>
      </div>

      {isAdmin && (
        <>
          <div className="divider" />
          <h3>By User</h3>
          <div className="stat-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div className="stat-card"><div className="stat-num">{cases.filter(c => c.owner === 'Jew').length}</div><div className="stat-lbl">Jew's Cases</div></div>
            <div className="stat-card"><div className="stat-num">{cases.filter(c => c.owner === 'Parn').length}</div><div className="stat-lbl">Parn's Cases</div></div>
          </div>
        </>
      )}

      <div className="section-header" style={{ marginTop: '.5rem' }}>
        <h3 style={{ margin: 0 }}>เคสล่าสุด</h3>
        <button className="btn-primary btn-sm" onClick={() => navigate('/patient/new')}>+ ผู้ป่วยใหม่</button>
      </div>

      <div className="search-bar">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="ค้นหา HN หรือชื่อ (พิมพ์เพื่อค้นหา)..." />
      </div>

      {searchResults.length > 0 && (
        <div style={{ marginBottom: '1rem' }}>
          {searchResults.map(p => (
            <div key={p.hn} className="case-row clickable" onClick={() => { setSearch(''); navigate(`/patient/${p.hn}`) }}>
              <div>
                <span style={{ fontWeight: 500 }}>{p.name}</span>
                <span style={{ color: '#7A82A0', fontSize: 13, marginLeft: 8 }}>HN: {p.hn}</span>
                {p.age && <span style={{ color: '#7A82A0', fontSize: 13 }}> · {p.age}ปี {p.sex || ''}</span>}
              </div>
              <span>›</span>
            </div>
          ))}
        </div>
      )}

      <div className="legend">
        <span className="legend-dot" style={{ background: '#E8A33D' }} /> Active
        <span className="legend-dot" style={{ background: '#2BB6A3', marginLeft: 8 }} /> Completed
      </div>

      {recent.map(c => {
        const p = patients.find(pt => pt.hn === c.hn) || {}
        const vn = visits.filter(v => v.case_id === c.id).length
        const recallNeeded = c.status === 'completed' && !followups.some(f => f.case_id === c.id)
        return <CaseRow key={c.id} c={c} p={p} vn={vn} recallNeeded={recallNeeded} navigate={navigate} displayName={displayName} isAdmin={isAdmin} onRefresh={fetchData} />
      })}

      {recent.length === 0 && (
        <div style={{ color: '#7A82A0', fontSize: 13, textAlign: 'center', padding: '1.5rem' }}>
          ยังไม่มีเคส — กด "ผู้ป่วยใหม่" เพื่อเริ่มต้น
        </div>
      )}
    </div>
  )
}

export function CaseRow({ c, p, vn, recallNeeded, navigate, displayName, isAdmin, onRefresh }) {
  const statusClass = c.status === 'active' ? 'active' : 'completed'
  const canEdit = isAdmin || c.owner === displayName

  const handleDelete = async (e) => {
    e.stopPropagation()
    if (!window.confirm(`ลบเคส Tooth ${c.tooth}? ข้อมูลทั้งหมดจะหายถาวร`)) return
    await supabase.from('cases').delete().eq('id', c.id)
    onRefresh && onRefresh()
  }

  return (
    <div className={`case-row ${statusClass}`}>
      <div className="clickable" style={{ flex: 1, minWidth: 0 }} onClick={() => navigate(`/case/${c.id}`)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 500, fontSize: 14 }}>ซี่ {c.tooth}</span>
          <span style={{ color: '#7A82A0', fontSize: 13 }}>{p.name || c.hn}</span>
          <span className="hn-chip">HN {c.hn}</span>
          <span className={`badge ${c.status === 'active' ? 'b-amber' : 'b-teal'}`}>{c.status === 'active' ? 'Active' : 'Completed'}</span>
        </div>
        <div className="tag-row">
          <span className="badge b-gray">{c.type}</span>
          <span className="badge b-gray">{vn} visit{vn !== 1 ? 's' : ''}</span>
          {c.fr_status === 'done' && <span className="badge b-teal">FR ✓</span>}
          {recallNeeded && <span className="badge b-coral">⏰ ยังไม่ recall</span>}
          <span style={{ fontSize: 11, color: '#7A82A0' }}>{c.owner}</span>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 5, flexShrink: 0, marginLeft: 8 }}>
        {canEdit && <button className="btn-edit btn-sm" onClick={e => { e.stopPropagation(); navigate(`/case/${c.id}?edit=1`) }}>✏️</button>}
        {isAdmin && <button className="btn-del btn-sm" onClick={handleDelete}>🗑</button>}
      </div>
    </div>
  )
}
