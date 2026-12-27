// Kartu streak gaya TikTok (api + angka besar + konfeti + 7 hari terakhir) → PNG Buffer.
// Dipakai plugins/group/absenharian.js saat streak mencapai milestone (5/10/25/50/100/...).
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import path from 'path'
const FONT_DIR = path.join(__dirname, '..', '..', 'assets', 'fonts')

const MILESTONES = [5, 10, 25, 50, 75, 100, 150, 200, 250, 300, 365, 500, 730, 1000]
const TIERS = [
  [1000, 'DEWA STREAK', ['#ffe27a', '#ff9f1c']], [730, 'DUA TAHUN API', ['#ffe27a', '#ff9f1c']], [500, 'LEGENDA ABADI', ['#e0aaff', '#9d4edd']],
  [365, 'SATU TAHUN PENUH', ['#ffe27a', '#ff9f1c']], [300, 'TAK TERHENTIKAN', ['#9bf6ff', '#4cc9f0']], [200, 'MASTER KONSISTEN', ['#9bf6ff', '#4cc9f0']],
  [100, 'LEGENDA STREAK', ['#ffe27a', '#ff9f1c']], [50, 'API ABADI', ['#d9d9d9', '#8d99ae']], [25, 'RAJIN BANGET', ['#f4a261', '#bc6c25']],
  [10, 'MULAI KONSISTEN', ['#f4a261', '#bc6c25']], [5, 'MULAI PANAS', ['#f4a261', '#bc6c25']], [0, 'LANJUTKAN API-MU', ['#f4a261', '#bc6c25']]
]
const tierOf = (n) => TIERS.find((t) => n >= t[0])
const isMilestone = (n) => MILESTONES.includes(n) || (n > 1000 && n % 500 === 0)

let canvasLib, fontsDone = false
function lib() {
  if (!canvasLib) canvasLib = require('@napi-rs/canvas')
  if (!fontsDone) {
    fontsDone = true
    for (const [f, fam] of [['Poppins-Bold.ttf', 'PoppinsB'], ['Poppins-Medium.ttf', 'PoppinsM']]) {
      try { canvasLib.GlobalFonts.registerFromPath(path.join(FONT_DIR, f), fam) } catch {}
    }
  }
  return canvasLib
}

function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }

function flamePath(ctx, cx, top, w, h, scale = 1) {
  const x = (v) => cx + v * w * 0.5 * scale, y = (v) => top + v * h
  ctx.beginPath()
  ctx.moveTo(x(0.05), y(0))
  ctx.bezierCurveTo(x(0.25), y(0.18), x(0.62), y(0.22), x(0.55), y(0.46))
  ctx.bezierCurveTo(x(0.78), y(0.38), x(0.86), y(0.30), x(0.82), y(0.22))
  ctx.bezierCurveTo(x(1.34), y(0.42), x(1.28), y(0.86), x(0), y(1))
  ctx.bezierCurveTo(x(-1.28), y(0.86), x(-1.34), y(0.46), x(-0.84), y(0.28))
  ctx.bezierCurveTo(x(-0.80), y(0.40), x(-0.66), y(0.46), x(-0.52), y(0.46))
  ctx.bezierCurveTo(x(-0.56), y(0.24), x(-0.18), y(0.14), x(0.05), y(0))
  ctx.closePath()
}

const circle = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.closePath() }

