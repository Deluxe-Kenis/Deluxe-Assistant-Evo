// Hapus background di server sendiri (model U2-Net). Pra/pasca-proses mengikuti skrip scrape-removebg.
// Jalur "cloud" skrip itu sengaja tidak dipakai. Model diunduh sekali dari rilis resmi proyek rembg.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import sharp from 'sharp'

const SIZE = 320
const MEAN = [0.485, 0.456, 0.406]
const STD = [0.229, 0.224, 0.225]
const MODELS = { lite: 'u2netp.onnx', full: 'u2net.onnx' } // ±4,5 MB dan ±176 MB
const BASE = 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/'
const DIR = path.join(__dirname, '../../database/models')

const sessions = new Map()

async function modelPath(kind) {
  const file = path.join(DIR, MODELS[kind])
  if (fs.existsSync(file) && fs.statSync(file).size > 1e6) return file
  fs.mkdirSync(DIR, { recursive: true })
  const res = await fetch(BASE + MODELS[kind], { signal: AbortSignal.timeout(600000) })
  if (!res.ok) throw new Error(`Gagal mengunduh model (${res.status}).`)
  fs.writeFileSync(file + '.part', Buffer.from(await res.arrayBuffer()))
  fs.renameSync(file + '.part', file)
  return file
}

function loadOrt() {
  try { return require('onnxruntime-node') }
  catch { throw new Error('Paket onnxruntime-node belum terpasang. Jalankan: npm install') }
}

function session(ort, kind) {
  if (!sessions.has(kind)) {
    const p = modelPath(kind).then((file) => ort.InferenceSession.create(file))
    p.catch(() => sessions.delete(kind))
    sessions.set(kind, p)
  }
  return sessions.get(kind)
}

// morphological opening 5x5 (rapikan tepi mask)
function opening(mask, w, h) {
  const pass = (src, horizontal, pick, start) => {
    const out = Uint8Array.from(src)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let v = start
        for (let d = -2; d <= 2; d++) {
          const xx = horizontal ? x + d : x
          const yy = horizontal ? y : y + d
          if (xx >= 0 && yy >= 0 && xx < w && yy < h) v = pick(v, src[yy * w + xx])
        }
        out[y * w + x] = v
      }
    }
    return out
  }
  const eroded = pass(pass(mask, true, Math.min, 255), false, Math.min, 255)
  return pass(pass(eroded, true, Math.max, 0), false, Math.max, 0)
}

// Buffer gambar -> Buffer PNG transparan
async function removeBackground(input, kind = 'lite') {
  if (!MODELS[kind]) kind = 'lite'
  const ort = loadOrt()
  const { data: rgba, info } = await sharp(input).rotate()
    .resize(2048, 2048, { fit: 'inside', withoutEnlargement: true })
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width, height } = info
  const raw = { raw: { width, height, channels: 4 } }

  const small = await sharp(rgba, raw).resize(SIZE, SIZE, { fit: 'fill' }).raw().toBuffer()
  const pixels = SIZE * SIZE
  const tensor = new Float32Array(3 * pixels)
  for (let i = 0; i < pixels; i++) {
    for (let c = 0; c < 3; c++) tensor[c * pixels + i] = (small[i * 4 + c] / 255 - MEAN[c]) / STD[c]
  }

  const s = await session(ort, kind)
  const out = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', tensor, [1, 3, SIZE, SIZE]) })
  const pred = out[s.outputNames[0]].data
  const mask = Buffer.alloc(pixels)
  for (let i = 0; i < pixels; i++) mask[i] = Math.round(Math.min(1, Math.max(0, pred[i])) * 255)

  const full = await sharp(mask, { raw: { width: SIZE, height: SIZE, channels: 1 } })
    .resize(width, height, { fit: 'fill' }).toColourspace('b-w').raw().toBuffer()
  const alpha = opening(full, width, height)
  let kept = 0
  for (let i = 0; i < width * height; i++) {
    const a = alpha[i] < 128 ? 0 : alpha[i]
    if (a) kept++
    rgba[i * 4 + 3] = Math.min(rgba[i * 4 + 3], a)
  }
  if (kept < width * height * 0.005) throw new Error('Objek utama tidak terdeteksi.')
  return sharp(rgba, raw).png().toBuffer()
}

const _exports = { removeBackground, opening }

export default _exports
export { _exports as 'module.exports' }
