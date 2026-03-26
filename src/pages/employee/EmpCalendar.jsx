import { useState, useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import { MONTHS } from '../../data/mockData'

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const STATUS = {
  present:    { bg: '#DCFCE7', color: '#15803D', dot: '#22C55E', border: '#86EFAC', label: 'Present'        },
  absent:     { bg: '#FEE2E2', color: '#B91C1C', dot: '#EF4444', border: '#FCA5A5', label: 'Absent'         },
  holiday:    { bg: '#DBEAFE', color: '#1D4ED8', dot: '#3B82F6', border: '#93C5FD', label: 'Holiday'        },
  approved:   { bg: '#EDE9FE', color: '#6D28D9', dot: '#8B5CF6', border: '#C4B5FD', label: 'Approved Leave' },
  leave:      { bg: '#FEF9C3', color: '#A16207', dot: '#EAB308', border: '#FDE047', label: 'Pending Leave'  },
  rejected:   { bg: '#FEE2E2', color: '#B91C1C', dot: '#EF4444', border: '#FCA5A5', label: 'Rejected'       },
  permission: { bg: '#FEF3C7', color: '#92400E', dot: '#F59E0B', border: '#FCD34D', label: 'Permission'     },
  weekend:    { bg: 'transparent', color: '#D1D5DB', dot: '#E5E7EB', border: 'transparent', label: 'Weekend' },
}

function pad(n) { return String(n).padStart(2, '0') }

function Tooltip({ events, date, isWeekend }) {
  const formatted = new Date(date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  return (
    <div style={{
      position: 'absolute', bottom: 'calc(100% + 10px)', left: '50%',
      transform: 'translateX(-50%)', zIndex: 200,
      background: '#1E293B', color: '#F1F5F9',
      borderRadius: 12, padding: '10px 14px',
      minWidth: 185, maxWidth: 240,
      boxShadow: '0 8px 32px rgba(0,0,0,0.28)',
      pointerEvents: 'none',
    }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: '#94A3B8', marginBottom: 6, whiteSpace: 'nowrap' }}>📅 {formatted}</div>
      {isWeekend && events.length === 0 && <div style={{ fontSize: 12, color: '#CBD5E1' }}>Weekend</div>}
      {!isWeekend && events.length === 0 && <div style={{ fontSize: 12, color: '#CBD5E1' }}>No events</div>}
      {events.map((ev, i) => {
        const cfg = STATUS[ev.type] || STATUS.present
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: '#F1F5F9', marginTop: i > 0 ? 5 : 0, whiteSpace: 'nowrap' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />
            <span style={{ fontWeight: 600 }}>{ev.label}</span>
            {ev.sub && <span style={{ color: '#94A3B8', fontSize: 11 }}>— {ev.sub}</span>}
          </div>
        )
      })}
      <div style={{ position: 'absolute', bottom: -5, left: '50%', transform: 'translateX(-50%)', width: 10, height: 10, background: '#1E293B', rotate: '45deg' }} />
    </div>
  )
}

function DayCell({ d, dateStr, dayOfWeek, isToday, events }) {
  const [hovered, setHovered] = useState(false)
  const [clicked, setClicked] = useState(false)
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
  const primary   = events[0]
  const cfg       = primary ? STATUS[primary.type] : (isWeekend ? STATUS.weekend : null)

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => { setClicked(true); setTimeout(() => setClicked(false), 280) }}
      style={{
        position: 'relative',
        width: '100%',
        paddingBottom: '80%',
        borderRadius: 11,
        cursor: events.length ? 'pointer' : 'default',
        background: cfg ? cfg.bg : (hovered ? '#F0F7FF' : isWeekend ? '#FAFBFC' : 'transparent'),
        border: isToday
          ? '2px solid #2563EB'
          : cfg ? `1.5px solid ${cfg.border}` : hovered ? '1.5px solid #BFDBFE' : `1.5px solid ${isWeekend ? '#F1F5F9' : 'transparent'}`,
        transition: 'all 0.14s cubic-bezier(0.4,0,0.2,1)',
        transform: clicked ? 'scale(0.88)' : hovered ? 'scale(1.05)' : 'scale(1)',
        boxShadow: hovered && cfg ? `0 4px 14px ${cfg.dot}40` : isToday ? '0 4px 14px rgba(37,99,235,0.2)' : 'none',
        userSelect: 'none',
        zIndex: hovered ? 10 : 1,
      }}
    >
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, padding: 3 }}>
        {isToday && <div style={{ position: 'absolute', inset: 0, borderRadius: 9, background: 'linear-gradient(135deg,rgba(37,99,235,0.07),rgba(139,92,246,0.04))' }} />}
        <span style={{ fontSize: 13, fontWeight: isToday ? 900 : cfg ? 700 : isWeekend ? 500 : 600, color: cfg ? cfg.color : isWeekend ? '#CBD5E1' : '#1E293B', lineHeight: 1, position: 'relative', zIndex: 1 }}>{d}</span>
        {events.length > 0 && (
          <div style={{ display: 'flex', gap: 2, position: 'relative', zIndex: 1 }}>
            {events.slice(0, 3).map((ev, ei) => (
              <div key={ei} style={{ width: 5, height: 5, borderRadius: '50%', background: (STATUS[ev.type] || STATUS.present).dot, boxShadow: `0 0 0 1.5px ${(STATUS[ev.type] || STATUS.present).dot}33` }} />
            ))}
          </div>
        )}
        {isToday && <div style={{ position: 'absolute', top: 3, right: 3, width: 8, height: 8, borderRadius: '50%', background: '#2563EB', border: '2px solid #fff', boxShadow: '0 2px 6px rgba(37,99,235,0.5)', zIndex: 2 }} />}
      </div>
      {hovered && <Tooltip events={events} date={dateStr} isWeekend={isWeekend} />}
    </div>
  )
}

