export default function LeaveRequests({ requests, showActions = false, onApprove, onReject }) {
  return (
    <div>
      {requests.map(req => (
        <div key={req.id} style={{display:'flex',alignItems:'center',gap:'10px',padding:'12px',borderRadius:'10px',background:'rgba(255,255,255,0.03)',border:'1px solid rgba(255,255,255,0.05)',marginBottom:'7px'}}>
          <div style={{width:'34px',height:'34px',borderRadius:'8px',background:'rgba(99,102,241,0.2)',border:'1px solid rgba(99,102,241,0.3)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'10px',fontWeight:'700',color:'#818cf8',flexShrink:0}}>
            {req.employee.split(' ').map(n => n[0]).join('')}
          </div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{display:'flex',alignItems:'center',gap:'6px',flexWrap:'wrap'}}>
              <span style={{fontWeight:'600',fontSize:'12px',color:'#fff'}}>{req.employee}</span>
              <span style={{display:'inline-flex',fontSize:'10px',fontWeight:'600',padding:'1px 7px',borderRadius:'99px',background:'rgba(14,165,233,0.15)',color:'#38bdf8',border:'1px solid rgba(14,165,233,0.3)'}}>{req.type}</span>
            </div>
            <div style={{fontSize:'10px',color:'#475569',marginTop:'2px'}}>{req.from} → {req.to} · {req.days} day{req.days > 1 ? 's' : ''}</div>
            <div style={{fontSize:'10px',color:'#475569',marginTop:'1px',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{req.reason}</div>
          </div>
          <div style={{flexShrink:0}}>
            {showActions && req.status === 'pending' ? (
              <div style={{display:'flex',gap:'5px'}}>
                <button onClick={() => onApprove?.(req.id)} style={{width:'28px',height:'28px',borderRadius:'7px',background:'rgba(16,185,129,0.15)',border:'1px solid rgba(16,185,129,0.3)',color:'#34d399',cursor:'pointer',fontSize:'13px'}}>✓</button>
                <button onClick={() => onReject?.(req.id)} style={{width:'28px',height:'28px',borderRadius:'7px',background:'rgba(244,63,94,0.15)',border:'1px solid rgba(244,63,94,0.3)',color:'#fb7185',cursor:'pointer',fontSize:'13px'}}>✗</button>
              </div>
            ) : (
              <span style={{
                display:'inline-flex',fontSize:'11px',fontWeight:'600',padding:'2px 9px',borderRadius:'99px',border:'1px solid',
                background: req.status==='approved' ? 'rgba(16,185,129,0.15)' : req.status==='rejected' ? 'rgba(244,63,94,0.15)' : 'rgba(245,158,11,0.15)',
                color: req.status==='approved' ? '#34d399' : req.status==='rejected' ? '#fb7185' : '#fbbf24',
                borderColor: req.status==='approved' ? 'rgba(16,185,129,0.3)' : req.status==='rejected' ? 'rgba(244,63,94,0.3)' : 'rgba(245,158,11,0.3)',
              }}>{req.status}</span>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
