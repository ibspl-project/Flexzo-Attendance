import { useState } from 'react'
import { useApp } from '../../context/AppContext'

export default function AdminProfile() {
  const { currentUser, updateUser } = useApp()
  const [editing, setEditing] = useState(false)
  const [pwdOpen, setPwdOpen] = useState(false)
  const [name, setName] = useState(currentUser?.name || '')
  const [email, setEmail] = useState(currentUser?.email || '')
  const [phone, setPhone] = useState(currentUser?.phone || '')
  const [position, setPosition] = useState(currentUser?.position || '')

  const save = () => {
    const av = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    updateUser({ name, email, phone, position, av })
    setEditing(false)
  }

  return (
    <div>
      <div className="ph"><div><div className="ptitle">Admin Profile</div><div className="psubt">Manage your admin account</div></div></div>

      <div className="card" style={{ marginBottom: 12 }}>
        <div className="ph-hero">
          <div className="pav-wrap">
            <div className="pav" style={{ background: 'linear-gradient(135deg,#2dd4bf,#38bdf8)' }}>{currentUser?.av || 'AU'}</div>
            <div className="pav-cam">📷</div>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.01em' }}>{currentUser?.name}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>{currentUser?.position || 'HR Administrator'}</div>
            <div style={{ marginTop: 8 }}><span className="bdg bt">Admin</span></div>
          </div>
          <button className="btn btn-g btn-sm" onClick={() => setEditing(!editing)}>{editing ? '✕ Cancel' : '✏ Edit'}</button>
        </div>
      </div>

      <div className="card card-p" style={{ marginBottom: 12 }}>
        <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: 14 }}>Account Information</div>
        {!editing ? (
          <div>
            {[['Full Name', currentUser?.name], ['Email', currentUser?.email], ['Phone', currentUser?.phone || '—'], ['Role', currentUser?.position || 'HR Administrator']].map(([l, v]) => (
              <div key={l} style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, color: 'var(--dim)', marginBottom: 4, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{l}</div>
                <div style={{ color: 'var(--text)', fontWeight: 600, fontSize: 14 }}>{v}</div>
              </div>
            ))}
          </div>
        ) : (
          <div>
            <div className="g2">
              <div className="fld"><label>Full Name</label><input value={name} onChange={e => setName(e.target.value)} /></div>
              <div className="fld"><label>Email</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
            </div>
            <div className="g2">
              <div className="fld"><label>Phone</label><input value={phone} onChange={e => setPhone(e.target.value)} /></div>
              <div className="fld"><label>Role</label><input value={position} onChange={e => setPosition(e.target.value)} /></div>
            </div>
            <button className="btn btn-p" onClick={save}>Save Changes</button>
          </div>
        )}
      </div>

      <div className="card card-p">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(45,212,191,.15)', border: '1px solid rgba(45,212,191,.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🔒</div>
            <div>
              <div style={{ fontWeight: 700, color: 'var(--text)', fontSize: 13 }}>Password</div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>Last changed 30 days ago</div>
            </div>
          </div>
          <button className="btn btn-g btn-sm" onClick={() => setPwdOpen(!pwdOpen)}>{pwdOpen ? 'Cancel' : 'Change'}</button>
        </div>
        {pwdOpen && (
          <div style={{ marginTop: 14 }}>
            <div className="fld"><label>Current Password</label><input type="password" placeholder="••••••••" /></div>
            <div className="fld"><label>New Password</label><input type="password" placeholder="••••••••" /></div>
            <div className="fld"><label>Confirm Password</label><input type="password" placeholder="••••••••" /></div>
            <button className="btn btn-p" style={{ width: '100%', justifyContent: 'center' }}>Update Password</button>
          </div>
        )}
      </div>
    </div>
  )
}
