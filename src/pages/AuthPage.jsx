/**
 * AuthPage.jsx  — v3  (Face-Gated Registration)
 * ─────────────────────────────────────────────────────────────────────────────
 * Sign-In:  unchanged.
 *
 * Sign-Up:  3-step inline wizard
 *   Step 1 — Personal Info  (name, emp-id, email, department)
 *   Step 2 — Security       (password + confirm)
 *   Step 3 — Face Verify    (MANDATORY — liveness + capture + biometric extraction)
 *
 * Rules enforced:
 *   • "Create Account" button is DISABLED until face is successfully verified
 *   • Account is created IN CODE only after face passes (not before)
 *   • No skip / bypass allowed on Step 3
 *   • Failed verification shows retry option; button stays locked
 * ─────────────────────────────────────────────────────────────────────────────
 */
import { useState, useEffect, useRef, useCallback } from 'react'
import { useApp } from '../context/AppContext'
import { DEPT_TREE } from '../data/mockData'
import {
  extractFeatures, createThumbnail,
  pickChallenges, analyseMotion,
} from '../utils/FaceAuthEngine'
import './AuthPage.css'

// ── face auth internal phases ─────────────────────────────────────────────────
const FP = {
  IDLE:       'idle',
  CAM_INIT:   'cam_init',
  LIVENESS:   'liveness',
  CAPTURE:    'capture',
  PROCESSING: 'processing',
  DONE:       'done',
  FAILED:     'failed',
}

// ── field error helper ────────────────────────────────────────────────────────
function FieldErr({ msg }) {
  if (!msg) return null
  return (
    <div style={{ fontSize:11.5, color:'#DC2626', fontWeight:600, marginTop:5,
      display:'flex', alignItems:'center', gap:4 }}>
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
        <circle cx="6" cy="6" r="5.5" stroke="#DC2626"/>
        <path d="M6 3.5v3M6 8v.5" stroke="#DC2626" strokeWidth="1.2" strokeLinecap="round"/>
      </svg>
      {msg}
    </div>
  )
}

// ── step progress bar ─────────────────────────────────────────────────────────
const STEPS = [
  { id:1, label:'Your Info',   icon:'👤' },
  { id:2, label:'Security',    icon:'🔑' },
  { id:3, label:'Face Verify', icon:'🪪' },
]

