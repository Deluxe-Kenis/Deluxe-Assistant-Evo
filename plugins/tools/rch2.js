/*
 * Plugin : rch2 — react postingan channel WhatsApp lewat API izzxd reactch-v2.
 * Pakai  : .rch2 <link_postingan_channel> <emoji>   (boleh beberapa emoji, maks 5)
 * Contoh : .rch2 https://whatsapp.com/channel/0029VbEmUBs60eBazYmWWr0o/134 🗿
 * API key disimpan terenkripsi (enc:v1, lib/hm/secret). Override lewat env RCH2_API_KEY (boleh plaintext atau enc:v1:...).
 */
import axios from 'axios'
import _m233 from '../../lib/hm/secret.js'
const { decrypt } = _m233

const API_URL = 'https://api.izzxd.my.id/api/whatsapp/reactch-v2'
const API_KEY_ENC = 'enc:v1:NnG52WFrfOFQB6_t:ms_RMlizovTkWFkt_ADZxQ:OAQ-YIuC6zOJvOrDQQ'
const getKey = () => decrypt(process.env.RCH2_API_KEY || API_KEY_ENC)
const LINK_RE = /https?:\/\/(?:www\.)?whatsapp\.com\/channel\/[A-Za-z0-9_-]+\/\d+/i
const EMOJI_RE = /\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?/gu
const MAX_EMOJI = 5

export default {
  name: 'rch2',
  alias: ['reactch2', 'reactchizz'],
  category: 'tools',
  desc: 'React channel WhatsApp (v2, izzxd)',

  async run({ m, sock, text, reply, prefix }) {
    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})
    const q = String(text || '').trim()
    const link = (q.match(LINK_RE) || [])[0]
    if (!link) {
      return reply(`*REACT CHANNEL V2*\n\nFormat: ${prefix}rch2 <link_postingan> <emoji>\nContoh: ${prefix}rch2 https://whatsapp.com/channel/0029VbEmUBs60eBazYmWWr0o/134 🗿\n\nLink harus postingan (ada angka di ujung), bukan link channel utama.\nBoleh beberapa emoji (maks ${MAX_EMOJI}).`)
    }
    const emojis = [...new Set(q.replace(link, '').match(EMOJI_RE) || [])].slice(0, MAX_EMOJI)
    if (!emojis.length) return reply('Masukkan minimal satu emoji reaksi.')
    const apikey = getKey()
    if (!apikey) return reply('API key rch2 tidak terbaca (HM_SECRET salah?).')

    await react('⏳')
    const ok = []
    let lastErr = ''
    for (const reaction of emojis) {
      try {
        const res = await axios.get(API_URL, { params: { url: link, reaction, apikey }, timeout: 60000, headers: { 'User-Agent': 'Mozilla/5.0' }, validateStatus: () => true })
        const d = res.data || {}
        const good = res.status < 400 && (d.status === true || d.success === true || d.status === 'success' || d.status === 200 || d.code === 200)
        if (good) ok.push(reaction)
        else lastErr = d.message || d.msg || d.error?.message || (typeof d.error === 'string' ? d.error : '') || `HTTP ${res.status}`
      } catch (e) { lastErr = e.response?.data?.message || e.message }
    }
    if (!ok.length) {
      await react('❌')
      return reply(`Gagal react channel:\n${typeof lastErr === 'object' ? JSON.stringify(lastErr) : lastErr}\n\nPastikan link valid dan API key masih aktif.`)
    }
    await react('✅')
    await reply(`*REACT CHANNEL V2*\n• Berhasil: ${ok.join(' ')}${ok.length < emojis.length ? `\n• Gagal: ${emojis.filter((e) => !ok.includes(e)).join(' ')} (${lastErr})` : ''}\n• Link: ${link}`)
  }
}
