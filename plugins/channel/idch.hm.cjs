// cr: haimiya md saca
// Port dari Kaguya MD (plugins/channel/idch.js, YannRzy Tech) — ambil ID & nama channel dari link channel WhatsApp.
const S = require("../../haimiya/lib/adapter/core.js")
const axios = require('axios')

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

const handler = async (m, { sock, text, reply, example }) => {
  // link dari teks perintah, atau dari pesan yang di-reply
  const src = String(text || '').trim() || (m.quoted ? String(m.quoted.text || m.quoted.caption || '') : '')
  if (!src) return example('https://whatsapp.com/channel/0029VaXXXXXXXXXX')
  const code = src.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/i)?.[1]
  if (!code) return reply('⚠️ Link tautan tidak valid!')

  try {
    const res = await sock.newsletterMetadata('invite', code)
    if (!res?.id) return reply('Tidak dapat menemukan ID channel dari link tersebut.')
    const channelId = res.id

    let channelName = res.thread_metadata?.name?.text || res.name?.text || ''
    if (!channelName) {
      try {
        const { data } = await axios.get(`https://whatsapp.com/channel/${code}`, { headers: { 'User-Agent': UA }, timeout: 15000 })
        const t = String(data).match(/<title>(.*?)<\/title>/i)?.[1]
        if (t) channelName = t.replace(/<\/?[^>]+(>|$)/g, '').split('|')[0].trim()
      } catch {}
    }
    channelName ||= 'WhatsApp Channel'

    const teks = `*• Nama Channel:* ${channelName}\n*• Channel ID:* ${channelId}`
    try {
      return await sock.sendMessage(m.chat, { text: `${teks}\n\n📋 Salin ID Channel: ${channelId}\n\n_${global.namaBot || 'Haimiya MD'}_` }, { quoted: m })
    } catch {
      return reply(teks)
    }
  } catch (err) {
    console.error('❌ idch Error:', err)
    return reply('Terjadi kesalahan saat mengambil ID channel!')
  }
}

handler.command = ['idch']
handler.help = ['idch <link channel>']
handler.tags = ['channel']
handler.limit = true

module.exports = S.wrap(handler, { "category": "channel" })
