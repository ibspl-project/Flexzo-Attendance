import { useEffect, useRef } from 'react'
import { Chart, registerables } from 'chart.js'
import { monthlyAttendanceData } from '../../services/api'

Chart.register(...registerables)
const card = {background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'14px'}
const opts = { responsive:true, maintainAspectRatio:false, plugins:{legend:{labels:{color:'#94a3b8',font:{size:10}}},tooltip:{backgroundColor:'#1e293b',borderColor:'#334155',borderWidth:1}}, scales:{x:{grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:'#475569',font:{size:10}}},y:{grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:'#475569',font:{size:10}}}} }

function BarChart() {
  const ref = useRef()
  useEffect(() => {
    const c = new Chart(ref.current.getContext('2d'), { type:'bar', data:{ labels:monthlyAttendanceData.labels, datasets:[{label:'Present',data:monthlyAttendanceData.present,backgroundColor:'rgba(99,102,241,0.7)',borderRadius:5,borderSkipped:false},{label:'Absent',data:monthlyAttendanceData.absent,backgroundColor:'rgba(248,113,113,0.5)',borderRadius:5,borderSkipped:false}] }, options:opts })
    return () => c.destroy()
  }, [])
  return <canvas ref={ref} />
}

function LineChart() {
  const ref = useRef()
  useEffect(() => {
    const c = new Chart(ref.current.getContext('2d'), { type:'line', data:{ labels:monthlyAttendanceData.labels, datasets:[{label:'Sick Leave',data:[3,5,2,4,3,1,6,2,3,4,5,3],borderColor:'#f59e0b',backgroundColor:'rgba(245,158,11,0.1)',fill:true,tension:.4,borderWidth:2},{label:'Casual Leave',data:[2,3,4,2,5,3,2,4,2,3,2,4],borderColor:'#8b5cf6',backgroundColor:'rgba(139,92,246,0.1)',fill:true,tension:.4,borderWidth:2}] }, options:opts })
    return () => c.destroy()
  }, [])
  return <canvas ref={ref} />
}

export default function Reports() {
  return (
    <div>
      <h1 style={{fontSize:'21px',fontWeight:'700',color:'#fff',marginBottom:'4px'}}>Reports & Analytics</h1>
      <p style={{fontSize:'12px',color:'#94a3b8',marginBottom:'18px'}}>Workforce insights and metrics</p>

      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'14px',marginBottom:'14px'}}>
        <div style={{...card,padding:'20px'}}>
          <div style={{fontWeight:'600',color:'#fff',marginBottom:'12px'}}>Monthly Attendance</div>
          <div style={{height:'220px'}}><BarChart /></div>
        </div>
        <div style={{...card,padding:'20px'}}>
          <div style={{fontWeight:'600',color:'#fff',marginBottom:'12px'}}>Leave Statistics</div>
          <div style={{height:'220px'}}><LineChart /></div>
        </div>
      </div>

      <div style={{...card,padding:'20px'}}>
        <div style={{fontWeight:'600',color:'#fff',marginBottom:'14px'}}>Department Summary</div>
        <div style={{overflowX:'auto'}}>
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead><tr style={{borderBottom:'1px solid rgba(255,255,255,0.08)'}}>
              {['Department','Total','Present','Absent','On Leave','Attendance %'].map(h=><th key={h} style={{textAlign:'left',fontSize:'10px',fontWeight:'700',color:'#475569',letterSpacing:'.1em',textTransform:'uppercase',padding:'9px 13px'}}>{h}</th>)}
            </tr></thead>
            <tbody>
              {[['Engineering',18,17,1,0,94.4],['Design',8,7,0,1,92.0],['Marketing',10,9,1,0,88.0],['HR',6,5,0,1,90.0],['Finance',6,3,3,0,94.0]].map(([d,t,p,a,l,pct])=>(
                <tr key={d} style={{borderBottom:'1px solid rgba(255,255,255,0.03)'}}>
                  <td style={{padding:'10px 13px',fontSize:'12px',fontWeight:'600',color:'#fff'}}>{d}</td>
                  <td style={{padding:'10px 13px',fontSize:'12px',color:'#64748b'}}>{t}</td>
                  <td style={{padding:'10px 13px'}}><span style={{display:'inline-flex',fontSize:'11px',fontWeight:'600',padding:'2px 9px',borderRadius:'99px',background:'rgba(16,185,129,0.15)',color:'#34d399',border:'1px solid rgba(16,185,129,0.3)'}}>{p}</span></td>
                  <td style={{padding:'10px 13px'}}><span style={{display:'inline-flex',fontSize:'11px',fontWeight:'600',padding:'2px 9px',borderRadius:'99px',background:'rgba(244,63,94,0.15)',color:'#fb7185',border:'1px solid rgba(244,63,94,0.3)'}}>{a}</span></td>
                  <td style={{padding:'10px 13px'}}><span style={{display:'inline-flex',fontSize:'11px',fontWeight:'600',padding:'2px 9px',borderRadius:'99px',background:'rgba(245,158,11,0.15)',color:'#fbbf24',border:'1px solid rgba(245,158,11,0.3)'}}>{l}</span></td>
                  <td style={{padding:'10px 13px'}}>
                    <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
                      <div style={{width:'60px',background:'rgba(255,255,255,0.06)',borderRadius:'99px',height:'5px'}}><div style={{width:`${((pct-80)/20)*100}%`,height:'5px',background:'#6366f1',borderRadius:'99px'}} /></div>
                      <strong style={{fontSize:'12px',color:'#fff'}}>{pct}%</strong>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
