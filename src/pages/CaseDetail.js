import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatDate, today } from '../lib/dateUtil'

// procedures ที่ถือว่าเป็น diagnostic visit (โชว์ช่อง clinical findings)
const DIAGNOSTIC_PROCS = ['Charting', 'Examination', 'Diagnosis']
// procedures ที่ถือว่าเป็นวันอุดคลอง (ใช้คำนวณ recall + completion)
const OBTURATION_PROCS = ['Obturation', 'FRC']

export default function CaseDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { displayName, isAdmin } = useAuth()
  const [c, setCase] = useState(null)
  const [patient, setPatient] = useState({})
  const [visits, setVisits] = useState([])
  const [followups, setFollowups] = useState([])
  const [fr, setFR] = useState(null)
  const [notes, setNotes] = useState([])
  const [options, setOptions] = useState({})
  const [tab, setTab] = useState('visits')
  const [ok, setOk] = useState('')
  const [editingCase, setEditingCase] = useState(false)
  const [caseForm, setCaseForm] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchAll() }, [id])

  async function fetchAll() {
    const [{ data: cas }, { data: v }, { data: fu }, { data: f }, { data: sn }, { data: opts }] = await Promise.all([
      supabase.from('cases').select('*').eq('id', id).single(),
      supabase.from('visits').select('*').eq('case_id', id).order('visit_no'),
      supabase.from('followups').select('*').eq('case_id', id).order('round'),
      supabase.from('final_restorations').select('*').eq('case_id', id).maybeSingle(),
      supabase.from('special_notes').select('*').eq('case_id', id).order('date'),
      supabase.from('form_options').select('*').eq('active', true).order('display_order'),
    ])
    if (cas) {
      setCase(cas); setCaseForm(cas)
      const { data: p } = await supabase.from('patients').select('*').eq('hn', cas.hn).single()
      setPatient(p || {})
    }
    setVisits(v || []); setFollowups(fu || []); setFR(f || null); setNotes(sn || [])
    const grouped = {}
    ;(opts || []).forEach(o => { grouped[o.group_name] = grouped[o.group_name] || []; grouped[o.group_name].push(o.value) })
    setOptions(grouped)
    setLoading(false)
  }

  const canEdit = isAdmin || (c && c.owner === displayName)
  const procedures = options.procedures || []
  const caseTypes = options.case_types || []
  const frTypes = options.fr_types || []
  const snTypes = options.sn_types || []

  // หาวันอุดคลอง (obturation/FRC) จาก visits
  const obturationVisit = visits.find(v => OBTURATION_PROCS.includes(v.procedure))
  const obturationDate = obturationVisit ? obturationVisit.date : null

  async function updateCase() {
    // ถ้าเปลี่ยนเป็น completed และยังไม่มี completion_date → ใช้วันอุดคลอง (ถ้ามี)
    let completion = caseForm.completion_date
    if (caseForm.status === 'completed' && !completion && obturationDate) completion = obturationDate
    await supabase.from('cases').update({
      type: caseForm.type, diagnosis: caseForm.diagnosis, status: caseForm.status,
      start_date: caseForm.start_date, completion_date: completion, note: caseForm.note, updated_at: new Date()
    }).eq('id', id)
    setOk('แก้ไขเคสเรียบร้อย'); setEditingCase(false); fetchAll()
  }

  if (loading) return <div className="loading">กำลังโหลด...</div>
  if (!c) return <div className="loading">ไม่พบเคส</div>

  const statusClass = c.status === 'active' ? 'active' : 'completed'
  // marker "ยังไม่ recall" = completed แล้วแต่ยังไม่มี F/U
  const needRecall = c.status === 'completed' && followups.length === 0

  return (
    <div>
      <button className="back-btn" onClick={() => navigate(`/patient/${c.hn}`)}>← กลับ</button>

      <div className={`case-row ${statusClass}`} style={{ display: 'block', padding: '1rem', marginBottom: '1rem' }}>
        {editingCase ? (
          <>
            <div className="row2">
              <div className="field"><label className="label">Tooth</label><input value={caseForm.tooth} disabled /></div>
              <div className="field"><label className="label">Case type</label>
                <select value={caseForm.type} onChange={e => setCaseForm({ ...caseForm, type: e.target.value })}>
                  {caseTypes.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="field"><label className="label">Diagnosis</label><input value={caseForm.diagnosis || ''} onChange={e => setCaseForm({ ...caseForm, diagnosis: e.target.value })} /></div>
            <div className="row2">
              <div className="field"><label className="label">Start date</label><input type="date" lang="en-GB" value={caseForm.start_date || ''} onChange={e => setCaseForm({ ...caseForm, start_date: e.target.value })} /></div>
              <div className="field"><label className="label">Status</label>
                <select value={caseForm.status} onChange={e => setCaseForm({ ...caseForm, status: e.target.value })}>
                  <option value="active">Active</option><option value="completed">Completed</option>
                </select>
              </div>
            </div>
            {caseForm.status === 'completed' && (
              <div className="field">
                <label className="label">วันที่จบเคส (completion){obturationDate ? ` · auto = วันอุดคลอง ${formatDate(obturationDate)}` : ''}</label>
                <input type="date" lang="en-GB" value={caseForm.completion_date || obturationDate || ''} onChange={e => setCaseForm({ ...caseForm, completion_date: e.target.value })} />
              </div>
            )}
            <div className="field"><label className="label">Note</label><textarea rows={2} value={caseForm.note || ''} onChange={e => setCaseForm({ ...caseForm, note: e.target.value })} /></div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => setEditingCase(false)}>ยกเลิก</button>
              <button className="btn-primary" onClick={updateCase}>บันทึก</button>
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 500 }}>Tooth {c.tooth} — {c.type}</div>
              <div style={{ fontSize: 13, color: '#7A82A0', marginTop: 2 }}>{patient.name || ''} · HN {c.hn}</div>
              {c.diagnosis && <div style={{ fontSize: 13, color: '#7A82A0', marginTop: 2 }}>{c.diagnosis}</div>}
              {c.status === 'completed' && c.completion_date && <div style={{ fontSize: 12, color: '#1A8576', marginTop: 4 }}>จบเคส: {formatDate(c.completion_date)}</div>}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
              <span className={`badge ${c.status === 'active' ? 'b-amber' : 'b-teal'}`}>{c.status === 'active' ? 'Active' : 'Completed'}</span>
              {needRecall && <span className="badge b-coral">⏰ ยังไม่ recall</span>}
              {fr && <span className="badge b-teal">FR ✓</span>}
              {canEdit && <button className="btn-edit btn-sm" onClick={() => setEditingCase(true)}>✏️ แก้ไขเคส</button>}
            </div>
          </div>
        )}
        {c.note && !editingCase && <div style={{ fontSize: 12, color: '#7A82A0', marginTop: 8, paddingTop: 8, borderTop: '1px solid #E4E9F2' }}>{c.note}</div>}
      </div>

      {ok && <div className="alert alert-ok">{ok}</div>}

      <div className="tab-bar">
        {[['visits', `Visits (${visits.length})`], ['followup', `F/U (${followups.length})`], ['fr', 'Final Rest.'], ['notes', `Notes (${notes.length})`]].map(([key, label]) => (
          <button key={key} className={`tab-btn${tab === key ? ' active' : ''}`} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {tab === 'visits' && <VisitsTab visits={visits} canEdit={canEdit} isAdmin={isAdmin} procedures={procedures} snTypes={snTypes} caseId={id} displayName={displayName} onRefresh={fetchAll} setOk={setOk} />}
      {tab === 'followup' && <FollowupTab followups={followups} obturationDate={obturationDate} canEdit={canEdit} isAdmin={isAdmin} caseId={id} displayName={displayName} onRefresh={fetchAll} setOk={setOk} />}
      {tab === 'fr' && <FRTab fr={fr} canEdit={canEdit} isAdmin={isAdmin} frTypes={frTypes} caseId={id} displayName={displayName} onRefresh={fetchAll} setOk={setOk} />}
      {tab === 'notes' && <NotesTab notes={notes} canEdit={canEdit} isAdmin={isAdmin} snTypes={snTypes} caseId={id} displayName={displayName} onRefresh={fetchAll} setOk={setOk} />}
    </div>
  )
}

/* ===== VISITS TAB ===== */
function VisitsTab({ visits, canEdit, isAdmin, procedures, snTypes, caseId, displayName, onRefresh, setOk }) {
  const empty = { date: today(), procedure: procedures[0] || '', detail: '', material: '', next_plan: '',
    percussion: '', palpation: '', ept: '', cold_test: '', special_note: '' }
  const [form, setForm] = useState(empty)
  const [editId, setEditId] = useState(null)
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)

  const isDiagnostic = DIAGNOSTIC_PROCS.includes(form.procedure)

  async function save() {
    if (busy) return
    const proc = form.procedure || procedures[0] || ''
    if (!form.date) return
    setBusy(true)
    const payload = {
      date: form.date, procedure: proc, detail: form.detail, material: form.material, next_plan: form.next_plan,
      percussion: form.percussion || null, palpation: form.palpation || null,
      ept: form.ept || null, cold_test: form.cold_test || null, special_note: form.special_note || null
    }
    if (editId) {
      await supabase.from('visits').update(payload).eq('id', editId)
      setOk('แก้ไข Visit เรียบร้อย')
    } else {
      const vn = visits.length + 1
      await supabase.from('visits').insert({ ...payload, visit_no: vn, case_id: caseId, owner: displayName })
      setOk('บันทึก Visit เรียบร้อย')
    }
    setShow(false); setEditId(null); setForm(empty); setBusy(false); onRefresh()
  }

  async function del(vid) {
    if (!window.confirm('ลบ Visit นี้?')) return
    await supabase.from('visits').delete().eq('id', vid); setOk('ลบ Visit เรียบร้อย'); onRefresh()
  }

  function startEdit(v) {
    setForm({ date: v.date, procedure: v.procedure, detail: v.detail || '', material: v.material || '', next_plan: v.next_plan || '',
      percussion: v.percussion || '', palpation: v.palpation || '', ept: v.ept || '', cold_test: v.cold_test || '', special_note: v.special_note || '' })
    setEditId(v.id); setShow(true)
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '.5rem' }}>
        {canEdit && <button className="btn-primary btn-sm" onClick={() => { setShow(!show); setEditId(null); setForm(empty) }}>+ Visit</button>}
      </div>
      {show && canEdit && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <h3>{editId ? 'แก้ไข Visit' : `บันทึก Visit ${visits.length + 1}`}</h3>
          <div className="row2">
            <div className="field"><label className="label">วันที่ *</label><input type="date" lang="en-GB" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
            <div className="field"><label className="label">Procedure</label>
              <select value={form.procedure} onChange={e => setForm({ ...form, procedure: e.target.value })}>
                {procedures.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
          </div>

          {/* Clinical findings — โผล่เฉพาะ diagnostic visit */}
          {isDiagnostic && (
            <div style={{ background: '#EEF3FB', borderRadius: 8, padding: '10px 12px', marginBottom: 12 }}>
              <div style={{ fontSize: 12, color: '#7A82A0', marginBottom: 8, fontWeight: 500 }}>Clinical findings (Charting)</div>
              <div className="row2">
                <div className="field"><label className="label">Percussion</label>
                  <select value={form.percussion} onChange={e => setForm({ ...form, percussion: e.target.value })}>
                    <option value="">--</option><option>normal</option><option>tender</option></select></div>
                <div className="field"><label className="label">Palpation</label>
                  <select value={form.palpation} onChange={e => setForm({ ...form, palpation: e.target.value })}>
                    <option value="">--</option><option>normal</option><option>tender</option></select></div>
              </div>
              <div className="row2">
                <div className="field"><label className="label">EPT</label>
                  <select value={form.ept} onChange={e => setForm({ ...form, ept: e.target.value })}>
                    <option value="">--</option><option>response</option><option>non-response</option></select></div>
                <div className="field"><label className="label">Cold test</label>
                  <select value={form.cold_test} onChange={e => setForm({ ...form, cold_test: e.target.value })}>
                    <option value="">--</option><option>response</option><option>non-response</option></select></div>
              </div>
            </div>
          )}

          <div className="field"><label className="label">รายละเอียด</label><textarea rows={2} value={form.detail} onChange={e => setForm({ ...form, detail: e.target.value })} /></div>
          <div className="row2">
            <div className="field"><label className="label">Material</label><input value={form.material} onChange={e => setForm({ ...form, material: e.target.value })} /></div>
            <div className="field"><label className="label">Next plan</label><input value={form.next_plan} onChange={e => setForm({ ...form, next_plan: e.target.value })} /></div>
          </div>
          {/* Special note ในแต่ละ visit */}
          <div className="field"><label className="label">Special note (ถ้ามี)</label>
            <select value={form.special_note} onChange={e => setForm({ ...form, special_note: e.target.value })}>
              <option value="">-- ไม่มี --</option>
              {snTypes.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button onClick={() => { setShow(false); setEditId(null) }}>ยกเลิก</button>
            <button className="btn-primary" onClick={save} disabled={busy}>{busy ? "กำลังบันทึก..." : "บันทึก"}</button>
          </div>
        </div>
      )}
      {visits.map(v => (
        <div key={v.id} className="visit-item">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div><span style={{ fontWeight: 500 }}>Visit {v.visit_no}</span> <span className="badge b-teal">{v.procedure}</span> <span style={{ fontSize: 12, color: '#7A82A0', marginLeft: 4 }}>{formatDate(v.date)}</span></div>
            <div style={{ display: 'flex', gap: 4 }}>
              {canEdit && <button className="btn-edit btn-sm" onClick={() => startEdit(v)}>✏️</button>}
              {isAdmin && <button className="btn-del btn-sm" onClick={() => del(v.id)}>🗑</button>}
            </div>
          </div>
          {(v.percussion || v.palpation || v.ept || v.cold_test) && (
            <div style={{ fontSize: 12, color: '#7A82A0', marginTop: 4 }}>
              {v.percussion ? `Perc: ${v.percussion} · ` : ''}{v.palpation ? `Palp: ${v.palpation} · ` : ''}{v.ept ? `EPT: ${v.ept} · ` : ''}{v.cold_test ? `Cold: ${v.cold_test}` : ''}
            </div>
          )}
          {v.detail && <div style={{ fontSize: 13, color: '#7A82A0', marginTop: 4 }}>{v.detail}</div>}
          {v.material && <div style={{ fontSize: 12, color: '#7A82A0' }}>Material: {v.material}</div>}
          {v.next_plan && <div style={{ fontSize: 12, color: '#1A8576' }}>→ {v.next_plan}</div>}
          {v.special_note && <div style={{ fontSize: 12, color: '#C44A38', marginTop: 2 }}>⚠️ {v.special_note}</div>}
        </div>
      ))}
      {visits.length === 0 && !show && <div style={{ color: '#7A82A0', fontSize: 13, textAlign: 'center', padding: '1rem' }}>ยังไม่มี visit</div>}
    </div>
  )
}

