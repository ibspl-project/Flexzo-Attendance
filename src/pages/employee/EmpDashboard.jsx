import { useState, useEffect, useRef, useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import CameraCheckIn from '../../components/CameraCheckIn'
import AttendanceViewModal from '../../components/AttendanceViewModal'

function fmt(s) {
  return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

// ── Donut chart using SVG ─────────────────────────────────────────────
function DonutChart({ segments, size = 100, stroke = 14 }) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const total = segments.reduce((s, seg) => s + seg.value, 0) || 1
  let offset = 0

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
      {segments.map((seg, i) => {
        const dash = (seg.value / total) * circ
        const gap  = circ - dash
        const el = (
          <circle
            key={i}
            cx={size / 2} cy={size / 2} r={r}
            fill="none"
            stroke={seg.color}
            strokeWidth={stroke}
            strokeDasharray={`${dash} ${gap}`}
            strokeDashoffset={-offset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 0.8s cubic-bezier(0.4,0,0.2,1)' }}
          />
        )
        offset += dash
        return el
      })}
    </svg>
  )
}

// ── Stat card ─────────────────────────────────────────────────────────
function StatCard({ label, value, icon, color, bg, border, sub, delay = 0 }) {
  const [vis, setVis] = useState(false)
  useEffect(() => { const t = setTimeout(() => setVis(true), delay); return () => clearTimeout(t) }, [delay])
  return (
    <div
      className="card card-hover"
      style={{
        padding: '20px 22px', position: 'relative', overflow: 'hidden',
        background: `linear-gradient(145deg,#fff 50%,${bg} 100%)`,
        border: `1.5px solid ${border}`,
        opacity: vis ? 1 : 0, transform: vis ? 'none' : 'translateY(12px)',
        transition: 'opacity 0.35s ease, transform 0.35s ease, box-shadow 0.2s',
        cursor: 'default',
        boxShadow: `0 2px 8px ${color}14`,
      }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = `0 12px 32px ${color}26, 0 4px 12px rgba(0,0,0,0.06)`; e.currentTarget.style.transform = 'translateY(-4px)' }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = `0 2px 8px ${color}14`; e.currentTarget.style.transform = vis ? 'none' : 'translateY(12px)' }}
    >
      {/* Top accent bar */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: color, borderRadius: '16px 16px 0 0', opacity: 0.85 }} />
      <div style={{ position: 'absolute', top: -18, right: -18, width: 80, height: 80, borderRadius: '50%', background: `${color}10`, pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', top: 16, right: 16, width: 38, height: 38, borderRadius: 11, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, border: `1.5px solid ${border}`, boxShadow: `0 2px 8px ${color}20` }}>{icon}</div>
      <div style={{ fontSize: 10, fontWeight: 800, color, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8, opacity: 0.85 }}>{label}</div>
      <div className="widget-number" style={{ fontSize: 34, fontWeight: 900, color, lineHeight: 1, letterSpacing: '-0.02em' }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color, opacity: 0.7, marginTop: 5, fontWeight: 700 }}>{sub}</div>}
    </div>
  )
}

// ── Activity item ─────────────────────────────────────────────────────
function ActivityItem({ icon, label, sub, status, color }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '9px 0', borderBottom: '1px solid var(--border)' }}
      className="last:border-0">
      <div style={{ width: 32, height: 32, borderRadius: 10, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0, border: `1px solid ${color}28` }}>{icon}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: 'var(--dim)', marginTop: 2 }}>{sub}</div>}
      </div>
      {status && (
        <span style={{
          fontSize: 10.5, fontWeight: 800, padding: '3px 9px', borderRadius: 99, flexShrink: 0,
          background: status === 'approved' ? '#DCFCE7' : status === 'rejected' ? '#FEE2E2' : '#FEF3C7',
          color:      status === 'approved' ? '#15803D' : status === 'rejected' ? '#B91C1C' : '#92400E',
        }}>
          {status === 'approved' ? '✓ Approved' : status === 'rejected' ? '✗ Rejected' : '⏳ Pending'}
        </span>
      )}
    </div>
  )
}

