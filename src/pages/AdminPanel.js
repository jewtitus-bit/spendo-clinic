import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'

const GROUP_LABELS = { procedures: 'Procedures', case_types: 'Case Types', fr_types: 'Final Restoration Types', sn_types: 'Special Note Types' }

export default function AdminPanel() {
  const { isAdmin, displayName } = useAuth()
  const [tab, setTab] = useState('users')
  const [users, setUsers] = useState([])
  const [options, setOptions] = useState([])
  const [newVal, setNewVal] = useState('')
  const [ok, setOk] = useState('')

  useEffect(() => { if (isAdmin) { fetchUsers(); fetchOptions() } }, [isAdmin])

  async function fetchUsers() {
    const { data } = await supabase.auth.admin?.listUsers?.() || { data: null }
    // Fallback: list from a users table or just show current user info
    setUsers([{ email: 'jew@spendo.com', role: 'user' }, { email: 'parn@spendo.com', role: 'user' }, { email: 'admin@spendo.com', role: 'admin' }])
  }

  async function fetchOptions() {
    const { data } = await supabase.from('form_options').select('*').order('group_name').order('display_order')
    setOptions(data || [])
  }

  async function addOption() {
    if (!newVal.trim()) return
    const maxOrder = options.filter(o => o.group_name === tab).length
    await supabase.from('form_options').insert({ group_name: tab, value: newVal.trim(), display_order: maxOrder + 1, active: true })
    setNewVal(''); setOk('เพิ่มตัวเลือกเรียบร้อย'); fetchOptions()
  }

  async function delOption(id) {
    if (!window.confirm('ลบตัวเลือกนี้?')) return
    await supabase.from('form_options').delete().eq('id', id); fetchOptions()
  }

  if (!isAdmin) return <div className="card"><div style={{ color: '#7A82A0', textAlign: 'center', padding: '2rem' }}>🔒 เฉพาะ Admin</div></div>

  const tabs = ['procedures', 'case_types', 'fr_types', 'sn_types']
  const groupOpts = options.filter(o => o.group_name === tab)

  return (
    <div>
      <h2>Admin Panel</h2>
      {ok && <div className="alert alert-ok" style={{ marginBottom: '1rem' }}>{ok}</div>}

      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3>Users</h3>
        <table className="admin-table">
          <thead><tr><th>Email</th><th>Role</th><th>Status</th></tr></thead>
          <tbody>
            <tr><td>jew@spendo.com</td><td>user</td><td><span className="badge b-teal">Active</span></td></tr>
            <tr><td>parn@spendo.com</td><td>user</td><td><span className="badge b-teal">Active</span></td></tr>
            <tr><td>admin@spendo.com</td><td>admin</td><td><span className="badge b-teal">Active</span></td></tr>
          </tbody>
        </table>
        <div style={{ fontSize: 12, color: '#7A82A0', marginTop: 8 }}>
          เพิ่ม/แก้ไข users ได้ที่ Supabase Dashboard → Authentication → Users
        </div>
      </div>

      <div className="card">
        <h3>Form Options</h3>
        <div className="tab-bar">
          {tabs.map(t => <button key={t} className={`tab-btn${tab === t ? ' active' : ''}`} onClick={() => setTab(t)}>{GROUP_LABELS[t]}</button>)}
        </div>
        <div style={{ display: 'flex', gap: 8, marginBottom: '.75rem' }}>
          <input value={newVal} onChange={e => setNewVal(e.target.value)} placeholder="เพิ่มตัวเลือกใหม่..." style={{ flex: 1 }}
            onKeyDown={e => e.key === 'Enter' && addOption()} />
          <button className="btn-primary btn-sm" onClick={addOption}>เพิ่ม</button>
        </div>
        <table className="admin-table">
          <thead><tr><th>Option</th><th>Order</th><th></th></tr></thead>
          <tbody>
            {groupOpts.map(o => (
              <tr key={o.id}>
                <td>{o.value}</td>
                <td style={{ color: '#7A82A0' }}>{o.display_order}</td>
                <td><button className="btn-del btn-sm" onClick={() => delOption(o.id)}>✕</button></td>
              </tr>
            ))}
            {groupOpts.length === 0 && <tr><td colSpan={3} style={{ color: '#7A82A0' }}>ไม่มีตัวเลือก</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
