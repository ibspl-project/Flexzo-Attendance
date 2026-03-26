import { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { DEPT_OPTIONS } from '../../data/mockData'
import RegistrationCamera from '../../components/RegistrationCamera'

const CITIES = ['Chennai', 'Bangalore', 'Mumbai', 'Hyderabad', 'Delhi', 'Kolkata']

export default function EmpProfile() {
  const { currentUser, updateUser, registerFace, hasFaceRegistered, biometricProfiles } = useApp()
  const [editing, setEditing] = useState(false)
  const [showFaceReg, setShowFaceReg] = useState(false)
  const faceRegistered = hasFaceRegistered(currentUser?.email || currentUser?.id)
  const [name, setName] = useState(currentUser?.name || '')
  const [email, setEmail] = useState(currentUser?.email || '')
  const [phone, setPhone] = useState(currentUser?.phone || '')
  const [city, setCity]   = useState(currentUser?.city  || 'Chennai')
  const [deptSel, setDeptSel] = useState(() => {
    const d = currentUser?.dept || ''
    return DEPT_OPTIONS.includes(d) ? d : (d ? 'Others' : 'Engineering')
  })
  const [customDept, setCustomDept] = useState(() => {
    const d = currentUser?.dept || ''
    return DEPT_OPTIONS.includes(d) ? '' : d
  })
  const [position, setPosition] = useState(currentUser?.position || '')

  const save = () => {
    const finalDept = deptSel === 'Others' ? (customDept.trim() || 'Others') : deptSel === 'None' ? '—' : deptSel
    const av = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    updateUser({ name, email, phone, dept: finalDept, position, city, av })
    setEditing(false)
  }

  const displayDept = currentUser?.dept === '—' ? 'None' : (currentUser?.dept || '—')

  return (
    <div>
      <div className="ph"><div><div className="ptitle">My Profile</div><div className="psubt">Manage your personal information</div></div></div>

      <div className="card" style={{ marginBottom: 12 }}>
        <div className="ph-hero">
          <div className="pav-wrap">
            <div className="pav" style={{ background: 'linear-gradient(135deg,#7C5CBF,#9B7DE0)' }}>{currentUser?.av || '--'}</div>
            <div className="pav-cam">📷</div>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 19, fontWeight: 800, color: '#111827', letterSpacing: '-0.01em' }}>{currentUser?.name}</div>
            <div style={{ fontSize: 12, color: '#374151', marginTop: 3, fontWeight: 500 }}>{currentUser?.position} · {displayDept}</div>
            <div style={{ fontSize: 11, color: '#6B7280', marginTop: 6 }}>
              📍 {currentUser?.city || 'Chennai'} · Joined {currentUser?.joined || 'recently'}
            </div>
          </div>
          <button className="btn btn-g btn-sm" onClick={() => setEditing(!editing)}>{editing ? '✕ Cancel' : '✏ Edit'}</button>
        </div>
      </div>

      <div className="card card-p" style={{ marginBottom: 12 }}>
        <div style={{ fontWeight: 700, color: '#1F2937', marginBottom: 14, fontSize: 15 }}>Personal Information</div>
        {!editing ? (
          <div>
            {[
              ['Full Name', currentUser?.name],
              ['Email', currentUser?.email],
              ['Phone', currentUser?.phone || '—'],
              ['Department', displayDept],
              ['Role', currentUser?.position || '—'],
              ['City', currentUser?.city || '—'],
            ].map(([l, v]) => (
              <div key={l} style={{ marginBottom: 13 }}>
                <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 4, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{l}</div>
                <div style={{ color: '#111827', fontWeight: 600, fontSize: 14 }}>{v}</div>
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
              <div className="fld">
                <label>City</label>
                <select value={city} onChange={e => setCity(e.target.value)}>
                  {CITIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="g2">
              <div className="fld">
                <label>Department</label>
                <select value={deptSel} onChange={e => setDeptSel(e.target.value)}>
                  {DEPT_OPTIONS.map(d => (
                    <option key={d} value={d}>{d === 'None' ? '— None' : d === 'Others' ? '✦ Others (Custom)' : d}</option>
                  ))}
                </select>
                {deptSel === 'Others' && (
                  <input className="dept-custom-input" value={customDept} onChange={e => setCustomDept(e.target.value)} placeholder="Type your department name…" autoFocus />
                )}
              </div>
              <div className="fld"><label>Role / Title</label><input value={position} onChange={e => setPosition(e.target.value)} /></div>
            </div>
            <button className="btn btn-p" onClick={save}>Save Changes</button>
          </div>
        )}
      </div>

      <div className="card card-p">
        <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:14 }}>
          <div style={{ width:40, height:40, borderRadius:10, background: faceRegistered ? 'rgba(22,163,74,0.15)' : 'rgba(124,92,191,0.15)', border:`1px solid ${faceRegistered ? 'rgba(22,163,74,0.3)' : 'rgba(124,92,191,0.25)'}`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>
            {faceRegistered ? '✅' : '🖐'}
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontWeight:700, color:'#111827', fontSize:13 }}>Face Recognition</div>
            <div style={{ fontSize:11, color:'#6B7280', marginTop:2 }}>Biometric attendance verification</div>
          </div>
          <button className="btn btn-g btn-sm" onClick={() => setShowFaceReg(true)}
            style={{ fontSize:11.5, padding:'6px 14px' }}>
            {faceRegistered ? '↺ Re-register' : '+ Register Face'}
          </button>
        </div>

        {faceRegistered ? (
          <div style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 14px', borderRadius:11, background:'rgba(22,163,74,0.08)', border:'1px solid rgba(22,163,74,0.22)' }}>
            {/* thumbnail */}
            {biometricProfiles[currentUser?.email || currentUser?.id]?.photoThumb ? (
              <img src={biometricProfiles[currentUser?.email || currentUser?.id].photoThumb}
                alt="face" style={{ width:36, height:36, borderRadius:9, objectFit:'cover', border:'2px solid rgba(22,163,74,0.4)', flexShrink:0 }}/>
            ) : (
              <div style={{ width:36, height:36, borderRadius:9, background:'rgba(22,163,74,0.18)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>✓</div>
            )}
            <div style={{ flex:1 }}>
              <div style={{ fontSize:12.5, fontWeight:700, color:'#15803D' }}>Face profile registered</div>
              <div style={{ fontSize:11, color:'#6B7280', marginTop:2 }}>
                {biometricProfiles[currentUser?.email || currentUser?.id]?.registeredAt
                  ? `Registered ${new Date(biometricProfiles[currentUser?.email || currentUser?.id].registeredAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}`
                  : 'Active — used for attendance check-in/out'
                }
              </div>
            </div>
            <span style={{ fontSize:11, fontWeight:700, color:'#15803D', background:'#DCFCE7', border:'1px solid #86EFAC', borderRadius:99, padding:'3px 10px' }}>● Active</span>
          </div>
        ) : (
          <div style={{ padding:'12px 14px', borderRadius:11, background:'rgba(245,158,11,0.08)', border:'1px solid rgba(245,158,11,0.22)' }}>
            <div style={{ fontSize:12.5, fontWeight:700, color:'#D97706', marginBottom:4 }}>⚠ No face profile registered</div>
            <div style={{ fontSize:11.5, color:'#6B7280', lineHeight:1.6 }}>Register your face to enable biometric verification during attendance check-in and check-out.</div>
          </div>
        )}
      </div>

      {/* Face Registration Modal */}
      {showFaceReg && (
        <RegistrationCamera
          user={{ name: currentUser?.name, email: currentUser?.email, dept: currentUser?.dept }}
          onComplete={({ template, photoThumb }) => {
            registerFace(
              currentUser?.email || currentUser?.id,
              currentUser?.name,
              template,
              photoThumb,
            )
            setShowFaceReg(false)
          }}
          onSkip={() => setShowFaceReg(false)}
        />
      )}
    </div>
  )
}