export default function EmpDashboard() {
  const { currentUser, leaveRequests, permissions, attendance, checkIn: doCheckIn, checkOut: doCheckOut, getTodayAttendance } = useApp()
  const ivRef = useRef(null)
  const [elapsed, setElapsed] = useState(0)

  const h = new Date().getHours()
  const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  const greetEmoji = h < 12 ? '☀️' : h < 17 ? '🌤️' : '🌙'

  const todayRec    = getTodayAttendance(currentUser?.id)
  const checkedIn   = !!todayRec?.checkIn && !todayRec?.checkOut
  const canCheckIn  = !todayRec?.checkIn
  const canCheckOut = !!todayRec?.checkIn && !todayRec?.checkOut

  useEffect(() => {
    if (checkedIn && todayRec?.checkIn) {
      const [hh, mm] = todayRec.checkIn.split(':').map(Number)
      const start = new Date(); start.setHours(hh, mm, 0, 0)
      const tick  = () => setElapsed(Math.floor((Date.now() - start.getTime()) / 1000))
      tick(); ivRef.current = setInterval(tick, 1000)
    } else { clearInterval(ivRef.current); setElapsed(0) }
    return () => clearInterval(ivRef.current)
  }, [checkedIn, todayRec?.checkIn])

  const [cameraMode, setCameraMode] = useState(null) // 'in' | 'out' | null
  const [viewRec,    setViewRec]    = useState(false)

  const handleCheckIn  = () => setCameraMode('in')
  const handleCheckOut = () => setCameraMode('out')

  const handleCameraCapture = (photo) => {
    if (cameraMode === 'in')  doCheckIn(currentUser.id, currentUser.name, photo)
    if (cameraMode === 'out') doCheckOut(currentUser.id, photo)
    setCameraMode(null)
  }

  const myLeaves  = leaveRequests.filter(r => r.employee === currentUser?.name)
  const myPerms   = permissions.filter(p => p.employee === currentUser?.name)
  const pending   = myLeaves.filter(l => l.status === 'pending').length
  const approved  = myLeaves.filter(l => l.status === 'approved').length
  const rejected  = myLeaves.filter(l => l.status === 'rejected').length
  const recentLeave = [...myLeaves].sort((a, b) => b.id - a.id)[0]

  const thisMonth = new Date().toISOString().slice(0, 7)
  const myAttThisMonth = attendance.filter(a => a.employeeId === currentUser?.id && a.date?.startsWith(thisMonth))
  const presentDays    = myAttThisMonth.filter(a => a.status === 'present').length
  const absentDays     = myAttThisMonth.filter(a => a.status === 'absent').length
  const permDays       = myAttThisMonth.filter(a => a.status === 'permission').length
  const totalHours     = myAttThisMonth.reduce((s, a) => s + (a.hours || 0), 0)

  // All-time counts (from all records)
  const allMyAtt = attendance.filter(a => a.employeeId === currentUser?.id)
  const allPresent = allMyAtt.filter(a => a.status === 'present').length

  // Recent activity
  const recentActivity = useMemo(() => [
    ...myLeaves.map(l => ({ ...l, kind: 'leave' })),
    ...myPerms.map(p => ({ ...p, kind: 'perm' })),
    ...myAttThisMonth.filter(a => a.checkIn).slice(-3).map(a => ({ ...a, kind: 'att' })),
  ].sort((a, b) => b.id - a.id).slice(0, 6), [myLeaves, myPerms, myAttThisMonth])

  // Donut chart data
  const donutData = [
    { value: presentDays, color: '#16A34A' },
    { value: absentDays,  color: '#EF4444' },
    { value: permDays,    color: '#F59E0B' },
  ]

  return (
    <div>
      {/* ── Greeting Header ── */}
      <div style={{
        background: 'linear-gradient(135deg,#1D4ED8 0%,#2563EB 40%,#3B82F6 70%,#60A5FA 100%)',
        borderRadius: 20, padding: '24px 28px', marginBottom: 20,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16,
        boxShadow: '0 8px 32px rgba(37,99,235,0.28)',
        position: 'relative', overflow: 'hidden',
      }}>
        {/* Decorative orbs */}
        <div style={{ position: 'absolute', top: -30, right: 60, width: 140, height: 140, borderRadius: '50%', background: 'rgba(255,255,255,0.08)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: -40, right: -20, width: 160, height: 160, borderRadius: '50%', background: 'rgba(255,255,255,0.05)', pointerEvents: 'none' }} />

        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </div>
          <div style={{ fontSize: 26, fontWeight: 900, color: '#fff', letterSpacing: '-0.01em', lineHeight: 1.1 }}>
            {greet}, {currentUser?.name?.split(' ')[0]} {greetEmoji}
          </div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)', marginTop: 6, fontWeight: 500 }}>
            {currentUser?.position} · {currentUser?.dept}{currentUser?.subDept ? ` › ${currentUser.subDept}` : ''}
          </div>
        </div>

        {/* Check-In / Check-Out buttons */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {/* Status chip */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255,255,255,0.25)',
            borderRadius: 12, padding: '8px 14px',
          }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: checkedIn ? '#4ADE80' : todayRec?.checkOut ? '#93C5FD' : '#FCD34D', animation: checkedIn ? 'pulse 2s ease-in-out infinite' : 'none' }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: '#fff' }}>
              {checkedIn ? `Working · ${fmt(elapsed)}` : todayRec?.checkOut ? `Done · ${todayRec.hours}h` : 'Not clocked in'}
            </span>
          </div>

          <button
            onClick={handleCheckIn}
            disabled={!canCheckIn}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 7,
              padding: '10px 20px', borderRadius: 12, border: 'none',
              background: canCheckIn ? 'linear-gradient(135deg,#16A34A,#22C55E)' : 'rgba(255,255,255,0.15)',
              color: '#fff', fontSize: 13, fontWeight: 800,
              cursor: canCheckIn ? 'pointer' : 'not-allowed',
              opacity: canCheckIn ? 1 : 0.6,
              boxShadow: canCheckIn ? '0 4px 14px rgba(22,163,74,0.4)' : 'none',
              transition: 'all 0.2s ease', fontFamily: 'inherit',
            }}
            onMouseEnter={e => { if (canCheckIn) { e.currentTarget.style.transform = 'scale(1.04) translateY(-1px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(22,163,74,0.5)' } }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = canCheckIn ? '0 4px 14px rgba(22,163,74,0.4)' : 'none' }}
          >
            ↗ Check In
          </button>

          <button
            onClick={handleCheckOut}
            disabled={!canCheckOut}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 7,
              padding: '10px 20px', borderRadius: 12, border: '1.5px solid rgba(255,255,255,0.3)',
              background: canCheckOut ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.08)',
              color: '#fff', fontSize: 13, fontWeight: 800,
              cursor: canCheckOut ? 'pointer' : 'not-allowed',
              opacity: canCheckOut ? 1 : 0.5,
              transition: 'all 0.2s ease', fontFamily: 'inherit',
              backdropFilter: 'blur(8px)',
            }}
            onMouseEnter={e => { if (canCheckOut) { e.currentTarget.style.background = 'rgba(255,255,255,0.3)'; e.currentTarget.style.transform = 'scale(1.04) translateY(-1px)' } }}
            onMouseLeave={e => { e.currentTarget.style.background = canCheckOut ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.08)'; e.currentTarget.style.transform = 'none' }}
          >
            ↙ Check Out
          </button>
        </div>
      </div>

      {/* Latest leave status banner */}
      {recentLeave && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 14,
          padding: '12px 18px', borderRadius: 14, marginBottom: 16, border: '1.5px solid',
          background: recentLeave.status === 'approved' ? '#DCFCE7' : recentLeave.status === 'rejected' ? '#FEE2E2' : '#FEF3C7',
          borderColor: recentLeave.status === 'approved' ? '#BBF7D0' : recentLeave.status === 'rejected' ? '#FECACA' : '#FDE68A',
        }}>
          <div style={{ fontSize: 22 }}>{recentLeave.status === 'approved' ? '✅' : recentLeave.status === 'rejected' ? '❌' : '⏳'}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text)' }}>Latest Leave: {recentLeave.type}</div>
            <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>{recentLeave.from} → {recentLeave.to} · {recentLeave.days} day{recentLeave.days > 1 ? 's' : ''}</div>
          </div>
          <span style={{
            fontWeight: 800, fontSize: 11.5, padding: '4px 13px', borderRadius: 99,
            background: recentLeave.status === 'approved' ? '#BBF7D0' : recentLeave.status === 'rejected' ? '#FECACA' : '#FDE68A',
            color: recentLeave.status === 'approved' ? '#15803D' : recentLeave.status === 'rejected' ? '#B91C1C' : '#92400E',
          }}>
            {recentLeave.status === 'approved' ? 'Accepted ✓' : recentLeave.status === 'rejected' ? 'Rejected ✗' : 'Pending…'}
          </span>
        </div>
      )}

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 14, marginBottom: 20 }}>
        <StatCard label="Present Days"    value={allPresent}          icon="📅" color="#16A34A" bg="#DCFCE7" border="#BBF7D0" sub="Total recorded"   delay={0}   />
        <StatCard label="Hours Worked"    value={totalHours.toFixed(1)} icon="⏱" color="#2563EB" bg="#EFF6FF" border="#BFDBFE" sub="This month"       delay={60}  />
        <StatCard label="Total Leaves"    value={myLeaves.length}      icon="🌿" color="#7C3AED" bg="#EDE9FE" border="#DDD6FE" sub={`${approved} approved`} delay={120} />
        <StatCard label="Permissions"     value={myPerms.length}       icon="⏱" color="#0891B2" bg="#ECFEFF" border="#A5F3FC" sub={`${myPerms.filter(p => p.status === 'approved').length} approved`} delay={180} />
      </div>

      {/* Main Content: 2-col */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>

        {/* Attendance Summary with donut */}
        <div className="card card-p">
          <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 16, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 28, height: 28, background: '#DCFCE7', borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>📊</span>
            Attendance Summary
            <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--dim)', fontWeight: 500 }}>This month</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            {/* Donut */}
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <DonutChart segments={donutData} size={100} stroke={14} />
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--text)', lineHeight: 1 }}>{presentDays}</div>
                <div style={{ fontSize: 9.5, color: 'var(--dim)', fontWeight: 700 }}>days</div>
              </div>
            </div>

            {/* Legend */}
            <div style={{ flex: 1 }}>
              {[
                { label: 'Present Days',    v: presentDays, color: '#16A34A', bg: '#DCFCE7', border: '#BBF7D0' },
                { label: 'Absent Days',     v: absentDays,  color: '#EF4444', bg: '#FEE2E2', border: '#FECACA' },
                { label: 'Permission Days', v: permDays,    color: '#F59E0B', bg: '#FEF3C7', border: '#FDE68A' },
              ].map(s => (
                <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 8 }}>
                  <span style={{ width: 9, height: 9, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 12, color: 'var(--muted)', flex: 1 }}>{s.label}</span>
                  <span style={{ fontSize: 12, fontWeight: 800, color: s.color, background: s.bg, border: `1px solid ${s.border}`, borderRadius: 7, padding: '2px 8px' }}>{s.v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Today info */}
          {todayRec && (
            <div style={{ marginTop: 14, padding: '10px 14px', background: 'var(--bg3)', borderRadius: 12, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {[
                { label: 'Check In',  v: todayRec.checkIn || '—',  color: '#16A34A' },
                { label: 'Check Out', v: todayRec.checkOut || '—', color: '#DC2626' },
                { label: 'Hours',     v: todayRec.hours ? `${todayRec.hours}h` : '—', color: '#2563EB' },
              ].map(s => (
                <div key={s.label} style={{ textAlign: 'center', flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 900, color: s.color, fontFamily: "'JetBrains Mono',monospace" }}>{s.v}</div>
                  <div style={{ fontSize: 10, color: 'var(--dim)', marginTop: 2, fontWeight: 700 }}>{s.label}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Leave Requests */}
        <div className="card card-p">
          <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 14, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 28, height: 28, background: '#DBEAFE', borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>📋</span>
            Leave Requests
          </div>

          <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
            {[
              { label: 'Pending',  v: pending,  bg: '#FEF3C7', color: '#D97706', bd: '#FDE68A' },
              { label: 'Accepted', v: approved, bg: '#DCFCE7', color: '#16A34A', bd: '#BBF7D0' },
              { label: 'Rejected', v: rejected, bg: '#FEE2E2', color: '#DC2626', bd: '#FECACA' },
            ].map(s => (
              <div key={s.label} style={{ flex: 1, padding: '10px 8px', borderRadius: 12, background: s.bg, border: `1.5px solid ${s.bd}`, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <span style={{ fontSize: 22, fontWeight: 900, color: s.color, lineHeight: 1 }}>{s.v}</span>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: s.color, marginTop: 3 }}>{s.label}</span>
              </div>
            ))}
          </div>

          {myLeaves.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--dim)', fontSize: 12, padding: '16px 0' }}>No leave requests yet</div>
          ) : [...myLeaves].sort((a, b) => b.id - a.id).slice(0, 3).map(l => (
            <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 10, background: 'var(--bg3)', marginBottom: 6 }}>
              <div style={{ width: 30, height: 30, borderRadius: 8, fontSize: 9, fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: l.status === 'approved' ? 'linear-gradient(135deg,#16A34A,#4ADE80)' : l.status === 'rejected' ? 'linear-gradient(135deg,#DC2626,#F87171)' : 'linear-gradient(135deg,#D97706,#FBBF24)' }}>
                {l.type?.split(' ').map(w => w[0]).join('').slice(0, 2)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.type}</div>
                <div style={{ fontSize: 10.5, color: 'var(--dim)', marginTop: 1 }}>{l.from} → {l.to} · {l.days}d</div>
              </div>
              <span style={{
                fontSize: 10, fontWeight: 800, padding: '3px 9px', borderRadius: 99, flexShrink: 0,
                background: l.status === 'approved' ? '#DCFCE7' : l.status === 'rejected' ? '#FEE2E2' : '#FEF3C7',
                color:      l.status === 'approved' ? '#15803D' : l.status === 'rejected' ? '#B91C1C' : '#92400E',
              }}>
                {l.status === 'approved' ? '✓ OK' : l.status === 'rejected' ? '✗' : '⏳'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card card-p" style={{ marginBottom: 16 }}>
        <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 14, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 28, height: 28, background: '#EDE9FE', borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>📝</span>
          Recent Activity
        </div>

        {recentActivity.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>👋</div>
            <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--text)', marginBottom: 8 }}>Welcome to HR Nexus!</div>
            <div style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.6 }}>
              Check in to start tracking your attendance,<br />apply for leaves, and view your schedule.
            </div>
          </div>
        ) : (
          <div>
            {recentActivity.map((r, i) => {
              if (r.kind === 'leave') {
                return <ActivityItem key={r.id} icon="🌿" label={`${r.type} Leave`} sub={`${r.from} → ${r.to} · ${r.days} day${r.days > 1 ? 's' : ''}`} status={r.status} color="#7C3AED" />
              }
              if (r.kind === 'perm') {
                return <ActivityItem key={r.id} icon="⏱" label={`Permission — ${r.date}`} sub={`${r.from} – ${r.to} · ${r.hours}h`} status={r.status} color="#0891B2" />
              }
              return <ActivityItem key={r.id} icon="✓" label={`Checked in at ${r.checkIn}`} sub={r.checkOut ? `Checked out at ${r.checkOut} · ${r.hours}h` : 'Still working'} color="#16A34A" />
            })}
          </div>
        )}
      </div>

      {/* ── Camera Modal ── */}
      {cameraMode && (
        <CameraCheckIn
          mode={cameraMode}
          employeeName={currentUser?.name}
          userId={currentUser?.email || currentUser?.id}
          onCapture={handleCameraCapture}
          onClose={() => setCameraMode(null)}
        />
      )}

      {/* ── Attendance View Modal ── */}
      {viewRec && todayRec && (
        <AttendanceViewModal
          record={todayRec}
          employee={currentUser}
          onClose={() => setViewRec(false)}
        />
      )}

      {/* View Today's Record button — only when a record exists */}
      {todayRec && (
        <div style={{ marginTop:0 }}>
          <button onClick={() => setViewRec(true)} style={{
            width:'100%', padding:'11px', borderRadius:13,
            border:'1.5px solid #BFDBFE', background:'#EFF6FF',
            color:'#1D4ED8', fontSize:13, fontWeight:700,
            cursor:'pointer', fontFamily:'inherit', transition:'all 0.17s',
            display:'flex', alignItems:'center', justifyContent:'center', gap:8,
          }}
            onMouseEnter={e => { e.currentTarget.style.background='#DBEAFE'; e.currentTarget.style.borderColor='#93C5FD' }}
            onMouseLeave={e => { e.currentTarget.style.background='#EFF6FF'; e.currentTarget.style.borderColor='#BFDBFE' }}
          >
            <span style={{ fontSize:15 }}>👁</span>
            View Today's Attendance Record
            {(todayRec.checkInPhoto || todayRec.checkOutPhoto) && (
              <span style={{ background:'#2563EB', color:'#fff', borderRadius:99, fontSize:10, fontWeight:800, padding:'2px 8px' }}>📸 Photos</span>
            )}
          </button>
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; box-shadow: 0 0 0 0 rgba(74,222,128,0.4); }
          50%       { opacity: 0.8; box-shadow: 0 0 0 5px rgba(74,222,128,0); }
        }
      `}</style>
    </div>
  )
}
