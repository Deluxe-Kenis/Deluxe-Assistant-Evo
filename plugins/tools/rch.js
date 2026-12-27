/*
 * Plugin : rch — react otomatis (multi emoji) ke postingan channel WhatsApp
 *          lewat API izzxd (api.izzxd.my.id/api/whatsapp/reactch).
 * Pakai  : .rch <link_postingan_channel> <emoji>
 * Contoh : .rch https://whatsapp.com/channel/0029VbEjwja2phHQQUjbm63R/127 😘🥰😍
 * Override key lewat env RCH_API_KEY (opsional).
 */
import axios from 'axios'

const API_URL = 'https://api.izzxd.my.id/api/whatsapp/reactch'
const API_KEY = process.env.RCH_API_KEY || Buffer.from('aXp6eGQtZzd2dmV4bQ==', 'base64').toString('utf8')
const LINK_RE = /https?:\/\/(?:www\.)?whatsapp\.com\/channel\/[A-Za-z0-9_-]+\/\d+/i
const EMOJI_RE = /\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?/gu

export default {
  name: 'rch',
  alias: ['reactch', 'reactchannel'],
  category: 'tools',
  desc: 'React channel WhatsApp (multi emoji)',

  async run({ m, sock, text, reply, prefix }) {
    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})
    const botname = global.botName || 'Bot'
    const q = String(text || '').trim()
    const link = (q.match(LINK_RE) || [])[0]

    if (!link) {
      return reply(
`\`⌜ ʀᴇᴀᴄᴛ ᴄʜᴀɴɴᴇʟ ⌟\`
> ◦ ғᴏʀᴍᴀᴛ : ${prefix}rch <link_postingan> <emoji>
> ◦ ᴄᴏɴᴛᴏʜ : ${prefix}rch https://whatsapp.com/channel/0029VbEjwja2phHQQUjbm63R/127 😘🥰😍
> ◦ ᴄᴀᴛᴀᴛᴀɴ : link harus postingan (ada ID angka di ujung), bukan link channel utama`)
    }

    const reaction = (q.replace(link, '').match(EMOJI_RE) || []).join('')
    if (!reaction) return reply('`⌜ ᴇᴍᴏᴊɪ ᴋᴏsᴏɴɢ ⌟`\n> ◦ Masukkan minimal satu emoji reaksi.')

    await react('⏳')
    try {
      const res = await axios.get(API_URL, {
        params: { url: link, reaction, apikey: API_KEY },
        timeout: 60000,
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
      })
      const data = res.data || {}
      const ok = data.status === true || data.success === true || data.status === 'success' || data.status === 200 || data.code === 200
      if (!ok) throw new Error(data.message || data.msg || data.error?.message || (typeof data.error === 'string' ? data.error : '') || 'Respons API tidak valid')

      await reply(
`\`⌜ ʀᴇᴀᴄᴛ ᴄʜᴀɴɴᴇʟ ⌟\`
> ◦ ꜱᴛᴀᴛᴜꜱ : ✅ *${data.message || data.msg || 'Reaction berhasil dikirim'}*
> ◦ ᴜʀʟ : ${link}
> ◦ ᴇᴍᴏᴊɪ : ${reaction}

> ◦ © ${botname}`)
      await react('✅')
    } catch (e) {
      console.error('[rch]', e.response?.data?.message || e.message)
      await react('❌')
      const msg = e.response?.data?.message || e.response?.data?.error || e.message
      await reply(
`\`⌜ ʀᴇᴀᴄᴛ ᴄʜᴀɴɴᴇʟ ɢᴀɢᴀʟ ⌟\`
> ◦ ᴘᴇꜱᴀɴ : ${typeof msg === 'object' ? JSON.stringify(msg) : msg}
> ◦ ᴛɪᴘꜱ : Pastikan link valid dan apikey masih aktif.`)
    }
  }
}
