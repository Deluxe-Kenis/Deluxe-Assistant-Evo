import axios from 'axios'
import { wrapClassic, oneCommand } from '../../lib/engine/plugins.js'
import * as cheerio from 'cheerio'

const _pindl2 = (() => {
let handler = async (m, { conn, args }) => {
  try {
    if (!args[0]) return m.reply('Mana link Pinnya?')
    let pinterestUrl = args[0]

    const { downloadPinterestMedia } = await import('../../library/pindl-helper.cjs')
    const media = await downloadPinterestMedia(pinterestUrl)

    let caption = `📌 *Pinterest Downloader*\n`
    if (media.title && media.title !== 'Pinterest Downloader') caption += `> ◦ Judul : ${media.title}\n`
    caption += `\n${global.mess?.done || '✅ Selesai'}`

    if (media.type === 'video') {
      await conn.sendMessage(m.chat, {
        video: media.buffer || { url: media.url },
        caption: caption,
        mimetype: 'video/mp4',
        fileName: 'pinterest_video.mp4'
      }, { quoted: m })
    } else if (media.type === 'image') {
      await conn.sendMessage(m.chat, {
        image: media.buffer || { url: media.url },
        caption: caption,
        mimetype: 'image/jpeg'
      }, { quoted: m })
    } else {
      m.reply('❌ Media tidak ditemukan atau link Pinterest tidak valid.')
    }
  } catch (e) {
    m.reply(`❌ Gagal: ${e.message}`)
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
