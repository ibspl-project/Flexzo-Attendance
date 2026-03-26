import { useState } from 'react'
import { useApp } from '../../context/AppContext'

const LEAVE_TYPES = ['Sick Leave', 'Casual Leave', 'Emergency Leave', 'Maternity Leave', 'Paternity Leave', 'Others']

const S = {
  approved: { bg: '#ECFDF5', color: '#065F46', border: '#6EE7B7', dot: '#10B981', label: 'Approved' },
  rejected: { bg: '#FEF2F2', color: '#7F1D1D', border: '#FCA5A5', dot: '#EF4444', label: 'Rejected' },
  pending:  { bg: '#FFFBEB', color: '#78350F', border: '#FCD34D', dot: '#F59E0B', label: 'Pending'  },
}

function StatusPill({ status }) {
  const c = S[status] || S.pending
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      background: c.bg, color: c.color, border: `1.5px solid ${c.border}`,
      borderRadius: 99, padding: '4px 11px', fontSize: 10.5, fontWeight: 800,
      whiteSpace: 'nowrap', boxShadow: `0 1px 4px ${c.dot}22`,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: c.dot, flexShrink: 0, animation: status === 'pending' ? 'lv-pulse 1.6s ease-in-out infinite' : 'none' }} />
      {c.label}
    </span>
  )
}

function fmtDate(d) {
  if (!d) return '—'
  const [y, m, day] = d.split('-')
  return `${day}-${m}-${y}`
}

