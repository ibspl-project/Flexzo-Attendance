import { useState, useEffect } from 'react'
import StatCard from '../../components/StatCard'

const card = {background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'14px'}

export default function EmployeeDashboard() {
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

  const handleCheckIn = () => { setCheckedIn(true); setCheckInTime(Date.now()); setElapsed(0) }
  const handleCheckOut = () => { setCheckedIn(false); setCheckInTime(null) }

  return (
    <div>
      <h1 style={{fontSize:'21px',fontWeight:'700',color:'#fff',marginBottom:'4px'}}>Good morning, Aria 👋</h1>
      <p style={{fontSize:'12px',color:'#94a3b8',marginBottom:'18px'}}>Here's your attendance overview for today</p>

      <div style={{...card,padding:'22px',marginBottom:'16px'}}>
        <div style={{display:'flex',flexWrap:'wrap',gap:'20px',alignItems:'center'}}>
          <div style={{flex:1,minWidth:'200px'}}>
            <div style={{fontSize:'10px',fontWeight:'700',color:'#475569',letterSpacing:'.1em',textTransform:'uppercase',marginBottom:'10px'}}>Today's Status</div>
            <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'10px'}}>
              <div style={{width:'10px',height:'10px',borderRadius:'50%',background: checkedIn ? '#10b981' : '#475569',transition:'background .3s'}} />
              <span style={{fontSize:'17px',fontWeight:'700',color: checkedIn ? '#34d399' : '#94a3b8'}}>{checkedIn ? 'Working' : 'Not checked in'}</span>
            </div>
            {checkedIn && <div style={{fontFamily:'monospace',fontSize:'32px',fontWeight:'700',color:'#fff',marginBottom:'6px'}}>{fmt(elapsed)}</div>}
            {checkedIn && <div style={{fontSize:'12px',color:'#94a3b8'}}>Expected check-out: <strong style={{color:'#fff'}}>06:00 PM</strong></div>}
          </div>
          <div style={{display:'flex',gap:'10px'}}>
            <button onClick={handleCheckIn} disabled={checkedIn} style={{display:'flex',alignItems:'center',gap:'6px',padding:'10px 18px',borderRadius:'9px',fontSize:'12px',fontWeight:'600',cursor: checkedIn ? 'not-allowed' : 'pointer',border:'none',background: checkedIn ? 'rgba(255,255,255,0.05)' : '#10b981',color: checkedIn ? '#475569' : '#fff',opacity: checkedIn ? .5 : 1}}>
              ↗ Check In
            </button>
            <button onClick={handleCheckOut} disabled={!checkedIn} style={{display:'flex',alignItems:'center',gap:'6px',padding:'10px 18px',borderRadius:'9px',fontSize:'12px',fontWeight:'600',cursor: !checkedIn ? 'not-allowed' : 'pointer',border:'1px solid rgba(255,255,255,0.08)',background: !checkedIn ? 'rgba(255,255,255,0.05)' : '#f43f5e',color: !checkedIn ? '#475569' : '#fff',opacity: !checkedIn ? .5 : 1}}>
              ↙ Check Out
            </button>
          </div>
        </div>
      </div>

      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:'12px',marginBottom:'16px'}}>
        <StatCard title="Working Days" value="22" subtitle="This month" icon="📅" color="indigo" trend={2} />
        <StatCard title="Present" value="19" subtitle="Days attended" icon="✓" color="emerald" />
        <StatCard title="Leaves Taken" value="3" subtitle="This month" icon="🌿" color="amber" />
        <StatCard title="Attendance %" value="86%" subtitle="Monthly rate" icon="📊" color="violet" trend={-4} />
      </div>

      <div style={{...card,padding:'20px'}}>
        <div style={{fontWeight:'600',color:'#fff',marginBottom:'14px'}}>Recent Activity</div>
        {[
          {dot:'#10b981',text:'Checked in',time:'09:02 AM'},
          {dot:'#6366f1',text:'Leave request approved',time:'Yesterday'},
          {dot:'#475569',text:'Checked out',time:'Yesterday 6:05 PM'},
          {dot:'#f59e0b',text:'Leave request submitted',time:'2 days ago'},
        ].map((a,i) => (
          <div key={i} style={{display:'flex',alignItems:'center',gap:'9px',padding:'7px 0'}}>
            <div style={{width:'6px',height:'6px',borderRadius:'50%',background:a.dot,flexShrink:0}} />
            <span style={{flex:1,fontSize:'12px',color:'#f1f5f9'}}>{a.text}</span>
            <span style={{fontSize:'10px',color:'#475569'}}>{a.time}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
