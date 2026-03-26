import { useState } from 'react'
import { mockHolidays } from '../../services/api'

export default function Holidays() {
  const [holidays, setHolidays] = useState(mockHolidays)
  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [form, setForm] = useState({name:'',date:'',type:'National'})

  const openAdd = () => { setForm({name:'',date:'',type:'National'}); setEditItem(null); setShowModal(true) }
  const openEdit = h => { setForm(h); setEditItem(h); setShowModal(true) }
  const handleDelete = id => setHolidays(holidays.filter(h => h.id!==id))
  const handleSave = () => {
    if (!form.name.trim()) return
    if (editItem) setHolidays(holidays.map(h => h.id===editItem.id ? {...form,id:editItem.id} : h))
    else setHolidays([...holidays, {...form,id:Date.now()}])
    setShowModal(false)
  }

  const fmtDate = d => { try { const dt = new Date(d+'T00:00:00'); return dt.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}) } catch { return d } }

  return (
    <div>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'18px'}}>
        <div>
          <h1 style={{fontSize:'21px',fontWeight:'700',color:'#fff',marginBottom:'4px'}}>Holidays</h1>
          <p style={{fontSize:'12px',color:'#94a3b8'}}>{holidays.length} holidays this year</p>
        </div>
        <button onClick={openAdd} style={{display:'flex',alignItems:'center',gap:'6px',padding:'9px 16px',borderRadius:'9px',fontSize:'12px',fontWeight:'600',cursor:'pointer',border:'none',background:'#6366f1',color:'#fff'}}>+ Add Holiday</button>
      </div>

      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))',gap:'10px'}}>
        {holidays.map(h => (
          <div key={h.id} style={{padding:'14px',borderRadius:'12px',background:'rgba(255,255,255,0.03)',border:'1px solid rgba(255,255,255,0.05)',display:'flex',alignItems:'center',gap:'10px',transition:'all .15s'}}
            onMouseEnter={e=>{e.currentTarget.style.borderColor='rgba(255,255,255,0.1)';e.currentTarget.querySelector('.ha').style.opacity='1'}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor='rgba(255,255,255,0.05)';e.currentTarget.querySelector('.ha').style.opacity='0'}}>
            <div style={{width:'38px',height:'38px',borderRadius:'9px',background:'rgba(99,102,241,0.15)',border:'1px solid rgba(99,102,241,0.2)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'16px',flexShrink:0}}>📅</div>
            <div style={{flex:1}}>
              <div style={{fontWeight:'600',fontSize:'12px',color:'#fff'}}>{h.name}</div>
              <div style={{fontSize:'10px',color:'#475569',marginTop:'2px'}}>{fmtDate(h.date)}</div>
              <div style={{marginTop:'5px'}}>
                <span style={{display:'inline-flex',fontSize:'10px',fontWeight:'600',padding:'1px 7px',borderRadius:'99px',border:'1px solid',...(h.type==='National'?{background:'rgba(14,165,233,0.15)',color:'#38bdf8',borderColor:'rgba(14,165,233,0.3)'}:{background:'rgba(16,185,129,0.15)',color:'#34d399',borderColor:'rgba(16,185,129,0.3)'})}}>{h.type}</span>
              </div>
            </div>
            <div className="ha" style={{display:'flex',gap:'3px',opacity:0,transition:'opacity .15s'}}>
              <button onClick={()=>openEdit(h)} style={{background:'none',border:'none',color:'#64748b',cursor:'pointer',padding:'4px',borderRadius:'6px',fontSize:'12px'}}>✏</button>
              <button onClick={()=>handleDelete(h.id)} style={{background:'none',border:'none',color:'#64748b',cursor:'pointer',padding:'4px',borderRadius:'6px',fontSize:'12px'}}>🗑</button>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.65)',backdropFilter:'blur(5px)',zIndex:200,display:'flex',alignItems:'center',justifyContent:'center',padding:'14px'}} onClick={e=>e.target===e.currentTarget&&setShowModal(false)}>
          <div style={{background:'#0f172a',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'16px',padding:'22px',width:'100%',maxWidth:'380px'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'18px'}}>
              <span style={{fontSize:'16px',fontWeight:'700',color:'#fff'}}>{editItem?'Edit Holiday':'Add Holiday'}</span>
              <button onClick={()=>setShowModal(false)} style={{background:'none',border:'none',color:'#94a3b8',cursor:'pointer',fontSize:'20px'}}>×</button>
            </div>
            {[['Holiday Name','name','text'],['Date','date','date']].map(([l,k,t])=>(
              <div key={k} style={{marginBottom:'12px'}}>
                <label style={{display:'block',fontSize:'11px',color:'#94a3b8',marginBottom:'5px'}}>{l}</label>
                <input type={t} value={form[k]||''} onChange={e=>setForm({...form,[k]:e.target.value})} style={{width:'100%',background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'9px',padding:'8px 12px',fontSize:'12px',color:'#fff',fontFamily:'inherit',outline:'none'}} />
              </div>
            ))}
            <div style={{marginBottom:'14px'}}>
              <label style={{display:'block',fontSize:'11px',color:'#94a3b8',marginBottom:'5px'}}>Type</label>
              <select value={form.type} onChange={e=>setForm({...form,type:e.target.value})} style={{width:'100%',background:'#1e293b',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'9px',padding:'8px 12px',fontSize:'12px',color:'#fff',fontFamily:'inherit',outline:'none'}}>
                <option>National</option><option>Company</option><option>Regional</option>
              </select>
            </div>
            <div style={{display:'flex',gap:'8px'}}>
              <button onClick={()=>setShowModal(false)} style={{flex:1,padding:'9px',borderRadius:'9px',fontSize:'12px',fontWeight:'600',cursor:'pointer',background:'rgba(255,255,255,0.05)',color:'#94a3b8',border:'1px solid rgba(255,255,255,0.08)'}}>Cancel</button>
              <button onClick={handleSave} style={{flex:1,padding:'9px',borderRadius:'9px',fontSize:'12px',fontWeight:'600',cursor:'pointer',background:'#6366f1',color:'#fff',border:'none'}}>{editItem?'Update':'Add Holiday'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
