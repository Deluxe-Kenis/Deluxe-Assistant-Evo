/**
 * Plugin : vslirik3 (lyricsdev v3) — video lirik lagu lewat API rizkyrohan.ai.id
 * Kode asli : Author AlwaysLennz. Hanya dikonversi ke format plugin Haimiya
 *             (module.exports + run(ctx), limit harian, balasan gaya Haimiya MD).
 *
 * Pakai: .vslirik3 rockabye | 00:56 - 01:16     (alias: .lyricsdev3)
 * Catatan: .lyricsdev (tanpa angka) tetap milik vslirik2.
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import axios from 'axios'
import dl from '../../lib/download/core.js'
import limit from '../../lib/limit.js'

const API_URL = 'https://rizkyrohan.ai.id/api/lyricsdev'
// key API lirik: settings.js (global.lyricsKey) atau chat: .set lyricsKey <key>. Dibaca saat dipakai, jadi ganti key tanpa restart
const apiKey = () => String(require('../../lib/config').get('lyricsKey') || 'lyricsdev')

export default {
  name: 'vslirik3',
  alias: ['lyricsdev3'],
  category: 'lirik',
  desc: 'Video lirik v3: judul lagu | 00:56 - 01:16 (maks 1 menit)',
  platform: 'whatsapp',
  limit: true,

  async run({ sock, m, msg, text, prefix, command, reply, isOwner, isPremium }) {
    const cmd = `${prefix}${command || 'vslirik3'}`
    // input salah: limit harian yang sudah terpotong dikembalikan
    const batal = (pesan) => {
      limit.refund([m.sender, ...(m.altIds || [])], Boolean(isOwner || isPremium))
      return reply(pesan)
    }

    if (!text) {
      return batal(
        '📦 *ʟʏʀɪᴄsᴅᴇᴠ* 🎤\n\n' +
        '> いつき～なかの✨ butuh input dulu dong~\n\n' +
        `> ${cmd} judul lagu | 00:56 - 01:16\n\n` +
        '*ᴄᴏɴᴛᴏʜ:*\n' +
        `> ${cmd} rockabye | 00:56 - 01:16`
      )
    }

    const [title, part] = String(text).split('|').map((v) => v.trim())
    if (!title || !part) {
      return batal(`❌ Format salah!\n\n> ${cmd} judul lagu | 00:56 - 01:16`)
    }

    const match = part.match(/^(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})$/)
    if (!match) return batal('❌ Format part tidak valid!\n\n> Contoh: 00:56 - 01:16')

    const [sm, ss, em, es] = match.slice(1).map(Number)
    const durasi = em * 60 + es - (sm * 60 + ss)
    if (ss >= 60 || es >= 60 || durasi <= 0 || durasi > 60) {
      return batal('❌ Part lagu tidak valid! Maksimal durasi 1 menit.')
    }
    // API memakai format MM:SS dua digit
    const dua = (n) => String(n).padStart(2, '0')
    const partFix = `${dua(sm)}:${dua(ss)} - ${dua(em)}:${dua(es)}`

    await dl.react(sock, m, '⏱️')
    await reply('⏳ Sedang memproses lyrics video, mohon tunggu~')

    try {
      const { data } = await axios.get(API_URL, {
        params: { key: apiKey(), title, part: partFix },
        timeout: 180000
      })
      const result = data?.result
      if (!data?.status || !result?.videoUrl) throw new Error(data?.message || 'API tidak mengembalikan video.')

      await sock.sendMessage(m.chat, {
        video: { url: result.videoUrl },
        mimetype: 'video/mp4',
        fileName: 'lyricsdev.mp4',
        caption:
          '🎤 *ʟʏʀɪᴄs ᴠɪᴅᴇᴏ*\n\n' +
          `> Title: ${result.titleSong || title}\n` +
          `> Artist: ${result.artistsSong || '-'}\n` +
          `> Part: ${result.duration || partFix}`
      }, { quoted: msg })
      await dl.react(sock, m, '✅')
    } catch (e) {
      console.error('[vslirik3]', e.message)
      // API gagal -> render sendiri lewat lyricsdev
      try {
        if (await require('../../lib/lirik-cadangan')({ sock, m, prefix, reply, title, part })) return
      } catch (err) { console.error('[vslirik3] cadangan:', err.message) }
      await dl.react(sock, m, '❌')
      // dilempar ulang supaya handler mengembalikan limit dan mengirim pesan error
      throw new Error(e.response?.data?.message || e.message)
    }
  }
}