// ── Request card ──────────────────────────────────────────────────────
function RequestCard({ r, kind }) {
  const [hov, setHov] = useState(false)
  const isLeave = kind === 'leave'
  const avBg = r.status === 'approved' ? 'linear-gradient(135deg,#059669,#34D399)' : r.status === 'rejected' ? 'linear-gradient(135deg,#DC2626,#F87171)' : 'linear-gradient(135deg,#D97706,#FBBF24)'

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'flex', alignItems: 'flex-start', gap: 14,
        padding: '14px 16px', borderRadius: 14,
        border: `1.5px solid ${hov ? (S[r.status]?.border || 'var(--border)') : 'var(--border)'}`,
        background: hov ? '#FAFCFF' : '#fff',
        transition: 'all 0.18s ease',
        boxShadow: hov ? '0 4px 16px rgba(37,99,235,0.08)' : 'none',
      }}
    >
      {/* Avatar */}
      <div style={{ width: 40, height: 40, borderRadius: 12, background: avBg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800, color: '#fff', flexShrink: 0, boxShadow: `0 3px 8px ${S[r.status]?.dot || '#F59E0B'}38` }}>
        {isLeave ? r.type?.split(' ').map(w => w[0]).join('').slice(0, 2) : '⏱'}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
          <span style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--text)' }}>{isLeave ? r.type : 'Permission'}</span>
          {isLeave
            ? <span style={{ background: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE', borderRadius: 6, padding: '2px 8px', fontSize: 10.5, fontWeight: 700 }}>{r.days} day{r.days > 1 ? 's' : ''}</span>
            : <span style={{ background: '#ECFEFF', color: '#0E7490', border: '1px solid #A5F3FC', borderRadius: 6, padding: '2px 8px', fontSize: 10.5, fontWeight: 700 }}>{r.hours}h</span>
          }
        </div>
        <div style={{ fontSize: 11.5, color: 'var(--dim)', fontFamily: "'JetBrains Mono',monospace", marginBottom: r.reason ? 6 : 0 }}>
          {isLeave ? `${fmtDate(r.from)} → ${fmtDate(r.to)}` : `${fmtDate(r.date)} · ${r.from} – ${r.to}`}
        </div>
        {r.reason && (
          <div style={{ fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.5, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
            {r.reason}
          </div>
        )}
      </div>

      <StatusPill status={r.status} />
    </div>
  )
}

// ── Status panel with tab filter ──────────────────────────────────────
function RequestPanel({ leaves, perms }) {
  const [tab, setTab] = useState('all')
  const [kind, setKind] = useState('leave') // 'leave' | 'perm'

  const all = kind === 'leave' ? leaves : perms

  const counts = {
    all:      all.length,
    pending:  all.filter(r => r.status === 'pending').length,
    approved: all.filter(r => r.status === 'approved').length,
    rejected: all.filter(r => r.status === 'rejected').length,
  }

  const visible = tab === 'all'      ? all
    : tab === 'pending'  ? all.filter(r => r.status === 'pending')
    : tab === 'approved' ? all.filter(r => r.status === 'approved')
    : all.filter(r => r.status === 'rejected')

  const TABS = [
    { key: 'all',      label: 'All',      count: counts.all,      dot: '#94A3B8' },
    { key: 'pending',  label: 'Pending',  count: counts.pending,  dot: '#F59E0B' },
    { key: 'approved', label: 'Approved', count: counts.approved, dot: '#10B981' },
    { key: 'rejected', label: 'Rejected', count: counts.rejected, dot: '#EF4444' },
  ]

  return (
    <div className="card" style={{ borderRadius: 18, overflow: 'hidden' }}>
      {/* Kind switcher */}
      <div style={{ display: 'flex', gap: 8, padding: '14px 18px 0', background: '#FAFCFF' }}>
        {[
          { key: 'leave', label: '🌿 Leave Requests', count: leaves.length },
          { key: 'perm',  label: '⏱ Permissions',     count: perms.length  },
        ].map(k => (
          <button key={k.key} onClick={() => { setKind(k.key); setTab('all') }} style={{
            padding: '8px 16px', borderRadius: '10px 10px 0 0', fontSize: 12.5, fontWeight: 700,
            cursor: 'pointer', fontFamily: 'inherit', border: 'none',
            background: kind === k.key ? '#fff' : 'transparent',
            color: kind === k.key ? 'var(--text)' : 'var(--dim)',
            boxShadow: kind === k.key ? '0 -1px 0 0 var(--border), 1px 0 0 var(--border), -1px 0 0 var(--border)' : 'none',
            transition: 'all 0.15s',
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            {k.label}
            <span style={{ background: kind === k.key ? '#EFF6FF' : 'var(--bg3)', color: kind === k.key ? '#2563EB' : 'var(--dim)', borderRadius: 99, fontSize: 10, fontWeight: 900, padding: '1px 7px' }}>{k.count}</span>
          </button>
        ))}
      </div>

      {/* Tab bar */}
      <div style={{ display: 'flex', gap: 2, padding: '8px 14px', borderBottom: '1px solid var(--border)', background: '#fff', borderTop: '1.5px solid var(--border)' }}>
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} style={{
            flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            padding: '6px 10px', borderRadius: 9, fontSize: 11.5, fontWeight: 700,
            cursor: 'pointer', fontFamily: 'inherit', border: 'none',
            background: tab === t.key ? '#EFF6FF' : 'transparent',
            color: tab === t.key ? '#2563EB' : 'var(--dim)',
            boxShadow: tab === t.key ? '0 0 0 1.5px #BFDBFE' : 'none',
            transition: 'all 0.15s ease',
          }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: t.dot, flexShrink: 0 }} />
            {t.label}
            <span style={{ background: tab === t.key ? '#BFDBFE' : 'var(--bg3)', color: tab === t.key ? '#1D4ED8' : 'var(--dim)', borderRadius: 99, padding: '1px 7px', fontSize: 10, fontWeight: 900 }}>{t.count}</span>
          </button>
        ))}
      </div>

      {/* Request cards */}
      <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {visible.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 20px' }}>
            <div style={{ fontSize: 42, marginBottom: 12 }}>{tab === 'pending' ? '⏳' : tab === 'approved' ? '✅' : tab === 'rejected' ? '❌' : kind === 'leave' ? '📋' : '⏱'}</div>
            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--muted)', marginBottom: 6 }}>No {tab === 'all' ? '' : tab + ' '}requests</div>
            <div style={{ fontSize: 12, color: 'var(--dim)' }}>
              {tab === 'all' ? `Click "Apply ${kind === 'leave' ? 'Leave' : 'Permission'}" to submit your first request` : `No ${tab} requests found`}
            </div>
          </div>
        ) : visible.map(r => (
          <RequestCard key={r.id} r={r} kind={kind} />
        ))}
      </div>
    </div>
  )
}

