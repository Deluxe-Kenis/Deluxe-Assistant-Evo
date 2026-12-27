/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : 𝘾𝙍𝙀𝘼𝙏𝙊𝙍 : @rnzdzy_
 * © : 𝙒𝙃𝘼𝙏𝙎𝘼𝙋𝙋 : wa.me/6283165835004
 * © : 𝘾𝙃𝘼𝙉𝙉𝙀𝙇 : https://whatsapp.com/channel/0029Vb91zWW2UPBL81ZqwJ39
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { wrapClassic, oneCommand } from '../../lib/engine/plugins.js'

const _ttimg = (() => {

async function getSlide(url) {
  const res = await fetch(`https://www.tikwm.com/api/?url=${url}&hd=1`)
  const json = await res.json()
  return json?.data
}

let handler = async (m, { text, usedPrefix, command, conn }) => {
  if (!text) {
    return m.reply(`Contoh:\n${usedPrefix + command} https://vt.tiktok.com/xxxx`)
  }

  await m.react('✨')

  try {
    const regex = /(https:\/\/(vt|vm)\.tiktok\.com\/[^\s]+|https:\/\/www\.tiktok\.com\/@[\w.-]+\/video\/\d+)/
    const url = text.match(regex)?.[0]

    if (!url) return m.reply('❌ Link TikTok tidak valid.')

    const data = await getSlide(url)
    if (!data) return m.reply('❌ Gagal mengambil data.')

    const images = data.images || []
    if (!images.length) return m.reply('❌ Post ini bukan slideshow foto.')

    const link = `https://www.tiktok.com/@${data.author.unique_id || 'user'}/video/${data.video_id}`
    const caption =
`*TIKTOK PHOTO*

Judul: ${data.title || '-'}
Uploader: ${data.author.nickname}
Total: ${images.length}
Link: ${link}`

    const slides = images.slice(0, 6).map(u =>
      /^https?:\/\//i.test(u) ? u : `https://www.tikwm.com${u.startsWith('/') ? u : '/' + u}`
    )
    for (let i = 0; i < slides.length; i++) {
      let imgBuf = null
      try {
        const res = await fetch(slides[i], {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            Referer: 'https://www.tikwm.com/'
          }
        })
        if (res.ok) {
          const ab = await res.arrayBuffer()
          if (ab.byteLength > 256) imgBuf = Buffer.from(ab)
        }
      } catch {}
      await conn.sendMessage(
        m.chat,
        { image: imgBuf || { url: slides[i] }, caption: i === 0 ? caption : '' },
        { quoted: m }
      )
    }
  } catch (e) {
    console.error(e)
    m.reply('❌ Gagal mengambil slide.')
  }
}

handler.help = ['ttimg', 'tiktokimg']
handler.tags = ['download']
handler.command = ['ttimg']
handler.limit = true
handler.register = true

const __plugin = wrapClassic(handler)

  return __plugin
})()

_ttimg.tags = ['download']

export default oneCommand(_ttimg, 'ttimg')
