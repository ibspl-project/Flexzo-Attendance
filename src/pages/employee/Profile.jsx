import { useState } from 'react'

const card = {background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'14px'}

export default function EmployeeProfile() {
  const [editing, setEditing] = useState(false)
  const [profile, setProfile] = useState({name:'Aria Chen',email:'aria.chen@nexus.io',phone:'+1 555 0101',department:'Engineering',role:'Senior Engineer'})

  return (
    <div style={{maxWidth:'600px'}}>
      <h1 style={{fontSize:'21px',fontWeight:'700',color:'#fff',marginBottom:'4px'}}>My Profile</h1>
      <p style={{fontSize:'12px',color:'#94a3b8',marginBottom:'18px'}}>Manage your personal information</p>

      <div style={{...card,padding:'18px',marginBottom:'12px',display:'flex',alignItems:'center',gap:'14px'}}>
        <div style={{width:'68px',height:'68px',borderRadius:'14px',background:'linear-gradient(135deg,#6366f1,#8b5cf6)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'20px',fontWeight:'700',color:'#fff',flexShrink:0,position:'relative'}}>
          AC
          <div style={{position:'absolute',bottom:'-3px',right:'-3px',width:'20px',height:'20px',borderRadius:'5px',background:'#0f172a',border:'1px solid rgba(255,255,255,0.08)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'10px',cursor:'pointer'}}>📷</div>
        </div>
        <div style={{flex:1}}>
          <div style={{fontSize:'18px',fontWeight:'700',color:'#fff'}}>{profile.name}</div>
          <div style={{fontSize:'12px',color:'#94a3b8',marginTop:'2px'}}>{profile.role} · {profile.department}</div>
          <div style={{fontSize:'11px',color:'#475569',marginTop:'4px'}}>Employee since 2022-03-15</div>
        </div>
        <button onClick={() => setEditing(!editing)} style={{padding:'7px 14px',borderRadius:'8px',fontSize:'11px',fontWeight:'600',cursor:'pointer',background:'rgba(255,255,255,0.05)',color: editing ? '#34d399' : '#94a3b8',border:'1px solid rgba(255,255,255,0.08)'}}>
          {editing ? '✓ Save' : '✏ Edit'}
        </button>
      </div>

      <div style={{...card,padding:'20px',marginBottom:'12px'}}>
        <div style={{fontWeight:'600',color:'#fff',marginBottom:'14px'}}>Personal Information</div>
        {[['Full Name','name'],['Email','email'],['Phone','phone'],['Department','department'],['Role','role']].map(([label,key]) => (
          <div key={key} style={{marginBottom:'14px'}}>
            <div style={{fontSize:'11px',color:'#475569',marginBottom:'3px'}}>{label}</div>
            {editing ? (
              <input value={profile[key]} onChange={e => setProfile({...profile,[key]:e.target.value})} style={{width:'100%',background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'9px',padding:'8px 12px',fontSize:'12px',color:'#fff',fontFamily:'inherit',outline:'none'}} />
            ) : (
              <div style={{fontSize:'13px',color:'#fff',fontWeight:'500'}}>{profile[key]}</div>
            )}
          </div>
        ))}
      </div>

      <div style={{...card,padding:'18px'}}>
        <div style={{display:'flex',alignItems:'center',gap:'12px',marginBottom:'12px'}}>
          <div style={{width:'40px',height:'40px',borderRadius:'10px',background:'rgba(99,102,241,0.15)',border:'1px solid rgba(99,102,241,0.25)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'18px'}}>🖐</div>
          <div style={{flex:1}}>
            <div style={{fontWeight:'600',color:'#fff',fontSize:'13px'}}>Face Recognition</div>
            <div style={{fontSize:'11px',color:'#94a3b8',marginTop:'1px'}}>Set up biometric attendance tracking</div>
          </div>
          <button style={{padding:'6px 12px',borderRadius:'8px',fontSize:'11px',fontWeight:'600',cursor:'pointer',background:'rgba(255,255,255,0.05)',color:'#94a3b8',border:'1px solid rgba(255,255,255,0.08)'}}>Setup</button>
        </div>
        <div style={{padding:'10px 14px',borderRadius:'10px',background:'rgba(99,102,241,0.08)',border:'1px solid rgba(99,102,241,0.2)',fontSize:'12px',color:'#818cf8'}}>
          ⚡ Face recognition for attendance check-in is coming soon!
        </div>
      </div>
    </div>
  )
}
