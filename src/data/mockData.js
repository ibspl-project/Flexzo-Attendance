// ─── Constants ───────────────────────────────────────────────
export const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
export const MO     = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

// ─── Department + Sub-Department System ──────────────────────
export const DEPT_TREE = {
  'Engineering': ['Frontend','Backend','DevOps','Mobile','QA'],
  'Design':      ['UI/UX','Graphic Design','Product Design'],
  'Marketing':   ['Digital Marketing','Content','Brand'],
  'HR':          ['Recruitment','Payroll','Training','Employee Relations'],
  'Finance':     ['Accounting','Budgeting','Audit'],
  'Operations':  ['Logistics','Procurement','Facilities'],
  'IT':          ['Infrastructure','Security','Support'],
  'Sales':       ['Domestic','International','Pre-Sales'],
  'Others':      ['General'],
}
export const DEPTS        = ['All', ...Object.keys(DEPT_TREE)]
export const DEPT_OPTIONS = Object.keys(DEPT_TREE)
export const CITIES       = ['All','Chennai','Bangalore','Mumbai','Hyderabad','Delhi','Kolkata']

// ─── Initial Admin Account ────────────────────────────────────
export const initialUsers = [
  {
    id: 1, av: 'AU', joined: '2020-01-01',
    name: 'Admin User', email: 'admin@nexus.io', pass: 'admin123',
    role: 'admin', dept: 'HR', subDept: 'Recruitment',
    position: 'HR Administrator', phone: '+91 98765 00001', city: 'Chennai',
  },
  // 10 demo employees (users)
  { id: 101, av: 'AR', joined: '2023-03-15', name: 'Arjun Ramesh',    email: 'arjun@nexus.io',    pass: '123456', role: 'employee', dept: 'Engineering', subDept: 'Frontend',    position: 'Software Engineer',     phone: '+91 98765 10001', city: 'Chennai'   },
  { id: 102, av: 'PS', joined: '2022-07-01', name: 'Priya Sharma',    email: 'priya@nexus.io',    pass: '123456', role: 'employee', dept: 'Design',      subDept: 'UI/UX',       position: 'UI Designer',           phone: '+91 98765 10002', city: 'Bangalore' },
  { id: 103, av: 'RK', joined: '2021-11-20', name: 'Rahul Kumar',     email: 'rahul@nexus.io',    pass: '123456', role: 'employee', dept: 'Engineering', subDept: 'Backend',     position: 'Senior Engineer',       phone: '+91 98765 10003', city: 'Mumbai'    },
  { id: 104, av: 'AM', joined: '2023-01-10', name: 'Anitha Mohan',    email: 'anitha@nexus.io',   pass: '123456', role: 'employee', dept: 'HR',          subDept: 'Recruitment', position: 'HR Specialist',         phone: '+91 98765 10004', city: 'Chennai'   },
  { id: 105, av: 'VN', joined: '2022-05-05', name: 'Vijay Nair',      email: 'vijay@nexus.io',    pass: '123456', role: 'employee', dept: 'Sales',       subDept: 'Domestic',    position: 'Sales Executive',       phone: '+91 98765 10005', city: 'Hyderabad' },
  { id: 106, av: 'SP', joined: '2020-08-19', name: 'Sneha Patel',     email: 'sneha@nexus.io',    pass: '123456', role: 'employee', dept: 'Finance',     subDept: 'Accounting',  position: 'Financial Analyst',     phone: '+91 98765 10006', city: 'Mumbai'    },
  { id: 107, av: 'KR', joined: '2023-06-01', name: 'Karthik Rajan',   email: 'karthik@nexus.io',  pass: '123456', role: 'employee', dept: 'IT',          subDept: 'DevOps',      position: 'DevOps Engineer',       phone: '+91 98765 10007', city: 'Chennai'   },
  { id: 108, av: 'DG', joined: '2021-09-12', name: 'Divya Gopalan',   email: 'divya@nexus.io',    pass: '123456', role: 'employee', dept: 'Marketing',   subDept: 'Digital Marketing', position: 'Marketing Executive', phone: '+91 98765 10008', city: 'Bangalore' },
  { id: 109, av: 'MS', joined: '2022-12-03', name: 'Mohammed Siddiq', email: 'msiddiq@nexus.io',  pass: '123456', role: 'employee', dept: 'Engineering', subDept: 'Mobile',      position: 'Mobile Developer',      phone: '+91 98765 10009', city: 'Hyderabad' },
  { id: 110, av: 'LM', joined: '2023-02-14', name: 'Lakshmi Menon',   email: 'lakshmi@nexus.io',  pass: '123456', role: 'employee', dept: 'Operations',  subDept: 'Procurement', position: 'Operations Manager',    phone: '+91 98765 10010', city: 'Delhi'     },
]

