import { useState, useMemo, useEffect, useRef } from 'react'
import { Chart, registerables } from 'chart.js'
import { useApp } from '../../context/AppContext'
import { DEPT_TREE } from '../../data/mockData'

Chart.register(...registerables)

// ─── Design tokens ────────────────────────────────────────────────────────────
const C = {
  blue:   { bar:'#2563EB', bg:'#EFF6FF', border:'#BFDBFE', text:'#1D4ED8' },
  green:  { bar:'#16A34A', bg:'#DCFCE7', border:'#86EFAC', text:'#15803D' },
  red:    { bar:'#DC2626', bg:'#FEE2E2', border:'#FCA5A5', text:'#B91C1C' },
  amber:  { bar:'#D97706', bg:'#FEF3C7', border:'#FCD34D', text:'#92400E' },
  violet: { bar:'#7C3AED', bg:'#F5F3FF', border:'#DDD6FE', text:'#6D28D9' },
  teal:   { bar:'#0891B2', bg:'#ECFEFF', border:'#A5F3FC', text:'#0E7490' },
}
const DEPT_PALETTE = ['#2563EB','#7C3AED','#16A34A','#D97706','#DC2626','#0891B2','#EC4899','#F97316','#14B8A6','#6366F1']
const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat']
const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

function pctCfg(p) {
  if (p >= 90) return C.green
  if (p >= 75) return C.blue
  if (p >= 60) return C.amber
  return C.red
}

// ─── Tooltip ──────────────────────────────────────────────────────────────────
const TT = {
  backgroundColor:'#1E293B', titleColor:'#F1F5F9', bodyColor:'#CBD5E1',
  borderColor:'#334155', borderWidth:1, padding:10, cornerRadius:10,
  displayColors:true, usePointStyle:true,
}

// ─── Animated counter ─────────────────────────────────────────────────────────
function Counter({ to, suffix='', delay=0 }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => {
      let n = 0; const step = Math.max(1, Math.ceil(to / 28))
      const id = setInterval(() => { n = Math.min(n + step, to); setV(n); if (n >= to) clearInterval(id) }, 22)
    }, delay)
    return () => clearTimeout(t)
  }, [to, delay])
  return <>{v}{suffix}</>
}

// ─── Summary Widget ───────────────────────────────────────────────────────────
function Widget({ icon, label, value, sub, cfg, delay=0 }) {
  const [vis, setVis] = useState(false)
  useEffect(() => { const t = setTimeout(() => setVis(true), delay); return () => clearTimeout(t) }, [delay])
  return (
    <div style={{
      background: cfg.bg, border:`1.5px solid ${cfg.border}`, borderRadius:20,
      padding:'20px 22px', position:'relative', overflow:'hidden',
      opacity: vis ? 1 : 0, transform: vis ? 'none' : 'translateY(16px)',
      transition:'opacity .42s ease, transform .42s ease, box-shadow .2s, transform .2s',
      cursor:'default',
    }}
      onMouseEnter={e => { e.currentTarget.style.transform='translateY(-4px)'; e.currentTarget.style.boxShadow=`0 16px 40px ${cfg.bar}22` }}
      onMouseLeave={e => { e.currentTarget.style.transform='none'; e.currentTarget.style.boxShadow='none' }}
    >
      {/* glow orb */}
      <div style={{ position:'absolute', top:-28, right:-28, width:90, height:90, borderRadius:'50%', background:`${cfg.bar}18`, pointerEvents:'none' }} />
      <div style={{ position:'absolute', top:16, right:18, width:42, height:42, borderRadius:13, background:`${cfg.bar}20`, border:`1px solid ${cfg.border}`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:20 }}>{icon}</div>
      <div style={{ fontSize:10, fontWeight:800, color:cfg.text, textTransform:'uppercase', letterSpacing:'.09em', marginBottom:8, opacity:.8 }}>{label}</div>
      <div style={{ fontSize:38, fontWeight:900, color:cfg.text, lineHeight:1, letterSpacing:'-.02em' }}>
        <Counter to={typeof value === 'number' ? value : 0} delay={delay+40} />
      </div>
      {sub && <div style={{ fontSize:11, color:cfg.text, opacity:.65, fontWeight:600, marginTop:5 }}>{sub}</div>}
    </div>
  )
}

// ─── Section header ───────────────────────────────────────────────────────────
function SectionHead({ icon, title, sub, right }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:18 }}>
      <div style={{ width:36, height:36, borderRadius:11, background:'#EFF6FF', border:'1px solid #BFDBFE', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>{icon}</div>
      <div style={{ flex:1 }}>
        <div style={{ fontWeight:800, fontSize:15, color:'var(--text)' }}>{title}</div>
        {sub && <div style={{ fontSize:11, color:'var(--dim)', marginTop:1 }}>{sub}</div>}
      </div>
      {right}
    </div>
  )
}

// ─── Chart card wrapper ───────────────────────────────────────────────────────
function ChartCard({ icon, title, sub, children, right, style }) {
  return (
    <div style={{ background:'#fff', border:'1.5px solid var(--border)', borderRadius:20, padding:'22px', boxShadow:'0 2px 16px rgba(37,99,235,.06)', ...style }}>
      <SectionHead icon={icon} title={title} sub={sub} right={right} />
      {children}
    </div>
  )
}

// ─── Monthly Line Chart ───────────────────────────────────────────────────────
function MonthlyLine({ attendance, employees, year, month }) {
  const ref = useRef(null); const inst = useRef(null)
  const data = useMemo(() => {
    const days = new Date(year, month + 1, 0).getDate()
    const counts = Array(days).fill(0)
    const empIds = new Set(employees.map(e => e.id))
    attendance.filter(a => {
      const d = new Date(a.date)
      return d.getFullYear() === year && d.getMonth() === month && empIds.has(a.employeeId)
    }).forEach(a => {
      if (a.status === 'present' || a.status === 'permission') {
        counts[new Date(a.date).getDate() - 1]++
      }
    })
    return { labels: Array.from({ length: days }, (_, i) => i + 1), counts }
  }, [attendance, employees, year, month])

  useEffect(() => {
    inst.current?.destroy()
    if (!ref.current) return
    inst.current = new Chart(ref.current, {
      type:'line',
      data:{
        labels: data.labels,
        datasets:[{
          label:'Employees Present',
          data: data.counts,
          borderColor:'#2563EB', backgroundColor:'rgba(37,99,235,.10)',
          borderWidth:2.5, fill:true, tension:.4,
          pointBackgroundColor:'#2563EB', pointRadius:3, pointHoverRadius:6,
        }],
      },
      options:{
        responsive:true, maintainAspectRatio:false,
        animation:{ duration:1000, easing:'easeOutQuart' },
        plugins:{ legend:{ display:false }, tooltip:{ ...TT } },
        scales:{
          x:{ grid:{ display:false }, ticks:{ color:'#94A3B8', font:{ size:10, weight:'600' }, maxTicksLimit:15 } },
          y:{ grid:{ color:'rgba(37,99,235,.05)' }, ticks:{ color:'#94A3B8', font:{ size:10, weight:'600' }, stepSize:1 }, min:0, max:employees.length },
        },
      },
    })
    return () => inst.current?.destroy()
  }, [data, employees.length])
  return <div style={{ height:220 }}><canvas ref={ref} /></div>
}

