import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import AllCases from './pages/AllCases'
import PatientPage from './pages/PatientPage'
import CaseDetail from './pages/CaseDetail'
import Report from './pages/Report'
import AdminPanel from './pages/AdminPanel'
import BottomNav from './components/BottomNav'
import './App.css'

function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="loading">กำลังโหลด...</div>
  return user ? children : <Navigate to="/login" />
}

function AppLayout({ children }) {
  const { user } = useAuth()
  return (
    <div className="app-wrap">
      <div className="app-content">{children}</div>
      {user && <BottomNav />}
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<PrivateRoute><AppLayout><Dashboard /></AppLayout></PrivateRoute>} />
          <Route path="/cases" element={<PrivateRoute><AppLayout><AllCases /></AppLayout></PrivateRoute>} />
          <Route path="/patient/:hn" element={<PrivateRoute><AppLayout><PatientPage /></AppLayout></PrivateRoute>} />
          <Route path="/case/:id" element={<PrivateRoute><AppLayout><CaseDetail /></AppLayout></PrivateRoute>} />
          <Route path="/report" element={<PrivateRoute><AppLayout><Report /></AppLayout></PrivateRoute>} />
          <Route path="/admin" element={<PrivateRoute><AppLayout><AdminPanel /></AppLayout></PrivateRoute>} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
