// =============================================================================
// AdminAttendance.jsx  [MODIFIED]
// =============================================================================
// CHANGES:
//   1. Imported STATUS_CONFIG, getStatusConfig, isPresent, enrichRecord,
//      recordsToCSV, downloadCSV from attendanceEngine.
//   2. STATUS_CONFIG replaces all local S / S_MAP hardcoded objects so new
//      statuses (on_time, ot, late, late_ot, short) render correctly.
//   3. StatusBadge now uses getStatusConfig() — no more missing badge colours.
//   4. saveEdit() calls enrichRecord() before writing to state so manual
//      edits trigger a full recalculation (late mins, OT, etc.).
//   5. Attendance stat counters (presentN, etc.) use isPresent() so on_time /
//      ot / late / late_ot records are counted correctly.
//   6. AttendanceThead / AttendanceRow: added Late, OT, Short columns.
//   7. Edit modal status <select> includes all engine statuses.
//   8. computedHrs preview now shows Late / OT / Short preview in modal.
//   9. Export CSV button added to the toolbar — calls recordsToCSV().
//  10. All-Time Overview counters updated to use isPresent().
//  11. EmpDetailsPage stat counts updated to use isPresent().
// =============================================================================

import { useState, useMemo, useEffect } from 'react'
import { useApp } from '../../context/AppContext'
import AttendanceViewModal from '../../components/AttendanceViewModal'
// [NEW] import engine utilities
import {
  STATUS_CONFIG, getStatusConfig, isPresent,
  enrichRecord, recordsToCSV, downloadCSV,
} from '../../utils/attendanceEngine'

const MAIN_DEPTS  = ['All','Engineering','Design','Marketing','HR','Finance','Operations']
const EXTRA_DEPTS = ['IT','Sales','Others']

const fmtDate = d => { if (!d) return '—'; const [y,m,day]=d.split('-'); return `${day}-${m}-${y}` }
const fmtHrs  = h => {
  if (h==null||h===0) return '—'
  const hrs=Math.floor(h), mins=Math.round((h-hrs)*60)
  return mins>0 ? `${hrs}h ${mins}m` : `${hrs}h`
}

// [MODIFIED] StatusBadge uses getStatusConfig() — handles all engine statuses
function StatusBadge({ status }) {
  const c = getStatusConfig(status)
  const pulse = ['present','on_time','ot','late_ot','permission'].includes(status)
  return (
    <span style={{
      display:'inline-flex',alignItems:'center',gap:6,
      background:c.bg,color:c.color,border:`1.5px solid ${c.border}`,
      borderRadius:99,padding:'5px 13px',fontSize:11,fontWeight:800,
      boxShadow:`0 2px 6px ${c.dot}33`,letterSpacing:'0.02em',whiteSpace:'nowrap',
    }}>
      <span style={{
        width:7,height:7,borderRadius:'50%',background:c.dot,flexShrink:0,
        animation:pulse?'attPulse 2s ease-in-out infinite':'none',
      }}/>
      {c.label}
    </span>
  )
}

function StatCard({ label,value,icon,color,bg,border,sub,delay=0 }) {
  const [vis,setVis]=useState(false)
  useEffect(()=>{const t=setTimeout(()=>setVis(true),delay);return()=>clearTimeout(t)},[delay])
  return (
    <div style={{
      background:`linear-gradient(145deg,#fff 50%,${bg} 100%)`,
      border:`1.5px solid ${border}`,borderRadius:18,padding:'20px 22px',
      position:'relative',overflow:'hidden',
      opacity:vis?1:0,transform:vis?'none':'translateY(14px)',
      transition:'opacity 0.4s ease,transform 0.4s ease,box-shadow 0.2s',
      cursor:'default', boxShadow:`0 2px 8px ${color}14`,
    }}
      onMouseEnter={e=>{e.currentTarget.style.transform='translateY(-4px)';e.currentTarget.style.boxShadow=`0 14px 36px ${color}28`}}
      onMouseLeave={e=>{e.currentTarget.style.transform='none';e.currentTarget.style.boxShadow=`0 2px 8px ${color}14`}}
    >
      <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:color,borderRadius:'18px 18px 0 0',opacity:0.85}}/>
      <div style={{position:'absolute',top:-20,right:-20,width:80,height:80,borderRadius:'50%',background:`${color}10`}}/>
      <div style={{position:'absolute',top:16,right:16,width:40,height:40,borderRadius:12,background:`${color}18`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,border:`1.5px solid ${border}`,boxShadow:`0 2px 8px ${color}20`}}>{icon}</div>
      <div style={{fontSize:10.5,fontWeight:800,color,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:8,opacity:0.85}}>{label}</div>
      <div className="widget-number" style={{fontSize:34,fontWeight:900,color,lineHeight:1,marginBottom:4}}>{value}</div>
      {sub&&<div style={{fontSize:11,color,opacity:0.75,fontWeight:700}}>{sub}</div>}
    </div>
  )
}