// ─── Weekly Bar Chart ─────────────────────────────────────────────────────────
function WeeklyBar({ attendance, employees, year, month }) {
  const ref = useRef(null); const inst = useRef(null)
  const data = useMemo(() => {
    const buckets = { 1:[], 2:[], 3:[], 4:[], 5:[], 6:[] }
    const empIds = new Set(employees.map(e => e.id))
    attendance.filter(a => {
      const d = new Date(a.date)
      return d.getFullYear() === year && d.getMonth() === month && empIds.has(a.employeeId)
    }).forEach(a => {
      const dow = new Date(a.date + 'T00:00:00').getDay()
      if (dow >= 1 && dow <= 6) {
        if (!buckets[dow]) buckets[dow] = []
        if (a.status === 'present' || a.status === 'permission') buckets[dow].push(1)
        else buckets[dow].push(0)
      }
    })
    return DAYS.map((_, i) => {
      const arr = buckets[i + 1] || []
      return arr.length ? +(arr.reduce((s, v) => s + v, 0) / arr.length * employees.length).toFixed(1) : 0
    })
  }, [attendance, employees, year, month])

  useEffect(() => {
    inst.current?.destroy()
    if (!ref.current) return
    inst.current = new Chart(ref.current, {
      type:'bar',
      data:{
        labels: DAYS,
        datasets:[{
          label:'Avg. Present',
          data,
          backgroundColor: data.map(v => v >= employees.length * .85 ? 'rgba(22,163,74,.75)' : v >= employees.length * .65 ? 'rgba(37,99,235,.75)' : 'rgba(220,38,38,.65)'),
          borderRadius:8, borderSkipped:false,
        }],
      },
      options:{
        responsive:true, maintainAspectRatio:false,
        animation:{ duration:900, easing:'easeOutQuart' },
        plugins:{ legend:{ display:false }, tooltip:{ ...TT } },
        scales:{
          x:{ grid:{ display:false }, ticks:{ color:'#94A3B8', font:{ size:11, weight:'700' } } },
          y:{ grid:{ color:'rgba(37,99,235,.05)' }, ticks:{ color:'#94A3B8', font:{ size:10, weight:'600' } }, min:0, max:employees.length, stepSize:1 },
        },
      },
    })
    return () => inst.current?.destroy()
  }, [data, employees.length])
  return <div style={{ height:220 }}><canvas ref={ref} /></div>
}

// ─── Leave & Permission Stacked Bar ──────────────────────────────────────────
function LeaveTrends({ leaveRequests, permissions, employees, year, month }) {
  const ref = useRef(null); const inst = useRef(null)
  const data = useMemo(() => {
    const empIds = new Set(employees.map(e => e.id))
    const sick=[0,0,0,0], casual=[0,0,0,0], perms=[0,0,0,0]
    // 4 weeks
    leaveRequests.forEach(l => {
      const d = new Date(l.from)
      if (d.getFullYear() !== year || d.getMonth() !== month) return
      const w = Math.min(3, Math.floor((d.getDate() - 1) / 7))
      if (l.type?.toLowerCase().includes('sick')) sick[w]++
      else casual[w]++
    })
    permissions.forEach(p => {
      const d = new Date(p.date)
      if (d.getFullYear() !== year || d.getMonth() !== month) return
      const w = Math.min(3, Math.floor((d.getDate() - 1) / 7))
      perms[w]++
    })
    return { sick, casual, perms }
  }, [leaveRequests, permissions, employees, year, month])

  useEffect(() => {
    inst.current?.destroy()
    if (!ref.current) return
    inst.current = new Chart(ref.current, {
      type:'bar',
      data:{
        labels:['Week 1','Week 2','Week 3','Week 4'],
        datasets:[
          { label:'Sick Leave',   data:data.sick,  backgroundColor:'rgba(220,38,38,.75)',  borderRadius:6, borderSkipped:false },
          { label:'Casual Leave', data:data.casual,backgroundColor:'rgba(37,99,235,.75)',  borderRadius:0, borderSkipped:false },
          { label:'Permission',   data:data.perms, backgroundColor:'rgba(124,58,237,.75)', borderRadius:0, borderSkipped:false },
        ],
      },
      options:{
        responsive:true, maintainAspectRatio:false,
        animation:{ duration:900, easing:'easeOutQuart' },
        plugins:{
          legend:{ position:'top', labels:{ font:{ size:11, weight:'700' }, usePointStyle:true, pointStyle:'circle', padding:14 } },
          tooltip:{ ...TT, mode:'index', intersect:false },
        },
        scales:{
          x:{ grid:{ display:false }, ticks:{ color:'#94A3B8', font:{ size:11, weight:'700' } }, stacked:true },
          y:{ grid:{ color:'rgba(37,99,235,.05)' }, ticks:{ color:'#94A3B8', font:{ size:10, weight:'600' } }, stacked:true, min:0 },
        },
      },
    })
    return () => inst.current?.destroy()
  }, [data])
  return <div style={{ height:220 }}><canvas ref={ref} /></div>
}

