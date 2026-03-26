// =============================================================================
// reportEngine.js  — NEW FILE
// =============================================================================
// Pure-JS attendance report engine. No external PDF library required —
// generates a fully styled HTML document and uses window.print() with a
// print-specific stylesheet to produce a pixel-perfect PDF via the browser's
// built-in "Save as PDF" printer.  Also provides CSV download.
//
// Exports:
//   computeRow(record)           → enriched attendance row object
//   buildAttendanceRows(records) → array of enriched rows
//   downloadEmployeeReport(emp, records)  → opens print dialog for one employee
//   downloadAllReport(employees, allRecords, opts) → opens print dialog for all
//   downloadCSV(rows, filename)  → triggers CSV file download
// =============================================================================

// ── Office constants ──────────────────────────────────────────────────────────
const OFFICE_START_MIN = 9 * 60 + 45   // 9:45 AM
const GRACE_TIME_MIN   = 10 * 60        // 10:00 AM
const REQUIRED_MIN     = 9 * 60         // 9 hours

// ── Helpers ───────────────────────────────────────────────────────────────────
function toMins(t) {
  if (!t) return 0
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

function fmtMins(m) {
  if (!m || m <= 0) return '0'
  const h = Math.floor(m / 60)
  const min = m % 60
  return h > 0 ? `${h}h ${String(min).padStart(2, '0')}m` : `${min}m`
}

function fmtDate(d) {
  if (!d) return '—'
  const dt = new Date(d + 'T00:00:00')
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function pad(n) { return String(n).padStart(2, '0') }

function nowStr() {
  const n = new Date()
  return `${pad(n.getDate())}-${pad(n.getMonth() + 1)}-${n.getFullYear()} ${pad(n.getHours())}:${pad(n.getMinutes())}`
}

// ── Core computation ──────────────────────────────────────────────────────────
/**
 * Given a raw attendance record, compute all report fields.
 * @param {object} rec  raw attendance record from AppContext
 * @returns {object}    enriched row ready for display / export
 */
export function computeRow(rec) {
  // Absent / leave / no times
  if (!rec.checkIn || !rec.checkOut) {
    return {
      ...rec,
      lateMinutes:         0,
      workedMinutes:       0,
      workedHours:         '—',
      compensationMinutes: 0,
      otMinutes:           0,
      shortMinutes:        0,
      statusLabel:         rec.status === 'absent' ? 'Absent'
                         : rec.status === 'leave'  ? 'On Leave'
                         : rec.status === 'permission' ? 'Permission'
                         : 'Absent',
    }
  }

  const ciMin    = toMins(rec.checkIn)
  let   coMin    = toMins(rec.checkOut)
  if (coMin < ciMin) coMin += 24 * 60          // overnight shift

  const worked   = coMin - ciMin
  const isLate   = ciMin > GRACE_TIME_MIN
  const late     = isLate ? Math.max(0, ciMin - OFFICE_START_MIN) : 0
  const extra    = worked - REQUIRED_MIN

  let comp = 0, ot = 0, short = 0, statusLabel

  if (!isLate) {
    if      (extra > 0) { ot    = extra;       statusLabel = 'OT'       }
    else if (extra < 0) { short = -extra;      statusLabel = 'Short'    }
    else                {                      statusLabel = 'On Time'   }
  } else {
    if (extra > 0) {
      comp       = Math.min(extra, late)
      ot         = Math.max(0, extra - late)
      statusLabel = ot > 0 ? 'Late + OT' : 'Late'
    } else if (extra < 0) {
      short      = -extra + late
      statusLabel = 'Short'
    } else {
      statusLabel = 'Late'
    }
  }

  return {
    ...rec,
    lateMinutes:         late,
    workedMinutes:       worked,
    workedHours:         fmtMins(worked),
    compensationMinutes: comp,
    otMinutes:           ot,
    shortMinutes:        short,
    statusLabel,
  }
}

/**
 * Build enriched row array from raw attendance records.
 */
export function buildAttendanceRows(records) {
  return [...records]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(computeRow)
}

// ── Status colour (for HTML report) ──────────────────────────────────────────
function statusStyle(label) {
  const map = {
    'On Time':   { bg: '#DCFCE7', color: '#15803D', border: '#86EFAC' },
    'OT':        { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' },
    'Late':      { bg: '#FEF3C7', color: '#92400E', border: '#FCD34D' },
    'Late + OT': { bg: '#EDE9FE', color: '#6D28D9', border: '#C4B5FD' },
    'Short':     { bg: '#FEE2E2', color: '#B91C1C', border: '#FCA5A5' },
    'Absent':    { bg: '#F1F5F9', color: '#64748B', border: '#CBD5E1' },
    'On Leave':  { bg: '#EDE9FE', color: '#6D28D9', border: '#DDD6FE' },
    'Permission':{ bg: '#FEF9C3', color: '#713F12', border: '#FDE68A' },
  }
  return map[label] || map['Absent']
}

// ── HTML report builder ───────────────────────────────────────────────────────
function buildTableRows(rows) {
  return rows.map((r, i) => {
    const s = statusStyle(r.statusLabel)
    const rowBg = i % 2 === 0 ? '#fff' : '#F8FAFC'
    return `
      <tr style="background:${rowBg}">
        <td>${r.employeeId ?? '—'}</td>
        <td style="font-weight:600;color:#1E293B">${r.employeeName ?? '—'}</td>
        <td>${fmtDate(r.date)}</td>
        <td style="color:${r.checkIn ? '#16A34A' : '#94A3B8'};font-family:monospace">${r.checkIn || '—'}</td>
        <td style="color:${r.checkOut ? '#DC2626' : '#94A3B8'};font-family:monospace">${r.checkOut || '—'}</td>
        <td style="color:${r.lateMinutes > 0 ? '#92400E' : '#94A3B8'}">${r.lateMinutes > 0 ? r.lateMinutes + 'm' : '—'}</td>
        <td style="font-weight:600">${r.workedHours}</td>
        <td style="color:${r.compensationMinutes > 0 ? '#0891B2' : '#94A3B8'}">${r.compensationMinutes > 0 ? r.compensationMinutes + 'm' : '—'}</td>
        <td style="color:${r.otMinutes > 0 ? '#1D4ED8' : '#94A3B8'}">${r.otMinutes > 0 ? r.otMinutes + 'm' : '—'}</td>
        <td style="color:${r.shortMinutes > 0 ? '#B91C1C' : '#94A3B8'}">${r.shortMinutes > 0 ? r.shortMinutes + 'm' : '—'}</td>
        <td>
          <span style="display:inline-block;padding:2px 10px;border-radius:99px;font-size:10px;font-weight:800;
            background:${s.bg};color:${s.color};border:1px solid ${s.border}">
            ${r.statusLabel}
          </span>
        </td>
      </tr>`
  }).join('\n')
}

function buildSummaryBox(rows, empName) {
  const present     = rows.filter(r => ['On Time','OT','Late','Late + OT'].includes(r.statusLabel)).length
  const absent      = rows.filter(r => r.statusLabel === 'Absent').length
  const late        = rows.filter(r => r.lateMinutes > 0).length
  const totalOT     = rows.reduce((s, r) => s + (r.otMinutes || 0), 0)
  const totalShort  = rows.reduce((s, r) => s + (r.shortMinutes || 0), 0)
  const totalWorked = rows.reduce((s, r) => s + (r.workedMinutes || 0), 0)
  const pct         = rows.length > 0 ? Math.round(present / rows.length * 100) : 0

  return `
  <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:22px">
    ${[
      { label: 'Present', value: present,          color: '#16A34A', bg: '#DCFCE7', border: '#86EFAC' },
      { label: 'Absent',  value: absent,           color: '#DC2626', bg: '#FEE2E2', border: '#FECACA' },
      { label: 'Late Days', value: late,           color: '#92400E', bg: '#FEF3C7', border: '#FCD34D' },
      { label: 'Total OT', value: fmtMins(totalOT), color: '#1D4ED8', bg: '#EFF6FF', border: '#BFDBFE' },
      { label: 'Short',   value: fmtMins(totalShort), color: '#B91C1C', bg: '#FEE2E2', border: '#FECACA' },
      { label: 'Worked',  value: fmtMins(totalWorked), color: '#7C3AED', bg: '#EDE9FE', border: '#DDD6FE' },
      { label: 'Attendance', value: pct + '%',     color: pct >= 90 ? '#15803D' : pct >= 75 ? '#1D4ED8' : '#DC2626',
        bg: pct >= 90 ? '#DCFCE7' : pct >= 75 ? '#EFF6FF' : '#FEE2E2',
        border: pct >= 90 ? '#86EFAC' : pct >= 75 ? '#BFDBFE' : '#FCA5A5' },
    ].map(s => `
      <div style="flex:1;min-width:90px;background:${s.bg};border:1.5px solid ${s.border};
        border-radius:12px;padding:12px 14px;text-align:center">
        <div style="font-size:20px;font-weight:900;color:${s.color};line-height:1">${s.value}</div>
        <div style="font-size:9px;font-weight:800;color:${s.color};margin-top:4px;text-transform:uppercase;
          letter-spacing:0.06em;opacity:0.8">${s.label}</div>
      </div>`).join('\n')}
  </div>`
}

function htmlReport({ title, subtitle, period, empSection, rows }) {
  const tableRows = buildTableRows(rows)

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${title}</title>
<style>
  * { box-sizing:border-box; margin:0; padding:0; }
  body {
    font-family: -apple-system, 'Segoe UI', sans-serif;
    font-size: 12px; color: #1E293B;
    background: #fff;
  }
  .page { max-width: 960px; margin: 0 auto; padding: 32px 36px; }

  /* Header */
  .header {
    display:flex; align-items:flex-start; justify-content:space-between;
    padding-bottom:18px; border-bottom:3px solid #2563EB; margin-bottom:22px;
  }
  .logo-block { display:flex; align-items:center; gap:14px; }
  .logo-mark {
    width:48px; height:48px; border-radius:14px;
    background:linear-gradient(135deg,#2563EB,#7C3AED);
    display:flex; align-items:center; justify-content:center;
    font-size:20px; font-weight:900; color:#fff;
  }
  .report-title { font-size:22px; font-weight:900; color:#1E293B; letter-spacing:-0.5px; }
  .report-sub   { font-size:11px; color:#64748B; margin-top:3px; font-weight:600; }
  .meta-block   { text-align:right; }
  .meta-label   { font-size:9px; font-weight:800; color:#94A3B8; text-transform:uppercase;
                  letter-spacing:0.1em; margin-bottom:2px; }
  .meta-value   { font-size:11px; font-weight:700; color:#475569; }

  /* Rules box */
  .rules-box {
    background:#F0F9FF; border:1.5px solid #BAE6FD; border-radius:12px;
    padding:12px 16px; margin-bottom:20px;
    display:flex; gap:24px; flex-wrap:wrap;
  }
  .rule-item { font-size:10px; color:#0C4A6E; }
  .rule-item strong { color:#0369A1; }

  /* Employee card */
  .emp-card {
    background:#F8FAFC; border:1.5px solid #E2E8F0; border-radius:14px;
    padding:14px 18px; margin-bottom:18px;
    display:flex; align-items:center; gap:16px; flex-wrap:wrap;
  }
  .emp-av {
    width:44px; height:44px; border-radius:12px; flex-shrink:0;
    background:linear-gradient(135deg,#2563EB,#60A5FA);
    display:flex; align-items:center; justify-content:center;
    font-size:15px; font-weight:900; color:#fff;
  }
  .emp-name  { font-size:16px; font-weight:800; color:#1E293B; }
  .emp-meta  { font-size:11px; color:#64748B; margin-top:3px; }

  /* Table */
  .att-table { width:100%; border-collapse:collapse; font-size:11px; }
  .att-table thead tr {
    background:linear-gradient(135deg,#1E293B,#334155);
  }
  .att-table thead th {
    padding:10px 11px; text-align:center; color:#E2E8F0;
    font-size:9.5px; font-weight:800; text-transform:uppercase;
    letter-spacing:0.08em; white-space:nowrap;
    border:1px solid #475569;
  }
  .att-table thead th:nth-child(1) { text-align:left; }
  .att-table thead th:nth-child(2) { text-align:left; }
  .att-table tbody td {
    padding:9px 11px; text-align:center;
    border:1px solid #E2E8F0; font-size:10.5px;
  }
  .att-table tbody td:nth-child(1),
  .att-table tbody td:nth-child(2) { text-align:left; }
  .att-table tbody tr:hover td { background:#EFF6FF !important; }

  /* Footer */
  .footer {
    margin-top:28px; padding-top:14px;
    border-top:1.5px solid #E2E8F0;
    display:flex; justify-content:space-between;
    font-size:10px; color:#94A3B8;
  }

  @media print {
    body { background:#fff; }
    .page { padding:16px 20px; max-width:none; }
    .att-table { page-break-inside:auto; }
    .att-table tbody tr { page-break-inside:avoid; }
    @page { margin:1cm; size:A4 landscape; }
    .no-print { display:none !important; }
  }
</style>
</head>
<body>
<div class="page">

  <!-- Header -->
  <div class="header">
    <div class="logo-block">
      <div class="logo-mark">HR</div>
      <div>
        <div class="report-title">${title}</div>
        <div class="report-sub">${subtitle}</div>
      </div>
    </div>
    <div class="meta-block">
      <div class="meta-label">Generated</div>
      <div class="meta-value">${nowStr()}</div>
      ${period ? `<div class="meta-label" style="margin-top:8px">Period</div>
      <div class="meta-value">${period}</div>` : ''}
    </div>
  </div>

  <!-- Office Rules -->
  <div class="rules-box">
    <div class="rule-item">⏰ <strong>Office Start:</strong> 9:45 AM</div>
    <div class="rule-item">🕙 <strong>Grace Time:</strong> 10:00 AM</div>
    <div class="rule-item">⏱ <strong>Required Hours:</strong> 9 hrs/day</div>
    <div class="rule-item">✅ <strong>On Time:</strong> Check-in ≤ 10:00 AM</div>
    <div class="rule-item">⚠ <strong>Late:</strong> Late Mins = In − 9:45</div>
    <div class="rule-item">📈 <strong>OT:</strong> Extra after compensation</div>
    <div class="rule-item">📉 <strong>Short:</strong> Worked &lt; 9h</div>
  </div>

  ${empSection || ''}

  <!-- Table -->
  <table class="att-table">
    <thead>
      <tr>
        <th>Emp ID</th>
        <th>Name</th>
        <th>Date</th>
        <th>In Time</th>
        <th>Out Time</th>
        <th>Late (m)</th>
        <th>Worked</th>
        <th>Comp (m)</th>
        <th>OT (m)</th>
        <th>Short (m)</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${tableRows}
    </tbody>
  </table>

  <!-- Footer -->
  <div class="footer">
    <span>HR Nexus · Attendance Management System</span>
    <span>Generated on ${nowStr()}</span>
    <span>Total Records: ${rows.length}</span>
  </div>

</div>
</body>
</html>`
}

// ── Print-to-PDF via new window ───────────────────────────────────────────────
function printHTML(html, filename) {
  const win = window.open('', '_blank', 'width=1100,height=800')
  if (!win) {
    alert('Pop-up blocked! Please allow pop-ups for this site to download PDF reports.')
    return
  }
  win.document.write(html)
  win.document.close()
  win.focus()
  // Give browser a moment to render fonts / styles, then print
  setTimeout(() => {
    win.print()
    // Close the tab after the print dialog is dismissed
    win.onafterprint = () => win.close()
  }, 600)
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Download a PDF report for a single employee.
 * @param {object} emp       employee object  { id, name, av, dept, role, email }
 * @param {array}  allRecords  all attendance records from AppContext
 */
export function downloadEmployeeReport(emp, allRecords) {
  const empRecords = allRecords.filter(r => r.employeeId === emp.id)
  if (empRecords.length === 0) {
    alert(`No attendance records found for ${emp.name}.`)
    return
  }

  const rows = buildAttendanceRows(empRecords)
  const dates = empRecords.map(r => r.date).sort()
  const period = dates.length > 0 ? `${fmtDate(dates[0])} – ${fmtDate(dates[dates.length - 1])}` : '—'

  const av = emp.av || emp.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'

  const empSection = `
    <div class="emp-card">
      <div class="emp-av">${av}</div>
      <div>
        <div class="emp-name">${emp.name}</div>
        <div class="emp-meta">${emp.role || emp.position || ''} · ${emp.dept || ''} · ${emp.email || ''}</div>
      </div>
    </div>
    ${buildSummaryBox(rows, emp.name)}`

  const html = htmlReport({
    title:     `Attendance Report — ${emp.name}`,
    subtitle:  `Individual Employee Attendance Report`,
    period,
    empSection,
    rows,
  })

  printHTML(html, `attendance_${emp.name.replace(/\s+/g, '_')}.pdf`)
}

/**
 * Download a PDF report for all employees (or a filtered subset).
 * @param {array}  employees   array of employee objects
 * @param {array}  allRecords  all attendance records from AppContext
 * @param {object} opts        { fromDate?, toDate?, title? }
 */
export function downloadAllReport(employees, allRecords, opts = {}) {
  const { fromDate, toDate, title } = opts

  let records = allRecords
  if (fromDate) records = records.filter(r => r.date >= fromDate)
  if (toDate)   records = records.filter(r => r.date <= toDate)

  const rows = buildAttendanceRows(records)
  if (rows.length === 0) {
    alert('No attendance records found for the selected period.')
    return
  }

  const dates = records.map(r => r.date).sort()
  const period = dates.length > 0 ? `${fmtDate(dates[0])} – ${fmtDate(dates[dates.length - 1])}` : '—'

  const html = htmlReport({
    title:    title || 'Attendance Report — All Employees',
    subtitle: `${employees.length} Employees · Full Attendance Register`,
    period,
    empSection: '',
    rows,
  })

  printHTML(html, 'attendance_all_employees.pdf')
}

/**
 * Download attendance data as a CSV file.
 * @param {array}  rows      enriched row array (from buildAttendanceRows)
 * @param {string} filename  e.g. "attendance_Arjun.csv"
 */
export function downloadCSV(rows, filename = 'attendance_report.csv') {
  const headers = [
    'Employee ID', 'Employee Name', 'Date',
    'Check-In', 'Check-Out',
    'Late (mins)', 'Worked Hours', 'Worked (mins)',
    'Compensation (mins)', 'OT (mins)', 'Short (mins)',
    'Status',
  ]

  const escape = v => {
    const s = String(v ?? '')
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s
  }

  const csvRows = rows.map(r => [
    r.employeeId   ?? '',
    r.employeeName ?? '',
    r.date         ?? '',
    r.checkIn      ?? '',
    r.checkOut     ?? '',
    r.lateMinutes         ?? 0,
    r.workedHours         ?? '',
    r.workedMinutes       ?? 0,
    r.compensationMinutes ?? 0,
    r.otMinutes           ?? 0,
    r.shortMinutes        ?? 0,
    r.statusLabel         ?? r.status ?? '',
  ])

  const csv = [headers, ...csvRows].map(row => row.map(escape).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}
