// Fake developer (foto bulat + teks melengkung + mahkota) — dipindah dari FURINA-MD (case fakedev)
import { createCanvas, loadImage, getBuf, localFont, sockOf, react, ppBuffer, send } from './_mock.mjs'

const BG = 'https://c.termai.cc/i189/mfJahyH.jpg'
const CROWN = 'https://files.catbox.moe/ionw8n.png'
const DEF_AVATAR = 'https://telegra.ph/file/6880771a42bad09dd6087.jpg'

const safeImg = async (src) => { try { return await loadImage(Buffer.isBuffer(src) ? src : await getBuf(src)) } catch { return null } }

export default async function handler(m, ctx) {
  const sock = sockOf(ctx), { text, prefix, command, reply } = ctx
  const label = String(text || '').trim()
  if (!label) return reply(`❌ Contoh:\n${prefix + command} Haimiya\n\n(Reply sebuah foto untuk memakai foto itu, atau reply orangnya untuk memakai foto profilnya.)`)
  await react(sock, m, '⏳')
  try {
    localFont('SF Bold', 'SFProDisplay-Bold.ttf')
    const target = m.quoted ? m.quoted.sender : m.sender
    let avatar = null
    const q = m.quoted
    if (q && /image/.test((q.msg || q).mimetype || q.mimetype || '')) { try { avatar = await safeImg(await q.download()) } catch {} }
    if (!avatar) { const pp = await ppBuffer(sock, target); if (pp) avatar = await safeImg(pp) }
    if (!avatar) avatar = await safeImg(DEF_AVATAR)
    const bg = await safeImg(BG)
    const crown = await safeImg(CROWN)

    const canvas = createCanvas(800, 800)
    const c = canvas.getContext('2d')
    if (bg) c.drawImage(bg, 0, 0, 800, 800); else { c.fillStyle = '#000'; c.fillRect(0, 0, 800, 800) }
    const cx = 400, cy = 360, r = 180
    c.beginPath(); c.arc(cx, cy, r + 25, 0, Math.PI * 2); c.fillStyle = 'black'; c.fill()
    if (avatar) {
      c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip()
      c.drawImage(avatar, cx - r, cy - r, r * 2, r * 2); c.restore()
    }
    c.beginPath(); c.arc(cx, cy, r + 5, 0, Math.PI * 2); c.lineWidth = 6; c.strokeStyle = 'white'; c.stroke()
    if (crown) { c.save(); c.translate(cx + 90, cy - r - 20); c.rotate(0.3); c.drawImage(crown, -70, -70, 140, 110); c.restore() }

    const chars = label.toUpperCase().split(''), len = chars.length
    c.font = 'bold 45px "SF Bold"'; c.fillStyle = 'white'; c.textAlign = 'center'; c.textBaseline = 'bottom'
    const textR = r + 55
    const arc = Math.min(Math.PI * 0.7, len * 0.18)
    const start = Math.PI / 2 + arc / 2, end = Math.PI / 2 - arc / 2
    for (let i = 0; i < len; i++) {
      const t = i / (len - 1 || 1), a = start + (end - start) * t
      c.save(); c.translate(cx + Math.cos(a) * textR, cy + Math.sin(a) * textR); c.rotate(a - Math.PI / 2)
      c.fillText(chars[i], 0, 0); c.restore()
    }
    await send(sock, m, canvas.toBuffer('image/png'), `🔥 Fakedev berhasil dibuat\n\n👤 Req by: @${String(target).split('@')[0]}`, { mentions: [target] })
    await react(sock, m, '✅')
  } catch (e) {
    console.error('[fakedev]', e); await react(sock, m, '❌')
    reply('❌ Gagal: ' + e.message)
  }
}
