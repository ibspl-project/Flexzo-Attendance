import { Routes, Route, Navigate } from 'react-router-dom'
import { AppProvider, useApp } from './context/AppContext'
import AuthPage from './pages/AuthPage'
import EmployeeLayout from './layout/EmployeeLayout'
import AdminLayout from './layout/AdminLayout'
import EmpDashboard from './pages/employee/EmpDashboard'
import EmpAttendance from './pages/employee/EmpAttendance'
import EmpCalendar from './pages/employee/EmpCalendar'
import EmpLeave from './pages/employee/EmpLeave'
import EmpProfile from './pages/employee/EmpProfile'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminEmployees from './pages/admin/AdminEmployees'
import AdminAttendance from './pages/admin/AdminAttendance'
import AdminLeaves from './pages/admin/AdminLeaves'
import AdminHolidays from './pages/admin/AdminHolidays'
import AdminReports from './pages/admin/AdminReports'
import AdminProfile from './pages/admin/AdminProfile'
import AdminAnalytics from './pages/admin/AdminAnalytics'

function AppRoutes() {
  const { currentUser, portal } = useApp()
  if (!currentUser) return <AuthPage />
  if (portal === 'admin') {
    return (
      <AdminLayout>
        <Routes>
          <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/employees" element={<AdminEmployees />} />
          <Route path="/admin/attendance" element={<AdminAttendance />} />
          <Route path="/admin/leaves" element={<AdminLeaves />} />
          <Route path="/admin/holidays" element={<AdminHolidays />} />
          <Route path="/admin/reports"   element={<AdminReports />} />
          <Route path="/admin/analytics" element={<AdminAnalytics />} />
          <Route path="/admin/profile"   element={<AdminProfile />} />
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Routes>
      </AdminLayout>
    )
  }
  return (
    <EmployeeLayout>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<EmpDashboard />} />
        <Route path="/attendance" element={<EmpAttendance />} />
        <Route path="/calendar" element={<EmpCalendar />} />
        <Route path="/leave" element={<EmpLeave />} />
        <Route path="/profile" element={<EmpProfile />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </EmployeeLayout>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  )
}
