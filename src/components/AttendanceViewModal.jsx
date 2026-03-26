/**
 * AttendanceViewModal.jsx
 * ─────────────────────────────────────────────────────────────────────────────
 * Displays a single attendance record with check-in / check-out photos.
 * Used by AdminAttendance and EmpAttendance.
 *
 * Props:
 *   record   — attendance record object (may include checkInPhoto / checkOutPhoto)
 *   employee — employee object (name, dept, av, role/position, email)
 *   onClose  — () => void
 * ─────────────────────────────────────────────────────────────────────────────
 */

const STATUS_CFG = {
  present:    { bg:'#DCFCE7', color:'#15803D', border:'#86EFAC', dot:'#22C55E', label:'Present'    },
  absent:     { bg:'#FEE2E2', color:'#B91C1C', border:'#FCA5A5', dot:'#EF4444', label:'Absent'     },
  permission: { bg:'#FEF3C7', color:'#92400E', border:'#FCD34D', dot:'#F59E0B', label:'Permission' },
  leave:      { bg:'#EDE9FE', color:'#6D28D9', border:'#C4B5FD', dot:'#8B5CF6', label:'On Leave'   },
}

function fmtHrs(h) {
  if (h == null || h === 0) return '—'
  const hrs = Math.floor(h), mins = Math.round((h - hrs) * 60)
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`
}
function fmtDate(d) {
  if (!d) return '—'
  const [y, m, day] = d.split('-')
  return new Date(+y, +m - 1, +day).toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric' })
}

function PhotoSlot({ src, label, time, color }) {
  const hasPhoto = !!src
  return (
    <div style={{
      flex: 1, display:'flex', flexDirection:'column', gap:0,
      borderRadius: 16, overflow:'hidden',
      border: `2px solid ${hasPhoto ? color + '66' : '#E2E8F3'}`,
      boxShadow: hasPhoto ? `0 4px 20px ${color}22` : 'none',
      minWidth: 0,
    }}>
      {/* Photo or placeholder */}
      <div style={{
        aspectRatio:'4/3', background: hasPhoto ? '#000' : '#F1F5F9',
        display:'flex', alignItems:'center', justifyContent:'center',
        overflow:'hidden', position:'relative',
      }}>
        {hasPhoto ? (
          <img src={src} alt={label}
            style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }} />
        ) : (
          <div style={{ textAlign:'center', padding:16 }}>
            <div style={{ fontSize:40, marginBottom:8, opacity:.25 }}>📷</div>
            <div style={{ fontSize:12, color:'#94A3B8', fontWeight:600 }}>No photo captured</div>
          </div>
        )}
        {/* Label chip */}
        <div style={{
          position:'absolute', top:10, left:10,
          background:'rgba(0,0,0,0.55)', backdropFilter:'blur(6px)',
          borderRadius:99, padding:'4px 10px',
          fontSize:10, fontWeight:800, color:'#F1F5F9', letterSpacing:'.05em',
        }}>{label}</div>
      </div>
      {/* Time strip */}
      <div style={{
        padding:'10px 14px',
        background: hasPhoto ? color + '14' : '#F8FAFC',
        borderTop: `1px solid ${hasPhoto ? color + '33' : '#E2E8F3'}`,
        display:'flex', alignItems:'center', justifyContent:'space-between',
      }}>
        <span style={{ fontSize:11, fontWeight:700, color: hasPhoto ? color : '#94A3B8' }}>{label}</span>
        <span style={{ fontSize:14, fontWeight:900, color: hasPhoto ? color : '#CBD5E1', fontFamily:"'JetBrains Mono',monospace" }}>{time || '—'}</span>
      </div>
    </div>
  )
}

export default function AttendanceViewModal({ record, employee, onClose }) {
  if (!record || !employee) return null
  const sc = STATUS_CFG[record.status] || STATUS_CFG.absent

  return (
    <div
      onClick={e => e.target === e.currentTarget && onClose()}
      style={{
        position:'fixed', inset:0,
        background:'rgba(2,6,23,0.72)',
        backdropFilter:'blur(8px)',
        zIndex:2000,
        display:'flex', alignItems:'center', justifyContent:'center',
        padding:16,
        animation:'avmIn 0.22s ease',
      }}
    >
      <div style={{
        background:'#fff', borderRadius:22,
        width:'100%', maxWidth:520,
        maxHeight:'92vh', overflowY:'auto',
        boxShadow:'0 24px 80px rgba(0,0,0,0.32)',
        animation:'avmSlide 0.26s cubic-bezier(0.34,1.2,0.64,1)',
      }}>

        {/* ── Header gradient ── */}
        <div style={{
          padding:'22px 24px',
          background:'linear-gradient(135deg,#0F172A 0%,#1E293B 100%)',
          borderRadius:'22px 22px 0 0',
          position:'relative', overflow:'hidden',
        }}>
          {/* decorative glow */}
          <div style={{ position:'absolute', top:-40, right:-40, width:160, height:160, borderRadius:'50%', background:`${sc.dot}18`, pointerEvents:'none' }} />

          <div style={{ display:'flex', alignItems:'center', gap:14, position:'relative', zIndex:1 }}>
            {/* Avatar */}
            <div style={{
              width:52, height:52, borderRadius:16, flexShrink:0,
              background:`linear-gradient(135deg,${sc.dot},${sc.dot}99)`,
              display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:18, fontWeight:800, color:'#fff',
              boxShadow:`0 4px 14px ${sc.dot}44`,
            }}>{employee.av}</div>

            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:17, fontWeight:800, color:'#F1F5F9', letterSpacing:'-0.01em', lineHeight:1.2 }}>{employee.name}</div>
              <div style={{ fontSize:12, color:'#64748B', marginTop:3 }}>
                {employee.dept}{employee.subDept ? ` · ${employee.subDept}` : ''} · {employee.role || employee.position}
              </div>
            </div>

            {/* Status badge */}
            <span style={{
              display:'inline-flex', alignItems:'center', gap:6,
              background:sc.bg, color:sc.color, border:`1.5px solid ${sc.border}`,
              borderRadius:99, padding:'5px 13px', fontSize:11, fontWeight:800,
              boxShadow:`0 2px 8px ${sc.dot}33`,
            }}>
              <span style={{ width:7, height:7, borderRadius:'50%', background:sc.dot }} />
              {sc.label}
            </span>

            <button onClick={onClose} style={{
              background:'rgba(255,255,255,0.08)', border:'1px solid rgba(255,255,255,0.1)',
              borderRadius:10, width:36, height:36, cursor:'pointer',
              color:'#94A3B8', fontSize:18, display:'flex', alignItems:'center', justifyContent:'center',
              transition:'all 0.15s', flexShrink:0,
            }}
              onMouseEnter={e => { e.currentTarget.style.background='rgba(255,255,255,0.15)'; e.currentTarget.style.color='#F1F5F9' }}
              onMouseLeave={e => { e.currentTarget.style.background='rgba(255,255,255,0.08)'; e.currentTarget.style.color='#94A3B8' }}
            >✕</button>
          </div>

          {/* Date */}
          <div style={{ marginTop:12, fontSize:12, color:'#475569', fontWeight:600, position:'relative', zIndex:1 }}>
            📅 {fmtDate(record.date)}
          </div>
        </div>

        <div style={{ padding:'22px 24px', display:'flex', flexDirection:'column', gap:20 }}>

          {/* ── Photos row ── */}
          <div>
            <div style={{ fontSize:11, fontWeight:700, color:'#94A3B8', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:12 }}>Attendance Photos</div>
            <div style={{ display:'flex', gap:12 }}>
              <PhotoSlot
                src={record.checkInPhoto}
                label="CHECK-IN"
                time={record.checkIn}
                color="#16A34A"
              />
              <PhotoSlot
                src={record.checkOutPhoto}
                label="CHECK-OUT"
                time={record.checkOut}
                color="#DC2626"
              />
            </div>
          </div>

          {/* ── Time details ── */}
          <div style={{
            display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10,
          }}>
            {[
              { label:'Check-In',  value:record.checkIn  || '—', icon:'↗', c:'#16A34A', bg:'#DCFCE7', bd:'#86EFAC' },
              { label:'Check-Out', value:record.checkOut || '—', icon:'↙', c:'#DC2626', bg:'#FEE2E2', bd:'#FCA5A5' },
              { label:'Total Hours', value:fmtHrs(record.hours), icon:'⏱', c:'#2563EB', bg:'#EFF6FF', bd:'#BFDBFE' },
            ].map(s => (
              <div key={s.label} style={{
                background:s.bg, border:`1.5px solid ${s.bd}`, borderRadius:14,
                padding:'14px 16px', textAlign:'center',
              }}>
                <div style={{ fontSize:18, marginBottom:4 }}>{s.icon}</div>
                <div style={{ fontSize:20, fontWeight:900, color:s.c, lineHeight:1, fontFamily:"'JetBrains Mono',monospace" }}>{s.value}</div>
                <div style={{ fontSize:10, fontWeight:700, color:s.c, opacity:.75, marginTop:4, textTransform:'uppercase', letterSpacing:'.06em' }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* ── Employee details ── */}
          <div style={{ padding:'14px 16px', background:'#F8FAFF', borderRadius:14, border:'1.5px solid #EEF2F8' }}>
            <div style={{ fontSize:11, fontWeight:700, color:'#94A3B8', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:10 }}>Employee Details</div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
              {[
                { label:'Employee ID', value:`#${employee.id || '—'}` },
                { label:'Department',  value:employee.dept || '—' },
                { label:'Sub-Dept',    value:employee.subDept || '—' },
                { label:'Position',    value:employee.role || employee.position || '—' },
              ].map(r => (
                <div key={r.label} style={{ display:'flex', flexDirection:'column', gap:2 }}>
                  <div style={{ fontSize:10, fontWeight:700, color:'#94A3B8', textTransform:'uppercase', letterSpacing:'.06em' }}>{r.label}</div>
                  <div style={{ fontSize:12.5, fontWeight:700, color:'var(--text, #111827)' }}>{r.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Close button ── */}
          <button onClick={onClose} style={{
            width:'100%', padding:'12px', borderRadius:13,
            border:'1.5px solid #E2E8F3', background:'#F8FAFF',
            color:'#374151', fontSize:13, fontWeight:700,
            cursor:'pointer', fontFamily:'inherit', transition:'all 0.17s',
          }}
            onMouseEnter={e => { e.currentTarget.style.background='#EEF2FF'; e.currentTarget.style.borderColor='#BFDBFE' }}
            onMouseLeave={e => { e.currentTarget.style.background='#F8FAFF'; e.currentTarget.style.borderColor='#E2E8F3' }}
          >Close</button>
        </div>
      </div>

      <style>{`
        @keyframes avmIn    { from{opacity:0}       to{opacity:1} }
        @keyframes avmSlide { from{opacity:0;transform:scale(0.93) translateY(16px)} to{opacity:1;transform:none} }
      `}</style>
    </div>
  )
}