export default function EmpLeave() {
  const { currentUser, leaveRequests, addLeave, permissions, addPermission } = useApp()
  const [showLeave, setShowLeave] = useState(false)
  const [showPerm, setShowPerm]   = useState(false)

  const [leaveType, setLeaveType]   = useState('Sick Leave')
  const [customLeaveType, setCustomLeaveType] = useState('')
  const [fromDate, setFromDate]     = useState('')
  const [toDate, setToDate]         = useState('')
  const [reason, setReason]         = useState('')

  const [pDate, setPDate] = useState('')
  const [pFrom, setPFrom] = useState('10:00')
  const [pTo,   setPTo]   = useState('12:00')
  const [pRsn,  setPRsn]  = useState('')

  const myLeaves = [...leaveRequests.filter(r => r.employee === currentUser?.name)].sort((a, b) => b.id - a.id)
  const myPerms  = [...permissions.filter(p => p.employee === currentUser?.name)].sort((a, b) => b.id - a.id)

  const calcDays = (from, to) => {
    if (!from || !to) return 0
    return Math.max(1, Math.round((new Date(to) - new Date(from)) / 86400000) + 1)
  }

  const submitLeave = () => {
    if (!fromDate || !toDate) return
    const finalType = leaveType === 'Others' ? (customLeaveType.trim() || 'Others') : leaveType
    addLeave({ employee: currentUser?.name, type: finalType, from: fromDate, to: toDate, days: calcDays(fromDate, toDate), reason })
    setShowLeave(false)
    setLeaveType('Sick Leave'); setCustomLeaveType(''); setFromDate(''); setToDate(''); setReason('')
  }

  const submitPerm = () => {
    if (!pDate) return
    const [fh, fm] = pFrom.split(':').map(Number)
    const [th, tm] = pTo.split(':').map(Number)
    const hours = Math.max(0, ((th * 60 + tm) - (fh * 60 + fm)) / 60)
    addPermission({ employee: currentUser?.name, date: pDate, from: pFrom, to: pTo, hours: +hours.toFixed(1), reason: pRsn })
    setShowPerm(false); setPDate(''); setPRsn('')
  }

  const sickUsed   = myLeaves.filter(l => l.type === 'Sick Leave'   && l.status === 'approved').reduce((a, l) => a + l.days, 0)
  const casualUsed = myLeaves.filter(l => l.type === 'Casual Leave' && l.status === 'approved').reduce((a, l) => a + l.days, 0)
  const sickTotal = 12, casualTotal = 10
  const permHours = myPerms.filter(p => p.status === 'approved').reduce((a, p) => a + p.hours, 0)

  return (
    <div style={{ animation: 'pgIn 0.22s ease' }}>
      <div className="ph">
        <div>
          <div className="ptitle">Leave & Permission</div>
          <div className="psubt">Apply for leave or permission and track your requests</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-p" onClick={() => setShowLeave(true)} style={{ padding: '9px 18px', fontSize: 12.5, fontWeight: 800 }}>+ Apply Leave</button>
          <button className="btn btn-g" onClick={() => setShowPerm(true)}  style={{ padding: '9px 18px', fontSize: 12.5, fontWeight: 800 }}>⏱ Permission</button>
        </div>
      </div>

      {/* Leave Balance Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 22 }}>
        {[
          { label: 'Sick Leave',    used: sickUsed,   total: sickTotal,   color: '#DC2626', bg: '#FEF2F2', border: '#FCA5A5', icon: '🤒' },
          { label: 'Casual Leave',  used: casualUsed, total: casualTotal, color: '#2563EB', bg: '#EFF6FF', border: '#BFDBFE', icon: '🌴' },
          { label: 'Perm. Hours',   used: permHours,  total: 8,           color: '#7C3AED', bg: '#F5F3FF', border: '#DDD6FE', icon: '⏱',  unit: 'h', isHours: true },
        ].map(b => {
          const remaining = b.isHours ? Math.max(0, b.total - b.used) : b.total - b.used
          const pct = Math.min(100, Math.round(((b.total - remaining) / b.total) * 100))
          return (
            <div key={b.label} style={{ background: b.bg, border: `1.5px solid ${b.border}`, borderRadius: 16, padding: '16px 18px' }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = `0 8px 22px ${b.color}28` }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none' }}
              style={{ background: b.bg, border: `1.5px solid ${b.border}`, borderRadius: 16, padding: '16px 18px', transition: 'all 0.2s' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 800, color: b.color, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 4 }}>{b.label}</div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: b.color, lineHeight: 1 }}>
                    {b.isHours ? `${remaining.toFixed(1)}h` : remaining}
                    <span style={{ fontSize: 12, fontWeight: 600, opacity: 0.65 }}>/{b.total}{b.unit || ''}</span>
                  </div>
                </div>
                <div style={{ width: 32, height: 32, borderRadius: 9, background: `${b.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>{b.icon}</div>
              </div>
              <div style={{ height: 6, background: `${b.color}20`, borderRadius: 99, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${pct}%`, background: `linear-gradient(90deg,${b.color},${b.color}bb)`, borderRadius: 99, transition: 'width 0.8s cubic-bezier(0.4,0,0.2,1)' }} />
              </div>
              <div style={{ fontSize: 10.5, color: b.color, opacity: 0.7, fontWeight: 600, marginTop: 5 }}>
                {b.isHours ? `${b.used.toFixed(1)}h used` : `${b.used} used`}
              </div>
            </div>
          )
        })}
      </div>

      {/* Request Panels */}
      <RequestPanel leaves={myLeaves} perms={myPerms} />

      {/* Apply Leave Modal */}
      {showLeave && (
        <div className="modal-bg" onClick={e => e.target === e.currentTarget && setShowLeave(false)}>
          <div className="modal-box" style={{ animation: 'modalIn 0.22s ease' }}>
            <div className="mh">
              <div>
                <div className="mt">Apply for Leave</div>
                <div style={{ fontSize: 12, color: 'var(--dim)', marginTop: 3 }}>Your manager will review and respond</div>
              </div>
              <button className="mc" onClick={() => setShowLeave(false)}>×</button>
            </div>

            <div className="fld">
              <label>Leave Type</label>
              <select value={leaveType} onChange={e => setLeaveType(e.target.value)}>
                {LEAVE_TYPES.map(t => <option key={t} value={t}>{t === 'Others' ? '✦ Others (Custom)' : t}</option>)}
              </select>
              {leaveType === 'Others' && (
                <input className="dept-custom-input" placeholder="Enter leave type…" value={customLeaveType} onChange={e => setCustomLeaveType(e.target.value)} autoFocus />
              )}
            </div>

            <div className="g2">
              <div className="fld"><label>From Date</label><input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} /></div>
              <div className="fld"><label>To Date</label><input type="date" value={toDate} min={fromDate} onChange={e => setToDate(e.target.value)} /></div>
            </div>

            {fromDate && toDate && (
              <div style={{ background: '#EFF6FF', border: '1.5px solid #BFDBFE', borderRadius: 10, padding: '10px 14px', marginBottom: 14, fontSize: 13, color: '#2563EB', fontWeight: 600 }}>
                📅 Duration: {calcDays(fromDate, toDate)} day{calcDays(fromDate, toDate) > 1 ? 's' : ''}
              </div>
            )}

            <div className="fld">
              <label>Reason</label>
              <textarea rows={3} placeholder="Brief reason for your leave request…" value={reason} onChange={e => setReason(e.target.value)} />
            </div>

            <div className="mf">
              <button className="btn btn-g" onClick={() => setShowLeave(false)}>Cancel</button>
              <button className="btn btn-p" onClick={submitLeave} disabled={!fromDate || !toDate} style={{ opacity: (!fromDate || !toDate) ? 0.55 : 1 }}>Submit Request</button>
            </div>
          </div>
        </div>
      )}

      {/* Permission Modal */}
      {showPerm && (
        <div className="modal-bg" onClick={e => e.target === e.currentTarget && setShowPerm(false)}>
          <div className="modal-box" style={{ animation: 'modalIn 0.22s ease' }}>
            <div className="mh">
              <div>
                <div className="mt">Apply for Permission</div>
                <div style={{ fontSize: 12, color: 'var(--dim)', marginTop: 3 }}>Request time off during the working day</div>
              </div>
              <button className="mc" onClick={() => setShowPerm(false)}>×</button>
            </div>

            <div className="fld"><label>Date</label><input type="date" value={pDate} onChange={e => setPDate(e.target.value)} /></div>
            <div className="g2">
              <div className="fld"><label>From Time</label><input type="time" value={pFrom} onChange={e => setPFrom(e.target.value)} /></div>
              <div className="fld"><label>To Time</label><input type="time" value={pTo} onChange={e => setPTo(e.target.value)} /></div>
            </div>
            <div className="fld"><label>Reason</label><textarea rows={3} placeholder="Brief reason…" value={pRsn} onChange={e => setPRsn(e.target.value)} /></div>

            <div className="mf">
              <button className="btn btn-g" onClick={() => setShowPerm(false)}>Cancel</button>
              <button className="btn btn-p" onClick={submitPerm} disabled={!pDate} style={{ opacity: !pDate ? 0.55 : 1 }}>Submit Permission</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes lv-pulse { 0%,100% { opacity:1; transform:scale(1); } 50% { opacity:0.4; transform:scale(1.5); } }
        @keyframes modalIn  { from { opacity:0; transform:scale(0.94) translateY(10px); } to { opacity:1; transform:none; } }
      `}</style>
    </div>
  )
}
