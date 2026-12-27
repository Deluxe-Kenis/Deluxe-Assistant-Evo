/*
 * Plugin : newspaper — video typography gaya koran (teks jadi headline koran + musik).
 * Pakai  : .newspaper <teks>   (atau reply teks lalu .newspaper)
 *          opsi: --music=<url> --seed=<angka>
 * Sumber : canvas-newspapperTypography.js (Razeerh) -> lib/canvas/newspaperTypography.js
 * Ketergantungan: @napi-rs/canvas, ffmpeg (ffmpeg-static / @ffmpeg-installer / PATH).
 * Catatan: render berat (630 frame) -> satu proses per chat lewat flag busy.
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import os from 'os'
import path from 'path'
import _m132 from 'child_process'
const { spawnSync } = _m132
const { generateVideo } = require(path.join(__dirname, '../../lib/canvas/newspaperTypography.js'))

const busy = new Set()

// Semua ffmpeg yang tersedia; kalau satu crash, coba yang berikutnya.
function ffmpegPaths() {
  const list = [process.env.FFMPEG_PATH, 'ffmpeg']
  for (const get of [() => require('ffmpeg-static'), () => require('@ffmpeg-installer/ffmpeg').path]) {
    try { list.push(get()) } catch {}
  }
  return [...new Set(list.filter(Boolean))].filter((p) => {
    try { return spawnSync(p, ['-version'], { stdio: 'ignore', timeout: 10000 }).status === 0 } catch { return false }
  })
}

async function render(q, opts) {
  const paths = ffmpegPaths()
  if (!paths.length) throw new Error('ffmpeg tidak ditemukan / tidak bisa dijalankan di server ini.')
  let last
  // putaran 1 normal, putaran 2 hemat RAM
  for (const lowMemory of [false, true]) {
    for (const ffmpegPath of paths) {
      try {
        return await generateVideo(q, { ...opts, ffmpegPath, lowMemory, preset: lowMemory ? 'ultrafast' : 'veryfast' })
      } catch (e) {
        if (!e.ffmpegCrash) throw e
        console.error(`[newspaper] ${ffmpegPath} (hemat=${lowMemory}):`, e.message)
        last = e
      }
    }
  }
  throw last
}

export default {
  name: 'newspaper',
  alias: ['koran', 'newspapertypo', 'newstypo', 'newspapertypography'],
  category: 'maker',
  desc: 'Video typography gaya koran dari teks (+ musik)',

  async run({ m, sock, text, reply, prefix }) {
    const quoted = m.quoted?.message
    let q = String(text || quoted?.conversation || quoted?.extendedTextMessage?.text || '').trim()

    let music, seed
    q = q.replace(/(?:^|\s)--?music=(\S+)/i, (_, v) => { music = v; return ' ' })
         .replace(/(?:^|\s)--?seed=(\d+)/i, (_, v) => { seed = Number(v); return ' ' })
         .trim()
    if (music && !/^https?:\/\//i.test(music)) return reply('❌ Musik harus berupa link http(s).')

    if (!q) {
      return reply(
        `📰 *NEWSPAPER TYPOGRAPHY*\n\n` +
        `Contoh:\n> ${prefix}newspaper Fokus pada dirimu sendiri, jangan terlena hasrat dunia ini.\n\n` +
        `Opsional:\n• --music=<link mp3>\n• --seed=<angka> (ganti tata letak)\n\n` +
        `Maks 220 karakter. Render sekitar 1–3 menit.`
      )
    }

    const chat = m.chat
    if (busy.has(chat)) return reply('⏳ Masih ada proses newspaper di chat ini, tunggu selesai dulu ya.')
    busy.add(chat)

    const react = (e) => sock.sendMessage(chat, { react: { text: e, key: m.key } }).catch(() => {})
    const out = path.join(os.tmpdir(), `newspaper-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.mp4`)
    try {
      await react('⏳')
      const res = await render(q, { output: out, music, seed, timeoutMs: 240000 })
      await sock.sendMessage(
        chat,
        { video: fs.readFileSync(res.output), mimetype: 'video/mp4', caption: '📰 *Newspaper Typography*' },
        { quoted: m.msg }
      )
      await react('✅')
    } catch (e) {
      console.error('[newspaper]', e)
      await react('❌')
      await reply('❌ Gagal render: ' + (e && e.message ? e.message : e))
    } finally {
      busy.delete(chat)
      fs.promises.unlink(out).catch(() => {})
    }
  }
}
