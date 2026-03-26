import { useState, useEffect, useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import { DEPT_TREE } from '../../data/mockData'

function fmtDate(d) {
  if (!d) return '—'
  const [y, m, day] = d.split('-')
  return `${day}-${m}-${y}`
}
function initials(name = '') {
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
}

function SummaryCard({ icon, label, value, color, bg, border, gradFrom, gradTo, delay = 0 }) {
  const [vis, setVis] = useState(false)
  useEffect(() => { const t = setTimeout(() => setVis(true), delay); return () => clearTimeout(t) }, [delay])
  return (
    <div
      style={{
        background: `linear-gradient(145deg,#fff 50%,${gradTo||bg} 100%)`,
        border: `1.5px solid ${border}`,
        borderRadius: 18, padding: '20px 22px',
        position: 'relative', overflow: 'hidden',
        opacity: vis ? 1 : 0, transform: vis ? 'none' : 'translateY(16px)',
        transition: 'opacity 0.4s ease,transform 0.4s ease,box-shadow 0.2s',
        cursor: 'default', boxShadow: `0 2px 10px ${color}14`,
      }}
      onMouseEnter={e => { e.currentTarget.style.transform='translateY(-4px)'; e.currentTarget.style.boxShadow=`0 14px 36px ${color}28` }}
      onMouseLeave={e => { e.currentTarget.style.transform='none'; e.currentTarget.style.boxShadow=`0 2px 10px ${color}14` }}
    >
      <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:`linear-gradient(90deg,${gradFrom||color},${gradTo||color})`,borderRadius:'18px 18px 0 0'}} />
      <div style={{position:'absolute',top:-28,right:-28,width:100,height:100,borderRadius:'50%',background:`${color}10`,pointerEvents:'none'}} />
      <div style={{position:'absolute',top:18,right:20,width:40,height:40,borderRadius:12,background:bg,display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,border:`1.5px solid ${border}`,boxShadow:`0 2px 8px ${color}20`}}>{icon}</div>
      <div style={{fontSize:10,fontWeight:800,color,textTransform:'uppercase',letterSpacing:'0.09em',marginBottom:8,opacity:0.85}}>{label}</div>
      <div className="widget-number" style={{fontSize:38,fontWeight:900,color,lineHeight:1,letterSpacing:'-0.03em'}}>{value}</div>
    </div>
  )
}

function StatusBadge({ status }) {
  const map = {
    approved: { cls:'badge-approved', label:'Approved' },
    rejected: { cls:'badge-rejected', label:'Rejected' },
    pending:  { cls:'badge-pending',  label:'Pending'  },
  }
  const c = map[status] || map.pending
  return <span className={c.cls} style={{fontSize:10.5,fontWeight:800}}><span className="badge-dot"/>{c.label}</span>
}

function ActionBtns({ onAccept, onReject, status }) {
  const [anim, setAnim] = useState(null)
  const fire = (type, fn) => { setAnim(type); fn(); setTimeout(() => setAnim(null), 600) }
  if (status !== 'pending') return (
    <span style={{
      fontSize:11, color:'var(--dim)', fontStyle:'italic', fontWeight:500,
      display:'inline-flex', alignItems:'center', gap:5,
    }}>
      <span style={{width:6,height:6,borderRadius:'50%',background:'#CBD5E1',flexShrink:0}}/>
      Resolved
    </span>
  )
  return (
    <div style={{display:'flex', gap:7, alignItems:'center'}}>
      <button className="act-btn act-accept"
        onClick={() => fire('accept', onAccept)}
        style={{transform:anim==='accept'?'scale(0.90)':'scale(1)', transition:'transform 0.12s ease'}}>
        <svg width="9" height="9" viewBox="0 0 14 14" fill="none"><path d="M2 7.5L5.5 11L12 3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
        Accept
      </button>
      <button className="act-btn act-reject"
        onClick={() => fire('reject', onReject)}
        style={{transform:anim==='reject'?'scale(0.90)':'scale(1)', transition:'transform 0.12s ease'}}>
        <svg width="9" height="9" viewBox="0 0 14 14" fill="none"><path d="M2 2L12 12M12 2L2 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/></svg>
        Reject
      </button>
    </div>
  )
}

