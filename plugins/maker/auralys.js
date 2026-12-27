import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

import _m122 from '../../lib/toptracks.js'
const { topTracks } = _m122
// cr: JoooTzyh (auralys, ESM) — diport ke format plugin Haimiya MD (CommonJS)
// .auralys <url_gambar> | <lagu1> | <lagu2> | <lagu3> | <lagu4>   (atau kirim/reply gambar lalu isi nama lagunya)
import axios from 'axios'

const DEFAULTS = ['December', 'just give me a reason', 'gunslinger', 'payphone']
const isHttp = (u) => { try { return ['http:', 'https:'].includes(new URL(u).protocol) } catch { return false } }
let sharpP = null
const getSharp = () => (sharpP || (sharpP = Promise.resolve().then(() => require('sharp')).catch(() => null)))

// -> { imageUrl, parts }; pemisah lagu: "|" atau baris baru. Boleh cuma nama artis (sisa slot diisi otomatis)
function parseInput(raw) {
  let rest = String(raw || '').trim()
  let imageUrl = ''
  const hit = rest.match(/https?:\/\/[^\s|]+/i)
  if (hit && isHttp(hit[0])) { imageUrl = hit[0]; rest = rest.replace(hit[0], '').trim() }
  const sep = rest.includes('|') ? '|' : '\n'
  const parts = rest.replace(/^\|+/, '').split(sep).map((s) => s.trim()).filter(Boolean).slice(0, 4)
  return { imageUrl, parts }
}

function imageSource(m) {
  if (m.type === 'imageMessage') return m
  if (m.quoted?.type === 'imageMessage') return m.quoted
  return null
}

export default {
  name: 'auralys',
  alias: ['auvalys', 'auralyscard', 'playlistcard'],
  category: 'maker',
  platform: 'whatsapp',
  desc: 'Poster playlist (gambar): foto + lagu atau cukup nama artis',

  async run({ sock, m, text, reply, react, prefix }) {
    const { imageUrl, parts } = parseInput(text)
    const src = imageUrl ? null : imageSource(m)
    if (!imageUrl && !src) {
      return reply(`*POSTER PLAYLIST* 🎵

Kirim / reply foto, caption:
${prefix}auvalys Dewa 19
(cukup nama artis, 4 lagunya dicarikan otomatis)

Atau isi sendiri:
${prefix}auvalys lagu1 | lagu2 | lagu3 | lagu4

Mau yang bergerak (video)? Pakai ${prefix}auvalys2`)
    }
    const songs = parts.length ? parts.slice() : DEFAULTS.slice()
    if (parts.length && parts.length < 4) {
      for (const t of await topTracks(parts[0], 4 - parts.length, songs)) songs.push(t)
      while (songs.length < 4) songs.push(songs[songs.length - 1])
    }

    let image = imageUrl
    if (src) {
      try {
        let buf = await src.download()
        if (!buf || !Buffer.isBuffer(buf) || !buf.length) return reply('Gagal mengunduh gambar.')
        // perkecil dulu: gambar dikirim lewat query URL, ukuran besar sering ditolak server
        const sharp = await getSharp()
        if (sharp) buf = await sharp(buf).rotate().resize({ width: 480, height: 480, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 70 }).toBuffer()
        image = `data:image/jpeg;base64,${buf.toString('base64')}`
      } catch (e) { return reply(`Gagal memproses gambar: ${e.message}`) }
    }

    await react('🎵')
    try {
      const { data } = await axios.get('https://apiii-xrina.my.id/canvas/auralys', {
        params: { image, lagu1: songs[0], lagu2: songs[1], lagu3: songs[2], lagu4: songs[3] },
        responseType: 'arraybuffer', timeout: 60000, validateStatus: () => true
      })
      const buf = Buffer.from(data)
      if (!buf.length) return reply('API mengembalikan respons kosong.')
      const first = buf.toString('utf8', 0, 1)
      if (first === '{' || first === '[') {
        let j = {}
        try { j = JSON.parse(buf.toString('utf8')) } catch {}
        return reply(`Gagal membuat canvas Auralys:\n${j?.message || j?.error || 'Respons API bukan gambar.'}`)
      }
      await sock.sendMessage(m.chat, {
        image: buf,
        caption: `*POSTER PLAYLIST*\n\n• Lagu 1: ${songs[0]}\n• Lagu 2: ${songs[1]}\n• Lagu 3: ${songs[2]}\n• Lagu 4: ${songs[3]}`
      }, { quoted: m.msg })
      await react('✅')
    } catch (e) {
      await reply(`Terjadi kesalahan saat memproses Auralys:\n${e?.message || String(e)}`)
    }
  }
}