// opsi: { name, streak, best, total, avatar:Buffer|null, days:[{label,done}], bot, milestone:boolean }
async function renderStreakCard(o) {
  const { createCanvas, loadImage } = lib()
  const W = 1080, H = 1440, cx = W / 2
  const n = Math.max(0, Math.floor(o.streak || 0))
  const [, tierName, [c1, c2]] = tierOf(n)
  const cv = createCanvas(W, H), ctx = cv.getContext('2d')

  // latar gelap + cahaya hangat
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#0a0a12'); bg.addColorStop(0.55, '#16101f'); bg.addColorStop(1, '#2a0d12')
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(cx, 700, 40, cx, 700, 620)
  glow.addColorStop(0, 'rgba(255,120,30,0.55)'); glow.addColorStop(0.5, 'rgba(255,70,40,0.18)'); glow.addColorStop(1, 'rgba(255,60,40,0)')
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H)

  // konfeti (khusus milestone lebih ramai)
  const rand = rng(n + 7), pal = ['#ffd166', '#ff6b35', '#ef476f', '#06d6a0', '#4cc9f0', '#ffffff']
  const pieces = o.milestone ? 130 : 45
  for (let i = 0; i < pieces; i++) {
    const px = rand() * W, py = rand() * H * 0.9, s = 8 + rand() * 16
    ctx.save(); ctx.translate(px, py); ctx.rotate(rand() * Math.PI); ctx.globalAlpha = 0.45 + rand() * 0.5
    ctx.fillStyle = pal[Math.floor(rand() * pal.length)]
    if (rand() > 0.5) ctx.fillRect(-s / 2, -s / 4, s, s / 2); else { circle(ctx, 0, 0, s / 3); ctx.fill() }
    ctx.restore()
  }
  ctx.globalAlpha = 1

  // avatar + nama
  const ay = 215, ar = 92
  const ring = ctx.createLinearGradient(cx - ar, ay - ar, cx + ar, ay + ar); ring.addColorStop(0, c1); ring.addColorStop(1, c2)
  circle(ctx, cx, ay, ar + 9); ctx.fillStyle = ring; ctx.fill()
  circle(ctx, cx, ay, ar); ctx.fillStyle = '#1d1d29'; ctx.fill()
  if (o.avatar) {
    try { const img = await loadImage(o.avatar); ctx.save(); circle(ctx, cx, ay, ar); ctx.clip(); ctx.drawImage(img, cx - ar, ay - ar, ar * 2, ar * 2); ctx.restore() } catch {}
  }
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'
  let nm = String(o.name || 'Kamu'); if (nm.length > 22) nm = nm.slice(0, 21) + '…'
  ctx.font = '44px PoppinsB, sans-serif'; ctx.fillText(nm, cx, ay + ar + 78)

  // api besar
  const fTop = 400, fW = 560, fH = 640
  ctx.save(); ctx.shadowColor = 'rgba(255,110,20,0.9)'; ctx.shadowBlur = 90
  flamePath(ctx, cx, fTop, fW, fH); const g1 = ctx.createLinearGradient(0, fTop, 0, fTop + fH)
  g1.addColorStop(0, '#ffb703'); g1.addColorStop(0.5, '#fb5607'); g1.addColorStop(1, '#d00000'); ctx.fillStyle = g1; ctx.fill(); ctx.restore()
  flamePath(ctx, cx, fTop + fH * 0.34, fW, fH * 0.62, 0.62)
  const g2 = ctx.createLinearGradient(0, fTop + fH * 0.34, 0, fTop + fH); g2.addColorStop(0, '#ffe66d'); g2.addColorStop(1, '#ff9f1c'); ctx.fillStyle = g2; ctx.fill()

  // angka di dalam api
  const digits = String(n)
  ctx.fillStyle = '#ffffff'; ctx.shadowColor = 'rgba(160,30,0,0.6)'; ctx.shadowBlur = 18
  ctx.font = `${digits.length >= 4 ? 190 : digits.length === 3 ? 250 : 320}px PoppinsB, sans-serif`
  ctx.textBaseline = 'middle'; ctx.fillText(digits, cx, fTop + fH * 0.66); ctx.shadowBlur = 0; ctx.textBaseline = 'alphabetic'

  // judul
  ctx.fillStyle = '#ffffff'; ctx.font = '70px PoppinsB, sans-serif'
  ctx.fillText(o.milestone ? `Streak ${n} Hari!` : `Streak ${n} Hari`, cx, 1118)
  const tg = ctx.createLinearGradient(cx - 260, 0, cx + 260, 0); tg.addColorStop(0, c1); tg.addColorStop(1, c2)
  ctx.fillStyle = tg; ctx.font = '40px PoppinsB, sans-serif'; ctx.fillText(tierName, cx, 1172)

  // 7 hari terakhir
  const days = (o.days || []).slice(-7), gap = 118, x0 = cx - ((days.length - 1) * gap) / 2, dy = 1262
  days.forEach((d, i) => {
    const x = x0 + i * gap
    circle(ctx, x, dy, 34)
    if (d.done) { const dg = ctx.createLinearGradient(x, dy - 34, x, dy + 34); dg.addColorStop(0, '#ffb703'); dg.addColorStop(1, '#fb5607'); ctx.fillStyle = dg; ctx.fill() }
    else { ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fill() }
    if (d.done) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - 13, dy + 1); ctx.lineTo(x - 3, dy + 12); ctx.lineTo(x + 15, dy - 11); ctx.stroke() }
    ctx.fillStyle = d.done ? '#ffd9a0' : 'rgba(255,255,255,0.45)'; ctx.font = '26px PoppinsM, sans-serif'; ctx.fillText(d.label || '', x, dy + 66)
  })

  // footer
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = '30px PoppinsM, sans-serif'
  ctx.fillText(`Terbaik ${o.best || n} hari  •  Total ${o.total || n}x absen`, cx, 1386)
  return cv.toBuffer('image/png')
}

const _exports = { renderStreakCard, isMilestone, tierOf, MILESTONES }

export default _exports
export { _exports as 'module.exports' }