function TabBar({ tab, setTab, counts, accent }) {
  const TABS = [
    { key:'all',      label:'All',      count:counts.all,      dot:'#94A3B8' },
    { key:'pending',  label:'Pending',  count:counts.pending,  dot:'#F59E0B' },
    { key:'approved', label:'Approved', count:counts.approved, dot:'#10B981' },
    { key:'rejected', label:'Rejected', count:counts.rejected, dot:'#EF4444' },
  ]
  return (
    <div style={{display:'flex',gap:2,padding:'8px 16px',borderBottom:'1px solid var(--border)',background:'#FAFCFF'}}>
      {TABS.map(t => (
        <button key={t.key} onClick={() => setTab(t.key)} style={{
          flex:1,display:'inline-flex',alignItems:'center',justifyContent:'center',gap:6,
          padding:'7px 10px',borderRadius:9,fontSize:11.5,fontWeight:700,
          cursor:'pointer',fontFamily:'inherit',border:'none',
          background:tab===t.key?'#fff':'transparent',
          color:tab===t.key?'var(--text)':'var(--dim)',
          boxShadow:tab===t.key?'0 1px 5px rgba(37,99,235,0.10),0 0 0 1.5px var(--border)':'none',
          transition:'all 0.15s ease',
        }}>
          <span style={{width:7,height:7,borderRadius:'50%',background:t.dot,flexShrink:0}}/>
          {t.label}
          <span style={{background:tab===t.key?`${accent}18`:'var(--bg3)',color:tab===t.key?accent:'var(--dim)',borderRadius:999,padding:'1px 7px',fontSize:10,fontWeight:900}}>{t.count}</span>
        </button>
      ))}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────
// COLUMN SYSTEM
// Key rule: NO padding on the grid container — all spacing lives inside
// each cell so header labels and data cells occupy exactly the same box.
//
// Columns: Employee | Dept | Type | Dates | Description | Status | Actions
// ─────────────────────────────────────────────────────────────────────
const COLS = 'minmax(200px,1.8fr) 118px 130px 136px minmax(150px,1fr) 120px 176px'

// Alignment per column — used identically in header + rows
const COL_JUSTIFY = [
  'flex-start', // 0 Employee
  'center',     // 1 Dept
  'center',     // 2 Type
  'center',     // 3 Dates
  'flex-start', // 4 Description
  'center',     // 5 Status
  'center',     // 6 Actions
]

// Horizontal padding shared by every cell (header + row)
// First column: 24px left (page indent), 14px right
// Middle cols : 10px each side
// Last column : 14px left, 24px right
const COL_PL = [24, 10, 10, 10, 10, 10, 14]
const COL_PR = [14, 10, 10, 10, 10, 10, 24]

// ── Shared date helpers ───────────────────────────────────────────────
const MO = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
function fmtShort(d) {
  if (!d) return '—'
  const [y, m, day] = d.split('-')
  return `${day}-${m}-${y.slice(2)}`
}
function dateRange(from, to) {
  if (!from) return '—'
  if (from === to) return fmtShort(from)
  const [, fm, fd] = from.split('-')
  const [, tm, td] = to.split('-')
  return fm === tm
    ? `${fd}–${td} ${MO[+tm-1]}`
    : `${fd} ${MO[+fm-1]}–${td} ${MO[+tm-1]}`
}

// ── TABLE HEADER ──────────────────────────────────────────────────────
function TableHeader({ isSick, isLeave }) {
  const labels = isLeave
    ? ['Employee', 'Department', 'Leave Type', 'Dates', 'Description', 'Status', 'Actions']
    : ['Employee', 'Department', 'Perm. Type', 'Date & Time', 'Reason', 'Status', 'Actions']

  const bg = isSick
    ? 'linear-gradient(135deg,#7F1D1D 0%,#B91C1C 55%,#DC2626 100%)'
    : isLeave
      ? 'linear-gradient(135deg,#1E3A8A 0%,#1D4ED8 55%,#2563EB 100%)'
      : 'linear-gradient(135deg,#164E63 0%,#0E7490 55%,#0891B2 100%)'

  return (
    <div style={{display:'grid', gridTemplateColumns:COLS}}>
      {labels.map((label, i) => (
        <div key={label} style={{
          display:'flex',
          alignItems:'center',
          justifyContent: COL_JUSTIFY[i],
          paddingLeft: COL_PL[i],
          paddingRight: COL_PR[i],
          paddingTop: 11,
          paddingBottom: 11,
          background: bg,
          fontSize: 10.5,
          fontWeight: 800,
          color: 'rgba(255,255,255,0.90)',
          textTransform: 'uppercase',
          letterSpacing: '0.075em',
          whiteSpace: 'nowrap',
          borderBottom: '1px solid rgba(0,0,0,0.10)',
        }}>{label}</div>
      ))}
    </div>
  )
}

// ── TABLE ROW ─────────────────────────────────────────────────────────
function TableRow({ r, onApprove, onReject, isSick, isLeave, idx }) {
  const [hov, setHov] = useState(false)
  const emp = r._emp || {}

  const avGrad = r.status === 'approved'
    ? 'linear-gradient(135deg,#059669,#34D399)'
    : r.status === 'rejected'
      ? 'linear-gradient(135deg,#DC2626,#F87171)'
      : isSick   ? 'linear-gradient(135deg,#DC2626,#F97316)'
      : isLeave  ? 'linear-gradient(135deg,#2563EB,#60A5FA)'
                 : 'linear-gradient(135deg,#0891B2,#22D3EE)'

  const hoverBg     = isSick ? '#FFF5F5' : isLeave ? '#F0F4FF' : '#ECFEFF'
  const hoverLine   = isSick ? '#DC2626' : isLeave ? '#2563EB' : '#0891B2'
  const stripeBg    = idx % 2 === 0 ? '#ffffff'
    : isSick ? '#FFFBFB' : isLeave ? '#FAFBFF' : '#F8FEFF'

  // Type pill theme
  const typeBg     = isSick ? '#FEE2E2' : isLeave ? '#EDE9FE' : '#CFFAFE'
  const typeColor  = isSick ? '#991B1B' : isLeave ? '#5B21B6' : '#164E63'
  const typeBorder = isSick ? '#FCA5A5' : isLeave ? '#C4B5FD' : '#A5F3FC'
  const typeEmoji  = isSick ? '🤒' : isLeave ? '🌴' : '⏱'

  // Vertical padding for every cell row — 18px top/bottom
  const VP = '18px'

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'grid',
        gridTemplateColumns: COLS,
        borderBottom: '1px solid var(--border)',
        background: hov ? hoverBg : stripeBg,
        boxShadow: hov ? `inset 3px 0 0 ${hoverLine}` : 'none',
        transition: 'background 0.16s ease, box-shadow 0.16s ease',
        animation: `rowFadeIn 0.28s ease ${idx * 32}ms both`,
      }}
    >
      {/* ── 0  Employee ── */}
      <div style={{
        display:'flex', alignItems:'center', gap:12, minWidth:0,
        paddingLeft:COL_PL[0], paddingRight:COL_PR[0],
        paddingTop:VP, paddingBottom:VP,
      }}>
        <div style={{
          width:38, height:38, borderRadius:11, flexShrink:0,
          background:avGrad,
          display:'flex', alignItems:'center', justifyContent:'center',
          fontSize:12.5, fontWeight:800, color:'#fff',
          boxShadow:`0 2px 8px ${isSick?'rgba(220,38,38,0.28)':'rgba(37,99,235,0.20)'}`,
        }}>{initials(r.employee)}</div>
        <div style={{minWidth:0, display:'flex', flexDirection:'column', gap:1}}>
          <span style={{
            fontWeight:700, fontSize:13, color:'var(--text)',
            whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', lineHeight:1.25,
          }}>{r.employee}</span>
          <span style={{
            fontSize:11, color:'var(--dim)', fontWeight:500,
            whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis',
          }}>{emp.role||'—'}</span>
          {(emp.email||r.email) && (
            <span style={{
              fontSize:10.5, color:'#2563EB', fontWeight:600,
              whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', marginTop:1,
            }}>{emp.email||r.email}</span>
          )}
        </div>
      </div>

      {/* ── 1  Department ── */}
      <div style={{
        display:'flex', alignItems:'center', justifyContent:COL_JUSTIFY[1],
        paddingLeft:COL_PL[1], paddingRight:COL_PR[1],
        paddingTop:VP, paddingBottom:VP,
      }}>
        <span style={{
          background:'#EFF6FF', color:'#1D4ED8',
          border:'1.5px solid #BFDBFE',
          borderRadius:8, padding:'5px 12px',
          fontSize:11, fontWeight:700, whiteSpace:'nowrap',
        }}>{emp.dept||'—'}</span>
      </div>

      {/* ── 2  Leave / Perm Type ── */}
      <div style={{
        display:'flex', alignItems:'center', justifyContent:COL_JUSTIFY[2],
        paddingLeft:COL_PL[2], paddingRight:COL_PR[2],
        paddingTop:VP, paddingBottom:VP,
      }}>
        <span style={{
          display:'inline-flex', alignItems:'center', gap:5,
          background:typeBg, color:typeColor,
          border:`1.5px solid ${typeBorder}`,
          borderRadius:8, padding:'5px 12px',
          fontSize:11, fontWeight:700, whiteSpace:'nowrap',
        }}>
          {typeEmoji} {r.type||(isLeave?'Leave':'Permission')}
        </span>
      </div>

      {/* ── 3  Dates ── */}
      <div style={{
        display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:5,
        paddingLeft:COL_PL[3], paddingRight:COL_PR[3],
        paddingTop:VP, paddingBottom:VP,
      }}>
        <span style={{
          fontSize:12, fontWeight:700, color:'var(--text)',
          fontFamily:"'JetBrains Mono','Courier New',monospace",
          whiteSpace:'nowrap',
        }}>
          {isLeave ? dateRange(r.from, r.to) : fmtShort(r.date)}
        </span>
        {isLeave && r.days > 1 && (
          <span style={{
            background:'#EEF2FF', color:'#4338CA',
            border:'1.5px solid #C7D2FE',
            borderRadius:20, padding:'2px 10px',
            fontSize:10, fontWeight:800, whiteSpace:'nowrap',
          }}>{r.days} days</span>
        )}
        {!isLeave && r.from && (
          <span style={{
            fontSize:10, color:'var(--dim)',
            fontFamily:"'JetBrains Mono','Courier New',monospace",
          }}>{r.from}–{r.to} · {r.hours}h</span>
        )}
      </div>

      {/* ── 4  Description ── */}
      <div style={{
        display:'flex', alignItems:'center', minWidth:0,
        paddingLeft:COL_PL[4], paddingRight:COL_PR[4],
        paddingTop:VP, paddingBottom:VP,
      }}>
        {r.reason
          ? <span title={r.reason} style={{
              fontSize:12, color:'var(--muted)', lineHeight:1.55,
              overflow:'hidden', display:'-webkit-box',
              WebkitLineClamp:2, WebkitBoxOrient:'vertical',
            }}>{r.reason}</span>
          : <span style={{fontSize:11,color:'var(--bg4)',fontStyle:'italic'}}>—</span>
        }
      </div>

      {/* ── 5  Status ── */}
      <div style={{
        display:'flex', alignItems:'center', justifyContent:COL_JUSTIFY[5],
        paddingLeft:COL_PL[5], paddingRight:COL_PR[5],
        paddingTop:VP, paddingBottom:VP,
      }}>
        <StatusBadge status={r.status}/>
      </div>

      {/* ── 6  Actions ── */}
      <div style={{
        display:'flex', alignItems:'center', justifyContent:COL_JUSTIFY[6],
        paddingLeft:COL_PL[6], paddingRight:COL_PR[6],
        paddingTop:VP, paddingBottom:VP,
      }}>
        <ActionBtns onAccept={() => onApprove(r.id)} onReject={() => onReject(r.id)} status={r.status}/>
      </div>
    </div>
  )
}

