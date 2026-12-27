/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : 𝘾𝙍𝙀𝘼𝙏𝙊𝙍 : @rnzdzy_
 * © : 𝙒𝙃𝘼𝙏𝙎𝘼𝙋𝙋 : wa.me/6283165835004
 * © : 𝘾𝙃𝘼𝙉𝙉𝙀𝙇 : https://whatsapp.com/channel/0029Vb91zWW2UPBL81ZqwJ39
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

// Porting dari Haimiya AI V16 (rich/dmp3); dijalankan lewat lib/hm/richrt (kartu rich).
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const module = { exports: {} }
const exports = module.exports
import __rt from '../../lib/hm/richrt.js'

const feature = (module, exports, require) => {
const M = require('../live/musikbot').M, ST = require('../../lib/style')
const busy = new Set()
module.exports = {
  name: 'dmp3', alias: [], category: 'rich', cmds: ['dmp3'],
  desc: 'Kirim lagu musik sebagai audio: .dmp3 <no|judul|acak|fav> (bisa beberapa nomor)',
  run: async ({ sock, m, text, args, prefix, reply }) => {
    const tracks = await M.getTracks()
    if (!tracks.length) return reply('Belum ada lagu terbaca dari Google Drive.')
    const q = text.trim()
    if (!q) return reply(`Format: ${prefix}dmp3 <no|judul|acak|fav>\nBeberapa sekaligus: ${prefix}dmp3 1 5 9\nLihat daftar: ${prefix}musikbot list`)
    let picks = []
    if (/^(acak|random)$/i.test(q)) picks = [tracks[Math.floor(Math.random() * tracks.length)]]
    else if (/^(fav|favorit)$/i.test(q)) {
      const f = M.favs(m.sender).map(id => tracks.find(t => t.id === id)).filter(Boolean)
      if (!f.length) return reply(`Favoritmu masih kosong. Tambah: ${prefix}musikbot fav <no>`)
      picks = [f[Math.floor(Math.random() * f.length)]]
    } else if (args.length > 1 && args.every(a => /^\d+$/.test(a))) picks = [...new Set(args.map(a => M.find(tracks, a)).filter(Boolean))].slice(0, 3)
    else { const t = M.find(tracks, q); if (t) picks = [t] }
    if (!picks.length) return reply(`Lagu "${ST.cut(q, 40)}" tidak ditemukan.`)
    if (busy.has(m.sender)) return reply('Masih menyiapkan lagumu, tunggu sebentar ya.')
    busy.add(m.sender)
    try {
      for (const t of picks) {
        await reply(`Menyiapkan: ${ST.cut(t.artist + ' - ' + t.title, 60)} ...`)
        const ok = await require('../live/musikbot').sendAudio(sock, m, t, reply)
        if (ok) M.countPlay(m.sender, t.id)
      }
    } finally { busy.delete(m.sender) }
  },
}
    }

const libs = {
    'live/musikbot': (module) => { module.exports = require('./musikbot').impl },
    style: (module) => {
        const B = (t) => String(t ?? '').replace(/[A-Za-z0-9]/g, (c) => {
            const k = c.charCodeAt(0)
            return String.fromCodePoint(k >= 97 ? 0x1D41A + k - 97 : k >= 65 ? 0x1D400 + k - 65 : 0x1D7CE + k - 48)
        })
        const plain = (t) => String(t ?? '').normalize('NFKC').replace(/[\u{13000}-\u{1342F}]/gu, '').replace(/\s+/g, ' ').trim()
        const cut = (t, n) => { const a = Array.from(String(t ?? '')); return a.length > n ? a.slice(0, n - 1).join('') + '…' : a.join('') }
        module.exports = { B, plain, cut, fx: (t) => t, ancientize: (t) => t, content: (c) => c, on: () => false }
    },
}

module.exports = __rt.plugin('dmp3', feature, libs, [])

const _exports = module.exports
export default _exports
export { _exports as 'module.exports' }
