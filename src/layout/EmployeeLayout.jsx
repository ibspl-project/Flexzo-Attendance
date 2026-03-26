import { useState } from 'react'
import Sidebar from '../components/Sidebar'
import Navbar from '../components/Navbar'
import Toast from '../components/Toast'

export default function EmployeeLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  return (
    <div className="app-wrap">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-wrap">
        <Navbar onMenuClick={() => setSidebarOpen(true)} />
        <div className="content page-enter">{children}</div>
      </div>
      <Toast />
    </div>
  )
}