// ─── Department Donut ─────────────────────────────────────────────────────────
function DeptDonut({ deptData }) {
  const ref = useRef(null); const inst = useRef(null)
  useEffect(() => {
    inst.current?.destroy()
    if (!ref.current || !deptData.length) return
    inst.current = new Chart(ref.current, {
      type:'doughnut',
      data:{
        labels: deptData.map(d => d.dept),
        datasets:[{
          data: deptData.map(d => d.pct),
          backgroundColor: deptData.map((_, i) => DEPT_PALETTE[i % DEPT_PALETTE.length]),
          borderWidth:2, borderColor:'#fff', hoverOffset:10,
        }],
      },
      options:{
        responsive:true, maintainAspectRatio:false,
        cutout:'66%',
        animation:{ duration:1000, easing:'easeOutQuart' },
        plugins:{
          legend:{ display:false },
          tooltip:{ ...TT, callbacks:{ label: ctx => ` ${ctx.label}: ${ctx.raw}%` } },
        },
      },
    })
    return () => inst.current?.destroy()
  }, [deptData])

  const avg = deptData.length ? Math.round(deptData.reduce((s, d) => s + d.pct, 0) / deptData.length) : 0
  return (
    <div style={{ display:'flex', gap:24, alignItems:'center', flexWrap:'wrap' }}>
      <div style={{ position:'relative', width:180, height:180, flexShrink:0 }}>
        <canvas ref={ref} />
        <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', pointerEvents:'none' }}>
          <div style={{ fontSize:28, fontWeight:900, color:'var(--text)', lineHeight:1 }}>{avg}%</div>
          <div style={{ fontSize:10, fontWeight:700, color:'var(--dim)', letterSpacing:'.06em', marginTop:2 }}>AVG</div>
        </div>
      </div>
      <div style={{ flex:1, display:'flex', flexDirection:'column', gap:7 }}>
        {deptData.map((d, i) => {
          const cfg = pctCfg(d.pct)
          return (
            <div key={d.dept} style={{ display:'flex', alignItems:'center', gap:9 }}>
              <div style={{ width:11, height:11, borderRadius:3, background:DEPT_PALETTE[i % DEPT_PALETTE.length], flexShrink:0 }} />
              <div style={{ fontSize:12, fontWeight:700, color:'var(--text)', flex:1, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{d.dept}</div>
              <div style={{ fontSize:11, fontWeight:800, color:cfg.text, background:cfg.bg, border:`1px solid ${cfg.border}`, borderRadius:99, padding:'2px 9px', flexShrink:0 }}>{d.pct}%</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Attendance Heatmap ───────────────────────────────────────────────────────
function Heatmap({ attendance, employees, leaveRequests, year, month }) {
  const [hovDay, setHovDay] = useState(null)
  const days = new Date(year, month + 1, 0).getDate()
  const firstDow = new Date(year, month, 1).getDay()
  const empIds = new Set(employees.map(e => e.id))

  const dayMap = useMemo(() => {
    const m = {}
    attendance.filter(a => {
      const d = new Date(a.date)
      return d.getFullYear() === year && d.getMonth() === month && empIds.has(a.employeeId)
    }).forEach(a => {
      const day = new Date(a.date).getDate()
      if (!m[day]) m[day] = { present:0, absent:0, permission:0, leave:0 }
      m[day][a.status] = (m[day][a.status] || 0) + 1
    })
    leaveRequests.forEach(l => {
      const from = new Date(l.from), to = new Date(l.to)
      for (let dt = new Date(from); dt <= to; dt.setDate(dt.getDate()+1)) {
        const d2 = new Date(dt)
        if (d2.getFullYear() !== year || d2.getMonth() !== month) continue
        const day = d2.getDate()
        if (!m[day]) m[day] = { present:0, absent:0, permission:0, leave:0 }
        m[day].leave = (m[day].leave || 0) + 1
      }
    })
    return m
  }, [attendance, leaveRequests, employees, year, month])

  function cellColor(day) {
    const dow = new Date(year, month, day).getDay()
    if (dow === 0 || dow === 6) return { bg:'#F8FAFC', border:'#E2E8F3', label:'Weekend' }
    const d = dayMap[day]
    if (!d) return { bg:'#F8FAFC', border:'#E2E8F3', label:'No data' }
    const dom = d.present + d.permission
    const ratio = employees.length > 0 ? dom / employees.length : 0
    if (d.permission > 0 && ratio < .5) return { bg:'#EDE9FE', border:'#C4B5FD', label:'Mostly Permission', dot:'#8B5CF6' }
    if (ratio >= .85) return { bg:'#DCFCE7', border:'#86EFAC', label:'High Attendance', dot:'#22C55E' }
    if (ratio >= .6)  return { bg:'#FEF3C7', border:'#FCD34D', label:'Moderate', dot:'#F59E0B' }
    if (ratio > 0)    return { bg:'#FEE2E2', border:'#FCA5A5', label:'Low Attendance', dot:'#EF4444' }
    return { bg:'#FEE2E2', border:'#FCA5A5', label:'Absent', dot:'#EF4444' }
  }

  const cells = []
  for (let i = 0; i < firstDow; i++) cells.push(null)
  for (let d = 1; d <= days; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)

  return (
    <div>
      {/* Day headers */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:5, marginBottom:6 }}>
        {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
          <div key={d} style={{ textAlign:'center', fontSize:10, fontWeight:700, color:'#94A3B8', padding:'4px 0', letterSpacing:'.05em' }}>{d}</div>
        ))}
      </div>
      {/* Cells */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:5 }}>
        {cells.map((day, i) => {
          if (!day) return <div key={`e${i}`} style={{ paddingBottom:'80%' }} />
          const cfg = cellColor(day)
          const d = dayMap[day]
          const isToday = new Date().getFullYear()===year && new Date().getMonth()===month && new Date().getDate()===day
          return (
            <div key={day} onMouseEnter={() => setHovDay(day)} onMouseLeave={() => setHovDay(null)}
              style={{
                position:'relative', paddingBottom:'80%', borderRadius:9,
                background:cfg.bg, border:`1.5px solid ${hovDay===day ? '#2563EB' : isToday ? '#2563EB' : cfg.border}`,
                cursor:'pointer', transition:'all .15s',
                transform: hovDay===day ? 'scale(1.12)' : 'scale(1)',
                boxShadow: hovDay===day ? `0 4px 14px ${cfg.dot||'#2563EB'}44` : isToday ? '0 2px 8px rgba(37,99,235,.3)' : 'none',
                zIndex: hovDay===day ? 10 : 1,
              }}
            >
              <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:2 }}>
                <span style={{ fontSize:12, fontWeight: isToday ? 900 : 700, color: isToday ? '#2563EB' : 'var(--text)', lineHeight:1 }}>{day}</span>
                {cfg.dot && <div style={{ width:5, height:5, borderRadius:'50%', background:cfg.dot }} />}
              </div>
              {/* Tooltip */}
              {hovDay===day && (
                <div style={{
                  position:'absolute', bottom:'calc(100% + 8px)', left:'50%', transform:'translateX(-50%)',
                  background:'#1E293B', color:'#F1F5F9', borderRadius:10, padding:'9px 12px',
                  minWidth:140, zIndex:100, pointerEvents:'none', whiteSpace:'nowrap',
                  boxShadow:'0 8px 28px rgba(0,0,0,.28)',
                }}>
                  <div style={{ fontSize:10, color:'#94A3B8', fontWeight:600, marginBottom:5 }}>
                    {new Date(year,month,day).toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'})}
                  </div>
                  {d ? <>
                    {d.present > 0    && <div style={{ fontSize:11, marginBottom:2 }}>✅ Present: <b>{d.present}</b></div>}
                    {d.absent  > 0    && <div style={{ fontSize:11, marginBottom:2 }}>❌ Absent: <b>{d.absent}</b></div>}
                    {d.permission > 0 && <div style={{ fontSize:11, marginBottom:2 }}>🟣 Permission: <b>{d.permission}</b></div>}
                    {d.leave > 0      && <div style={{ fontSize:11 }}>🟠 On Leave: <b>{d.leave}</b></div>}
                  </> : <div style={{ fontSize:11, color:'#64748B' }}>No records</div>}
                  <div style={{ position:'absolute', bottom:-4, left:'50%', transform:'translateX(-50%)', width:8, height:8, background:'#1E293B', rotate:'45deg' }} />
                </div>
              )}
            </div>
          )
        })}
      </div>
      {/* Legend */}
      <div style={{ display:'flex', flexWrap:'wrap', gap:'8px 18px', marginTop:14, alignItems:'center' }}>
        <span style={{ fontSize:10, fontWeight:700, color:'#94A3B8', textTransform:'uppercase', letterSpacing:'.07em' }}>Legend</span>
        {[
          { dot:'#22C55E', label:'High ≥85%' },
          { dot:'#F59E0B', label:'Moderate ≥60%' },
          { dot:'#EF4444', label:'Low/Absent' },
          { dot:'#8B5CF6', label:'Permission' },
        ].map(l => (
          <div key={l.label} style={{ display:'flex', alignItems:'center', gap:5 }}>
            <div style={{ width:10, height:10, borderRadius:'50%', background:l.dot, boxShadow:`0 0 0 2.5px ${l.dot}38` }} />
            <span style={{ fontSize:11, color:'#475569', fontWeight:600 }}>{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Attendance bar row ───────────────────────────────────────────────────────
function EmpBar({ emp, pct, presentDays, workdays, delay=0, onClick }) {
  const [w, setW] = useState(0)
  const cfg = pctCfg(pct)
  useEffect(() => { const t = setTimeout(() => setW(pct), 80 + delay); return () => clearTimeout(t) }, [pct, delay])
  return (
    <tr style={{ transition:'background .17s', cursor: onClick ? 'pointer' : 'default', animation:`rowIn .3s ease ${delay}ms both` }}
      onClick={onClick}
      onMouseEnter={e => e.currentTarget.style.background='#EEF2FF'}
      onMouseLeave={e => e.currentTarget.style.background=''}
    >
      <td style={{ padding:'11px 14px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:36, height:36, borderRadius:11, flexShrink:0, background:`linear-gradient(135deg,${cfg.bar},${cfg.bar}99)`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:800, color:'#fff' }}>{emp.av}</div>
          <div>
            <div style={{ fontWeight:700, fontSize:13, color:'var(--text)', lineHeight:1.3 }}>{emp.name}</div>
            <div style={{ fontSize:11, color:'#94A3B8', marginTop:1 }}>{emp.role || emp.position}</div>
          </div>
        </div>
      </td>
      <td style={{ padding:'11px 14px', textAlign:'center' }}>
        <span style={{ background:'#EFF6FF', color:'#1D4ED8', border:'1px solid #BFDBFE', borderRadius:7, padding:'3px 9px', fontSize:11, fontWeight:700 }}>{emp.dept}</span>
      </td>
      <td style={{ padding:'11px 14px', minWidth:180 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ flex:1, background:'#E5E7EB', borderRadius:99, height:9, overflow:'hidden' }}>
            <div style={{ width:`${w}%`, height:'100%', borderRadius:99, background:`linear-gradient(90deg,${cfg.bar},${cfg.bar}bb)`, transition:'width .9s cubic-bezier(.4,0,.2,1)', boxShadow:`0 0 6px ${cfg.bar}44` }} />
          </div>
          <span style={{ fontSize:12, fontWeight:800, color:cfg.text, background:cfg.bg, border:`1px solid ${cfg.border}`, borderRadius:99, padding:'3px 10px', minWidth:48, textAlign:'center', flexShrink:0 }}>{pct}%</span>
        </div>
      </td>
      <td style={{ padding:'11px 14px', textAlign:'center' }}>
        <span style={{ fontSize:12, fontWeight:700, color:'var(--muted)', fontFamily:"'JetBrains Mono',monospace" }}>{presentDays}/{workdays}</span>
      </td>
      {onClick && <td style={{ padding:'11px 6px', textAlign:'center' }}>
        <span style={{ fontSize:10, color:'#2563EB', fontWeight:700, opacity:.7 }}>View →</span>
      </td>}
    </tr>
  )
}

// ─── All Employees Modal ──────────────────────────────────────────────────────
function AllEmpsModal({ emps, workdays, onClose }) {
  const [q, setQ] = useState('')
  const filtered = q ? emps.filter(e => e.name.toLowerCase().includes(q.toLowerCase()) || e.dept.toLowerCase().includes(q.toLowerCase())) : emps
  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.45)', zIndex:999, display:'flex', alignItems:'center', justifyContent:'center', padding:20, backdropFilter:'blur(4px)' }}
      onClick={e => e.target===e.currentTarget && onClose()}>
      <div style={{ background:'#fff', borderRadius:22, width:'100%', maxWidth:660, maxHeight:'85vh', overflow:'hidden', display:'flex', flexDirection:'column', boxShadow:'0 24px 80px rgba(0,0,0,.22)', animation:'modalIn .22s ease' }}>
        <div style={{ padding:'18px 22px', borderBottom:'1.5px solid var(--border)', display:'flex', alignItems:'center', gap:14 }}>
          <div style={{ flex:1 }}>
            <div style={{ fontWeight:800, fontSize:16, color:'var(--text)' }}>All Employee Attendance</div>
            <div style={{ fontSize:11, color:'var(--dim)', marginTop:2 }}>Click any row for detailed report</div>
          </div>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search…"
            style={{ padding:'6px 12px', borderRadius:9, border:'1.5px solid var(--border)', fontSize:12, fontWeight:600, outline:'none', width:160, fontFamily:'inherit' }} />
          <button onClick={onClose} style={{ background:'var(--bg3)', border:'none', borderRadius:9, width:34, height:34, cursor:'pointer', fontSize:18, display:'flex', alignItems:'center', justifyContent:'center' }}>✕</button>
        </div>
        <div style={{ overflowY:'auto', flex:1 }}>
          <table style={{ width:'100%', borderCollapse:'collapse' }}>
            <thead><tr>
              {['Employee','Department','Attendance','Days'].map(h => (
                <th key={h} style={{ padding:'10px 14px', fontSize:10, fontWeight:800, color:'#64748B', textTransform:'uppercase', letterSpacing:'.07em', background:'#F8FAFC', textAlign: h==='Employee' ? 'left' : 'center', whiteSpace:'nowrap' }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {filtered.map((e, i) => <EmpBar key={e.id} emp={e} pct={e.pct} presentDays={e.presentDays} workdays={workdays} delay={i*20} />)}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ─── Employee Detail Modal ────────────────────────────────────────────────────
function EmpDetailModal({ emp, attendance, leaveRequests, permissions, workdays, onClose }) {
  const ref = useRef(null); const inst = useRef(null)
  const cfg = pctCfg(emp.pct)
  const myLeaves = leaveRequests.filter(l => l.employee === emp.name)
  const myPerms  = permissions.filter(p => p.employee === emp.name)

  const monthly = useMemo(() => {
    const p = Array(12).fill(0)
    attendance.filter(a => a.employeeId === emp.id && a.status === 'present').forEach(a => {
      p[new Date(a.date).getMonth()]++
    })
    return p
  }, [attendance, emp.id])

  useEffect(() => {
    inst.current?.destroy()
    if (!ref.current) return
    inst.current = new Chart(ref.current, {
      type:'bar',
      data:{
        labels: MONTHS_SHORT,
        datasets:[{ label:'Present Days', data:monthly, backgroundColor:`${cfg.bar}cc`, borderRadius:6, borderSkipped:false }],
      },
      options:{
        responsive:true, maintainAspectRatio:false,
        animation:{ duration:800 },
        plugins:{ legend:{ display:false }, tooltip:{ ...TT } },
        scales:{
          x:{ grid:{ display:false }, ticks:{ color:'#94A3B8', font:{ size:10 } } },
          y:{ grid:{ color:'rgba(37,99,235,.05)' }, ticks:{ color:'#94A3B8', font:{ size:10 } }, beginAtZero:true },
        },
      },
    })
    return () => inst.current?.destroy()
  }, [monthly, cfg.bar])

  const handleDownload = () => {
    const lines = [
      `Employee Report: ${emp.name}`,
      `Department: ${emp.dept}${emp.subDept ? ' / ' + emp.subDept : ''}`,
      `Position: ${emp.role || emp.position}`,
      `Attendance Rate: ${emp.pct}%`,
      `Present Days: ${emp.presentDays} / ${workdays}`,
      `Leaves Taken: ${myLeaves.filter(l=>l.status==='approved').length}`,
      `Permissions: ${myPerms.filter(p=>p.status==='approved').length}`,
      '',
      'Leave History:',
      ...myLeaves.map(l => `  ${l.type}: ${l.from} – ${l.to} (${l.status})`),
      '',
      'Permission History:',
      ...myPerms.map(p => `  ${p.date}: ${p.from}–${p.to} (${p.status})`),
    ].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([lines], { type:'text/plain' }))
    a.download = `${emp.name.replace(/\s+/g,'_')}_Report.txt`
    a.click()
  }

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.45)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:20, backdropFilter:'blur(4px)' }}
      onClick={e => e.target===e.currentTarget && onClose()}>
      <div style={{ background:'#fff', borderRadius:22, width:'100%', maxWidth:540, maxHeight:'88vh', overflowY:'auto', boxShadow:'0 24px 80px rgba(0,0,0,.22)', animation:'modalIn .22s ease' }}>
        {/* Header gradient */}
        <div style={{ padding:'22px 24px', background:`linear-gradient(135deg,${cfg.bar},${cfg.bar}cc)`, borderRadius:'22px 22px 0 0', display:'flex', alignItems:'center', gap:14 }}>
          <div style={{ width:50, height:50, borderRadius:15, background:'rgba(255,255,255,.22)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, fontWeight:800, color:'#fff', flexShrink:0 }}>{emp.av}</div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:18, fontWeight:800, color:'#fff' }}>{emp.name}</div>
            <div style={{ fontSize:12, color:'rgba(255,255,255,.75)', marginTop:2 }}>{emp.role || emp.position} · {emp.dept}</div>
          </div>
          <div style={{ fontSize:24, fontWeight:900, color:'#fff' }}>{emp.pct}%</div>
          <button onClick={onClose} style={{ background:'rgba(255,255,255,.2)', border:'none', borderRadius:10, width:36, height:36, cursor:'pointer', color:'#fff', fontSize:18, display:'flex', alignItems:'center', justifyContent:'center' }}>✕</button>
        </div>
        <div style={{ padding:'22px 24px' }}>
          {/* Stats row */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10, marginBottom:20 }}>
            {[
              { label:'Present', v:emp.presentDays, bg:'#DCFCE7', c:'#15803D', bd:'#86EFAC' },
              { label:'Workdays', v:workdays, bg:'#EFF6FF', c:'#1D4ED8', bd:'#BFDBFE' },
              { label:'Leaves', v:myLeaves.filter(l=>l.status==='approved').length, bg:'#F5F3FF', c:'#6D28D9', bd:'#DDD6FE' },
              { label:'Perms', v:myPerms.filter(p=>p.status==='approved').length, bg:'#FEF3C7', c:'#92400E', bd:'#FCD34D' },
            ].map(s => (
              <div key={s.label} style={{ background:s.bg, border:`1.5px solid ${s.bd}`, borderRadius:13, padding:'12px', textAlign:'center' }}>
                <div style={{ fontSize:22, fontWeight:900, color:s.c }}>{s.v}</div>
                <div style={{ fontSize:10, fontWeight:700, color:s.c, marginTop:2, opacity:.8 }}>{s.label}</div>
              </div>
            ))}
          </div>
          {/* Monthly chart */}
          <div style={{ marginBottom:20 }}>
            <div style={{ fontSize:13, fontWeight:700, color:'var(--text)', marginBottom:10 }}>Monthly Attendance</div>
            <div style={{ height:140 }}><canvas ref={ref} /></div>
          </div>
          {/* Download */}
          <button onClick={handleDownload} style={{
            width:'100%', padding:'12px', borderRadius:12, border:'none',
            background:`linear-gradient(135deg,${cfg.bar},${cfg.bar}cc)`,
            color:'#fff', fontSize:13, fontWeight:800, cursor:'pointer', fontFamily:'inherit',
            boxShadow:`0 4px 14px ${cfg.bar}44`, transition:'transform .15s, box-shadow .15s',
          }}
            onMouseEnter={e => { e.currentTarget.style.transform='scale(1.02)'; e.currentTarget.style.boxShadow=`0 6px 20px ${cfg.bar}55` }}
            onMouseLeave={e => { e.currentTarget.style.transform='scale(1)'; e.currentTarget.style.boxShadow=`0 4px 14px ${cfg.bar}44` }}
          >⬇ Download Report</button>
        </div>
      </div>
    </div>
  )
}

// ─── Month/Year selector ──────────────────────────────────────────────────────
function MonthPicker({ year, month, onPrev, onNext }) {
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
  return (
    <div style={{ display:'flex', alignItems:'center', gap:8, background:'#F8FAFF', border:'1.5px solid var(--border)', borderRadius:11, padding:'5px 10px' }}>
      <button onClick={onPrev} style={{ background:'none', border:'none', cursor:'pointer', fontSize:16, color:'var(--dim)', width:24, display:'flex', alignItems:'center', justifyContent:'center', borderRadius:6, transition:'background .15s' }}
        onMouseEnter={e => e.currentTarget.style.background='var(--bg3)'}
        onMouseLeave={e => e.currentTarget.style.background='none'}
      >‹</button>
      <span style={{ fontSize:12, fontWeight:700, color:'var(--text)', minWidth:110, textAlign:'center' }}>{MONTHS[month]} {year}</span>
      <button onClick={onNext} style={{ background:'none', border:'none', cursor:'pointer', fontSize:16, color:'var(--dim)', width:24, display:'flex', alignItems:'center', justifyContent:'center', borderRadius:6, transition:'background .15s' }}
        onMouseEnter={e => e.currentTarget.style.background='var(--bg3)'}
        onMouseLeave={e => e.currentTarget.style.background='none'}
      >›</button>
    </div>
  )
}

// ─── Department table row (needs own hooks) ───────────────────────────────────
function DeptRow({ d, i }) {
  const cfg = pctCfg(d.pct)
  const [w, setW] = useState(0)
  useEffect(() => { const t = setTimeout(() => setW(d.pct), 120 + i * 50); return () => clearTimeout(t) }, [d.pct, i])
  return (
    <tr style={{ transition:'background .17s', animation:`rowIn .3s ease ${i*40}ms both` }}
      onMouseEnter={e => e.currentTarget.style.background='#EEF2FF'}
      onMouseLeave={e => e.currentTarget.style.background=''}>
      <td style={{ padding:'12px 14px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:9 }}>
          <div style={{ width:11, height:11, borderRadius:3, background:DEPT_PALETTE[i % DEPT_PALETTE.length], flexShrink:0 }} />
          <span style={{ fontWeight:700, fontSize:13, color:'var(--text)' }}>{d.dept}</span>
        </div>
      </td>
      <td style={{ padding:'12px 14px', textAlign:'center' }}>
        <span style={{ fontWeight:700, color:'var(--muted)', fontSize:13 }}>{d.count}</span>
      </td>
      <td style={{ padding:'12px 14px', minWidth:200 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ flex:1, background:'#E5E7EB', borderRadius:99, height:8, overflow:'hidden' }}>
            <div style={{ width:`${w}%`, height:'100%', background:`linear-gradient(90deg,${cfg.bar},${cfg.bar}bb)`, borderRadius:99, transition:'width .85s cubic-bezier(.4,0,.2,1)' }} />
          </div>
          <span style={{ fontSize:12, fontWeight:800, color:cfg.text, background:cfg.bg, border:`1px solid ${cfg.border}`, borderRadius:99, padding:'2px 9px', minWidth:44, textAlign:'center', flexShrink:0 }}>{d.pct}%</span>
        </div>
      </td>
      <td style={{ padding:'12px 14px', textAlign:'center' }}>
        <span style={{
          fontSize:11, fontWeight:700, padding:'4px 12px', borderRadius:99,
          background: d.pct >= 90 ? '#DCFCE7' : d.pct >= 75 ? '#EFF6FF' : d.pct >= 60 ? '#FEF3C7' : '#FEE2E2',
          color:      d.pct >= 90 ? '#15803D' : d.pct >= 75 ? '#1D4ED8' : d.pct >= 60 ? '#92400E' : '#B91C1C',
        }}>
          {d.pct >= 90 ? '🟢 Excellent' : d.pct >= 75 ? '🔵 Good' : d.pct >= 60 ? '🟡 Average' : '🔴 Poor'}
        </span>
      </td>
    </tr>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AdminAnalytics() {
  const { employees, attendance, leaveRequests, permissions } = useApp()

  // Filters
  const [filterDept,    setFilterDept]    = useState('All')
  const [filterSubDept, setFilterSubDept] = useState('All')
  const today = new Date()
  const [year,  setYear]  = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())

  // Modals
  const [showAllModal, setShowAllModal]   = useState(false)
  const [selEmp,       setSelEmp]         = useState(null)

  const todayStr = today.toISOString().split('T')[0]

  // Filtered employees
  const filteredEmps = useMemo(() => employees.filter(e =>
    (filterDept    === 'All' || e.dept    === filterDept) &&
    (filterSubDept === 'All' || e.subDept === filterSubDept)
  ), [employees, filterDept, filterSubDept])

  const filteredIds = useMemo(() => new Set(filteredEmps.map(e => e.id)), [filteredEmps])

  const subDepts = useMemo(() =>
    filterDept !== 'All' && DEPT_TREE[filterDept] ? ['All', ...DEPT_TREE[filterDept]] : ['All']
  , [filterDept])

  // Month navigation
  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y-1) } else setMonth(m => m-1) }
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y+1) } else setMonth(m => m+1) }

  // Today's summary
  const todayAtt = useMemo(() => attendance.filter(a => a.date === todayStr && filteredIds.has(a.employeeId)), [attendance, todayStr, filteredIds])
  const todayPresent    = todayAtt.filter(a => a.status === 'present').length
  const todayPermission = todayAtt.filter(a => a.status === 'permission').length
  const todayAbsent     = todayAtt.filter(a => a.status === 'absent').length
  const todayOnLeave    = useMemo(() => filteredEmps.filter(e =>
    leaveRequests.some(l => l.employee === e.name && l.status === 'approved' && l.from <= todayStr && l.to >= todayStr)
  ).length, [filteredEmps, leaveRequests, todayStr])

  // Working days in selected month
  const workdays = useMemo(() => {
    const days = new Date(year, month + 1, 0).getDate()
    let count = 0
    for (let d = 1; d <= days; d++) { const dow = new Date(year, month, d).getDay(); if (dow > 0 && dow < 6) count++ }
    return count
  }, [year, month])

  // Per-employee attendance %
  const empAttData = useMemo(() => filteredEmps.map(e => {
    const recs = attendance.filter(a => a.employeeId === e.id && (() => { const d = new Date(a.date); return d.getFullYear()===year && d.getMonth()===month })())
    const presentDays = recs.filter(a => a.status === 'present' || a.status === 'permission').length
    const pct = workdays > 0 ? Math.min(100, Math.round(presentDays / workdays * 100)) : 0
    return { ...e, presentDays, pct }
  }).sort((a, b) => b.pct - a.pct), [filteredEmps, attendance, year, month, workdays])

  const top5   = empAttData.slice(0, 5)
  const rest   = empAttData.slice(5)
  const avgPct = empAttData.length ? Math.round(empAttData.reduce((s, e) => s + e.pct, 0) / empAttData.length) : 0

  // Department data
  const deptData = useMemo(() => {
    const map = {}
    filteredEmps.forEach(e => { map[e.dept] = map[e.dept] || [] ; map[e.dept].push(e.id) })
    return Object.entries(map).map(([dept, ids]) => {
      const dIds = new Set(ids)
      const recs = attendance.filter(a => dIds.has(a.employeeId) && (() => { const d = new Date(a.date); return d.getFullYear()===year && d.getMonth()===month })())
      const present = recs.filter(a => a.status==='present'||a.status==='permission').length
      const total   = recs.filter(a => a.status==='present'||a.status==='absent'||a.status==='permission').length
      const pct = total > 0 ? Math.round(present / total * 100) : 0
      return { dept, count: ids.length, pct }
    }).sort((a, b) => b.pct - a.pct)
  }, [filteredEmps, attendance, year, month])

  const selEmpData = selEmp ? empAttData.find(e => e.id === selEmp) : null

  const TH = { padding:'10px 14px', fontSize:10, fontWeight:800, color:'#64748B', textTransform:'uppercase', letterSpacing:'.07em', background:'#F8FAFC', whiteSpace:'nowrap' }

  return (
    <div style={{ animation:'pgIn .22s ease' }}>

      {/* ── Page Header ── */}
      <div className="ph">
        <div>
          <div className="ptitle">Attendance Analytics</div>
          <div className="psubt">Real-time workforce attendance insights and trends</div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:10, flexWrap:'wrap' }}>
          <div style={{ padding:'7px 13px', borderRadius:10, background:'#EFF6FF', border:'1.5px solid #BFDBFE', fontSize:12, color:'#1D4ED8', fontWeight:700 }}>
            📅 {today.toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}
          </div>
        </div>
      </div>

      {/* ── Filter Bar ── */}
      <div style={{ display:'flex', gap:10, flexWrap:'wrap', marginBottom:22, alignItems:'center', padding:'13px 16px', background:'#fff', borderRadius:14, border:'1.5px solid var(--border)', boxShadow:'0 1px 4px rgba(0,0,0,.04)' }}>
        <span style={{ fontSize:12, fontWeight:700, color:'var(--dim)' }}>🔍 Filters</span>
        <select value={filterDept} onChange={e => { setFilterDept(e.target.value); setFilterSubDept('All') }}
          style={{ padding:'6px 11px', borderRadius:9, border:'1.5px solid var(--border)', fontSize:12, fontWeight:600, color:'var(--text)', background:'#fff', fontFamily:'inherit', cursor:'pointer', outline:'none' }}>
          <option value="All">All Departments</option>
          {Object.keys(DEPT_TREE).map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        {filterDept !== 'All' && (
          <select value={filterSubDept} onChange={e => setFilterSubDept(e.target.value)}
            style={{ padding:'6px 11px', borderRadius:9, border:'1.5px solid var(--border)', fontSize:12, fontWeight:600, color:'var(--text)', background:'#fff', fontFamily:'inherit', cursor:'pointer', outline:'none' }}>
            {subDepts.map(s => <option key={s} value={s}>{s === 'All' ? 'All Sub-Depts' : s}</option>)}
          </select>
        )}
        <MonthPicker year={year} month={month} onPrev={prevMonth} onNext={nextMonth} />
        {(filterDept !== 'All' || filterSubDept !== 'All') && (
          <button onClick={() => { setFilterDept('All'); setFilterSubDept('All') }}
            style={{ padding:'6px 12px', borderRadius:9, border:'1.5px solid #FECACA', background:'#FEE2E2', fontSize:12, fontWeight:700, color:'#DC2626', cursor:'pointer', fontFamily:'inherit' }}>
            ✕ Clear
          </button>
        )}
        <span style={{ marginLeft:'auto', fontSize:12, color:'var(--muted)', fontWeight:600 }}>
          {filteredEmps.length} of {employees.length} employees
        </span>
      </div>

      {/* ── Summary Widgets ── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(155px, 1fr))', gap:14, marginBottom:24 }}>
        <Widget icon="👥" label="Total Employees"  value={filteredEmps.length}           sub="In filter scope"                      cfg={C.blue}   delay={0}   />
        <Widget icon="✅" label="Present Today"    value={todayPresent + todayPermission} sub={todayPermission > 0 ? `+${todayPermission} on permission` : 'Checked in'} cfg={C.green}  delay={60}  />
        <Widget icon="❌" label="Absent Today"     value={todayAbsent}                   sub="No check-in"                          cfg={C.red}    delay={120} />
        <Widget icon="🌿" label="On Leave"         value={todayOnLeave}                  sub="Approved leaves"                      cfg={C.amber}  delay={180} />
        <Widget icon="📊" label="Avg. Attendance"  value={avgPct}                        sub={`This month · ${workdays} workdays`}   cfg={C.violet} delay={240} />
      </div>

      {/* ── Charts Row 1: Monthly + Weekly ── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(340px, 1fr))', gap:18, marginBottom:18 }}>
        <ChartCard icon="📈" title="Monthly Attendance Trend" sub="Employees present per day"
          right={<MonthPicker year={year} month={month} onPrev={prevMonth} onNext={nextMonth} />}>
          <MonthlyLine attendance={attendance.filter(a => filteredIds.has(a.employeeId))} employees={filteredEmps} year={year} month={month} />
        </ChartCard>
        <ChartCard icon="📊" title="Weekly Pattern" sub="Average attendance per day of week">
          <WeeklyBar attendance={attendance.filter(a => filteredIds.has(a.employeeId))} employees={filteredEmps} year={year} month={month} />
        </ChartCard>
      </div>

      {/* ── Charts Row 2: Leave trends + Dept donut ── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(340px, 1fr))', gap:18, marginBottom:18 }}>
        <ChartCard icon="🌿" title="Leave & Permission Trends" sub="Weekly breakdown by leave type">
          <LeaveTrends leaveRequests={leaveRequests} permissions={permissions} employees={filteredEmps} year={year} month={month} />
        </ChartCard>
        <ChartCard icon="🏢" title="Department Attendance" sub="Attendance rate by department">
          {deptData.length === 0
            ? <div style={{ textAlign:'center', color:'var(--dim)', padding:'40px 0', fontSize:13 }}>No department data</div>
            : <DeptDonut deptData={deptData} />
          }
        </ChartCard>
      </div>

      {/* ── Top Employees + Heatmap ── */}
      <div style={{ display:'grid', gridTemplateColumns:'1.2fr 1fr', gap:18, marginBottom:18 }}>

        {/* Top employees table */}
        <div style={{ background:'#fff', border:'1.5px solid var(--border)', borderRadius:20, padding:'22px', boxShadow:'0 2px 16px rgba(37,99,235,.06)' }}>
          <SectionHead icon="🏆" title="Top Employees by Attendance" sub={`Ranked by attendance rate · ${MONTHS_SHORT[month]} ${year}`}
            right={
              <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                {[
                  { label:'≥90%', c:'#15803D', bg:'#DCFCE7', bd:'#86EFAC' },
                  { label:'≥75%', c:'#1D4ED8', bg:'#EFF6FF', bd:'#BFDBFE' },
                  { label:'<60%', c:'#B91C1C', bg:'#FEE2E2', bd:'#FCA5A5' },
                ].map(l => (
                  <span key={l.label} style={{ fontSize:10, fontWeight:700, color:l.c, background:l.bg, border:`1px solid ${l.bd}`, borderRadius:99, padding:'2px 8px' }}>{l.label}</span>
                ))}
              </div>
            }
          />
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse' }}>
              <thead><tr>
                {['Employee','Dept','Attendance','Days'].map(h => (
                  <th key={h} style={{ ...TH, textAlign: h==='Employee'?'left':'center' }}>{h}</th>
                ))}
                <th style={{ ...TH, width:40 }}></th>
              </tr></thead>
              <tbody>
                {top5.length === 0
                  ? <tr><td colSpan={5} style={{ textAlign:'center', padding:'32px', color:'var(--dim)', fontSize:13 }}>No data for this period</td></tr>
                  : top5.map((e, i) => <EmpBar key={e.id} emp={e} pct={e.pct} presentDays={e.presentDays} workdays={workdays} delay={i*40} onClick={() => setSelEmp(e.id)} />)
                }
              </tbody>
            </table>
          </div>
          {rest.length > 0 && (
            <div style={{ marginTop:14, display:'flex', justifyContent:'center' }}>
              <button onClick={() => setShowAllModal(true)} style={{
                display:'inline-flex', alignItems:'center', gap:8,
                padding:'9px 20px', borderRadius:12, border:'1.5px solid var(--border)',
                background:'#F8FAFF', color:'#2563EB', fontSize:12.5, fontWeight:700,
                cursor:'pointer', fontFamily:'inherit', transition:'all .17s',
              }}
                onMouseEnter={e => { e.currentTarget.style.background='#EFF6FF'; e.currentTarget.style.borderColor='#BFDBFE' }}
                onMouseLeave={e => { e.currentTarget.style.background='#F8FAFF'; e.currentTarget.style.borderColor='var(--border)' }}
              >
                <span style={{ background:'#2563EB', color:'#fff', borderRadius:99, fontSize:10.5, fontWeight:900, padding:'2px 8px' }}>+{rest.length}</span>
                More Employees
              </button>
            </div>
          )}
        </div>

        {/* Quick Insights panel */}
        <div style={{ background:'#fff', border:'1.5px solid var(--border)', borderRadius:20, padding:'22px', boxShadow:'0 2px 16px rgba(37,99,235,.06)', display:'flex', flexDirection:'column', gap:16 }}>
          <SectionHead icon="💡" title="Quick Insights" sub="Performance highlights" />

          {/* Top performer */}
          {top5[0] && (() => {
            const cfg = pctCfg(top5[0].pct)
            return (
              <div onClick={() => setSelEmp(top5[0].id)} style={{ padding:'14px', borderRadius:14, background:'linear-gradient(135deg,#DCFCE7,#ECFDF5)', border:'1.5px solid #86EFAC', cursor:'pointer', transition:'all .17s' }}
                onMouseEnter={e => e.currentTarget.style.transform='translateY(-2px)'}
                onMouseLeave={e => e.currentTarget.style.transform='none'}>
                <div style={{ fontSize:10, fontWeight:800, color:'#15803D', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:8 }}>🥇 Top Performer</div>
                <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                  <div style={{ width:38, height:38, borderRadius:11, background:`linear-gradient(135deg,${cfg.bar},${cfg.bar}99)`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, fontWeight:800, color:'#fff', flexShrink:0 }}>{top5[0].av}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:700, fontSize:13, color:'var(--text)' }}>{top5[0].name}</div>
                    <div style={{ fontSize:11, color:'var(--dim)' }}>{top5[0].dept}</div>
                  </div>
                  <span style={{ fontSize:20, fontWeight:900, color:'#15803D' }}>{top5[0].pct}%</span>
                </div>
              </div>
            )
          })()}

          {/* Needs attention */}
          <div>
            <div style={{ fontSize:11, fontWeight:700, color:'var(--dim)', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:8 }}>⚠️ Needs Attention {'<'} 70%</div>
            {empAttData.filter(e => e.pct < 70).length === 0
              ? <div style={{ padding:'14px', borderRadius:12, background:'#F0FFF4', border:'1.5px solid #BBF7D0', textAlign:'center' }}>
                  <div style={{ fontSize:22, marginBottom:4 }}>🎉</div>
                  <div style={{ fontWeight:700, fontSize:12, color:'#15803D' }}>All employees above 70%</div>
                </div>
              : empAttData.filter(e => e.pct < 70).slice(0, 4).map(e => (
                <div key={e.id} onClick={() => setSelEmp(e.id)}
                  style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 12px', borderRadius:11, background:'#FEF2F2', border:'1.5px solid #FEE2E2', marginBottom:6, cursor:'pointer', transition:'all .17s' }}
                  onMouseEnter={ev => ev.currentTarget.style.borderColor='#FCA5A5'}
                  onMouseLeave={ev => ev.currentTarget.style.borderColor='#FEE2E2'}>
                  <div style={{ width:32, height:32, borderRadius:9, background:'linear-gradient(135deg,#DC2626,#F87171)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:800, color:'#fff', flexShrink:0 }}>{e.av}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:700, fontSize:12.5, color:'#B91C1C' }}>{e.name}</div>
                    <div style={{ fontSize:10.5, color:'#DC2626', opacity:.8 }}>{e.dept}</div>
                  </div>
                  <span style={{ fontSize:13, fontWeight:900, color:'#B91C1C', background:'#FEE2E2', border:'1px solid #FCA5A5', borderRadius:99, padding:'3px 10px' }}>{e.pct}%</span>
                </div>
              ))
            }
          </div>

          {/* Today snapshot */}
          <div style={{ padding:'14px', borderRadius:14, background:'#F8FAFF', border:'1.5px solid var(--border)' }}>
            <div style={{ fontSize:11, fontWeight:700, color:'var(--dim)', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:10 }}>📸 Today's Snapshot</div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
              {[
                { label:'Present',   v: todayPresent, pct: filteredEmps.length > 0 ? Math.round(todayPresent/filteredEmps.length*100) : 0, dot:'#22C55E', bg:'#DCFCE7', c:'#15803D' },
                { label:'Absent',    v: todayAbsent,  pct: filteredEmps.length > 0 ? Math.round(todayAbsent/filteredEmps.length*100) : 0,  dot:'#EF4444', bg:'#FEE2E2', c:'#B91C1C' },
                { label:'On Leave',  v: todayOnLeave, pct: filteredEmps.length > 0 ? Math.round(todayOnLeave/filteredEmps.length*100) : 0, dot:'#F97316', bg:'#FED7AA', c:'#C2410C' },
                { label:'Permission',v: todayPermission, pct: filteredEmps.length > 0 ? Math.round(todayPermission/filteredEmps.length*100) : 0, dot:'#8B5CF6', bg:'#EDE9FE', c:'#6D28D9' },
              ].map(s => (
                <div key={s.label} style={{ background:s.bg, borderRadius:11, padding:'10px 12px', textAlign:'center' }}>
                  <div style={{ fontSize:20, fontWeight:900, color:s.c }}>{s.v}</div>
                  <div style={{ fontSize:10, fontWeight:800, color:s.c, opacity:.8, marginTop:1 }}>{s.label}</div>
                  <div style={{ fontSize:11, fontWeight:700, color:s.c, marginTop:3 }}>{s.pct}%</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Attendance Heatmap ── */}
      <ChartCard icon="🗓" title="Attendance Heatmap" sub={`${['January','February','March','April','May','June','July','August','September','October','November','December'][month]} ${year} · Hover over any day for details`}
        right={<MonthPicker year={year} month={month} onPrev={prevMonth} onNext={nextMonth} />}
        style={{ marginBottom:18 }}>
        <Heatmap
          attendance={attendance.filter(a => filteredIds.has(a.employeeId))}
          employees={filteredEmps}
          leaveRequests={leaveRequests}
          year={year}
          month={month}
        />
      </ChartCard>

      {/* ── Department Summary Table ── */}
      {deptData.length > 0 && (
        <div style={{ background:'#fff', border:'1.5px solid var(--border)', borderRadius:20, padding:'22px', boxShadow:'0 2px 16px rgba(37,99,235,.06)', marginBottom:18 }}>
          <SectionHead icon="🏢" title="Department Summary" sub="Attendance breakdown per department" />
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse' }}>
              <thead><tr>
                {['Department','Employees','Attendance Rate','Status'].map(h => (
                  <th key={h} style={{ ...TH, textAlign: h==='Department'?'left':'center' }}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {deptData.map((d, i) => <DeptRow key={d.dept} d={d} i={i} />)}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Modals ── */}
      {showAllModal && (
        <AllEmpsModal emps={empAttData} workdays={workdays} onClose={() => setShowAllModal(false)} />
      )}
      {selEmp && selEmpData && (
        <EmpDetailModal
          emp={selEmpData}
          attendance={attendance}
          leaveRequests={leaveRequests}
          permissions={permissions}
          workdays={workdays}
          onClose={() => setSelEmp(null)}
        />
      )}

      <style>{`
        @keyframes rowIn { from { opacity:0; transform:translateY(7px); } to { opacity:1; transform:none; } }
        @keyframes modalIn { from { opacity:0; transform:scale(.94) translateY(10px); } to { opacity:1; transform:none; } }
      `}</style>
    </div>
  )
}
