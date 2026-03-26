import { useApp } from '../context/AppContext'

export default function Toast() {
  const { toast } = useApp()
  if (!toast) return null
  const isError = toast.type === 'error'
  return (
    <div style={{
      position: 'fixed', bottom: 28, left: '50%', transform: 'translateX(-50%)',
      zIndex: 9999,
      background: isError ? '#1E293B' : '#15803D',
      color: '#fff',
      padding: '12px 22px',
      borderRadius: 12,
      fontSize: 13,
      fontWeight: 700,
      boxShadow: '0 8px 32px rgba(0,0,0,0.22)',
      display: 'flex', alignItems: 'center', gap: 9,
      animation: 'slideUp 0.25s ease',
      whiteSpace: 'nowrap',
      maxWidth: 'calc(100vw - 48px)',
    }}>
      <span style={{ fontSize: 16 }}>{isError ? '⚠' : '✓'}</span>
      {toast.msg}
      <style>{`@keyframes slideUp { from { opacity:0; transform: translateX(-50%) translateY(16px); } to { opacity:1; transform: translateX(-50%) translateY(0); } }`}</style>
    </div>
  )
}