export default function EmpCalendar() {
  const { currentUser, holidays, leaveRequests, permissions, attendance } = useApp()
  const today = new Date()
  const todayStr = today.toISOString().split('T')[0]
  const [year,  setYear]  = useState(2026)
  const [month, setMonth] = useState(today.getFullYear() === 2026 ? today.getMonth() : 0)

  const prev    = () => { if (month === 0) { setMonth(11); setYear(y => y - 1) } else setMonth(m => m - 1) }
  const next    = () => { if (month === 11) { setMonth(0); setYear(y => y + 1) } else setMonth(m => m + 1) }
  const goToday = () => { setYear(today.getFullYear()); setMonth(today.getMonth()) }

  const eventMap = useMemo(() => {
    const map = {}
    const add = (date, ev) => { if (!map[date]) map[date] = []; map[date].push(ev) }
    const myName   = currentUser?.name
    const myId     = currentUser?.id
    const userCity = currentUser?.city || 'All'

    holidays.forEach(h => {
      if (!h.date.startsWith(`${year}-${pad(month + 1)}`)) return
      if (h.city !== 'All' && h.city !== userCity) return
      add(h.date, { type: 'holiday', label: h.name, sub: h.type })
    })
    leaveRequests.filter(l => l.employee === myName).forEach(l => {
      const start = new Date(l.from), end = new Date(l.to)
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const ds = d.toISOString().split('T')[0]
        if (!ds.startsWith(`${year}-${pad(month + 1)}`)) continue
        add(ds, { type: l.status === 'approved' ? 'approved' : l.status === 'rejected' ? 'rejected' : 'leave', label: l.type, sub: l.status })
      }
    })
    permissions.filter(p => p.employee === myName).forEach(p => {
      if (!p.date?.startsWith(`${year}-${pad(month + 1)}`)) return
      add(p.date, { type: 'permission', label: 'Permission', sub: `${p.from}–${p.to}` })
    })
    attendance.filter(a => a.employeeId === myId).forEach(a => {
      if (!a.date?.startsWith(`${year}-${pad(month + 1)}`)) return
      add(a.date, { type: a.status || 'present', label: a.status === 'present' ? `In ${a.checkIn}` : 'Absent', sub: a.checkOut ? `Out ${a.checkOut}` : '' })
    })
    return map
  }, [year, month, holidays, leaveRequests, permissions, attendance, currentUser])

  const firstDay    = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells       = []
  for (let i = 0; i < firstDay; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)

  const keys        = Object.keys(eventMap)
  const presentDays = keys.filter(d => eventMap[d].some(e => e.type === 'present')).length
  const leaveDays   = keys.filter(d => eventMap[d].some(e => ['leave','approved'].includes(e.type))).length
  const holidayDays = keys.filter(d => eventMap[d].some(e => e.type === 'holiday')).length
  const absentDays  = keys.filter(d => eventMap[d].some(e => e.type === 'absent')).length

  const STATS = [
    { label: 'Present',  value: presentDays, dot: '#22C55E', bg: '#DCFCE7', color: '#15803D', icon: '✓' },
    { label: 'Absent',   value: absentDays,  dot: '#EF4444', bg: '#FEE2E2', color: '#B91C1C', icon: '✗' },
    { label: 'On Leave', value: leaveDays,   dot: '#8B5CF6', bg: '#EDE9FE', color: '#6D28D9', icon: '◆' },
    { label: 'Holidays', value: holidayDays, dot: '#3B82F6', bg: '#DBEAFE', color: '#1D4ED8', icon: '★' },
  ]

  const LEGEND = [
    { key: 'present', label: 'Present' }, { key: 'absent', label: 'Absent' },
    { key: 'holiday', label: 'Holiday' }, { key: 'approved', label: 'Approved Leave' },
    { key: 'permission', label: 'Permission' }, { key: 'leave', label: 'Pending' },
  ]

  // Side panel data
  const userCity = currentUser?.city || 'All'
  const upcomingHolidays = useMemo(() =>
    holidays.filter(h => h.date >= todayStr && (h.city === 'All' || h.city === userCity))
      .sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5),
    [holidays, todayStr, userCity]
  )
  const myLeaves = leaveRequests.filter(r => r.employee === currentUser?.name).sort((a, b) => b.id - a.id).slice(0, 4)

  const getDaysLeft = d => {
    const diff = Math.ceil((new Date(d + 'T00:00:00') - new Date()) / 86400000)
    if (diff <= 0) return 'Today'
    if (diff === 1) return 'Tomorrow'
    return `${diff}d away`
  }

  return (
    <div className="page-enter">
      <div className="ph">
        <div>
          <div className="ptitle">My Calendar</div>
          <div className="psubt">Attendance, leave & holiday overview</div>
        </div>
        <button className="btn btn-p btn-sm" onClick={goToday}>◎ Today</button>
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 20 }}>
        {STATS.map(s => (
          <div key={s.label} className="card card-hover" style={{ padding: '16px 18px', background: s.bg, border: `1.5px solid ${s.dot}44`, borderRadius: 14, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 12, right: 12, width: 30, height: 30, borderRadius: 8, background: `${s.dot}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, color: s.color, fontWeight: 800 }}>{s.icon}</div>
            <div style={{ fontSize: 10, fontWeight: 700, color: s.color, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 5 }}>{s.label}</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: s.color, lineHeight: 1 }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Main layout: calendar + side panel */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 16, alignItems: 'start' }}>

        {/* Calendar */}
        <div className="card" style={{ borderRadius: 20, overflow: 'hidden', boxShadow: '0 4px 28px rgba(37,99,235,0.09)', border: '1.5px solid var(--border)' }}>
          {/* Header */}
          <div style={{ padding: '18px 24px 16px', background: 'linear-gradient(135deg,#1E3A5F 0%,#2563EB 100%)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#fff', letterSpacing: '-0.02em' }}>{MONTHS[month]} {year}</div>
              <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.6)', marginTop: 2, fontWeight: 500 }}>{daysInMonth} days this month</div>
            </div>
            <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
              <button onClick={goToday} style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 8, padding: '6px 13px', color: '#fff', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.28)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
              >Today</button>
              {[['‹', prev], ['›', next]].map(([lbl, fn]) => (
                <button key={lbl} onClick={fn} style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)', color: '#fff', fontSize: 18, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.28)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
                >{lbl}</button>
              ))}
            </div>
          </div>

          {/* Grid */}
          <div style={{ padding: '18px 20px 20px', background: '#fff' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, marginBottom: 8 }}>
              {DAY_NAMES.map((d, i) => (
                <div key={d} style={{ textAlign: 'center', fontSize: 11, fontWeight: 700, color: i === 0 || i === 6 ? '#EF4444' : '#64748B', padding: '5px 0', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{d}</div>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
              {cells.map((d, i) => {
                if (!d) return <div key={`e${i}`} style={{ paddingBottom: '80%', position: 'relative' }} />
                const dateStr   = `${year}-${pad(month + 1)}-${pad(d)}`
                const dayOfWeek = new Date(year, month, d).getDay()
                const isToday   = year === today.getFullYear() && month === today.getMonth() && d === today.getDate()
                const events    = eventMap[dateStr] || []
                return <DayCell key={dateStr} d={d} dateStr={dateStr} dayOfWeek={dayOfWeek} isToday={isToday} events={events} />
              })}
            </div>
          </div>

          {/* Legend */}
          <div style={{ padding: '12px 20px', borderTop: '1px solid #F1F5F9', background: '#FAFCFF', display: 'flex', flexWrap: 'wrap', gap: '6px 16px', alignItems: 'center' }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', marginRight: 4 }}>Legend</span>
            {LEGEND.map(({ key, label }) => {
              const cfg = STATUS[key]
              return (
                <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <div style={{ width: 9, height: 9, borderRadius: '50%', background: cfg.dot, boxShadow: `0 0 0 2px ${cfg.dot}28` }} />
                  <span style={{ fontSize: 10.5, color: '#475569', fontWeight: 600 }}>{label}</span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Side Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* Upcoming Events */}
          <div className="card" style={{ borderRadius: 16, overflow: 'hidden', border: '1.5px solid var(--border)' }}>
            <div style={{ padding: '13px 16px', background: 'linear-gradient(135deg,#1E3A5F,#2563EB)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 14 }}>📅</span>
              <span style={{ fontSize: 13, fontWeight: 800, color: '#fff' }}>This Month's Events</span>
            </div>
            <div style={{ padding: '12px 14px', maxHeight: 280, overflowY: 'auto' }}>
              {Object.keys(eventMap).length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--dim)', fontSize: 12, padding: '16px 0' }}>No events this month</div>
              ) : Object.entries(eventMap).sort(([a], [b]) => a.localeCompare(b)).map(([date, evs]) => {
                const d = new Date(date + 'T00:00:00')
                return (
                  <div key={date} style={{ display: 'flex', gap: 10, marginBottom: 10, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
                    <div style={{ width: 36, height: 36, borderRadius: 9, background: 'linear-gradient(135deg,#1E3A5F,#2563EB)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <span style={{ fontSize: 14, fontWeight: 900, color: '#fff', lineHeight: 1 }}>{d.getDate()}</span>
                      <span style={{ fontSize: 8, color: 'rgba(255,255,255,0.7)', fontWeight: 700 }}>{d.toLocaleDateString('en-IN', { month: 'short' })}</span>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {evs.slice(0, 2).map((ev, i) => {
                        const cfg = STATUS[ev.type] || STATUS.present
                        return (
                          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: i < evs.length - 1 ? 3 : 0 }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />
                            <span style={{ fontSize: 11, fontWeight: 700, color: cfg.color, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ev.label}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Company Holidays */}
          <div className="card" style={{ borderRadius: 16, overflow: 'hidden', border: '1.5px solid var(--border)' }}>
            <div style={{ padding: '13px 16px', background: 'linear-gradient(135deg,#1D4ED8,#7C3AED)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 14 }}>🎉</span>
              <span style={{ fontSize: 13, fontWeight: 800, color: '#fff' }}>Upcoming Holidays</span>
              <span style={{ marginLeft: 'auto', background: 'rgba(255,255,255,0.22)', color: '#fff', fontSize: 10, fontWeight: 800, padding: '2px 8px', borderRadius: 99 }}>{upcomingHolidays.length}</span>
            </div>
            <div style={{ padding: '10px 14px' }}>
              {upcomingHolidays.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--dim)', fontSize: 12, padding: '14px 0' }}>No upcoming holidays</div>
              ) : upcomingHolidays.map((h, i) => (
                <div key={h.id} style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0',
                  borderBottom: i < upcomingHolidays.length - 1 ? '1px solid var(--border)' : 'none',
                }}>
                  <div style={{ width: 34, height: 34, borderRadius: 9, background: '#DBEAFE', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, flexShrink: 0 }}>
                    {h.type === 'National' ? '🇮🇳' : '🏛️'}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.name}</div>
                    <div style={{ fontSize: 10.5, color: 'var(--dim)', marginTop: 1, fontFamily: "'JetBrains Mono',monospace" }}>{h.date}</div>
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 99, background: h.date === todayStr ? '#FDE68A' : '#DBEAFE', color: h.date === todayStr ? '#78350F' : '#1D4ED8', flexShrink: 0 }}>
                    {getDaysLeft(h.date)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Leave Requests */}
          <div className="card" style={{ borderRadius: 16, overflow: 'hidden', border: '1.5px solid var(--border)' }}>
            <div style={{ padding: '13px 16px', background: 'linear-gradient(135deg,#059669,#10B981)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 14 }}>🌿</span>
              <span style={{ fontSize: 13, fontWeight: 800, color: '#fff' }}>Leave Requests</span>
            </div>
            <div style={{ padding: '10px 14px' }}>
              {myLeaves.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--dim)', fontSize: 12, padding: '14px 0' }}>No leave requests</div>
              ) : myLeaves.map((l, i) => (
                <div key={l.id} style={{
                  display: 'flex', alignItems: 'center', gap: 9, padding: '7px 0',
                  borderBottom: i < myLeaves.length - 1 ? '1px solid var(--border)' : 'none',
                }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>{l.type}</div>
                    <div style={{ fontSize: 10.5, color: 'var(--dim)', marginTop: 1 }}>{l.from} → {l.to}</div>
                  </div>
                  <span style={{
                    fontSize: 10, fontWeight: 800, padding: '2px 8px', borderRadius: 99, flexShrink: 0,
                    background: l.status === 'approved' ? '#DCFCE7' : l.status === 'rejected' ? '#FEE2E2' : '#FEF3C7',
                    color:      l.status === 'approved' ? '#15803D' : l.status === 'rejected' ? '#B91C1C' : '#92400E',
                  }}>
                    {l.status === 'approved' ? '✓ OK' : l.status === 'rejected' ? '✗' : '⏳'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
