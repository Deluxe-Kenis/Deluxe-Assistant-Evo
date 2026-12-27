/*
 * Plugin : lirik — cari lirik lagu.
 * Pakai  : .lirik <judul>
 *          .lirik <judul> - <artis>     (artis opsional, mempertajam hasil)
 * Contoh : .lirik Die With A Smile - Lady Gaga
 *          .lirik tak ingin usai
 * Sumber : logic getLyrics() diambil & dirapikan dari reze_ai_MD_V15_0_0.zip
 *          (library/play2HtmlHelper.js), dijadikan command berdiri sendiri —
 *          sebelumnya cuma dipakai internal oleh plugin play2 (player musik).
 * API    : LRCLIB (https://lrclib.net) — publik, gratis, TANPA API key.
 *          Tidak ada bagian yang perlu diisi Sam, langsung jalan.
 * Ketergantungan: axios
 */
import axios from 'axios'

const LRCLIB_URL = 'https://lrclib.net/api'
const MAX_CHARS = 3500 // aman di bawah batas pesan WA, sisanya dipotong + ditandai

function cleanTitle(s) {
  return String(s || '')
    .replace(/\s*[\(\[](official|lyrics?|audio|video|mv|hd|4k|remix)[^\)\]]*[\)\]]/gi, '')
    .trim()
}

function splitQuery(raw) {
  // ".lirik judul - artis" -> pisah di tanda " - " TERAKHIR biar judul yang ada "-"-nya aman
  const idx = raw.lastIndexOf(' - ')
  if (idx === -1) return { title: raw.trim(), artist: '' }
  return { title: raw.slice(0, idx).trim(), artist: raw.slice(idx + 3).trim() }
}

async function getLyrics(title, artist = '') {
  const clean = cleanTitle(title)
  const artistClean = String(artist || '').replace(/- Topic$/i, '').trim()
  const headers = { 'User-Agent': 'LirikBot/1.0' }

  try {
    const { data } = await axios.get(`${LRCLIB_URL}/get`, {
      params: { track_name: clean, artist_name: artistClean || undefined },
      timeout: 10000, headers
    })
    if (data && (data.syncedLyrics || data.plainLyrics)) {
      return { plain: data.plainLyrics || '', track: data.trackName || clean, artist: data.artistName || artistClean }
    }
  } catch {}

  try {
    const query = artistClean ? `${artistClean} ${clean}` : clean
    const { data } = await axios.get(`${LRCLIB_URL}/search`, { params: { q: query }, timeout: 10000, headers })
    if (Array.isArray(data) && data.length > 0) {
      const match = data.find((item) => item.syncedLyrics || item.plainLyrics) || data[0]
      if (match && (match.syncedLyrics || match.plainLyrics)) {
        return { plain: match.plainLyrics || '', track: match.trackName || clean, artist: match.artistName || artistClean }
      }
    }
  } catch {}

  return null
}

export default {
  name: 'lirik',
  alias: ['lyrics', 'cariirik', 'searchlyrics'],
  category: 'lirik',
  desc: 'Cari lirik lagu (LRCLIB, gratis tanpa API key)',

  async run({ m, sock, text, reply, prefix }) {
    const raw = String(text || '').trim()
    if (!raw) return reply(`Format: ${prefix}lirik <judul>\nAtau: ${prefix}lirik <judul> - <artis>\n\nContoh: ${prefix}lirik Die With A Smile - Lady Gaga`)

    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})
    await react('🔎')

    try {
      const { title, artist } = splitQuery(raw)
      const result = await getLyrics(title, artist)
      if (!result || !result.plain) {
        await react('❌')
        return reply(`Lirik untuk "${raw}" tidak ditemukan. Coba judul yang lebih spesifik atau sertakan nama artis (${prefix}lirik judul - artis).`)
      }

      let body = result.plain.trim()
      let footer = ''
      if (body.length > MAX_CHARS) {
        body = body.slice(0, MAX_CHARS).trim()
        footer = '\n\n_(lirik dipotong, terlalu panjang)_'
      }

      const header = `🎵 *${result.track}*${result.artist ? ` — ${result.artist}` : ''}\n\n`
      await sock.sendMessage(m.chat, { text: `${header}${body}${footer}` }, { quoted: m.msg })
      await react('✅')
    } catch (e) {
      console.error('[lirik]', e.message)
      await react('❌')
      await reply(`Gagal mencari lirik: ${e.message}`)
    }
  }
}
