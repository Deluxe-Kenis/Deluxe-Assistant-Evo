// .ccinfo <link | id> — detail template CapCut (judul, author, slot foto, durasi, rasio, likes, bisa dirender atau tidak) via API Termai (port Haimiya MD).
// API key Termai: settings.js -> global.apitermai = '...'   (atau env TERMAI_API_KEY). Endpoint bawaan https://api.termai.cc (global.termaiUrl / env TERMAI_URL untuk mengganti).
import axios from 'axios'

function cfg() {
  const url = String(process.env.TERMAI_URL || global.termaiUrl || (global.api && global.api.xterm && global.api.xterm.url) || 'https://api.termai.cc').replace(/\/+$/, '')
  const key = String(process.env.TERMAI_API_KEY || global.apitermai || (global.api && global.api.xterm && global.api.xterm.key) || '').trim()
  if (!key || key === 'YOUR_APIKEY' || key === 'ISI-APIKEY-TERMAI') throw new Error('API key Termai belum diisi. Isi global.apitermai di settings.js (atau env TERMAI_API_KEY).')
  return { url, key }
}

function normalize(raw) {
  const s = String(raw || '').trim()
  if (!s) return ''
  const u = s.match(/https?:\/\/(?:www\.|m\.)?capcut\.com\/[^\s]+/i)
  if (u) return u[0].replace(/[.,!?;:)\]]+$/, '')
  if (/^\d{10,25}$/.test(s)) return `https://www.capcut.com/template-detail/${s}`
  return s
}

function errMsg(err) {
  const d = err && err.response && err.response.data
  if (d && typeof d === 'object') return d.msg || d.message || d.error || err.message || 'Terjadi kesalahan pada API'
  if (typeof d === 'string' && d) return d.slice(0, 200)
  return (err && (err.msg || err.message || err.error)) || String(err || 'Unknown error')
}

export default {
  platform: 'whatsapp',
  name: 'ccinfo',
  alias: ['capcutinfo'],
  category: 'tools',
  limit: true,
  desc: 'Detail template CapCut dari link / ID',

  async run({ sock, m, text, prefix, reply, react }) {
    const raw = String(text || '').trim()
    if (!raw) {
      return reply(`\`⌜ ᴄᴀᴘᴄᴜᴛ ᴛᴇᴍᴘʟᴀᴛᴇ ɪɴғᴏ ⌟\`\n> ◦  ғᴏʀᴍᴀᴛ : ${prefix}ccinfo <link/id>\n> ◦  ᴄᴏɴᴛᴏʜ : ${prefix}ccinfo https://www.capcut.com/template-detail/7618663970706132242`)
    }
    await react('⏳')
    try {
      const { url, key } = cfg()
      const tpl = normalize(raw)
      const { data } = await axios.get(`${url}/api/tools/capcut`, { params: { action: 'info', template: tpl, key }, timeout: 45000 })
      if (!data || data.status !== true) throw new Error((data && (data.msg || data.message)) || 'Gagal mengambil detail template CapCut.')
      const info = data
      const renderable = info.renderable !== false
      const reasons = Array.isArray(info.renderableReasons) && info.renderableReasons.length ? info.renderableReasons.join(', ') : '-'
      const lines = [
        '`⌜ ᴅᴇᴛᴀɪʟ ᴛᴇᴍᴘʟᴀᴛᴇ ᴄᴀᴘᴄᴜᴛ ⌟`',
        `> ◦  ɪᴅ : ${info.id || '-'}`,
        `> ◦  ᴊᴜᴅᴜʟ : *${info.title || '-'}*`,
        `> ◦  ᴀᴜᴛʜᴏʀ : ${info.author || '-'}`,
        `> ◦  sʟᴏᴛ ғᴏᴛᴏ : *${info.slots ?? (info.renderableInfo && info.renderableInfo.slots) ?? '-'} slot*`,
        `> ◦  ᴅᴜʀᴀsɪ : ${info.duration || '-'}`,
        `> ◦  ʀᴀsɪᴏ : ${info.ratio || '-'} (${info.width || '?'}x${info.height || '?'})`,
        `> ◦  ʟɪᴋᴇs : ${Number(info.likes || 0).toLocaleString('id-ID')}`,
        `> ◦  ʀᴇɴᴅᴇʀᴀʙʟᴇ : ${renderable ? '✅ Bisa Dirender' : '❌ Tidak Bisa Dirender'}`
      ]
      if (!renderable) lines.push(`> ◦  ᴀʟᴀsᴀɴ : ${reasons}`)
      if (info.renderableInfo) lines.push(`> ◦  ɪɴғᴏ ᴀsᴇᴛ : ${info.renderableInfo.slots ?? '-'} slots | ${info.renderableInfo.files ?? '-'} files | ${info.renderableInfo.imageAssets ?? '-'} imageAssets`)
      lines.push(`> ◦  ʟɪɴᴋ : ${info.url || tpl}`)
      const caption = lines.join('\n')
      if (info.cover) {
        try { await sock.sendMessage(m.chat, { image: { url: info.cover }, caption }, { quoted: m.msg }) } catch { await reply(caption) }
      } else await reply(caption)
      await react('✅')
    } catch (e) {
      console.error('[ccinfo]', errMsg(e))
      await react('❌')
      await reply(`❌ ${errMsg(e)}`)
    }
  }
}
