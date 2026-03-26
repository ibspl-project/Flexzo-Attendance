// =============================================================================
// AppContext.jsx  [MODIFIED]
// =============================================================================
// CHANGES:
//   1. Imported enrichRecord and applyEngineToRecords from attendanceEngine.
//   2. checkIn() — creates the initial record (no enrichment needed yet, no
//      checkout time available).
//   3. checkOut() — NOW calls enrichRecord() after computing checkout time so
//      lateMinutes, otMinutes, compensationMinutes, shortMinutes, workedHours,
//      and the computed status are all saved to state immediately.
//   4. updateAttendance() — NOW calls enrichRecord() on the merged record so
//      manual edits via AdminAttendance also trigger recalculation.
//   5. approvePerm() — enrichRecord() called so permission records get
//      workedHours and shortMinutes populated.
//   6. loadAttendance() runs applyEngineToRecords() on the localStorage cache
//      so previously saved records (from before this update) are migrated.
// =============================================================================

import { createContext, useContext, useState, useEffect } from 'react'
import {
  initialUsers, initialEmployees, initialLeaveRequests,
  initialPermissions, initialHolidays, initialAttendance,
} from '../data/mockData'
import {
  loadBiometricProfiles, saveBiometricProfiles,
  computeSimilarity, extractFeatures, createThumbnail,
  THRESHOLD_STANDARD,
} from '../utils/FaceAuthEngine'
// [NEW] Import attendance business logic engine
import { enrichRecord, applyEngineToRecords } from '../utils/attendanceEngine'

const AppContext = createContext(null)

// ── localStorage helpers ──────────────────────────────────────────────
const LS_KEY = 'hrNexus_attendance_v2'  // bumped key to force re-migration
function loadAttendance() {
  try {
    const r = localStorage.getItem(LS_KEY)
    if (r) {
      // [MODIFIED] Re-enrich cached records in case the engine rules changed
      return applyEngineToRecords(JSON.parse(r))
    }
  } catch(_) {}
  return null
}
function saveAttendance(records) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(records)) } catch(_) {}
}