/* ===== FOLLOWUP TAB ===== */
function FollowupTab({ followups, obturationDate, canEdit, isAdmin, caseId, displayName, onRefresh, setOk }) {
  const empty = { date: today(), round: '', symptom: '', percussion: 'normal', palpation: 'normal', ept: '', cold_test: '', xray: 'healing', next_date: '', note: '' }
  const [form, setForm] = useState(empty)
  const [editId, setEditId] = useState(null)
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)

  // คำนวณระยะเวลาจากวันอุดคลอง → เดือน
  function monthsSinceObturation(fuDate) {
    if (!obturationDate || !fuDate) return null
    const a = new Date(obturationDate), b = new Date(fuDate)
    if (isNaN(a) || isNaN(b)) return null
    let months = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth())
    if (b.getDate() < a.getDate()) months -= 1
    return months
  }

  async function save() {
    if (busy) return
    if (!form.date) return
    setBusy(true)
    const round = parseInt(form.round) || followups.length + 1
    const payload = { date: form.date, round, symptom: form.symptom, percussion: form.percussion, palpation: form.palpation,
      ept: form.ept || null, cold_test: form.cold_test || null, xray: form.xray, next_date: form.next_date || null, note: form.note }
    if (editId) {
      await supabase.from('followups').update(payload).eq('id', editId)
      setOk('แก้ไข F/U เรียบร้อย')
    } else {
      await supabase.from('followups').insert({ ...payload, case_id: caseId, owner: displayName })
      setOk('บันทึก F/U เรียบร้อย')
    }
    setShow(false); setEditId(null); setForm(empty); setBusy(false); onRefresh()
  }

  async function del(fid) {
    if (!window.confirm('ลบ F/U นี้?')) return
    await supabase.from('followups').delete().eq('id', fid); setOk('ลบ F/U เรียบร้อย'); onRefresh()
  }

  const formMonths = monthsSinceObturation(form.date)

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '.5rem' }}>
        {canEdit && <button className="btn-primary btn-sm" onClick={() => { setShow(!show); setEditId(null); setForm({ ...empty, round: String(followups.length + 1) }) }}>+ Follow-up</button>}
      </div>
      {!obturationDate && show && <div className="alert alert-err" style={{ fontSize: 12 }}>ยังไม่มีวัน Obturation/FRC ใน Visits — ระบบจะคำนวณระยะเวลา recall ไม่ได้</div>}
      {show && canEdit && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <h3>Follow-up ครั้งที่ {editId ? form.round : followups.length + 1}</h3>
          <div className="row2">
            <div className="field"><label className="label">วันที่ *</label><input type="date" lang="en-GB" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
            <div className="field"><label className="label">ครั้งที่</label><input type="number" value={form.round} onChange={e => setForm({ ...form, round: e.target.value })} /></div>
          </div>
          {formMonths !== null && (
            <div style={{ background: '#EEF3FE', color: '#1A4FAA', borderRadius: 8, padding: '8px 12px', fontSize: 13, marginBottom: 12 }}>
              📅 {formMonths} เดือนหลังอุดคลอง (obturation {formatDate(obturationDate)})
            </div>
          )}
          <div className="field"><label className="label">อาการ</label><input value={form.symptom} onChange={e => setForm({ ...form, symptom: e.target.value })} /></div>
          <div className="row2">
            <div className="field"><label className="label">Percussion</label><select value={form.percussion} onChange={e => setForm({ ...form, percussion: e.target.value })}><option>normal</option><option>tender</option></select></div>
            <div className="field"><label className="label">Palpation</label><select value={form.palpation} onChange={e => setForm({ ...form, palpation: e.target.value })}><option>normal</option><option>tender</option></select></div>
          </div>
          <div className="row2">
            <div className="field"><label className="label">EPT</label><select value={form.ept} onChange={e => setForm({ ...form, ept: e.target.value })}><option value="">--</option><option>response</option><option>non-response</option></select></div>
            <div className="field"><label className="label">Cold test</label><select value={form.cold_test} onChange={e => setForm({ ...form, cold_test: e.target.value })}><option value="">--</option><option>response</option><option>non-response</option></select></div>
            <div className="field"><label className="label">Radiographic</label><select value={form.xray} onChange={e => setForm({ ...form, xray: e.target.value })}><option>healing</option><option>healed</option><option>unchanged</option><option>worse</option></select></div>
          </div>
          <div className="row2">
            <div className="field"><label className="label">Next F/U date</label><input type="date" lang="en-GB" value={form.next_date} onChange={e => setForm({ ...form, next_date: e.target.value })} /></div>
            <div className="field"><label className="label">Note</label><input value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></div>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button onClick={() => { setShow(false); setEditId(null) }}>ยกเลิก</button>
            <button className="btn-primary" onClick={save} disabled={busy}>{busy ? "กำลังบันทึก..." : "บันทึก"}</button>
          </div>
        </div>
      )}
      {followups.map(f => {
        const m = monthsSinceObturation(f.date)
        return (
          <div key={f.id} className="fu-item">
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div><span style={{ fontWeight: 500 }}>F/U {f.round}</span> <span style={{ fontSize: 12, color: '#7A82A0', marginLeft: 4 }}>{formatDate(f.date)}</span>
                {m !== null && <span className="badge b-blue" style={{ marginLeft: 6 }}>{m} เดือน</span>}
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                {canEdit && <button className="btn-edit btn-sm" onClick={() => { setForm({ date: f.date, round: String(f.round), symptom: f.symptom || '', percussion: f.percussion || 'normal', palpation: f.palpation || 'normal', ept: f.ept || '', cold_test: f.cold_test || '', xray: f.xray || 'healing', next_date: f.next_date || '', note: f.note || '' }); setEditId(f.id); setShow(true) }}>✏️</button>}
                {isAdmin && <button className="btn-del btn-sm" onClick={() => del(f.id)}>🗑</button>}
              </div>
            </div>
            <div style={{ fontSize: 13, color: '#7A82A0', marginTop: 4 }}>
              Perc: {f.percussion || '-'} · Palp: {f.palpation || '-'}{f.ept ? ` · EPT: ${f.ept}` : ''}{f.cold_test ? ` · Cold: ${f.cold_test}` : ''} · X-ray: {f.xray || '-'}
            </div>
            {f.symptom && <div style={{ fontSize: 12, color: '#7A82A0' }}>{f.symptom}</div>}
            {f.note && <div style={{ fontSize: 12, color: '#7A82A0' }}>{f.note}</div>}
            {f.next_date && <div style={{ fontSize: 12, color: '#5B8DEE' }}>→ Next F/U: {formatDate(f.next_date)}</div>}
          </div>
        )
      })}
      {followups.length === 0 && !show && <div style={{ color: '#7A82A0', fontSize: 13, textAlign: 'center', padding: '1rem' }}>ยังไม่มี F/U</div>}
    </div>
  )
}

