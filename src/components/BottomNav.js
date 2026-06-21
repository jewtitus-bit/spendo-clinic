import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'

export default function BottomNav() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isAdmin } = useAuth()
  const p = location.pathname

  const active = (paths) => paths.some(path => p === path || p.startsWith(path)) ? 'active' : ''

  return (
    <nav className="bottom-nav">
      <button className={`bnav-btn ${active(['/'])}`} onClick={() => navigate('/')}>
        <span className="bnav-icon">🏠</span>Home
      </button>
      <button className={`bnav-btn ${active(['/cases', '/patient', '/case'])}`} onClick={() => navigate('/cases')}>
        <span className="bnav-icon">📋</span>Cases
      </button>
      <button className={`bnav-btn ${active(['/report'])}`} onClick={() => navigate('/report')}>
        <span className="bnav-icon">📊</span>Report
      </button>
      {isAdmin && (
        <button className={`bnav-btn ${active(['/admin'])}`} onClick={() => navigate('/admin')}>
          <span className="bnav-icon">⚙️</span>Admin
        </button>
      )}
    </nav>
  )
}
