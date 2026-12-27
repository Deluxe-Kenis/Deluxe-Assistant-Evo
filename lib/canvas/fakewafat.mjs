// Fake kartu duka/wafat — dipindah dari FURINA-MD (case fakewafat)
import { createCanvas, loadImage, getBuf, localFont, sockOf, react, imageFrom, circle, send } from './_mock.mjs'

const BG = 'https://uploader.zenzxz.dpdns.org/uploads/1776848882042.jpeg'

export default async function handler(m, ctx) {
  const sock = sockOf(ctx), { text, prefix, command, reply } = ctx
  const input = String(text || m.caption || m.quoted?.caption || '').trim()
  const foto = await imageFrom(m)
  if (!foto) return reply(`📸 Kirim atau reply gambar dengan caption:\n${prefix + command} Nama|Lahir|Wafat\n\nContoh: ${prefix + command} Budi Santoso|2002|2026`)
  const [nama, lahir, wafat] = input.split('|').map(v => v.trim())
  if (!nama || !lahir || !wafat) return reply(`❌ Format salah, isi semua data.\n\nContoh:\n${prefix + command} Budi Santoso|2002|2026`)
  await react(sock, m, '⏳')
  try {
    localFont('WafatFont', 'wafatfont.ttf')
    const bg = await loadImage(await getBuf(BG))
    const person = await loadImage(foto)
    const canvas = createCanvas(bg.width, bg.height)
    const ctx2 = canvas.getContext('2d')
    ctx2.drawImage(bg, 0, 0, bg.width, bg.height)
    const cx = bg.width / 2
    circle(ctx2, person, cx, 1210, 575)
    ctx2.fillStyle = '#462F29'; ctx2.textAlign = 'center'
    ctx2.font = '60px WafatFont'; ctx2.fillText(nama, cx, 1740)
    ctx2.font = '40px WafatFont'; ctx2.fillText(`${lahir} - ${wafat}`, cx, 1815)
    await send(sock, m, canvas.toBuffer('image/png'), `🥀 *RIP ${nama.toUpperCase()}*\n\nSemoga amal ibadahnya diterima di sisi-Nya.`)
    await react(sock, m, '✅')
  } catch (e) {
    console.error('[fakewafat]', e); await react(sock, m, '❌')
    reply('❌ Gagal membuat gambar: ' + e.message)
  }
}