/* ===== FINAL RESTORATION TAB ===== */
function FRTab({ fr, canEdit, isAdmin, frTypes, caseId, displayName, onRefresh, setOk }) {
  const [form, setForm] = useState({ date: today(), type: '', material: '', provider: '', note: '' })
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)

  async function save() {
    if (busy) return
    setBusy(true)
    const type = form.type || frTypes[0] || ''
    if (fr) {
      await supabase.from('final_restorations').update({ ...form, type }).eq('id', fr.id)
      setOk('แก้ไข FR เรียบร้อย')
    } else {
      await supabase.from('final_restorations').insert({ ...form, type, case_id: caseId, owner: displayName })
      await supabase.from('cases').update({ fr_status: 'done' }).eq('id', caseId)
      setOk('บันทึก FR เรียบร้อย')
    }
    setShow(false); setBusy(false); onRefresh()
  }

  async function del() {
    if (!window.confirm('ลบ Final Restoration นี้?')) return
    await supabase.from('final_restorations').delete().eq('id', fr.id)
    await supabase.from('cases').update({ fr_status: 'pending' }).eq('id', caseId)
    setOk('ลบ FR เรียบร้อย'); onRefresh()
  }

  if (fr && !show) {
    return (
      <div className="card" style={{ background: '#F5FBF8' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <span className="badge b-teal">FR Done ✓</span>
            <div style={{ fontSize: 14, fontWeight: 500, marginTop: 6 }}>{fr.type}</div>
            <div style={{ fontSize: 13, color: '#7A82A0' }}>{formatDate(fr.date)}{fr.material ? ' · ' + fr.material : ''}{fr.provider ? ' · by ' + fr.provider : ''}</div>
            {fr.note && <div style={{ fontSize: 12, color: '#7A82A0', marginTop: 4 }}>{fr.note}</div>}
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            {canEdit && <button className="btn-edit btn-sm" onClick={() => { setForm({ date: fr.date, type: fr.type, material: fr.material || '', provider: fr.provider || '', note: fr.note || '' }); setShow(true) }}>✏️</button>}
            {isAdmin && <button className="btn-del btn-sm" onClick={del}>🗑</button>}
          </div>
        </div>
      </div>
    )
  }

  if (!canEdit && !fr) return <div style={{ color: '#7A82A0', fontSize: 13, textAlign: 'center', padding: '1rem' }}>ยังไม่มี Final Restoration</div>

  return (
    <div>
      {!show ? (
        <div style={{ textAlign: 'center', padding: '1.5rem' }}>
          <button className="btn-primary" onClick={() => setShow(true)}>+ บันทึก Final Restoration</button>
        </div>
      ) : (
        <div className="card">
          <h3>{fr ? 'แก้ไข Final Restoration' : 'บันทึก Final Restoration'}</h3>
          <div className="row2">
            <div className="field"><label className="label">วันที่ *</label><input type="date" lang="en-GB" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
            <div className="field"><label className="label">Restoration type *</label>
              <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                {frTypes.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div className="row2">
            <div className="field"><label className="label">Material</label><input value={form.material} onChange={e => setForm({ ...form, material: e.target.value })} /></div>
            <div className="field"><label className="label">Provider</label><input value={form.provider} onChange={e => setForm({ ...form, provider: e.target.value })} /></div>
          </div>
          <div className="field"><label className="label">Note</label><textarea rows={2} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button onClick={() => setShow(false)}>ยกเลิก</button>
            <button className="btn-primary" onClick={save} disabled={busy}>{busy ? "กำลังบันทึก..." : "บันทึก"}</button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ===== SPECIAL NOTES TAB ===== */
function NotesTab({ notes, canEdit, isAdmin, snTypes, caseId, displayName, onRefresh, setOk }) {
  const [form, setForm] = useState({ date: today(), type: '', detail: '', action: '' })
  const [editId, setEditId] = useState(null)
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)

  async function save() {
    if (busy) return
    setBusy(true)
    const type = form.type || snTypes[0] || ''
    if (editId) {
      await supabase.from('special_notes').update({ ...form, type }).eq('id', editId)
      setOk('แก้ไข Note เรียบร้อย')
    } else {
      await supabase.from('special_notes').insert({ ...form, type, case_id: caseId, owner: displayName })
      setOk('บันทึก Note เรียบร้อย')
    }
    setShow(false); setEditId(null); setBusy(false); onRefresh()
  }

  async function del(nid) {
    if (!window.confirm('ลบ Special Note นี้?')) return
    await supabase.from('special_notes').delete().eq('id', nid); setOk('ลบ Note เรียบร้อย'); onRefresh()
  }

  return (
    <div>
      <div style={{ fontSize: 12, color: '#7A82A0', marginBottom: 8 }}>หมายเหตุที่ไม่ผูกกับ visit (เช่น โทรเลื่อนนัด, ติดต่อไม่ได้)</div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '.5rem' }}>
        {canEdit && <button className="btn-primary btn-sm" onClick={() => { setShow(!show); setEditId(null); setForm({ date: today(), type: '', detail: '', action: '' }) }}>+ Special Note</button>}
      </div>
      {show && canEdit && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <h3>Special Note</h3>
          <div className="row2">
            <div className="field"><label className="label">วันที่ *</label><input type="date" lang="en-GB" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
            <div className="field"><label className="label">ประเภท</label>
              <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                {snTypes.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div className="field"><label className="label">รายละเอียด</label><textarea rows={2} value={form.detail} onChange={e => setForm({ ...form, detail: e.target.value })} /></div>
          <div className="field"><label className="label">Action taken</label><input value={form.action} onChange={e => setForm({ ...form, action: e.target.value })} /></div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button onClick={() => { setShow(false); setEditId(null) }}>ยกเลิก</button>
            <button className="btn-primary" onClick={save} disabled={busy}>{busy ? "กำลังบันทึก..." : "บันทึก"}</button>
          </div>
        </div>
      )}
      {notes.map(n => (
        <div key={n.id} className="sn-item">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div><span className="badge b-coral">{n.type}</span> <span style={{ fontSize: 12, color: '#7A82A0', marginLeft: 4 }}>{formatDate(n.date)}</span></div>
            <div style={{ display: 'flex', gap: 4 }}>
              {canEdit && <button className="btn-edit btn-sm" onClick={() => { setForm({ date: n.date, type: n.type, detail: n.detail || '', action: n.action || '' }); setEditId(n.id); setShow(true) }}>✏️</button>}
              {isAdmin && <button className="btn-del btn-sm" onClick={() => del(n.id)}>🗑</button>}
            </div>
          </div>
          {n.detail && <div style={{ fontSize: 13, color: '#7A82A0', marginTop: 4 }}>{n.detail}</div>}
          {n.action && <div style={{ fontSize: 12, color: '#C44A38' }}>Action: {n.action}</div>}
        </div>
      ))}
      {notes.length === 0 && !show && <div style={{ color: '#7A82A0', fontSize: 13, textAlign: 'center', padding: '1rem' }}>ยังไม่มี special note</div>}
    </div>
  )
}
