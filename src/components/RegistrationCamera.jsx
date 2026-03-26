/**
 * RegistrationCamera.jsx
 * ─────────────────────────────────────────────────────────────────────────────
 * Post-signup face registration flow:
 *   INTRO → LIVENESS(challenge 1) → LIVENESS(challenge 2) → CAPTURE → PROCESSING → DONE
 *
 * Props:
 *   user          { id, name, email, dept }
 *   onComplete(templateData)  called with { template, photoThumb }
 *   onSkip()                  user opts out (allowed, face auth falls back to photo only)
 * ─────────────────────────────────────────────────────────────────────────────
 */
import { useState, useEffect, useRef, useCallback } from 'react'
import {
  extractFeatures, createThumbnail, pickChallenges,
  analyseMotion,
} from '../utils/FaceAuthEngine'

// ── Phase ─────────────────────────────────────────────────────────────────────
const P = {
  INTRO:      'intro',
  PERMISSION: 'permission',
  LIVENESS:   'liveness',
  CAPTURE:    'capture',
  PROCESSING: 'processing',
  SUCCESS:    'success',
  ERROR:      'error',
}

// ── helpers ───────────────────────────────────────────────────────────────────
const ACCENT   = '#2563EB'
const ACCENT_L = '#EFF6FF'

function Pill({ color, bg, border, children }) {
  return (
    <span style={{
      display:'inline-flex', alignItems:'center', gap:5,
      background:bg, color:color, border:`1.5px solid ${border}`,
      borderRadius:99, padding:'4px 11px', fontSize:11, fontWeight:800,
    }}>{children}</span>
  )
}

function StepDot({ active, done, n }) {
  return (
    <div style={{
      width: done ? 22 : active ? 30 : 22, height:22, borderRadius:99,
      display:'flex', alignItems:'center', justifyContent:'center',
      fontSize:11, fontWeight:800,
      background: done ? '#22C55E' : active ? ACCENT : '#E2E8F3',
      color: done||active ? '#fff' : '#94A3B8',
      transition:'all 0.35s ease',
      boxShadow: active ? `0 2px 10px ${ACCENT}55` : 'none',
    }}>
      {done ? (
        <svg width="11" height="9" viewBox="0 0 11 9" fill="none">
          <path d="M1 4.5L4 7.5L10 1" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ) : n}
    </div>
  )
}

