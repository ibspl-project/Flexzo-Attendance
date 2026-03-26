import { useState } from 'react'
import EmployeeTable from '../../components/EmployeeTable'
import { mockEmployees } from '../../services/api'

const card = {background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'14px'}
const depts = ['All','Engineering','Design','Marketing','HR','Finance']

export default function Employees() {
  const [employees, setEmployees] = useState(mockEmployees)
  const [search, setSearch] = useState('')
  const [dept, setDept] = useState('All')
  const [showModal, setShowModal] = useState(false)
  const [editEmp, setEditEmp] = useState(null)
  const [form, setForm] = useState({name:'',email:'',phone:'',department:'Engineering',role:'',status:'active'})

  const filtered = employees.filter(e =>
    (dept === 'All' || e.department === dept) &&
    (e.name.toLowerCase().includes(search.toLowerCase()) || e.email.toLowerCase().includes(search.toLowerCase()))
  )

  const openAdd = () => { setForm({name:'',email:'',phone:'',department:'Engineering',role:'',status:'active'}); setEditEmp(null); setShowModal(true) }
  const openEdit = emp => { setForm(emp); setEditEmp(emp); setShowModal(true) }
  const handleDelete = id => setEmployees(employees.filter(e => e.id !== id))
  const handleSave = () => {
    if (!form.name.trim()) return
    if (editEmp) {
      setEmployees(employees.map(e => e.id === editEmp.id ? { ...form, id: editEmp.id, avatar: form.name.split(' ').map(n=>n[0]).join('') } : e))
    } else {
      setEmployees([...employees, { ...form, id: Date.now(), avatar: form.name.split(' ').map(n=>n[0]).join('') }])
    }
    setShowModal(false)
  }

  return (
    <div>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'18px'}}>
        <div>
          <h1 style={{fontSize:'21px',fontWeight:'700',color:'#fff',marginBottom:'4px'}}>Employees</h1>
          <p style={{fontSize:'12px',color:'#94a3b8'}}>{employees.length} total employees</p>
        </div>
        <button onClick={openAdd} style={{display:'flex',alignItems:'center',gap:'6px',padding:'9px 16px',borderRadius:'9px',fontSize:'12px',fontWeight:'600',cursor:'pointer',border:'none',background:'#6366f1',color:'#fff'}}>+ Add Employee</button>
      </div>

      <div style={{display:'flex',gap:'8px',flexWrap:'wrap',marginBottom:'14px',alignItems:'center'}}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search employees..." style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'9px',padding:'7px 12px',fontSize:'12px',color:'#fff',outline:'none',fontFamily:'inherit',width:'220px'}} />
        {depts.map(d => (
          <div key={d} onClick={() => setDept(d)} style={{padding:'5px 12px',borderRadius:'7px',fontSize:'11px',fontWeight:'600',cursor:'pointer',border:'1px solid',borderColor: dept===d ? '#6366f1' : 'rgba(255,255,255,0.08)',background: dept===d ? '#6366f1' : 'rgba(255,255,255,0.04)',color: dept===d ? '#fff' : '#94a3b8'}}>{d}</div>
        ))}
      </div>

      <div style={{...card,padding:'20px'}}>
        <EmployeeTable employees={filtered} onEdit={openEdit} onDelete={handleDelete} />
        {filtered.length === 0 && <div style={{textAlign:'center',color:'#475569',padding:'24px'}}>No employees found</div>}
      </div>

      {showModal && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.65)',backdropFilter:'blur(5px)',zIndex:200,display:'flex',alignItems:'center',justifyContent:'center',padding:'14px'}} onClick={e => e.target===e.currentTarget&&setShowModal(false)}>
          <div style={{background:'#0f172a',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'16px',padding:'22px',width:'100%',maxWidth:'420px'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'18px'}}>
              <span style={{fontSize:'16px',fontWeight:'700',color:'#fff'}}>{editEmp ? 'Edit Employee' : 'Add Employee'}</span>
              <button onClick={() => setShowModal(false)} style={{background:'none',border:'none',color:'#94a3b8',cursor:'pointer',fontSize:'20px'}}>×</button>
            </div>
            {[['Full Name','name','text'],['Email','email','email'],['Phone','phone','tel'],['Role','role','text']].map(([label,key,type]) => (
              <div key={key} style={{marginBottom:'12px'}}>
                <label style={{display:'block',fontSize:'11px',color:'#94a3b8',marginBottom:'5px'}}>{label}</label>
                <input type={type} value={form[key]||''} onChange={e => setForm({...form,[key]:e.target.value})} style={{width:'100%',background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'9px',padding:'8px 12px',fontSize:'12px',color:'#fff',fontFamily:'inherit',outline:'none'}} />
              </div>
            ))}
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'10px',marginBottom:'12px'}}>
              <div>
                <label style={{display:'block',fontSize:'11px',color:'#94a3b8',marginBottom:'5px'}}>Department</label>
                <select value={form.department} onChange={e => setForm({...form,department:e.target.value})} style={{width:'100%',background:'#1e293b',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'9px',padding:'8px 12px',fontSize:'12px',color:'#fff',fontFamily:'inherit',outline:'none'}}>
                  {depts.filter(d=>d!=='All').map(d=><option key={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label style={{display:'block',fontSize:'11px',color:'#94a3b8',marginBottom:'5px'}}>Status</label>
                <select value={form.status} onChange={e => setForm({...form,status:e.target.value})} style={{width:'100%',background:'#1e293b',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'9px',padding:'8px 12px',fontSize:'12px',color:'#fff',fontFamily:'inherit',outline:'none'}}>
                  <option value="active">Active</option><option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div style={{display:'flex',gap:'8px'}}>
              <button onClick={() => setShowModal(false)} style={{flex:1,padding:'9px',borderRadius:'9px',fontSize:'12px',fontWeight:'600',cursor:'pointer',background:'rgba(255,255,255,0.05)',color:'#94a3b8',border:'1px solid rgba(255,255,255,0.08)'}}>Cancel</button>
              <button onClick={handleSave} style={{flex:1,padding:'9px',borderRadius:'9px',fontSize:'12px',fontWeight:'600',cursor:'pointer',background:'#6366f1',color:'#fff',border:'none'}}>{editEmp ? 'Update' : 'Add Employee'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
