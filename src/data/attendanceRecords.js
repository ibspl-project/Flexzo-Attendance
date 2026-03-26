// =============================================================================
// attendanceRecords.js  [MODIFIED]
// =============================================================================
// CHANGES:
//   1. Imported applyEngineToRecords from attendanceEngine.
//   2. present() helper now calls enrichRecord() so every record
//      carries the new fields: lateMinutes, otMinutes, compensationMinutes,
//      shortMinutes, workedHours, workedMinutes, and the computed status
//      ('on_time' | 'ot' | 'late' | 'late_ot' | 'short').
//   3. absent() and permission() helpers use enrichRecord() too so the
//      schema is consistent across all record types.
//   4. applyEngineToRecords() export retained for re-processing at runtime.
// =============================================================================

import { enrichRecord, applyEngineToRecords } from '../utils/attendanceEngine'

export { applyEngineToRecords }  // re-export for use in AppContext

// Working days in March 2026 (Mon–Fri, excluding Holi on 3rd)
// 02,04,05,06,09,10,11,12,13 = 9 days
const W = [
  '2026-03-02',
  '2026-03-04',
  '2026-03-05',
  '2026-03-06',
  '2026-03-09',
  '2026-03-10',
  '2026-03-11',
  '2026-03-12',
  '2026-03-13',
]

// ── Helpers ───────────────────────────────────────────────────────────────────
// Each helper builds a minimal raw record then passes it through enrichRecord()
// so all business-logic fields are populated at data initialisation time.

/** Build and enrich a present record */
const present = (id, empId, empName, date, ci, co) =>
  enrichRecord({
    id, employeeId: empId, employeeName: empName, date,
    checkIn: ci, checkOut: co, hours: null, status: 'present',
  })

/** Build an absent record (no check-in/out) */
const absent = (id, empId, empName, date) =>
  enrichRecord({
    id, employeeId: empId, employeeName: empName, date,
    checkIn: null, checkOut: null, hours: null, status: 'absent',
  })

/** Build a permission record (half-day or partial) — status kept as 'permission' */
const permission = (id, empId, empName, date, ci, co) =>
  enrichRecord({
    id, employeeId: empId, employeeName: empName, date,
    checkIn: ci, checkOut: co, hours: null, status: 'permission',
  })

// ── EMP IDs (match initialEmployees in mockData.js) ──────────────────────────
// 101 Arjun Ramesh     Engineering / Frontend
// 102 Priya Sharma     Design / UI/UX
// 103 Rahul Kumar      Engineering / Backend
// 104 Anitha Mohan     HR / Recruitment
// 105 Vijay Nair       Sales / Domestic
// 106 Sneha Patel      Finance / Accounting
// 107 Karthik Rajan    IT / DevOps
// 108 Divya Gopalan    Marketing / Digital Marketing
// 109 Mohammed Siddiq  Engineering / Mobile
// 110 Lakshmi Menon    Operations / Procurement

