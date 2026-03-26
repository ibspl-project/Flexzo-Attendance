import { useState } from 'react'

const card = {background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'14px'}

const myLeaves = [
  {id:1,type:'Sick Leave',from:'2024-03-06',to:'2024-03-06',days:1,status:'approved',reason:'Fever'},
  {id:2,type:'Casual Leave',from:'2024-03-15',to:'2024-03-16',days:2,status:'pending',reason:'Personal work'},
  {id:3,type:'Casual Leave',from:'2024-02-20',to:'2024-02-21',days:2,status:'rejected',reason:'Vacation'},
]

export default function Leave() {
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({type:'Sick Leave',from:'',to:'',reason:''})

  const badgeStyle = s => ({
    approved: {background:'rgba(16,185,129,0.15)',color:'#34d399',borderColor:'rgba(16,185,129,0.3)'},
    rejected: {background:'rgba(244,63,94,0.15)',color:'#fb7185',borderColor:'rgba(244,63,94,0.3)'},
    pending:  {background:'rgba(245,158,11,0.15)',color:'#fbbf24',borderColor:'rgba(245,158,11,0.3)'},
  }[s])

  return (
    <div>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'18px'}}>
        <div>
          <h1 style={{fontSize:'21px',fontWeight:'700',color:'#fff',marginBottom:'4px'}}>Leave Management</h1>
          <p style={{fontSize:'12px',color:'#94a3b8'}}>Apply and track your leaves</p>
        </div>
        <button onClick={() => setShowModal(true)} style={{display:'flex',alignItems:'center',gap:'6px',padding:'9px 16px',borderRadius:'9px',fontSize:'12px',fontWeight:'600',cursor:'pointer',border:'none',background:'#6366f1',color:'#fff'}}>
          + Apply Leave
        </button>
      </div>

      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'12px',marginBottom:'16px'}}>
        {[{label:'Sick Leave',used:3,total:12},{label:'Casual Leave',used:4,total:10}].map(b => (
          <div key={b.label} style={{...card,padding:'16px'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'8px'}}>
              <span style={{fontWeight:'600',color:'#fff',fontSize:'13px'}}>{b.label}</span>
              <span style={{fontSize:'20px',fontWeight:'700',color:'#fff'}}>{b.total-b.used}<span style={{fontSize:'12px',color:'#94a3b8',fontWeight:'400'}}>/{b.total}</span></span>
            </div>
            <div style={{background:'rgba(255,255,255,0.07)',borderRadius:'99px',height:'5px',overflow:'hidden',marginBottom:'6px'}}>
              <div style={{height:'5px',borderRadius:'99px',background:'linear-gradient(90deg,#6366f1,#8b5cf6)',width:`${((b.total-b.used)/b.total)*100}%`,transition:'width .6s ease'}} />
            </div>
            <div style={{fontSize:'11px',color:'#475569'}}>{b.used} used · {b.total-b.used} remaining</div>
          </div>
        ))}
      </div>

      <div style={{...card,padding:'20px'}}>
        <div style={{fontWeight:'600',color:'#fff',marginBottom:'14px'}}>My Leave Requests</div>
        {myLeaves.map(l => (
          <div key={l.id} style={{display:'flex',alignItems:'center',gap:'10px',padding:'12px',borderRadius:'10px',background:'rgba(255,255,255,0.03)',border:'1px solid rgba(255,255,255,0.05)',marginBottom:'7px'}}>
            <div style={{flex:1}}>
              <div style={{display:'flex',alignItems:'center',gap:'6px',marginBottom:'3px'}}>
                <span style={{fontWeight:'600',fontSize:'12px',color:'#fff'}}>{l.type}</span>
                <span style={{display:'inline-flex',fontSize:'10px',fontWeight:'600',padding:'1px 7px',borderRadius:'99px',background:'rgba(14,165,233,0.15)',color:'#38bdf8',border:'1px solid rgba(14,165,233,0.3)'}}>{l.days} day{l.days>1?'s':''}</span>
              </div>
              <div style={{fontSize:'10px',color:'#475569'}}>{l.from} → {l.to}</div>
              <div style={{fontSize:'10px',color:'#475569',marginTop:'1px'}}>{l.reason}</div>
            </div>
            <span style={{display:'inline-flex',fontSize:'11px',fontWeight:'600',padding:'2px 9px',borderRadius:'99px',border:'1px solid',...badgeStyle(l.status)}}>{l.status}</span>
          </div>
        ))}
      </div>

      {showModal && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.65)',backdropFilter:'blur(5px)',zIndex:200,display:'flex',alignItems:'center',justifyContent:'center',padding:'14px'}} onClick={e => e.target===e.currentTarget&&setShowModal(false)}>
          <div style={{background:'#0f172a',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'16px',padding:'22px',width:'100%',maxWidth:'420px'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'18px'}}>
              <span style={{fontSize:'16px',fontWeight:'700',color:'#fff'}}>Apply for Leave</span>
              <button onClick={() => setShowModal(false)} style={{background:'none',border:'none',color:'#94a3b8',cursor:'pointer',fontSize:'20px'}}>×</button>
            </div>
            {[['Leave Type','type','select'],['From Date','from','date'],['To Date','to','date']].map(([label,key,type]) => (
              <div key={key} style={{marginBottom:'12px'}}>
                <label style={{display:'block',fontSize:'11px',color:'#94a3b8',marginBottom:'5px'}}>{label}</label>
                {type==='select' ? (
                  <select value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})} style={{width:'100%',background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'9px',padding:'8px 12px',fontSize:'12px',color:'#fff',fontFamily:'inherit',outline:'none'}}>
                    <option>Sick Leave</option><option>Casual Leave</option>
                  </select>
                ) : (
                  <input type={type} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})} style={{width:'100%',background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'9px',padding:'8px 12px',fontSize:'12px',color:'#fff',fontFamily:'inherit',outline:'none'}} />
                )}
              </div>
            ))}
            <div style={{marginBottom:'12px'}}>
              <label style={{display:'block',fontSize:'11px',color:'#94a3b8',marginBottom:'5px'}}>Reason</label>
              <textarea value={form.reason} onChange={e=>setForm({...form,reason:e.target.value})} rows={3} placeholder="Brief reason..." style={{width:'100%',background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'9px',padding:'8px 12px',fontSize:'12px',color:'#fff',fontFamily:'inherit',outline:'none',resize:'none'}} />
            </div>
            <div style={{display:'flex',gap:'8px'}}>
              <button onClick={()=>setShowModal(false)} style={{flex:1,padding:'9px',borderRadius:'9px',fontSize:'12px',fontWeight:'600',cursor:'pointer',background:'rgba(255,255,255,0.05)',color:'#94a3b8',border:'1px solid rgba(255,255,255,0.08)'}}>Cancel</button>
              <button onClick={()=>setShowModal(false)} style={{flex:1,padding:'9px',borderRadius:'9px',fontSize:'12px',fontWeight:'600',cursor:'pointer',background:'#6366f1',color:'#fff',border:'none'}}>Submit Request</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
