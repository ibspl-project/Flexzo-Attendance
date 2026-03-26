// =============================================================================
// AdminReports.jsx  [MODIFIED]
// =============================================================================
// CHANGES:
//   1. Imported reportEngine utilities: downloadEmployeeReport, downloadAllReport,
//      downloadCSV, buildAttendanceRows.
//   2. EmpReportModal:
//      - "Download Employee Report (PDF)" now calls downloadEmployeeReport()
//        — generates a real styled PDF via print dialog instead of alert().
//      - Added "Download CSV" secondary button.
//      - Added full attendance detail table (date, in, out, late, OT, short,
//        worked, status) so the modal shows actual daily data.
//   3. AdminReports main component:
//      - Added date-range filter (From / To) in the filter bar.
//      - Added "Download All (PDF)" and "Download All (CSV)" buttons in header.
//      - Buttons are wired to downloadAllReport() / downloadCSV().
//   4. AttendanceReportTab component: new inline attendance table rendered
//      inside EmpReportModal for quick data preview before downloading.
// =============================================================================

import { useMemo, useState, useEffect, useRef } from 'react'
import { Chart, registerables } from 'chart.js'
import { useApp } from '../../context/AppContext'
import { DEPT_TREE, MO } from '../../data/mockData'
// [NEW] import report engine
import {
  downloadEmployeeReport,
  downloadAllReport,
  downloadCSV,
  buildAttendanceRows,
} from '../../utils/reportEngine'

Chart.register(...registerables)

// ── Color helpers ─────────────────────────────────────────────────────────────
function pctColor(pct) {
  if (pct >= 90) return { bar: '#16A34A', bg: '#DCFCE7', text: '#15803D', border: '#86EFAC' }
  if (pct >= 75) return { bar: '#2563EB', bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' }
  if (pct >= 60) return { bar: '#F59E0B', bg: '#FEF3C7', text: '#92400E', border: '#FCD34D' }
  return           { bar: '#DC2626', bg: '#FEE2E2', text: '#B91C1C', border: '#FCA5A5' }
}

const DEPT_COLORS = ['#2563EB','#8B5CF6','#10B981','#F59E0B','#EF4444','#0D9488','#EC4899','#6366F1','#14B8A6','#F97316']
const TH = { padding: '10px 14px', fontSize: 10.5, fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.07em', background: '#F8FAFC', whiteSpace: 'nowrap' }

// ── Status badge ──────────────────────────────────────────────────────────────
const STATUS_CFG = {
  'On Time':    { bg:'#DCFCE7', color:'#15803D', border:'#86EFAC' },
  'OT':         { bg:'#EFF6FF', color:'#1D4ED8', border:'#BFDBFE' },
  'Late':       { bg:'#FEF3C7', color:'#92400E', border:'#FCD34D' },
  'Late + OT':  { bg:'#EDE9FE', color:'#6D28D9', border:'#DDD6FE' },
  'Short':      { bg:'#FEE2E2', color:'#B91C1C', border:'#FCA5A5' },
  'Absent':     { bg:'#F1F5F9', color:'#64748B', border:'#CBD5E1' },
  'On Leave':   { bg:'#EDE9FE', color:'#6D28D9', border:'#DDD6FE' },
  'Permission': { bg:'#FEF9C3', color:'#713F12', border:'#FDE68A' },
}
function StatusPill({ label }) {
  const s = STATUS_CFG[label] || STATUS_CFG['Absent']
  return (
    <span style={{
      display:'inline-block', padding:'2px 9px', borderRadius:99,
      fontSize:10, fontWeight:800, whiteSpace:'nowrap',
      background:s.bg, color:s.color, border:`1px solid ${s.border}`,
    }}>{label}</span>
  )
}

// ── MetricCard ────────────────────────────────────────────────────────────────
function MetricCard({ icon, label, value, color, bg, border, delay = 0, sub }) {
  const [vis, setVis] = useState(false)
  useEffect(() => { const t = setTimeout(() => setVis(true), delay); return () => clearTimeout(t) }, [delay])
  return (
    <div style={{
      background: bg, border: `1.5px solid ${border}`, borderRadius: 18,
      padding: '20px 22px', position: 'relative', overflow: 'hidden',
      opacity: vis ? 1 : 0, transform: vis ? 'none' : 'translateY(14px)',
      transition: 'opacity 0.4s ease, transform 0.4s ease, box-shadow 0.2s',
      cursor: 'default',
    }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = `0 10px 28px ${color}28` }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none' }}
    >
      <div style={{ position: 'absolute', top: -22, right: -22, width: 84, height: 84, borderRadius: '50%', background: `${color}14`, pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', top: 16, right: 18, width: 36, height: 36, borderRadius: 11, background: `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, border: `1px solid ${border}` }}>{icon}</div>
      <div style={{ fontSize: 10, fontWeight: 800, color, textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 6, opacity: 0.8 }}>{label}</div>
      <div style={{ fontSize: 34, fontWeight: 900, color, lineHeight: 1, letterSpacing: '-0.02em' }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color, opacity: 0.65, marginTop: 4, fontWeight: 600 }}>{sub}</div>}
    </div>
  )
}

// ── EmpBar ────────────────────────────────────────────────────────────────────
function EmpBar({ emp, pct, delay, onClick }) {
  const [width, setWidth] = useState(0)
  const cfg = pctColor(pct)
  useEffect(() => { const t = setTimeout(() => setWidth(pct), 100 + (delay || 0)); return () => clearTimeout(t) }, [pct, delay])
  return (
    <tr
      style={{ transition: 'background 0.2s ease', cursor: onClick ? 'pointer' : 'default', animation: `rowFadeIn 0.32s ease ${delay || 0}ms both` }}
      onClick={onClick}
      onMouseEnter={e => e.currentTarget.style.background = '#EEF2FF'}
      onMouseLeave={e => e.currentTarget.style.background = ''}
    >
      <td style={{ padding: '12px 14px', verticalAlign: 'middle', minWidth: 190 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, flexShrink: 0, background: `linear-gradient(135deg,${cfg.bar},${cfg.bar}99)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800, color: '#fff' }}>{emp.av}</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text)' }}>{emp.name}</div>
            <div style={{ fontSize: 10.5, color: '#94A3B8', marginTop: 1 }}>{emp.role}</div>
          </div>
        </div>
      </td>
      <td style={{ padding: '12px 14px', verticalAlign: 'middle', textAlign: 'center', minWidth: 120 }}>
        <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <span style={{ background: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE', borderRadius: 7, padding: '2px 9px', fontSize: 10.5, fontWeight: 700, whiteSpace: 'nowrap' }}>{emp.dept}</span>
          {emp.subDept && <span style={{ fontSize: 10, color: '#94A3B8', fontStyle: 'italic' }}>{emp.subDept}</span>}
        </div>
      </td>
      <td style={{ padding: '12px 14px', verticalAlign: 'middle' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ flex: 1, background: '#E5E7EB', borderRadius: 99, height: 9, overflow: 'hidden' }}>
            <div style={{ width: `${width}%`, height: '100%', borderRadius: 99, background: `linear-gradient(90deg,${cfg.bar},${cfg.bar}cc)`, transition: 'width 0.9s cubic-bezier(0.4,0,0.2,1)', boxShadow: `0 0 6px ${cfg.bar}44` }} />
          </div>
          <span style={{ fontSize: 12, fontWeight: 800, color: cfg.text, background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 99, padding: '2px 9px', minWidth: 46, textAlign: 'center', flexShrink: 0 }}>{pct}%</span>
        </div>
      </td>
      {onClick && <td style={{ padding: '12px 14px', verticalAlign: 'middle', textAlign: 'center' }}>
        <span style={{ fontSize: 10.5, color: '#2563EB', fontWeight: 700, background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 7, padding: '3px 9px', whiteSpace: 'nowrap' }}>View ↗</span>
      </td>}
    </tr>
  )
}

// ── More Employees Modal ──────────────────────────────────────────────────────
function MoreEmpModal({ emps, onClose, onSelect }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 999, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: '#fff', borderRadius: 20, width: '100%', maxWidth: 560, maxHeight: '80vh', overflow: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.22)', animation: 'modalIn 0.25s cubic-bezier(0.34,1.4,0.64,1)' }}>
        <div style={{ padding: '18px 22px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text)' }}>All Employee Attendance</div>
          <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 8, border: 'none', background: 'var(--bg3)', cursor: 'pointer', fontSize: 16 }}>✕</button>
        </div>
        <div style={{ padding: '14px 22px' }}>
          {emps.map((e, i) => {
            const cfg = pctColor(e.pct)
            return (
              <div key={e.id} onClick={() => onSelect(e)}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 12, marginBottom: 6, border: '1px solid var(--border)', cursor: 'pointer', transition: 'all 0.15s', animation: `rowFadeIn 0.3s ease ${i * 30}ms both` }}
                onMouseEnter={ev => { ev.currentTarget.style.background = '#EEF2FF'; ev.currentTarget.style.borderColor = '#BFDBFE' }}
                onMouseLeave={ev => { ev.currentTarget.style.background = ''; ev.currentTarget.style.borderColor = 'var(--border)' }}
              >
                <div style={{ width: 34, height: 34, borderRadius: 10, background: `linear-gradient(135deg,${cfg.bar},${cfg.bar}99)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800, color: '#fff', flexShrink: 0 }}>{e.av}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text)' }}>{e.name}</div>
                  <div style={{ fontSize: 10.5, color: 'var(--dim)' }}>{e.dept}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 80, background: '#E5E7EB', borderRadius: 99, height: 6 }}>
                    <div style={{ width: `${e.pct}%`, height: '100%', background: cfg.bar, borderRadius: 99 }} />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 800, color: cfg.text, background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 99, padding: '2px 8px', minWidth: 42, textAlign: 'center' }}>{e.pct}%</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ── DeptRow ───────────────────────────────────────────────────────────────────
