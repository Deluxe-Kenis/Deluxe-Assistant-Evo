// Fake lobby Mobile Legends — dipindah dari FURINA-MD (case fakelobbyml)
// Catatan: font aslinya (CL8QHRYN.ttf) tidak ada di zip Furina. Taruh file itu di lib/canvas/fonts/CL8QHRYN.ttf
// kalau punya; kalau tidak, nick ditulis dengan font bawaan sistem.
import fs from 'fs'
import path from 'path'
import { createCanvas, loadImage, getBuf, GlobalFonts, FONT_DIR, sockOf, react, imageFrom, send } from './_mock.mjs'

export default async function handler(m, ctx) {
  const sock = sockOf(ctx), { text, prefix, command, reply } = ctx
  const nick = String(text || '').trim() || 'Haimiya'
  const foto = await imageFrom(m)
  if (!foto) return reply(`🎮 *Fake Lobby ML*\n\n1. Reply gambar yang mau dipakai\n2. Ketik: ${prefix + command} <nick>\n\nContoh: ${prefix + command} Yuusuke`)
  await react(sock, m, '⏳')
  try {
    let family = 'sans-serif'
    const fp = path.join(FONT_DIR, 'CL8QHRYN.ttf')
    if (fs.existsSync(fp)) { GlobalFonts.registerFromPath(fp, 'CustomFont'); family = 'CustomFont' }
    const user = await loadImage(foto)
    const bg = await loadImage(await getBuf('https://files.catbox.moe/liplnf.jpg'))
    const frame = await loadImage(await getBuf('https://files.catbox.moe/2vm2lt.png'))
    const canvas = createCanvas(bg.width, bg.height)
    const c = canvas.getContext('2d')
    c.drawImage(bg, 0, 0, canvas.width, canvas.height)
    const avatarSize = 205, frameSize = 293
    const fx = (canvas.width - frameSize) / 2
    const fy = (canvas.height - frameSize) / 2 - 282
    const ax = fx + (frameSize - avatarSize) / 2
    const ay = fy + (frameSize - avatarSize) / 2 - 3
    const side = Math.min(user.width, user.height)
    c.drawImage(user, (user.width - side) / 2, (user.height - side) / 2, side, side, ax, ay, avatarSize, avatarSize)
    c.drawImage(frame, fx, fy, frameSize, frameSize)
    let size = 36
    if (nick.length > 11) size = Math.max(24, size - (nick.length - 11) * 2)
    c.font = `${family === 'sans-serif' ? 'bold ' : ''}${size}px ${family}`
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    c.fillText(nick, canvas.width / 2 + 13, fy + frameSize + 15)
    await send(sock, m, canvas.toBuffer('image/png'), `🎮 *Fake Lobby ML*\n\n🖼 Nama: ${nick}`)
    await react(sock, m, '✅')
  } catch (e) {
    console.error('[fakelobbyml]', e); await react(sock, m, '❌')
    reply('❌ Gagal membuat fake lobby: ' + e.message)
  }
}
