const colors = {
  indigo: { bg:'rgba(99,102,241,0.15)', border:'rgba(99,102,241,0.3)', text:'#818cf8', glow:'rgba(99,102,241,0.1)' },
  emerald: { bg:'rgba(16,185,129,0.15)', border:'rgba(16,185,129,0.3)', text:'#34d399', glow:'rgba(16,185,129,0.1)' },
  amber: { bg:'rgba(245,158,11,0.15)', border:'rgba(245,158,11,0.3)', text:'#fbbf24', glow:'rgba(245,158,11,0.1)' },
  rose: { bg:'rgba(244,63,94,0.15)', border:'rgba(244,63,94,0.3)', text:'#fb7185', glow:'rgba(244,63,94,0.1)' },
  violet: { bg:'rgba(139,92,246,0.15)', border:'rgba(139,92,246,0.3)', text:'#a78bfa', glow:'rgba(139,92,246,0.1)' },
}

export default function StatCard({ title, value, subtitle, icon, color = 'indigo', trend }) {
  const c = colors[color] || colors.indigo
  return (
    <div style={{background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'14px',padding:'16px',position:'relative',overflow:'hidden',cursor:'default',transition:'all .2s',boxShadow:`0 8px 24px ${c.glow}`}}>
      <div style={{position:'absolute',top:'-18px',right:'-18px',width:'70px',height:'70px',borderRadius:'50%',background:c.bg,opacity:.6}} />
      <div style={{fontSize:'10px',fontWeight:'700',color:'#475569',letterSpacing:'.1em',textTransform:'uppercase',marginBottom:'8px'}}>{title}</div>
      <div style={{fontSize:'26px',fontWeight:'700',color:'#fff',lineHeight:1}}>{value}</div>
      {subtitle && <div style={{fontSize:'11px',color:'#94a3b8',marginTop:'3px'}}>{subtitle}</div>}
      {trend !== undefined && (
        <div style={{fontSize:'11px',fontWeight:'600',marginTop:'5px',color: trend >= 0 ? '#34d399' : '#fb7185'}}>
          {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}% vs last month
        </div>
      )}
      {icon && (
        <div style={{position:'absolute',top:'14px',right:'14px',width:'36px',height:'36px',borderRadius:'9px',background:c.bg,border:`1px solid ${c.border}`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'16px',color:c.text}}>
          {icon}
        </div>
      )}
    </div>
  )
}