export function AppProvider({ children }) {
  const [currentUser, setCurrentUser]     = useState(null)
  const [portal, setPortal]               = useState('employee')
  const [users, setUsers]                 = useState(initialUsers)
  const [employees, setEmployees]         = useState(initialEmployees)
  const [leaveRequests, setLeaveRequests] = useState(initialLeaveRequests)
  const [permissions, setPermissions]     = useState(initialPermissions)
  const [holidays, setHolidays]           = useState(initialHolidays)
  const [attendance, setAttendance]       = useState(() => loadAttendance() ?? initialAttendance)
  const [toast, setToast]                 = useState(null)
  // ── Biometric profiles (face templates) ───────────────────────────
  const [biometricProfiles, setBiometricProfiles] = useState(() => loadBiometricProfiles())

  useEffect(() => { saveAttendance(attendance) }, [attendance])
  useEffect(() => { saveBiometricProfiles(biometricProfiles) }, [biometricProfiles])

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  const login = (email, pass, role) => {
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.pass === pass && u.role === role)
    if (user) { setCurrentUser(user); setPortal(role); return true }
    return false
  }

  const signup = (data) => {
    const exists = users.find(u => u.email.toLowerCase() === data.email.toLowerCase())
    if (exists) return false
    const av  = (data.firstName[0] + (data.lastName?.[0] || '')).toUpperCase()
    const id  = Date.now()
    const joined = new Date().toISOString().split('T')[0]
    const newUser = {
      id, av, joined,
      name:     `${data.firstName} ${data.lastName || ''}`.trim(),
      email:    data.email, pass: data.pass, role: data.role,
      dept:     data.dept     || 'Engineering',
      subDept:  data.subDept  || '',
      position: data.position || 'Team Member',
      phone:    data.phone    || '',
      city:     data.city     || 'Chennai',
    }
    setUsers(prev => [...prev, newUser])
    if (data.role === 'employee') {
      setEmployees(prev => [...prev, {
        id, av, joined,
        name: newUser.name, email: newUser.email,
        dept: newUser.dept, subDept: newUser.subDept,
        role: newUser.position, status: 'active',
        city: newUser.city || 'Chennai', phone: newUser.phone || '',
      }])
    }
    return true
  }

  const logout = () => { setCurrentUser(null); setPortal('employee') }

  const updateUser = (data) => {
    setCurrentUser(prev => ({ ...prev, ...data }))
    setUsers(prev => prev.map(u => u.id === currentUser.id ? { ...u, ...data } : u))
    setEmployees(prev => prev.map(e =>
      e.id === currentUser.id
        ? { ...e, name: data.name||e.name, email: data.email||e.email, dept: data.dept||e.dept, subDept: data.subDept||e.subDept, role: data.position||e.role, phone: data.phone||e.phone, city: data.city||e.city, av: data.av||e.av }
        : e
    ))
  }

  const addEmployee = (emp) => {
    const id = Date.now()
    const av = emp.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'EM'
    setEmployees(prev => [...prev, { ...emp, id, av }])
    const userExists = users.find(u => u.email?.toLowerCase() === emp.email?.toLowerCase())
    if (!userExists && emp.email) {
      setUsers(prev => [...prev, {
        id, av, name: emp.name, email: emp.email, pass: emp.pass || '123456',
        role: 'employee', dept: emp.dept, subDept: emp.subDept || '',
        position: emp.role, phone: emp.phone || '',
        joined: emp.joined || new Date().toISOString().split('T')[0],
        city: emp.city || 'Chennai',
      }])
    }
    showToast('Employee added successfully.')
  }

  const updateEmployee = (id, data) => {
    setEmployees(prev => prev.map(e => e.id === id ? { ...e, ...data } : e))
    setUsers(prev => prev.map(u =>
      u.id === id
        ? { ...u, name: data.name||u.name, email: data.email||u.email, dept: data.dept||u.dept, subDept: data.subDept||u.subDept, position: data.role||u.position, phone: data.phone||u.phone, city: data.city||u.city, av: data.av||u.av }
        : u
    ))
    if (currentUser?.id === id) setCurrentUser(prev => ({ ...prev, ...data }))
  }

  const deleteEmployee = (id) => setEmployees(prev => prev.filter(e => e.id !== id))

  const addLeave = (leave) => {
    setLeaveRequests(prev => [...prev, { ...leave, id: Date.now(), status: 'pending' }])
    showToast('Leave request submitted successfully.')
  }
  const approveLeave = (id) => {
    setLeaveRequests(prev => prev.map(r => r.id === id ? { ...r, status: 'approved' } : r))
    showToast('Leave request approved successfully.')
  }
  const rejectLeave = (id) => {
    setLeaveRequests(prev => prev.map(r => r.id === id ? { ...r, status: 'rejected' } : r))
    showToast('Leave request rejected.', 'error')
  }

  const addPermission = (perm) => {
    setPermissions(prev => [...prev, { ...perm, id: Date.now(), status: 'pending' }])
    showToast('Permission request submitted successfully.')
  }

  const approvePerm = (id) => {
    const perm = permissions.find(p => p.id === id)
    if (perm) {
      const empObj = employees.find(e => e.name === perm.employee)
      if (empObj) {
        setAttendance(prev => {
          const existing = prev.find(a => a.employeeId === empObj.id && a.date === perm.date)
          if (existing) {
            return prev.map(a => {
              if (a.employeeId !== empObj.id || a.date !== perm.date) return a
              // [MODIFIED] Enrich the updated permission record
              return enrichRecord({ ...a, status: 'permission' })
            })
          }
          // [MODIFIED] Enrich the new permission record before inserting
          const raw = {
            id: Date.now(), employeeId: empObj.id, employeeName: empObj.name,
            date: perm.date, checkIn: perm.from||null, checkOut: perm.to||null,
            hours: perm.hours||null, status: 'permission',
          }
          return [...prev, enrichRecord(raw)]
        })
      }
    }
    setPermissions(prev => prev.map(r => r.id === id ? { ...r, status: 'approved' } : r))
    showToast('Permission approved successfully.')
  }
  const rejectPerm = (id) => {
    setPermissions(prev => prev.map(r => r.id === id ? { ...r, status: 'rejected' } : r))
    showToast('Permission rejected.', 'error')
  }

  const addHoliday    = (h)     => setHolidays(prev => [...prev, { ...h, id: Date.now() }])
  const updateHoliday = (id, d) => setHolidays(prev => prev.map(h => h.id === id ? { ...h, ...d } : h))
  const deleteHoliday = (id)    => setHolidays(prev => prev.filter(h => h.id !== id))

  // ── Face registration: store biometric template for a user ────────
  const registerFace = (userId, userName, template, photoThumb) => {
    setBiometricProfiles(prev => ({
      ...prev,
      [userId]: {
        userId, userName,
        template,
        photoThumb: photoThumb || null,
        registeredAt: new Date().toISOString(),
      },
    }))
    showToast('Face registered successfully. ✅')
  }

  // ── Face verification: compare live photo against stored template ──
  const verifyFace = async (userId, livePhotoDataUrl, threshold = THRESHOLD_STANDARD) => {
    const profile = biometricProfiles[userId]
    if (!profile || !profile.template) {
      return { verified: false, score: 0, message: 'No face registered for this account.', unregistered: true }
    }
    try {
      const liveTemplate = await extractFeatures(livePhotoDataUrl)
      const score = computeSimilarity(profile.template, liveTemplate)
      const verified = score >= threshold
      return {
        verified,
        score: Math.round(score * 100),
        message: verified
          ? `Identity confirmed (${Math.round(score * 100)}% match)`
          : `Face not recognised (${Math.round(score * 100)}% — need ${Math.round(threshold * 100)}%)`,
      }
    } catch (e) {
      return { verified: false, score: 0, message: 'Verification error. Please retry.' }
    }
  }

  const hasFaceRegistered = (userId) => !!biometricProfiles[userId]?.template

  // ── Check-In: ONLY called by manual button click / CameraCheckIn ──────────
  // [UNCHANGED] — no check-out yet, so engine can't run; record stays pending.
  const checkIn = (employeeId, employeeName, photo = null) => {
    const today = new Date().toISOString().split('T')[0]
    if (attendance.find(a => a.employeeId === employeeId && a.date === today)) return
    const now = new Date()
    const checkInTime = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`
    setAttendance(prev => [...prev, {
      id: Date.now(), employeeId, employeeName, date: today,
      checkIn: checkInTime, checkOut: null, hours: null, status: 'present',
      checkInPhoto: photo || null, checkOutPhoto: null,
      // engine fields initialised to zero — will be populated at checkout
      lateMinutes: 0, workedMinutes: 0, workedHours: '—',
      compensationMinutes: 0, otMinutes: 0, shortMinutes: 0,
    }])
    showToast('Checked in successfully. Have a great day! 🎉')
  }

  // ── Check-Out: ONLY called by manual button click / CameraCheckIn ─────────
  // [MODIFIED] Now calls enrichRecord() after setting checkOut so all
  // business-logic fields are computed and persisted in state.
  const checkOut = (employeeId, photo = null) => {
    const today = new Date().toISOString().split('T')[0]
    const now = new Date()
    const checkOutTime = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`
    setAttendance(prev => prev.map(a => {
      if (a.employeeId !== employeeId || a.date !== today || !a.checkIn || a.checkOut) return a
      // Build the record with checkOut filled in, then run the engine
      const updated = { ...a, checkOut: checkOutTime, checkOutPhoto: photo || null }
      return enrichRecord(updated)  // ← ENGINE RUNS HERE
    }))
    showToast('Checked out successfully. See you tomorrow! 👋')
  }

  const getTodayAttendance = (employeeId) => {
    const today = new Date().toISOString().split('T')[0]
    return attendance.find(a => a.employeeId === employeeId && a.date === today) || null
  }

  // ── Manual attendance edit (AdminAttendance) ──────────────────────────────
  // [MODIFIED] Merges the incoming data then re-enriches so edits to
  // check-in/out times are always recalculated.
  const updateAttendance = (id, data) => {
    setAttendance(prev => prev.map(a => {
      if (a.id !== id) return a
      const merged = { ...a, ...data }
      return enrichRecord(merged)  // ← ENGINE RUNS HERE
    }))
    showToast('Attendance record updated.')
  }

  return (
    <AppContext.Provider value={{
      currentUser, setCurrentUser, portal, setPortal,
      users, employees, leaveRequests, permissions, holidays, attendance, setAttendance,
      toast,
      login, signup, logout, updateUser,
      addEmployee, updateEmployee, deleteEmployee,
      addLeave, approveLeave, rejectLeave,
      addPermission, approvePerm, rejectPerm,
      addHoliday, updateHoliday, deleteHoliday,
      checkIn, checkOut, getTodayAttendance, updateAttendance,
      // ── Biometric face auth ──
      biometricProfiles, registerFace, verifyFace, hasFaceRegistered,
    }}>
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => useContext(AppContext)