export const initialAttendance = [
  // ── Arjun Ramesh (101) — 8 present, 1 absent → 89%
  present(   4001, 101, 'Arjun Ramesh',    '2026-03-02', '09:10', '18:05'),
  absent(    4002, 101, 'Arjun Ramesh',    '2026-03-04'),
  present(   4003, 101, 'Arjun Ramesh',    '2026-03-05', '09:00', '18:00'),
  present(   4004, 101, 'Arjun Ramesh',    '2026-03-06', '09:05', '18:10'),
  present(   4005, 101, 'Arjun Ramesh',    '2026-03-09', '08:58', '18:00'),
  present(   4006, 101, 'Arjun Ramesh',    '2026-03-10', '09:12', '18:05'),
  present(   4007, 101, 'Arjun Ramesh',    '2026-03-11', '09:00', '18:00'),
  present(   4008, 101, 'Arjun Ramesh',    '2026-03-12', '09:05', '18:05'),

  // ── Priya Sharma (102) — 7 present, 1 absent, 1 permission → 78%
  present(   4010, 102, 'Priya Sharma',    '2026-03-02', '09:30', '18:30'),
  absent(    4011, 102, 'Priya Sharma',    '2026-03-04'),
  present(   4012, 102, 'Priya Sharma',    '2026-03-05', '09:20', '18:20'),
  present(   4013, 102, 'Priya Sharma',    '2026-03-06', '09:25', '18:25'),
  permission(4014, 102, 'Priya Sharma',    '2026-03-09', '09:30', '13:30'),
  present(   4015, 102, 'Priya Sharma',    '2026-03-10', '09:15', '18:15'),
  present(   4016, 102, 'Priya Sharma',    '2026-03-11', '09:30', '18:30'),
  present(   4017, 102, 'Priya Sharma',    '2026-03-12', '09:20', '18:20'),

  // ── Rahul Kumar (103) — 9 present → 100%
  present(   4019, 103, 'Rahul Kumar',     '2026-03-02', '08:55', '17:55'),
  present(   4020, 103, 'Rahul Kumar',     '2026-03-04', '09:00', '18:00'),
  present(   4021, 103, 'Rahul Kumar',     '2026-03-05', '08:50', '17:50'),
  present(   4022, 103, 'Rahul Kumar',     '2026-03-06', '09:00', '18:00'),
  present(   4023, 103, 'Rahul Kumar',     '2026-03-09', '09:10', '18:10'),
  present(   4024, 103, 'Rahul Kumar',     '2026-03-10', '09:00', '18:00'),
  present(   4025, 103, 'Rahul Kumar',     '2026-03-11', '09:05', '18:05'),
  present(   4026, 103, 'Rahul Kumar',     '2026-03-12', '09:00', '18:00'),

  // ── Anitha Mohan (104) — 8 present, 1 absent → 89%
  present(   4028, 104, 'Anitha Mohan',    '2026-03-02', '09:05', '18:05'),
  present(   4029, 104, 'Anitha Mohan',    '2026-03-04', '09:00', '18:00'),
  present(   4030, 104, 'Anitha Mohan',    '2026-03-05', '09:10', '18:10'),
  present(   4031, 104, 'Anitha Mohan',    '2026-03-06', '09:00', '18:00'),
  present(   4032, 104, 'Anitha Mohan',    '2026-03-09', '09:00', '18:00'),
  present(   4033, 104, 'Anitha Mohan',    '2026-03-10', '09:05', '18:05'),
  absent(    4034, 104, 'Anitha Mohan',    '2026-03-11'),
  present(   4035, 104, 'Anitha Mohan',    '2026-03-12', '09:10', '18:10'),

  // ── Vijay Nair (105) — 6 present, 2 absent, 1 permission → 67%
  present(   4037, 105, 'Vijay Nair',      '2026-03-02', '09:45', '18:45'),
  absent(    4038, 105, 'Vijay Nair',      '2026-03-04'),
  present(   4039, 105, 'Vijay Nair',      '2026-03-05', '09:40', '18:40'),
  absent(    4040, 105, 'Vijay Nair',      '2026-03-06'),
  present(   4041, 105, 'Vijay Nair',      '2026-03-09', '09:30', '18:30'),
  present(   4042, 105, 'Vijay Nair',      '2026-03-10', '09:45', '18:45'),
  permission(4043, 105, 'Vijay Nair',      '2026-03-11', '09:00', '13:00'),
  present(   4044, 105, 'Vijay Nair',      '2026-03-12', '09:30', '18:30'),

  // ── Sneha Patel (106) — 7 present, 2 absent → 78%
  absent(    4046, 106, 'Sneha Patel',     '2026-03-02'),
  absent(    4047, 106, 'Sneha Patel',     '2026-03-04'),
  present(   4048, 106, 'Sneha Patel',     '2026-03-05', '09:00', '18:00'),
  present(   4049, 106, 'Sneha Patel',     '2026-03-06', '09:15', '18:15'),
  present(   4050, 106, 'Sneha Patel',     '2026-03-09', '09:00', '18:00'),
  present(   4051, 106, 'Sneha Patel',     '2026-03-10', '09:10', '18:10'),
  present(   4052, 106, 'Sneha Patel',     '2026-03-11', '09:00', '18:00'),
  present(   4053, 106, 'Sneha Patel',     '2026-03-12', '09:05', '18:05'),

  // ── Karthik Rajan (107) — 9 present → 100%
  present(   4055, 107, 'Karthik Rajan',   '2026-03-02', '09:10', '18:10'),
  present(   4056, 107, 'Karthik Rajan',   '2026-03-04', '09:00', '18:00'),
  present(   4057, 107, 'Karthik Rajan',   '2026-03-05', '09:05', '18:05'),
  present(   4058, 107, 'Karthik Rajan',   '2026-03-06', '09:00', '18:00'),
  present(   4059, 107, 'Karthik Rajan',   '2026-03-09', '08:55', '17:55'),
  present(   4060, 107, 'Karthik Rajan',   '2026-03-10', '09:10', '18:10'),
  present(   4061, 107, 'Karthik Rajan',   '2026-03-11', '09:00', '18:00'),
  present(   4062, 107, 'Karthik Rajan',   '2026-03-12', '09:05', '18:05'),

  // ── Divya Gopalan (108) — 7 present, 1 absent, 1 permission → 78%
  present(   4064, 108, 'Divya Gopalan',   '2026-03-02', '09:30', '18:30'),
  present(   4065, 108, 'Divya Gopalan',   '2026-03-04', '09:20', '18:20'),
  absent(    4066, 108, 'Divya Gopalan',   '2026-03-05'),
  present(   4067, 108, 'Divya Gopalan',   '2026-03-06', '09:30', '18:30'),
  present(   4068, 108, 'Divya Gopalan',   '2026-03-09', '09:25', '18:25'),
  permission(4069, 108, 'Divya Gopalan',   '2026-03-10', '09:30', '14:00'),
  present(   4070, 108, 'Divya Gopalan',   '2026-03-11', '09:30', '18:30'),
  present(   4071, 108, 'Divya Gopalan',   '2026-03-12', '09:20', '18:20'),

  // ── Mohammed Siddiq (109) — 8 present, 1 absent → 89%
  present(   4073, 109, 'Mohammed Siddiq', '2026-03-02', '09:00', '18:00'),
  present(   4074, 109, 'Mohammed Siddiq', '2026-03-04', '09:10', '18:10'),
  present(   4075, 109, 'Mohammed Siddiq', '2026-03-05', '09:00', '18:00'),
  present(   4076, 109, 'Mohammed Siddiq', '2026-03-06', '09:05', '18:05'),
  absent(    4077, 109, 'Mohammed Siddiq', '2026-03-09'),
  present(   4078, 109, 'Mohammed Siddiq', '2026-03-10', '09:00', '18:00'),
  present(   4079, 109, 'Mohammed Siddiq', '2026-03-11', '09:05', '18:05'),
  present(   4080, 109, 'Mohammed Siddiq', '2026-03-12', '09:00', '18:00'),

  // ── Lakshmi Menon (110) — 5 present, 3 absent, 1 permission → 56%
  present(   4082, 110, 'Lakshmi Menon',   '2026-03-02', '08:45', '17:45'),
  absent(    4083, 110, 'Lakshmi Menon',   '2026-03-04'),
  present(   4084, 110, 'Lakshmi Menon',   '2026-03-05', '08:50', '17:50'),
  absent(    4085, 110, 'Lakshmi Menon',   '2026-03-06'),
  present(   4086, 110, 'Lakshmi Menon',   '2026-03-09', '09:00', '18:00'),
  permission(4087, 110, 'Lakshmi Menon',   '2026-03-10', '09:00', '12:00'),
  absent(    4088, 110, 'Lakshmi Menon',   '2026-03-11'),
  present(   4089, 110, 'Lakshmi Menon',   '2026-03-12', '09:05', '18:05'),
]

// Export working days constant for use in percentage calculations
export const MARCH_WORKING_DAYS = W
export const WORKING_DAYS_COUNT = W.length  // 9
