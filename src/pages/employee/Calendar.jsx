import { useState } from 'react'

const calData = {
  '2024-03-04':'present','2024-03-05':'present','2024-03-06':'leave',
  '2024-03-07':'present','2024-03-08':'present','2024-03-09':'absent',
  '2024-03-10':'present','2024-03-11':'present','2024-03-12':'holiday',
  '2024-03-13':'present','2024-03-14':'present','2024-03-15':'leave',
  '2024-03-18':'present','2024-03-19':'present','2024-03-20':'present',
}

const statusStyle = {
  present: {background:'rgba(16,185,129,0.2)',color:'#34d399',borderColor:'rgba(16,185,129,0.3)'},
  absent:  {background:'rgba(244,63,94,0.2)', color:'#fb7185',borderColor:'rgba(244,63,94,0.3)'},
  leave:   {background:'rgba(245,158,11,0.2)',color:'#fbbf24',borderColor:'rgba(245,158,11,0.3)'},
  holiday: {background:'rgba(14,165,233,0.2)',color:'#38bdf8',borderColor:'rgba(14,165,233,0.3)'},
}

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

export default function CalendarPage() {
  const [cur, setCur] = useState(new Date(2024, 2, 1))
  const y = cur.getFullYear(), m = cur.getMonth()
  const firstDay = new Date(y, m, 1).getDay()
  const daysInMonth = new Date(y, m+1, 0).getDate()
  const today = new Date()

  return (
    <div>
      <h1 style={{fontSize:'21px',fontWeight:'700',color:'#fff',marginBottom:'4px'}}>Calendar</h1>
      <p style={{fontSize:'12px',color:'#94a3b8',marginBottom:'18px'}}>Monthly attendance overview</p>

      <div style={{background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'14px',padding:'22px'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'14px'}}>
          <span style={{fontSize:'18px',fontWeight:'700',color:'#fff'}}>{MONTHS[m]} {y}</span>
          <div style={{display:'flex',gap:'6px'}}>
            <button onClick={() => setCur(new Date(y, m-1, 1))} style={{width:'30px',height:'30px',borderRadius:'7px',background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.08)',color:'#94a3b8',cursor:'pointer',fontSize:'14px'}}>‹</button>
            <button onClick={() => setCur(new Date(y, m+1, 1))} style={{width:'30px',height:'30px',borderRadius:'7px',background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.08)',color:'#94a3b8',cursor:'pointer',fontSize:'14px'}}>›</button>
          </div>
        </div>

        <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:'3px',marginBottom:'3px'}}>
          {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
            <div key={d} style={{textAlign:'center',fontSize:'10px',fontWeight:'700',color:'#475569',padding:'5px 0'}}>{d}</div>
          ))}
        </div>

        <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:'3px'}}>
          {Array(firstDay).fill(null).map((_,i) => <div key={`e${i}`} />)}
          {Array(daysInMonth).fill(null).map((_,i) => {
            const d = i + 1
            const key = `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`
            const st = statusStyle[calData[key]]
            const isToday = y===today.getFullYear()&&m===today.getMonth()&&d===today.getDate()
            return (
              <div key={d} style={{aspectRatio:'1',display:'flex',alignItems:'center',justifyContent:'center',borderRadius:'8px',fontSize:'11px',fontWeight:'500',border:'1px solid',transition:'all .12s',cursor:'pointer',...(st || {background:'transparent',color:'#94a3b8',borderColor:'transparent'}),outline: isToday ? '2px solid #6366f1' : 'none',outlineOffset:'1px'}}>
                {d}
              </div>
            )
          })}
        </div>

        <div style={{display:'flex',gap:'14px',marginTop:'14px',paddingTop:'12px',borderTop:'1px solid rgba(255,255,255,0.08)',flexWrap:'wrap'}}>
          {[['#10b981','Present'],['#f43f5e','Absent'],['#f59e0b','Leave'],['#0ea5e9','Holiday']].map(([c,l]) => (
            <div key={l} style={{display:'flex',alignItems:'center',gap:'5px',fontSize:'11px',color:'#94a3b8'}}>
              <div style={{width:'7px',height:'7px',borderRadius:'50%',background:c}} />{l}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
