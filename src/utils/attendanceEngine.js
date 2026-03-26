// =============================================================================
// attendanceEngine.js
// =============================================================================
// NEW FILE — Central attendance business logic engine.
//
// Office Rules:
//   - Office start time  : 9:45 AM  (OFFICE_START_MIN = 585)
//   - Grace cutoff       : 10:00 AM (GRACE_TIME_MIN   = 600)
//   - Required hours/day : 9 hours  (REQUIRED_MIN     = 540)
//
// Status values produced:
//   'on_time'  — checked in ≤ 10:00 AM, worked ≥ 9h (or exactly)
//   'ot'       — on time, worked > 9h
//   'late'     — checked in > 10:00 AM, late fully/partially compensated
//   'late_ot'  — late but worked enough to compensate AND earn OT
//   'short'    — worked < 9h (including uncompensated late minutes)
//   'absent'   — no check-in / check-out data
//   'permission' / 'leave' — preserved as-is (not recalculated)
//
// Usage:
//   import { computeAttendance, enrichRecord, applyEngineToRecords } from '../utils/attendanceEngine'
//
//   const result = computeAttendance('10:15', '19:30')
//   // → { lateMinutes:30, workedMinutes:555, workedHours:'9h 15m',
//   //     compensationMinutes:30, otMinutes:15, shortMinutes:0, status:'late_ot' }
// =============================================================================

// ── Constants ─────────────────────────────────────────────────────────────────
export const OFFICE_START_MIN = 9 * 60 + 45  // 585 → 9:45 AM
export const GRACE_TIME_MIN   = 10 * 60       // 600 → 10:00 AM
export const REQUIRED_MIN     = 9 * 60        // 540 → 9 hours

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Convert "HH:MM" string to total minutes from midnight.
 * @param {string} timeStr  e.g. "09:45"
 * @returns {number}
 */
export function timeToMinutes(timeStr) {
  if (!timeStr) return 0
  const [h, m] = timeStr.split(':').map(Number)
  return h * 60 + m
}

/**
 * Format a minutes count into a human-readable hours string.
 * @param {number} mins
 * @returns {string}  e.g. "9h 15m" or "8h 00m"
 */
export function formatMinutes(mins) {
  if (mins == null || mins <= 0) return '0h 00m'
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return `${h}h ${String(m).padStart(2, '0')}m`
}

/**
 * Format total hours (decimal) as "Xh Ym" — used for the legacy `hours` field.
 * @param {number|null} hours  decimal hours e.g. 9.25
 * @returns {string}
 */
