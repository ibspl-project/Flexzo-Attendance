// =============================================================================
// EmpAttendance.jsx  [MODIFIED]
// =============================================================================
// CHANGES:
//   1. Imported getStatusConfig, isPresent, OFFICE_START_MIN, GRACE_TIME_MIN,
//      REQUIRED_MIN from attendanceEngine.
//   2. StatusBadge updated to use getStatusConfig() — all engine statuses
//      (on_time, ot, late, late_ot, short) display correctly.
//   3. Attendance history table: added Late / OT / Short columns so employees
//      can see their daily breakdown.
//   4. Stat cards: presentDays uses isPresent() for accurate counting.
//   5. Check-in card: "Today's Breakdown" section added — shows lateMinutes,
//      otMinutes, shortMinutes, compensationMinutes once checked out.
//   6. Monthly chart counts present days using isPresent().
//   7. Team presence counter uses isPresent().
// =============================================================================

import { useState, useEffect, useRef, useMemo } from 'react'
import { Chart, registerables } from 'chart.js'
import { useApp } from '../../context/AppContext'
import { MO } from '../../data/mockData'
import CameraCheckIn from '../../components/CameraCheckIn'
import AttendanceViewModal from '../../components/AttendanceViewModal'
// [NEW] import engine utilities
import {
  getStatusConfig, isPresent,
  OFFICE_START_MIN, GRACE_TIME_MIN, REQUIRED_MIN,
} from '../../utils/attendanceEngine'

Chart.register(...registerables)

function fmt(s) {
  return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

// [MODIFIED] StatusBadge uses getStatusConfig() — handles all engine statuses
function StatusBadge({ status }) {
  const c = getStatusConfig(status)
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: c.bg, color: c.color, border: `1.5px solid ${c.border}`, borderRadius: 99, padding: '4px 11px', fontSize: 11, fontWeight: 800, whiteSpace: 'nowrap', boxShadow: `0 1px 4px ${c.dot}33` }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: c.dot, flexShrink: 0 }} />
      {c.label}
    </span>
  )
}

function StatCard({ label, value, icon, color, bg, border, sub, delay = 0 }) {
  const [vis, setVis] = useState(false)
  useEffect(() => { const t = setTimeout(() => setVis(true), delay); return () => clearTimeout(t) }, [delay])
  return (
    <div className="card card-hover" style={{
      padding: '20px 22px',
      background: `linear-gradient(145deg,#fff 50%,${bg} 100%)`,
      border: `1.5px solid ${border}`,
      position: 'relative', overflow: 'hidden',
      opacity: vis ? 1 : 0, transform: vis ? 'none' : 'translateY(12px)',
      transition: 'opacity 0.35s ease, transform 0.35s ease, box-shadow 0.2s',
      boxShadow: `0 2px 8px ${color}14`,
    }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = `0 14px 36px ${color}26` }}
      onMouseLeave={e => { e.currentTarget.style.transform = vis ? 'none' : 'translateY(12px)'; e.currentTarget.style.boxShadow = `0 2px 8px ${color}14` }}
    >
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: color, borderRadius: '16px 16px 0 0', opacity: 0.85 }} />
      <div style={{ position: 'absolute', top: -18, right: -18, width: 80, height: 80, borderRadius: '50%', background: `${color}10` }} />
      <div style={{ position: 'absolute', top: 16, right: 16, width: 38, height: 38, borderRadius: 11, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, border: `1.5px solid ${border}`, boxShadow: `0 2px 8px ${color}20` }}>{icon}</div>
      <div style={{ fontSize: 10, fontWeight: 800, color, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8, opacity: 0.85 }}>{label}</div>
      <div className="widget-number" style={{ fontSize: 34, fontWeight: 900, color, lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color, opacity: 0.7, marginTop: 5, fontWeight: 700 }}>{sub}</div>}
    </div>
  )
}