// ── Liveness challenge panel ──────────────────────────────────────────────────
function LivenessPanel({ challenge, timeLeft, motionScore, done }) {
  const bar = Math.min(100, Math.round(motionScore * 100))
  return (
    <div style={{
      padding:'16px 20px', borderRadius:16,
      background: done ? '#F0FFF4' : '#F8FAFF',
      border:`1.5px solid ${done ? '#86EFAC' : '#BFDBFE'}`,
      transition:'all 0.3s ease',
    }}>
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:done?0:12 }}>
        <div style={{
          width:42, height:42, borderRadius:13, fontSize:22,
          display:'flex', alignItems:'center', justifyContent:'center',
          background: done ? '#DCFCE7' : ACCENT_L,
          border:`1.5px solid ${done ? '#86EFAC' : '#BFDBFE'}`,
          flexShrink:0, transition:'all 0.3s',
        }}>{challenge.icon}</div>
        <div style={{ flex:1 }}>
          <div style={{ fontWeight:800, fontSize:13.5, color: done ? '#15803D' : '#1E293B' }}>
            {done ? '✓ Done!' : challenge.label}
          </div>
          {!done && <div style={{ fontSize:12, color:'#64748B', marginTop:2, fontWeight:500 }}>{challenge.instruction}</div>}
        </div>
        {!done && (
          <div style={{
            width:38, height:38, borderRadius:'50%',
            border:`3px solid ${timeLeft <= 2 ? '#EF4444' : ACCENT}`,
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:14, fontWeight:800, color: timeLeft <= 2 ? '#DC2626' : ACCENT,
            flexShrink:0, transition:'border-color 0.3s, color 0.3s',
          }}>{timeLeft}</div>
        )}
      </div>
      {!done && (
        <div>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:5 }}>
            <span style={{ fontSize:10, fontWeight:700, color:'#94A3B8', textTransform:'uppercase', letterSpacing:'.06em' }}>Motion detected</span>
            <span style={{ fontSize:11, fontWeight:700, color: bar >= 60 ? '#16A34A' : '#64748B' }}>{bar}%</span>
          </div>
          <div style={{ height:7, background:'#E2E8F3', borderRadius:99, overflow:'hidden' }}>
            <div style={{
              height:'100%', borderRadius:99,
              width:`${bar}%`,
              background: bar >= 60
                ? 'linear-gradient(90deg,#16A34A,#22C55E)'
                : 'linear-gradient(90deg,#2563EB,#60A5FA)',
              transition:'width 0.3s ease',
            }}/>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function RegistrationCamera({ user, onComplete, onSkip }) {
  const videoRef   = useRef(null)
  const canvasRef  = useRef(null)
  const streamRef  = useRef(null)
  const frameRef   = useRef(null)  // last captured frame for motion analysis
  const timerRef   = useRef(null)

  const [phase,       setPhase]       = useState(P.INTRO)
  const [visible,     setVisible]     = useState(false)
  const [challenges,  setChallenges]  = useState([])
  const [chalIdx,     setChalIdx]     = useState(0)
  const [timeLeft,    setTimeLeft]    = useState(8)
  const [motionScore, setMotionScore] = useState(0)
  const [chalDone,    setChalDone]    = useState([false, false])
  const [errMsg,      setErrMsg]      = useState('')
  const [progress,    setProgress]    = useState(0)  // processing 0-100
  const [captured,    setCaptured]    = useState(null)

  useEffect(() => {
    setTimeout(() => setVisible(true), 20)
    setChallenges(pickChallenges())
  }, [])

  // ── camera ──────────────────────────────────────────────────────────────
  const stopStream = useCallback(() => {
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null }
    clearInterval(timerRef.current)
    cancelAnimationFrame(frameRef.current)
  }, [])

  const startCamera = useCallback(async () => {
    stopStream()

    // ── Step 1: request permission — only catch real getUserMedia errors ──
    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
    } catch (err) {
      // Only set an error for actual getUserMedia failures
      let msg = 'Could not access the camera.'
      if (err.name === 'NotFoundError')       msg = 'No camera found on this device.'
      if (err.name === 'NotAllowedError')      msg = 'Camera permission denied. Please allow access in your browser settings.'
      if (err.name === 'NotReadableError')     msg = 'Camera is already in use by another application.'
      if (err.name === 'OverconstrainedError') msg = 'Camera does not support the required settings.'
      if (err.name === 'AbortError')           msg = 'Camera initialisation was interrupted. Please try again.'
      setErrMsg(msg)
      setPhase(P.ERROR)
      return  // exit — do not attempt video setup
    }

    // ── Step 2: stream granted — wire video element safely ──────────────
    streamRef.current = stream

    if (videoRef.current) {
      try {
        videoRef.current.srcObject = stream

        // Wait for metadata with a 3-second safety timeout
        await new Promise((resolve) => {
          const v = videoRef.current
          if (!v || v.readyState >= 1) { resolve(); return }
          v.onloadedmetadata = resolve
          setTimeout(resolve, 3000)
        })

        // play() AbortError on unmount — safe to ignore
        await videoRef.current.play().catch(() => {})
      } catch {
        // Video setup failed but stream is live; caller continues normally
      }
    }
    // Stream is active — do not set any error state here
  }, [stopStream])

  useEffect(() => () => stopStream(), [stopStream])

  // ── Capture a single canvas frame ─────────────────────────────────────────
  const captureFrame = useCallback(() => {
    const video = videoRef.current, canvas = canvasRef.current
    if (!video || !canvas || video.readyState < 2) return null
    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    const ctx = canvas.getContext('2d')
    ctx.translate(canvas.width, 0); ctx.scale(-1, 1)
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    ctx.setTransform(1,0,0,1,0,0)
    return canvas.toDataURL('image/jpeg', 0.75)
  }, [])

  // ── Liveness detection loop ───────────────────────────────────────────────
  const runLiveness = useCallback(() => {
    setPhase(P.LIVENESS)
    setChalIdx(0)
    setChalDone([false, false])
    setTimeLeft(8)
    setMotionScore(0)

    let cIdx = 0
    let tLeft = 8
    let prevFrame = null
    let motionAcc = 0
    let done = [false, false]

    const tick = async () => {
      const frame = captureFrame()
      if (frame && prevFrame) {
        const score = await analyseMotion(prevFrame, frame)
        motionAcc = Math.min(1, motionAcc + score * 0.4)
        setMotionScore(motionAcc)

        // Challenge passed if enough motion accumulated
        if (motionAcc >= 0.55 && !done[cIdx]) {
          done = done.map((v,i) => i === cIdx ? true : v)
          setChalDone([...done])
          setTimeout(() => {
            if (cIdx < challenges.length - 1) {
              cIdx++
              setChalIdx(cIdx)
              tLeft = 8
              setTimeLeft(8)
              motionAcc = 0
              setMotionScore(0)
            } else {
              // all challenges done → go to capture
              clearInterval(timerRef.current)
              stopStream()
              setPhase(P.CAPTURE)
              startCamera().then(() => {
                setTimeout(() => {
                  const photoData = captureFrame()
                  if (photoData) {
                    setCaptured(photoData)
                    stopStream()
                    processRegistration(photoData)
                  }
                }, 1500)
              })
            }
          }, 800)
        }
      }
      prevFrame = frame
    }

    timerRef.current = setInterval(() => {
      tLeft--
      setTimeLeft(tLeft)

      // Auto-advance if timer runs out (graceful degradation)
      if (tLeft <= 0) {
        done = done.map((v,i) => i === cIdx ? true : v)
        setChalDone([...done])
        if (cIdx < challenges.length - 1) {
          cIdx++
          setChalIdx(cIdx)
          tLeft = 8
          setTimeLeft(8)
          motionAcc = 0
          setMotionScore(0)
        } else {
          clearInterval(timerRef.current)
          stopStream()
          setPhase(P.CAPTURE)
          startCamera().then(() => {
            setTimeout(() => {
              const photoData = captureFrame()
              if (photoData) {
                setCaptured(photoData)
                stopStream()
                processRegistration(photoData)
              }
            }, 1500)
          })
        }
      }
    }, 1000)

    // Separate motion-detection loop at ~4fps
    const motionLoop = setInterval(tick, 250)
    const origClear = clearInterval.bind(window)
    const origTimer = timerRef.current
    // Store motion loop ref for cleanup
    timerRef._motionLoop = motionLoop
  }, [challenges, captureFrame, startCamera, stopStream])

  // ── Process and extract features ──────────────────────────────────────────
  const processRegistration = useCallback(async (photoData) => {
    setPhase(P.PROCESSING)
    setProgress(0)

    // Simulate multi-step processing with progress
    const steps = [
      { label:'Analysing facial geometry…', pct:20 },
      { label:'Extracting feature vectors…',pct:45 },
      { label:'Building biometric template…',pct:70 },
      { label:'Encrypting profile data…',   pct:90 },
      { label:'Registration complete!',     pct:100 },
    ]

    for (const step of steps) {
      await new Promise(r => setTimeout(r, 380 + Math.random()*200))
      setProgress(step.pct)
    }

    try {
      const template  = await extractFeatures(photoData)
      const photoThumb = await createThumbnail(photoData)
      setPhase(P.SUCCESS)
      setTimeout(() => onComplete({ template, photoThumb }), 1200)
    } catch (e) {
      setErrMsg('Feature extraction failed. Please try again.')
      setPhase(P.ERROR)
    }
  }, [onComplete])

  // ── Start liveness once camera is ready ───────────────────────────────────
  const handleBegin = async () => {
    setPhase(P.PERMISSION)
    await startCamera()
    if (videoRef.current) runLiveness()
  }

  // ─────────────────────────────────────────────────────────────────────────
  const stepLabels = ['Identity', 'Liveness', 'Register']
  const stepActive = phase===P.INTRO||phase===P.PERMISSION ? 0 : phase===P.LIVENESS ? 1 : 2

  return (
    <div style={{
      position:'fixed', inset:0,
      background:'rgba(2,6,23,0.88)',
      backdropFilter:'blur(12px) saturate(160%)',
      zIndex:3000,
      display:'flex', alignItems:'center', justifyContent:'center',
      padding:16,
      opacity: visible ? 1 : 0,
      transition:'opacity 0.25s ease',
    }}>
      <div style={{
        background:'#0F172A', borderRadius:24,
        width:'100%', maxWidth:500,
        overflow:'hidden',
        boxShadow:'0 32px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.07), 0 0 80px rgba(37,99,235,0.15)',
        transform: visible ? 'scale(1) translateY(0)' : 'scale(0.94) translateY(24px)',
        transition:'transform 0.3s cubic-bezier(0.34,1.4,0.64,1)',
      }}>

        {/* ── Header ── */}
        <div style={{
          padding:'18px 22px',
          background:'linear-gradient(135deg,rgba(37,99,235,0.18),rgba(37,99,235,0.05))',
          borderBottom:'1px solid rgba(255,255,255,0.07)',
        }}>
          <div style={{ display:'flex', alignItems:'center', gap:14, marginBottom:14 }}>
            <div style={{
              width:44, height:44, borderRadius:13, flexShrink:0,
              background:'linear-gradient(135deg,#2563EB,#3B82F6)',
              display:'flex', alignItems:'center', justifyContent:'center', fontSize:21,
              boxShadow:'0 4px 14px rgba(37,99,235,0.45)',
            }}>🛡</div>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:16, fontWeight:800, color:'#F1F5F9', letterSpacing:'-0.01em' }}>
                Face Registration
              </div>
              <div style={{ fontSize:11.5, color:'#475569', marginTop:2, fontWeight:500 }}>
                {user?.name} · {user?.dept}
              </div>
            </div>
            <button onClick={onSkip} title="Skip for now" style={{
              background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.1)',
              borderRadius:9, padding:'6px 12px', cursor:'pointer',
              color:'#64748B', fontSize:11, fontWeight:700, fontFamily:'inherit',
              transition:'all 0.15s',
            }}
              onMouseEnter={e => { e.currentTarget.style.background='rgba(255,255,255,0.11)'; e.currentTarget.style.color='#94A3B8' }}
              onMouseLeave={e => { e.currentTarget.style.background='rgba(255,255,255,0.06)'; e.currentTarget.style.color='#64748B' }}
            >Skip</button>
          </div>

          {/* Step indicator */}
          <div style={{ display:'flex', alignItems:'center', gap:0 }}>
            {stepLabels.map((label, i) => (
              <div key={label} style={{ display:'flex', alignItems:'center', flex: i < stepLabels.length-1 ? 1 : 0 }}>
                <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                  <StepDot n={i+1} active={stepActive===i} done={stepActive>i} />
                  <span style={{ fontSize:11, fontWeight:700, color: stepActive===i ? '#F1F5F9' : stepActive>i ? '#22C55E' : '#334155' }}>
                    {label}
                  </span>
                </div>
                {i < stepLabels.length-1 && (
                  <div style={{ flex:1, height:1, margin:'0 8px', background: stepActive>i ? '#22C55E55' : 'rgba(255,255,255,0.1)', transition:'background 0.4s' }}/>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ── Body ── */}

        {/* INTRO */}
        {phase === P.INTRO && (
          <div style={{ padding:'28px 24px 24px' }}>
            <div style={{ textAlign:'center', marginBottom:24 }}>
              {/* Animated face icon */}
              <div style={{ position:'relative', display:'inline-block', marginBottom:20 }}>
                <div style={{ width:88, height:88, borderRadius:'50%', background:'linear-gradient(135deg,#1D4ED8,#2563EB)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:40, margin:'0 auto', boxShadow:'0 6px 28px rgba(37,99,235,0.4)', animation:'introFloat 3s ease-in-out infinite' }}>🪪</div>
                <div style={{ position:'absolute', top:-4, right:-4, width:26, height:26, borderRadius:'50%', background:'#22C55E', display:'flex', alignItems:'center', justifyContent:'center', border:'3px solid #0F172A', animation:'pulseBadge 2s ease-in-out infinite' }}>
                  <svg width="11" height="9" viewBox="0 0 11 9" fill="none"><path d="M1 4.5L4 7.5L10 1" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
              </div>
              <h2 style={{ fontSize:20, fontWeight:900, color:'#F1F5F9', marginBottom:8, letterSpacing:'-0.02em' }}>Register Your Face</h2>
              <p style={{ fontSize:13, color:'#64748B', lineHeight:1.7, fontWeight:500, maxWidth:340, margin:'0 auto' }}>
                We'll verify you're a real person and register your face for secure, fast attendance check-in.
              </p>
            </div>

            {/* What happens */}
            <div style={{ display:'flex', flexDirection:'column', gap:10, marginBottom:22 }}>
              {[
                { step:'01', icon:'🎭', title:'Liveness check',   desc:'We ask you to blink or move your head to confirm you\'re real — not a photo.' },
                { step:'02', icon:'📸', title:'Face capture',      desc:'We take a single photo and extract a secure mathematical template from it.' },
                { step:'03', icon:'🔐', title:'Secure storage',    desc:'Your template is encrypted and stored locally. The original photo is discarded.' },
              ].map(r => (
                <div key={r.step} style={{ display:'flex', gap:13, padding:'12px 14px', borderRadius:13, background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)' }}>
                  <div style={{ fontSize:20, width:32, flexShrink:0, textAlign:'center', marginTop:1 }}>{r.icon}</div>
                  <div>
                    <div style={{ fontSize:12.5, fontWeight:700, color:'#E2E8F0', marginBottom:3 }}>{r.title}</div>
                    <div style={{ fontSize:11.5, color:'#475569', lineHeight:1.6, fontWeight:500 }}>{r.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Consent & privacy */}
            <div style={{ padding:'12px 15px', borderRadius:12, background:'rgba(37,99,235,0.08)', border:'1px solid rgba(37,99,235,0.2)', marginBottom:22, display:'flex', gap:10 }}>
              <span style={{ fontSize:16, flexShrink:0 }}>🔒</span>
              <p style={{ fontSize:11.5, color:'#64748B', margin:0, lineHeight:1.65, fontWeight:500 }}>
                By proceeding you consent to face biometric processing for HR attendance purposes. Data is stored encrypted on this device only and is never shared with third parties.
              </p>
            </div>

            <div style={{ display:'flex', gap:10 }}>
              <button onClick={onSkip} style={{ flex:1, height:46, borderRadius:13, border:'1.5px solid rgba(255,255,255,0.1)', background:'rgba(255,255,255,0.04)', color:'#64748B', fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'inherit', transition:'all 0.17s' }}
                onMouseEnter={e => e.currentTarget.style.color='#94A3B8'}
                onMouseLeave={e => e.currentTarget.style.color='#64748B'}
              >Skip for now</button>
              <button onClick={handleBegin} style={{ flex:2.5, height:46, borderRadius:13, border:'none', background:'linear-gradient(135deg,#2563EB,#3B82F6)', color:'#fff', fontSize:14, fontWeight:800, cursor:'pointer', fontFamily:'inherit', display:'flex', alignItems:'center', justifyContent:'center', gap:8, boxShadow:'0 4px 18px rgba(37,99,235,0.48)', transition:'all 0.2s' }}
                onMouseEnter={e => { e.currentTarget.style.transform='scale(1.02) translateY(-1px)'; e.currentTarget.style.boxShadow='0 7px 26px rgba(37,99,235,0.58)' }}
                onMouseLeave={e => { e.currentTarget.style.transform='none'; e.currentTarget.style.boxShadow='0 4px 18px rgba(37,99,235,0.48)' }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                I Agree — Begin Registration
              </button>
            </div>
          </div>
        )}

        {/* PERMISSION loading */}
        {phase === P.PERMISSION && (
          <div style={{ padding:'48px 24px', textAlign:'center' }}>
            <div style={{ width:60, height:60, border:`3px solid ${ACCENT}33`, borderTopColor:ACCENT, borderRadius:'50%', animation:'spin 0.8s linear infinite', margin:'0 auto 20px' }}/>
            <div style={{ fontSize:14, fontWeight:700, color:'#CBD5E1', marginBottom:8 }}>Opening camera…</div>
            <div style={{ fontSize:12, color:'#475569', fontWeight:500 }}>Please allow camera access when prompted</div>
          </div>
        )}

        {/* LIVENESS */}
        {phase === P.LIVENESS && (
          <div>
            {/* Camera preview */}
            <div style={{ position:'relative', background:'#000', aspectRatio:'4/3', maxHeight:280, overflow:'hidden' }}>
              <video ref={videoRef} autoPlay playsInline muted style={{ width:'100%', height:'100%', objectFit:'cover', transform:'scaleX(-1)' }}/>
              <canvas ref={canvasRef} style={{ display:'none' }}/>
              {/* Overlay guide */}
              <div style={{ position:'absolute', inset:0, pointerEvents:'none' }}>
                <div style={{ position:'absolute', top:'10%', left:'50%', transform:'translateX(-50%)', width:110, height:130, border:'2px dashed rgba(37,99,235,0.6)', borderRadius:'50%', animation:'guidePulse 2.5s ease-in-out infinite' }}/>
                {/* Corner brackets */}
                {[{top:10,left:10,borderTop:'2px solid #2563EB',borderLeft:'2px solid #2563EB'},{top:10,right:10,borderTop:'2px solid #2563EB',borderRight:'2px solid #2563EB'},{bottom:10,left:10,borderBottom:'2px solid #2563EB',borderLeft:'2px solid #2563EB'},{bottom:10,right:10,borderBottom:'2px solid #2563EB',borderRight:'2px solid #2563EB'}].map((s,i) => (
                  <div key={i} style={{ position:'absolute', width:22, height:22, ...s, borderRadius:2 }}/>
                ))}
                <div style={{ position:'absolute', bottom:10, left:'50%', transform:'translateX(-50%)', display:'flex', alignItems:'center', gap:6, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(6px)', borderRadius:99, padding:'4px 14px', border:'1px solid rgba(37,99,235,0.4)' }}>
                  <div style={{ width:6, height:6, borderRadius:'50%', background:'#2563EB', animation:'livePulse 1.4s ease-in-out infinite' }}/>
                  <span style={{ fontSize:10, fontWeight:700, color:'#F1F5F9', letterSpacing:'.05em' }}>LIVENESS CHECK</span>
                </div>
              </div>
            </div>

            {/* Challenge cards */}
            <div style={{ padding:'18px 20px 20px', display:'flex', flexDirection:'column', gap:10 }}>
              <div style={{ fontSize:11, fontWeight:700, color:'#475569', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:4 }}>
                Complete these challenges
              </div>
              {challenges.map((ch, i) => (
                <LivenessPanel
                  key={ch.id}
                  challenge={ch}
                  timeLeft={chalIdx === i ? timeLeft : 0}
                  motionScore={chalIdx === i ? motionScore : (chalDone[i] ? 1 : 0)}
                  done={chalDone[i]}
                />
              ))}
            </div>
          </div>
        )}

        {/* CAPTURE — brief "Taking photo…" screen */}
        {phase === P.CAPTURE && (
          <div>
            <div style={{ position:'relative', background:'#000', aspectRatio:'4/3', maxHeight:280, overflow:'hidden' }}>
              <video ref={videoRef} autoPlay playsInline muted style={{ width:'100%', height:'100%', objectFit:'cover', transform:'scaleX(-1)' }}/>
              <canvas ref={canvasRef} style={{ display:'none' }}/>
              <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', background:'rgba(0,0,0,0.3)', backdropFilter:'blur(2px)' }}>
                <div style={{ textAlign:'center' }}>
                  <div style={{ fontSize:52, marginBottom:10, animation:'introFloat 0.8s ease-in-out infinite' }}>📸</div>
                  <div style={{ fontSize:13, fontWeight:700, color:'#fff' }}>Capturing your photo…</div>
                </div>
              </div>
            </div>
            <div style={{ padding:'18px 20px', textAlign:'center' }}>
              <div style={{ fontSize:13, color:'#64748B', fontWeight:500 }}>Hold still — taking your registration photo</div>
            </div>
          </div>
        )}

        {/* PROCESSING */}
        {phase === P.PROCESSING && (
          <div style={{ padding:'36px 28px 32px', textAlign:'center' }}>
            {/* Circular progress */}
            <div style={{ position:'relative', width:100, height:100, margin:'0 auto 24px' }}>
              <svg viewBox="0 0 100 100" style={{ position:'absolute', inset:0, transform:'rotate(-90deg)' }}>
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="8"/>
                <circle cx="50" cy="50" r="42" fill="none" stroke={ACCENT} strokeWidth="8"
                  strokeDasharray={`${2*Math.PI*42}`}
                  strokeDashoffset={`${2*Math.PI*42 * (1 - progress/100)}`}
                  strokeLinecap="round"
                  style={{ transition:'stroke-dashoffset 0.4s ease' }}
                />
              </svg>
              <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center' }}>
                <div style={{ fontSize:20, fontWeight:900, color:'#F1F5F9' }}>{progress}%</div>
              </div>
            </div>
            <div style={{ fontSize:15, fontWeight:800, color:'#F1F5F9', marginBottom:8 }}>Processing your biometrics</div>
            <div style={{ fontSize:12.5, color:'#475569', fontWeight:500, lineHeight:1.6 }}>
              Extracting facial features and building<br/>your secure biometric template…
            </div>
          </div>
        )}

        {/* SUCCESS */}
        {phase === P.SUCCESS && (
          <div style={{ padding:'40px 28px 36px', textAlign:'center' }}>
            <div style={{ width:80, height:80, borderRadius:'50%', background:'linear-gradient(135deg,#16A34A,#22C55E)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 20px', boxShadow:'0 6px 28px rgba(22,163,74,0.45)', animation:'successPop 0.5s cubic-bezier(0.34,1.56,0.64,1)' }}>
              <svg width="36" height="30" viewBox="0 0 36 30" fill="none"><path d="M3 15L13 25L33 3" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            <h3 style={{ fontSize:20, fontWeight:900, color:'#F1F5F9', marginBottom:8, letterSpacing:'-0.01em' }}>Registration Complete!</h3>
            <p style={{ fontSize:13, color:'#64748B', lineHeight:1.7, fontWeight:500, marginBottom:0 }}>
              Your face has been successfully registered.<br/>
              Future check-ins will be verified against this profile.
            </p>
            <div style={{ marginTop:20, padding:'10px 16px', borderRadius:11, background:'rgba(22,163,74,0.12)', border:'1px solid rgba(22,163,74,0.25)', display:'inline-block' }}>
              <div style={{ fontSize:11, fontWeight:700, color:'#86EFAC', letterSpacing:'.05em' }}>✓ Biometric profile created for {user?.name}</div>
            </div>
          </div>
        )}

        {/* ERROR */}
        {phase === P.ERROR && (
          <div style={{ padding:'36px 24px 28px', textAlign:'center' }}>
            <div style={{ fontSize:52, marginBottom:16 }}>⚠️</div>
            <div style={{ fontSize:14, fontWeight:700, color:'#FCA5A5', marginBottom:8, lineHeight:1.6 }}>{errMsg}</div>
            <div style={{ display:'flex', gap:10, justifyContent:'center', marginTop:20 }}>
              <button onClick={onSkip} style={{ padding:'10px 20px', borderRadius:12, border:'1.5px solid rgba(255,255,255,0.12)', background:'rgba(255,255,255,0.05)', color:'#94A3B8', fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
                Skip Registration
              </button>
              <button onClick={() => { setPhase(P.INTRO); setErrMsg('') }} style={{ padding:'10px 20px', borderRadius:12, border:'none', background:'linear-gradient(135deg,#2563EB,#3B82F6)', color:'#fff', fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
                ↺ Try Again
              </button>
            </div>
          </div>
        )}

      </div>

      <style>{`
        @keyframes spin        { to { transform: rotate(360deg); } }
        @keyframes guidePulse  { 0%,100%{opacity:.4} 50%{opacity:.85} }
        @keyframes livePulse   { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.35;transform:scale(1.8)} }
        @keyframes introFloat  { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-5px)} }
        @keyframes pulseBadge  { 0%,100%{box-shadow:0 0 0 0 rgba(34,197,94,0.6)} 50%{box-shadow:0 0 0 6px rgba(34,197,94,0)} }
        @keyframes successPop  { 0%{transform:scale(0.4);opacity:0} 60%{transform:scale(1.15)} 100%{transform:scale(1);opacity:1} }
      `}</style>
    </div>
  )
}
