/**
 * CameraCheckIn.jsx  — v3 with Face Verification + Biometric Match
 * ─────────────────────────────────────────────────────────────────────────────
 * Phase flow:
 *   BRIEFING → LOADING → LIVE → COUNTDOWN → PREVIEW → VERIFYING → VERIFIED|REJECTED
 *   (onCapture called only after VERIFIED)
 *
 * Props:
 *   mode            'in' | 'out'
 *   employeeName    string
 *   userId          string | number  — used to look up biometric profile
 *   onCapture(photoDataUrl)          called after successful face verification
 *   onClose()
 * ─────────────────────────────────────────────────────────────────────────────
 */
import { useState, useEffect, useRef, useCallback } from 'react'
import { useApp } from '../context/AppContext'
import { THRESHOLD_STANDARD } from '../utils/FaceAuthEngine'

// ── helpers ───────────────────────────────────────────────────────────────────
function nowTime() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
}
function nowFull() {
  return new Date().toLocaleTimeString('en-IN', {
    hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:true,
  })
}

// ── phase machine ─────────────────────────────────────────────────────────────
const PHASE = {
  BRIEFING:   'briefing',
  LOADING:    'loading',
  LIVE:       'live',
  COUNTDOWN:  'countdown',
  PREVIEW:    'preview',
  VERIFYING:  'verifying',   // ← NEW: running face match
  VERIFIED:   'verified',    // ← NEW: match passed
  REJECTED:   'rejected',    // ← NEW: match failed
  ERROR:      'error',
}

// ── checklist items ───────────────────────────────────────────────────────────
const CHECKLIST = [
  { icon:'👁', label:'Look directly into the camera',       key:'look'   },
  { icon:'💡', label:'Make sure lighting is good',          key:'light'  },
  { icon:'🚫', label:'No mask, hat, or sunglasses',         key:'noMask' },
  { icon:'🧍', label:'Only you should be in the frame',     key:'alone'  },
  { icon:'📐', label:'Keep your face centred in the frame', key:'centre' },
]

// ── Score ring SVG ────────────────────────────────────────────────────────────
function ScoreRing({ score, color, size = 110 }) {
  const r = 42, circ = 2 * Math.PI * r
  const [displayScore, setDisplayScore] = useState(0)

  useEffect(() => {
    let n = 0
    const step = Math.ceil(score / 30)
    const id = setInterval(() => {
      n = Math.min(n + step, score)
      setDisplayScore(n)
      if (n >= score) clearInterval(id)
    }, 18)
    return () => clearInterval(id)
  }, [score])

  return (
    <div style={{ position:'relative', width:size, height:size }}>
      <svg viewBox="0 0 100 100" style={{ width:'100%', height:'100%', transform:'rotate(-90deg)' }}>
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="9"/>
        <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="9"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - displayScore / 100)}
          strokeLinecap="round"
          style={{ transition:'stroke-dashoffset 0.05s linear', filter:`drop-shadow(0 0 6px ${color}88)` }}
        />
      </svg>
      <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center' }}>
        <div style={{ fontSize:22, fontWeight:900, color:'#F1F5F9', lineHeight:1 }}>{displayScore}%</div>
        <div style={{ fontSize:9, fontWeight:700, color:'#64748B', marginTop:2, letterSpacing:'.06em' }}>MATCH</div>
      </div>
    </div>
  )
}

// ── Check row ─────────────────────────────────────────────────────────────────
function CheckRow({ icon, label, checked, delay }) {
  const [vis, setVis] = useState(false)
  useEffect(() => { const t = setTimeout(() => setVis(true), delay); return () => clearTimeout(t) }, [delay])
  return (
    <div style={{
      display:'flex', alignItems:'center', gap:13,
      padding:'10px 15px', borderRadius:12,
      background: checked ? 'rgba(34,197,94,0.10)' : 'rgba(255,255,255,0.04)',
      border:`1.5px solid ${checked ? 'rgba(34,197,94,0.28)' : 'rgba(255,255,255,0.08)'}`,
      opacity: vis ? 1 : 0, transform: vis ? 'none' : 'translateX(-12px)',
      transition:'opacity 0.32s ease, transform 0.32s ease, background 0.22s, border-color 0.22s',
    }}>
      <div style={{
        width:34, height:34, borderRadius:10, fontSize:16,
        display:'flex', alignItems:'center', justifyContent:'center',
        background: checked ? 'rgba(34,197,94,0.18)' : 'rgba(255,255,255,0.07)',
        flexShrink:0, transition:'background 0.22s',
      }}>{icon}</div>
      <span style={{ flex:1, fontSize:12.5, fontWeight:600, color: checked ? '#86EFAC' : '#94A3B8', transition:'color 0.22s' }}>{label}</span>
      <div style={{
        width:20, height:20, borderRadius:'50%', flexShrink:0,
        background: checked ? '#22C55E' : 'rgba(255,255,255,0.08)',
        border:`2px solid ${checked ? '#22C55E' : 'rgba(255,255,255,0.14)'}`,
        display:'flex', alignItems:'center', justifyContent:'center',
        transition:'all 0.22s', boxShadow: checked ? '0 0 8px rgba(34,197,94,0.45)' : 'none',
      }}>
        {checked && (
          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
            <path d="M1 4L3.5 6.5L9 1" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        )}
      </div>
    </div>
  )
}

