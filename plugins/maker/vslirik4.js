// .vslirik4 — video lirik gaya editor kode 9:16 (mesin render: lib/lirik4/render.mjs)
// Otomatis: .vslirik4 <judul lagu>   |   Manual: .vslirik4 Judul | [00:42.50] baris ... (+ reply audio)
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import fs from 'fs'
import os from 'os'
import path from 'path'
import _m143 from 'child_process'
const { execFile } = _m143
import _m144 from 'util'
const { promisify } = _m144
import _m145 from 'crypto'
const { randomUUID } = _m145
import _m146 from '../../lib/hm/ffm.js'
const { resolveBin } = _m146
import dl from '../../lib/download/core.js'
const run = promisify(execFile)

let busy = false

export default {
  name: 'vslirik4',
  alias: ['lyricsdev4'],
  category: 'lirik',
  platform: 'whatsapp',
  limit: true,
  desc: 'Video lirik v4: judul lagu (4 tema, mode baca)',

  async run({ sock, m, text, prefix, reply, isOwner, isPremium }) {
    const batal = (pesan) => {
      require('../../lib/limit').refund([m.sender, ...(m.altIds || [])], Boolean(isOwner || isPremium))
      return reply(pesan)
    }
    const raw = String(m.text || '').trim().slice(prefix.length).replace(/^\S+/, '').trim() || String(text || '').trim()
    if (!raw) return batal(`💻 *VIDEO LIRIK 4*\n\nOtomatis:\n${prefix}vslirik4 judul lagu artis\n\nPotong sendiri:\n${prefix}vslirik4 judul lagu --mulai 00:43 --sampai 01:21\n\nOpsi:\n--theme dark | onedark | dracula | tokyo\n--gaya baca | code | say | raw`)
    if (busy) return batal('⏳ Masih ada video lirik yang dirender, tunggu sebentar.')
    busy = true
    const files = []
    const tmp = (ext) => { const f = path.join(os.tmpdir(), `lirik4_${randomUUID().slice(0, 8)}.${ext}`); files.push(f); return f }
    try {
      const R = await import('../../lib/lirik4/render.mjs')
      const p = R.parseLyricsInput(raw)
      const media = m.quoted && ['audioMessage', 'videoMessage'].includes(m.quoted.type) ? m.quoted : null
      let title = p.title
      let artist = p.artist || ''
      let song = null
      await dl.react(sock, m, '⏳')
      if (p.auto) {
        if (!p.query) return batal('❌ Tulis judul lagunya.')
        if (p.youtubeUrl || p.spotifyUrl) return batal('❌ Mode otomatis pakai judul + artis, bukan link.')
        const { cariLirik, ambilAudioLagu } = require('./lyricsdev')
        const hasil = await cariLirik(p.query, 0)
        if (!hasil) return batal(`❌ Lirik sinkron "${p.query}" tidak ditemukan. Tambahkan nama artis.`)
        const win = R.pickWindow(hasil.lines.map((l) => ({ t: l.time, text: l.text })), { from: p.mulaiGiven ? p.startOffset : null, to: p.endCut, maxSec: 42 })
        if (!win.lines.length) return batal('❌ Tidak ada lirik di rentang itu.')
        const last = win.lines[win.lines.length - 1]
        if (win.after !== null && win.after > last.time) last.endTime = Math.min(win.after, last.time + 8)
        Object.assign(p, { lines: win.lines, endMarkers: [], mulaiGiven: false, startOffset: 0, endCut: null })
        title = String(hasil.title).slice(0, 42)
        artist = String(hasil.artist).slice(0, 42)
        song = media ? await media.download() : await ambilAudioLagu(`${hasil.title} ${hasil.artist}`.trim(), hasil.duration)
      } else {
        if (!p.lines.length || p.invalidLines.length) return batal('❌ Setiap baris wajib ada timestamp, contoh:\n[00:00.00] Baris 1\n[00:04.00] Baris 2')
        if (media) song = await media.download()
        else if (title && title !== 'lyrics') {
          try { song = await require('./lyricsdev').ambilAudioLagu(`${title} ${artist}`.trim()) } catch (e) {
            await reply('⚠️ Audio tidak ketemu di semua sumber, video dibuat tanpa suara.')
          }
        }
      }

      R.alignToCut(p, Boolean(song))
      const { events, totalDuration } = R.buildTimeline(p, Boolean(song))
      if (!events.length || totalDuration <= 0) return batal('❌ Gagal menyusun timeline lirik.')
      if (totalDuration > R.MAX_DURATION_SEC) return batal(`❌ Durasi ${totalDuration.toFixed(1)}s, maksimal ${R.MAX_DURATION_SEC}s.`)

      let audioPath = null
      if (song) {
        const full = tmp('bin')
        fs.writeFileSync(full, song)
        audioPath = tmp('mp3')
        await run(resolveBin('ffmpeg'), ['-y', '-ss', String(p.startOffset || 0), '-i', full, '-vn', '-t', String(totalDuration), '-codec:a', 'libmp3lame', '-b:a', '192k', audioPath], { timeout: 120000 })
      }
      const out = tmp('mp4')
      await R.renderVideo({ events, title, artist, theme: p.theme, gaya: p.gaya, totalDuration, audioPath, outputPath: out, ffmpegBin: resolveBin('ffmpeg') })
      await sock.sendMessage(m.chat, { video: fs.readFileSync(out), mimetype: 'video/mp4', caption: `💻 *Video Lirik 4*\n🎵 ${title}${artist ? ` — ${artist}` : ''}\n🎨 ${p.theme.name}\n⏱️ ${totalDuration.toFixed(1)}s` }, { quoted: m.msg })
      await dl.react(sock, m, '✅')
    } catch (e) {
      console.error('[vslirik4]', e)
      await dl.react(sock, m, '❌')
      throw e // handler mengembalikan limit & mengirim pesan error
    } finally {
      busy = false
      for (const f of files) fs.rmSync(f, { force: true })
    }
  }
}
