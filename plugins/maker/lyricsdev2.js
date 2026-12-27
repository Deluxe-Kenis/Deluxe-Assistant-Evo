// .lyricsdev2 <judul> [mulai] [akhir] — video lirik animasi kode sinematik 9:16 (render lokal, khusus premium)
// Mesin render: lib/lyricsdev2.js (by AlwaysLennz, diport ke Haimiya MD)
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { normalizeMessageContent } = require('@whiskeysockets/baileys')

export default {
  name: 'lyricsdev2',
  alias: ['lyricscode'],
  category: 'lirik',
  platform: 'whatsapp',
  premium: true,
  desc: 'Video lirik animasi kode sinematik 9:16 (premium)',

  async run({ sock, m, msg, reply, isPremium }) {
    if (!isPremium) return reply('⭐ Fitur ini khusus user premium.')
    const { handler } = require('../../lib/lyricsdev2')
    // adaptasi objek pesan Haimiya ke bentuk yang dipakai mesin render
    const q = m.quoted
    let quoted = q
    if (q) {
      const inner = normalizeMessageContent(q.message) || {}
      quoted = { ...q, mimetype: inner[q.type]?.mimetype || '' }
    }
    const adapted = { ...m, quoted, body: m.text, sock, reply }
    return handler(adapted, { sock })
  }
}
