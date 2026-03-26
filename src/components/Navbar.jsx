import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import './Navbar.css'

const OTHERS_MENU = [
  { label: 'Profile',   icon: '◉', path: '/profile'    },
  { label: 'Calendar',  icon: '▦', path: '/calendar'   },
  { label: 'Leave',     icon: '☁', path: '/leave'      },
  { label: 'Attendance',icon: '◷', path: '/attendance' },
  { label: 'Help',      icon: '?', path: null           },
]

export default function Navbar({ onMenuClick }) {
  const { currentUser, portal, logout } = useApp()
  const navigate = useNavigate()
  const isAdm = portal === 'admin'
  const d   = new Date()
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
  const ms   = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  const [othersOpen, setOthersOpen] = useState(false)
  const othersRef = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if (othersRef.current && !othersRef.current.contains(e.target)) setOthersOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleOthersItem = (item) => {
    setOthersOpen(false)
    if (item.path) navigate(item.path)
  }

  return (
    <header className="navbar">
      <button className="nav-menu-btn" onClick={onMenuClick}>☰</button>
      <div className="nav-search">
        <input type="text" placeholder="Search…" />
      </div>
      <div className="nav-right">
        {/* Others dropdown — only for employee portal */}
        {!isAdm && (
          <div ref={othersRef} style={{ position: 'relative' }}>
            <button
              onClick={() => setOthersOpen(o => !o)}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '6px 13px', borderRadius: 10,
                background: othersOpen ? '#EFF6FF' : 'transparent',
                border: '1.5px solid',
                borderColor: othersOpen ? '#BFDBFE' : 'var(--border)',
                color: othersOpen ? '#1D4ED8' : 'var(--muted)',
                fontSize: 12, fontWeight: 700, cursor: 'pointer',
                transition: 'all 0.15s', fontFamily: 'inherit',
              }}
            >
              Others <span style={{ fontSize: 10, transition: 'transform 0.2s', display: 'inline-block', transform: othersOpen ? 'rotate(180deg)' : 'none' }}>▾</span>
            </button>
            {othersOpen && (
              <div style={{
                position: 'absolute', top: 'calc(100% + 8px)', right: 0,
                background: '#fff', border: '1.5px solid var(--border)',
                borderRadius: 14, boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                minWidth: 170, zIndex: 200, overflow: 'hidden',
                animation: 'fadeDown 0.15s ease',
              }}>
                <div style={{ padding: '8px 0' }}>
                  {OTHERS_MENU.map(item => (
                    <div
                      key={item.label}
                      onClick={() => handleOthersItem(item)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '9px 16px', cursor: 'pointer',
                        fontSize: 13, fontWeight: 600, color: 'var(--text)',
                        transition: 'background 0.12s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = '#F0F7FF'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <span style={{ fontSize: 14, color: 'var(--dim)', width: 18, textAlign: 'center' }}>{item.icon}</span>
                      {item.label}
                    </div>
                  ))}
                  <div style={{ borderTop: '1px solid var(--border)', margin: '4px 0' }} />
                  <div
                    onClick={() => { setOthersOpen(false); logout(); navigate('/') }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '9px 16px', cursor: 'pointer',
                      fontSize: 13, fontWeight: 600, color: '#DC2626',
                      transition: 'background 0.12s',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = '#FEE2E2'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <span style={{ fontSize: 14, width: 18, textAlign: 'center' }}>⏻</span>
                    Sign Out
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="nav-dt">
          <div className="d1">{days[d.getDay()]}</div>
          <div className="d2">{ms[d.getMonth()]} {d.getDate()}, {d.getFullYear()}</div>
        </div>
        <div style={{ padding: '4px 12px', borderRadius: 99, fontSize: 11, fontWeight: 700, background: isAdm ? '#ccfbf1' : '#dbeafe', color: isAdm ? '#0f766e' : '#1d4ed8', border: isAdm ? '1px solid #99f6e4' : '1px solid #bfdbfe' }}>
          {isAdm ? '⚙ Admin' : '👤 Employee'}
        </div>
        <div className="nav-av">
          <div className="nav-av-img" style={{ background: isAdm ? 'linear-gradient(135deg,#0d9488,#0284c7)' : 'linear-gradient(135deg,#2563eb,#3b82f6)' }}>
            {currentUser?.av || '--'}
          </div>
          <div>
            <div className="nav-av-n">{currentUser?.name || 'User'}</div>
            <div className="nav-av-r">{portal}</div>
          </div>
        </div>
      </div>
      <style>{`@keyframes fadeDown { from { opacity:0; transform:translateY(-6px); } to { opacity:1; transform:translateY(0); } }`}</style>
    </header>
  )
}
