import { useState } from 'react'

export default function EmployeeTable({ employees, onEdit, onDelete }) {
  return (
    <div style={{overflowX:'auto'}}>
      <table style={{width:'100%',borderCollapse:'collapse'}}>
        <thead>
          <tr style={{borderBottom:'1px solid rgba(255,255,255,0.08)'}}>
            {['Employee','Department','Role','Status','Actions'].map(h => (
              <th key={h} style={{textAlign:'left',fontSize:'10px',fontWeight:'700',color:'#475569',letterSpacing:'.1em',textTransform:'uppercase',padding:'9px 13px'}}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {employees.map(emp => (
            <tr key={emp.id} style={{borderBottom:'1px solid rgba(255,255,255,0.03)'}}>
              <td style={{padding:'10px 13px'}}>
                <div style={{display:'flex',alignItems:'center',gap:'9px'}}>
                  <div style={{width:'32px',height:'32px',borderRadius:'8px',background:'linear-gradient(135deg,#6366f1,#8b5cf6)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'10px',fontWeight:'700',color:'#fff',flexShrink:0}}>
                    {emp.avatar}
                  </div>
                  <div>
                    <div style={{fontWeight:'600',color:'#fff',fontSize:'12px'}}>{emp.name}</div>
                    <div style={{fontSize:'10px',color:'#475569'}}>{emp.email}</div>
                  </div>
                </div>
              </td>
              <td style={{padding:'10px 13px',fontSize:'12px',color:'#94a3b8'}}>{emp.department}</td>
              <td style={{padding:'10px 13px',fontSize:'12px',color:'#64748b'}}>{emp.role}</td>
              <td style={{padding:'10px 13px'}}>
                <span style={{display:'inline-flex',alignItems:'center',fontSize:'11px',fontWeight:'600',padding:'2px 9px',borderRadius:'99px',border:'1px solid',background: emp.status==='active' ? 'rgba(16,185,129,0.15)' : 'rgba(244,63,94,0.15)',color: emp.status==='active' ? '#34d399' : '#fb7185',borderColor: emp.status==='active' ? 'rgba(16,185,129,0.3)' : 'rgba(244,63,94,0.3)'}}>
                  {emp.status}
                </span>
              </td>
              <td style={{padding:'10px 13px'}}>
                <button onClick={() => onEdit?.(emp)} style={{background:'none',border:'none',color:'#64748b',cursor:'pointer',padding:'4px',borderRadius:'6px',fontSize:'13px',marginRight:'4px'}}>✏</button>
                <button onClick={() => onDelete?.(emp.id)} style={{background:'none',border:'none',color:'#64748b',cursor:'pointer',padding:'4px',borderRadius:'6px',fontSize:'13px'}}>🗑</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
