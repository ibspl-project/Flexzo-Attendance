import { useState, useEffect } from 'react'
import { mockAttendance } from '../../services/api'

const card = {background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'14px'}

export default function Attendance() {
  const [checkedIn, setCheckedIn] = useState(false)
  const [checkInTime, setCheckInTime] = useState(null)
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    let interval
    if (checkedIn && checkInTime) {
      interval = setInterval(() => setElapsed(Math.floor((Date.now() - checkInTime) / 1000)), 1000)
    }
    return () => clearInterval(interval)
  }, [checkedIn, checkInTime])

  const fmt = s => `${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor((s%3600)/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`

  const badge = s => {
    const styles = {
      present: {background:'rgba(16,185,129,0.15)',color:'#34d399',borderColor:'rgba(16,185,129,0.3)'},
      absent:  {background:'rgba(244,63,94,0.15)', color:'#fb7185',borderColor:'rgba(244,63,94,0.3)'},
      leave:   {background:'rgba(245,158,11,0.15)',color:'#fbbf24',borderColor:'rgba(245,158,11,0.3)'},
    }
    const st = styles[s] || styles.absent
    return <span style={{display:'inline-flex',fontSize:'11px',fontWeight:'600',padding:'2px 9px',borderRadius:'99px',border:'1px solid',...st}}>{s}</span>
  }

  return (
    <div>
      <h1 style={{fontSize:'21px',fontWeight:'700',color:'#fff',marginBottom:'4px'}}>Attendance</h1>
      <p style={{fontSize:'12px',color:'#94a3b8',marginBottom:'18px'}}>Track your daily attendance</p>

      <div style={{...card,padding:'32px',textAlign:'center',marginBottom:'16px'}}>
        <div style={{width:'120px',height:'120px',borderRadius:'50%',border:`3px solid ${checkedIn ? '#10b981' : '#1e293b'}`,display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 14px',transition:'all .4s',boxShadow: checkedIn ? '0 0 24px rgba(16,185,129,0.2)' : 'none'}}>
          <div style={{width:'90px',height:'90px',borderRadius:'50%',background:'#1e293b',display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column'}}>
            <div style={{fontFamily:'monospace',fontSize:'17px',fontWeight:'600',color:'#fff'}}>{fmt(elapsed)}</div>
            <div style={{fontSize:'10px',color:'#94a3b8',marginTop:'2px'}}>{checkedIn ? 'Working' : 'Not clocked in'}</div>
          </div>
        </div>
        <div style={{fontSize:'11px',color:'#475569',marginBottom:'18px'}}>Today, {new Date().toLocaleDateString()}</div>
        <div style={{display:'flex',gap:'10px',justifyContent:'center'}}>
          <button onClick={() => { setCheckedIn(true); setCheckInTime(Date.now()) }} disabled={checkedIn} style={{padding:'10px 20px',borderRadius:'9px',fontSize:'12px',fontWeight:'600',cursor: checkedIn?'not-allowed':'pointer',border:'none',background: checkedIn?'rgba(255,255,255,0.05)':'#10b981',color: checkedIn?'#475569':'#fff',opacity: checkedIn?.5:1}}>
            ↗ Check In
          </button>
          <button onClick={() => { setCheckedIn(false); setCheckInTime(null); setElapsed(0) }} disabled={!checkedIn} style={{padding:'10px 20px',borderRadius:'9px',fontSize:'12px',fontWeight:'600',cursor: !checkedIn?'not-allowed':'pointer',border:'1px solid rgba(255,255,255,0.08)',background: !checkedIn?'rgba(255,255,255,0.05)':'#f43f5e',color: !checkedIn?'#475569':'#fff',opacity: !checkedIn?.5:1}}>
            ↙ Check Out
          </button>
        </div>
      </div>

      <div style={{...card,padding:'20px'}}>
        <div style={{fontWeight:'600',color:'#fff',marginBottom:'14px'}}>Attendance History</div>
        <div style={{overflowX:'auto'}}>
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead>
              <tr style={{borderBottom:'1px solid rgba(255,255,255,0.08)'}}>
                {['Date','Check In','Check Out','Hours','Status'].map(h => (
                  <th key={h} style={{textAlign:'left',fontSize:'10px',fontWeight:'700',color:'#475569',letterSpacing:'.1em',textTransform:'uppercase',padding:'9px 13px'}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {mockAttendance.map(row => (
                <tr key={row.id} style={{borderBottom:'1px solid rgba(255,255,255,0.03)'}}>
                  <td style={{padding:'10px 13px',fontSize:'12px',color:'#fff'}}>{row.date}</td>
                  <td style={{padding:'10px 13px',fontSize:'12px',fontFamily:'monospace',color:'#94a3b8'}}>{row.checkIn || '—'}</td>
                  <td style={{padding:'10px 13px',fontSize:'12px',fontFamily:'monospace',color:'#94a3b8'}}>{row.checkOut || '—'}</td>
                  <td style={{padding:'10px 13px',fontSize:'12px',fontFamily:'monospace',color:'#64748b'}}>{row.hours}</td>
                  <td style={{padding:'10px 13px'}}>{badge(row.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
