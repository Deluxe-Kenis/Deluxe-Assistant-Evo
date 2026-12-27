/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : 𝘾𝙍𝙀𝘼𝙏𝙊𝙍 : @rnzdzy_
 * © : 𝙒𝙃𝘼𝙏𝙎𝘼𝙋𝙋 : wa.me/6283165835004
 * © : 𝘾𝙃𝘼𝙉𝙉𝙀𝙇 : https://whatsapp.com/channel/0029Vb91zWW2UPBL81ZqwJ39
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { wrapClassic, oneCommand } from '../../lib/engine/plugins.js'
import { aiodl } from '../../lib/services/scraper.js'
import axios from 'axios'

const _aio2 = (() => {
let handler = async (m, { conn, text, usedPrefix, command }) => {
  await m.react('✨')

  if (!text) {
    return conn.reply(
      m.chat,
      `Example : ${usedPrefix + command} https://vt.tiktok.com/xxxx`,
      m
    )
  }

  try {
    let mediaUrl = null
    let mediaType = 'video'
    let title = 'Video berhasil diunduh'

    try {
      const clutchBase = (global.api?.rzx?.url || 'https://api-diezy.clutch.ai.id').trim()
      const clutchKey = (global.api?.rzx?.key || 'rzxaiapikeybaru').trim()
      const { data } = await axios.get(`${clutchBase}/download/aio`, {
        params: { apikey: clutchKey, url: text },
        timeout: 25000
      })
      if (data?.status && data?.result?.medias?.length) {
        const picked = data.result.medias.find(x => x.type === 'video' && x.quality === 'hd_no_watermark') ||
          data.result.medias.find(x => x.type === 'video') ||
          data.result.medias[0]
        if (picked?.url) {
          mediaUrl = picked.url
          mediaType = picked.type || 'video'
          title = data.result.title || title
        }
      }
    } catch {}

    if (!mediaUrl) {
      const res = await aiodl(text)
      const picked = res?.media?.find(x => x.type === 'video') || res?.media?.[0]
      if (picked?.url) {
        mediaUrl = picked.url
        mediaType = picked.type || 'video'
        title = res.title || title
      }
    }

    if (!mediaUrl) throw new Error('Gagal mengambil data.')

    let buf = null
    try {
      const r = await axios.get(mediaUrl, {
        responseType: 'arraybuffer',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          Referer: /tikwm\.com/i.test(mediaUrl) ? 'https://www.tikwm.com/' : text
        },
        timeout: 45000
      })
      const b = r?.data ? Buffer.from(r.data) : null
      if (b && b.length > 512) buf = b
    } catch {}

    if (mediaType === 'audio') {
      await conn.sendMessage(m.chat, {
        audio: buf || { url: mediaUrl },
        mimetype: 'audio/mpeg'
      }, { quoted: m })
    } else if (mediaType === 'image') {
      await conn.sendMessage(m.chat, {
        image: buf || { url: mediaUrl },
        caption: title
      }, { quoted: m })
    } else {
      await conn.sendMessage(m.chat, {
        video: buf || { url: mediaUrl },
        mimetype: 'video/mp4',
        caption: title
      }, { quoted: m })
    }
  } catch (e) {
    console.error(e)
    conn.reply(m.chat, '⚠️ Gagal mengambil video.', m)
  }
}

handler.help = ['aio2 <url>']
handler.tags = ['download']
handler.command = ['aio2']
handler.limit = true

const __plugin = wrapClassic(handler)

  return __plugin
})()

_aio2.tags = ['download']

export default oneCommand(_aio2, 'aio2')