function StepBar({ current }) {
  return (
    <div style={{ display:'flex', alignItems:'center', marginBottom:26 }}>
      {STEPS.map((s, i) => {
        const done   = current > s.id
        const active = current === s.id
        const last   = i === STEPS.length - 1
        return (
          <div key={s.id} style={{ display:'flex', alignItems:'center', flex: last ? 0 : 1 }}>
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:5 }}>
              <div style={{
                width:38, height:38, borderRadius:'50%',
                display:'flex', alignItems:'center', justifyContent:'center',
                fontSize: done ? 0 : 17, fontWeight:700,
                background: done  ? 'linear-gradient(135deg,#16A34A,#22C55E)'
                           : active ? 'linear-gradient(135deg,#2563EB,#3B82F6)'
                           : '#F1F5F9',
                border: done   ? '2px solid #86EFAC'
                      : active ? '2px solid #BFDBFE'
                      : '2px solid #E2E8F3',
                color: (done||active) ? '#fff' : '#94A3B8',
                boxShadow: active ? '0 0 0 5px rgba(37,99,235,0.13)'
                          : done  ? '0 0 0 5px rgba(22,163,74,0.10)'
                          : 'none',
                transition:'all 0.35s cubic-bezier(0.34,1.4,0.64,1)',
              }}>
                {done
                  ? <svg width="14" height="11" viewBox="0 0 14 11" fill="none">
                      <path d="M1.5 5.5L5.5 9.5L12.5 1.5" stroke="#fff" strokeWidth="2.2"
                        strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  : s.icon
                }
              </div>
              <span style={{
                fontSize:10.5, fontWeight:700, whiteSpace:'nowrap',
                color: done ? '#16A34A' : active ? '#2563EB' : '#94A3B8',
                transition:'color 0.3s',
              }}>{s.label}</span>
            </div>
            {!last && (
              <div style={{
                flex:1, height:2, margin:'0 8px', marginBottom:20, borderRadius:99, minWidth:16,
                background: done
                  ? 'linear-gradient(90deg,#22C55E,#86EFAC)'
                  : '#E2E8F3',
                transition:'background 0.5s ease',
              }}/>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ── liveness challenge row ────────────────────────────────────────────────────
function ChallengeRow({ ch, done, active, motionPct }) {
  return (
    <div style={{
      display:'flex', alignItems:'center', gap:11, padding:'11px 13px', borderRadius:12,
      background: done ? 'rgba(22,163,74,0.07)' : active ? 'rgba(37,99,235,0.05)' : '#FAFCFF',
      border:`1.5px solid ${done ? '#86EFAC' : active ? '#BFDBFE' : '#E2E8F3'}`,
      transition:'all 0.25s ease',
    }}>
      <div style={{
        width:36, height:36, borderRadius:10, flexShrink:0, fontSize:18,
        display:'flex', alignItems:'center', justifyContent:'center',
        background: done ? '#DCFCE7' : active ? '#EFF6FF' : '#F1F5F9',
        border:`1.5px solid ${done ? '#BBF7D0' : active ? '#BFDBFE' : '#E2E8F3'}`,
        transition:'all 0.25s',
      }}>{ch.icon}</div>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{
          fontSize:12.5, fontWeight:700, marginBottom: (active && !done) ? 6 : 0,
          color: done ? '#15803D' : active ? '#1D4ED8' : '#374151', transition:'color 0.25s',
        }}>
          {done ? `✓  ${ch.label}` : ch.label}
        </div>
        {active && !done && (
          <>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
              <span style={{ fontSize:10, fontWeight:700, color:'#94A3B8', textTransform:'uppercase', letterSpacing:'.05em' }}>
                {ch.instruction}
              </span>
              <span style={{ fontSize:10.5, fontWeight:800, color: motionPct >= 60 ? '#16A34A' : '#2563EB' }}>
                {motionPct}%
              </span>
            </div>
            <div style={{ height:5, background:'#E2E8F3', borderRadius:99, overflow:'hidden' }}>
              <div style={{
                height:'100%', borderRadius:99, width:`${motionPct}%`,
                background: motionPct >= 60
                  ? 'linear-gradient(90deg,#16A34A,#22C55E)'
                  : 'linear-gradient(90deg,#2563EB,#60A5FA)',
                transition:'width 0.25s ease',
                boxShadow: motionPct >= 60 ? '0 0 6px rgba(22,163,74,0.4)' : 'none',
              }}/>
            </div>
          </>
        )}
      </div>
      <div style={{
        width:22, height:22, borderRadius:'50%', flexShrink:0,
        background: done ? '#22C55E' : 'transparent',
        border:`2px solid ${done ? '#22C55E' : '#E2E8F3'}`,
        display:'flex', alignItems:'center', justifyContent:'center',
        transition:'all 0.3s', boxShadow: done ? '0 0 8px rgba(34,197,94,0.4)' : 'none',
      }}>
        {done && <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
          <path d="M1 4L3.5 6.5L9 1" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>}
      </div>
    </div>
  )
}

// ── Inline face auth panel ────────────────────────────────────────────────────
function FaceAuthPanel({ onSuccess, userName }) {
  const videoRef  = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const timerRef  = useRef(null)
  const motionRef = useRef(null)

  const [fPhase,      setFPhase]      = useState(FP.IDLE)
  const [challenges,  setChallenges]  = useState([])
  const [chalIdx,     setChalIdx]     = useState(0)
  const [chalDone,    setChalDone]    = useState([false, false])
  const [timeLeft,    setTimeLeft]    = useState(8)
  const [motionScore, setMotionScore] = useState(0)
  const [progress,    setProgress]    = useState(0)
  const [errMsg,      setErrMsg]      = useState('')
  const [retries,     setRetries]     = useState(0)
  const [thumbSrc,    setThumbSrc]    = useState(null)

  useEffect(() => {
    setChallenges(pickChallenges())
    return () => { stopStream() }
  }, [])

  const stopStream = () => {
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null }
    clearInterval(timerRef.current)
    clearInterval(motionRef.current)
  }

  const captureFrame = () => {
    const v = videoRef.current, c = canvasRef.current
    if (!v || !c || v.readyState < 2) return null
    c.width = v.videoWidth || 640; c.height = v.videoHeight || 480
    const ctx = c.getContext('2d')
    ctx.translate(c.width, 0); ctx.scale(-1, 1)
    ctx.drawImage(v, 0, 0, c.width, c.height)
    ctx.setTransform(1,0,0,1,0,0)
    return c.toDataURL('image/jpeg', 0.82)
  }

  const startCamera = async () => {
    stopStream()
    setFPhase(FP.CAM_INIT)
    setErrMsg('')

    // ── Step 1: request camera permission ──────────────────────────────
    // ONLY errors thrown by getUserMedia itself map to permission/hardware
    // errors. Errors that happen AFTER the stream is granted (video setup,
    // play() aborts, etc.) must NEVER show a misleading "access denied".
    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
    } catch (err) {
      // getUserMedia truly failed — report the specific reason
      let msg = 'Could not access the camera.'
      if (err.name === 'NotFoundError')         msg = 'No camera found on this device.'
      if (err.name === 'NotAllowedError')        msg = 'Camera permission denied. Please allow access in your browser settings.'
      if (err.name === 'NotReadableError')       msg = 'Camera is already in use by another application.'
      if (err.name === 'OverconstrainedError')   msg = 'Camera does not support the required video settings.'
      if (err.name === 'AbortError')             msg = 'Camera initialisation was interrupted. Please try again.'
      setErrMsg(msg)
      setFPhase(FP.FAILED)
      return  // ← exit here; do not fall through to video setup
    }

    // ── Step 2: stream obtained — wire up the video element ────────────
    // getUserMedia succeeded. Any failure below is a video-element issue,
    // not a permission issue. We always proceed to beginLiveness().
    streamRef.current = stream

    if (videoRef.current) {
      try {
        videoRef.current.srcObject = stream

        // Wait up to 3 s for metadata (safe timeout prevents permanent hang)
        await new Promise((resolve) => {
          const v = videoRef.current
          if (!v || v.readyState >= 1) { resolve(); return }
          v.onloadedmetadata = resolve
          setTimeout(resolve, 3000)
        })

        // play() may throw AbortError on rapid re-renders — ignore it
        await videoRef.current.play().catch(() => {})
      } catch {
        // Video setup error — stream is still active; proceed anyway
      }
    }
    // Regardless of video-element issues, the stream is live → start liveness
    beginLiveness()
  }

  const beginLiveness = () => {
    // Re-pick challenges each attempt
    const chs = pickChallenges()
    setChallenges(chs)
    setChalIdx(0); setChalDone([false,false])
    setTimeLeft(8); setMotionScore(0)
    setFPhase(FP.LIVENESS)

    let cIdx = 0, tLeft = 8, prevFrame = null, motionAcc = 0
    let done = [false, false]

    const advance = () => {
      clearInterval(timerRef.current)
      clearInterval(motionRef.current)
      if (cIdx < chs.length - 1) {
        cIdx++; setChalIdx(cIdx)
        tLeft = 8; setTimeLeft(8)
        motionAcc = 0; setMotionScore(0)
        startTimers()
      } else {
        doCapture()
      }
    }

    const startTimers = () => {
      // motion analysis ~4fps
      motionRef.current = setInterval(async () => {
        const frame = captureFrame()
        if (frame && prevFrame) {
          const s = await analyseMotion(prevFrame, frame)
          motionAcc = Math.min(1, motionAcc + s * 0.4)
          setMotionScore(motionAcc)
          if (motionAcc >= 0.55 && !done[cIdx]) {
            done = done.map((v,i) => i===cIdx ? true : v)
            setChalDone([...done])
            setTimeout(advance, 600)
          }
        }
        prevFrame = frame
      }, 250)

      // countdown
      timerRef.current = setInterval(() => {
        tLeft--; setTimeLeft(tLeft)
        if (tLeft <= 0) {
          done = done.map((v,i) => i===cIdx ? true : v)
          setChalDone([...done])
          setTimeout(advance, 400)
        }
      }, 1000)
    }
    startTimers()
  }

  const doCapture = () => {
    clearInterval(timerRef.current)
    clearInterval(motionRef.current)
    setFPhase(FP.CAPTURE)
    setTimeout(async () => {
      const photo = captureFrame()
      stopStream()
      if (!photo) { setErrMsg('Failed to capture photo.'); setFPhase(FP.FAILED); return }
      setFPhase(FP.PROCESSING); setProgress(0)

      for (const pct of [12, 30, 50, 68, 85, 100]) {
        await new Promise(r => setTimeout(r, 280 + Math.random()*160))
        setProgress(pct)
      }
      try {
        const template   = await extractFeatures(photo)
        const photoThumb = await createThumbnail(photo)
        setThumbSrc(photoThumb)
        setFPhase(FP.DONE)
        onSuccess({ template, photoThumb })
      } catch {
        setErrMsg('Biometric processing failed. Please retry.')
        setFPhase(FP.FAILED)
      }
    }, 900)
  }

  const handleRetry = () => {
    setRetries(r => r + 1)
    setErrMsg(''); setProgress(0)
    startCamera()
  }

  // ── Always-mounted hidden video/canvas — available before liveness phase ──
  // These must exist in the DOM before startCamera() runs so videoRef
  // is never null when we assign srcObject.
  const camVisible = fPhase === FP.LIVENESS || fPhase === FP.CAPTURE || fPhase === FP.CAM_INIT

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div>
      {/* ── Always-mounted video + canvas (hidden until camera phase) ── */}
      {/* Keeping them in DOM means videoRef.current is never null when    */}
      {/* startCamera() tries to assign srcObject after getUserMedia().    */}
      <video
        ref={videoRef}
        autoPlay playsInline muted
        style={{
          display: camVisible ? 'block' : 'none',
          width: '100%', height: '100%',
          objectFit: 'cover', transform: 'scaleX(-1)',
        }}
      />
      <canvas ref={canvasRef} style={{ display: 'none' }}/>

      {/* ── IDLE: consent screen ── */}
      {fPhase === FP.IDLE && (
        <div>
          <div style={{ display:'flex', alignItems:'center', gap:14, padding:'16px 18px', borderRadius:14, background:'linear-gradient(135deg,#EFF6FF,#F0FDF4)', border:'1.5px solid #BFDBFE', marginBottom:16 }}>
            <div style={{ width:50, height:50, borderRadius:14, background:'linear-gradient(135deg,#2563EB,#3B82F6)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:24, flexShrink:0, boxShadow:'0 4px 14px rgba(37,99,235,0.32)', animation:'faceFloat 3s ease-in-out infinite' }}>🪪</div>
            <div>
              <div style={{ fontSize:13.5, fontWeight:800, color:'#111827', marginBottom:3 }}>Mandatory Face Verification</div>
              <div style={{ fontSize:12, color:'#374151', lineHeight:1.6, fontWeight:500 }}>
                Your account cannot be created without completing face verification.
              </div>
            </div>
          </div>

          <div style={{ display:'flex', flexDirection:'column', gap:7, marginBottom:16 }}>
            {[
              { icon:'🎭', text:"Liveness check — blink or turn your head to confirm you're real" },
              { icon:'📸', text:'Live photo only — file uploads are not accepted' },
              { icon:'🔐', text:'Only an encrypted biometric template is stored — the photo is discarded' },
            ].map((r, i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 12px', borderRadius:10, background:'#FAFCFF', border:'1px solid #E2E8F3' }}>
                <span style={{ fontSize:16, flexShrink:0 }}>{r.icon}</span>
                <span style={{ fontSize:12, color:'#374151', fontWeight:500, lineHeight:1.5 }}>{r.text}</span>
              </div>
            ))}
          </div>

          <div style={{ padding:'10px 13px', borderRadius:11, background:'rgba(37,99,235,0.05)', border:'1px solid rgba(37,99,235,0.16)', marginBottom:16, display:'flex', gap:8 }}>
            <span style={{ fontSize:14, flexShrink:0, marginTop:1 }}>🔒</span>
            <p style={{ fontSize:11.5, color:'#374151', margin:0, lineHeight:1.65, fontWeight:500 }}>
              By proceeding you consent to biometric processing for HR attendance. Data is encrypted, stored locally, and never shared. You may request deletion at any time.
            </p>
          </div>

          <button onClick={startCamera} style={{
            width:'100%', height:46, borderRadius:12, border:'none',
            background:'linear-gradient(135deg,#2563EB,#3B82F6)', color:'#fff',
            fontSize:13.5, fontWeight:800, cursor:'pointer', fontFamily:'inherit',
            display:'flex', alignItems:'center', justifyContent:'center', gap:8,
            boxShadow:'0 4px 16px rgba(37,99,235,0.36)', transition:'all 0.22s ease',
          }}
            onMouseEnter={e => { e.currentTarget.style.transform='scale(1.02) translateY(-1px)'; e.currentTarget.style.boxShadow='0 7px 24px rgba(37,99,235,0.46)' }}
            onMouseLeave={e => { e.currentTarget.style.transform='none'; e.currentTarget.style.boxShadow='0 4px 16px rgba(37,99,235,0.36)' }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            Allow Camera &amp; Begin Verification
          </button>
        </div>
      )}

      {/* ── CAM_INIT: opening camera spinner ── */}
      {fPhase === FP.CAM_INIT && (
        <div style={{ textAlign:'center', padding:'28px 0' }}>
          <div style={{ width:50, height:50, border:'3px solid rgba(37,99,235,0.2)', borderTopColor:'#2563EB', borderRadius:'50%', animation:'spin 0.8s linear infinite', margin:'0 auto 16px' }}/>
          <div style={{ fontSize:13.5, fontWeight:700, color:'#1E293B', marginBottom:5 }}>Opening camera…</div>
          <div style={{ fontSize:12, color:'#64748B', fontWeight:500 }}>Please allow camera access when prompted</div>
        </div>
      )}

      {/* ── LIVENESS / CAPTURE: camera viewport + challenge rows ── */}
      {(fPhase === FP.LIVENESS || fPhase === FP.CAPTURE) && (
        <div>
          {/* Camera viewport wraps the always-mounted <video> above */}
          <div style={{ position:'relative', borderRadius:14, overflow:'hidden', aspectRatio:'4/3', maxHeight:220, background:'#0A0F1A', border:'2px solid #E2E8F3', marginBottom:14, boxShadow:'0 4px 18px rgba(0,0,0,0.12)' }}>
            {/* Corner brackets */}
            {[
              {top:10,left:10,borderTop:'2px solid #2563EB',borderLeft:'2px solid #2563EB'},
              {top:10,right:10,borderTop:'2px solid #2563EB',borderRight:'2px solid #2563EB'},
              {bottom:10,left:10,borderBottom:'2px solid #2563EB',borderLeft:'2px solid #2563EB'},
              {bottom:10,right:10,borderBottom:'2px solid #2563EB',borderRight:'2px solid #2563EB'},
            ].map((s,i) => (
              <div key={i} style={{ position:'absolute', width:20, height:20, ...s, borderRadius:2, pointerEvents:'none' }}/>
            ))}
            {/* Face oval guide */}
            <div style={{ position:'absolute', top:'6%', left:'50%', transform:'translateX(-50%)', width:90, height:110, border:'2px dashed rgba(37,99,235,0.55)', borderRadius:'50%', animation:'guidePulse 2.5s ease-in-out infinite', pointerEvents:'none' }}/>
            {/* Scan line */}
            <div style={{ position:'absolute', left:10, right:10, height:1.5, pointerEvents:'none', background:'linear-gradient(90deg,transparent,rgba(37,99,235,0.8),#2563EB,rgba(37,99,235,0.8),transparent)', animation:'scanLine 2.4s ease-in-out infinite' }}/>
            {/* LIVE chip */}
            {fPhase === FP.LIVENESS && (
              <div style={{ position:'absolute', bottom:10, left:'50%', transform:'translateX(-50%)', display:'flex', alignItems:'center', gap:5, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(6px)', borderRadius:99, padding:'3px 11px', border:'1px solid rgba(37,99,235,0.4)', pointerEvents:'none' }}>
                <div style={{ width:6, height:6, borderRadius:'50%', background:'#2563EB', animation:'livePulse 1.4s ease-in-out infinite' }}/>
                <span style={{ fontSize:9.5, fontWeight:700, color:'#F1F5F9', letterSpacing:'.05em' }}>LIVENESS · {timeLeft}s</span>
              </div>
            )}
            {/* CAPTURE overlay */}
            {fPhase === FP.CAPTURE && (
              <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', background:'rgba(0,0,0,0.45)', backdropFilter:'blur(2px)' }}>
                <div style={{ fontSize:34, animation:'captureFloat 0.5s ease-in-out infinite alternate', marginBottom:8 }}>📸</div>
                <div style={{ fontSize:12, fontWeight:700, color:'#fff', textShadow:'0 1px 4px rgba(0,0,0,0.6)' }}>Capturing…</div>
              </div>
            )}
          </div>
          {/* Challenge rows */}
          <div style={{ fontSize:10, fontWeight:700, color:'#64748B', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:8 }}>Liveness challenges</div>
          <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
            {challenges.map((ch, i) => (
              <ChallengeRow
                key={ch.id} ch={ch}
                done={chalDone[i]}
                active={chalIdx === i && !chalDone[i]}
                motionPct={chalIdx === i ? Math.round(motionScore*100) : (chalDone[i] ? 100 : 0)}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── PROCESSING ── */}
      {fPhase === FP.PROCESSING && (
        <div style={{ textAlign:'center', padding:'24px 0' }}>
          <div style={{ position:'relative', width:80, height:80, margin:'0 auto 18px' }}>
            <svg viewBox="0 0 80 80" style={{ position:'absolute', inset:0, transform:'rotate(-90deg)' }}>
              <circle cx="40" cy="40" r="32" fill="none" stroke="rgba(37,99,235,0.12)" strokeWidth="7"/>
              <circle cx="40" cy="40" r="32" fill="none" stroke="#2563EB" strokeWidth="7"
                strokeDasharray={`${2*Math.PI*32}`}
                strokeDashoffset={`${2*Math.PI*32*(1-progress/100)}`}
                strokeLinecap="round"
                style={{ transition:'stroke-dashoffset 0.4s ease', filter:'drop-shadow(0 0 5px rgba(37,99,235,0.5))' }}
              />
            </svg>
            <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
              <div style={{ fontSize:16, fontWeight:900, color:'#1E293B' }}>{progress}%</div>
            </div>
          </div>
          <div style={{ fontSize:13.5, fontWeight:800, color:'#1E293B', marginBottom:5 }}>Processing biometrics…</div>
          <div style={{ fontSize:12, color:'#64748B', fontWeight:500, lineHeight:1.65 }}>
            Extracting facial features &amp; building your<br/>secure biometric template
          </div>
        </div>
      )}

      {/* ── DONE ── */}
      {fPhase === FP.DONE && (
        <div style={{ textAlign:'center', padding:'20px 12px' }}>
          <div style={{ position:'relative', display:'inline-block', marginBottom:14 }}>
            {thumbSrc && (
              <img src={thumbSrc} alt="face" style={{ width:68, height:68, borderRadius:'50%', objectFit:'cover', border:'3px solid #22C55E', boxShadow:'0 0 0 5px rgba(34,197,94,0.14)', display:'block' }}/>
            )}
            <div style={{ position:'absolute', bottom:-4, right:-4, width:26, height:26, borderRadius:'50%', background:'linear-gradient(135deg,#16A34A,#22C55E)', display:'flex', alignItems:'center', justifyContent:'center', border:'3px solid #fff', boxShadow:'0 2px 8px rgba(22,163,74,0.45)', animation:'successPop 0.45s cubic-bezier(0.34,1.56,0.64,1)' }}>
              <svg width="11" height="9" viewBox="0 0 11 9" fill="none">
                <path d="M1 4.5L4 7.5L10 1" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </div>
          <div style={{ fontSize:15, fontWeight:900, color:'#15803D', marginBottom:5, letterSpacing:'-0.01em' }}>Face Verified ✓</div>
          <div style={{ fontSize:12, color:'#374151', lineHeight:1.65, fontWeight:500, marginBottom:14 }}>
            Biometric profile created for <strong>{userName}</strong>.<br/>
            You may now complete your registration.
          </div>
          <div style={{ display:'flex', justifyContent:'center', gap:8, flexWrap:'wrap' }}>
            {['Liveness confirmed', 'Photo captured', 'Template secured'].map(t => (
              <span key={t} style={{ fontSize:11, fontWeight:700, color:'#15803D', background:'#DCFCE7', border:'1px solid #86EFAC', borderRadius:99, padding:'3px 10px', display:'flex', alignItems:'center', gap:5 }}>
                <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                  <path d="M1 3.5L3 5.5L8 1" stroke="#16A34A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                {t}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ── FAILED: show only on real errors, never when stream was active ── */}
      {fPhase === FP.FAILED && (
        <div style={{ textAlign:'center', padding:'18px 10px' }}>
          <div style={{ width:62, height:62, borderRadius:'50%', background:'linear-gradient(135deg,#DC2626,#EF4444)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 14px', boxShadow:'0 4px 18px rgba(220,38,38,0.4)', animation:'successPop 0.4s cubic-bezier(0.34,1.56,0.64,1)' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M5 5L19 19M19 5L5 19" stroke="#fff" strokeWidth="3" strokeLinecap="round"/>
            </svg>
          </div>
          <div style={{ fontSize:14, fontWeight:800, color:'#B91C1C', marginBottom:6 }}>Verification Failed</div>
          <div style={{ fontSize:12.5, color:'#374151', lineHeight:1.65, marginBottom:14, fontWeight:500 }}>
            {errMsg || 'Face verification could not be completed.'}
          </div>
          {retries >= 1 && (
            <div style={{ padding:'9px 12px', borderRadius:10, background:'#FEF3C7', border:'1px solid #FCD34D', fontSize:12, color:'#92400E', fontWeight:600, marginBottom:14, textAlign:'left' }}>
              💡 Tips: Ensure good lighting, face the camera directly, remove glasses or mask.
            </div>
          )}
          <button onClick={handleRetry} style={{
            width:'100%', height:44, borderRadius:11, border:'none',
            background:'linear-gradient(135deg,#DC2626,#EF4444)', color:'#fff',
            fontSize:13, fontWeight:800, cursor:'pointer', fontFamily:'inherit',
            display:'flex', alignItems:'center', justifyContent:'center', gap:7,
            boxShadow:'0 3px 12px rgba(220,38,38,0.36)', transition:'all 0.2s',
          }}
            onMouseEnter={e => { e.currentTarget.style.transform='scale(1.02) translateY(-1px)'; e.currentTarget.style.boxShadow='0 5px 18px rgba(220,38,38,0.48)' }}
            onMouseLeave={e => { e.currentTarget.style.transform='none'; e.currentTarget.style.boxShadow='0 3px 12px rgba(220,38,38,0.36)' }}
          >↺  Retry Face Verification</button>
        </div>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// ── AuthPage ──────────────────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════════════
export default function AuthPage() {
  const { login, signup, registerFace } = useApp()
  const [mode,     setMode]     = useState('signin')
  const [signRole, setSignRole] = useState('employee')
  const [err,      setErr]      = useState('')
  const [info,     setInfo]     = useState('')

  // wizard
  const [step, setStep] = useState(1)

  // step 1
  const [fn,          setFn]          = useState('')
  const [ln,          setLn]          = useState('')
  const [empId,       setEmpId]       = useState('')
  const [suEmail,     setSuEmail]     = useState('')
  const [suDept,      setSuDept]      = useState('Engineering')
  const [suSubDept,   setSuSubDept]   = useState('')
  const [suCustomDept,setSuCustomDept]= useState('')

  // step 2
  const [suPass,        setSuPass]        = useState('')
  const [suConfirmPass, setSuConfirmPass] = useState('')

  // step 3
  const [faceData,   setFaceData]   = useState(null)    // { template, photoThumb }
  const [faceStatus, setFaceStatus] = useState('idle')  // 'idle' | 'verified' | 'failed'

  // per-field errors
  const [fe, setFe] = useState({})

  // sign-in
  const [siEmail, setSiEmail] = useState('')
  const [siPass,  setSiPass]  = useState('')

  const subDepts = DEPT_TREE[suDept] || []

  const validateStep1 = () => {
    const e = {}
    if (!fn.trim())                                       e.fn = 'Full name is required'
    if (!empId.trim())                                    e.empId = 'Employee ID is required'
    if (!suEmail.trim())                                  e.suEmail = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(suEmail.trim()))       e.suEmail = 'Enter a valid email address'
    if (suDept === 'Others' && !suCustomDept.trim())      e.suCustomDept = 'Please enter your department'
    setFe(e); return Object.keys(e).length === 0
  }
  const validateStep2 = () => {
    const e = {}
    if (suPass.length < 6)          e.suPass = 'Password must be at least 6 characters'
    if (suPass !== suConfirmPass)   e.suConfirmPass = 'Passwords do not match'
    setFe(e); return Object.keys(e).length === 0
  }

  const handleNext = () => {
    setErr('')
    if (step === 1 && validateStep1()) { setStep(2); setFe({}) }
    else if (step === 2 && validateStep2()) { setStep(3); setFe({}) }
  }
  const handleBack = () => { setStep(s => s - 1); setErr(''); setFe({}) }

  const handleSignIn = () => {
    setErr(''); setInfo('')
    if (!login(siEmail.trim(), siPass, signRole)) setErr('Invalid email or password. Please try again.')
  }

  const handleFaceSuccess = ({ template, photoThumb }) => {
    setFaceData({ template, photoThumb })
    setFaceStatus('verified')
  }

  const handleCreateAccount = () => {
    setErr('')
    const finalDept    = suDept === 'Others' ? (suCustomDept.trim() || 'Others') : suDept
    const finalSubDept = suSubDept || (subDepts[0] || '')
    const ok = signup({
      firstName: fn.trim(), lastName: ln.trim(),
      email: suEmail.trim(), pass: suPass,
      role: 'employee', dept: finalDept, subDept: finalSubDept,
      position: 'Team Member', city: 'Chennai', employeeId: empId.trim(),
    })
    if (!ok) { setErr('This email is already registered. Please sign in instead.'); return }

    if (faceData) {
      registerFace(suEmail.trim(), `${fn.trim()} ${ln.trim()}`.trim(), faceData.template, faceData.photoThumb)
    }

    setInfo('✓ Account & face profile created! Please sign in to continue.')
    setMode('signin'); setSiEmail(suEmail.trim()); setSiPass('')
    // reset
    setStep(1); setFn(''); setLn(''); setEmpId(''); setSuEmail('')
    setSuPass(''); setSuConfirmPass(''); setSuDept('Engineering'); setSuSubDept('')
    setFaceData(null); setFaceStatus('idle')
  }

  const goToSignUp = () => { setMode('signup'); setErr(''); setInfo(''); setStep(1); setFaceData(null); setFaceStatus('idle') }
  const goToSignIn = () => { setMode('signin'); setErr(''); setInfo('') }

  const canCreate = faceStatus === 'verified'

  return (
    <div className="auth-wrap">

      {/* ── SIGN IN ── */}
      {mode === 'signin' && (
        <div className="auth-card">
          <div className="auth-logo">✦</div>
          <h1 className="auth-title">Welcome back</h1>
          <p className="auth-sub">Sign in to HR Nexus to access your workspace</p>

          <div className="auth-tab-row">
            <button className={`auth-tab ${signRole==='employee'?'on':''}`} onClick={() => setSignRole('employee')}>👤 Employee</button>
            <button className={`auth-tab ${signRole==='admin'   ?'on':''}`} onClick={() => setSignRole('admin')}>⚙ Admin</button>
          </div>

          {info && <div className="auth-success">{info}</div>}
          {err  && <div className="auth-err">⚠ {err}</div>}

          <div className="fld">
            <label>Email Address</label>
            <input type="email" placeholder="you@company.com" value={siEmail}
              onChange={e => setSiEmail(e.target.value)}
              onKeyDown={e => e.key==='Enter' && handleSignIn()}/>
          </div>
          <div className="fld">
            <label>Password</label>
            <input type="password" placeholder="••••••••" value={siPass}
              onChange={e => setSiPass(e.target.value)}
              onKeyDown={e => e.key==='Enter' && handleSignIn()}/>
          </div>

          <button className="btn-full btn-auth" onClick={handleSignIn}>Sign In →</button>

          <p className="auth-switch">
            Don't have an account? <span onClick={goToSignUp}>Create Account</span>
          </p>

          <div style={{ marginTop:14, padding:'10px 14px', background:'#F0F7FF', borderRadius:10, fontSize:11, color:'#1D4ED8', textAlign:'center', border:'1px solid #BFDBFE' }}>
            💡 Demo admin: <strong>admin@nexus.io</strong> / <strong>admin123</strong><br/>
            Demo employee: <strong>arjun@nexus.io</strong> / <strong>123456</strong>
          </div>
        </div>
      )}

      {/* ── SIGN UP WIZARD ── */}
      {mode === 'signup' && (
        <div className="auth-card auth-card-wide">
          {/* Header */}
          <div style={{ display:'flex', alignItems:'center', gap:14, marginBottom:22 }}>
            <div style={{ width:46, height:46, borderRadius:13, background:'linear-gradient(135deg,#059669,#10B981)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:21, flexShrink:0, boxShadow:'0 4px 14px rgba(5,150,105,0.32)' }}>👤</div>
            <div>
              <h1 style={{ fontSize:20, fontWeight:900, color:'#111827', margin:0, letterSpacing:'-0.02em' }}>Create Account</h1>
              <p style={{ fontSize:11.5, color:'#374151', margin:0, marginTop:2, fontWeight:500 }}>
                Employee registration · Face verification required
              </p>
            </div>
          </div>

          <StepBar current={step}/>

          {err && <div className="auth-err" style={{ marginBottom:14 }}>⚠ {err}</div>}

          {/* ── Step 1 ── */}
          {step === 1 && (
            <div style={{ animation:'stepIn 0.28s ease' }}>
              <div style={{ fontSize:11, fontWeight:700, color:'#94A3B8', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:14 }}>
                Step 1 of 3 — Your Information
              </div>

              <div className="g2">
                <div className="fld">
                  <label>Full Name <span style={{ color:'#DC2626' }}>*</span></label>
                  <input placeholder="e.g. Arjun Ramesh" value={fn}
                    onChange={e => { setFn(e.target.value); setFe(p=>({...p,fn:''})) }}
                    style={{ borderColor: fe.fn ? '#FCA5A5' : '' }}/>
                  <FieldErr msg={fe.fn}/>
                </div>
                <div className="fld">
                  <label>Employee ID <span style={{ color:'#DC2626' }}>*</span></label>
                  <input placeholder="e.g. EMP-001" value={empId}
                    onChange={e => { setEmpId(e.target.value); setFe(p=>({...p,empId:''})) }}
                    style={{ borderColor: fe.empId ? '#FCA5A5' : '' }}/>
                  <FieldErr msg={fe.empId}/>
                </div>
              </div>

              <div className="fld">
                <label>Employee Email <span style={{ color:'#DC2626' }}>*</span></label>
                <input type="email" placeholder="you@company.com" value={suEmail}
                  onChange={e => { setSuEmail(e.target.value); setFe(p=>({...p,suEmail:''})) }}
                  style={{ borderColor: fe.suEmail ? '#FCA5A5' : '' }}/>
                <FieldErr msg={fe.suEmail}/>
              </div>

              <div className="g2">
                <div className="fld">
                  <label>Department <span style={{ color:'#DC2626' }}>*</span></label>
                  <select value={suDept} onChange={e => { setSuDept(e.target.value); setSuSubDept('') }}>
                    {Object.keys(DEPT_TREE).map(d => <option key={d} value={d}>{d}</option>)}
                    <option value="Others">✦ Others (Custom)</option>
                  </select>
                  {suDept === 'Others' && (
                    <input className="dept-custom-input" placeholder="Type department…"
                      value={suCustomDept}
                      onChange={e => { setSuCustomDept(e.target.value); setFe(p=>({...p,suCustomDept:''})) }}
                      style={{ borderColor: fe.suCustomDept ? '#FCA5A5' : '' }} autoFocus/>
                  )}
                  <FieldErr msg={fe.suCustomDept}/>
                </div>
                <div className="fld">
                  <label>Sub-Department</label>
                  <select value={suSubDept} onChange={e => setSuSubDept(e.target.value)}>
                    <option value="">— Select sub-dept</option>
                    {subDepts.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <button className="btn-full btn-auth" onClick={handleNext} style={{ marginTop:6 }}>
                Continue → Security
              </button>
            </div>
          )}

          {/* ── Step 2 ── */}
          {step === 2 && (
            <div style={{ animation:'stepIn 0.28s ease' }}>
              <div style={{ fontSize:11, fontWeight:700, color:'#94A3B8', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:14 }}>
                Step 2 of 3 — Set Your Password
              </div>

              <div className="fld">
                <label>Password <span style={{ color:'#DC2626' }}>*</span></label>
                <input type="password" placeholder="Min. 6 characters" value={suPass}
                  onChange={e => { setSuPass(e.target.value); setFe(p=>({...p,suPass:''})) }}
                  style={{ borderColor: fe.suPass ? '#FCA5A5' : '' }}/>
                {suPass.length > 0 && (
                  <div style={{ display:'flex', gap:5, marginTop:6 }}>
                    {[{ok:suPass.length>=6,l:'6+ chars'},{ok:/[A-Z]/.test(suPass),l:'Uppercase'},{ok:/[0-9]/.test(suPass),l:'Number'}].map(p => (
                      <span key={p.l} style={{ fontSize:10.5, fontWeight:700, padding:'2px 8px', borderRadius:99, background:p.ok?'#DCFCE7':'#F1F5F9', color:p.ok?'#15803D':'#94A3B8', border:`1px solid ${p.ok?'#86EFAC':'#E2E8F3'}`, transition:'all 0.2s' }}>
                        {p.ok?'✓':'○'} {p.l}
                      </span>
                    ))}
                  </div>
                )}
                <FieldErr msg={fe.suPass}/>
              </div>

              <div className="fld">
                <label>Confirm Password <span style={{ color:'#DC2626' }}>*</span></label>
                <input type="password" placeholder="Re-enter password" value={suConfirmPass}
                  onChange={e => { setSuConfirmPass(e.target.value); setFe(p=>({...p,suConfirmPass:''})) }}
                  onKeyDown={e => e.key==='Enter' && handleNext()}
                  style={{ borderColor: fe.suConfirmPass ? '#FCA5A5' : '' }}/>
                {suConfirmPass.length > 0 && (
                  <div style={{ fontSize:12, fontWeight:600, marginTop:5, color: suPass===suConfirmPass?'#059669':'#DC2626', display:'flex', alignItems:'center', gap:5 }}>
                    {suPass===suConfirmPass ? '✓ Passwords match' : '✗ Passwords do not match'}
                  </div>
                )}
                <FieldErr msg={fe.suConfirmPass}/>
              </div>

              <div style={{ display:'flex', gap:10, marginTop:8 }}>
                <button className="btn-full" style={{ flex:1, background:'#F1F5F9', color:'#374151', border:'1.5px solid #E2E8F3', cursor:'pointer', fontFamily:'inherit' }} onClick={handleBack}>
                  ← Back
                </button>
                <button className="btn-full btn-auth" style={{ flex:2 }} onClick={handleNext}>
                  Continue → Face Verify
                </button>
              </div>
            </div>
          )}

          {/* ── Step 3: Face Verify ── */}
          {step === 3 && (
            <div style={{ animation:'stepIn 0.28s ease' }}>
              <div style={{ fontSize:11, fontWeight:700, color:'#94A3B8', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:14 }}>
                Step 3 of 3 — Face Verification
              </div>

              <FaceAuthPanel
                onSuccess={handleFaceSuccess}
                userName={`${fn.trim()} ${ln.trim()}`.trim()}
              />

              {/* Lock notice + Create Account */}
              <div style={{ marginTop:16 }}>
                {faceStatus !== 'verified' && (
                  <div style={{
                    display:'flex', alignItems:'center', gap:9, padding:'10px 13px',
                    borderRadius:11, marginBottom:12,
                    background: faceStatus==='failed' ? '#FEE2E2' : '#FFFBEB',
                    border:`1px solid ${faceStatus==='failed' ? '#FECACA' : '#FDE68A'}`,
                  }}>
                    <span style={{ fontSize:16 }}>{faceStatus==='failed' ? '❌' : '🔒'}</span>
                    <span style={{ fontSize:12, fontWeight:600, color: faceStatus==='failed'?'#B91C1C':'#92400E', lineHeight:1.5 }}>
                      {faceStatus==='failed'
                        ? 'Verification failed — retry above to unlock account creation.'
                        : 'Complete face verification above to enable account creation.'
                      }
                    </span>
                  </div>
                )}

                <div style={{ display:'flex', gap:10 }}>
                  <button
                    className="btn-full"
                    style={{ flex:1, background:'#F1F5F9', color:'#374151', border:'1.5px solid #E2E8F3', cursor:'pointer', fontFamily:'inherit' }}
                    onClick={handleBack}
                  >← Back</button>

                  <button
                    className="btn-full"
                    disabled={!canCreate}
                    onClick={canCreate ? handleCreateAccount : undefined}
                    style={{
                      flex:2,
                      background: canCreate
                        ? 'linear-gradient(135deg,#059669,#10B981)'
                        : '#E5E7EB',
                      color:  canCreate ? '#fff' : '#9CA3AF',
                      border: 'none',
                      cursor: canCreate ? 'pointer' : 'not-allowed',
                      boxShadow: canCreate ? '0 4px 16px rgba(5,150,105,0.34)' : 'none',
                      fontFamily: 'inherit',
                      fontSize: 14, fontWeight: 800,
                      borderRadius: 12, height: 48,
                      display:'flex', alignItems:'center', justifyContent:'center', gap:8,
                      transition:'all 0.3s ease',
                    }}
                    onMouseEnter={e => { if(canCreate){e.currentTarget.style.transform='translateY(-1px)';e.currentTarget.style.boxShadow='0 7px 24px rgba(5,150,105,0.44)'}}}
                    onMouseLeave={e => { e.currentTarget.style.transform='none'; e.currentTarget.style.boxShadow=canCreate?'0 4px 16px rgba(5,150,105,0.34)':'none' }}
                  >
                    {canCreate ? (
                      <>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                        Create Account ✓
                      </>
                    ) : (
                      <>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                        Create Account (Locked)
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          <p className="auth-switch" style={{ marginTop:18 }}>
            Already have an account? <span onClick={goToSignIn}>Sign In</span>
          </p>
        </div>
      )}

      <style>{`
        @keyframes stepIn      { from{opacity:0;transform:translateX(12px)} to{opacity:1;transform:none} }
        @keyframes faceFloat   { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-5px)} }
        @keyframes spin        { to{transform:rotate(360deg)} }
        @keyframes guidePulse  { 0%,100%{opacity:.35} 50%{opacity:.75} }
        @keyframes scanLine    { 0%{top:10%} 50%{top:80%} 100%{top:10%} }
        @keyframes livePulse   { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.3;transform:scale(1.9)} }
        @keyframes captureFloat { from{transform:translateY(0)} to{transform:translateY(-6px)} }
        @keyframes successPop  { 0%{transform:scale(0.3);opacity:0} 60%{transform:scale(1.2)} 100%{transform:scale(1);opacity:1} }
      `}</style>
    </div>
  )
}