export const initialEmployees = [
  { id: 101, av: 'AR', joined: '2023-03-15', name: 'Arjun Ramesh',    email: 'arjun@nexus.io',    dept: 'Engineering', subDept: 'Frontend',    role: 'Software Engineer',     status: 'active', phone: '+91 98765 10001', city: 'Chennai'   },
  { id: 102, av: 'PS', joined: '2022-07-01', name: 'Priya Sharma',    email: 'priya@nexus.io',    dept: 'Design',      subDept: 'UI/UX',       role: 'UI Designer',           status: 'active', phone: '+91 98765 10002', city: 'Bangalore' },
  { id: 103, av: 'RK', joined: '2021-11-20', name: 'Rahul Kumar',     email: 'rahul@nexus.io',    dept: 'Engineering', subDept: 'Backend',     role: 'Senior Engineer',       status: 'active', phone: '+91 98765 10003', city: 'Mumbai'    },
  { id: 104, av: 'AM', joined: '2023-01-10', name: 'Anitha Mohan',    email: 'anitha@nexus.io',   dept: 'HR',          subDept: 'Recruitment', role: 'HR Specialist',         status: 'active', phone: '+91 98765 10004', city: 'Chennai'   },
  { id: 105, av: 'VN', joined: '2022-05-05', name: 'Vijay Nair',      email: 'vijay@nexus.io',    dept: 'Sales',       subDept: 'Domestic',    role: 'Sales Executive',       status: 'active', phone: '+91 98765 10005', city: 'Hyderabad' },
  { id: 106, av: 'SP', joined: '2020-08-19', name: 'Sneha Patel',     email: 'sneha@nexus.io',    dept: 'Finance',     subDept: 'Accounting',  role: 'Financial Analyst',     status: 'active', phone: '+91 98765 10006', city: 'Mumbai'    },
  { id: 107, av: 'KR', joined: '2023-06-01', name: 'Karthik Rajan',   email: 'karthik@nexus.io',  dept: 'IT',          subDept: 'DevOps',      role: 'DevOps Engineer',       status: 'active', phone: '+91 98765 10007', city: 'Chennai'   },
  { id: 108, av: 'DG', joined: '2021-09-12', name: 'Divya Gopalan',   email: 'divya@nexus.io',    dept: 'Marketing',   subDept: 'Digital Marketing', role: 'Marketing Executive', status: 'active', phone: '+91 98765 10008', city: 'Bangalore' },
  { id: 109, av: 'MS', joined: '2022-12-03', name: 'Mohammed Siddiq', email: 'msiddiq@nexus.io',  dept: 'Engineering', subDept: 'Mobile',      role: 'Mobile Developer',      status: 'active', phone: '+91 98765 10009', city: 'Hyderabad' },
  { id: 110, av: 'LM', joined: '2023-02-14', name: 'Lakshmi Menon',   email: 'lakshmi@nexus.io',  dept: 'Operations',  subDept: 'Procurement', role: 'Operations Manager',    status: 'active', phone: '+91 98765 10010', city: 'Delhi'     },
]

// ─── Centralized Attendance ───────────────────
// All modules read from this single source of truth.
// See src/data/attendanceRecords.js for full dataset.
export { initialAttendance, MARCH_WORKING_DAYS, WORKING_DAYS_COUNT } from './attendanceRecords.js'

// Sample leave requests for demo employees
export const initialLeaveRequests = [
  { id: 2001, employee: 'Arjun Ramesh',    type: 'Sick Leave',    from: '2026-03-05', to: '2026-03-06', days: 2, reason: 'Fever', status: 'approved' },
  { id: 2002, employee: 'Priya Sharma',    type: 'Casual Leave',  from: '2026-03-10', to: '2026-03-10', days: 1, reason: 'Personal work', status: 'pending'  },
  { id: 2003, employee: 'Rahul Kumar',     type: 'Emergency Leave', from: '2026-02-20', to: '2026-02-22', days: 3, reason: 'Family emergency', status: 'approved' },
  { id: 2004, employee: 'Vijay Nair',      type: 'Casual Leave',  from: '2026-03-15', to: '2026-03-15', days: 1, reason: 'Personal', status: 'pending'  },
  { id: 2005, employee: 'Sneha Patel',     type: 'Sick Leave',    from: '2026-03-01', to: '2026-03-02', days: 2, reason: 'Headache', status: 'rejected' },
]

