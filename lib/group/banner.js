// Banner welcome/goodbye (gaya Haimiya MD): foto profil bulat + judul + nama + sub-teks, di atas background gradasi.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import _m27 from 'child_process'
const { execFile } = _m27

const ROOT = path.join(__dirname, '..', '..')
const FONT_BOLD = path.join(ROOT, 'assets', 'fonts', 'Poppins-Bold.ttf')
const FONT_REG = path.join(ROOT, 'assets', 'fonts', 'Poppins-Regular.ttf')
const DEFAULT_AVATAR = path.join(ROOT, 'assets', 'default-avatar.jpg')

function ffmpegPath() {
  try { return require('@ffmpeg-installer/ffmpeg').path } catch { return 'ffmpeg' }
}

function esc(t) { // aman untuk drawtext ffmpeg
  return String(t).replace(/\\/g, '\\\\\\\\').replace(/:/g, '\\:').replace(/'/g, "\u2019")
}
function cut(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s }

async function run(args) {
  return new Promise((res, rej) => execFile(ffmpegPath(), ['-y', '-loglevel', 'error', ...args],
    { timeout: 20000, maxBuffer: 10 * 1024 * 1024 }, (err, _o, stderr) => err ? rej(new Error(String(stderr).trim() || err.message)) : res()))
}

// type: 'welcome' | 'goodbye'
async function buildBanner({ type = 'welcome', avatarBuf, title, name, line1, line2 }) {
  const isWelcome = type !== 'goodbye'
  const WM = cut(global.watermark === undefined ? 'Haimiya MD' : global.watermark, 30) // wm: settings.js -> global.watermark
  const bg = path.join(ROOT, 'assets', isWelcome ? 'welcome-bg.png' : 'goodbye-bg.png')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banner-'))
  const avatarPath = path.join(dir, 'avatar.jpg')
  const out = path.join(dir, 'out.png')
  try {
    fs.writeFileSync(avatarPath, avatarBuf && avatarBuf.length ? avatarBuf : fs.readFileSync(DEFAULT_AVATAR))

    const R = 108 // radius foto profil
    const CX = 90 + R, CY = 200
    const circle = (r) => `geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(lte(hypot(X-${r},Y-${r}),${r}),255,0)'`
    const filter = [
      // cincin putih di belakang foto
      `color=c=white:s=${(R + 6) * 2}x${(R + 6) * 2},format=rgba,${circle(R + 6)}[ring]`,
      `[1:v]scale=${R * 2}:${R * 2}:force_original_aspect_ratio=increase,crop=${R * 2}:${R * 2},format=rgba,${circle(R)}[pp]`,
      `[0:v][ring]overlay=x=${CX - R - 6}:y=${CY - R - 6}[b1]`,
      `[b1][pp]overlay=x=${CX - R}:y=${CY - R}[b2]`,
      `[b2]drawtext=fontfile='${FONT_BOLD}':text='${esc(title)}':fontcolor=white:fontsize=58:x=340:y=96:shadowcolor=black@0.5:shadowx=2:shadowy=2,` +
      `drawtext=fontfile='${FONT_BOLD}':text='${esc(cut(name, 20))}':fontcolor=white:fontsize=40:x=340:y=172:shadowcolor=black@0.5:shadowx=2:shadowy=2,` +
      `drawtext=fontfile='${FONT_REG}':text='${esc(cut(line1, 34))}':fontcolor=${isWelcome ? '#e9d5ff' : '#fecaca'}:fontsize=28:x=340:y=232,` +
      `drawtext=fontfile='${FONT_REG}':text='${esc(cut(line2, 34))}':fontcolor=${isWelcome ? '#e9d5ff' : '#fecaca'}:fontsize=28:x=340:y=272` +
      (WM ? `,drawtext=fontfile='${FONT_REG}':text='${esc('© ' + WM)}':fontcolor=white@0.8:fontsize=22:x=w-tw-32:y=h-th-24:shadowcolor=black@0.6:shadowx=1:shadowy=1` : '')
    ].join(';')

    await run(['-i', bg, '-i', avatarPath, '-filter_complex', filter, '-frames:v', '1', '-update', '1', out])
    return require('../watermark').mark(fs.readFileSync(out))
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

const _exports = { buildBanner }

export default _exports
export { _exports as 'module.exports' }
