// Kartu canvas untuk fitur AFK (plugins/tools/afk.js): foto profil bulat + status + nama + durasi + alasan.
import path from 'path'
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'

const FONTS = path.join(import.meta.dirname, '..', 'assets', 'fonts')
GlobalFonts.registerFromPath(path.join(FONTS, 'Poppins-Bold.ttf'), 'AfkBold')
GlobalFonts.registerFromPath(path.join(FONTS, 'Poppins-Regular.ttf'), 'AfkReg')

const W = 1000, H = 400

// potong teks supaya muat di lebar tertentu (aman untuk emoji)
function fit(ctx, text, max) {
  const chars = Array.from(String(text || '').replace(/\s+/g, ' ').trim())
  if (ctx.measureText(chars.join('')).width <= max) return chars.join('')
  while (chars.length && ctx.measureText(chars.join('') + '…').width > max) chars.pop()
  return chars.join('') + '…'
}

// back = false -> kartu "sedang AFK", true -> kartu "sudah kembali"
export default async function afkCard({ avatar, name, duration, reason, back = false }) {
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')
  const accent = back ? '#34d399' : '#a78bfa'

  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#0f172a')
  bg.addColorStop(1, back ? '#064e3b' : '#312e81')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // hiasan lingkaran dan panel
  ctx.fillStyle = 'rgba(255,255,255,0.05)'
  for (const [x, y, r] of [[940, 30, 150], [800, 410, 100], [40, 380, 90]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill()
  }
  ctx.fillStyle = 'rgba(255,255,255,0.07)'
  ctx.beginPath(); ctx.roundRect(30, 30, W - 60, H - 60, 28); ctx.fill()

  // foto profil
  const cx = 190, cy = H / 2, r = 115
  const img = await loadImage(avatar).catch(() => null)
  ctx.save()
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip()
  ctx.fillStyle = '#334155'
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
  if (img) {
    const s = Math.min(img.width, img.height)
    ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, cx - r, cy - r, r * 2, r * 2)
  }
  ctx.restore()
  ctx.strokeStyle = accent
  ctx.lineWidth = 8
  ctx.beginPath(); ctx.arc(cx, cy, r + 8, 0, Math.PI * 2); ctx.stroke()

  const x = 360, max = W - x - 70
  ctx.fillStyle = accent
  ctx.font = '30px AfkBold'
  ctx.fillText(back ? 'SUDAH KEMBALI' : 'SEDANG AFK', x, 105)
  ctx.fillStyle = '#ffffff'
  ctx.font = '54px AfkBold'
  ctx.fillText(fit(ctx, name, max), x, 175)
  ctx.fillStyle = '#cbd5e1'
  ctx.font = '30px AfkReg'
  ctx.fillText(fit(ctx, `${back ? 'Lama AFK' : 'Sejak'}: ${duration}${back || duration === 'baru saja' ? '' : ' lalu'}`, max), x, 240)
  ctx.fillText(fit(ctx, `Alasan: ${reason || '-'}`, max), x, 292)

  return canvas.encode('png')
}