function DeptRow({ dept, total, pct, presentDays, lvCount, color, idx }) {
  const cfg = pctColor(pct)
  const [width, setWidth] = useState(0)
  useEffect(() => { const t = setTimeout(() => setWidth(pct), 200 + idx * 60); return () => clearTimeout(t) }, [pct, idx])
  return (
    <tr style={{ transition: 'background 0.2s', animation: `rowFadeIn 0.3s ease ${idx * 40}ms both` }}
      onMouseEnter={e => e.currentTarget.style.background = '#EEF2FF'}
      onMouseLeave={e => e.currentTarget.style.background = ''}
    >
      <td style={{ padding: '12px 14px', verticalAlign: 'middle' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div style={{ width: 10, height: 10, borderRadius: 3, background: color, flexShrink: 0 }} />
          <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--text)' }}>{dept}</span>
        </div>
      </td>
      <td style={{ padding: '12px 14px', textAlign: 'center' }}><span style={{ fontWeight: 700, color: 'var(--muted)', fontSize: 13 }}>{total}</span></td>
      <td style={{ padding: '12px 14px', textAlign: 'center' }}><span style={{ background: '#DCFCE7', color: '#15803D', border: '1px solid #86EFAC', borderRadius: 7, padding: '3px 10px', fontSize: 11, fontWeight: 700 }}>{presentDays}</span></td>
      <td style={{ padding: '12px 14px', textAlign: 'center' }}><span style={{ background: '#FEF3C7', color: '#92400E', border: '1px solid #FCD34D', borderRadius: 7, padding: '3px 10px', fontSize: 11, fontWeight: 700 }}>{lvCount}</span></td>
      <td style={{ padding: '12px 14px', minWidth: 180 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ flex: 1, background: '#E5E7EB', borderRadius: 99, height: 8, overflow: 'hidden' }}>
            <div style={{ width: `${width}%`, height: '100%', background: `linear-gradient(90deg,${cfg.bar},${cfg.bar}bb)`, borderRadius: 99, transition: 'width 0.8s cubic-bezier(0.4,0,0.2,1)' }} />
          </div>
          <span style={{ fontSize: 12, fontWeight: 800, color: cfg.text, background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 99, padding: '2px 9px', minWidth: 44, textAlign: 'center', flexShrink: 0 }}>{pct}%</span>
        </div>
      </td>
    </tr>
  )
}

// ── AttendanceChart ───────────────────────────────────────────────────────────
function AttendanceChart({ type, data, labels, color, label, height = 200 }) {
  const ref = useRef(null)
  const inst = useRef(null)
  useEffect(() => {
    inst.current?.destroy()
    if (!ref.current) return
    inst.current = new Chart(ref.current, {
      type,
      data: {
        labels,
        datasets: [{ label, data, borderColor: color, backgroundColor: type === 'line' ? `${color}22` : `${color}bb`, borderWidth: type === 'line' ? 2.5 : 1.5, borderRadius: type === 'bar' ? 6 : 0, fill: type === 'line', tension: 0.4, pointBackgroundColor: color, pointRadius: type === 'line' ? 4 : 0, pointHoverRadius: 6 }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { backgroundColor: '#1E293B', titleColor: '#F1F5F9', bodyColor: '#CBD5E1', borderColor: '#334155', borderWidth: 1, padding: 10, cornerRadius: 8 } },
        scales: {
          x: { grid: { color: 'rgba(0,0,0,0.04)' }, ticks: { color: '#6B7280', font: { size: 10, weight: '600' } } },
          y: { grid: { color: 'rgba(0,0,0,0.04)' }, ticks: { color: '#6B7280', font: { size: 10, weight: '600' } }, beginAtZero: true },
        },
        animation: { duration: 900, easing: 'easeInOutQuart' },
      }
    })
    return () => inst.current?.destroy()
  }, [data.join(',')])
  return <canvas ref={ref} style={{ height }} />
}

// ── [MODIFIED] EmpReportModal — real PDF + CSV download + detail table ────────
function EmpReportModal({ emp, pct, attendance, leaveRequests, permissions, onClose }) {
  const chartRef  = useRef(null)
  const chartInst = useRef(null)
  const cfg       = pctColor(pct)
  const [activeTab, setActiveTab] = useState('summary') // 'summary' | 'detail'
  const [downloading, setDownloading] = useState(false)

  const myAtt   = attendance.filter(a => a.employeeId === emp.id)
  const myLeaves = leaveRequests.filter(l => l.employee === emp.name)
  const myPerms  = permissions.filter(p => p.employee === emp.name)
  const presentDays = myAtt.filter(a => a.status === 'present').length
  const absentDays  = myAtt.filter(a => a.status === 'absent').length

  // [NEW] Build enriched rows for the detail table
  const enrichedRows = useMemo(() => buildAttendanceRows(myAtt), [myAtt])

  const monthlyPresent = Array(12).fill(0)
  myAtt.forEach(a => { if (a.status === 'present') monthlyPresent[new Date(a.date).getMonth()]++ })

  useEffect(() => {
    chartInst.current?.destroy()
    if (chartRef.current) {
      chartInst.current = new Chart(chartRef.current, {
        type: 'bar',
        data: { labels: MO, datasets: [{ label: 'Present Days', data: monthlyPresent, backgroundColor: `${cfg.bar}bb`, borderColor: cfg.bar, borderWidth: 1.5, borderRadius: 6 }] },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { backgroundColor: '#1E293B', titleColor: '#F1F5F9', bodyColor: '#CBD5E1', cornerRadius: 8 } },
          scales: { x: { grid: { display: false }, ticks: { color: '#6B7280', font: { size: 10 } } }, y: { grid: { color: 'rgba(0,0,0,0.04)' }, ticks: { color: '#6B7280', font: { size: 10 } }, beginAtZero: true } }
        }
      })
    }
    return () => chartInst.current?.destroy()
  }, [emp.id])

  // [NEW] PDF download handler
  const handlePDFDownload = () => {
    setDownloading(true)
    try {
      downloadEmployeeReport(emp, attendance)
    } finally {
      setTimeout(() => setDownloading(false), 800)
    }
  }

  // [NEW] CSV download handler
  const handleCSVDownload = () => {
    downloadCSV(enrichedRows, `attendance_${emp.name.replace(/\s+/g, '_')}.csv`)
  }

  const tdStyle = { padding: '8px 10px', fontSize: 11, borderBottom: '1px solid #F1F5F9', textAlign: 'center', verticalAlign: 'middle' }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: '#fff', borderRadius: 24, width: '100%', maxWidth: 780, maxHeight: '92vh', overflow: 'auto', boxShadow: '0 24px 80px rgba(0,0,0,0.25)', animation: 'modalIn 0.25s cubic-bezier(0.34,1.4,0.64,1)' }}>

        {/* Header */}
        <div style={{ padding: '22px 26px', background: `linear-gradient(135deg,${cfg.bar},${cfg.bar}bb)`, borderRadius: '24px 24px 0 0', display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 52, height: 52, borderRadius: 16, background: 'rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 800, color: '#fff' }}>{emp.av}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>{emp.name}</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 }}>{emp.role} · {emp.dept}</div>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.22)', borderRadius: 12, padding: '8px 16px', textAlign: 'center' }}>
            <div style={{ fontSize: 26, fontWeight: 900, color: '#fff', lineHeight: 1 }}>{pct}%</div>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.72)', fontWeight: 700, marginTop: 2 }}>ATTENDANCE</div>
          </div>
          <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: 10, border: 'none', background: 'rgba(255,255,255,0.2)', color: '#fff', fontSize: 18, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>✕</button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', borderBottom: '1.5px solid #E2E8F0', background: '#FAFCFF' }}>
          {[['summary','📊 Summary'],['detail','📋 Attendance Detail']].map(([tab, label]) => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              style={{
                padding: '12px 22px', border: 'none', cursor: 'pointer',
                fontSize: 12.5, fontWeight: 700, fontFamily: 'inherit',
                background: activeTab === tab ? '#fff' : 'transparent',
                color: activeTab === tab ? cfg.bar : '#94A3B8',
                borderBottom: activeTab === tab ? `2.5px solid ${cfg.bar}` : '2.5px solid transparent',
                marginBottom: -1.5, transition: 'all 0.15s',
              }}>{label}</button>
          ))}
        </div>

        <div style={{ padding: '22px 26px' }}>

          {/* ── Summary Tab ── */}
          {activeTab === 'summary' && (<>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 22 }}>
              {[
                { label: 'Present Days', v: presentDays,  color: '#16A34A', bg: '#DCFCE7', border: '#BBF7D0' },
                { label: 'Absent Days',  v: absentDays,   color: '#DC2626', bg: '#FEE2E2', border: '#FECACA' },
                { label: 'Leaves Taken', v: myLeaves.filter(l => l.status === 'approved').length, color: '#7C3AED', bg: '#EDE9FE', border: '#DDD6FE' },
                { label: 'Permissions',  v: myPerms.filter(p => p.status === 'approved').length,  color: '#D97706', bg: '#FEF3C7', border: '#FDE68A' },
              ].map(s => (
                <div key={s.label} style={{ background: s.bg, border: `1.5px solid ${s.border}`, borderRadius: 14, padding: '14px 16px', textAlign: 'center' }}>
                  <div style={{ fontSize: 24, fontWeight: 900, color: s.color, lineHeight: 1 }}>{s.v}</div>
                  <div style={{ fontSize: 10.5, color: s.color, fontWeight: 700, marginTop: 4, opacity: 0.8 }}>{s.label}</div>
                </div>
              ))}
            </div>

            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text)', marginBottom: 12 }}>Monthly Attendance (2026)</div>
              <div style={{ height: 160 }}><canvas ref={chartRef} /></div>
            </div>

            {myLeaves.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text)', marginBottom: 10 }}>Leave History</div>
                {myLeaves.slice(0, 4).map(l => (
                  <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 12px', borderRadius: 10, background: '#FAFCFF', border: '1px solid var(--border)', marginBottom: 6 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', flex: 1 }}>{l.type}</span>
                    <span style={{ fontSize: 11, color: 'var(--dim)' }}>{l.from} → {l.to} · {l.days}d</span>
                    <span style={{ fontSize: 10.5, fontWeight: 800, padding: '3px 9px', borderRadius: 99, background: l.status === 'approved' ? '#DCFCE7' : l.status === 'rejected' ? '#FEE2E2' : '#FEF3C7', color: l.status === 'approved' ? '#15803D' : l.status === 'rejected' ? '#B91C1C' : '#92400E' }}>{l.status}</span>
                  </div>
                ))}
              </div>
            )}
          </>)}

          {/* ── Detail Tab — [NEW] inline attendance table ── */}
          {activeTab === 'detail' && (
            <div>
              <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 28, height: 28, background: '#EFF6FF', borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>📋</span>
                Daily Attendance Records
                <span style={{ marginLeft: 'auto', background: '#EFF6FF', color: '#2563EB', border: '1px solid #BFDBFE', borderRadius: 99, fontSize: 10.5, fontWeight: 800, padding: '2px 10px' }}>{enrichedRows.length} records</span>
              </div>

              {enrichedRows.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--dim)' }}>
                  <div style={{ fontSize: 40, marginBottom: 10 }}>📭</div>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>No attendance records</div>
                  <div style={{ fontSize: 12 }}>No data found for this employee</div>
                </div>
              ) : (
                <div style={{ overflowX: 'auto', borderRadius: 12, border: '1.5px solid #E2E8F0' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                    <thead>
                      <tr style={{ background: 'linear-gradient(135deg,#1E293B,#334155)' }}>
                        {['Date','In','Out','Late','Worked','Comp','OT','Short','Status'].map(h => (
                          <th key={h} style={{ padding: '10px 10px', fontSize: 9.5, fontWeight: 800, color: '#E2E8F0', textTransform: 'uppercase', letterSpacing: '0.07em', textAlign: 'center', whiteSpace: 'nowrap', border: '1px solid #475569' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {enrichedRows.map((r, i) => (
                        <tr key={r.id || i} style={{ background: i % 2 === 0 ? '#fff' : '#F8FAFC' }}
                          onMouseEnter={e => e.currentTarget.style.background = '#EFF6FF'}
                          onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? '#fff' : '#F8FAFC'}
                        >
                          <td style={{ ...tdStyle, fontWeight: 700, whiteSpace: 'nowrap' }}>
                            {new Date(r.date + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                            <div style={{ fontSize: 9.5, color: '#94A3B8', marginTop: 1 }}>{r.date}</div>
                          </td>
                          <td style={{ ...tdStyle, color: r.checkIn ? '#16A34A' : '#CBD5E1', fontFamily: 'monospace', fontWeight: 700 }}>{r.checkIn || '—'}</td>
                          <td style={{ ...tdStyle, color: r.checkOut ? '#DC2626' : '#CBD5E1', fontFamily: 'monospace', fontWeight: 700 }}>{r.checkOut || '—'}</td>
                          <td style={{ ...tdStyle, color: r.lateMinutes > 0 ? '#92400E' : '#CBD5E1' }}>
                            {r.lateMinutes > 0 ? <span style={{ background: '#FEF3C7', color: '#92400E', border: '1px solid #FCD34D', borderRadius: 6, padding: '1px 6px', fontWeight: 700 }}>{r.lateMinutes}m</span> : '—'}
                          </td>
                          <td style={{ ...tdStyle, fontWeight: 700 }}>{r.workedHours}</td>
                          <td style={{ ...tdStyle, color: r.compensationMinutes > 0 ? '#0891B2' : '#CBD5E1' }}>
                            {r.compensationMinutes > 0 ? <span style={{ background: '#ECFEFF', color: '#0E7490', border: '1px solid #A5F3FC', borderRadius: 6, padding: '1px 6px', fontWeight: 700 }}>{r.compensationMinutes}m</span> : '—'}
                          </td>
                          <td style={{ ...tdStyle }}>
                            {r.otMinutes > 0 ? <span style={{ background: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE', borderRadius: 6, padding: '1px 6px', fontWeight: 700 }}>{r.otMinutes}m</span> : '—'}
                          </td>
                          <td style={{ ...tdStyle }}>
                            {r.shortMinutes > 0 ? <span style={{ background: '#FEE2E2', color: '#B91C1C', border: '1px solid #FECACA', borderRadius: 6, padding: '1px 6px', fontWeight: 700 }}>{r.shortMinutes}m</span> : '—'}
                          </td>
                          <td style={tdStyle}><StatusPill label={r.statusLabel} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Download buttons — [MODIFIED] real PDF + CSV */}
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button
              onClick={handlePDFDownload}
              disabled={downloading}
              style={{
                flex: 2,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                padding: '13px 0', borderRadius: 14, border: 'none',
                background: downloading ? '#94A3B8' : `linear-gradient(135deg,${cfg.bar},${cfg.bar}cc)`,
                color: '#fff', fontSize: 14, fontWeight: 800, cursor: downloading ? 'wait' : 'pointer',
                boxShadow: downloading ? 'none' : `0 4px 16px ${cfg.bar}44`,
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={e => { if (!downloading) { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = `0 8px 22px ${cfg.bar}55` } }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = downloading ? 'none' : `0 4px 16px ${cfg.bar}44` }}
            >
              {downloading ? '⏳ Opening PDF…' : '⬇ Download Employee Report (PDF)'}
            </button>
            <button
              onClick={handleCSVDownload}
              style={{
                flex: 1,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                padding: '13px 0', borderRadius: 14,
                background: '#F0FFF4', border: `1.5px solid #86EFAC`,
                color: '#15803D', fontSize: 13, fontWeight: 700, cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = '#DCFCE7' }}
              onMouseLeave={e => { e.currentTarget.style.background = '#F0FFF4' }}
            >
              📄 Export CSV
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Main AdminReports page ────────────────────────────────────────────────────
export default function AdminReports() {
  const { employees, leaveRequests, permissions, attendance } = useApp()
  const today = new Date().toISOString().split('T')[0]

  const [filterDept,    setFilterDept]    = useState('All')
  const [filterSubDept, setFilterSubDept] = useState('All')
  const [selectedEmp,   setSelectedEmp]   = useState(null)
  const [showMore,      setShowMore]      = useState(false)
  // [NEW] date range for bulk download
  const [fromDate, setFromDate] = useState('')
  const [toDate,   setToDate]   = useState('')
  const [dlState,  setDlState]  = useState(null) // 'pdf' | 'csv' | null

  const TOP_N   = 5
  const subDepts = filterDept !== 'All' && DEPT_TREE[filterDept] ? ['All', ...DEPT_TREE[filterDept]] : ['All']

  const filteredEmps = useMemo(() => employees.filter(e =>
    (filterDept === 'All' || e.dept === filterDept) &&
    (filterSubDept === 'All' || e.subDept === filterSubDept)
  ), [employees, filterDept, filterSubDept])

  const filteredIds = useMemo(() => new Set(filteredEmps.map(e => e.id)), [filteredEmps])

  const todayAtt     = useMemo(() => attendance.filter(a => a.date === today && filteredIds.has(a.employeeId)), [attendance, today, filteredIds])
  const presentToday = todayAtt.filter(a => a.status === 'present').length
  const onLeaveToday = useMemo(() => filteredEmps.filter(e =>
    leaveRequests.some(l => l.employee === e.name && l.status === 'approved' && l.from <= today && l.to >= today)
  ).length, [filteredEmps, leaveRequests, today])
  const absentToday  = Math.max(0, filteredEmps.length - presentToday - onLeaveToday)

  const empAttPct = useMemo(() => {
    const allDates  = [...new Set(attendance.map(a => a.date))].sort()
    const workdays  = allDates.length || 1
    return filteredEmps.map(e => {
      const presentDays = attendance.filter(a => a.employeeId === e.id && a.status === 'present').length
      const pct = Math.min(100, Math.round((presentDays / workdays) * 100))
      return { ...e, pct, presentDays }
    }).sort((a, b) => b.pct - a.pct)
  }, [filteredEmps, attendance])

  const avgPct = empAttPct.length > 0 ? Math.round(empAttPct.reduce((s, e) => s + e.pct, 0) / empAttPct.length) : 0
  const avgCfg = pctColor(avgPct)

  const monthlyPresent = useMemo(() => {
    const counts = Array(12).fill(0)
    attendance.filter(a => filteredIds.has(a.employeeId)).forEach(a => { if (a.status === 'present') counts[new Date(a.date).getMonth()]++ })
    return counts
  }, [attendance, filteredIds])

  const monthlyAbsent = useMemo(() => {
    const counts = Array(12).fill(0)
    attendance.filter(a => filteredIds.has(a.employeeId)).forEach(a => { if (a.status === 'absent') counts[new Date(a.date).getMonth()]++ })
    return counts
  }, [attendance, filteredIds])

  const deptRows = useMemo(() => {
    const deptMap = {}
    filteredEmps.forEach(e => { deptMap[e.dept] = (deptMap[e.dept] || 0) + 1 })
    return Object.entries(deptMap).map(([dept, total], i) => {
      const deptEmps    = filteredEmps.filter(e => e.dept === dept)
      const deptIds     = new Set(deptEmps.map(e => e.id))
      const dAtt        = attendance.filter(a => deptIds.has(a.employeeId))
      const presentDays = dAtt.filter(a => a.status === 'present').length
      const lvCount     = leaveRequests.filter(l => deptEmps.some(e => e.name === l.employee)).length
      const attTotal    = dAtt.filter(a => a.status === 'present' || a.status === 'absent').length
      const pct         = attTotal > 0 ? Math.round(presentDays / attTotal * 100) : 0
      return { dept, total, presentDays, lvCount, pct, color: DEPT_COLORS[i % DEPT_COLORS.length] }
    }).sort((a, b) => b.pct - a.pct)
  }, [filteredEmps, attendance, leaveRequests])

  const topEmps  = empAttPct.slice(0, TOP_N)
  const moreEmps = empAttPct.slice(TOP_N)

  const LEGEND = [
    { label: '90–100%', c: '#15803D', bg: '#DCFCE7', border: '#86EFAC' },
    { label: '75–89%',  c: '#1D4ED8', bg: '#EFF6FF', border: '#BFDBFE' },
    { label: '60–74%',  c: '#92400E', bg: '#FEF3C7', border: '#FCD34D' },
    { label: '< 60%',   c: '#B91C1C', bg: '#FEE2E2', border: '#FCA5A5' },
  ]

  // [NEW] Bulk download handlers
  const handleDownloadAllPDF = () => {
    setDlState('pdf')
    try {
      downloadAllReport(filteredEmps, attendance, {
        fromDate: fromDate || undefined,
        toDate:   toDate   || undefined,
        title: `Attendance Report${filterDept !== 'All' ? ` — ${filterDept}` : ' — All Employees'}`,
      })
    } finally { setTimeout(() => setDlState(null), 1000) }
  }

  const handleDownloadAllCSV = () => {
    setDlState('csv')
    try {
      let recs = attendance.filter(a => filteredIds.has(a.employeeId))
      if (fromDate) recs = recs.filter(r => r.date >= fromDate)
      if (toDate)   recs = recs.filter(r => r.date <= toDate)
      const rows = buildAttendanceRows(recs)
      const suffix = filterDept !== 'All' ? `_${filterDept}` : '_all'
      downloadCSV(rows, `attendance${suffix}.csv`)
    } finally { setTimeout(() => setDlState(null), 500) }
  }

  return (
    <div>
      {/* Page header */}
      <div className="ph">
        <div>
          <div className="ptitle">Reports & Analytics</div>
          <div className="psubt">Attendance insights, performance metrics and workforce data</div>
        </div>
        {/* [NEW] Bulk download buttons */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={handleDownloadAllPDF}
            disabled={dlState === 'pdf'}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '9px 16px', borderRadius: 11,
              background: dlState === 'pdf' ? '#94A3B8' : 'linear-gradient(135deg,#2563EB,#1D4ED8)',
              color: '#fff', fontSize: 12.5, fontWeight: 700, border: 'none',
              cursor: dlState === 'pdf' ? 'wait' : 'pointer', fontFamily: 'inherit',
              boxShadow: '0 3px 10px rgba(37,99,235,0.3)', transition: 'all 0.2s',
            }}
            onMouseEnter={e => { if (!dlState) { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 6px 18px rgba(37,99,235,0.4)' } }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 3px 10px rgba(37,99,235,0.3)' }}
          >
            {dlState === 'pdf' ? '⏳ Opening…' : '⬇ Download All (PDF)'}
          </button>
          <button
            onClick={handleDownloadAllCSV}
            disabled={dlState === 'csv'}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '9px 16px', borderRadius: 11,
              background: dlState === 'csv' ? '#94A3B8' : '#F0FFF4',
              border: `1.5px solid #86EFAC`, color: '#15803D',
              fontSize: 12.5, fontWeight: 700,
              cursor: dlState === 'csv' ? 'wait' : 'pointer', fontFamily: 'inherit',
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => { if (!dlState) e.currentTarget.style.background = '#DCFCE7' }}
            onMouseLeave={e => { e.currentTarget.style.background = dlState === 'csv' ? '#94A3B8' : '#F0FFF4' }}
          >
            {dlState === 'csv' ? '⏳ Downloading…' : '📄 Download All (CSV)'}
          </button>
        </div>
      </div>

      {/* [NEW] Date-range filter for bulk downloads */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14, alignItems: 'center', padding: '11px 16px', background: '#fff', borderRadius: 14, border: '1.5px solid var(--border)', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--dim)' }}>📅 Report Period:</span>
        {[['From', fromDate, setFromDate], ['To', toDate, setToDate]].map(([lbl, val, set]) => (
          <div key={lbl} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)' }}>{lbl}</label>
            <input type="date" value={val} onChange={e => set(e.target.value)}
              style={{ padding: '6px 10px', borderRadius: 9, border: '1.5px solid var(--border)', fontSize: 11.5, fontWeight: 600, color: 'var(--text)', background: '#fff', fontFamily: 'inherit', outline: 'none' }} />
          </div>
        ))}
        {(fromDate || toDate) && (
          <button onClick={() => { setFromDate(''); setToDate('') }}
            style={{ padding: '6px 12px', borderRadius: 9, border: '1.5px solid #FECACA', background: '#FEE2E2', fontSize: 11.5, fontWeight: 700, color: '#DC2626', cursor: 'pointer', fontFamily: 'inherit' }}>
            ✕ Clear Dates
          </button>
        )}
        <span style={{ fontSize: 11, color: 'var(--muted)', marginLeft: 'auto', fontWeight: 600 }}>
          {(fromDate || toDate) ? `Filtered: ${fromDate || 'start'} → ${toDate || 'today'}` : 'All dates'}
        </span>
      </div>

      {/* Dept / search filter bar */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 22, alignItems: 'center', padding: '11px 16px', background: '#fff', borderRadius: 14, border: '1.5px solid var(--border)', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--dim)' }}>🔍 Filter:</span>
        <select value={filterDept} onChange={e => { setFilterDept(e.target.value); setFilterSubDept('All') }}
          style={{ padding: '6px 11px', borderRadius: 9, border: '1.5px solid var(--border)', fontSize: 11.5, fontWeight: 600, color: 'var(--text)', background: '#fff', fontFamily: 'inherit', cursor: 'pointer', outline: 'none' }}>
          <option value="All">All Departments</option>
          {Object.keys(DEPT_TREE).map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        {filterDept !== 'All' && (
          <select value={filterSubDept} onChange={e => setFilterSubDept(e.target.value)}
            style={{ padding: '6px 11px', borderRadius: 9, border: '1.5px solid var(--border)', fontSize: 11.5, fontWeight: 600, color: 'var(--text)', background: '#fff', fontFamily: 'inherit', cursor: 'pointer', outline: 'none' }}>
            {subDepts.map(s => <option key={s} value={s}>{s === 'All' ? 'All Sub-Depts' : s}</option>)}
          </select>
        )}
        {(filterDept !== 'All' || filterSubDept !== 'All') && (
          <button onClick={() => { setFilterDept('All'); setFilterSubDept('All') }}
            style={{ padding: '6px 12px', borderRadius: 9, border: '1.5px solid #FECACA', background: '#FEE2E2', fontSize: 11.5, fontWeight: 700, color: '#DC2626', cursor: 'pointer', fontFamily: 'inherit' }}>
            ✕ Clear
          </button>
        )}
        <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>{filteredEmps.length} of {employees.length} employees</span>
      </div>

      {/* Top Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(155px,1fr))', gap: 14, marginBottom: 24 }}>
        <MetricCard icon="👥" label="Total Employees"   value={filteredEmps.length} color="#2563EB" bg="#EFF6FF" border="#BFDBFE" delay={0}   sub="Active workforce" />
        <MetricCard icon="📊" label="Avg Attendance"    value={`${avgPct}%`}        color={avgCfg.text} bg={avgCfg.bg} border={avgCfg.border} delay={60}  sub="This period" />
        <MetricCard icon="🌿" label="Total Leaves"      value={leaveRequests.filter(l => filteredEmps.some(e => e.name === l.employee)).length} color="#7C3AED" bg="#EDE9FE" border="#DDD6FE" delay={120} sub="All requests" />
        <MetricCard icon="⏱" label="Total Permissions"  value={permissions.filter(p => filteredEmps.some(e => e.name === p.employee)).length}  color="#0891B2" bg="#ECFEFF" border="#A5F3FC" delay={180} sub="All time" />
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        <div className="card card-p">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div style={{ width: 32, height: 32, borderRadius: 10, background: '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>📅</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--text)' }}>Monthly Present Days</div>
              <div style={{ fontSize: 11, color: 'var(--dim)', marginTop: 2 }}>All employees · 2026</div>
            </div>
          </div>
          <div style={{ height: 180 }}><AttendanceChart type="bar" data={monthlyPresent} labels={MO} color="#16A34A" label="Present" /></div>
        </div>
        <div className="card card-p">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div style={{ width: 32, height: 32, borderRadius: 10, background: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>📉</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--text)' }}>Monthly Absent Days</div>
              <div style={{ fontSize: 11, color: 'var(--dim)', marginTop: 2 }}>All employees · 2026</div>
            </div>
          </div>
          <div style={{ height: 180 }}><AttendanceChart type="bar" data={monthlyAbsent} labels={MO} color="#DC2626" label="Absent" /></div>
        </div>
      </div>

      {/* Today summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 14, marginBottom: 20 }}>
        <MetricCard icon="✅" label="Present Today"  value={presentToday}  color="#16A34A" bg="#DCFCE7" border="#86EFAC" sub={`of ${filteredEmps.length}`} />
        <MetricCard icon="🌿" label="On Leave Today" value={onLeaveToday}  color="#7C3AED" bg="#EDE9FE" border="#DDD6FE" sub="approved" />
        <MetricCard icon="❌" label="Absent Today"   value={absentToday}   color="#DC2626" bg="#FEE2E2" border="#FCA5A5" sub="unaccounted" />
      </div>

      {/* Employee Attendance % table */}
      <div className="card card-p" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>📈</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--text)' }}>Employee Attendance Percentage</div>
            <div style={{ fontSize: 11, color: 'var(--dim)', marginTop: 2 }}>
              {filterDept !== 'All' ? filterDept : 'All Departments'}{filterSubDept !== 'All' ? ` · ${filterSubDept}` : ''} · Click any row to view full report
            </div>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {LEGEND.map(l => (
              <span key={l.label} style={{ fontSize: 10.5, fontWeight: 700, color: l.c, background: l.bg, border: `1px solid ${l.border}`, borderRadius: 99, padding: '2px 9px' }}>{l.label}</span>
            ))}
          </div>
        </div>
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th style={{ ...TH, textAlign: 'left', minWidth: 190 }}>Employee</th>
                <th style={{ ...TH, textAlign: 'center', minWidth: 120 }}>Department</th>
                <th style={{ ...TH, textAlign: 'left' }}>Attendance</th>
                <th style={{ ...TH, textAlign: 'center' }}>Report</th>
              </tr>
            </thead>
            <tbody>
              {topEmps.length === 0 ? (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--dim)' }}>
                  <div style={{ fontSize: 28, marginBottom: 8 }}>🔍</div>
                  <div style={{ fontWeight: 600 }}>No employees match this filter</div>
                </td></tr>
              ) : topEmps.map((e, i) => (
                <EmpBar key={e.id} emp={e} pct={e.pct} delay={i * 40} onClick={() => setSelectedEmp(e)} />
              ))}
            </tbody>
          </table>
        </div>
        {moreEmps.length > 0 && (
          <div style={{ marginTop: 14, textAlign: 'center' }}>
            <button
              onClick={() => setShowMore(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 20px', borderRadius: 12, background: 'linear-gradient(135deg,#EFF6FF,#DBEAFE)', border: '1.5px solid #BFDBFE', fontSize: 12.5, fontWeight: 800, color: '#1D4ED8', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.2s ease' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'linear-gradient(135deg,#2563EB,#1D4ED8)'; e.currentTarget.style.color = '#fff' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'linear-gradient(135deg,#EFF6FF,#DBEAFE)'; e.currentTarget.style.color = '#1D4ED8' }}
            >
              👁 +{moreEmps.length} more employees
            </button>
          </div>
        )}
      </div>

      {/* Department Summary */}
      {deptRows.length > 0 && (
        <div className="card card-p" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>🏢</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--text)' }}>Department Summary</div>
              <div style={{ fontSize: 11, color: 'var(--dim)', marginTop: 2 }}>Attendance rate by department</div>
            </div>
          </div>
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th style={{ ...TH, textAlign: 'left' }}>Department</th>
                  <th style={{ ...TH, textAlign: 'center' }}>Employees</th>
                  <th style={{ ...TH, textAlign: 'center' }}>Present Days</th>
                  <th style={{ ...TH, textAlign: 'center' }}>Leave Requests</th>
                  <th style={{ ...TH, textAlign: 'left', minWidth: 180 }}>Attendance Rate</th>
                </tr>
              </thead>
              <tbody>
                {deptRows.map((r, i) => <DeptRow key={r.dept} {...r} idx={i} />)}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quick Insights */}
      <div className="card card-p" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: '#EDE9FE', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>🏆</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--text)' }}>Quick Insights</div>
            <div style={{ fontSize: 11, color: 'var(--dim)', marginTop: 2 }}>Top performers and employees needing attention</div>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 20 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <span style={{ fontSize: 15 }}>🥇</span>
              <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--text)' }}>Top Performers</span>
              <span style={{ marginLeft: 'auto', background: '#DCFCE7', color: '#15803D', border: '1px solid #86EFAC', borderRadius: 99, fontSize: 10, fontWeight: 800, padding: '2px 9px' }}>≥ 90%</span>
            </div>
            {empAttPct.filter(e => e.pct >= 90).length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--dim)', fontSize: 12, padding: '16px 0' }}>No employees at 90%+ yet</div>
            ) : empAttPct.filter(e => e.pct >= 90).slice(0, 5).map((e, i) => {
              const cfg = pctColor(e.pct)
              const medals = ['🥇', '🥈', '🥉', '⭐', '⭐']
              return (
                <div key={e.id}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 12, background: '#F8FFFA', border: '1px solid #D1FAE5', marginBottom: 7, transition: 'all 0.18s', cursor: 'pointer', animation: `rowFadeIn 0.32s ease ${i * 50}ms both` }}
                  onClick={() => setSelectedEmp(e)}
                  onMouseEnter={ev => { ev.currentTarget.style.background = '#ECFDF5'; ev.currentTarget.style.borderColor = '#86EFAC' }}
                  onMouseLeave={ev => { ev.currentTarget.style.background = '#F8FFFA'; ev.currentTarget.style.borderColor = '#D1FAE5' }}
                >
                  <span style={{ fontSize: 15 }}>{medals[i] || '⭐'}</span>
                  <div style={{ width: 30, height: 30, borderRadius: 9, background: `linear-gradient(135deg,${cfg.bar},${cfg.bar}bb)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10.5, fontWeight: 800, color: '#fff', flexShrink: 0 }}>{e.av}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.name}</div>
                    <div style={{ fontSize: 10.5, color: 'var(--dim)' }}>{e.dept}</div>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 900, color: cfg.text, background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 99, padding: '2px 9px', flexShrink: 0 }}>{e.pct}%</span>
                </div>
              )
            })}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <span style={{ fontSize: 15 }}>⚠️</span>
              <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--text)' }}>Needs Attention</span>
              <span style={{ marginLeft: 'auto', background: '#FEE2E2', color: '#B91C1C', border: '1px solid #FCA5A5', borderRadius: 99, fontSize: 10, fontWeight: 800, padding: '2px 9px' }}>{'< 70%'}</span>
            </div>
            {empAttPct.filter(e => e.pct < 70).length === 0 ? (
              <div style={{ padding: '18px 14px', background: '#F0FFF4', borderRadius: 12, border: '1.5px solid #BBF7D0', textAlign: 'center' }}>
                <div style={{ fontSize: 24, marginBottom: 6 }}>✅</div>
                <div style={{ fontWeight: 700, fontSize: 13, color: '#15803D' }}>All employees above 70%</div>
                <div style={{ fontSize: 11, color: '#16A34A', marginTop: 3 }}>Great team attendance!</div>
              </div>
            ) : empAttPct.filter(e => e.pct < 70).map((e, i) => (
              <div key={e.id}
                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 12, background: '#FFF5F5', border: '1.5px solid #FEE2E2', marginBottom: 7, transition: 'all 0.18s', cursor: 'pointer', animation: `rowFadeIn 0.32s ease ${i * 50}ms both` }}
                onClick={() => setSelectedEmp(e)}
                onMouseEnter={ev => { ev.currentTarget.style.background = '#FEE2E2'; ev.currentTarget.style.borderColor = '#FCA5A5' }}
                onMouseLeave={ev => { ev.currentTarget.style.background = '#FFF5F5'; ev.currentTarget.style.borderColor = '#FEE2E2' }}
              >
                <span style={{ fontSize: 15 }}>⚠️</span>
                <div style={{ width: 30, height: 30, borderRadius: 9, background: 'linear-gradient(135deg,#DC2626,#F87171)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10.5, fontWeight: 800, color: '#fff', flexShrink: 0 }}>{e.av}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, color: '#B91C1C', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.name}</div>
                  <div style={{ fontSize: 10.5, color: '#DC2626', opacity: 0.8 }}>{e.dept}</div>
                </div>
                <span style={{ fontSize: 12, fontWeight: 900, color: '#B91C1C', background: '#FEE2E2', border: '1px solid #FCA5A5', borderRadius: 99, padding: '2px 9px', flexShrink: 0 }}>{e.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modals */}
      {selectedEmp && (
        <EmpReportModal
          emp={selectedEmp}
          pct={selectedEmp.pct}
          attendance={attendance}
          leaveRequests={leaveRequests}
          permissions={permissions}
          onClose={() => setSelectedEmp(null)}
        />
      )}
      {showMore && (
        <MoreEmpModal
          emps={moreEmps}
          onClose={() => setShowMore(false)}
          onSelect={e => { setShowMore(false); setSelectedEmp(e) }}
        />
      )}

      <style>{`
        @keyframes rowFadeIn { from { opacity:0; transform:translateX(-5px); } to { opacity:1; transform:none; } }
        @keyframes modalIn   { from { opacity:0; transform:scale(0.94) translateY(12px); } to { opacity:1; transform:none; } }
      `}</style>
    </div>
  )
}