// ── Face silhouette ───────────────────────────────────────────────────────────
function FaceSilhouette({ accent, size = 96 }) {
  return (
    <div style={{ position:'relative', width:size, height:size, flexShrink:0 }}>
      {[1,2,3].map(i => (
        <div key={i} style={{
          position:'absolute', inset:0, borderRadius:'50%',
          border:`1.5px solid ${accent}`,
          opacity:0, animation:`ringPulse 2.4s ease-out ${i*0.6}s infinite`,
        }}/>
      ))}
      <div style={{
        position:'absolute', inset:0, borderRadius:'50%',
        background:`radial-gradient(circle at 40% 35%, ${accent}28, ${accent}10)`,
        border:`2px solid ${accent}55`,
      }}/>
      <svg viewBox="0 0 96 96" style={{ position:'absolute', inset:0, width:'100%', height:'100%' }}>
        <ellipse cx="48" cy="42" rx="20" ry="24" fill={`${accent}18`} stroke={accent} strokeWidth="1.6"/>
        <rect x="43" y="64" width="10" height="8" rx="2.5" fill={`${accent}18`} stroke={accent} strokeWidth="1.3"/>
        <path d="M 18 86 Q 48 72 78 86" stroke={accent} strokeWidth="1.6" fill="none" strokeLinecap="round"/>
        <ellipse cx="40" cy="39" rx="3.5" ry="4" fill={accent} opacity="0.7"/>
        <ellipse cx="56" cy="39" rx="3.5" ry="4" fill={accent} opacity="0.7"/>
        <path d="M 48 44 Q 45 50 48 52 Q 51 50 48 44" stroke={accent} strokeWidth="1.1" fill="none"/>
        <path d="M 41 58 Q 48 63 55 58" stroke={accent} strokeWidth="1.6" fill="none" strokeLinecap="round"/>
        {[['M13,23 L13,13 L23,13'],['M83,23 L83,13 L73,13'],['M13,73 L13,83 L23,83'],['M83,73 L83,83 L73,83']].map((d,i)=>(
          <path key={i} d={d} stroke={accent} strokeWidth="2" fill="none" strokeLinecap="round"/>
        ))}
        <line x1="28" y1="42" x2="68" y2="42" stroke={accent} strokeWidth="0.7" strokeDasharray="3 2" opacity="0.5">
          <animate attributeName="y1" values="18;66;18" dur="2.4s" repeatCount="indefinite"/>
          <animate attributeName="y2" values="18;66;18" dur="2.4s" repeatCount="indefinite"/>
        </line>
      </svg>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function CameraCheckIn({ mode='in', employeeName='', userId, onCapture, onClose }) {
  const { verifyFace, hasFaceRegistered } = useApp()

  const videoRef  = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const timerRef  = useRef(null)

  const [phase,       setPhase]       = useState(PHASE.BRIEFING)
  const [captured,    setCaptured]    = useState(null)
  const [errMsg,      setErrMsg]      = useState('')
  const [count,       setCount]       = useState(3)
  const [flash,       setFlash]       = useState(false)
  const [visible,     setVisible]     = useState(false)
  const [facingMode,  setFacingMode]  = useState('user')
  const [checked,     setChecked]     = useState({})
  const [allChecked,  setAllChecked]  = useState(false)
  // verification state
  const [verifyScore,   setVerifyScore]   = useState(0)
  const [verifyMsg,     setVerifyMsg]     = useState('')
  const [retryCount,    setRetryCount]    = useState(0)
  const [isRegistered,  setIsRegistered]  = useState(true)

  const isIn      = mode === 'in'
  const accent    = isIn ? '#16A34A' : '#DC2626'
  const accentMid = isIn ? '#22C55E' : '#F87171'
  const modeLabel = isIn ? 'Check-In' : 'Check-Out'
  const modeIcon  = isIn ? '↗' : '↙'
  const modeBg    = isIn
    ? 'linear-gradient(135deg, #052e16 0%, #14532d 60%, #166534 100%)'
    : 'linear-gradient(135deg, #3b0006 0%, #7f1d1d 60%, #991b1b 100%)'

  // entrance animation + checklist ticks
  useEffect(() => {
    setTimeout(() => setVisible(true), 20)
    if (userId) setIsRegistered(hasFaceRegistered(userId))
  }, [userId, hasFaceRegistered])

  useEffect(() => {
    if (phase !== PHASE.BRIEFING) return
    const timers = CHECKLIST.map((item, i) =>
      setTimeout(() => {
        setChecked(prev => {
          const next = { ...prev, [item.key]: true }
          if (Object.keys(next).length === CHECKLIST.length) setAllChecked(true)
          return next
        })
      }, 600 + i * 260)
    )
    return () => timers.forEach(clearTimeout)
  }, [phase])

  // ── camera helpers ───────────────────────────────────────────────────────
  const stopStream = useCallback(() => {
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null }
    clearInterval(timerRef.current)
  }, [])

  const startCamera = useCallback(async (facing = 'user') => {
    stopStream()
    setPhase(PHASE.LOADING)
    setErrMsg('')

    // ── Step 1: request camera permission ──────────────────────────────
    // Separate getUserMedia errors from video-element errors so that a
    // successful stream grant never shows a false "permission denied" message.
    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
    } catch (err) {
      // Real getUserMedia failure — map to specific user-facing messages
      let msg = 'Could not access the camera.'
      if (err.name === 'NotFoundError')       msg = 'No camera found on this device.'
      if (err.name === 'NotAllowedError')      msg = 'Camera permission denied. Please allow access in your browser settings.'
      if (err.name === 'NotReadableError')     msg = 'Camera is already in use by another application.'
      if (err.name === 'OverconstrainedError') msg = 'Camera does not support the required settings.'
      if (err.name === 'AbortError')           msg = 'Camera initialisation was interrupted. Please try again.'
      setErrMsg(msg)
      setPhase(PHASE.ERROR)
      return  // ← stop here; never fall into video setup
    }

    // ── Step 2: stream obtained — attach to video element ──────────────
    // Any error below is a video-element issue, not a permission issue.
    // We always transition to PHASE.LIVE once the stream is active.
    streamRef.current = stream

    if (videoRef.current) {
      try {
        videoRef.current.srcObject = stream

        // Wait up to 3 s for metadata; proceed anyway on timeout
        await new Promise((resolve) => {
          const v = videoRef.current
          if (!v || v.readyState >= 1) { resolve(); return }
          v.onloadedmetadata = resolve
          setTimeout(resolve, 3000)
        })

        // play() can throw AbortError on rapid phase changes — ignore it
        await videoRef.current.play().catch(() => {})
      } catch {
        // Video setup error — stream is still live; transition to LIVE anyway
      }
    }

    // Stream is active regardless of video-element quirks
    setPhase(PHASE.LIVE)
  }, [stopStream])

  useEffect(() => () => stopStream(), [stopStream])

  // ── countdown → capture ─────────────────────────────────────────────────
  const startCountdown = () => {
    setPhase(PHASE.COUNTDOWN); setCount(3)
    let c = 3
    timerRef.current = setInterval(() => {
      c--; setCount(c)
      if (c <= 0) { clearInterval(timerRef.current); capturePhoto() }
    }, 1000)
  }

  const capturePhoto = () => {
    const video = videoRef.current, canvas = canvasRef.current
    if (!video || !canvas) return
    canvas.width  = video.videoWidth  || 640
    canvas.height = video.videoHeight || 480
    const ctx = canvas.getContext('2d')
    if (facingMode === 'user') { ctx.translate(canvas.width, 0); ctx.scale(-1, 1) }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
    setCaptured(dataUrl)
    setPhase(PHASE.PREVIEW)
    setFlash(true); setTimeout(() => setFlash(false), 320)
    stopStream()
  }

  // ── face verification ────────────────────────────────────────────────────
  const runVerification = async () => {
    if (!captured) return
    setPhase(PHASE.VERIFYING)

    // If user has no registered face profile → bypass with a notice
    if (!isRegistered) {
      await new Promise(r => setTimeout(r, 1200))  // brief "checking" feel
      setVerifyScore(0)
      setVerifyMsg('No face profile found — proceeding without verification.')
      setPhase(PHASE.VERIFIED)
      return
    }

    try {
      const result = await verifyFace(userId, captured, THRESHOLD_STANDARD)
      setVerifyScore(result.score)
      setVerifyMsg(result.message)

      if (result.verified || result.unregistered) {
        setPhase(PHASE.VERIFIED)
      } else {
        setPhase(PHASE.REJECTED)
      }
    } catch {
      setVerifyScore(0)
      setVerifyMsg('Verification error. Please try again.')
      setPhase(PHASE.REJECTED)
    }
  }

  const handleRetry = () => {
    setRetryCount(r => r + 1)
    setCaptured(null)
    setVerifyScore(0)
    setVerifyMsg('')
    startCamera(facingMode)
  }

  const handleConfirm = () => { stopStream(); onCapture(captured) }

  const handleClose = () => { stopStream(); setVisible(false); setTimeout(onClose, 220) }

  const flipCamera = () => {
    const next = facingMode==='user' ? 'environment' : 'user'
    setFacingMode(next); startCamera(next)
  }

  // ── step pill indicator ──────────────────────────────────────────────────
  const stepPhases = ['briefing', 'camera', 'verify']
  const stepActive = phase === PHASE.BRIEFING ? 0
    : (phase === PHASE.LOADING || phase === PHASE.LIVE || phase === PHASE.COUNTDOWN || phase === PHASE.PREVIEW) ? 1
    : 2

  // ══════════════════════════════════════════════════════════════════════════
  // ── BRIEFING SCREEN
  // ══════════════════════════════════════════════════════════════════════════
  const BriefingScreen = (
    <div style={{ background:'#0A0F1A' }}>
      {/* Hero */}
      <div style={{ padding:'26px 26px 22px', background:modeBg, position:'relative', overflow:'hidden' }}>
        <div style={{ position:'absolute', top:-50, right:-50, width:200, height:200, borderRadius:'50%', background:`${accent}14`, pointerEvents:'none' }}/>
        <div style={{ position:'absolute', bottom:-35, left:-35, width:150, height:150, borderRadius:'50%', background:`${accent}0a`, pointerEvents:'none' }}/>
        <div style={{ display:'flex', alignItems:'center', gap:20, position:'relative', zIndex:1 }}>
          <FaceSilhouette accent={accentMid} />
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:11, fontWeight:800, color:accentMid, textTransform:'uppercase', letterSpacing:'.1em', marginBottom:6 }}>Face Verification</div>
            <h2 style={{ fontSize:19, fontWeight:900, color:'#F1F5F9', letterSpacing:'-0.02em', lineHeight:1.2, margin:'0 0 8px' }}>
              Ready to {modeLabel}?
            </h2>
            <p style={{ fontSize:12, color:'#94A3B8', lineHeight:1.65, margin:0, fontWeight:500 }}>
              We'll capture your photo and verify your identity before recording attendance.
            </p>
          </div>
        </div>
      </div>

      {/* Checklist */}
      <div style={{ padding:'20px 22px 18px' }}>
        <div style={{ fontSize:10.5, fontWeight:700, color:'#475569', textTransform:'uppercase', letterSpacing:'.08em', marginBottom:10, display:'flex', alignItems:'center', gap:7 }}>
          <div style={{ width:17, height:17, borderRadius:'50%', background: allChecked ? '#22C55E' : 'rgba(255,255,255,0.1)', display:'flex', alignItems:'center', justifyContent:'center', transition:'background 0.3s' }}>
            {allChecked
              ? <svg width="9" height="7" viewBox="0 0 9 7" fill="none"><path d="M1 3.5L3 5.5L8 1" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
              : <div style={{ width:5, height:5, borderRadius:'50%', background:'#334155' }}/>
            }
          </div>
          Make sure you:
        </div>
        <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
          {CHECKLIST.map((item, i) => (
            <CheckRow key={item.key} icon={item.icon} label={item.label} checked={!!checked[item.key]} delay={i*70}/>
          ))}
        </div>
      </div>

      {/* Privacy */}
      <div style={{ margin:'0 22px 18px', padding:'10px 14px', borderRadius:11, background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)', display:'flex', gap:9 }}>
        <span style={{ fontSize:15, flexShrink:0, marginTop:1 }}>🔒</span>
        <p style={{ fontSize:11, color:'#475569', lineHeight:1.65, margin:0, fontWeight:500 }}>
          Your photo is processed locally. Only an encrypted biometric template is stored — never the raw image. Used solely for HR attendance verification.
        </p>
      </div>

      {/* CTA */}
      <div style={{ padding:'0 22px 22px', display:'flex', gap:10 }}>
        <button onClick={handleClose} style={{ flex:1, height:46, borderRadius:13, border:'1.5px solid rgba(255,255,255,0.1)', background:'rgba(255,255,255,0.05)', color:'#64748B', fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'inherit', transition:'all 0.17s' }}
          onMouseEnter={e => { e.currentTarget.style.background='rgba(255,255,255,0.09)'; e.currentTarget.style.color='#94A3B8' }}
          onMouseLeave={e => { e.currentTarget.style.background='rgba(255,255,255,0.05)'; e.currentTarget.style.color='#64748B' }}
        >Cancel</button>
        <button onClick={() => startCamera(facingMode)} style={{ flex:2.5, height:46, borderRadius:13, border:'none', background:`linear-gradient(135deg,${accent},${accentMid})`, color:'#fff', fontSize:14, fontWeight:800, cursor:'pointer', fontFamily:'inherit', display:'flex', alignItems:'center', justifyContent:'center', gap:8, boxShadow:`0 4px 18px ${accent}50`, transition:'all 0.22s ease', letterSpacing:'-0.01em' }}
          onMouseEnter={e => { e.currentTarget.style.transform='scale(1.02) translateY(-1px)'; e.currentTarget.style.boxShadow=`0 7px 26px ${accent}60` }}
          onMouseLeave={e => { e.currentTarget.style.transform='none'; e.currentTarget.style.boxShadow=`0 4px 18px ${accent}50` }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
          Open Camera
        </button>
      </div>
    </div>
  )

  // ══════════════════════════════════════════════════════════════════════════
  // ── CAMERA + PREVIEW + VERIFYING + VERIFIED + REJECTED SCREENS
  // ══════════════════════════════════════════════════════════════════════════
  const CameraScreen = (
    <div>
      {/* Viewport */}
      <div style={{ position:'relative', background:'#000', aspectRatio:'4/3', maxHeight:310, overflow:'hidden' }}>
        <video ref={videoRef} autoPlay playsInline muted style={{
          width:'100%', height:'100%', objectFit:'cover',
          display: phase===PHASE.LIVE||phase===PHASE.COUNTDOWN ? 'block' : 'none',
          transform: facingMode==='user' ? 'scaleX(-1)' : 'none',
        }}/>
        {captured && (phase===PHASE.PREVIEW||phase===PHASE.VERIFYING||phase===PHASE.VERIFIED||phase===PHASE.REJECTED) && (
          <img src={captured} alt="captured" style={{ width:'100%', height:'100%', objectFit:'cover', display:'block',
            filter: phase===PHASE.VERIFYING ? 'brightness(0.65)' : phase===PHASE.REJECTED ? 'brightness(0.5) saturate(0.3)' : 'none',
            transition:'filter 0.4s ease',
          }}/>
        )}
        <canvas ref={canvasRef} style={{ display:'none' }}/>

        {/* Loading */}
        {phase===PHASE.LOADING && (
          <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:14, background:'#0A0F1A' }}>
            <div style={{ width:50, height:50, border:`3px solid ${accent}33`, borderTopColor:accent, borderRadius:'50%', animation:'spin 0.8s linear infinite' }}/>
            <div style={{ fontSize:12.5, color:'#64748B', fontWeight:600 }}>Starting camera…</div>
          </div>
        )}

        {/* Error */}
        {phase===PHASE.ERROR && (
          <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:13, background:'#0A0F1A', padding:26 }}>
            <div style={{ fontSize:42 }}>📷</div>
            <div style={{ fontSize:13, fontWeight:700, color:'#FCA5A5', textAlign:'center', lineHeight:1.6 }}>{errMsg}</div>
            <div style={{ display:'flex', gap:9 }}>
              <button onClick={() => setPhase(PHASE.BRIEFING)} style={{ padding:'7px 16px', borderRadius:9, border:'1.5px solid rgba(255,255,255,0.14)', background:'transparent', color:'#94A3B8', fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>← Back</button>
              <button onClick={() => startCamera(facingMode)} style={{ padding:'7px 16px', borderRadius:9, border:`1.5px solid ${accent}`, background:`${accent}22`, color:accent, fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>↺ Retry</button>
            </div>
          </div>
        )}

        {/* Countdown */}
        {phase===PHASE.COUNTDOWN && (
          <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', background:'rgba(0,0,0,0.4)' }}>
            <div style={{ fontSize:96, fontWeight:900, color:'#fff', lineHeight:1, textShadow:`0 0 40px ${accent}, 0 0 80px ${accent}66`, animation:'countPop 0.4s cubic-bezier(0.34,1.56,0.64,1)' }}>
              {count||'📸'}
            </div>
          </div>
        )}

        {/* Guide frame (live only) */}
        {phase===PHASE.LIVE && (
          <div style={{ position:'absolute', inset:0, pointerEvents:'none' }}>
            {[{top:12,left:12,borderTop:`2.5px solid ${accent}`,borderLeft:`2.5px solid ${accent}`},{top:12,right:12,borderTop:`2.5px solid ${accent}`,borderRight:`2.5px solid ${accent}`},{bottom:12,left:12,borderBottom:`2.5px solid ${accent}`,borderLeft:`2.5px solid ${accent}`},{bottom:12,right:12,borderBottom:`2.5px solid ${accent}`,borderRight:`2.5px solid ${accent}`}].map((s,i)=>(
              <div key={i} style={{ position:'absolute', width:24, height:24, ...s, borderRadius:2 }}/>
            ))}
            <div style={{ position:'absolute', top:'11%', left:'50%', transform:'translateX(-50%)', width:118, height:140, border:`2px dashed ${accent}55`, borderRadius:'50%', animation:'guidePulse 2.5s ease-in-out infinite' }}/>
            <div style={{ position:'absolute', left:12, right:12, height:1.5, background:`linear-gradient(90deg,transparent,${accent}99,${accent},${accent}99,transparent)`, animation:'scanLine 2.4s ease-in-out infinite' }}/>
            <div style={{ position:'absolute', bottom:12, left:'50%', transform:'translateX(-50%)', display:'flex', alignItems:'center', gap:6, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(6px)', borderRadius:99, padding:'4px 13px', border:`1px solid ${accent}44` }}>
              <div style={{ width:6, height:6, borderRadius:'50%', background:accent, animation:'livePulse 1.4s ease-in-out infinite' }}/>
              <span style={{ fontSize:10, fontWeight:700, color:'#F1F5F9', letterSpacing:'.05em' }}>CAMERA LIVE</span>
            </div>
          </div>
        )}

        {/* Preview overlay */}
        {phase===PHASE.PREVIEW && (
          <div style={{ position:'absolute', inset:0, pointerEvents:'none', background:'linear-gradient(to top, rgba(0,0,0,0.5) 0%, transparent 50%)' }}>
            <div style={{ position:'absolute', bottom:12, left:'50%', transform:'translateX(-50%)', display:'flex', alignItems:'center', gap:6, background:'rgba(0,0,0,0.65)', backdropFilter:'blur(6px)', borderRadius:99, padding:'5px 16px', border:`1px solid ${accent}66` }}>
              <span style={{ fontSize:13 }}>✓</span>
              <span style={{ fontSize:10, fontWeight:700, color:accent, letterSpacing:'.05em' }}>PHOTO CAPTURED</span>
              <span style={{ fontSize:10, color:'#64748B', fontWeight:600 }}>· {nowTime()}</span>
            </div>
          </div>
        )}

        {/* VERIFYING overlay */}
        {phase===PHASE.VERIFYING && (
          <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:14, background:'rgba(0,0,0,0.55)', backdropFilter:'blur(3px)' }}>
            <div style={{ width:52, height:52, border:`3px solid ${accent}44`, borderTopColor:accent, borderRadius:'50%', animation:'spin 0.7s linear infinite' }}/>
            <div style={{ textAlign:'center' }}>
              <div style={{ fontSize:13.5, fontWeight:700, color:'#F1F5F9', marginBottom:4 }}>Verifying identity…</div>
              <div style={{ fontSize:11, color:'#64748B', fontWeight:500 }}>Comparing with registered profile</div>
            </div>
          </div>
        )}

        {/* VERIFIED overlay */}
        {phase===PHASE.VERIFIED && (
          <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', background:'rgba(0,0,0,0.35)' }}>
            <div style={{ textAlign:'center' }}>
              <div style={{ width:64, height:64, borderRadius:'50%', background:'linear-gradient(135deg,#16A34A,#22C55E)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 12px', boxShadow:'0 4px 24px rgba(22,163,74,0.6)', animation:'successPop 0.45s cubic-bezier(0.34,1.56,0.64,1)' }}>
                <svg width="28" height="22" viewBox="0 0 28 22" fill="none"><path d="M2 11L10 19L26 3" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
              <div style={{ fontSize:13, fontWeight:800, color:'#fff', textShadow:'0 2px 8px rgba(0,0,0,0.5)' }}>Identity Verified ✓</div>
            </div>
          </div>
        )}

        {/* REJECTED overlay */}
        {phase===PHASE.REJECTED && (
          <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', background:'rgba(0,0,0,0.55)' }}>
            <div style={{ textAlign:'center' }}>
              <div style={{ width:64, height:64, borderRadius:'50%', background:'linear-gradient(135deg,#DC2626,#F87171)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 12px', boxShadow:'0 4px 24px rgba(220,38,38,0.6)', animation:'successPop 0.45s cubic-bezier(0.34,1.56,0.64,1)' }}>
                <svg width="26" height="26" viewBox="0 0 26 26" fill="none"><path d="M5 5L21 21M21 5L5 21" stroke="#fff" strokeWidth="3.5" strokeLinecap="round"/></svg>
              </div>
              <div style={{ fontSize:13, fontWeight:800, color:'#fff', textShadow:'0 2px 8px rgba(0,0,0,0.5)' }}>Verification Failed</div>
            </div>
          </div>
        )}
      </div>

      {/* ── Action bar ── */}
      <div style={{ padding:'16px 20px', background:'#0F172A', borderTop:'1px solid rgba(255,255,255,0.06)' }}>

        {/* LIVE / COUNTDOWN */}
        {(phase===PHASE.LIVE||phase===PHASE.COUNTDOWN) && (
          <div style={{ display:'flex', alignItems:'center', gap:9 }}>
            <button onClick={() => { stopStream(); setPhase(PHASE.BRIEFING) }} title="Back" style={{ width:42, height:42, borderRadius:11, background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.1)', color:'#64748B', fontSize:15, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', transition:'all 0.15s', flexShrink:0 }}
              onMouseEnter={e=>{e.currentTarget.style.background='rgba(255,255,255,0.11)';e.currentTarget.style.color='#94A3B8'}}
              onMouseLeave={e=>{e.currentTarget.style.background='rgba(255,255,255,0.06)';e.currentTarget.style.color='#64748B'}}
            >←</button>
            <button onClick={flipCamera} disabled={phase===PHASE.COUNTDOWN} style={{ width:42, height:42, borderRadius:11, background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.1)', color:'#94A3B8', fontSize:16, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', transition:'all 0.15s', flexShrink:0 }}
              onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,0.11)'}
              onMouseLeave={e=>e.currentTarget.style.background='rgba(255,255,255,0.06)'}
            >🔄</button>
            <button onClick={startCountdown} disabled={phase===PHASE.COUNTDOWN} style={{ flex:1, height:44, borderRadius:13, border:'none', background: phase===PHASE.COUNTDOWN ? 'rgba(255,255,255,0.06)' : 'linear-gradient(135deg,#2563EB,#3B82F6)', color:'#fff', fontSize:13.5, fontWeight:800, cursor: phase===PHASE.COUNTDOWN?'not-allowed':'pointer', fontFamily:'inherit', display:'flex', alignItems:'center', justifyContent:'center', gap:7, boxShadow: phase===PHASE.COUNTDOWN?'none':'0 3px 14px rgba(37,99,235,0.45)', transition:'all 0.2s' }}
              onMouseEnter={e=>{if(phase!==PHASE.COUNTDOWN){e.currentTarget.style.transform='scale(1.02)';e.currentTarget.style.boxShadow='0 5px 20px rgba(37,99,235,0.55)'}}}
              onMouseLeave={e=>{e.currentTarget.style.transform='scale(1)';e.currentTarget.style.boxShadow='0 3px 14px rgba(37,99,235,0.45)'}}
            >
              {phase===PHASE.COUNTDOWN
                ? <><span style={{fontFamily:'monospace',fontSize:19,fontWeight:900}}>{count}</span> — Hold still…</>
                : <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg> Capture Photo</>
              }
            </button>
          </div>
        )}

        {/* PREVIEW → shows Verify button */}
        {phase===PHASE.PREVIEW && (
          <div>
            <div style={{ display:'flex', gap:9, marginBottom:10 }}>
              <button onClick={handleRetry} style={{ flex:1, height:44, borderRadius:13, background:'rgba(255,255,255,0.06)', border:'1.5px solid rgba(255,255,255,0.11)', color:'#CBD5E1', fontSize:12.5, fontWeight:700, cursor:'pointer', fontFamily:'inherit', display:'flex', alignItems:'center', justifyContent:'center', gap:6, transition:'all 0.17s' }}
                onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,0.10)'}
                onMouseLeave={e=>e.currentTarget.style.background='rgba(255,255,255,0.06)'}
              ><span style={{fontSize:15}}>↺</span> Retake</button>
              <button onClick={runVerification} style={{ flex:2.2, height:44, borderRadius:13, border:'none', background:`linear-gradient(135deg,${accent},${accentMid})`, color:'#fff', fontSize:13.5, fontWeight:800, cursor:'pointer', fontFamily:'inherit', display:'flex', alignItems:'center', justifyContent:'center', gap:7, boxShadow:`0 3px 16px ${accent}44`, transition:'all 0.2s', letterSpacing:'-0.01em' }}
                onMouseEnter={e=>{e.currentTarget.style.transform='scale(1.02)';e.currentTarget.style.boxShadow=`0 5px 22px ${accent}55`}}
                onMouseLeave={e=>{e.currentTarget.style.transform='scale(1)';e.currentTarget.style.boxShadow=`0 3px 16px ${accent}44`}}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                Verify Identity
              </button>
            </div>
            <div style={{ textAlign:'center', fontSize:11, color:'#334155', fontWeight:500 }}>
              {isRegistered ? 'Your photo will be matched against your registered face profile' : 'No face profile — tap Verify to proceed without matching'}
            </div>
          </div>
        )}

        {/* VERIFYING — spinner only, no buttons */}
        {phase===PHASE.VERIFYING && (
          <div style={{ textAlign:'center', padding:'4px 0' }}>
            <div style={{ fontSize:12, color:'#475569', fontWeight:600 }}>Analysing facial features…</div>
          </div>
        )}

        {/* VERIFIED */}
        {phase===PHASE.VERIFIED && (
          <div>
            {/* Score display */}
            {isRegistered && verifyScore > 0 && (
              <div style={{ display:'flex', alignItems:'center', gap:14, padding:'12px 14px', borderRadius:14, background:'rgba(22,163,74,0.08)', border:'1px solid rgba(22,163,74,0.22)', marginBottom:12 }}>
                <ScoreRing score={verifyScore} color="#22C55E" size={72}/>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:13.5, fontWeight:800, color:'#86EFAC', marginBottom:4 }}>✓ Identity Confirmed</div>
                  <div style={{ fontSize:11.5, color:'#64748B', lineHeight:1.6, fontWeight:500 }}>{verifyMsg}</div>
                  <div style={{ fontSize:10.5, color:'#475569', marginTop:5, fontWeight:600 }}>Threshold: {Math.round(THRESHOLD_STANDARD*100)}% · Achieved: {verifyScore}%</div>
                </div>
              </div>
            )}
            {!isRegistered && (
              <div style={{ padding:'10px 14px', borderRadius:12, background:'rgba(245,158,11,0.1)', border:'1px solid rgba(245,158,11,0.25)', marginBottom:12 }}>
                <div style={{ fontSize:12.5, fontWeight:700, color:'#FCD34D', marginBottom:3 }}>⚠ No face profile registered</div>
                <div style={{ fontSize:11.5, color:'#64748B', fontWeight:500, lineHeight:1.6 }}>Proceeding without biometric verification. Register your face from your profile page.</div>
              </div>
            )}
            <button onClick={handleConfirm} style={{ width:'100%', height:46, borderRadius:13, border:'none', background:`linear-gradient(135deg,${accent},${accentMid})`, color:'#fff', fontSize:14, fontWeight:800, cursor:'pointer', fontFamily:'inherit', display:'flex', alignItems:'center', justifyContent:'center', gap:8, boxShadow:`0 3px 18px ${accent}44`, transition:'all 0.2s' }}
              onMouseEnter={e=>{e.currentTarget.style.transform='scale(1.02) translateY(-1px)';e.currentTarget.style.boxShadow=`0 6px 26px ${accent}55`}}
              onMouseLeave={e=>{e.currentTarget.style.transform='none';e.currentTarget.style.boxShadow=`0 3px 18px ${accent}44`}}
            ><span style={{fontSize:16}}>✓</span> Confirm {modeLabel}</button>
          </div>
        )}

        {/* REJECTED */}
        {phase===PHASE.REJECTED && (
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:14, padding:'12px 14px', borderRadius:14, background:'rgba(220,38,38,0.08)', border:'1px solid rgba(220,38,38,0.22)', marginBottom:12 }}>
              <ScoreRing score={verifyScore} color="#F87171" size={72}/>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:13.5, fontWeight:800, color:'#FCA5A5', marginBottom:4 }}>✗ Verification Failed</div>
                <div style={{ fontSize:11.5, color:'#64748B', lineHeight:1.6, fontWeight:500 }}>{verifyMsg}</div>
                {retryCount >= 2 && (
                  <div style={{ fontSize:11, color:'#F59E0B', marginTop:5, fontWeight:600 }}>💡 Tip: Ensure good lighting and face the camera directly</div>
                )}
              </div>
            </div>
            <div style={{ display:'flex', gap:9 }}>
              <button onClick={handleClose} style={{ flex:1, height:44, borderRadius:13, background:'rgba(255,255,255,0.05)', border:'1.5px solid rgba(255,255,255,0.1)', color:'#64748B', fontSize:12.5, fontWeight:700, cursor:'pointer', fontFamily:'inherit', transition:'all 0.17s' }}
                onMouseEnter={e=>{e.currentTarget.style.color='#94A3B8'}} onMouseLeave={e=>{e.currentTarget.style.color='#64748B'}}
              >Cancel</button>
              <button onClick={handleRetry} style={{ flex:2, height:44, borderRadius:13, border:'none', background:'linear-gradient(135deg,#DC2626,#F87171)', color:'#fff', fontSize:13, fontWeight:800, cursor:'pointer', fontFamily:'inherit', display:'flex', alignItems:'center', justifyContent:'center', gap:7, boxShadow:'0 3px 14px rgba(220,38,38,0.4)', transition:'all 0.2s' }}
                onMouseEnter={e=>{e.currentTarget.style.transform='scale(1.02)';e.currentTarget.style.boxShadow='0 5px 22px rgba(220,38,38,0.5)'}}
                onMouseLeave={e=>{e.currentTarget.style.transform='none';e.currentTarget.style.boxShadow='0 3px 14px rgba(220,38,38,0.4)'}}
              ><span>↺</span> Try Again ({retryCount + 1}/3)</button>
            </div>
          </div>
        )}

        {/* ERROR */}
        {phase===PHASE.ERROR && (
          <button onClick={handleClose} style={{ width:'100%', height:44, borderRadius:13, background:'rgba(255,255,255,0.05)', border:'1.5px solid rgba(255,255,255,0.1)', color:'#CBD5E1', fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>Close</button>
        )}

        {/* Hint text */}
        {(phase===PHASE.LIVE||phase===PHASE.COUNTDOWN||phase===PHASE.PREVIEW) && (
          <div style={{ marginTop:10, textAlign:'center', fontSize:11, color:'#334155', fontWeight:500, lineHeight:1.5 }}>
            {phase===PHASE.LIVE      && 'Align your face in the oval guide, then tap Capture Photo'}
            {phase===PHASE.COUNTDOWN && 'Hold still — capturing your photo…'}
            {phase===PHASE.PREVIEW   && 'Review your photo, then tap Verify Identity to continue'}
          </div>
        )}
      </div>
    </div>
  )

  // ══════════════════════════════════════════════════════════════════════════
  // ── WRAPPER
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <div onClick={e => e.target===e.currentTarget && handleClose()} style={{
      position:'fixed', inset:0,
      background:'rgba(2,6,23,0.86)',
      backdropFilter:'blur(10px) saturate(160%)',
      zIndex:2000,
      display:'flex', alignItems:'center', justifyContent:'center',
      padding:16,
      opacity: visible ? 1 : 0,
      transition:'opacity 0.22s ease',
    }}>
      {/* Flash */}
      {flash && <div style={{ position:'fixed', inset:0, background:'#fff', zIndex:2100, opacity:0.55, pointerEvents:'none', animation:'flashFade 0.32s ease forwards' }}/>}

      <div style={{
        background:'#0F172A', borderRadius:24,
        width:'100%', maxWidth:480, overflow:'hidden',
        boxShadow:`0 32px 80px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.06), 0 0 80px ${accent}14`,
        transform: visible ? 'scale(1) translateY(0)' : 'scale(0.94) translateY(22px)',
        transition:'transform 0.3s cubic-bezier(0.34,1.4,0.64,1)',
      }}>
        {/* ── Modal header ── */}
        <div style={{ padding:'14px 20px', background:'rgba(255,255,255,0.03)', borderBottom:'1px solid rgba(255,255,255,0.06)', display:'flex', alignItems:'center', gap:11 }}>
          {/* mode pill */}
          <div style={{ display:'inline-flex', alignItems:'center', gap:5, background:`${accent}22`, border:`1px solid ${accent}44`, borderRadius:99, padding:'4px 11px' }}>
            <span style={{ fontSize:12 }}>{modeIcon}</span>
            <span style={{ fontSize:10.5, fontWeight:800, color:accentMid, letterSpacing:'.05em' }}>{modeLabel.toUpperCase()}</span>
          </div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:12.5, fontWeight:700, color:'#CBD5E1', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{employeeName}</div>
            <div style={{ fontSize:10.5, color:'#475569', marginTop:1 }}>{nowFull()}</div>
          </div>
          {/* 3-step dots */}
          <div style={{ display:'flex', alignItems:'center', gap:3, flexShrink:0 }}>
            {stepPhases.map((s, i) => {
              const active = stepActive === i
              const done   = stepActive > i
              return (
                <div key={s} style={{ width: active?24:7, height:7, borderRadius:99, background: done?'#22C55E':active?accent:'rgba(255,255,255,0.12)', transition:'all 0.35s ease' }}/>
              )
            })}
          </div>
          <button onClick={handleClose} style={{ background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:9, width:32, height:32, cursor:'pointer', color:'#64748B', fontSize:16, display:'flex', alignItems:'center', justifyContent:'center', transition:'all 0.15s', flexShrink:0 }}
            onMouseEnter={e=>{e.currentTarget.style.background='rgba(255,255,255,0.12)';e.currentTarget.style.color='#F1F5F9'}}
            onMouseLeave={e=>{e.currentTarget.style.background='rgba(255,255,255,0.06)';e.currentTarget.style.color='#64748B'}}
          >✕</button>
        </div>

        {/* Phase content */}
        {phase===PHASE.BRIEFING ? BriefingScreen : CameraScreen}
      </div>

      <style>{`
        @keyframes spin        { to{transform:rotate(360deg)} }
        @keyframes flashFade   { 0%{opacity:.55} 100%{opacity:0} }
        @keyframes livePulse   { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.3;transform:scale(1.9)} }
        @keyframes scanLine    { 0%{top:12%} 50%{top:80%} 100%{top:12%} }
        @keyframes countPop    { 0%{transform:scale(0.3);opacity:0} 60%{transform:scale(1.2)} 100%{transform:scale(1);opacity:1} }
        @keyframes ringPulse   { 0%{transform:scale(0.85);opacity:.6} 100%{transform:scale(1.85);opacity:0} }
        @keyframes guidePulse  { 0%,100%{opacity:.38} 50%{opacity:.8} }
        @keyframes successPop  { 0%{transform:scale(0.3);opacity:0} 60%{transform:scale(1.2)} 100%{transform:scale(1);opacity:1} }
      `}</style>
    </div>
  )
}