export function formatHoursDecimal(hours) {
  if (hours == null || hours <= 0) return '—'
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

// ── Core engine ───────────────────────────────────────────────────────────────

/**
 * Compute attendance metrics for a single check-in/check-out pair.
 *
 * @param {string} checkIn   "HH:MM" 24-hour format
 * @param {string} checkOut  "HH:MM" 24-hour format
 * @returns {{
 *   lateMinutes:         number,
 *   workedMinutes:       number,
 *   workedHours:         string,
 *   compensationMinutes: number,
 *   otMinutes:           number,
 *   shortMinutes:        number,
 *   status:              string
 * }}
 */
export function computeAttendance(checkIn, checkOut) {
  const ciMin = timeToMinutes(checkIn)
  let   coMin = timeToMinutes(checkOut)

  // Handle overnight shifts (checkout before midnight wraps to next day)
  if (coMin < ciMin) coMin += 24 * 60

  const workedMinutes = coMin - ciMin
  const isLate        = ciMin > GRACE_TIME_MIN  // arrived after 10:00 AM
  const extra         = workedMinutes - REQUIRED_MIN  // positive = surplus, negative = deficit

  // Late minutes are measured from OFFICE_START (9:45), not from grace time
  const lateMinutes = isLate ? Math.max(0, ciMin - OFFICE_START_MIN) : 0

  let compensationMinutes = 0
  let otMinutes           = 0
  let shortMinutes        = 0
  let status

  if (!isLate) {
    // ── On-time branch ──────────────────────────────────────────────────────
    if (extra > 0) {
      // Worked beyond 9h → all extra is OT
      otMinutes = extra
      status    = 'ot'
    } else if (extra < 0) {
      // Left early → short hours
      shortMinutes = Math.abs(extra)
      status       = 'short'
    } else {
      // Exactly 9h
      status = 'on_time'
    }
  } else {
    // ── Late branch ─────────────────────────────────────────────────────────
    if (extra > 0) {
      // Employee worked MORE than 9h — extra first compensates late, then OT
      compensationMinutes = Math.min(extra, lateMinutes)
      otMinutes           = Math.max(0, extra - lateMinutes)
      status              = otMinutes > 0 ? 'late_ot' : 'late'
    } else if (extra < 0) {
      // Employee worked LESS than 9h AND was late → compound deficit
      shortMinutes = Math.abs(extra) + lateMinutes
      status       = 'short'
    } else {
      // Worked exactly 9h but arrived late → still late (uncompensated)
      status = 'late'
    }
  }

  return {
    lateMinutes,
    workedMinutes,
    workedHours: formatMinutes(workedMinutes),
    compensationMinutes,
    otMinutes,
    shortMinutes,
    status,
  }
}

// ── Record enrichment ─────────────────────────────────────────────────────────

/**
 * Enrich a single attendance record object with computed business-logic fields.
 * Records with status 'absent', 'leave', or missing check-in/out are returned
 * unchanged (except absent records get zeroed numeric fields).
 *
 * @param {object} record  The raw attendance record from state / data layer
 * @returns {object}       Enriched record with lateMinutes, otMinutes, etc.
 */
export function enrichRecord(record) {
  // Skip non-present records — do not overwrite leave / permission status
  if (!record.checkIn || !record.checkOut) {
    return {
      ...record,
      lateMinutes:         0,
      workedMinutes:       0,
      workedHours:         '—',
      compensationMinutes: 0,
      otMinutes:           0,
      shortMinutes:        0,
      // Keep existing status for absent/leave/permission
    }
  }

  // Don't recalculate permission or leave records — they are manually approved
  if (record.status === 'permission' || record.status === 'leave') {
    // Still compute hours for display, but keep status
    const ciMin = timeToMinutes(record.checkIn)
    let   coMin = timeToMinutes(record.checkOut)
    if (coMin < ciMin) coMin += 24 * 60
    const workedMinutes = coMin - ciMin
    return {
      ...record,
      workedMinutes,
      workedHours: formatMinutes(workedMinutes),
      lateMinutes:         0,
      compensationMinutes: 0,
      otMinutes:           0,
      shortMinutes:        workedMinutes < REQUIRED_MIN ? REQUIRED_MIN - workedMinutes : 0,
      // status preserved as 'permission' or 'leave'
    }
  }

  // Full calculation for present records
  const computed = computeAttendance(record.checkIn, record.checkOut)

  return {
    ...record,
    // Legacy decimal hours field (kept for backward compat with existing UI)
    hours: +(computed.workedMinutes / 60).toFixed(1),
    // New enriched fields
    lateMinutes:         computed.lateMinutes,
    workedMinutes:       computed.workedMinutes,
    workedHours:         computed.workedHours,
    compensationMinutes: computed.compensationMinutes,
    otMinutes:           computed.otMinutes,
    shortMinutes:        computed.shortMinutes,
    status:              computed.status,  // replaces raw 'present'
  }
}

/**
 * Apply enrichRecord() to an entire array of attendance records.
 * Useful for migrating existing mock data or re-running calculations
 * after a rule change.
 *
 * @param {object[]} records
 * @returns {object[]}
 */
export function applyEngineToRecords(records) {
  return records.map(enrichRecord)
}

// ── Status display helpers ────────────────────────────────────────────────────

/**
 * Canonical UI configuration for each attendance status value.
 * Merges new engine statuses with legacy statuses used in the UI.
 */
export const STATUS_CONFIG = {
  // ── New engine statuses ──────────────────────────────────────────────────
  on_time:    { bg:'#DCFCE7', color:'#15803D', border:'#86EFAC', dot:'#22C55E', label:'On Time'    },
  ot:         { bg:'#EFF6FF', color:'#1D4ED8', border:'#BFDBFE', dot:'#2563EB', label:'OT'          },
  late:       { bg:'#FEF3C7', color:'#92400E', border:'#FCD34D', dot:'#F59E0B', label:'Late'        },
  late_ot:    { bg:'#EDE9FE', color:'#6D28D9', border:'#C4B5FD', dot:'#8B5CF6', label:'Late + OT'  },
  short:      { bg:'#FEE2E2', color:'#B91C1C', border:'#FCA5A5', dot:'#EF4444', label:'Short'       },
  // ── Legacy statuses (preserved for permission/leave/absent) ──────────────
  present:    { bg:'#DCFCE7', color:'#15803D', border:'#86EFAC', dot:'#22C55E', label:'Present'    },
  absent:     { bg:'#FEE2E2', color:'#B91C1C', border:'#FCA5A5', dot:'#EF4444', label:'Absent'     },
  permission: { bg:'#FEF9C3', color:'#713F12', border:'#FDE68A', dot:'#CA8A04', label:'Permission' },
  leave:      { bg:'#EDE9FE', color:'#6D28D9', border:'#C4B5FD', dot:'#8B5CF6', label:'On Leave'   },
}

/**
 * Get display config for a status string.
 * Falls back to 'absent' style for unknown statuses.
 */
export function getStatusConfig(status) {
  return STATUS_CONFIG[status] || STATUS_CONFIG.absent
}

/**
 * Return true if a status counts as "present" for attendance percentage.
 */
export function isPresent(status) {
  return ['present', 'on_time', 'ot', 'late', 'late_ot', 'short', 'permission'].includes(status)
}

// ── CSV export helper ─────────────────────────────────────────────────────────

/**
 * Convert an array of enriched attendance records to a CSV string.
 * Includes all business-logic fields.
 *
 * @param {object[]} records  Enriched attendance records
 * @returns {string}          CSV text ready for download
 */
export function recordsToCSV(records) {
  const headers = [
    'Name',
    'Employee ID',
    'Date',
    'Check In Time',
    'Check Out Time',
    'Worked Hours',
    'Late Minutes',
    'Compensation Minutes',
    'OT Minutes',
    'Short Minutes',
    'Status',
  ]

  const rows = records.map(r => [
    r.employeeName  || '',
    r.employeeId    || '',
    r.date          || '',
    r.checkIn       || '',
    r.checkOut      || '',
    r.workedHours   || (r.hours != null ? formatHoursDecimal(r.hours) : ''),
    r.lateMinutes         ?? 0,
    r.compensationMinutes ?? 0,
    r.otMinutes           ?? 0,
    r.shortMinutes        ?? 0,
    getStatusConfig(r.status).label || r.status || '',
  ])

  const escape = v => {
    const s = String(v)
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s
  }

  return [headers, ...rows].map(row => row.map(escape).join(',')).join('\n')
}

/**
 * Trigger a browser download for a CSV string.
 * @param {string} csvText
 * @param {string} filename
 */
export function downloadCSV(csvText, filename = 'attendance_report.csv') {
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