export const initialPermissions = [
  { id: 3001, employee: 'Karthik Rajan',   date: '2026-03-12', from: '10:00', to: '12:00', hours: 2, reason: 'Doctor appointment', status: 'approved' },
  { id: 3002, employee: 'Divya Gopalan',   date: '2026-03-14', from: '14:00', to: '16:00', hours: 2, reason: 'Bank work', status: 'pending'  },
]


// 2026 holidays
export const initialHolidays = [
  { id: 1001, name: "New Year's Day",       date: '2026-01-01', type: 'National', city: 'All',       description: '' },
  { id: 1002, name: 'Republic Day',          date: '2026-01-26', type: 'National', city: 'All',       description: "India's Republic Day" },
  { id: 1003, name: 'Holi',                 date: '2026-03-03', type: 'National', city: 'All',       description: 'Festival of Colours' },
  { id: 1004, name: 'Good Friday',           date: '2026-04-03', type: 'National', city: 'All',       description: '' },
  { id: 1005, name: 'Ambedkar Jayanti',      date: '2026-04-14', type: 'National', city: 'All',       description: '' },
  { id: 1006, name: 'Eid ul-Fitr',           date: '2026-04-20', type: 'National', city: 'All',       description: 'Tentative date' },
  { id: 1007, name: 'Labour Day',            date: '2026-05-01', type: 'National', city: 'All',       description: '' },
  { id: 1008, name: 'Independence Day',      date: '2026-08-15', type: 'National', city: 'All',       description: '' },
  { id: 1009, name: 'Gandhi Jayanti',       date: '2026-10-02', type: 'National', city: 'All',       description: '' },
  { id: 1010, name: 'Diwali',               date: '2026-10-20', type: 'National', city: 'All',       description: 'Festival of Lights' },
  { id: 1011, name: 'Christmas Day',        date: '2026-12-25', type: 'National', city: 'All',       description: '' },
  { id: 1012, name: 'Pongal',               date: '2026-01-14', type: 'State',    city: 'Chennai',   description: 'Harvest festival' },
  { id: 1013, name: 'Tamil New Year',       date: '2026-04-14', type: 'State',    city: 'Chennai',   description: 'Puthandu' },
  { id: 1014, name: 'Karthigai Deepam',     date: '2026-11-30', type: 'State',    city: 'Chennai',   description: '' },
  { id: 1015, name: 'Ugadi',                date: '2026-03-19', type: 'State',    city: 'Bangalore', description: 'Kannada New Year' },
  { id: 1016, name: 'Makara Sankranti',     date: '2026-01-14', type: 'State',    city: 'Bangalore', description: '' },
  { id: 1017, name: 'Kannada Rajyotsava',   date: '2026-11-01', type: 'State',    city: 'Bangalore', description: 'Karnataka Formation Day' },
  { id: 1018, name: 'Gudi Padwa',           date: '2026-03-19', type: 'State',    city: 'Mumbai',    description: 'Maharashtrian New Year' },
  { id: 1019, name: 'Ganesh Chaturthi',     date: '2026-08-28', type: 'State',    city: 'Mumbai',    description: '' },
  { id: 1020, name: 'Dussehra',             date: '2026-10-21', type: 'State',    city: 'Mumbai',    description: '' },
  { id: 1021, name: 'Ugadi (Telangana)',    date: '2026-03-19', type: 'State',    city: 'Hyderabad', description: 'Telugu New Year' },
  { id: 1022, name: 'Bathukamma',           date: '2026-10-11', type: 'State',    city: 'Hyderabad', description: '' },
  { id: 1023, name: 'Lohri',               date: '2026-01-13', type: 'State',    city: 'Delhi',     description: '' },
  { id: 1024, name: 'Baisakhi',            date: '2026-04-13', type: 'State',    city: 'Delhi',     description: '' },
  { id: 1025, name: 'Guru Nanak Jayanti',  date: '2026-11-04', type: 'State',    city: 'Delhi',     description: '' },
  { id: 1026, name: 'Poila Boishakh',      date: '2026-04-15', type: 'State',    city: 'Kolkata',   description: 'Bengali New Year' },
  { id: 1027, name: 'Durga Puja',          date: '2026-10-01', type: 'State',    city: 'Kolkata',   description: '' },
  { id: 1028, name: 'Rath Yatra',          date: '2026-07-01', type: 'State',    city: 'Kolkata',   description: '' },
]

// Monthly present counts (Jan–Dec 2026) — realistic for 10 employees across working days
export const chartPresentData = [168, 154, 83, 0, 0, 0, 0, 0, 0, 0, 0, 0]
export const chartAbsentData  = [32,  26,  17, 0, 0, 0, 0, 0, 0, 0, 0, 0]