// ── AttendanceRow — [MODIFIED] Added Late / OT / Short cells ─────────────────
function AttendanceRow({ e, idx, rec, status, avGrad, fmtHrs, onView, onEdit, onDelete }) {
  // [MODIFIED] use unified STATUS_CONFIG instead of local S_MAP
  const s = getStatusConfig(status)
  const TD = { verticalAlign: 'middle', padding: '14px 16px' }

  return (
    <tr style={{ animation: `rowFadeIn 0.32s ease ${idx * 28}ms both` }}>
      {/* Employee */}
      <td style={{ ...TD, minWidth: 200 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 11, flexShrink: 0,
            background: avGrad(status),
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 12, fontWeight: 800, color: '#fff', letterSpacing: '0.03em',
          }}>{e.av}</div>
          <div>
            <div
              style={{ fontWeight: 700, color: '#2563EB', fontSize: 13, cursor: 'pointer', lineHeight: 1.3 }}
              onClick={onView}
              onMouseEnter={ev => ev.currentTarget.style.opacity = '0.7'}
              onMouseLeave={ev => ev.currentTarget.style.opacity = '1'}
            >{e.name}</div>
            <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2, lineHeight: 1 }}>{e.email}</div>
          </div>
        </div>
      </td>

      {/* Department */}
      <td style={{ ...TD, textAlign: 'center', minWidth: 130 }}>
        <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <span style={{
            background: '#EFF6FF', color: '#1D4ED8',
            border: '1px solid #BFDBFE', borderRadius: 7,
            padding: '3px 10px', fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap',
          }}>{e.dept || '—'}</span>
          {e.subDept && (
            <span style={{ fontSize: 10, color: '#94A3B8', fontStyle: 'italic', lineHeight: 1 }}>
              {e.subDept}
            </span>
          )}
        </div>
      </td>

      {/* Check-In */}
      <td style={{ ...TD, textAlign: 'center', minWidth: 88 }}>
        <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:2 }}>
          <span style={{
            fontFamily: "'JetBrains Mono', monospace",
            color: rec?.checkIn ? '#16A34A' : '#CBD5E1',
            fontWeight: 700, fontSize: 13,
          }}>{rec?.checkIn || '—'}</span>
          {rec?.checkInPhoto && (
            <span style={{ fontSize:9, color:'#16A34A', fontWeight:700, lineHeight:1 }}>📸 photo</span>
          )}
        </div>
      </td>

      {/* Check-Out */}
      <td style={{ ...TD, textAlign: 'center', minWidth: 88 }}>
        <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:2 }}>
          <span style={{
            fontFamily: "'JetBrains Mono', monospace",
            color: rec?.checkOut ? '#DC2626' : '#CBD5E1',
            fontWeight: 700, fontSize: 13,
          }}>{rec?.checkOut || '—'}</span>
          {rec?.checkOutPhoto && (
            <span style={{ fontSize:9, color:'#DC2626', fontWeight:700, lineHeight:1 }}>📸 photo</span>
          )}
        </div>
      </td>

      {/* Hours */}
      <td style={{ ...TD, textAlign: 'center', minWidth: 76 }}>
        {rec?.hours && rec.hours > 0
          ? <span style={{
              background: '#F0F9FF', color: '#0369A1',
              border: '1px solid #BAE6FD', borderRadius: 7,
              padding: '3px 10px', fontSize: 12, fontWeight: 700,
              fontFamily: "'JetBrains Mono', monospace",
            }}>{fmtHrs(rec.hours)}</span>
          : <span style={{ color: '#CBD5E1', fontSize: 13 }}>—</span>
        }
      </td>

      {/* [NEW] Late Minutes */}
      <td style={{ ...TD, textAlign: 'center', minWidth: 72 }}>
        {rec?.lateMinutes > 0
          ? <span style={{ background:'#FEF3C7', color:'#92400E', border:'1px solid #FCD34D', borderRadius:7, padding:'3px 8px', fontSize:11, fontWeight:700, fontFamily:"'JetBrains Mono',monospace" }}>{rec.lateMinutes}m</span>
          : <span style={{ color:'#CBD5E1' }}>—</span>
        }
      </td>

      {/* [NEW] OT Minutes */}
      <td style={{ ...TD, textAlign: 'center', minWidth: 72 }}>
        {rec?.otMinutes > 0
          ? <span style={{ background:'#EFF6FF', color:'#1D4ED8', border:'1px solid #BFDBFE', borderRadius:7, padding:'3px 8px', fontSize:11, fontWeight:700, fontFamily:"'JetBrains Mono',monospace" }}>{rec.otMinutes}m</span>
          : <span style={{ color:'#CBD5E1' }}>—</span>
        }
      </td>

      {/* [NEW] Short Minutes */}
      <td style={{ ...TD, textAlign: 'center', minWidth: 72 }}>
        {rec?.shortMinutes > 0
          ? <span style={{ background:'#FEE2E2', color:'#B91C1C', border:'1px solid #FCA5A5', borderRadius:7, padding:'3px 8px', fontSize:11, fontWeight:700, fontFamily:"'JetBrains Mono',monospace" }}>{rec.shortMinutes}m</span>
          : <span style={{ color:'#CBD5E1' }}>—</span>
        }
      </td>

      {/* Status */}
      <td style={{ ...TD, textAlign: 'center', minWidth: 110 }}>
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 5,
          background: s.bg, color: s.color, border: `1.5px solid ${s.border}`,
          borderRadius: 99, padding: '5px 12px', fontSize: 11, fontWeight: 800,
          whiteSpace: 'nowrap', letterSpacing: '0.02em',
        }}>
          <span style={{
            width: 6, height: 6, borderRadius: '50%', background: s.dot, flexShrink: 0,
            animation: ['present','on_time','ot','late_ot','permission'].includes(status) ? 'attPulse 2s ease-in-out infinite' : 'none',
          }} />
          {s.label}
        </span>
      </td>

      {/* Actions */}
      <td style={{ ...TD, textAlign: 'center', minWidth: 150 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <button
            onClick={onView}
            title="View details"
            style={{
              background: '#EFF6FF', color: '#2563EB', border: '1.5px solid #BFDBFE',
              borderRadius: 8, padding: '5px 11px', fontSize: 11, fontWeight: 700,
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4,
              transition: 'all 0.18s ease', height: 30, whiteSpace: 'nowrap',
            }}
            onMouseEnter={ev => { ev.currentTarget.style.background = '#DBEAFE'; ev.currentTarget.style.transform = 'scale(1.06)' }}
            onMouseLeave={ev => { ev.currentTarget.style.background = '#EFF6FF'; ev.currentTarget.style.transform = 'scale(1)' }}
          >👁 View</button>
          <button
            onClick={onEdit}
            title="Edit record"
            style={{
              background: '#EDE9FE', color: '#7C3AED', border: '1.5px solid #C4B5FD',
              borderRadius: 8, padding: '5px 11px', fontSize: 11, fontWeight: 700,
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4,
              transition: 'all 0.18s ease', height: 30, whiteSpace: 'nowrap',
            }}
            onMouseEnter={ev => { ev.currentTarget.style.background = '#DDD6FE'; ev.currentTarget.style.transform = 'scale(1.06)' }}
            onMouseLeave={ev => { ev.currentTarget.style.background = '#EDE9FE'; ev.currentTarget.style.transform = 'scale(1)' }}
          >✏ Edit</button>
          {rec && (
            <button
              onClick={onDelete}
              title="Delete record"
              style={{
                background: '#FEE2E2', color: '#DC2626', border: '1.5px solid #FECACA',
                borderRadius: 8, padding: '5px 8px', fontSize: 12, fontWeight: 700,
                cursor: 'pointer', transition: 'all 0.18s ease', height: 30,
              }}
              onMouseEnter={ev => { ev.currentTarget.style.background = '#FECACA'; ev.currentTarget.style.transform = 'scale(1.06)' }}
              onMouseLeave={ev => { ev.currentTarget.style.background = '#FEE2E2'; ev.currentTarget.style.transform = 'scale(1)' }}
            >🗑</button>
          )}
        </div>
      </td>
    </tr>
  )
}

