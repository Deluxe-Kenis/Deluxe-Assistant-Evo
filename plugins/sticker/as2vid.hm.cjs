// cr: haimiya md saca
// Stiker audio -> video MP4 (gambar/animasi stiker + suaranya). Reply stiker audio dengan .as2vid
const fs = require('fs')
const os = require('os')
const path = require('path')
const { execFile } = require('child_process')
const { promisify } = require('util')
require('../../haimiya/lib/ffpath')

const run = promisify(execFile)
const baileys = () => require('@whiskeysockets/baileys')

// cari isi stickerMessage yang membawa audioMessage di pohon pesan
function findAudioSticker(o, d = 0) {
  if (!o || typeof o !== 'object' || d > 8 || Buffer.isBuffer(o) || o instanceof Uint8Array) return null
  if (o.audioMessage && typeof o.audioMessage === 'object' && (o.mediaKey || o.directPath || o.url)) return o
  if (o.stickerMessage && o.stickerMessage.audioMessage) return o.stickerMessage
  for (const k of Object.keys(o)) {
    if (k === 'audioMessage') continue
    const r = findAudioSticker(o[k], d + 1)
    if (r) return r
  }
  return null
}
// stiker biasa (tanpa audio) di pohon pesan
function findSticker(o, d = 0) {
  if (!o || typeof o !== 'object' || d > 8 || Buffer.isBuffer(o) || o instanceof Uint8Array) return null
  if (o.stickerMessage && typeof o.stickerMessage === 'object') return o.stickerMessage
  for (const k of Object.keys(o)) { const r = findSticker(o[k], d + 1); if (r) return r }
  return null
}
// quotedMessage dari pesan perintah (bisa terbungkus ephemeral/viewOnce dsb)
function findQuoted(o, d = 0) {
  if (!o || typeof o !== 'object' || d > 6 || Buffer.isBuffer(o)) return null
  if (o.quotedMessage) return o.quotedMessage
  for (const k of Object.keys(o)) { const r = findQuoted(o[k], d + 1); if (r) return r }
  return null
}
async function grab(media, type) {
  const stream = await baileys().downloadContentFromMessage(media, type)
  const chunks = []
  for await (const c of stream) chunks.push(c)
  return Buffer.concat(chunks)
}
const ff = (args) => run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { timeout: 120000, maxBuffer: 10 * 1024 * 1024 })

module.exports = {
  name: 'as2vid',
  command: ['as2vid', 'stcaudio2vid', 'audiostc2vid', 'stcaudiotovideo'],
  category: 'sticker',
  desc: 'Ubah stiker (audio / biasa) jadi video (reply stiker)',
  usage: 'as2vid (reply stiker audio atau stiker biasa)',
  run: async ({ sock, msg, from, prefix, reply }) => {
    const quoted = findQuoted(msg.message)
    const as = findAudioSticker(quoted)
    const st = as || findSticker(quoted) // stiker audio -> video bersuara; stiker biasa -> video tanpa suara
    if (!st) {
      const shape = (o, d = 0) => (!o || typeof o !== 'object' || d > 4 || Buffer.isBuffer(o) || o instanceof Uint8Array) ? typeof o : Object.fromEntries(Object.keys(o).slice(0, 12).map((k) => [k, shape(o[k], d + 1)]))
      try { console.log('[AS2VID] stiker tidak ditemukan; struktur quoted:', JSON.stringify(shape(quoted))) } catch {}
      return reply(`Reply *stiker* (audio / biasa) dengan ${prefix}as2vid`)
    }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'as2vid-'))
    try {
      let webp, opus
      try {
        webp = await grab(st, 'sticker')
        if (as) opus = await grab(st.audioMessage, 'audio')
      } catch {
        return reply('Gagal mengunduh stiker (mungkin sudah kedaluwarsa). Kirim ulang stikernya lalu coba lagi.')
      }
      const sharp = require('sharp')
      const meta = await sharp(webp, { animated: true }).metadata()
      const animated = (meta.pages || 1) > 1
      const outF = path.join(dir, 'out.mp4')
      const audioF = path.join(dir, 'a.ogg')
      if (opus) fs.writeFileSync(audioF, opus)
      const vf = 'scale=trunc(iw/2)*2:trunc(ih/2)*2:flags=lanczos,format=yuv420p'
      const venc = ['-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-movflags', '+faststart']
      let args
      if (animated) {
        // ffmpeg tidak bisa membaca WebP animasi -> GIF lewat sharp
        const gifF = path.join(dir, 'v.gif')
        fs.writeFileSync(gifF, await sharp(webp, { animated: true }).gif().toBuffer())
        // dengan audio: animasi diulang sepanjang suara; tanpa audio: diputar apa adanya
        args = opus
          ? ['-stream_loop', '-1', '-i', gifF, '-i', audioF, ...venc, '-c:a', 'aac', '-b:a', '96k', '-shortest', outF]
          : ['-i', gifF, ...venc, outF]
      } else {
        const pngF = path.join(dir, 'v.png')
        fs.writeFileSync(pngF, await sharp(webp).png().toBuffer())
        // stiker diam: sepanjang audio, atau 3 detik bila tanpa audio
        args = opus
          ? ['-loop', '1', '-i', pngF, '-i', audioF, ...venc, '-c:a', 'aac', '-b:a', '96k', '-shortest', outF]
          : ['-loop', '1', '-i', pngF, '-t', '3', ...venc, outF]
      }
      await ff(args)
      await sock.sendMessage(from, { video: fs.readFileSync(outF), mimetype: 'video/mp4', caption: opus ? '🎬 Stiker audio → video' : '🎬 Stiker → video' }, { quoted: msg })
    } catch (e) {
      console.log('[AS2VID]', e.message)
      await reply('Gagal mengubah stiker audio jadi video: ' + String(e.message).split('\n')[0].slice(0, 200))
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  }
}
