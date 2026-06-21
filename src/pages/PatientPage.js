import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { CaseRow } from './Dashboard'
import { today } from '../lib/dateUtil'

const UPPER = [18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28]
const LOWER = [48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38]

export default function PatientPage() {
  const { hn } = useParams()
  const isNew = hn === 'new'
  const navigate = useNavigate()
  const { displayName, isAdmin } = useAuth()

  const [patient, setPatient] = useState({ hn: '', name: '', lastname: '', age: '', sex: '', phone: '', note: '' })
  const [cases, setCases] = useState([])
  const [visits, setVisits] = useState([])
  const [followups, setFollowups] = useState([])
  const [caseTypes, setCaseTypes] = useState([])
  const [editing, setEditing] = useState(isNew)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(!isNew)
  const [newCase, setNewCase] = useState(null)

  useEffect(() => {
    if (!isNew) fetchData()
    fetchCaseTypes()
  }, [hn])

  async function fetchCaseTypes() {
    const { data } = await supabase.from('form_options').select('value').eq('group_name', 'case_types').eq('active', true).order('display_order')
    setCaseTypes((data || []).map(d => d.value))
  }

  async function fetchData() {
    setLoading(true)
    const [{ data: p }, { data: c }, { data: v }] = await Promise.all([
      supabase.from('patients').select('*').eq('hn', hn).maybeSingle(),
      supabase.from('cases').select('*').eq('hn', hn).order('created_at'),
      supabase.from('visits').select('id, case_id'),
    ])
    if (p) setPatient(p)
    setCases(c || [])
    setVisits(v || [])
    const { data: fu } = await supabase.from('followups').select('id, case_id')
    setFollowups(fu || [])
    setLoading(false)
  }

  async function savePatient() {
    if (!patient.hn.trim() || !patient.name.trim()) { setError('กรุณากรอก HN และชื่อ'); return }
    setSaving(true); setError('')
    if (isNew) {
      const { error: err } = await supabase.from('patients').insert({ ...patient, owner: displayName })
      if (err) { setError(err.message.includes('duplicate') || err.message.includes('unique') ? 'HN นี้มีอยู่แล้วในระบบ' : err.message); setSaving(false); return }
      navigate(`/patient/${patient.hn}`)
    } else {
      await supabase.from('patients').update({
        name: patient.name, lastname: patient.lastname, age: patient.age, sex: patient.sex, phone: patient.phone, note: patient.note, updated_at: new Date()
      }).eq('hn', hn)
      setOk('แก้ไขข้อมูลผู้ป่วยเรียบร้อย'); setEditing(false); fetchData()
    }
    setSaving(false)
  }

  const canEdit = isAdmin || patient.owner === displayName

  async function deletePatient() {
    if (!window.confirm(`ลบผู้ป่วย ${patient.name} (HN ${hn}) และเคสทั้งหมด? ข้อมูลจะหายถาวร`)) return
    // ลบ cases ของผู้ป่วยนี้ก่อน (visits/fu/fr/notes จะ cascade ตาม)
    await supabase.from('cases').delete().eq('hn', hn)
    await supabase.from('patients').delete().eq('hn', hn)
    navigate('/')
  }

  const handleToothClick = (tooth) => {
    const existing = cases.find(c => String(c.tooth) === String(tooth))
    if (existing) { navigate(`/case/${existing.id}`); return }
    if (!canEdit) { setError('คุณไม่มีสิทธิ์เพิ่มเคสให้ผู้ป่วยรายนี้'); return }
    setNewCase({ tooth: String(tooth), type: caseTypes[0] || 'Primary RCT', diagnosis: '', start_date: today(), status: 'active', note: '' })
  }

  async function saveNewCase() {
    if (!newCase.tooth.trim()) { setError('กรุณากรอกเลขซี่ฟัน'); return }
    setSaving(true); setError('')
    const dup = cases.find(c => String(c.tooth) === String(newCase.tooth))
    if (dup) { setSaving(false); setNewCase(null); navigate(`/case/${dup.id}`); return }
    const { data, error: err } = await supabase.from('cases').insert({
      hn: patient.hn, tooth: newCase.tooth.trim(), type: newCase.type, diagnosis: newCase.diagnosis,
      start_date: newCase.start_date, status: newCase.status, note: newCase.note, fr_status: 'pending', owner: displayName
    }).select().single()
    setSaving(false)
    if (err) { setError(err.message); return }
    if (data) navigate(`/case/${data.id}`)
  }

  if (loading) return <div className="loading">กำลังโหลด...</div>

  return (
    <div>
      <button className="back-btn" onClick={() => navigate(isNew ? '/' : '/cases')}>← กลับ</button>
      {error && <div className="alert alert-err">{error}</div>}
      {ok && <div className="alert alert-ok">{ok}</div>}

      <div className="card" style={{ marginBottom: '1rem' }}>
        {editing ? (
          <>
            <h2>{isNew ? 'เพิ่มผู้ป่วยใหม่' : 'แก้ไขข้อมูลผู้ป่วย'}</h2>
            <div className="row2">
              <div className="field"><label className="label">HN *</label>
                <input value={patient.hn} onChange={e => setPatient({ ...patient, hn: e.target.value })} disabled={!isNew} placeholder="590007234" /></div>
              <div className="field"><label className="label">ชื่อ *</label>
                <input value={patient.name} onChange={e => setPatient({ ...patient, name: e.target.value })} placeholder="สมชาย" /></div>
              <div className="field"><label className="label">นามสกุล</label>
                <input value={patient.lastname || ''} onChange={e => setPatient({ ...patient, lastname: e.target.value })} placeholder="ใจดี" /></div>
            </div>
            <div className="row2">
              <div className="field"><label className="label">อายุ</label><input type="number" value={patient.age} onChange={e => setPatient({ ...patient, age: e.target.value })} /></div>
              <div className="field"><label className="label">เพศ</label>
                <select value={patient.sex} onChange={e => setPatient({ ...patient, sex: e.target.value })}>
                  <option value="">--</option><option>ชาย</option><option>หญิง</option><option>ไม่ระบุ</option></select></div>
              <div className="field"><label className="label">เบอร์โทร</label><input value={patient.phone} onChange={e => setPatient({ ...patient, phone: e.target.value })} /></div>
            </div>
            <div className="field"><label className="label">หมายเหตุ</label><textarea rows={2} value={patient.note} onChange={e => setPatient({ ...patient, note: e.target.value })} /></div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              {!isNew && <button onClick={() => { setEditing(false); setError('') }}>ยกเลิก</button>}
              <button className="btn-primary" onClick={savePatient} disabled={saving}>{saving ? 'กำลังบันทึก...' : 'บันทึก'}</button>
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 500 }}>{patient.name}{patient.lastname ? ' ' + patient.lastname : ''}</div>
              <div style={{ fontSize: 13, color: '#7A82A0', marginTop: 2 }}>
                HN: {hn}{patient.age ? ` · ${patient.age} ปี` : ''}{patient.sex ? ` ${patient.sex}` : ''}{patient.phone ? ` · ${patient.phone}` : ''}</div>
              {patient.note && <div style={{ fontSize: 12, color: '#7A82A0', marginTop: 4 }}>{patient.note}</div>}
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <span className="badge b-teal">{cases.length} case{cases.length !== 1 ? 's' : ''}</span>
              {canEdit && <button className="btn-edit btn-sm" onClick={() => setEditing(true)}>✏️</button>}
              {isAdmin && <button className="btn-del btn-sm" onClick={deletePatient}>🗑</button>}
            </div>
          </div>
        )}
      </div>

      {!isNew && (
        <>
          <div className="tooth-chart-wrap">
            <div style={{ fontSize: 12, color: '#7A82A0', marginBottom: 8, textAlign: 'center' }}>
              กดซี่ฟันเพื่อเพิ่มเคส · <span style={{ color: '#E8A33D' }}>ส้ม=Active</span> <span style={{ color: '#1A8576' }}>เขียว=Completed</span></div>
            <div style={{ fontSize: 11, color: '#7A82A0', textAlign: 'center', marginBottom: 4 }}>Upper</div>
            <div className="tooth-row">{UPPER.map(t => <ToothBtn key={t} t={t} cases={cases} onClick={handleToothClick} />)}</div>
            <div style={{ borderTop: '1px dashed #E4E9F2', margin: '6px 0' }} />
            <div className="tooth-row">{LOWER.map(t => <ToothBtn key={t} t={t} cases={cases} onClick={handleToothClick} />)}</div>
            <div style={{ fontSize: 11, color: '#7A82A0', textAlign: 'center', marginTop: 4 }}>Lower</div>
          </div>
          <div className="legend">
            <span className="legend-dot" style={{ background: '#E8A33D' }} /> Active
            <span className="legend-dot" style={{ background: '#2BB6A3', marginLeft: 8 }} /> Completed
          </div>
          <h3>Tooth Cases</h3>
          {cases.length === 0
            ? <div style={{ color: '#7A82A0', fontSize: 13 }}>ยังไม่มีเคส — กดซี่ฟันด้านบนเพื่อเพิ่ม</div>
            : cases.map(c => (<CaseRow key={c.id} c={c} p={patient} vn={visits.filter(v => v.case_id === c.id).length} recallNeeded={c.status === 'completed' && !followups.some(f => f.case_id === c.id)} navigate={navigate} displayName={displayName} isAdmin={isAdmin} onRefresh={fetchData} />))}
        </>
      )}

      {newCase && (
        <div className="modal-bg" onClick={e => { if (e.target.className === 'modal-bg') setNewCase(null) }}>
          <div className="modal">
            <h3 style={{ marginBottom: '1rem' }}>เพิ่มเคสใหม่ — ซี่ {newCase.tooth}</h3>
            <div className="row2">
              <div className="field"><label className="label">Tooth number</label>
                <input value={newCase.tooth} onChange={e => setNewCase({ ...newCase, tooth: e.target.value })} /></div>
              <div className="field"><label className="label">Case type *</label>
                <select value={newCase.type} onChange={e => setNewCase({ ...newCase, type: e.target.value })}>
                  {caseTypes.map(t => <option key={t}>{t}</option>)}</select></div>
            </div>
            <div className="field"><label className="label">Diagnosis</label>
              <input value={newCase.diagnosis} onChange={e => setNewCase({ ...newCase, diagnosis: e.target.value })} placeholder="e.g. Pulp necrosis" /></div>
            <div className="row2">
              <div className="field"><label className="label">Start date</label>
                <input type="date" lang="en-GB" value={newCase.start_date} onChange={e => setNewCase({ ...newCase, start_date: e.target.value })} /></div>
              <div className="field"><label className="label">Status</label>
                <select value={newCase.status} onChange={e => setNewCase({ ...newCase, status: e.target.value })}>
                  <option value="active">Active</option><option value="completed">Completed</option></select></div>
            </div>
            <div className="field"><label className="label">Case note</label>
              <textarea rows={2} value={newCase.note} onChange={e => setNewCase({ ...newCase, note: e.target.value })} /></div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => { setNewCase(null); setError('') }}>ยกเลิก</button>
              <button className="btn-primary" onClick={saveNewCase} disabled={saving}>{saving ? 'กำลังบันทึก...' : 'บันทึกเคส →'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ToothBtn({ t, cases, onClick }) {
  const c = cases.find(c => String(c.tooth) === String(t))
  let cls = 'tooth-btn'
  if (c) cls += c.status === 'completed' ? ' has-completed' : ' has-active'
  return <button className={cls} onClick={() => onClick(t)}>{t}</button>
}