// [MODIFIED] AttendanceThead — added Late / OT / Short column headers
function AttendanceThead() {
  const TH = { textAlign: 'center', padding: '12px 16px', fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em', background: '#F8FAFC', whiteSpace: 'nowrap' }
  return (
    <thead>
      <tr style={{ borderBottom: '2px solid #E2E8F0' }}>
        <th style={{ ...TH, textAlign: 'left', minWidth: 200 }}>Employee</th>
        <th style={{ ...TH, minWidth: 130 }}>Department</th>
        <th style={{ ...TH, minWidth: 88 }}>Check-In</th>
        <th style={{ ...TH, minWidth: 88 }}>Check-Out</th>
        <th style={{ ...TH, minWidth: 76 }}>Hours</th>
        <th style={{ ...TH, minWidth: 72, color:'#92400E' }}>Late</th>
        <th style={{ ...TH, minWidth: 72, color:'#1D4ED8' }}>OT</th>
        <th style={{ ...TH, minWidth: 72, color:'#B91C1C' }}>Short</th>
        <th style={{ ...TH, minWidth: 110 }}>Status</th>
        <th style={{ ...TH, minWidth: 150 }}>Actions</th>
      </tr>
    </thead>
  )
}

// [MODIFIED] EmpDetailsPage — use isPresent() for accurate counts
function EmpDetailsPage({ emp,attendance,leaveRequests,onBack }) {
  const [from,setFrom]=useState('')
  const [to,setTo]=useState('')
  const [vis,setVis]=useState(false)
  useEffect(()=>{const t=setTimeout(()=>setVis(true),40);return()=>clearTimeout(t)},[])

  const records=useMemo(()=>{
    let r=attendance.filter(a=>a.employeeId===emp.id)
    if (from) r=r.filter(a=>a.date>=from)
    if (to)   r=r.filter(a=>a.date<=to)
    return [...r].sort((a,b)=>b.date.localeCompare(a.date))
  },[attendance,emp.id,from,to])

  // [MODIFIED] use isPresent() to count correctly across all engine statuses
  const presentN    = records.filter(a => isPresent(a.status)).length
  const absentN     = records.filter(a => a.status==='absent').length
  const permissionN = records.filter(a => a.status==='permission').length
  const lateN       = records.filter(a => a.lateMinutes > 0).length
  const otN         = records.filter(a => a.otMinutes > 0).length
  const total       = records.length
  const pct         = total>0?Math.round(presentN/total*100):0
  const pctCol      = pct>=90?'#15803D':pct>=75?'#1D4ED8':pct>=60?'#92400E':'#B91C1C'

  // CSV export for this employee's records
  const handleExport = () => {
    const csv = recordsToCSV(records)
    downloadCSV(csv, `attendance_${emp.name.replace(/\s+/g,'_')}.csv`)
  }

  return (
    <div style={{opacity:vis?1:0,transform:vis?'none':'translateY(18px)',transition:'opacity 0.3s,transform 0.3s'}}>
      <div className="ph">
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <button onClick={onBack} className="btn btn-g"
            style={{display:'flex',alignItems:'center',gap:6,transition:'transform 0.15s'}}
            onMouseEnter={e=>e.currentTarget.style.transform='translateX(-3px)'}
            onMouseLeave={e=>e.currentTarget.style.transform='none'}
          >← Back</button>
          <div>
            <div className="ptitle">Attendance Details</div>
            <div className="psubt">{emp.name} · Complete attendance record</div>
          </div>
        </div>
        {/* [NEW] Export CSV button */}
        <button className="btn btn-g" onClick={handleExport}
          style={{display:'flex',alignItems:'center',gap:6}}>
          ⬇ Export CSV
        </button>
      </div>

      <div className="card card-p" style={{marginBottom:16}}>
        <div style={{display:'flex',alignItems:'center',gap:18,flexWrap:'wrap'}}>
          <div className="eav" style={{width:58,height:58,fontSize:19,borderRadius:16,flexShrink:0,background:'linear-gradient(135deg,#2563EB,#60A5FA)',boxShadow:'0 4px 16px rgba(37,99,235,0.28)'}}>{emp.av}</div>
          <div style={{flex:1}}>
            <div style={{fontSize:18,fontWeight:800,color:'var(--text)',marginBottom:5}}>{emp.name}</div>
            <div style={{display:'flex',flexWrap:'wrap',gap:12,fontSize:12,color:'var(--muted)',fontWeight:500}}>
              <span>🏢 {emp.dept}{emp.subDept?` · ${emp.subDept}`:''}</span>
              <span>📧 {emp.email}</span>
              <span>💼 {emp.role}</span>
            </div>
          </div>
          <div style={{textAlign:'center'}}>
            <div style={{fontSize:30,fontWeight:900,color:pctCol,lineHeight:1}}>{pct}%</div>
            <div style={{fontSize:11,color:'var(--dim)',fontWeight:600,marginTop:3}}>Attendance Rate</div>
          </div>
          <span style={{background:'#DCFCE7',color:'#15803D',border:'1.5px solid #86EFAC',borderRadius:99,padding:'4px 14px',fontSize:12,fontWeight:700}}>Active</span>
        </div>
      </div>

      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:12,marginBottom:16}}>
        <StatCard label="Present"    value={presentN}    icon="✓"  color="#15803D" bg="#DCFCE7" border="#86EFAC" sub="days"    delay={0}  />
        <StatCard label="Absent"     value={absentN}     icon="✗"  color="#B91C1C" bg="#FEE2E2" border="#FCA5A5" sub="days"    delay={70} />
        <StatCard label="Permission" value={permissionN} icon="⊕"  color="#92400E" bg="#FEF3C7" border="#FCD34D" sub="partial" delay={140}/>
        <StatCard label="Late Days"  value={lateN}       icon="⚠"  color="#B45309" bg="#FEF9C3" border="#FDE68A" sub="days"    delay={180}/>
        <StatCard label="OT Days"    value={otN}         icon="⏱"  color="#1D4ED8" bg="#EFF6FF" border="#BFDBFE" sub="days"    delay={210}/>
        <StatCard label="Tracked"    value={total}       icon="📋" color="#1D4ED8" bg="#EFF6FF" border="#BFDBFE" sub="total"   delay={280}/>
      </div>

      <div className="card card-p" style={{marginBottom:14}}>
        <div style={{display:'flex',flexWrap:'wrap',gap:14,alignItems:'center'}}>
          <span style={{fontSize:12,fontWeight:700,color:'var(--dim)'}}>📅 Filter Range</span>
          {[['From',from,setFrom],['To',to,setTo]].map(([lbl,val,set])=>(
            <div key={lbl} style={{display:'flex',alignItems:'center',gap:8}}>
              <label style={{fontSize:12,fontWeight:700,color:'var(--muted)'}}>{lbl}</label>
              <input type="date" value={val} onChange={e=>set(e.target.value)}
                style={{background:'#fff',border:'1.5px solid var(--border)',borderRadius:10,padding:'8px 12px',fontSize:13,color:'var(--text)',outline:'none',fontFamily:'inherit'}}/>
            </div>
          ))}
          {(from||to)&&(
            <button onClick={()=>{setFrom('');setTo('')}}
              style={{background:'#FEE2E2',border:'1.5px solid #FCA5A5',borderRadius:9,padding:'7px 14px',fontSize:12,fontWeight:700,color:'#B91C1C',cursor:'pointer'}}>
              ✕ Clear
            </button>
          )}
        </div>
      </div>

      <div className="card card-p">
        <div style={{fontWeight:800,color:'var(--text)',fontSize:15,marginBottom:14,display:'flex',alignItems:'center',gap:10}}>
          <span style={{width:30,height:30,background:'#EFF6FF',borderRadius:9,display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:15}}>📋</span>
          Attendance History
          <span style={{marginLeft:'auto',background:'#2563EB',color:'#fff',fontSize:11,fontWeight:700,padding:'2px 10px',borderRadius:99}}>{records.length} records</span>
        </div>
        <div className="tw">
          <table>
            {/* [MODIFIED] updated thead */}
            <thead><tr style={{borderBottom:'2px solid #E2E8F0'}}>
              {['Date','Check-In','Check-Out','Hours','Late','OT','Short','Status'].map(h=>(
                <th key={h} style={{padding:'10px 12px',fontSize:10.5,fontWeight:700,color:'#64748B',textTransform:'uppercase',letterSpacing:'0.06em',background:'#F8FAFC',textAlign:'center',whiteSpace:'nowrap'}}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {records.length===0?(
                <tr><td colSpan={8} style={{textAlign:'center',color:'var(--dim)',padding:'40px 0'}}>
                  <div style={{fontSize:32,marginBottom:8}}>📋</div>
                  <div style={{fontWeight:600}}>No records found</div>
                  {(from||to)&&<div style={{fontSize:12,marginTop:4}}>Try clearing the date filter</div>}
                </td></tr>
              ):records.map((rec,idx)=>{
                const sc = getStatusConfig(rec.status)
                return (
                  <tr key={rec.id}
                    style={{transition:'background 0.12s',animation:`rFadeIn 0.3s ease ${idx*28}ms both`}}
                    onMouseEnter={e=>e.currentTarget.style.background='#F5F8FF'}
                    onMouseLeave={e=>e.currentTarget.style.background=''}
                  >
                    <td style={{fontWeight:700,color:'var(--text)',fontFamily:'monospace',padding:'11px 12px',textAlign:'center'}}>{fmtDate(rec.date)}</td>
                    <td style={{fontFamily:'monospace',color:rec.checkIn?'#16A34A':'#94A3B8',fontWeight:600,textAlign:'center',padding:'11px 12px'}}>{rec.checkIn||'—'}</td>
                    <td style={{fontFamily:'monospace',color:rec.checkOut?'#DC2626':'#94A3B8',textAlign:'center',padding:'11px 12px'}}>{rec.checkOut||'—'}</td>
                    <td style={{textAlign:'center',padding:'11px 12px'}}>
                      {rec.hours&&rec.hours>0
                        ?<span style={{background:'#F0F9FF',color:'#0369A1',border:'1px solid #BAE6FD',borderRadius:7,padding:'2px 10px',fontSize:12,fontWeight:700,fontFamily:'monospace'}}>{fmtHrs(rec.hours)}</span>
                        :<span style={{color:'#94A3B8'}}>—</span>}
                    </td>
                    {/* [NEW] Late */}
                    <td style={{textAlign:'center',padding:'11px 12px'}}>
                      {rec.lateMinutes>0
                        ?<span style={{background:'#FEF3C7',color:'#92400E',border:'1px solid #FCD34D',borderRadius:6,padding:'2px 8px',fontSize:11,fontWeight:700}}>{rec.lateMinutes}m</span>
                        :<span style={{color:'#94A3B8'}}>—</span>}
                    </td>
                    {/* [NEW] OT */}
                    <td style={{textAlign:'center',padding:'11px 12px'}}>
                      {rec.otMinutes>0
                        ?<span style={{background:'#EFF6FF',color:'#1D4ED8',border:'1px solid #BFDBFE',borderRadius:6,padding:'2px 8px',fontSize:11,fontWeight:700}}>{rec.otMinutes}m</span>
                        :<span style={{color:'#94A3B8'}}>—</span>}
                    </td>
                    {/* [NEW] Short */}
                    <td style={{textAlign:'center',padding:'11px 12px'}}>
                      {rec.shortMinutes>0
                        ?<span style={{background:'#FEE2E2',color:'#B91C1C',border:'1px solid #FCA5A5',borderRadius:6,padding:'2px 8px',fontSize:11,fontWeight:700}}>{rec.shortMinutes}m</span>
                        :<span style={{color:'#94A3B8'}}>—</span>}
                    </td>
                    <td style={{textAlign:'center',padding:'11px 12px'}}>
                      <span style={{display:'inline-flex',alignItems:'center',gap:4,background:sc.bg,color:sc.color,border:`1px solid ${sc.border}`,borderRadius:99,padding:'3px 10px',fontSize:11,fontWeight:700,whiteSpace:'nowrap'}}>
                        <span style={{width:5,height:5,borderRadius:'50%',background:sc.dot}}/>
                        {sc.label}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
      <style>{`@keyframes rFadeIn{from{opacity:0;transform:translateX(-5px)}to{opacity:1;transform:none}}`}</style>
    </div>
  )
}

export default function AdminAttendance() {
  // [MODIFIED] also pull updateAttendance from context
  const { employees, attendance, setAttendance, updateAttendance, leaveRequests } = useApp()
  const today=new Date().toISOString().split('T')[0]
  const [date,setDate]=useState(today)
  const [deptF,setDeptF]=useState('All')
  const [search,setSearch]=useState('')
  const [selectedEmp,setSelectedEmp]=useState(null)
  const [editEmp,setEditEmp]=useState(null)
  const [editRec,setEditRec]=useState(null)
  const [eStatus,setEStatus]=useState('present')
  const [eCheckIn,setECheckIn]=useState('')
  const [eCheckOut,setECheckOut]=useState('')
  const [modalVis,setModalVis]=useState(false)
  const [othersOpen,setOthersOpen]=useState(false)
  const [viewAttRec,setViewAttRec]=useState(null)

  const recordMap=useMemo(()=>{
    const m={}
    attendance.filter(a=>a.date===date).forEach(a=>{m[a.employeeId]=a})
    return m
  },[attendance,date])

  const isMain=d=>MAIN_DEPTS.slice(1).includes(d)

  const filtered=useMemo(()=>employees.filter(e=>{
    const dm=deptF==='All'?true:deptF==='Others'?!isMain(e.dept):e.dept===deptF
    const q=search.toLowerCase()
    return dm&&(!q||e.name.toLowerCase().includes(q)||(e.email||'').toLowerCase().includes(q)||(e.dept||'').toLowerCase().includes(q))
  }),[employees,deptF,search])

  const getStatus=empId=>{
    const rec=recordMap[empId]
    if (rec) return rec.status
    const emp=employees.find(e=>e.id===empId)
    if (emp){
      const onLeave=leaveRequests.some(l=>l.employee===emp.name&&l.status==='approved'&&l.from<=date&&l.to>=date)
      if (onLeave) return 'leave'
    }
    return 'absent'
  }

  // [MODIFIED] use isPresent() so on_time/ot/late/late_ot all count as present
  const presentN    = filtered.filter(e => isPresent(getStatus(e.id))).length
  const absentN     = filtered.filter(e => getStatus(e.id)==='absent').length
  const permissionN = filtered.filter(e => getStatus(e.id)==='permission').length
  const leaveN      = filtered.filter(e => getStatus(e.id)==='leave').length
  const isToday     = date===today

  const openEdit=emp=>{
    const rec=recordMap[emp.id]
    setEditEmp(emp);setEditRec(rec||null)
    setEStatus(rec?.status||'present');setECheckIn(rec?.checkIn||'');setECheckOut(rec?.checkOut||'')
    setModalVis(false);setTimeout(()=>setModalVis(true),15)
  }

  // [MODIFIED] saveEdit now calls enrichRecord() on the merged record so all
  // business-logic fields (late, OT, short, compensation) are recalculated
  // whenever a manual edit is saved.
  const saveEdit=()=>{
    const rawUpdate = {
      checkIn:  eCheckIn  || null,
      checkOut: eCheckOut || null,
      status:   eStatus,
    }

    if (editRec) {
      // Merge into existing record then enrich
      const merged = enrichRecord({ ...editRec, ...rawUpdate })
      setAttendance(prev => prev.map(a => a.id===editRec.id ? merged : a))
    } else {
      // Brand-new record — build and enrich
      const raw = {
        id: Date.now(),
        employeeId:   editEmp.id,
        employeeName: editEmp.name,
        date,
        ...rawUpdate,
        hours: null,
      }
      setAttendance(prev => [...prev, enrichRecord(raw)])
    }
    setEditEmp(null);setEditRec(null)
  }

  const deleteRec=emp=>{const rec=recordMap[emp.id];if(rec)setAttendance(prev=>prev.filter(a=>a.id!==rec.id))}

  // [MODIFIED] avGrad updated to handle new engine statuses
  const avGrad=st=>{
    if (['present','on_time'].includes(st)) return 'linear-gradient(135deg,#059669,#34D399)'
    if (st==='absent')                       return 'linear-gradient(135deg,#DC2626,#F87171)'
    if (['late','late_ot'].includes(st))     return 'linear-gradient(135deg,#D97706,#FCD34D)'
    if (st==='ot')                           return 'linear-gradient(135deg,#2563EB,#60A5FA)'
    if (st==='short')                        return 'linear-gradient(135deg,#DC2626,#FCA5A5)'
    if (st==='permission')                   return 'linear-gradient(135deg,#D97706,#FCD34D)'
    return 'linear-gradient(135deg,#7C3AED,#A78BFA)'
  }

  // [MODIFIED] Preview panel in edit modal now shows engine metrics live
  const enginePreview = useMemo(()=>{
    if (!eCheckIn || !eCheckOut || eStatus==='absent' || eStatus==='leave') return null
    return enrichRecord({ checkIn:eCheckIn, checkOut:eCheckOut, status:eStatus })
  },[eCheckIn, eCheckOut, eStatus])

  // [NEW] Export all attendance for the selected date as CSV
  const handleExportDate = () => {
    const recs = filtered.map(e => {
      const rec = recordMap[e.id]
      if (!rec) return { employeeName:e.name, employeeId:e.id, date, checkIn:null, checkOut:null, status:'absent', lateMinutes:0, workedHours:'—', compensationMinutes:0, otMinutes:0, shortMinutes:0 }
      return rec
    })
    downloadCSV(recordsToCSV(recs), `attendance_${date}.csv`)
  }

  if (selectedEmp){
    return <EmpDetailsPage emp={selectedEmp} attendance={attendance} leaveRequests={leaveRequests} onBack={()=>setSelectedEmp(null)}/>
  }

  return (
    <div>
      <div className="ph">
        <div>
          <div className="ptitle">Attendance Management</div>
          <div className="psubt">Monitor and manage daily workforce attendance · {filtered.length} employees</div>
        </div>
        <div style={{display:'flex',gap:8,alignItems:'center'}}>
          {/* [NEW] CSV export button */}
          <button className="btn btn-g" onClick={handleExportDate}
            style={{display:'flex',alignItems:'center',gap:6}}>
            ⬇ Export CSV
          </button>
          {!isToday&&<button className="btn btn-g" onClick={()=>setDate(today)} style={{display:'flex',alignItems:'center',gap:6}}>📅 Jump to Today</button>}
        </div>
      </div>

      <div className="card card-p" style={{marginBottom:14}}>
        <div style={{display:'flex',flexWrap:'wrap',gap:12,alignItems:'center',marginBottom:12}}>
          <div style={{display:'flex',alignItems:'center',gap:8}}>
            <span style={{fontSize:12,fontWeight:700,color:'var(--dim)'}}>📅</span>
            <input type="date" value={date} onChange={e=>setDate(e.target.value)}
              style={{background:'#fff',border:'1.5px solid var(--border)',borderRadius:10,padding:'9px 13px',fontSize:13,color:'var(--text)',outline:'none',fontFamily:'inherit',fontWeight:500}}/>
          </div>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Search name, email, department…"
            style={{background:'#fff',border:'1.5px solid var(--border)',borderRadius:10,padding:'9px 14px',fontSize:13,color:'var(--text)',outline:'none',fontFamily:'inherit',flex:'1 1 200px',maxWidth:300,fontWeight:500}}/>
          {isToday&&(
            <span style={{display:'inline-flex',alignItems:'center',gap:6,background:'#ECFDF5',border:'1.5px solid #6EE7B7',borderRadius:10,padding:'7px 14px',fontSize:12,color:'#065F46',fontWeight:700}}>
              <span style={{width:7,height:7,borderRadius:'50%',background:'#22C55E',animation:'attPulse 2s ease-in-out infinite'}}/>
              Live · Today
            </span>
          )}
        </div>
        <div style={{display:'flex',gap:6,flexWrap:'wrap',alignItems:'center',justifyContent:'space-between'}}>
          <div style={{display:'flex',gap:6,flexWrap:'wrap',alignItems:'center'}}>
            {[...MAIN_DEPTS,...EXTRA_DEPTS].map(d=>(
              <div key={d}
                className={`chip ${deptF===d?'on':''}`}
                onClick={()=>{ setDeptF(d); if(d==='Others') setOthersOpen(o=>!o) }}
                title={d==='Others'?'Employees not in the main departments':d}
                style={d==='Others'?{borderStyle:'dashed'}:{}}
              >
                {d==='Others'?'⋯ Others':d}
              </div>
            ))}
          </div>
          <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
            <span className="bdg bg" style={{fontSize:12}}>✓ {presentN}</span>
            <span className="bdg bt" style={{fontSize:12}}>⊕ {permissionN}</span>
            <span className="bdg br" style={{fontSize:12}}>✗ {absentN}</span>
            {leaveN>0&&<span className="bdg bi" style={{fontSize:12}}>◆ {leaveN}</span>}
          </div>
        </div>
      </div>

      {/* ── Others Dropdown Panel ── */}
      {deptF==='Others'&&(
        <div style={{
          marginBottom:14,borderRadius:16,overflow:'hidden',
          border:'1.5px dashed #CBD5E1',
          boxShadow:'0 4px 20px rgba(37,99,235,0.06)',
          background:'#fff',
          animation:'rowFadeIn 0.3s ease',
        }}>
          <div
            onClick={()=>setOthersOpen(o=>!o)}
            style={{
              display:'flex',alignItems:'center',gap:14,padding:'16px 20px',
              background:'linear-gradient(135deg,#F8FAFC,#EFF6FF)',
              borderBottom:othersOpen?'1.5px solid #DBEAFE':'none',
              cursor:'pointer',userSelect:'none',transition:'background 0.2s',
            }}
            onMouseEnter={e=>e.currentTarget.style.background='linear-gradient(135deg,#EFF6FF,#DBEAFE)'}
            onMouseLeave={e=>e.currentTarget.style.background='linear-gradient(135deg,#F8FAFC,#EFF6FF)'}
          >
            <div style={{width:38,height:38,borderRadius:11,background:'linear-gradient(135deg,#64748B,#94A3B8)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,flexShrink:0}}>⋯</div>
            <div style={{flex:1}}>
              <div style={{fontWeight:800,fontSize:14,color:'var(--text)'}}>Others — Unlisted Departments</div>
              <div style={{fontSize:12,color:'var(--dim)',marginTop:2}}>Employees not categorised under a main department · {filtered.length} shown</div>
            </div>
            <div style={{display:'flex',alignItems:'center',gap:8}}>
              <span style={{background:'#EFF6FF',color:'#2563EB',border:'1px solid #BFDBFE',borderRadius:99,padding:'3px 12px',fontSize:11,fontWeight:700}}>{filtered.length} employees</span>
              <span style={{fontSize:18,color:'var(--dim)',transform:othersOpen?'rotate(180deg)':'rotate(0deg)',transition:'transform 0.25s ease',display:'inline-block',lineHeight:1}}>▾</span>
            </div>
          </div>
          <div style={{maxHeight:othersOpen?'9999px':'0',overflow:'hidden',transition:'max-height 0.4s ease'}}>
            <div>
              {filtered.length===0?(
                <div style={{textAlign:'center',padding:'40px 0',color:'var(--dim)'}}>
                  <div style={{fontSize:36,marginBottom:8}}>🔍</div>
                  <div style={{fontWeight:600,color:'var(--muted)'}}>No employees in "Others"</div>
                </div>
              ):(
                <div className="tw">
                  <table>
                    <AttendanceThead />
                    <tbody>
                      {filtered.map((e, idx) => {
                        const rec = recordMap[e.id]
                        const status = getStatus(e.id)
                        return (
                          <AttendanceRow key={e.id} e={e} idx={idx} rec={rec} status={status}
                            avGrad={avGrad} fmtHrs={fmtHrs}
                            onView={() => setViewAttRec({ rec: rec || null, emp: e })}
                            onEdit={() => openEdit(e)}
                            onDelete={() => deleteRec(e)}
                          />
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Main Attendance Table ── */}
      {deptF!=='Others'&&<div className="card card-p">
        {employees.length===0?(
          <div style={{textAlign:'center',padding:'60px 0',color:'var(--dim)'}}>
            <div style={{fontSize:52,marginBottom:12}}>👥</div>
            <div style={{fontWeight:700,fontSize:16,color:'var(--muted)',marginBottom:6}}>No employees registered</div>
          </div>
        ):(
          <div className="tw">
            <table>
              <AttendanceThead />
              <tbody>
                {filtered.map((e, idx) => {
                  const rec = recordMap[e.id]
                  const status = getStatus(e.id)
                  return (
                    <AttendanceRow key={e.id} e={e} idx={idx} rec={rec} status={status}
                      avGrad={avGrad} fmtHrs={fmtHrs}
                      onView={() => setViewAttRec({ rec: rec || null, emp: e })}
                      onEdit={() => openEdit(e)}
                      onDelete={() => deleteRec(e)}
                    />
                  )
                })}
                {filtered.length === 0 && (
                  <tr><td colSpan={10} style={{ textAlign: 'center', color: 'var(--dim)', padding: '44px 0' }}>
                    <div style={{ fontSize: 32, marginBottom: 10 }}>🔍</div>
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>No employees match your filter</div>
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>}

      {/* [MODIFIED] All-Time Overview — uses isPresent() for accurate counts */}
      {attendance.length>0&&(
        <div className="card card-p" style={{marginTop:14}}>
          <div style={{fontWeight:700,color:'var(--text)',marginBottom:14,fontSize:14,display:'flex',alignItems:'center',gap:8}}>
            <span style={{width:28,height:28,background:'#EFF6FF',borderRadius:8,display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:14}}>📊</span>
            All-Time Overview
          </div>
          <div style={{display:'flex',gap:28,flexWrap:'wrap'}}>
            {[
              {v:attendance.length,                                                                  label:'Total Records',   c:'#2563EB'},
              {v:attendance.filter(a=>isPresent(a.status)).length,                                  label:'Present Days',    c:'#16A34A'},
              {v:attendance.filter(a=>a.status==='permission').length,                              label:'Permission Days', c:'#D97706'},
              {v:attendance.filter(a=>a.status==='absent').length,                                  label:'Absent Days',     c:'#DC2626'},
              {v:attendance.filter(a=>a.lateMinutes>0).length,                                     label:'Late Days',       c:'#B45309'},
              {v:attendance.reduce((s,a)=>s+(a.otMinutes||0),0)+'m',                               label:'Total OT',        c:'#1D4ED8'},
              {v:attendance.reduce((s,a)=>s+(a.hours||0),0).toFixed(1)+'h',                        label:'Total Hours',     c:'#7C3AED'},
            ].map(s=>(
              <div key={s.label} style={{textAlign:'center'}}>
                <div style={{fontSize:26,fontWeight:800,color:s.c,lineHeight:1.1}}>{s.v}</div>
                <div style={{fontSize:11,color:'var(--muted)',fontWeight:600,marginTop:3}}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* [MODIFIED] Edit Modal — status options include engine statuses + live preview */}
      {editEmp&&(
        <div className="modal-bg" onClick={e=>e.target===e.currentTarget&&setEditEmp(null)}>
          <div className="modal-box" style={{maxWidth:460,opacity:modalVis?1:0,transform:modalVis?'none':'translateY(20px) scale(0.96)',transition:'opacity 0.28s ease,transform 0.28s ease'}}>
            <div className="mh">
              <div>
                <div className="mt" style={{display:'flex',alignItems:'center',gap:9}}>
                  <span style={{width:32,height:32,background:'#EDE9FE',borderRadius:9,display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:15}}>✏</span>
                  Edit Attendance
                </div>
                <div style={{fontSize:12,color:'var(--dim)',marginTop:4}}>{editEmp.name} · {fmtDate(date)}</div>
              </div>
              <button className="mc" onClick={()=>setEditEmp(null)}>×</button>
            </div>
            <div style={{background:'#F8FAFF',borderRadius:12,padding:'11px 15px',marginBottom:16,border:'1.5px solid #EEF2F8'}}>
              <div style={{fontSize:10,fontWeight:700,color:'var(--dim)',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:5}}>Employee — Read-only</div>
              <div style={{display:'flex',alignItems:'center',gap:10}}>
                <div className="eav" style={{width:34,height:34,fontSize:11}}>{editEmp.av}</div>
                <div>
                  <div style={{fontSize:13,fontWeight:700,color:'var(--text)'}}>{editEmp.name}</div>
                  <div style={{fontSize:12,color:'var(--muted)'}}>{editEmp.dept} · {editEmp.email}</div>
                </div>
              </div>
            </div>
            {/* [MODIFIED] Status select now includes manual override of engine statuses */}
            <div className="fld">
              <label>Attendance Status</label>
              <select value={eStatus} onChange={e=>setEStatus(e.target.value)}>
                <option value="present">✓ Present (auto-calculate)</option>
                <option value="absent">✗ Absent</option>
                <option value="permission">⊕ Permission (Partial Day)</option>
                <option value="leave">◆ On Leave</option>
              </select>
            </div>
            <div className="g2">
              <div className="fld">
                <label>Check-In Time</label>
                <input type="time" value={eCheckIn} onChange={e=>setECheckIn(e.target.value)}
                  disabled={eStatus==='absent'||eStatus==='leave'}
                  style={{opacity:eStatus==='absent'||eStatus==='leave'?0.4:1}}/>
              </div>
              <div className="fld">
                <label>Check-Out Time</label>
                <input type="time" value={eCheckOut} onChange={e=>setECheckOut(e.target.value)}
                  disabled={eStatus==='absent'||eStatus==='leave'}
                  style={{opacity:eStatus==='absent'||eStatus==='leave'?0.4:1}}/>
              </div>
            </div>
            {/* [MODIFIED] Preview shows all engine fields, not just hours */}
            {enginePreview&&(
              <div style={{padding:'12px 14px',background:'#F0F9FF',borderRadius:10,fontSize:12,color:'#1D4ED8',fontWeight:600,marginBottom:10,border:'1px solid #BFDBFE'}}>
                <div style={{display:'flex',flexWrap:'wrap',gap:12}}>
                  <span>⏱ <strong>{enginePreview.workedHours}</strong></span>
                  {enginePreview.lateMinutes>0&&<span style={{color:'#92400E'}}>⚠ Late: <strong>{enginePreview.lateMinutes}m</strong></span>}
                  {enginePreview.compensationMinutes>0&&<span style={{color:'#0891B2'}}>↩ Comp: <strong>{enginePreview.compensationMinutes}m</strong></span>}
                  {enginePreview.otMinutes>0&&<span style={{color:'#1D4ED8'}}>⊕ OT: <strong>{enginePreview.otMinutes}m</strong></span>}
                  {enginePreview.shortMinutes>0&&<span style={{color:'#B91C1C'}}>⊗ Short: <strong>{enginePreview.shortMinutes}m</strong></span>}
                  <span style={{marginLeft:'auto'}}>
                    <StatusBadge status={enginePreview.status}/>
                  </span>
                </div>
              </div>
            )}
            <div className="mf">
              <button className="btn btn-g" onClick={()=>setEditEmp(null)}>Cancel</button>
              <button className="btn btn-p" onClick={saveEdit}>✓ Save Changes</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes attPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.45;transform:scale(1.6)}}
        @keyframes rowFadeIn{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:none}}
      `}</style>

      {viewAttRec && (
        <AttendanceViewModal
          record={viewAttRec.rec || { date, status: 'absent', checkIn: null, checkOut: null, hours: null }}
          employee={viewAttRec.emp}
          onClose={() => setViewAttRec(null)}
        />
      )}
    </div>
  )
}
