/*
 * Plugin   : callvoip — Voice Chat / Call Audio grup (putar musik di panggilan)
 * Asal     : fitur playcall dari Haimiya AI MD V15, di-port ke Haimiya
 * Pakai    : .callhelp untuk panduan lengkap
 * Akses    : owner (atau semua orang kalau .set callAllowAll true)
 * Butuh    : npm i @zapo-js/voip @zapo-js/voip-media zapo-js @ffmpeg-installer/ffmpeg yt-search axios
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import handler from '../../lib/voip/handlers/callvoip.js'
import _m177 from '../../lib/voip/adapter.js'
const { adapt } = _m177
import _m178 from '../../lib/voip/callMusicManager.js'
const { callMusicManager } = _m178

const CALLVOIP = handler.command
// perintah yang dipegang plugin playcall (versi Haimiya MD) — di grup playcall meneruskannya ke handler ini
const PLAYCALL = require('./playcall').command

export default {
  platform: 'whatsapp', // khusus WhatsApp (disembunyikan & ditolak di Telegram)
  name: 'callhelp',
  // perintah milik plugin playcall (versi Haimiya MD) tidak didaftarkan dua kali; di grup tetap sampai ke sini lewat playcall
  alias: CALLVOIP.filter((c) => c !== 'callhelp' && !PLAYCALL.includes(c)),
  category: 'call',
  desc: 'Musik di Voice Chat / panggilan grup (.callhelp)',
  // WAJIB: pasang jembatan VoIP ke socket supaya bot mendeteksi Voice Chat grup & auto-join.
  // (di Haimiya MD asli ini dipanggil dari handler.js -> initializerHandler; di Haimiya lewat init plugin)
  init(sock) {
    try { callMusicManager.initBridge(sock) } catch (e) { console.error('[VOIP] initBridge gagal:', e.message) }
  },
  async run(ctx) {
    const { m } = ctx
    const { m: mm, c } = await adapt(ctx)
    if (!m.isGroup) return ctx.reply('Perintah ini khusus grup. Untuk telepon pribadi pakai *.playcall <judul>*')
    return handler(mm, c)
  }
}
