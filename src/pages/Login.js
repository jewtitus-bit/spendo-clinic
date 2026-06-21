import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signIn } = useAuth()
  const navigate = useNavigate()

  const handleLogin = async () => {
    if (!email || !password) { setError('กรุณากรอก Email และ Password'); return }
    setLoading(true)
    setError('')
    const err = await signIn(email, password)
    if (err) {
      setError('Email หรือ Password ไม่ถูกต้อง')
      setLoading(false)
    } else {
      navigate('/')
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(160deg, #E8F0FC 0%, #F3F7FD 100%)', padding: '1rem' }}>
      <div className="card" style={{ width: 350, padding: '2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div style={{ fontSize: 30, marginBottom: 12, width: 64, height: 64, borderRadius: 18, background: 'linear-gradient(135deg, #4257D6, #5B6FE8)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', boxShadow: '0 8px 20px rgba(66,87,214,0.3)' }}>🦷</div>
          <div style={{ fontSize: 18, fontWeight: 500 }}>Clinical Case Log</div>
          <div style={{ fontSize: 12, color: '#7A82A0', marginTop: 4, letterSpacing: '.1em', fontWeight: 600 }}>SP ENDO CLINIC ZX</div>
        </div>
        {error && <div className="alert alert-err">{error}</div>}
        <div className="field">
          <label className="label">Email</label>
          <input
            type="email" value={email} onChange={e => setEmail(e.target.value)}
            placeholder="jew@spendo.com"
            onKeyDown={e => e.key === 'Enter' && document.getElementById('pw-input').focus()}
          />
        </div>
        <div className="field">
          <label className="label">Password</label>
          <input
            id="pw-input" type="password" value={password} onChange={e => setPassword(e.target.value)}
            placeholder="••••••"
            onKeyDown={e => e.key === 'Enter' && handleLogin()}
          />
        </div>
        <button className="btn-primary" style={{ width: '100%', marginTop: 4 }} onClick={handleLogin} disabled={loading}>
          {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
        </button>
      </div>
    </div>
  )
}
