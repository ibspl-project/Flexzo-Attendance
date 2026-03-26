import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import AdminLoginModal from './AdminLoginModal'
import EmployeeLoginModal from './EmployeeLoginModal'
import './Sidebar.css'

const empLinks = [
  { path: '/dashboard',  label: 'Dashboard',         icon: '⊞' },
  { path: '/attendance', label: 'Attendance',         icon: '◷' },
  { path: '/calendar',   label: 'Calendar',           icon: '▦' },
  { path: '/leave',      label: 'Leave & Permission', icon: '☁' },
  { path: '/profile',    label: 'Profile',            icon: '◉' },
]
const admLinks = [
  { path: '/admin/dashboard',  label: 'Dashboard',         icon: '⊞' },
  { path: '/admin/employees',  label: 'Employees',          icon: '◎' },
  { path: '/admin/attendance', label: 'Attendance',         icon: '◷' },
  { path: '/admin/analytics',  label: 'Analytics',          icon: '◈' },
  { path: '/admin/leaves',     label: 'Leave & Permission', icon: '☁' },
  { path: '/admin/holidays',   label: 'Holidays',           icon: '★' },
  { path: '/admin/reports',    label: 'Reports',            icon: '▨' },
  { path: '/admin/profile',    label: 'Profile',            icon: '◉' },
]

export default function Sidebar({ open, onClose }) {
  const { currentUser, portal, setPortal, setCurrentUser, logout } = useApp()
  const navigate  = useNavigate()
  const location  = useLocation()
  const links     = portal === 'admin' ? admLinks : empLinks
  const isAdm     = portal === 'admin'
  const [showAdminModal, setShowAdminModal]  = useState(false)
  const [showEmpModal,   setShowEmpModal]    = useState(false)

  const go = (path) => { navigate(path); onClose && onClose() }

  const handleSwitchClick = () => {
    if (isAdm) {
      // Admin → Employee: require employee authentication
      setShowEmpModal(true)
    } else {
      // Employee → Admin: require admin authentication
      setShowAdminModal(true)
    }
  }

  const handleAdminSuccess = (adminUser) => {
    setShowAdminModal(false)
    setCurrentUser(adminUser)
    setPortal('admin')
    navigate('/admin/dashboard')
  }

  const handleEmpSuccess = (empUser) => {
    setShowEmpModal(false)
    setCurrentUser(empUser)
    setPortal('employee')
    navigate('/dashboard')
  }

  const handleLogout = () => { logout(); navigate('/') }

  return (
    <>
      {open && <div className="sb-overlay" onClick={onClose} />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sb-logo">
          <div className="sb-logo-ic">✦</div>
          <div>
            <div className="sb-logo-n">HR Nexus</div>
            <div className="sb-logo-r">{portal} portal</div>
          </div>
        </div>

        <nav className="sb-nav">
          <div className="sb-sec">Navigation</div>
          {links.map(lk => (
            <div key={lk.path} className={`sb-link ${location.pathname === lk.path ? 'active' : ''}`} onClick={() => go(lk.path)}>
              <span className="sb-ic">{lk.icon}</span>
              <span>{lk.label}</span>
            </div>
          ))}
        </nav>

        <div className="sb-bot">
          <div className="user-pill">
            <div className="user-av" style={{ background: isAdm ? 'linear-gradient(135deg,#0d9488,#0284c7)' : 'linear-gradient(135deg,#2563eb,#3b82f6)' }}>
              {currentUser?.av || '--'}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="user-nm">{currentUser?.name || 'User'}</div>
              <div className="user-rl">{portal}</div>
            </div>
          </div>

          <div className="sb-link switch-link" onClick={handleSwitchClick}>
            <span className="sb-ic">⇄</span>
            <span>Switch to {isAdm ? 'Employee' : 'Admin'}</span>
          </div>

          <div className="sb-link sb-logout" onClick={handleLogout}>
            <span className="sb-ic">⏻</span>Sign Out
          </div>
        </div>
      </aside>

      {showAdminModal && (
        <AdminLoginModal onClose={() => setShowAdminModal(false)} onSuccess={handleAdminSuccess} />
      )}
      {showEmpModal && (
        <EmployeeLoginModal onClose={() => setShowEmpModal(false)} onSuccess={handleEmpSuccess} />
      )}
    </>
  )
}
