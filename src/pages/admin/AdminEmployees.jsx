import { useState, useRef, useEffect } from 'react'
import { useApp } from '../../context/AppContext'
import { DEPT_OPTIONS, DEPT_TREE } from '../../data/mockData'

const KNOWN_DEPTS = ['All','Engineering','Design','Marketing','HR','Finance','Operations','IT','Sales']

const ROLE_OPTIONS = [
  'Software Engineer','Senior Engineer','Lead Engineer','Engineering Manager',
  'UI Designer','UX Designer','Lead Designer',
  'Marketing Manager','Marketing Executive',
  'HR Specialist','HR Manager',
  'Financial Analyst','Finance Manager',
  'Sales Executive','Sales Manager',
  'DevOps Engineer','Data Analyst','Product Manager','Mobile Developer',
  'Operations Manager','Others',
]

export default function AdminEmployees() {
  const { employees, addEmployee, updateEmployee, deleteEmployee } = useApp()
  const [deptF, setDeptF]     = useState('All')
  const [search, setSearch]   = useState('')
  const [modal, setModal]     = useState(false)
  const [editId, setEditId]   = useState(null)
  const [othersOpen, setOthersOpen] = useState(false)
  const othersRef = useRef(null)

  const [form, setForm] = useState({
    name: '', email: '', phone: '', role: 'Software Engineer', customRole: '',
    dept: 'Engineering', subDept: 'Frontend', customDept: '',
    status: 'active', joined: '', city: 'Chennai', pass: '123456',
  })
  const subDepts = DEPT_TREE[form.dept] || []

  // Departments that exist in employees but are NOT in the known top-bar list
  const extraDepts = [...new Set(
    employees.map(e => e.dept).filter(d => d && !KNOWN_DEPTS.includes(d))
  )].sort()

  // Close dropdown on outside click
  useEffect(() => {
    const h = (e) => { if (othersRef.current && !othersRef.current.contains(e.target)) setOthersOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const filtered = employees.filter(e =>
    (deptF === 'All' || e.dept === deptF) &&
    (e.name.toLowerCase().includes(search.toLowerCase()) || (e.email || '').toLowerCase().includes(search.toLowerCase()))
  )

  const openAdd = () => {
    setEditId(null)
    setForm({ name: '', email: '', phone: '', role: 'Software Engineer', customRole: '', dept: 'Engineering', subDept: 'Frontend', customDept: '', status: 'active', joined: '', city: 'Chennai', pass: '123456' })
    setModal(true)
  }

  const openEdit = (e) => {
    setEditId(e.id)
    const isDeptKnown = DEPT_OPTIONS.includes(e.dept) && e.dept !== 'Others'
    const isRoleKnown = ROLE_OPTIONS.includes(e.role) && e.role !== 'Others'
    setForm({
      name: e.name, email: e.email, phone: e.phone || '',
      status: e.status, joined: e.joined || '', city: e.city || 'Chennai',
      dept: isDeptKnown ? e.dept : 'Others',
      subDept: e.subDept || '',
      customDept: isDeptKnown ? '' : e.dept,
      role: isRoleKnown ? e.role : 'Others',
      customRole: isRoleKnown ? '' : e.role,
    })
    setModal(true)
  }

  const save = () => {
    if (!form.name) return
    const finalDept = form.dept === 'Others' ? (form.customDept.trim() || 'Others') : form.dept
    const finalRole = form.role === 'Others' ? (form.customRole.trim() || 'Others') : form.role
    const av = form.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    const payload = { ...form, dept: finalDept, role: finalRole, av }
    if (editId) updateEmployee(editId, payload)
    else addEmployee(payload)
    setModal(false)
  }

  const f = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const isOtherActive = !KNOWN_DEPTS.includes(deptF) && deptF !== 'All'

  return (
    <div>
      <div className="ph">
        <div>
          <div className="ptitle">Employees</div>
          <div className="psubt">{employees.length} total employees</div>
        </div>
        <button className="btn btn-p" onClick={openAdd}>+ Add Employee</button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18, alignItems: 'center' }}>
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="🔍 Search employees…"
          style={{ background: '#fff', border: '1.5px solid var(--border)', borderRadius: 10, padding: '9px 14px', fontSize: 13, color: 'var(--text)', fontWeight: 500, fontFamily: 'inherit', outline: 'none', width: 240, transition: 'all 0.2s' }}
          onFocus={e => { e.target.style.borderColor = 'var(--accent)'; e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.10)' }}
          onBlur={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.boxShadow = 'none' }}
        />
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {KNOWN_DEPTS.map(d => (
            <div key={d} className={`chip ${deptF === d ? 'on' : ''}`} onClick={() => { setDeptF(d); setOthersOpen(false) }}>{d}</div>
          ))}

          {/* Others dropdown chip */}
          <div ref={othersRef} style={{ position: 'relative' }}>
            <div
              className={`chip ${isOtherActive ? 'on' : ''}`}
              onClick={() => setOthersOpen(o => !o)}
              style={{ display: 'flex', alignItems: 'center', gap: 4 }}
            >
              {isOtherActive ? deptF : 'Others'}
              <span style={{ fontSize: 9, opacity: 0.7, transition: 'transform 0.2s', display: 'inline-block', transform: othersOpen ? 'rotate(180deg)' : 'none' }}>▾</span>
            </div>
            {othersOpen && (
              <div style={{
                position: 'absolute', top: 'calc(100% + 6px)', left: 0,
                background: '#fff', border: '1.5px solid var(--border)',
                borderRadius: 12, boxShadow: '0 8px 28px rgba(0,0,0,0.12)',
                minWidth: 180, zIndex: 100, overflow: 'hidden',
                animation: 'fadeDown 0.15s ease',
              }}>
                {extraDepts.length === 0 ? (
                  <div style={{ padding: '12px 16px', fontSize: 12, color: 'var(--dim)', textAlign: 'center' }}>
                    No extra departments yet
                  </div>
                ) : extraDepts.map(d => (
                  <div
                    key={d}
                    onClick={() => { setDeptF(d); setOthersOpen(false) }}
                    style={{
                      padding: '9px 16px', fontSize: 13, fontWeight: 600, color: deptF === d ? '#2563EB' : 'var(--text)',
                      background: deptF === d ? '#EFF6FF' : 'transparent',
                      cursor: 'pointer', transition: 'background 0.12s',
                    }}
                    onMouseEnter={e => { if (deptF !== d) e.currentTarget.style.background = '#F8FAFF' }}
                    onMouseLeave={e => { if (deptF !== d) e.currentTarget.style.background = 'transparent' }}
                  >
                    {d}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card card-p">
        <div className="tw">
          <table>
            <thead>
              <tr><th>Employee</th><th>Department</th><th>Sub-Dept</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {filtered.map(e => (
                <tr key={e.id}>
                  <td>
                    <div className="ecel">
                      <div className="eav">{e.av}</div>
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--text)', fontSize: 13 }}>{e.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--dim)', marginTop: 2 }}>{e.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 7, padding: '3px 10px', fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>
                      {e.dept || '—'}
                    </span>
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--dim)' }}>{e.subDept || '—'}</td>
                  <td style={{ color: 'var(--muted)', fontSize: 12, fontWeight: 500 }}>{e.role}</td>
                  <td>
                    <span className={`bdg ${e.status === 'active' ? 'bg' : 'br'}`}>
                      {e.status === 'active' ? '● Active' : '○ Inactive'}
                    </span>
                  </td>
                  <td style={{ color: 'var(--dim)', fontSize: 12 }}>{e.joined || '—'}</td>
                  <td>
                    <button className="bip" onClick={() => openEdit(e)} title="Edit" style={{ color: 'var(--accent)' }}>✏</button>
                    <button className="bip" style={{ color: 'var(--red)' }} onClick={() => deleteEmployee(e.id)} title="Delete">🗑</button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--dim)', padding: '36px 0' }}>
                    <div style={{ fontSize: 32, marginBottom: 8 }}>🔍</div>
                    <div style={{ fontWeight: 600, color: 'var(--muted)' }}>No employees found</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {modal && (
        <div className="modal-bg" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal-box" style={{ maxWidth: 540 }}>
            <div className="mh">
              <div>
                <div className="mt">{editId ? 'Edit Employee' : 'Add Employee'}</div>
                <div style={{ fontSize: 12, color: 'var(--dim)', marginTop: 3 }}>Fill in employee details below</div>
              </div>
              <button className="mc" onClick={() => setModal(false)}>×</button>
            </div>

            <div className="g2">
              <div className="fld"><label>Full Name *</label><input value={form.name} onChange={e => f('name', e.target.value)} placeholder="Jane Doe" autoFocus /></div>
              <div className="fld"><label>Email *</label><input type="email" value={form.email} onChange={e => f('email', e.target.value)} placeholder="jane@company.com" /></div>
            </div>
            {!editId && (
              <div className="fld">
                <label>Login Password</label>
                <input type="text" value={form.pass || '123456'} onChange={e => f('pass', e.target.value)} placeholder="Default: 123456" />
                <div style={{ fontSize: 11, color: 'var(--dim)', marginTop: 5 }}>Employee uses this to log in.</div>
              </div>
            )}
            <div className="g2">
              <div className="fld"><label>Phone</label><input value={form.phone} onChange={e => f('phone', e.target.value)} placeholder="+91 98765 43210" /></div>
              <div className="fld">
                <label>Status</label>
                <select value={form.status} onChange={e => f('status', e.target.value)}>
                  <option value="active">● Active</option>
                  <option value="inactive">○ Inactive</option>
                </select>
              </div>
            </div>
            <div className="g2">
              <div className="fld">
                <label>Department</label>
                <select value={form.dept} onChange={e => { f('dept', e.target.value); f('subDept', '') }}>
                  {DEPT_OPTIONS.map(d => <option key={d} value={d}>{d === 'Others' ? '✦ Others (Custom)' : d}</option>)}
                </select>
                {form.dept === 'Others' && (
                  <input className="dept-custom-input" value={form.customDept} onChange={e => f('customDept', e.target.value)} placeholder="Enter department name…" autoFocus />
                )}
              </div>
              <div className="fld">
                <label>Sub-Department</label>
                <select value={form.subDept} onChange={e => f('subDept', e.target.value)}>
                  <option value="">— Select sub-dept</option>
                  {subDepts.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="g2">
              <div className="fld">
                <label>Role / Title</label>
                <select value={form.role} onChange={e => f('role', e.target.value)}>
                  {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r === 'Others' ? '✦ Others (Custom)' : r}</option>)}
                </select>
                {form.role === 'Others' && (
                  <input className="dept-custom-input" value={form.customRole} onChange={e => f('customRole', e.target.value)} placeholder="Enter role / title…" autoFocus />
                )}
              </div>
              <div className="fld"><label>Join Date</label><input type="date" value={form.joined} onChange={e => f('joined', e.target.value)} /></div>
            </div>
            <div className="fld">
              <label>City</label>
              <select value={form.city} onChange={e => f('city', e.target.value)}>
                {['Chennai','Bangalore','Mumbai','Hyderabad','Delhi','Kolkata'].map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="mf">
              <button className="btn btn-g" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-p" onClick={save} disabled={!form.name} style={{ opacity: !form.name ? 0.55 : 1 }}>
                {editId ? '✓ Save Changes' : '+ Add Employee'}
              </button>
            </div>
          </div>
        </div>
      )}
      <style>{`@keyframes fadeDown { from { opacity:0; transform:translateY(-6px); } to { opacity:1; transform:translateY(0); } }`}</style>
    </div>
  )
}
