// Fake panggilan WhatsApp — dipindah dari FURINA-MD (case fakecall); skia-canvas diganti @napi-rs/canvas
import { createCanvas, loadImage, getBuf, remoteFont, sockOf, react, imageFrom, circle, send } from './_mock.mjs'

const BGS = { 1: 'https://c.termai.cc/i186/1VJjv4.png', 2: 'https://c.termai.cc/i130/38P.png' }

export default async function handler(m, ctx) {
  const sock = sockOf(ctx), { text, prefix, command, reply } = ctx
  if (!text || !String(text).includes('|')) {
    return reply(`📞 *FAKE CALL*\n\nFormat: ${prefix + command} Nama | Durasi | Tipe (1/2)\n\nContoh:\n${prefix + command} Haimiya | 13:46 | 1\n${prefix + command} Haimiya | 13:46 | 2\n\n(Reply gambar untuk foto profil)`)
  }
  const foto = await imageFrom(m)
  if (!foto) return reply('📸 Reply gambar untuk dijadikan foto profil!')
  let [name, dur, type] = String(text).split('|').map(v => v.trim())
  if (type !== '1' && type !== '2') type = '1'
  await react(sock, m, '⏳')
  try {
    await remoteFont('WACallName', 'https://raw.githubusercontent.com/bjirlahzee/data/main/uploads/350119.ttf', 'CallName.ttf')
    await remoteFont('WACallDur', 'https://raw.githubusercontent.com/bjirlahzee/data/main/uploads/979d16.ttf', 'CallDur.ttf')
    const bg = await loadImage(await getBuf(BGS[type]))
    const avatar = await loadImage(foto)
    const canvas = createCanvas(1080, 2400)
    const c = canvas.getContext('2d')
    c.drawImage(bg, 0, 0, 1080, 2400)
    c.textAlign = 'center'; c.textBaseline = 'top'
    c.font = '54px WACallName'; c.fillStyle = '#ffffff'; c.fillText(name, 540, 160)
    c.font = '40px WACallDur'; c.fillStyle = '#f0f0f0'; c.fillText(dur || '', 540, 245)
    circle(c, avatar, 540, 1150, 650)
    await send(sock, m, canvas.toBuffer('image/png'), `📲 *Fake Call*\n\n👤 Nama : ${name}\n⏱️ Durasi : ${dur}\n🎨 Background : Tipe ${type}`)
    await react(sock, m, '✅')
  } catch (e) {
    console.error('[fakecall]', e); await react(sock, m, '❌')
    reply('❌ Error render: ' + e.message)
  }
}
