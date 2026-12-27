// Fake saldo DANA — dipindah dari FURINA-MD (case fakedana); skia-canvas diganti @napi-rs/canvas
import { createCanvas, loadImage, getBuf, remoteFont, sockOf, react, send } from './_mock.mjs'

const BG = 'https://raw.githubusercontent.com/uploader762/dat3/main/uploads/9c18e0-1772932032348.jpg'
const LOGO = 'https://raw.githubusercontent.com/uploader762/dat3/main/uploads/d0f081-1772929197100.png'

export default async function handler(m, ctx) {
  const sock = sockOf(ctx), { text, prefix, command, reply } = ctx
  if (!text) return reply(`💳 *FAKE DANA*\n\nContoh:\n${prefix + command} 1000000`)
  const raw = String(text).replace(/[^0-9]/g, '')
  if (!raw) return reply('❌ Nominal tidak valid!')
  await react(sock, m, '⏳')
  try {
    await remoteFont('DanaFont', 'https://s.id/tvNgt', 'DanaFont.otf')
    const angka = Number(raw).toLocaleString('id-ID')
    const bg = await loadImage(await getBuf(BG))
    const logo = await loadImage(await getBuf(LOGO))
    const canvas = createCanvas(bg.width, bg.height)
    const c = canvas.getContext('2d')
    c.drawImage(bg, 0, 0)
    c.font = '205px DanaFont'; c.fillStyle = '#ffffff'; c.textBaseline = 'top'
    const x = 664, y = 293
    c.fillText(angka, x, y)
    const w = c.measureText(angka).width
    c.drawImage(logo, x + w + 11, y - 31, 370, 370)
    const tanggal = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
    await send(sock, m, canvas.toBuffer('image/png'), `💳 *FAKE DANA*\n\n💰 Nominal : Rp ${angka}\n✅ Status  : Sukses\n📅 Tanggal : ${tanggal}`)
    await react(sock, m, '✅')
  } catch (e) {
    console.error('[fakedana]', e); await react(sock, m, '❌')
    reply('❌ Error: ' + e.message)
  }
}
