# HR Nexus Pro

A complete HR Management System built with React + Vite.

## 🚀 Setup & Run

```bash
# 1. Install dependencies
npm install

# 2. Start dev server
npm run dev

# 3. Open in browser
http://localhost:5173
```

## 🔐 Login Credentials

| Role     | Email              | Password   |
|----------|--------------------|------------|
| Employee | aria@nexus.io      | 123456     |
| Admin    | admin@nexus.io     | admin123   |

## 📁 Project Structure

```
src/
├── main.jsx                    # Entry point
├── App.jsx                     # Routes & app shell
├── index.css                   # Global styles
├── context/
│   └── AppContext.jsx           # Global state (auth, employees, leaves, etc.)
├── data/
│   └── mockData.js             # All mock data
├── layout/
│   ├── EmployeeLayout.jsx
│   └── AdminLayout.jsx
├── components/
│   ├── Sidebar.jsx + Sidebar.css
│   └── Navbar.jsx  + Navbar.css
└── pages/
    ├── AuthPage.jsx + AuthPage.css
    ├── employee/
    │   ├── EmpDashboard.jsx
    │   ├── EmpAttendance.jsx
    │   ├── EmpCalendar.jsx
    │   ├── EmpLeave.jsx
    │   └── EmpProfile.jsx
    └── admin/
        ├── AdminDashboard.jsx
        ├── AdminEmployees.jsx
        ├── AdminAttendance.jsx
        ├── AdminLeaves.jsx
        ├── AdminHolidays.jsx
        ├── AdminReports.jsx
        └── AdminProfile.jsx
```

## ✨ Features

- **Authentication** — Sign In / Sign Up for Employee & Admin roles
- **Employee Portal** — Dashboard, Attendance (clock in/out), Calendar, Leave & Permission, Profile
- **Admin Portal** — Dashboard with charts, Employee CRUD, Attendance management, Leave & Permission approval, State-wise Holidays, Reports
- **State-wise Holidays** — Chennai, Bangalore, Mumbai, Hyderabad, Delhi, Kolkata
- **Permission tracking** — Separate from leave, with hour-based tracking
