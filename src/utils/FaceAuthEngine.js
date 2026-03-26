/**
 * FaceAuthEngine.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure browser-based face feature extraction and similarity matching.
 * No external AI libraries — uses canvas pixel analysis with:
 *   • Luminance histogram (64 buckets)  → 40% weight
 *   • RGB channel histograms (32 buckets each) → 30% weight
 *   • Gradient / edge density map (8×8 zones) → 20% weight
 *   • Facial region intensity ratios (eyes / nose / mouth zones) → 10% weight
 *
 * All templates are stored as compact Float32Arrays (never raw images).
 * A lightweight XOR-based obfuscation layer protects localStorage data.
 *
 * Accuracy note: This is software-only matching suitable for HR demo
 * applications. Production biometric systems require dedicated ML models.
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ── Constants ─────────────────────────────────────────────────────────────────
const LUMA_BUCKETS  = 64
const RGB_BUCKETS   = 32
const ZONE_ROWS     = 8
const ZONE_COLS     = 8
const TEMPLATE_SIZE = LUMA_BUCKETS + RGB_BUCKETS * 3 + ZONE_ROWS * ZONE_COLS + 12

// Match thresholds
export const THRESHOLD_STRICT  = 0.72   // high security (less false accepts)
export const THRESHOLD_STANDARD = 0.62  // balanced default
export const THRESHOLD_RELAXED  = 0.52  // accommodates lighting variation

// ── Obfuscation (NOT real encryption — demo safety only) ──────────────────────
const OBF_KEY = 0x5A  // XOR key

function obfuscate(str) {
  return btoa(str.split('').map(c => String.fromCharCode(c.charCodeAt(0) ^ OBF_KEY)).join(''))
}

function deobfuscate(str) {
  try {
    return atob(str).split('').map(c => String.fromCharCode(c.charCodeAt(0) ^ OBF_KEY)).join('')
  } catch { return null }
}

// ── Canvas pixel extraction ───────────────────────────────────────────────────
/**
 * Extract normalised feature vector from an image data URL.
 * Resizes to 128×128 internally for consistent analysis.
 * Returns Float32Array of length TEMPLATE_SIZE.
 */