export default function EmpAttendance() {
  const { currentUser, employees, attendance, leaveRequests, permissions, checkIn: doCheckIn, checkOut: doCheckOut, getTodayAttendance } = useApp()

  const [elapsed, setElapsed] = useState(0)
  const ivRef      = useRef(null)
  const monthRef   = useRef(null)
  const weekRef    = useRef(null)
  const monthChart = useRef(null)
  const weekChart  = useRef(null)

  const todayRec    = getTodayAttendance(currentUser?.id)
  const checkedIn   = !!todayRec?.checkIn && !todayRec?.checkOut
  const canCheckIn  = !todayRec?.checkIn
  const canCheckOut = !!todayRec?.checkIn && !todayRec?.checkOut

  useEffect(() => {
    if (checkedIn && todayRec?.checkIn) {
      const [h, m] = todayRec.checkIn.split(':').map(Number)
      const start = new Date(); start.setHours(h, m, 0, 0)
      const tick = () => setElapsed(Math.floor((Date.now() - start.getTime()) / 1000))
      tick(); ivRef.current = setInterval(tick, 1000)
    } else { clearInterval(ivRef.current); setElapsed(0) }
    return () => clearInterval(ivRef.current)
  }, [checkedIn, todayRec?.checkIn])

  const [cameraMode, setCameraMode] = useState(null)
  const [viewRec,    setViewRec]    = useState(null)

  const handleCheckIn  = () => setCameraMode('in')
  const handleCheckOut = () => setCameraMode('out')

  const handleCameraCapture = (photo) => {
    if (cameraMode === 'in')  doCheckIn(currentUser.id, currentUser.name, photo)
    if (cameraMode === 'out') doCheckOut(currentUser.id, photo)
    setCameraMode(null)
  }

  const myRecords = useMemo(
    () => [...attendance.filter(a => a.employeeId === currentUser?.id)].sort((a, b) => b.date.localeCompare(a.date)),
    [attendance, currentUser?.id]
  )

  // [MODIFIED] use isPresent() for accurate present count
  const presentDays    = myRecords.filter(a => isPresent(a.status)).length
  const absentDays     = myRecords.filter(a => a.status === 'absent').length
  const permissionDays = myRecords.filter(a => a.status === 'permission').length
  const totalHours     = myRecords.reduce((acc, a) => acc + (a.hours || 0), 0)
  // [NEW] aggregated OT / Late across all records
  const totalOtMins    = myRecords.reduce((acc, a) => acc + (a.otMinutes || 0), 0)
  const totalLateDays  = myRecords.filter(a => a.lateMinutes > 0).length
  const sickLeaves     = leaveRequests.filter(r => r.employee === currentUser?.name && r.type === 'Sick Leave').length
  const casualLeaves   = leaveRequests.filter(r => r.employee === currentUser?.name && r.type === 'Casual Leave').length
  const myPerms        = permissions.filter(p => p.employee === currentUser?.name).length

  // [MODIFIED] Monthly chart uses isPresent()
  const monthlyPresent = useMemo(() => {
    const counts = Array(12).fill(0)
    myRecords.forEach(a => { if (isPresent(a.status)) counts[new Date(a.date).getMonth()]++ })
    return counts
  }, [myRecords])

  const weeklyData = useMemo(() => {
    const days = []
    const labels = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i)
      const dateStr = d.toISOString().split('T')[0]
      const rec = myRecords.find(a => a.date === dateStr)
      days.push(rec?.hours || 0)
      labels.push(d.toLocaleDateString('en-IN', { weekday: 'short' }))
    }
    return { days, labels }
  }, [myRecords])

  const tooltipOpts = {
    backgroundColor: '#1E293B', titleColor: '#F1F5F9', bodyColor: '#CBD5E1',
    borderColor: '#334155', borderWidth: 1, padding: 10, cornerRadius: 8,
  }

  useEffect(() => {
    monthChart.current?.destroy()
    if (!monthRef.current) return
    monthChart.current = new Chart(monthRef.current, {
      type: 'bar',
      data: {
        labels: MO,
        datasets: [{
          label: 'Present Days',
          data: monthlyPresent,
          backgroundColor: 'rgba(37,99,235,0.75)',
          borderColor: '#2563EB',
          borderWidth: 1.5,
          borderRadius: 6,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: tooltipOpts },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#6B7280', font: { size: 10, weight: '600' } } },
          y: { grid: { color: 'rgba(0,0,0,0.04)' }, ticks: { color: '#6B7280', font: { size: 10, weight: '600' } }, beginAtZero: true },
        },
        animation: { duration: 900, easing: 'easeInOutQuart' },
      }
    })
    return () => monthChart.current?.destroy()
  }, [monthlyPresent.join(',')])

  useEffect(() => {
    weekChart.current?.destroy()
    if (!weekRef.current) return
    weekChart.current = new Chart(weekRef.current, {
      type: 'line',
      data: {
        labels: weeklyData.labels,
        datasets: [{
          label: 'Hours',
          data: weeklyData.days,
          borderColor: '#16A34A',
          backgroundColor: 'rgba(22,163,74,0.12)',
          borderWidth: 2.5,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#16A34A',
          pointRadius: 5,
          pointHoverRadius: 7,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: tooltipOpts },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#6B7280', font: { size: 10, weight: '600' } } },
          y: { grid: { color: 'rgba(0,0,0,0.04)' }, ticks: { color: '#6B7280', font: { size: 10, weight: '600' } }, beginAtZero: true },
        },
        animation: { duration: 900, easing: 'easeInOutQuart' },
      }
    })
    return () => weekChart.current?.destroy()
  }, [weeklyData.days.join(',')])

  const today       = new Date().toISOString().split('T')[0]
  const totalEmps   = employees.length
  // [MODIFIED] use isPresent() for team present count
  const teamPresent = [...new Set(attendance.filter(a => a.date === today && isPresent(a.status)).map(a => a.employeeId))].length
  const teamAbsent  = Math.max(0, totalEmps - teamPresent)

  return (
    <div>
      {/* Header */}
      <div className="ph">
        <div>
          <div className="ptitle">Attendance</div>
          <div className="psubt">Track your check-ins and attendance analytics</div>
        </div>
        <div style={{ padding: '8px 14px', borderRadius: 10, background: '#EFF6FF', border: '1.5px solid #BFDBFE', fontSize: 12, color: '#1D4ED8', fontWeight: 700 }}>
          📅 {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
        </div>
      </div>

      {/* [MODIFIED] Stat cards — added Late Days + Total OT */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 14, marginBottom: 20 }}>
        <StatCard label="Total Present"  value={presentDays}                       icon="✓"  color="#16A34A" bg="#DCFCE7" border="#BBF7D0" sub="All records"  delay={0}   />
        <StatCard label="Total Hours"    value={totalHours.toFixed(1)}             icon="⏱"  color="#2563EB" bg="#EFF6FF" border="#BFDBFE" sub="Hours worked" delay={50}  />
        <StatCard label="Late Days"      value={totalLateDays}                     icon="⚠"  color="#B45309" bg="#FEF9C3" border="#FDE68A" sub="Days late"    delay={100} />
        <StatCard label="Total OT"       value={`${totalOtMins}m`}                 icon="⊕"  color="#1D4ED8" bg="#EFF6FF" border="#BFDBFE" sub="Overtime"     delay={150} />
        <StatCard label="Sick Leaves"    value={sickLeaves}                        icon="🤒" color="#DC2626" bg="#FEF2F2" border="#FCA5A5" sub="All time"     delay={200} />
        <StatCard label="Casual Leaves"  value={casualLeaves}                      icon="🌴" color="#7C3AED" bg="#EDE9FE" border="#DDD6FE" sub="All time"     delay={250} />
        <StatCard label="Permissions"    value={myPerms}                           icon="⏱" color="#D97706" bg="#FEF3C7" border="#FDE68A" sub="All time"     delay={300} />
      </div>

      {/* Check-in card */}
      <div className="card" style={{
        marginBottom: 20,
        background: checkedIn ? 'linear-gradient(135deg,#F0FDF4,#DCFCE7)' : todayRec?.checkOut ? 'linear-gradient(135deg,#EFF6FF,#DBEAFE)' : 'linear-gradient(135deg,#FAFCFF,#EFF6FF)',
        border: `1.5px solid ${checkedIn ? '#86EFAC' : todayRec?.checkOut ? '#BFDBFE' : '#BFDBFE'}`,
      }}>
        <div className="clk-wrap">
          <div className={`clk-ring ${checkedIn ? 'on' : ''}`}>
            <div className="clk-inner">
              <div className="clk-time">{checkedIn ? fmt(elapsed) : (todayRec?.checkOut ? fmt(Math.round((todayRec.hours || 0) * 3600)) : '00:00:00')}</div>
              <div className="clk-st" style={{ color: checkedIn ? '#16A34A' : todayRec?.checkOut ? '#2563EB' : 'var(--muted)', fontWeight: 700 }}>
                {checkedIn ? '● Working' : todayRec?.checkOut ? '✓ Day Complete' : 'Not clocked in'}
              </div>
            </div>
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 16, fontWeight: 500, textAlign: 'center' }}>
            {todayRec?.checkIn && <span style={{ marginRight: 4 }}>In: <strong style={{ color: '#16A34A' }}>{todayRec.checkIn}</strong></span>}
            {todayRec?.checkOut && <span style={{ marginLeft: 8 }}>Out: <strong style={{ color: '#DC2626' }}>{todayRec.checkOut}</strong>{todayRec.hours ? <span style={{ color: '#2563EB', marginLeft: 6 }}>· {todayRec.hours}h</span> : ''}</span>}
            {!todayRec && <span style={{ color: 'var(--dim)' }}>Click Check In to start your workday</span>}
          </div>

          {/* [NEW] Today's engine breakdown — shown after checkout */}
          {todayRec?.checkOut && (
            <div style={{ display:'flex', gap:10, flexWrap:'wrap', justifyContent:'center', marginBottom:14 }}>
              {todayRec.lateMinutes > 0 && (
                <span style={{ background:'#FEF3C7', color:'#92400E', border:'1px solid #FCD34D', borderRadius:8, padding:'4px 12px', fontSize:11, fontWeight:700 }}>
                  ⚠ Late: {todayRec.lateMinutes}m
                </span>
              )}
              {todayRec.compensationMinutes > 0 && (
                <span style={{ background:'#ECFEFF', color:'#0E7490', border:'1px solid #A5F3FC', borderRadius:8, padding:'4px 12px', fontSize:11, fontWeight:700 }}>
                  ↩ Comp: {todayRec.compensationMinutes}m
                </span>
              )}
              {todayRec.otMinutes > 0 && (
                <span style={{ background:'#EFF6FF', color:'#1D4ED8', border:'1px solid #BFDBFE', borderRadius:8, padding:'4px 12px', fontSize:11, fontWeight:700 }}>
                  ⊕ OT: {todayRec.otMinutes}m
                </span>
              )}
              {todayRec.shortMinutes > 0 && (
                <span style={{ background:'#FEE2E2', color:'#B91C1C', border:'1px solid #FCA5A5', borderRadius:8, padding:'4px 12px', fontSize:11, fontWeight:700 }}>
                  ⊗ Short: {todayRec.shortMinutes}m
                </span>
              )}
              <StatusBadge status={todayRec.status} />
            </div>
          )}

          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn" onClick={handleCheckIn} disabled={!canCheckIn} style={{
              background: canCheckIn ? '#16A34A' : '#DCFCE7', color: canCheckIn ? '#fff' : '#15803D',
              border: '1.5px solid #BBF7D0', boxShadow: canCheckIn ? '0 3px 12px rgba(22,163,74,0.28)' : 'none',
              opacity: canCheckIn ? 1 : 0.5, cursor: canCheckIn ? 'pointer' : 'not-allowed',
              fontSize: 13, padding: '10px 22px', transition: 'all 0.2s ease',
            }}
              onMouseEnter={e => { if (canCheckIn) { e.currentTarget.style.transform = 'scale(1.05) translateY(-1px)'; e.currentTarget.style.boxShadow = '0 6px 18px rgba(22,163,74,0.38)' } }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = canCheckIn ? '0 3px 12px rgba(22,163,74,0.28)' : 'none' }}
            >↗ Check In</button>
            <button className="btn btn-no" onClick={handleCheckOut} disabled={!canCheckOut} style={{
              opacity: canCheckOut ? 1 : 0.45, cursor: canCheckOut ? 'pointer' : 'not-allowed',
              fontSize: 13, padding: '10px 22px', transition: 'all 0.2s ease',
            }}
              onMouseEnter={e => { if (canCheckOut) e.currentTarget.style.transform = 'scale(1.05) translateY(-1px)' }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'none' }}
            >↙ Check Out</button>
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        <div className="card card-p">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div style={{ width: 30, height: 30, borderRadius: 9, background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>📊</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 13.5, color: 'var(--text)' }}>Monthly Attendance</div>
              <div style={{ fontSize: 10.5, color: 'var(--dim)', marginTop: 1 }}>Present days per month (2026)</div>
            </div>
          </div>
          <div style={{ height: 175 }}><canvas ref={monthRef} /></div>
        </div>
        <div className="card card-p">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div style={{ width: 30, height: 30, borderRadius: 9, background: '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>📈</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 13.5, color: 'var(--text)' }}>Weekly Hours</div>
              <div style={{ fontSize: 10.5, color: 'var(--dim)', marginTop: 1 }}>Hours worked — last 7 days</div>
            </div>
          </div>
          <div style={{ height: 175 }}><canvas ref={weekRef} /></div>
        </div>
      </div>

      {/* Team Today Summary */}
      {totalEmps > 0 && (
        <div className="card card-p" style={{ marginBottom: 20 }}>
          <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 14, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 28, height: 28, background: '#EFF6FF', borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>🏢</span>
            Team Attendance Today
            <span style={{ fontSize: 11, color: 'var(--dim)', fontWeight: 500 }}>({totalEmps} employees)</span>
          </div>
          {[
            { label: 'Present',  v: teamPresent, c: '#22C55E', bg: '#DCFCE7', pct: totalEmps > 0 ? Math.round(teamPresent / totalEmps * 100) : 0 },
            { label: 'Absent',   v: teamAbsent,  c: '#EF4444', bg: '#FEE2E2', pct: totalEmps > 0 ? Math.round(teamAbsent  / totalEmps * 100) : 0 },
          ].map(row => (
            <div key={row.label} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: row.c, flexShrink: 0 }} />{row.label}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <strong style={{ fontSize: 13, color: 'var(--text)' }}>{row.v}</strong>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: row.bg, color: row.c }}>{row.pct}%</span>
                </span>
              </div>
              <div style={{ height: 5, background: 'var(--bg4)', borderRadius: 99, overflow: 'hidden' }}>
                <div style={{ width: `${row.pct}%`, height: '100%', background: row.c, borderRadius: 99, transition: 'width 0.7s ease' }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* [MODIFIED] Attendance history table — added Late / OT / Short columns */}
      <div className="card card-p">
        <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 14, fontSize: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Attendance History</span>
          <span style={{ fontSize: 12, color: 'var(--dim)', fontWeight: 500 }}>{myRecords.length} records</span>
        </div>

        {myRecords.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--dim)', padding: '36px 0' }}>
            <div style={{ fontSize: 40, marginBottom: 10 }}>🗓</div>
            <div style={{ fontWeight: 600, color: 'var(--muted)', fontSize: 14, marginBottom: 4 }}>No attendance records yet</div>
            <div style={{ fontSize: 13 }}>Check in to start tracking</div>
          </div>
        ) : (
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>Date</th>
                  <th style={{ textAlign: 'center' }}>Check In</th>
                  <th style={{ textAlign: 'center' }}>Check Out</th>
                  <th style={{ textAlign: 'center' }}>Hours</th>
                  {/* [NEW] */}
                  <th style={{ textAlign: 'center', color:'#92400E' }}>Late</th>
                  <th style={{ textAlign: 'center', color:'#1D4ED8' }}>OT</th>
                  <th style={{ textAlign: 'center', color:'#B91C1C' }}>Short</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th style={{ textAlign: 'center' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {myRecords.map((r, idx) => (
                  <tr key={r.id}
                    style={{ transition: 'background 0.18s ease', animation: `rowFadeIn 0.3s ease ${idx * 25}ms both` }}
                    onMouseEnter={e => e.currentTarget.style.background = '#EEF2FF'}
                    onMouseLeave={e => e.currentTarget.style.background = ''}
                  >
                    <td style={{ fontWeight: 700, color: 'var(--text)' }}>
                      <div>{new Date(r.date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</div>
                      <div style={{ fontSize: 10, color: 'var(--dim)', fontWeight: 500, marginTop: 1, fontFamily: "'JetBrains Mono',monospace" }}>{r.date}</div>
                    </td>
                    <td style={{ textAlign: 'center', fontFamily: "'JetBrains Mono',monospace", color: r.checkIn ? '#16A34A' : '#94A3B8', fontWeight: 700 }}>
                      {r.checkIn || '—'}
                      {r.checkInPhoto && <div style={{ fontSize:9, color:'#16A34A', fontWeight:700, marginTop:2 }}>📸</div>}
                    </td>
                    <td style={{ textAlign: 'center', fontFamily: "'JetBrains Mono',monospace", color: r.checkOut ? '#DC2626' : '#94A3B8', fontWeight: 700 }}>
                      {r.checkOut || '—'}
                      {r.checkOutPhoto && <div style={{ fontSize:9, color:'#DC2626', fontWeight:700, marginTop:2 }}>📸</div>}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {r.hours != null && r.hours > 0
                        ? <span style={{ background: '#F0F9FF', color: '#0369A1', border: '1px solid #BAE6FD', borderRadius: 7, padding: '3px 10px', fontSize: 12, fontWeight: 700, fontFamily: "'JetBrains Mono',monospace" }}>{r.hours}h</span>
                        : <span style={{ color: '#94A3B8', fontSize: 13 }}>—</span>
                      }
                    </td>
                    {/* [NEW] Late */}
                    <td style={{ textAlign: 'center' }}>
                      {r.lateMinutes > 0
                        ? <span style={{ background:'#FEF3C7', color:'#92400E', border:'1px solid #FCD34D', borderRadius:6, padding:'2px 8px', fontSize:11, fontWeight:700 }}>{r.lateMinutes}m</span>
                        : <span style={{ color:'#94A3B8' }}>—</span>
                      }
                    </td>
                    {/* [NEW] OT */}
                    <td style={{ textAlign: 'center' }}>
                      {r.otMinutes > 0
                        ? <span style={{ background:'#EFF6FF', color:'#1D4ED8', border:'1px solid #BFDBFE', borderRadius:6, padding:'2px 8px', fontSize:11, fontWeight:700 }}>{r.otMinutes}m</span>
                        : <span style={{ color:'#94A3B8' }}>—</span>
                      }
                    </td>
                    {/* [NEW] Short */}
                    <td style={{ textAlign: 'center' }}>
                      {r.shortMinutes > 0
                        ? <span style={{ background:'#FEE2E2', color:'#B91C1C', border:'1px solid #FCA5A5', borderRadius:6, padding:'2px 8px', fontSize:11, fontWeight:700 }}>{r.shortMinutes}m</span>
                        : <span style={{ color:'#94A3B8' }}>—</span>
                      }
                    </td>
                    <td style={{ textAlign: 'center' }}><StatusBadge status={r.status} /></td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        onClick={() => setViewRec(r)}
                        style={{
                          background: '#EFF6FF', color: '#2563EB', border: '1.5px solid #BFDBFE',
                          borderRadius: 8, padding: '5px 11px', fontSize: 11, fontWeight: 700,
                          cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4,
                          transition: 'all 0.17s', whiteSpace: 'nowrap',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background='#DBEAFE'; e.currentTarget.style.transform='scale(1.06)' }}
                        onMouseLeave={e => { e.currentTarget.style.background='#EFF6FF'; e.currentTarget.style.transform='scale(1)' }}
                      >👁 View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {cameraMode && (
        <CameraCheckIn
          mode={cameraMode}
          employeeName={currentUser?.name}
          userId={currentUser?.email || currentUser?.id}
          onCapture={handleCameraCapture}
          onClose={() => setCameraMode(null)}
        />
      )}

      {viewRec && (
        <AttendanceViewModal
          record={viewRec}
          employee={currentUser}
          onClose={() => setViewRec(null)}
        />
      )}

      <style>{`
        @keyframes rowFadeIn {
          from { opacity: 0; transform: translateX(-5px); }
          to   { opacity: 1; transform: none; }
        }
      `}</style>
    </div>
  )
}