// ── Module Card ───────────────────────────────────────────────────────
function LeaveModule({ title, icon, accent, headerGrad, items, onApprove, onReject, isLeave, isSick }) {
  const [tab, setTab] = useState('all')
  const counts = {
    all:      items.length,
    pending:  items.filter(r => r.status==='pending').length,
    approved: items.filter(r => r.status==='approved').length,
    rejected: items.filter(r => r.status==='rejected').length,
  }
  const visible = tab==='all' ? items : items.filter(r => r.status===tab)

  return (
    <div style={{borderRadius:20,overflow:'hidden',border:'1.5px solid var(--border)',boxShadow:'0 4px 24px rgba(37,99,235,0.07)',marginBottom:24,background:'#fff'}}>
      {/* Gradient header band */}
      <div style={{padding:'16px 22px',background:headerGrad,display:'flex',alignItems:'center',gap:12}}>
        <div style={{width:44,height:44,borderRadius:13,background:'rgba(255,255,255,0.22)',backdropFilter:'blur(8px)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:22,flexShrink:0,boxShadow:'0 2px 8px rgba(0,0,0,0.12)'}}>{icon}</div>
        <div style={{flex:1}}>
          <div style={{fontSize:16,fontWeight:800,color:'#fff'}}>{title}</div>
          <div style={{fontSize:11.5,color:'rgba(255,255,255,0.72)',marginTop:2}}>{counts.all} total · {counts.pending} pending</div>
        </div>
        <div style={{display:'flex',gap:7}}>
          {[
            {label:'Pending', v:counts.pending,  bg:'rgba(251,191,36,0.28)'},
            {label:'Approved',v:counts.approved, bg:'rgba(52,211,153,0.28)'},
            {label:'Rejected',v:counts.rejected, bg:'rgba(248,113,113,0.28)'},
          ].map(c => (
            <div key={c.label} style={{background:c.bg,backdropFilter:'blur(6px)',border:'1px solid rgba(255,255,255,0.3)',borderRadius:10,padding:'5px 13px',display:'flex',flexDirection:'column',alignItems:'center',minWidth:52}}>
              <span style={{fontSize:16,fontWeight:900,color:'#fff',lineHeight:1}}>{c.v}</span>
              <span style={{fontSize:9,color:'rgba(255,255,255,0.75)',fontWeight:700,textTransform:'uppercase',letterSpacing:'0.05em',marginTop:2}}>{c.label}</span>
            </div>
          ))}
        </div>
      </div>

      <TabBar tab={tab} setTab={setTab} counts={counts} accent={accent}/>

      {/* Column headers — always rendered when rows exist */}
      {visible.length > 0 && <TableHeader isSick={isSick} isLeave={isLeave}/>}

      {visible.length === 0 ? (
        <div style={{padding:'52px 24px',display:'flex',flexDirection:'column',alignItems:'center',gap:10}}>
          <div style={{width:56,height:56,borderRadius:16,background:'var(--bg3)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:26}}>{tab==='pending'?'⏳':tab==='approved'?'✓':tab==='rejected'?'✕':'📋'}</div>
          <div style={{fontWeight:700,fontSize:14,color:'var(--muted)'}}>No requests found</div>
          <div style={{fontSize:12,color:'var(--dim)'}}>{tab==='all'?'No requests submitted yet':`No ${tab} requests`}</div>
        </div>
      ) : visible.map((r,i) => (
        <TableRow key={r.id} r={r} onApprove={onApprove} onReject={onReject} isSick={isSick} isLeave={isLeave} idx={i}/>
      ))}
    </div>
  )
}

// ── Filter Bar ────────────────────────────────────────────────────────
function FilterBar({ filters, setFilters }) {
  const depts      = ['All', ...Object.keys(DEPT_TREE)]
  const leaveTypes = ['All','Sick Leave','Casual Leave','Emergency Leave','Maternity Leave','Paternity Leave','Permission']
  const statuses   = ['All','pending','approved','rejected']
  const hasFilter  = filters.dept !== 'All' || filters.type !== 'All' || filters.status !== 'All'
  return (
    <div style={{display:'flex',gap:10,flexWrap:'wrap',alignItems:'center',padding:'12px 16px',background:'#fff',borderRadius:14,border:'1.5px solid var(--border)',boxShadow:'0 2px 8px rgba(37,99,235,0.06)',marginBottom:24}}>
      <span style={{fontSize:12,fontWeight:700,color:'var(--dim)'}}>🔍 Filter</span>
      {[
        {label:'Department', key:'dept',   opts:depts,      after:{}},
        {label:'Type',       key:'type',   opts:leaveTypes, after:{}},
        {label:'Status',     key:'status', opts:statuses,   after:{}},
      ].map(f => (
        <select key={f.key} value={filters[f.key]}
          onChange={e => setFilters(prev => ({...prev,[f.key]:e.target.value,...f.after}))}
          style={{padding:'7px 12px',borderRadius:9,border:'1.5px solid var(--border)',fontSize:11.5,fontWeight:600,color:'var(--text)',background:'#fff',fontFamily:'inherit',cursor:'pointer',outline:'none'}}
        >
          {f.opts.map(o => <option key={o} value={o}>{o==='All'?`All ${f.label}s`:o.charAt(0).toUpperCase()+o.slice(1)}</option>)}
        </select>
      ))}
      {hasFilter && (
        <button onClick={() => setFilters({dept:'All',type:'All',status:'All'})}
          style={{padding:'7px 13px',borderRadius:9,border:'1.5px solid #FECACA',background:'#FEE2E2',fontSize:11.5,fontWeight:700,color:'#DC2626',cursor:'pointer',fontFamily:'inherit',transition:'all 0.15s'}}
          onMouseEnter={e=>{e.currentTarget.style.background='#DC2626';e.currentTarget.style.color='#fff'}}
          onMouseLeave={e=>{e.currentTarget.style.background='#FEE2E2';e.currentTarget.style.color='#DC2626'}}
        >✕ Clear</button>
      )}
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────
export default function AdminLeaves() {
  const { employees, leaveRequests, permissions, approveLeave, rejectLeave, approvePerm, rejectPerm } = useApp()
  const [filters, setFilters] = useState({dept:'All',type:'All',status:'All'})

  const enrich = r => ({...r, _emp: employees.find(e => e.name===r.employee)||{}})

  const applyFilter = (items, isPerm=false) => items.filter(r => {
    const emp = employees.find(e => e.name===r.employee)||{}
    if (filters.dept   !=='All' && emp.dept  !==filters.dept)   return false
    if (filters.status !=='All' && r.status  !==filters.status) return false
    if (filters.type !== 'All') {
      if (isPerm  && filters.type!=='Permission') return false
      if (!isPerm && filters.type==='Permission') return false
      if (!isPerm && filters.type!=='All' && r.type!==filters.type) return false
    }
    return true
  })

  const sickLeave   = useMemo(() => applyFilter(leaveRequests.filter(r=>r.type==='Sick Leave')).map(enrich), [leaveRequests,filters,employees])
  const casualLeave = useMemo(() => applyFilter(leaveRequests.filter(r=>r.type!=='Sick Leave')).map(enrich), [leaveRequests,filters,employees])
  const permList    = useMemo(() => applyFilter(permissions,true).map(enrich), [permissions,filters,employees])

  const allItems      = [...leaveRequests,...permissions]
  const totalPending  = allItems.filter(r=>r.status==='pending').length
  const totalApproved = allItems.filter(r=>r.status==='approved').length
  const totalRejected = allItems.filter(r=>r.status==='rejected').length

  return (
    <div>
      {/* Hero header */}
      <div className="page-hero" style={{marginBottom:22}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:12,position:'relative',zIndex:1}}>
          <div>
            <div className="page-hero-title">📋 Leave & Permission Management</div>
            <div className="page-hero-sub">Review, approve, and track all employee requests</div>
          </div>
          {totalPending > 0 && (
            <div style={{display:'inline-flex',alignItems:'center',gap:8,padding:'8px 16px',borderRadius:12,background:'rgba(251,191,36,0.22)',backdropFilter:'blur(8px)',border:'1px solid rgba(255,255,255,0.28)',fontSize:12.5,color:'#fff',fontWeight:800}}>
              <span style={{width:8,height:8,borderRadius:'50%',background:'#FCD34D',animation:'lv-pulse 1.6s ease-in-out infinite'}}/>
              {totalPending} pending request{totalPending>1?'s':''}
            </div>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:14,marginBottom:24}}>
        <SummaryCard icon="✅" label="Approved Leaves"   value={totalApproved}   color="#059669" bg="#DCFCE7" border="#6EE7B7" gradFrom="#059669" gradTo="#D1FAE5" delay={0}  />
        <SummaryCard icon="⏳" label="Pending Requests"  value={totalPending}    color="#D97706" bg="#FEF3C7" border="#FCD34D" gradFrom="#D97706" gradTo="#FEF3C7" delay={60} />
        <SummaryCard icon="📋" label="Total Requests"    value={allItems.length} color="#2563EB" bg="#EFF6FF" border="#BFDBFE" gradFrom="#2563EB" gradTo="#DBEAFE" delay={120}/>
        <SummaryCard icon="✕"  label="Rejected Requests" value={totalRejected}  color="#DC2626" bg="#FEE2E2" border="#FCA5A5" gradFrom="#DC2626" gradTo="#FEE2E2" delay={180}/>
      </div>

      <FilterBar filters={filters} setFilters={setFilters}/>

      <LeaveModule title="Sick Leave" icon="🤒" accent="#DC2626" headerGrad="linear-gradient(135deg,#7F1D1D 0%,#DC2626 55%,#F87171 100%)" items={sickLeave} onApprove={approveLeave} onReject={rejectLeave} isLeave={true} isSick={true}/>
      <LeaveModule title="Casual Leave" icon="🌴" accent="#2563EB" headerGrad="linear-gradient(135deg,#1D4ED8 0%,#2563EB 55%,#60A5FA 100%)" items={casualLeave} onApprove={approveLeave} onReject={rejectLeave} isLeave={true} isSick={false}/>
      <LeaveModule title="Permission Requests" icon="⏱" accent="#0891B2" headerGrad="linear-gradient(135deg,#0E7490 0%,#0891B2 55%,#22D3EE 100%)" items={permList} onApprove={approvePerm} onReject={rejectPerm} isLeave={false} isSick={false}/>

      <style>{`
        @keyframes lv-pulse { 0%,100%{opacity:1;transform:scale(1);} 50%{opacity:0.4;transform:scale(1.5);} }
        @keyframes rowFadeIn { from{opacity:0;transform:translateX(-6px);} to{opacity:1;transform:none;} }
      `}</style>
    </div>
  )
}