export function extractFeatures(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      try {
        const SIZE = 128
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = SIZE
        const ctx = canvas.getContext('2d')

        // Draw and sample
        ctx.drawImage(img, 0, 0, SIZE, SIZE)
        const { data } = ctx.getImageData(0, 0, SIZE, SIZE)
        const N = SIZE * SIZE

        // ── 1. Luminance histogram (64 buckets) ───────────────────────
        const lumaHist = new Float32Array(LUMA_BUCKETS)
        for (let i = 0; i < N; i++) {
          const r = data[i*4], g = data[i*4+1], b = data[i*4+2]
          const luma = (0.299*r + 0.587*g + 0.114*b) / 255
          const bucket = Math.min(LUMA_BUCKETS - 1, Math.floor(luma * LUMA_BUCKETS))
          lumaHist[bucket]++
        }
        normalize(lumaHist)

        // ── 2. RGB channel histograms (32 buckets each) ───────────────
        const rHist = new Float32Array(RGB_BUCKETS)
        const gHist = new Float32Array(RGB_BUCKETS)
        const bHist = new Float32Array(RGB_BUCKETS)
        for (let i = 0; i < N; i++) {
          const ri = Math.min(RGB_BUCKETS-1, Math.floor(data[i*4]   / 8))
          const gi = Math.min(RGB_BUCKETS-1, Math.floor(data[i*4+1] / 8))
          const bi = Math.min(RGB_BUCKETS-1, Math.floor(data[i*4+2] / 8))
          rHist[ri]++; gHist[gi]++; bHist[bi]++
        }
        normalize(rHist); normalize(gHist); normalize(bHist)

        // ── 3. Gradient map (8×8 zone edge density) ───────────────────
        const gradMap = new Float32Array(ZONE_ROWS * ZONE_COLS)
        const zoneW = SIZE / ZONE_COLS, zoneH = SIZE / ZONE_ROWS
        for (let zy = 0; zy < ZONE_ROWS; zy++) {
          for (let zx = 0; zx < ZONE_COLS; zx++) {
            let grad = 0, count = 0
            const y0 = Math.floor(zy * zoneH), y1 = Math.floor((zy+1) * zoneH)
            const x0 = Math.floor(zx * zoneW), x1 = Math.floor((zx+1) * zoneW)
            for (let y = y0+1; y < y1-1; y++) {
              for (let x = x0+1; x < x1-1; x++) {
                const luma = (px, py) => {
                  const off = (py*SIZE + px)*4
                  return 0.299*data[off] + 0.587*data[off+1] + 0.114*data[off+2]
                }
                const gx = luma(x+1,y) - luma(x-1,y)
                const gy = luma(x,y+1) - luma(x,y-1)
                grad += Math.sqrt(gx*gx + gy*gy)
                count++
              }
            }
            gradMap[zy*ZONE_COLS + zx] = count > 0 ? grad / count / 360 : 0
          }
        }

        // ── 4. Facial region intensity ratios (12 values) ─────────────
        // Approximate facial landmark zones (as fractions of image)
        const faceRegions = [
          [0.15, 0.15, 0.35, 0.35],  // left eye region
          [0.55, 0.15, 0.35, 0.35],  // right eye region
          [0.35, 0.40, 0.30, 0.20],  // nose bridge
          [0.25, 0.60, 0.50, 0.20],  // mouth region
          [0.10, 0.05, 0.30, 0.30],  // left forehead
          [0.60, 0.05, 0.30, 0.30],  // right forehead
          [0.05, 0.35, 0.20, 0.30],  // left cheek
          [0.75, 0.35, 0.20, 0.30],  // right cheek
          [0.30, 0.75, 0.40, 0.20],  // chin
          [0.25, 0.30, 0.50, 0.15],  // eye-line
          [0.20, 0.50, 0.60, 0.15],  // nose-line
          [0.15, 0.10, 0.70, 0.80],  // full face
        ]
        const regionIntensity = new Float32Array(12)
        faceRegions.forEach(([fx, fy, fw, fh], idx) => {
          const px0 = Math.floor(fx*SIZE), py0 = Math.floor(fy*SIZE)
          const px1 = Math.min(SIZE, Math.floor((fx+fw)*SIZE))
          const py1 = Math.min(SIZE, Math.floor((fy+fh)*SIZE))
          let sum = 0, cnt = 0
          for (let y = py0; y < py1; y++) {
            for (let x = px0; x < px1; x++) {
              const off = (y*SIZE+x)*4
              sum += 0.299*data[off] + 0.587*data[off+1] + 0.114*data[off+2]
              cnt++
            }
          }
          regionIntensity[idx] = cnt > 0 ? (sum / cnt) / 255 : 0
        })

        // ── Assemble template ─────────────────────────────────────────
        const template = new Float32Array(TEMPLATE_SIZE)
        let off = 0
        lumaHist.forEach(v => { template[off++] = v })
        rHist.forEach(v    => { template[off++] = v })
        gHist.forEach(v    => { template[off++] = v })
        bHist.forEach(v    => { template[off++] = v })
        gradMap.forEach(v  => { template[off++] = v })
        regionIntensity.forEach(v => { template[off++] = v })

        resolve(template)
      } catch (e) { reject(e) }
    }
    img.onerror = () => reject(new Error('Image load failed'))
    img.src = dataUrl
  })
}

/** L2-normalise an array in-place */
function normalize(arr) {
  let sum = 0
  for (let i = 0; i < arr.length; i++) sum += arr[i] * arr[i]
  const mag = Math.sqrt(sum) || 1
  for (let i = 0; i < arr.length; i++) arr[i] /= mag
}

/**
 * Weighted cosine similarity between two feature templates.
 * Returns 0 (no match) … 1 (perfect match).
 */
export function computeSimilarity(a, b) {
  if (!a || !b || a.length !== b.length) return 0

  // Section weights
  const lumaW  = 0.40
  const rgbW   = 0.30
  const gradW  = 0.20
  const faceW  = 0.10

  const lumaLen  = LUMA_BUCKETS
  const rgbLen   = RGB_BUCKETS * 3
  const gradLen  = ZONE_ROWS * ZONE_COLS
  // const faceLen  = 12

  const lumaStart = 0
  const rgbStart  = lumaLen
  const gradStart = lumaLen + rgbLen
  const faceStart = lumaLen + rgbLen + gradLen

  const lumaSim  = cosineSim(a, b, lumaStart, lumaStart + lumaLen)
  const rgbSim   = cosineSim(a, b, rgbStart,  rgbStart  + rgbLen)
  const gradSim  = cosineSim(a, b, gradStart, gradStart + gradLen)
  const faceSim  = cosineSim(a, b, faceStart, faceStart + 12)

  return lumaW*lumaSim + rgbW*rgbSim + gradW*gradSim + faceW*faceSim
}

