import { useState } from 'react'
import { useApp } from '../context/AppContext'

export default function EmployeeLoginModal({ onClose, onSuccess }) {
  const { users } = useApp()
  const [email, setEmail]     = useState('')
  const [pass, setPass]       = useState('')
  const [err, setErr]         = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async () => {
    setErr('')
    if (!email || !pass) { setErr('Please enter both email and password.'); return }
    setLoading(true)
    await new Promise(r => setTimeout(r, 380))
    const emp = users.find(
      u => u.email.toLowerCase() === email.toLowerCase().trim()
        && u.pass === pass
        && u.role === 'employee'
    )
    setLoading(false)
    if (emp) {
      onSuccess(emp)
    } else {
      setErr('Invalid employee credentials. Please try again.')
    }
  }

  return (
    <div className="modal-bg" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="admin-modal-box">
        <div className="admin-modal-icon">👤</div>
        <div style={{ marginBottom: 6 }}>
          <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>Employee Access</div>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>Enter employee credentials to continue</div>
        </div>
        {err && <div className="admin-modal-err"><span>⚠</span> {err}</div>}
        <div className="fld" style={{ marginTop: 20 }}>
          <label>Employee Email</label>
          <input type="email" placeholder="employee@company.com" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleLogin()} autoFocus />
        </div>
        <div className="fld">
          <label>Password</label>
          <input type="password" placeholder="••••••••" value={pass} onChange={e => setPass(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleLogin()} />
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
          <button className="btn btn-g" onClick={onClose} style={{ flex: 1, justifyContent: 'center' }}>Cancel</button>
          <button className="btn btn-p" onClick={handleLogin} disabled={loading} style={{ flex: 1, justifyContent: 'center', opacity: loading ? 0.7 : 1 }}>
            {loading ? '⏳ Verifying…' : '→ Sign In as Employee'}
          </button>
        </div>
        <div style={{ marginTop: 14, padding: '10px 14px', background: 'var(--bg3)', borderRadius: 10, fontSize: 11, color: 'var(--dim)', textAlign: 'center' }}>
          💡 Demo: <strong>arjun@nexus.io</strong> / <strong>123456</strong>
        </div>
      </div>
    </div>
  )
}
