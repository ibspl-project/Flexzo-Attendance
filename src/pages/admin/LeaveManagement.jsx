import { useState } from 'react'
import LeaveRequests from '../../components/LeaveRequests'
import { mockLeaveRequests } from '../../services/api'

const card = {background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'14px'}

export default function LeaveManagement() {
  const [requests, setRequests] = useState(mockLeaveRequests)
  const [filter, setFilter] = useState('all')

  const approve = id => setRequests(requests.map(r => r.id===id ? {...r,status:'approved'} : r))
  const reject  = id => setRequests(requests.map(r => r.id===id ? {...r,status:'rejected'} : r))

  const filtered = filter==='all' ? requests : requests.filter(r => r.status===filter)
  const counts = { all:requests.length, pending:requests.filter(r=>r.status==='pending').length, approved:requests.filter(r=>r.status==='approved').length, rejected:requests.filter(r=>r.status==='rejected').length }

  return (
    <div>
      <h1 style={{fontSize:'21px',fontWeight:'700',color:'#fff',marginBottom:'4px'}}>Leave Management</h1>
      <p style={{fontSize:'12px',color:'#94a3b8',marginBottom:'18px'}}>Review and manage leave requests</p>

      <div style={{display:'flex',gap:'6px',flexWrap:'wrap',marginBottom:'14px'}}>
        {Object.entries(counts).map(([k,c]) => (
          <div key={k} onClick={() => setFilter(k)} style={{padding:'6px 14px',borderRadius:'8px',fontSize:'11px',fontWeight:'600',cursor:'pointer',border:'1px solid',borderColor:filter===k?'#6366f1':'rgba(255,255,255,0.08)',background:filter===k?'#6366f1':'rgba(255,255,255,0.04)',color:filter===k?'#fff':'#94a3b8',display:'flex',alignItems:'center',gap:'6px',textTransform:'capitalize'}}>
            {k} <span style={{fontSize:'10px',fontFamily:'monospace',padding:'1px 5px',borderRadius:'4px',background:'rgba(255,255,255,0.1)'}}>{c}</span>
          </div>
        ))}
      </div>

      <div style={{...card,padding:'20px'}}>
        <LeaveRequests requests={filtered} showActions={true} onApprove={approve} onReject={reject} />
        {filtered.length===0 && <div style={{textAlign:'center',color:'#475569',padding:'24px'}}>No requests found</div>}
      </div>
    </div>
  )
}