function cosineSim(a, b, start, end) {
  let dot = 0, normA = 0, normB = 0
  for (let i = start; i < end; i++) {
    dot   += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  return normA > 0 && normB > 0 ? dot / (Math.sqrt(normA) * Math.sqrt(normB)) : 0
}

// ── Template serialisation ────────────────────────────────────────────────────
export function templateToString(template) {
  // Store as base64-encoded packed float array
  const buffer = new ArrayBuffer(template.length * 4)
  const view   = new DataView(buffer)
  template.forEach((v, i) => view.setFloat32(i*4, v, true))
  const bytes  = new Uint8Array(buffer)
  let binary   = ''
  bytes.forEach(b => { binary += String.fromCharCode(b) })
  return btoa(binary)
}

export function templateFromString(str) {
  try {
    const binary = atob(str)
    const buffer = new ArrayBuffer(binary.length)
    const view   = new DataView(buffer)
    for (let i = 0; i < binary.length; i++) view.setUint8(i, binary.charCodeAt(i))
    const result = new Float32Array(buffer.byteLength / 4)
    for (let i = 0; i < result.length; i++) result[i] = view.getFloat32(i*4, true)
    return result
  } catch { return null }
}

// ── localStorage biometric store ──────────────────────────────────────────────
const LS_BIO_KEY = 'hrNexus_biometrics_v1'

export function loadBiometricProfiles() {
  try {
    const raw = localStorage.getItem(LS_BIO_KEY)
    if (!raw) return {}
    const json = deobfuscate(raw)
    if (!json) return {}
    const parsed = JSON.parse(json)
    // Deserialise templates
    const result = {}
    for (const [id, profile] of Object.entries(parsed)) {
      result[id] = {
        ...profile,
        template: profile.templateStr ? templateFromString(profile.templateStr) : null,
      }
    }
    return result
  } catch { return {} }
}

export function saveBiometricProfiles(profiles) {
  try {
    // Serialise templates before storing
    const serialised = {}
    for (const [id, profile] of Object.entries(profiles)) {
      serialised[id] = {
        userId:       profile.userId,
        userName:     profile.userName,
        registeredAt: profile.registeredAt,
        templateStr:  profile.template ? templateToString(profile.template) : null,
        photoThumb:   profile.photoThumb || null,  // tiny 40×40 thumbnail only
      }
    }
    const json = JSON.stringify(serialised)
    localStorage.setItem(LS_BIO_KEY, obfuscate(json))
  } catch (e) { console.warn('Biometric save failed:', e) }
}

/**
 * Create a 40×40 thumbnail from a full dataUrl for preview display.
 * Stored separately from the template — never used for matching.
 */
export async function createThumbnail(dataUrl) {
  return new Promise(resolve => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 40
      canvas.getContext('2d').drawImage(img, 0, 0, 40, 40)
      resolve(canvas.toDataURL('image/jpeg', 0.6))
    }
    img.onerror = () => resolve(null)
    img.src = dataUrl
  })
}

// ── Liveness challenge generator ──────────────────────────────────────────────
export const LIVENESS_CHALLENGES = [
  { id: 'blink',     icon: '👁',  label: 'Blink twice',         instruction: 'Please blink your eyes twice'       },
  { id: 'left',      icon: '←',   label: 'Turn head left',      instruction: 'Slowly turn your head to the left'  },
  { id: 'right',     icon: '→',   label: 'Turn head right',     instruction: 'Slowly turn your head to the right' },
  { id: 'nod',       icon: '↕',   label: 'Nod your head',       instruction: 'Slowly nod your head up and down'   },
  { id: 'smile',     icon: '😊',  label: 'Smile naturally',     instruction: 'Give a natural smile'               },
]

/** Pick 2 random challenges for a session */
export function pickChallenges() {
  const shuffled = [...LIVENESS_CHALLENGES].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, 2)
}

/**
 * Analyse motion between two consecutive frames to detect challenge completion.
 * Returns a 0–1 confidence score that motion occurred.
 */
export function analyseMotion(frame1DataUrl, frame2DataUrl) {
  return new Promise(resolve => {
    const SIZE = 64
    const loadPixels = (url) => new Promise(res => {
      const img = new Image()
      img.onload = () => {
        const c = document.createElement('canvas')
        c.width = c.height = SIZE
        c.getContext('2d').drawImage(img, 0, 0, SIZE, SIZE)
        res(c.getContext('2d').getImageData(0, 0, SIZE, SIZE).data)
      }
      img.onerror = () => res(null)
      img.src = url
    })

    Promise.all([loadPixels(frame1DataUrl), loadPixels(frame2DataUrl)]).then(([d1, d2]) => {
      if (!d1 || !d2) { resolve(0); return }
      let diff = 0
      const N = SIZE * SIZE
      for (let i = 0; i < N; i++) {
        const dr = Math.abs(d1[i*4]   - d2[i*4])
        const dg = Math.abs(d1[i*4+1] - d2[i*4+1])
        const db = Math.abs(d1[i*4+2] - d2[i*4+2])
        diff += (dr + dg + db) / 3
      }
      // Normalise to 0–1 (255 max per pixel, 64×64 pixels)
      resolve(Math.min(1, diff / (N * 40)))  // 40-unit average diff → 1.0
    })
  })
}
