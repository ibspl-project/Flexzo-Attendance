import { useEffect, useRef, useMemo, useState } from 'react'
import { Chart, registerables } from 'chart.js'
import { useApp } from '../../context/AppContext'
import { MO } from '../../data/mockData'
// [NEW] import report engine for dashboard download buttons
import { downloadAllReport, downloadCSV, buildAttendanceRows } from '../../utils/reportEngine'
Chart.register(...registerables)

export default function AdminDashboard() {
  const { currentUser, employees, leaveRequests, permissions, attendance } = useApp()

  const lineRef  = useRef(null), doughRef  = useRef(null)
  const lineChart = useRef(null), doughChart = useRef(null)

  const today = new Date().toISOString().split('T')[0]
  const pending = [...leaveRequests, ...permissions].filter(r => r.status === 'pending')

  const todayPresent = useMemo(() =>
    [...new Set(attendance.filter(a => a.date === today && a.status === 'present').map(a => a.employeeId))].length,
  [attendance, today])

  const todayPermission = useMemo(() =>
    permissions.filter(p => p.date === today && p.status === 'approved').length,
  [permissions, today])

  const todayLeaveApproved = useMemo(() =>
    leaveRequests.filter(l => l.from <= today && l.to >= today && l.status === 'approved').length,
  [leaveRequests, today])

  const todayAccounted = todayPresent + todayPermission + todayLeaveApproved
  const todayAbsent    = Math.max(0, employees.length - todayAccounted)

  const presentPct = employees.length > 0 ? Math.round((todayPresent       / employees.length) * 100) : 0
  const absentPct  = employees.length > 0 ? Math.round((todayAbsent        / employees.length) * 100) : 0
  const permPct    = employees.length > 0 ? Math.round((todayPermission    / employees.length) * 100) : 0
  const leavePct   = employees.length > 0 ? Math.round((todayLeaveApproved / employees.length) * 100) : 0

  const monthlyPresent = useMemo(() => {
    const counts = Array(12).fill(0)
    attendance.forEach(a => { if (a.status === 'present') counts[new Date(a.date).getMonth()]++ })
    return counts
  }, [attendance])

  // Employees who are absent today
  const absentEmployees = useMemo(() => {
    const presentIds = new Set(
      attendance.filter(a => a.date === today && (a.status === 'present' || a.status === 'permission')).map(a => a.employeeId)
    )
    const onLeaveNames = new Set(
      leaveRequests.filter(l => l.from <= today && l.to >= today && l.status === 'approved').map(l => l.employee)
    )
    const onPermNames = new Set(
      permissions.filter(p => p.date === today && p.status === 'approved').map(p => p.employee)
    )
    return employees.filter(e => {
      if (presentIds.has(e.id)) return false
      if (onLeaveNames.has(e.name)) return false
      if (onPermNames.has(e.name)) return false
      return true
    })
  }, [employees, attendance, leaveRequests, permissions, today])

  const tooltipOpts = {
    backgroundColor: '#1E293B', titleColor: '#F1F5F9', bodyColor: '#CBD5E1',
    borderColor: '#334155', borderWidth: 1, padding: 10, cornerRadius: 8,
  }
  const CO = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: tooltipOpts },
    scales: {
      x: { grid: { color: 'rgba(37,99,235,0.05)' }, ticks: { color: '#6B7280', font: { size: 11, weight: '600' } } },
      y: { grid: { color: 'rgba(37,99,235,0.05)' }, ticks: { color: '#6B7280', font: { size: 11, weight: '600' } }, beginAtZero: true },
    }
  }

  useEffect(() => {
    lineChart.current?.destroy()
    doughChart.current?.destroy()

    if (lineRef.current) {
      lineChart.current = new Chart(lineRef.current, {
        type: 'bar',
        data: {
          labels: MO,
          datasets: [{ label: 'Present Days', data: monthlyPresent, backgroundColor: 'rgba(37,99,235,0.75)', borderRadius: 6, borderSkipped: false }]
        },
        options: CO,
      })
    }

    if (doughRef.current && employees.length > 0) {
      const vals  = [todayPresent, todayAbsent, todayPermission, todayLeaveApproved].map(v => Math.max(v, 0))
      const total = employees.length
      doughChart.current = new Chart(doughRef.current, {
        type: 'doughnut',
        data: {
          labels: [
            `Present ${Math.round(todayPresent/total*100)}%`,
            `Absent ${Math.round(todayAbsent/total*100)}%`,
            `Permission ${Math.round(todayPermission/total*100)}%`,
            `On Leave ${Math.round(todayLeaveApproved/total*100)}%`,
          ],
          datasets: [{
            data: vals,
            backgroundColor: ['rgba(22,163,74,.85)','rgba(220,38,38,.7)','rgba(245,158,11,.8)','rgba(139,92,246,.8)'],
            borderColor: ['#16A34A','#DC2626','#F59E0B','#8B5CF6'],
            borderWidth: 2,
          }]
        },
        options: {
          responsive: true, maintainAspectRatio: false, cutout: '62%',
          plugins: {
            legend: { display: true, position: 'bottom', labels: { color: '#374151', font: { size: 10, weight: '600' }, padding: 10, boxWidth: 11 } },
            tooltip: { ...tooltipOpts, callbacks: { label: ctx => ` ${ctx.label}: ${ctx.raw} employees` } },
          }
        }
      })
    }

    return () => { lineChart.current?.destroy(); doughChart.current?.destroy() }
  }, [monthlyPresent, todayPresent, todayAbsent, todayPermission, todayLeaveApproved, employees.length])

  const [absentModal, setAbsentModal] = useState(false)
  // [NEW] download button state
  const [dlState, setDlState] = useState(null)

  // [NEW] download handlers
  const handleDownloadPDF = () => {
    setDlState('pdf')
    try {
      downloadAllReport(employees, attendance, {
        title: 'Attendance Report — All Employees',
      })
    } finally { setTimeout(() => setDlState(null), 1000) }
  }

  const handleDownloadCSV = () => {
    setDlState('csv')
    try {
      const rows = buildAttendanceRows(attendance)
      downloadCSV(rows, 'attendance_all_employees.csv')
    } finally { setTimeout(() => setDlState(null), 500) }
  }

  const recentLeaves  = [...leaveRequests].sort((a, b) => b.id - a.id).slice(0, 5)
  const thirtyDaysAgo = new Date(Date.now() - 30*86400000).toISOString().split('T')[0]
  const newEmployees  = employees.filter(e => e.joined >= thirtyDaysAgo).slice(0, 5)

  const SUMMARY_ROWS = [
    { c: '#16A34A', bg: '#DCFCE7', label: 'Present',    v: todayPresent,       pct: presentPct },
    { c: '#DC2626', bg: '#FEE2E2', label: 'Absent',     v: todayAbsent,        pct: absentPct  },
    { c: '#F59E0B', bg: '#FEF3C7', label: 'Permission', v: todayPermission,    pct: permPct    },
    { c: '#8B5CF6', bg: '#EDE9FE', label: 'On Leave',   v: todayLeaveApproved, pct: leavePct   },
  ]

  return (
    <div>
      <div className="page-hero" style={{marginBottom:20}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:12,position:'relative',zIndex:1}}>
          <div>
            <div className="page-hero-title">🏢 Admin Dashboard</div>
            <div className="page-hero-sub">Welcome back, {currentUser?.name?.split(' ')[0]} · {new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'})}</div>
          </div>
          <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
            <div style={{padding:'8px 16px',borderRadius:12,background:'rgba(255,255,255,0.18)',backdropFilter:'blur(8px)',border:'1px solid rgba(255,255,255,0.28)',fontSize:12,color:'#fff',fontWeight:700}}>
              👥 {employees.length} Employees
            </div>
            <div style={{padding:'8px 16px',borderRadius:12,background:presentPct>=75?'rgba(34,197,94,0.25)':presentPct>=50?'rgba(251,191,36,0.25)':'rgba(239,68,68,0.25)',backdropFilter:'blur(8px)',border:'1px solid rgba(255,255,255,0.25)',fontSize:12,color:'#fff',fontWeight:800}}>
              ✓ {presentPct}% Present Today
            </div>
            {/* [NEW] Dashboard download buttons */}
            <button
              onClick={handleDownloadPDF}
              disabled={dlState === 'pdf'}
              style={{
                padding:'8px 16px', borderRadius:12, border:'none',
                background: dlState === 'pdf' ? 'rgba(148,163,184,0.4)' : 'rgba(255,255,255,0.22)',
                backdropFilter:'blur(8px)', color:'#fff', fontSize:12, fontWeight:800,
                cursor: dlState === 'pdf' ? 'wait' : 'pointer', fontFamily:'inherit',
                transition:'all 0.2s',
              }}
              onMouseEnter={e => { if (!dlState) e.currentTarget.style.background='rgba(255,255,255,0.32)' }}
              onMouseLeave={e => { e.currentTarget.style.background = dlState==='pdf' ? 'rgba(148,163,184,0.4)' : 'rgba(255,255,255,0.22)' }}
            >
              {dlState === 'pdf' ? '⏳ Opening…' : '⬇ Download Report (PDF)'}
            </button>
            <button
              onClick={handleDownloadCSV}
              disabled={dlState === 'csv'}
              style={{
                padding:'8px 16px', borderRadius:12, border:'none',
                background: dlState === 'csv' ? 'rgba(148,163,184,0.4)' : 'rgba(255,255,255,0.18)',
                backdropFilter:'blur(8px)', color:'#fff', fontSize:12, fontWeight:700,
                cursor: dlState === 'csv' ? 'wait' : 'pointer', fontFamily:'inherit',
                transition:'all 0.2s',
              }}
              onMouseEnter={e => { if (!dlState) e.currentTarget.style.background='rgba(255,255,255,0.28)' }}
              onMouseLeave={e => { e.currentTarget.style.background = dlState==='csv' ? 'rgba(148,163,184,0.4)' : 'rgba(255,255,255,0.18)' }}
            >
              {dlState === 'csv' ? '⏳ Downloading…' : '📄 Export CSV'}
            </button>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="sg">
        <div className="sc si card-hover" style={{background:"linear-gradient(145deg,#fff 55%,#EFF6FF 100%)",borderColor:"#BFDBFE"}}>
          <div className="sc-l">Total Employees</div>
          <div className="sc-v">{employees.length}</div>
          <div className="sc-s">Registered</div>
          <div className="sc-i">👥</div>
        </div>
        <div className="sc se card-hover" style={{background:"linear-gradient(145deg,#fff 55%,#F0FDF4 100%)",borderColor:"#86EFAC"}}>
          <div className="sc-l">Present Today</div>
          <div className="sc-v" style={{ color: '#16A34A' }}>{todayPresent}</div>
          <div className="sc-s">{presentPct}% attendance</div>
          <div className="sc-i">✓</div>
        </div>
        <div className="sc sr card-hover" style={{background:"linear-gradient(145deg,#fff 55%,#FFF5F5 100%)",borderColor:"#FCA5A5"}}>
          <div className="sc-l">Absent Today</div>
          <div className="sc-v" style={{ color: '#DC2626' }}>{todayAbsent}</div>
          <div className="sc-s">{absentPct}% of workforce</div>
          <div className="sc-i">✗</div>
        </div>
        <div className="sc sa card-hover" style={{background:"linear-gradient(145deg,#fff 55%,#FFFBEB 100%)",borderColor:"#FCD34D"}}>
          <div className="sc-l">Pending Requests</div>
          <div className="sc-v" style={{ color: pending.length > 0 ? '#D97706' : 'var(--text)' }}>{pending.length}</div>
          <div className="sc-s">Leaves + Permissions</div>
          <div className="sc-i">📋</div>
        </div>
      </div>

      <div className="c23" style={{ marginTop: 4 }}>
        {/* Monthly attendance chart */}
        <div className="card card-p">
          <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 14, fontSize: 15 }}>Monthly Attendance</div>
          {attendance.length === 0 ? (
            <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 8, color: 'var(--dim)' }}>
              <div style={{ fontSize: 36 }}>📊</div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>Attendance data will appear here</div>
            </div>
          ) : (
            <div className="ch"><canvas ref={lineRef} /></div>
          )}
        </div>

        {/* Today's Summary */}
        <div className="card card-p">
          <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 4, fontSize: 15 }}>Today's Summary</div>
          <div style={{ fontSize: 11, color: 'var(--dim)', marginBottom: 10, fontWeight: 600 }}>
            {employees.length} total employees
          </div>
          {/* TODAY DATE + PERCENTAGE BANNER */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            background: 'linear-gradient(135deg, #EFF6FF, #E0EAFF)',
            border: '1.5px solid #BFDBFE', borderRadius: 12,
            padding: '10px 16px', marginBottom: 14,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 14 }}>📅</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#1D4ED8' }}>Today</span>
              <span style={{ fontSize: 11, color: '#3B82F6', fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>
                {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-')}
              </span>
            </div>
            <div style={{
              background: presentPct >= 75 ? '#DCFCE7' : presentPct >= 50 ? '#FEF3C7' : '#FEE2E2',
              color: presentPct >= 75 ? '#15803D' : presentPct >= 50 ? '#92400E' : '#B91C1C',
              border: `1.5px solid ${presentPct >= 75 ? '#86EFAC' : presentPct >= 50 ? '#FCD34D' : '#FCA5A5'}`,
              borderRadius: 99, padding: '3px 12px', fontSize: 13, fontWeight: 800,
            }}>
              {presentPct}%
            </div>
          </div>
          {employees.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--dim)', padding: '20px 0', fontSize: 13 }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>👥</div>No employees yet
            </div>
          ) : (
            <>
              <div style={{ height: 160 }}><canvas ref={doughRef} /></div>
              <div style={{ marginTop: 10 }}>
                {SUMMARY_ROWS.map(r => (
                  <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>
                      <span style={{ width: 26, height: 26, borderRadius: 7, background: r.bg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: r.c }} />
                      </span>
                      {r.label}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <strong style={{ fontSize: 13, color: 'var(--text)' }}>{r.v}</strong>
                      <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 99, background: r.bg, color: r.c }}>{r.pct}%</span>
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="c2" style={{ marginTop: 16 }}>
        {/* Pending requests */}
        <div className="card card-p">
          <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 16, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 28, height: 28, background: '#FEF3C7', borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>📋</span>
            Pending Requests
          </div>
          {pending.length === 0 ? (
            <div style={{ color: 'var(--dim)', fontSize: 13, textAlign: 'center', padding: '24px 0' }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>✓</div>All caught up
            </div>
          ) : pending.slice(0, 5).map(r => (
            <div key={r.id} className="lvc">
              <div className="eav" style={{ width: 36, height: 36, fontSize: 11, background: r.hours !== undefined ? 'linear-gradient(135deg,#0D9488,#0284C7)' : 'linear-gradient(135deg,#2563EB,#3B82F6)' }}>
                {r.employee?.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </div>
              <div className="lv-info">
                <div className="lv-name">{r.employee}</div>
                <div className="lv-date">{r.hours !== undefined ? `Permission · ${r.date} · ${r.hours}h` : `${r.type} · ${r.from}→${r.to} · ${r.days}d`}</div>
              </div>
              <span className={`bdg ${r.hours !== undefined ? 'bt' : 'by'}`}>{r.hours !== undefined ? 'permission' : 'leave'}</span>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Today Absent Summary — replaces Department Breakdown */}
          <div className="card card-p">
            <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 4, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 28, height: 28, background: '#FEE2E2', borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>✗</span>
              Today Absent
              <span style={{ marginLeft: 'auto', background: absentEmployees.length > 0 ? '#DC2626' : '#16A34A', color: '#fff', fontSize: 11, fontWeight: 700, padding: '2px 9px', borderRadius: 99 }}>
                {absentEmployees.length} {absentEmployees.length === 1 ? 'Employee' : 'Employees'}
              </span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--dim)', marginBottom: 12, fontWeight: 500 }}>
              {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </div>
            {absentEmployees.length === 0 ? (
              <div style={{ color: 'var(--dim)', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>🎉</div>
                <div style={{ fontWeight: 600, color: '#16A34A' }}>All accounted for today!</div>
              </div>
            ) : absentEmployees.slice(0, 6).map(e => (
              <div key={e.id} className="lvc" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <div className="eav" style={{ width: 34, height: 34, fontSize: 11, background: 'linear-gradient(135deg,#DC2626,#EF4444)' }}>{e.av}</div>
                <div className="lv-info">
                  <div className="lv-name">{e.name}</div>
                  <div className="lv-date">{e.dept} · {e.role}</div>
                </div>
                <span style={{ background: '#FEE2E2', color: '#B91C1C', border: '1px solid #FCA5A5', borderRadius: 99, padding: '2px 9px', fontSize: 11, fontWeight: 700 }}>Absent</span>
              </div>
            ))}
            {absentEmployees.length > 4 && (
              <button onClick={() => setAbsentModal(true)} style={{
                width: '100%', marginTop: 10, padding: '9px 0',
                background: '#FEF2F2', border: '1.5px dashed #FCA5A5',
                borderRadius: 10, cursor: 'pointer', fontSize: 12,
                fontWeight: 800, color: '#DC2626', fontFamily: 'inherit',
                transition: 'all 0.15s',
              }}
                onMouseEnter={e => { e.currentTarget.style.background = '#FEE2E2'; e.currentTarget.style.borderColor = '#EF4444' }}
                onMouseLeave={e => { e.currentTarget.style.background = '#FEF2F2'; e.currentTarget.style.borderColor = '#FCA5A5' }}
              >
                +{absentEmployees.length - 4} more absent — View all →
              </button>
            )}
          </div>

          {/* Recent Activity */}
          <div className="card card-p">
            <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 14, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 28, height: 28, background: '#DCFCE7', borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>📝</span>
              Recent Activity
            </div>
            {recentLeaves.length === 0 ? (
              <div style={{ color: 'var(--dim)', fontSize: 13, textAlign: 'center', padding: '16px 0' }}>No recent activity</div>
            ) : recentLeaves.map(r => (
              <div key={r.id} className="ait">
                <div style={{ width: 30, height: 30, borderRadius: 8, background: r.status === 'approved' ? '#DCFCE7' : r.status === 'rejected' ? '#FEE2E2' : '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <div className="adot" style={{ background: r.status === 'approved' ? '#16A34A' : r.status === 'rejected' ? '#DC2626' : '#D97706' }} />
                </div>
                <div style={{ flex: 1, fontSize: 13, color: 'var(--text)' }}>{r.employee} — {r.type}</div>
                <span className={`bdg ${r.status === 'approved' ? 'bg' : r.status === 'rejected' ? 'br' : 'by'}`} style={{ fontSize: 10 }}>{r.status}</span>
              </div>
            ))}
          </div>

          {/* New Employees */}
          {newEmployees.length > 0 && (
            <div className="card card-p">
              <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 14, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 28, height: 28, background: '#EDE9FE', borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>🌟</span>
                New Employees
                <span style={{ marginLeft: 'auto', background: '#8B5CF6', color: '#fff', fontSize: 11, fontWeight: 700, padding: '2px 9px', borderRadius: 99 }}>{newEmployees.length}</span>
              </div>
              {newEmployees.map(e => (
                <div key={e.id} className="lvc">
                  <div className="eav" style={{ width: 34, height: 34, fontSize: 11, background: 'linear-gradient(135deg,#7C3AED,#8B5CF6)' }}>{e.av}</div>
                  <div className="lv-info">
                    <div className="lv-name">{e.name}</div>
                    <div className="lv-date">{e.dept} · {e.role}</div>
                  </div>
                  <span style={{ fontSize: 11, color: '#6B7280' }}>Joined {e.joined}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Absent employees modal */}
      {absentModal && (
        <div className="modal-bg" onClick={e => e.target === e.currentTarget && setAbsentModal(false)}>
          <div className="modal-box" style={{ maxWidth: 480 }}>
            <div className="mh">
              <div>
                <div className="mt" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ width: 32, height: 32, background: '#FEE2E2', borderRadius: 9, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>✗</span>
                  Today Absent
                </div>
                <div style={{ fontSize: 12, color: 'var(--dim)', marginTop: 4 }}>
                  {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ background: '#DC2626', color: '#fff', borderRadius: 99, padding: '3px 12px', fontSize: 12, fontWeight: 800 }}>
                  {absentEmployees.length} Employees
                </span>
                <button className="mc" onClick={() => setAbsentModal(false)}>×</button>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '65vh', overflowY: 'auto' }}>
              {absentEmployees.map((e, i) => (
                <div key={e.id} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '11px 14px', borderRadius: 12,
                  background: '#FFF5F5', border: '1px solid #FECACA',
                  transition: 'all 0.13s',
                }}
                  onMouseEnter={ev => { ev.currentTarget.style.background = '#FEE2E2'; ev.currentTarget.style.borderColor = '#FCA5A5' }}
                  onMouseLeave={ev => { ev.currentTarget.style.background = '#FFF5F5'; ev.currentTarget.style.borderColor = '#FECACA' }}
                >
                  <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#DC2626', color: '#fff', fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{i + 1}</div>
                  <div className="eav" style={{ width: 36, height: 36, fontSize: 12, background: 'linear-gradient(135deg,#DC2626,#EF4444)', flexShrink: 0 }}>{e.av}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text)' }}>{e.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 1 }}>{e.dept} · {e.role}</div>
                  </div>
                  <span style={{ background: '#FEE2E2', color: '#B91C1C', border: '1px solid #FCA5A5', borderRadius: 99, padding: '3px 10px', fontSize: 11, fontWeight: 700 }}>Absent</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border)', textAlign: 'center' }}>
              <button className="btn btn-g" onClick={() => setAbsentModal(false)} style={{ minWidth: 120 }}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
