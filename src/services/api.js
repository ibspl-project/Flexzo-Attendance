export const mockEmployees = [
  { id: 1, name: 'Aria Chen', email: 'aria.chen@nexus.io', department: 'Engineering', role: 'Senior Engineer', status: 'active', avatar: 'AC', joinDate: '2022-03-15', phone: '+1 555 0101' },
  { id: 2, name: 'Marcus Webb', email: 'marcus.webb@nexus.io', department: 'Design', role: 'Lead Designer', status: 'active', avatar: 'MW', joinDate: '2021-07-20', phone: '+1 555 0102' },
  { id: 3, name: 'Priya Sharma', email: 'priya.sharma@nexus.io', department: 'Marketing', role: 'Marketing Manager', status: 'active', avatar: 'PS', joinDate: '2023-01-10', phone: '+1 555 0103' },
  { id: 4, name: 'Eliot Russo', email: 'eliot.russo@nexus.io', department: 'Engineering', role: 'Backend Developer', status: 'active', avatar: 'ER', joinDate: '2022-09-05', phone: '+1 555 0104' },
  { id: 5, name: 'Nadia Torres', email: 'nadia.torres@nexus.io', department: 'HR', role: 'HR Specialist', status: 'inactive', avatar: 'NT', joinDate: '2020-11-22', phone: '+1 555 0105' },
  { id: 6, name: 'Kai Nakamura', email: 'kai.nakamura@nexus.io', department: 'Finance', role: 'Financial Analyst', status: 'active', avatar: 'KN', joinDate: '2023-04-18', phone: '+1 555 0106' },
  { id: 7, name: 'Zara Mitchell', email: 'zara.mitchell@nexus.io', department: 'Design', role: 'UI Designer', status: 'active', avatar: 'ZM', joinDate: '2023-06-01', phone: '+1 555 0107' },
  { id: 8, name: 'Devon Park', email: 'devon.park@nexus.io', department: 'Engineering', role: 'DevOps Engineer', status: 'active', avatar: 'DP', joinDate: '2021-12-14', phone: '+1 555 0108' },
];

export const mockAttendance = [
  { id: 1, date: '2024-03-11', checkIn: '09:02', checkOut: '18:05', status: 'present', hours: '9h 3m' },
  { id: 2, date: '2024-03-10', checkIn: '08:55', checkOut: '17:58', status: 'present', hours: '9h 3m' },
  { id: 3, date: '2024-03-09', checkIn: null, checkOut: null, status: 'absent', hours: '--' },
  { id: 4, date: '2024-03-08', checkIn: '09:10', checkOut: '18:15', status: 'present', hours: '9h 5m' },
  { id: 5, date: '2024-03-07', checkIn: '09:00', checkOut: '17:45', status: 'present', hours: '8h 45m' },
  { id: 6, date: '2024-03-06', checkIn: null, checkOut: null, status: 'leave', hours: '--' },
  { id: 7, date: '2024-03-05', checkIn: '08:48', checkOut: '18:30', status: 'present', hours: '9h 42m' },
];

export const mockLeaveRequests = [
  { id: 1, employee: 'Aria Chen', type: 'Sick Leave', from: '2024-03-15', to: '2024-03-16', days: 2, status: 'pending', reason: 'Medical appointment' },
  { id: 2, employee: 'Marcus Webb', type: 'Casual Leave', from: '2024-03-20', to: '2024-03-22', days: 3, status: 'approved', reason: 'Family event' },
  { id: 3, employee: 'Priya Sharma', type: 'Casual Leave', from: '2024-03-18', to: '2024-03-18', days: 1, status: 'rejected', reason: 'Personal work' },
  { id: 4, employee: 'Eliot Russo', type: 'Sick Leave', from: '2024-03-25', to: '2024-03-27', days: 3, status: 'pending', reason: 'Flu symptoms' },
  { id: 5, employee: 'Kai Nakamura', type: 'Casual Leave', from: '2024-04-01', to: '2024-04-03', days: 3, status: 'approved', reason: 'Vacation' },
];

export const mockHolidays = [
  { id: 1, name: "New Year's Day", date: '2024-01-01', type: 'National' },
  { id: 2, name: 'MLK Jr. Day', date: '2024-01-15', type: 'National' },
  { id: 3, name: "Presidents' Day", date: '2024-02-19', type: 'National' },
  { id: 4, name: 'Memorial Day', date: '2024-05-27', type: 'National' },
  { id: 5, name: 'Independence Day', date: '2024-07-04', type: 'National' },
  { id: 6, name: 'Company Anniversary', date: '2024-08-15', type: 'Company' },
  { id: 7, name: 'Labor Day', date: '2024-09-02', type: 'National' },
  { id: 8, name: 'Thanksgiving Day', date: '2024-11-28', type: 'National' },
  { id: 9, name: 'Christmas Day', date: '2024-12-25', type: 'National' },
];

export const monthlyAttendanceData = {
  labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  present: [92, 88, 95, 91, 89, 94, 87, 93, 96, 90, 88, 92],
  absent: [8, 12, 5, 9, 11, 6, 13, 7, 4, 10, 12, 8],
};

export const departmentData = {
  labels: ['Engineering', 'Design', 'Marketing', 'HR', 'Finance'],
  attendance: [95, 92, 88, 90, 94],
};
