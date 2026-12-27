/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : 𝘾𝙍𝙀𝘼𝙏𝙊𝙍 : @rnzdzy_
 * © : 𝙒𝙃𝘼𝙏𝙎𝘼𝙋𝙋 : wa.me/6283165835004
 * © : 𝘾𝙃𝘼𝙉𝙉𝙀𝙇 : https://whatsapp.com/channel/0029Vb91zWW2UPBL81ZqwJ39
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import axios from 'axios'
import { wrapClassic, oneCommand } from '../../lib/engine/plugins.js'
import * as cheerio from 'cheerio'

const _pindl2 = (() => {
let handler = async (m, { conn, args, text }) => {
  try {
    const raw = [args[0], text, m?.quoted?.text, m?.quoted?.caption, m?.quoted?.body].filter(Boolean).join(' ')
    const match = raw.match(/https?:\/\/(?:[a-z0-9-]+\.)?(?:pinterest\.[a-z.]+|pin\.it)\/\S+/i)
    if (!match) return m.reply('Mana link Pinnya?')
    let pinterestUrl = match[0].replace(/[),.;]+$/, '')

    const { downloadPinterestMedia } = await import('../../library/pindl-helper.js')
    const media = await downloadPinterestMedia(pinterestUrl)

    let caption = `*Pinterest Downloader*\n`
    if (media.title && media.title !== 'Pinterest Downloader' && media.title !== 'Pinterest Video' && media.title !== 'Pinterest Foto') {
      caption += `Judul : ${media.title}\n`
    }
    caption += `Tipe : ${media.type === 'video' ? 'Video' : 'Foto'}`

    if (media.type === 'video') {
      await conn.sendMessage(m.chat, {
        video: media.buffer || { url: media.url },
        caption: caption,
        mimetype: 'video/mp4'
      }, { quoted: m })
    } else if (media.type === 'image') {
      await conn.sendMessage(m.chat, {
        image: media.buffer || { url: media.url },
        caption: caption,
        mimetype: 'image/jpeg'
      }, { quoted: m })
    } else {
      m.reply('Media tidak ditemukan atau link Pinterest tidak valid.')
    }
  } catch (e) {
    m.reply(`Gagal: ${e.message}`)
  }
}

async function getSnappinToken() {
  let { headers, data } = await axios.get('https://snappin.app/')
  let cookies = headers['set-cookie'].map(c => c.split(';')[0]).join('; ')
  let $ = cheerio.load(data)
  let csrfToken = $('meta[name="csrf-token"]').attr('content')
  return { csrfToken, cookies }
}

handler.help = ['pindl2']
handler.command = ['pindl2']
handler.tags = ['download']
handler.limit = true;

const __plugin = wrapClassic(handler)

  return __plugin
})()

_pindl2.tags = ['download']

export default oneCommand(_pindl2, 'pindl2')
