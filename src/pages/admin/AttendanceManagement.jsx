import { useState } from 'react'
import { mockEmployees } from '../../services/api'

const card = {background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'14px'}
const depts = ['All','Engineering','Design','Marketing','HR','Finance']

export default function AttendanceManagement() {
  const [dept, setDept] = useState('All')
  const rows = mockEmployees
    .filter(e => dept==='All' || e.department===dept)
    .map((e,i) => ({ ...e, present: i%3!==2, checkIn: i%3!==2 ? `0${8+i%2}:${String(10+i*3).padStart(2,'0')}` : null, checkOut: i%3!==2 ? `1${7+i%2}:${String(30+i*2).padStart(2,'0')}` : null, hours: i%3!==2 ? `${8+i%2}h ${15+i*3}m` : '--' }))

  return (
    <div>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'18px'}}>
        <div>
          <h1 style={{fontSize:'21px',fontWeight:'700',color:'#fff',marginBottom:'4px'}}>Attendance Management</h1>
          <p style={{fontSize:'12px',color:'#94a3b8'}}>Monitor daily employee attendance</p>
        </div>
        <button style={{padding:'8px 14px',borderRadius:'9px',fontSize:'12px',fontWeight:'600',cursor:'pointer',background:'rgba(255,255,255,0.05)',color:'#94a3b8',border:'1px solid rgba(255,255,255,0.08)'}}>⬇ Export</button>
      </div>

      <div style={{...card,padding:'14px 18px',marginBottom:'14px',display:'flex',flexWrap:'wrap',gap:'10px',alignItems:'center'}}>
        <input type="date" defaultValue="2024-03-11" style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'9px',padding:'7px 12px',fontSize:'12px',color:'#fff',outline:'none'}} />
        <div style={{display:'flex',gap:'6px',flexWrap:'wrap'}}>
          {depts.map(d => <div key={d} onClick={()=>setDept(d)} style={{padding:'5px 12px',borderRadius:'7px',fontSize:'11px',fontWeight:'600',cursor:'pointer',border:'1px solid',borderColor:dept===d?'#6366f1':'rgba(255,255,255,0.08)',background:dept===d?'#6366f1':'rgba(255,255,255,0.04)',color:dept===d?'#fff':'#94a3b8'}}>{d}</div>)}
        </div>
        <div style={{marginLeft:'auto',display:'flex',gap:'8px'}}>
          <span style={{display:'inline-flex',fontSize:'11px',fontWeight:'600',padding:'2px 9px',borderRadius:'99px',border:'1px solid rgba(16,185,129,0.3)',background:'rgba(16,185,129,0.15)',color:'#34d399'}}>{rows.filter(r=>r.present).length} Present</span>
          <span style={{display:'inline-flex',fontSize:'11px',fontWeight:'600',padding:'2px 9px',borderRadius:'99px',border:'1px solid rgba(244,63,94,0.3)',background:'rgba(244,63,94,0.15)',color:'#fb7185'}}>{rows.filter(r=>!r.present).length} Absent</span>
        </div>
      </div>

      <div style={{...card,padding:'20px'}}>
        <div style={{overflowX:'auto'}}>
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead><tr style={{borderBottom:'1px solid rgba(255,255,255,0.08)'}}>
              {['Employee','Department','Check In','Check Out','Hours','Status'].map(h=><th key={h} style={{textAlign:'left',fontSize:'10px',fontWeight:'700',color:'#475569',letterSpacing:'.1em',textTransform:'uppercase',padding:'9px 13px'}}>{h}</th>)}
            </tr></thead>
            <tbody>
              {rows.map(e => (
                <tr key={e.id} style={{borderBottom:'1px solid rgba(255,255,255,0.03)'}}>
                  <td style={{padding:'10px 13px'}}>
                    <div style={{display:'flex',alignItems:'center',gap:'9px'}}>
                      <div style={{width:'30px',height:'30px',borderRadius:'7px',background:'rgba(99,102,241,0.2)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'10px',fontWeight:'700',color:'#818cf8'}}>{e.avatar}</div>
                      <span style={{fontSize:'12px',fontWeight:'500',color:'#fff'}}>{e.name}</span>
                    </div>
                  </td>
                  <td style={{padding:'10px 13px',fontSize:'12px',color:'#64748b'}}>{e.department}</td>
                  <td style={{padding:'10px 13px',fontSize:'12px',fontFamily:'monospace',color:'#94a3b8'}}>{e.checkIn||'—'}</td>
                  <td style={{padding:'10px 13px',fontSize:'12px',fontFamily:'monospace',color:'#94a3b8'}}>{e.checkOut||'—'}</td>
                  <td style={{padding:'10px 13px',fontSize:'12px',fontFamily:'monospace',color:'#64748b'}}>{e.hours}</td>
                  <td style={{padding:'10px 13px'}}>
                    <span style={{display:'inline-flex',fontSize:'11px',fontWeight:'600',padding:'2px 9px',borderRadius:'99px',border:'1px solid',background:e.present?'rgba(16,185,129,0.15)':'rgba(244,63,94,0.15)',color:e.present?'#34d399':'#fb7185',borderColor:e.present?'rgba(16,185,129,0.3)':'rgba(244,63,94,0.3)'}}>{e.present?'present':'absent'}</span>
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
