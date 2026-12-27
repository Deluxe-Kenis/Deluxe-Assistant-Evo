// cr: haimiya md saca
// lib/audiosticker2.js — inti Audio Sticker V2 (dipakai plugins/sticker/audiosticker2.js dan plugins/channel/audiosticker2ch.js)
//
// Dua cara pakai:
//   1) VIDEO  : reply / kirim video + perintah  -> stiker animasi bersuara (audio asli video)
//   2) 2 LANGKAH : reply AUDIO + perintah (disimpan 10 menit) -> reply GAMBAR/STIKER + perintah -> stiker (diam) + audio tadi
//   3) BERTAHAP (V3): perintah TANPA media -> bot minta GAMBAR/STIKER dulu, lalu AUDIO -> digabung jadi satu stiker bersuara
//      (kirim biasa, tanpa reply; "batal" untuk membatalkan; hook: plugins/sticker/audiosticker.hook.js). Reply gambar + perintah
//      tanpa audio tersimpan juga langsung lanjut ke langkah audio.
//
// Opsi (boleh dicampur):  [detik 1-50]  -full (default, utuh + transparan) | -square (crop kotak) | -circle (bulat)  -avatar
//
// Kompresi video: fps DIJAGA (FPS_TARGET). Yang dikorbankan duluan kualitas lalu resolusi; fps baru turun sedikit di akhir.
// Audio dikompres kecil (Opus mono 32k) — audio dikirim terpisah, jadi TIDAK memengaruhi batas 500 KB WebP.
// Kalau video tanpa suara / struktur protobuf library tidak cocok / kirim gagal -> otomatis jadi stiker biasa.
'use strict'

const path = require('path')
const os = require('os')
const fs = require('fs/promises')
const { randomBytes } = require('crypto')
const { execFile } = require('child_process')
const { promisify } = require('util')

const run = promisify(execFile)
const baileys = () => require('@whiskeysockets/baileys')
const stamp = (...a) => require('./stickerkit').stamp(...a)

const STICKER_WM = 'KurezaMD'
const MAX_VIDEO = 25 * 1024 * 1024
const MAX_STICKER = 500 * 1024
const MAX_STICKER_CH = 200 * 1024 // saluran: dibuat lebih kecil biar pasti diterima server
const MAX_SEC = 50
const DEFAULT_SEC = 50
const MAX_INPUT_SEC = 5 * 60
const RAW_LIMIT = 150 * 1024 * 1024
const AUDIO_TTL = 10 * 60 * 1000
const AUDIO_LIMIT = 20 * 1024 * 1024

// [sisi px, fps, kualitas] — fps dijaga di FPS_TARGET; turun sedikit-sedikit hanya kalau terpaksa
const FPS_TARGET = 15
const LADDER = [
  [384, FPS_TARGET, 38], [384, FPS_TARGET, 28], [320, FPS_TARGET, 24], [320, FPS_TARGET, 18],
  [256, FPS_TARGET, 15], [256, FPS_TARGET, 11], [224, FPS_TARGET, 8], [192, FPS_TARGET, 6],
  [224, 13, 8], [192, 12, 6], [192, 10, 5], [160, 10, 4], [160, 8, 3]
]
// gambar diam: 512 px, kualitas diturunkan kalau > 500 KB
const IMG_LADDER = [[512, 80], [512, 60], [448, 45], [384, 35]]

const busy = new Set()
const savedAudio = new Map() // sender -> { buf, at }

// ---------- util ----------
const unwrap = (m) => {
  let x = m || {}
  for (let i = 0; i < 5; i++) {
    const n = x.ephemeralMessage?.message || x.viewOnceMessage?.message || x.viewOnceMessageV2?.message || x.viewOnceMessageV2Extension?.message || x.documentWithCaptionMessage?.message
    if (!n) break
    x = n
  }
  return x
}

// kind: video | audio | image | sticker
function kindOf(m) {
  const msg = unwrap(m)
  if (msg.videoMessage) return { holder: msg, kind: 'video', gif: !!msg.videoMessage.gifPlayback }
  if (msg.audioMessage) return { holder: msg, kind: 'audio', gif: false }
  if (msg.imageMessage) return { holder: msg, kind: 'image', gif: false }
  if (msg.stickerMessage) return { holder: msg, kind: 'sticker', gif: false }
  const mime = msg.documentMessage?.mimetype || ''
  if (/^video\//.test(mime)) return { holder: msg, kind: 'video', gif: false }
  if (/^audio\//.test(mime)) return { holder: msg, kind: 'audio', gif: false }
  if (/^image\//.test(mime)) return { holder: msg, kind: 'image', gif: false }
  return null
}

function findMedia({ msg, from }) {
  const own = unwrap(msg.message)
  const direct = kindOf(own)
  if (direct) return { target: { key: msg.key, message: direct.holder }, kind: direct.kind, gif: direct.gif }
  const ci = own[baileys().getContentType(own)]?.contextInfo
  if (!ci?.quotedMessage) return null
  const q = kindOf(ci.quotedMessage)
  if (!q) return null
  return { target: { key: { remoteJid: from, id: ci.stanzaId, participant: ci.participant, fromMe: false }, message: q.holder }, kind: q.kind, gif: q.gif }
}

// "-circle 20" -> { sec, shape, avatar }
function parseOpts(text) {
  const t = String(text || '')
  const flags = new Set((t.match(/(?:^|\s)-([a-z]+)/gi) || []).map((x) => x.trim().slice(1).toLowerCase()))
  const rest = t.replace(/(?:^|\s)-[a-z]+/gi, ' ').replace(/https?:\/\/\S+/g, ' ')
  const n = parseInt((rest.match(/\b(\d{1,3})\b/) || [])[1], 10)
  const shape = flags.has('circle') ? 'circle' : (flags.has('square') || flags.has('crop')) ? 'square' : 'full'
  return { sec: Number.isFinite(n) ? Math.min(MAX_SEC, Math.max(1, n)) : DEFAULT_SEC, shape, avatar: flags.has('avatar') }
}

const tail = (e) => String(e?.stderr || e?.message || e).split('\n').filter(Boolean).slice(-2).join(' | ').slice(0, 200)

async function ffmpeg(args) {
  try {
    return await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { timeout: 120000, maxBuffer: 10 * 1024 * 1024 })
  } catch (e) {
    if (e.code === 'ENOENT') throw new Error('ffmpeg tidak terpasang di server.')
    throw new Error('ffmpeg gagal: ' + tail(e))
  }
}

async function probeDuration(input) {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', input], { timeout: 30000 })
    .catch((e) => { if (e.code === 'ENOENT') throw new Error('ffprobe tidak terpasang di server.'); throw e })
  const d = parseFloat(String(stdout).trim())
  return Number.isFinite(d) ? d : 0
}

async function probeFps(input) {
  try {
    const { stdout } = await run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', input], { timeout: 30000 })
    const [n, d] = String(stdout).trim().split('/').map(Number)
    const f = d ? n / d : n
    return Number.isFinite(f) && f > 0 ? f : 0
  } catch { return 0 }
}

async function compressVideo(input, output) {
  const tries = [['640', '30', '96k'], ['480', '34', '64k'], ['360', '38', '48k']]
  let size = 0
  for (const [w, crf, ab] of tries) {
    await fs.rm(output, { force: true })
    await ffmpeg(['-i', input, '-t', String(MAX_INPUT_SEC), '-vf', `scale='min(${w},iw)':-2`,
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', crf, '-c:a', 'aac', '-b:a', ab, '-movflags', '+faststart', output])
    size = (await fs.stat(output)).size
    if (size <= MAX_VIDEO) return size
  }
  throw new Error(`Video masih ${(size / 1024 / 1024).toFixed(1)} MB setelah dikompres (maks 25 MB). Pakai video yang lebih pendek.`)
}

// ---------- filter bentuk ----------
const CIRCLE = ",geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(lte(hypot(X-W/2,Y-H/2),W/2),alpha(X,Y),0)'"
function shapeFilter(px, shape) {
  if (shape === 'full') return `scale=${px}:${px}:force_original_aspect_ratio=decrease:flags=lanczos,format=rgba,pad=${px}:${px}:(ow-iw)/2:(oh-ih)/2:color=#00000000`
  const sq = `scale=${px}:${px}:force_original_aspect_ratio=increase:flags=lanczos,crop=${px}:${px},format=rgba`
  return shape === 'circle' ? sq + CIRCLE : sq
}

// video -> WebP animasi ≤ 500 KB (fps dijaga)
async function videoToWebp(input, output, sec, srcFps, shape, max = MAX_STICKER) {
  let last = 0
  for (const [px, ladderFps, q] of LADDER) {
    const fps = srcFps ? Math.max(1, Math.min(ladderFps, Math.round(srcFps))) : ladderFps
    await fs.rm(output, { force: true })
    await ffmpeg(['-i', input, '-t', String(sec), '-an', '-vf', `fps=${fps},${shapeFilter(px, shape)}`,
      '-c:v', 'libwebp', '-lossless', '0', '-quality', String(q), '-compression_level', '6', '-loop', '0', '-preset', 'default', output])
    last = (await fs.stat(output)).size
    if (last > 0 && last <= max) return output
  }
  throw new Error(`Hasil stiker ${(last / 1024).toFixed(0)} KB masih di atas ${Math.round(max / 1024)} KB meski kualitas & fps sudah diturunkan. Coba durasi lebih pendek, mis. *.as2 20*.`)
}

// gambar -> WebP diam (lewat ffmpeg, tidak butuh sharp)
async function imageToWebp(input, output, shape, max = MAX_STICKER) {
  let last = 0
  for (const [px, q] of IMG_LADDER) {
    await fs.rm(output, { force: true })
    await ffmpeg(['-i', input, '-frames:v', '1', '-vf', shapeFilter(px, shape), '-c:v', 'libwebp', '-lossless', '0', '-quality', String(q), '-compression_level', '6', output])
    last = (await fs.stat(output)).size
    if (last > 0 && last <= max) return output
  }
  throw new Error(`Hasil stiker gambar masih di atas ${Math.round(max / 1024)} KB.`)
}

// audio -> OGG/Opus mono 32k, dipotong sepanjang stiker. null = tidak ada audio
async function toOpus(input, output, sec) {
  try {
    await ffmpeg(['-i', input, '-map', '0:a:0', '-t', String(sec), '-vn', '-ac', '1', '-ar', '48000', '-c:a', 'libopus', '-b:a', '32k', '-vbr', 'on', '-application', 'voip', output])
  } catch (e) {
    if (/ffmpeg tidak terpasang/.test(e.message)) throw e
    return null
  }
  const buf = await fs.readFile(output).catch(() => null)
  return buf && buf.length > 0 ? buf : null
}

// ---------- kirim audio sticker ----------
const patched = new WeakSet()
function patchEncoders(Message) {
  const rules = [
    [Message, 'audioStickerMessage', 1074, Message.FutureProofMessage],
    [Message.StickerMessage, 'audioMessage', 210, Message.AudioMessage]
  ]
  for (const [Type, field, tag, Target] of rules) {
    if (!Type?.encode || !Target?.encode) throw new Error(`encoder ${field} tidak tersedia`)
    if (patched.has(Type)) continue
    const orig = Type.encode
    Type.encode = function (message, writer) {
      if (!message?.[field]) return orig.call(this, message, writer)
      return Target.encode(message[field], orig.call(this, message, writer).uint32(tag).fork()).ldelim()
    }
    patched.add(Type)
  }
}

async function sendAudioSticker(sock, jid, webp, opus, { avatar } = {}) {
  if (typeof sock.waUploadToServer !== 'function') throw new Error('waUploadToServer tidak tersedia')
  const isNewsletter = jid.endsWith('@newsletter')
  const opt = { upload: sock.waUploadToServer, logger: sock.logger, jid, isNewsletter }
  const st = await baileys().prepareWAMessageMedia({ sticker: webp, mimetype: 'image/webp' }, opt)
  const au = await baileys().prepareWAMessageMedia({ audio: opus, mimetype: 'audio/ogg; codecs=opus', ptt: true }, opt)
  if (!st?.stickerMessage || !au?.audioMessage) throw new Error('gagal menyiapkan media')
  au.audioMessage.ptt = true
  if (avatar) st.stickerMessage.isAvatar = true
  const Message = st.constructor
  if (!Message?.FutureProofMessage || !Message?.StickerMessage || !Message?.AudioMessage) throw new Error('struktur protobuf tidak kompatibel')
  patchEncoders(Message)
  st.stickerMessage.audioMessage = au.audioMessage
  if (isNewsletter) {
    // Saluran: relayMessage tidak mengirim atribut mediatype untuk audioStickerMessage, jadi server diam-diam
    // membuang pesannya. Kirim node plaintext sendiri (sama seperti plugin .upch yang terbukti jalan).
    const { generateMessageIDV2 } = baileys()
    const bytes = Message.encode({
      audioStickerMessage: { message: st },
      messageContextInfo: { messageSecret: randomBytes(32) }
    }).finish()
    await sock.query({
      tag: 'message',
      attrs: { to: jid, id: generateMessageIDV2(sock.user?.id), type: 'media' },
      content: [
        { tag: 'meta', attrs: { contenttype: 'sticker' } },
        { tag: 'plaintext', attrs: { mediatype: 'sticker' }, content: bytes }
      ]
    })
    return
  }
  await sock.relayMessage(jid, {
    __proto__: st,
    audioStickerMessage: { message: st },
    messageContextInfo: { messageSecret: randomBytes(32) }
  }, {})
}

// Teruskan stiker audio yang sudah ada ke saluran TANPA unduh/unggah ulang: field media aslinya (url, mediaKey, dst.) dipakai lagi.
// Cara ini mengikuti plugin referensi upstc (noxXza). fields = isi stickerMessage hasil decode (termasuk audioMessage).
const FWD_FIELDS = [
  'url', 'fileSha256', 'fileEncSha256', 'mediaKey', 'mimetype', 'height', 'width', 'directPath', 'fileLength',
  'mediaKeyTimestamp', 'firstFrameLength', 'firstFrameSidecar', 'isAnimated', 'contextInfo', 'stickerSentTs',
  'isAvatar', 'isAiSticker', 'isLottie', 'emojis', 'audioMessage'
]
async function forwardAudioSticker(sock, jid, sticker, { premium = false } = {}) {
  const { proto, generateMessageIDV2 } = baileys()
  const Message = proto?.Message
  if (!Message?.FutureProofMessage || !Message?.StickerMessage || !Message?.AudioMessage) throw new Error('struktur protobuf tidak kompatibel')
  if (!sticker?.audioMessage) throw new Error('stiker tidak membawa audio')
  patchEncoders(Message)
  const fields = Object.fromEntries(FWD_FIELDS.filter((k) => sticker[k] !== undefined && sticker[k] !== null).map((k) => [k, sticker[k]]))
  if (premium) fields.premium = 1
  const bytes = Message.encode({
    audioStickerMessage: { message: { stickerMessage: fields } },
    messageContextInfo: { messageSecret: randomBytes(32) }
  }).finish()
  await sock.query({
    tag: 'message',
    attrs: { to: jid, id: generateMessageIDV2(sock.user?.id), type: 'media' },
    content: [
      { tag: 'meta', attrs: { contenttype: 'sticker' } },
      { tag: 'plaintext', attrs: { mediatype: 'sticker' }, content: bytes }
    ]
  })
}

// ---------- audio tersimpan (mode 2 langkah) ----------
function getSaved(sender) {
  const a = savedAudio.get(sender)
  if (!a) return null
  if (Date.now() - a.at > AUDIO_TTL) { savedAudio.delete(sender); return null }
  return a
}

// ---------- mode bertahap V3: bot minta gambar dulu, lalu audio ----------
const SESSION_TTL = 10 * 60 * 1000
const wizard = new Map() // `${chat}|${sender}` -> { step: 'image'|'audio', target, label, opts, image, imageKind, at }
const wkey = (from, sender) => `${from}|${sender}`

function getWizard(from, sender) {
  const k = wkey(from, sender)
  const w = wizard.get(k)
  if (!w) return null
  if (Date.now() - w.at > SESSION_TTL) { wizard.delete(k); return null }
  return w
}

const say = (sock, from, msg, text) => sock.sendMessage(from, { text }, { quoted: msg }).catch(() => {})
const reactTo = (sock, from, msg, emoji) => sock.sendMessage(from, { react: { text: emoji, key: msg.key } }).catch(() => {})

async function download(sock, target) {
  try {
    return await baileys().downloadMediaMessage(target, 'buffer', {}, { reuploadRequest: sock.updateMediaMessage, logger: sock.logger })
  } catch {
    throw new Error('Gagal mengunduh media (mungkin sudah kedaluwarsa). Kirim ulang.')
  }
}

// gambar/stiker + audio -> { webp, opus }
async function buildFromImageAudio(dir, imgBuf, imgKind, audioBuf, opts) {
  const webpPath = path.join(dir, 'sticker.webp')
  const isWebp = imgBuf.length > 12 && imgBuf.toString('ascii', 0, 4) === 'RIFF' && imgBuf.toString('ascii', 8, 12) === 'WEBP'
  let webp
  if (imgKind === 'sticker' && isWebp && opts.shape === 'full') {
    webp = await stamp(imgBuf, STICKER_WM, STICKER_WM) // stiker sudah WebP, pakai apa adanya
  } else {
    const input = path.join(dir, isWebp ? 'input.webp' : 'input.img')
    await fs.writeFile(input, imgBuf)
    await imageToWebp(input, webpPath, opts.shape, opts.max)
    webp = await stamp(await fs.readFile(webpPath), STICKER_WM, STICKER_WM)
  }
  const ain = path.join(dir, 'audio_in')
  await fs.writeFile(ain, audioBuf)
  const opus = await toOpus(ain, path.join(dir, 'audio.ogg'), opts.sec)
  if (!opus) throw new Error('Audio tidak bisa dibaca. Kirim ulang audionya.')
  return { webp, opus }
}

function startWizard({ from, sender, target, label, opts, prefix, command, reply }) {
  wizard.set(wkey(from, sender), { step: 'image', target, label, opts, at: Date.now() })
  return reply([
    `*Audio Sticker V3* 🔊`,
    `Langkah 1/2 — kirim *gambar atau stiker* untuk tampilan stikernya.`,
    `Langkah 2/2 — kirim *audio / voice note* untuk suaranya.`,
    `Ketik *batal* untuk membatalkan (otomatis batal dalam 10 menit).`,
    ``,
    `Cara lain: reply *video* + *${prefix}${command}* [detik 1-50]`,
    `Opsi: *-full* (default) *-square* *-circle* *-avatar*`
  ].join('\n'))
}

// held = true kalau pemanggil sudah memegang kunci busy (dipakai dari execute)
async function finishWizard({ sock, msg, from, sender }, w, audioBuf, { held = false } = {}) {
  if (!held) {
    if (busy.has(sender)) return say(sock, from, msg, 'Masih memproses sebelumnya, tunggu sebentar ya.')
    busy.add(sender)
  }
  let dir
  const toChannel = w.target.endsWith('@newsletter')
  try {
    await reactTo(sock, from, msg, '⏳')
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'audiosticker3-'))
    const { webp, opus } = await buildFromImageAudio(dir, w.image, w.imageKind, audioBuf, w.opts)
    let note = ''
    try {
      await sendAudioSticker(sock, w.target, webp, opus, { avatar: w.opts.avatar })
      wizard.delete(wkey(from, sender))
      await reactTo(sock, from, msg, '✅')
      if (toChannel) await say(sock, from, msg, `✅ Audio sticker terkirim ke saluran${w.label ? ` *${w.label}*` : ''}.`)
      return
    } catch (e) {
      console.error('[AUDIOSTICKER3] kirim audio sticker gagal:', e.message)
      note = 'audio sticker tidak didukung library ini'
    }
    // cadangan: stiker biasa
    await sock.sendMessage(w.target, { sticker: webp }, toChannel ? {} : { quoted: msg })
    wizard.delete(wkey(from, sender))
    await reactTo(sock, from, msg, '✅')
    await say(sock, from, msg, `Catatan: ${note}, jadi dikirim sebagai stiker biasa${toChannel ? ' ke saluran' : ''}.`)
  } catch (e) {
    console.error('[AUDIOSTICKER3]', e)
    await reactTo(sock, from, msg, '❌')
    // sesi sengaja dipertahankan: bisa kirim audio lain, atau ketik "batal"
    await say(sock, from, msg, `Gagal membuat audio sticker.\n${e.message}\nKirim audio lain, atau ketik *batal*.`)
  } finally {
    if (!held) busy.delete(sender)
    if (dir) fs.rm(dir, { recursive: true, force: true }).catch(() => {})
  }
}

// dipanggil hook (plugins/sticker/audiosticker.hook.js) untuk SETIAP pesan; true = pesan dipakai alur ini
async function wizardPassive({ sock, msg, from, sender, body, prefix }) {
  const w = getWizard(from, sender)
  if (!w) return false
  const text = String(body || '').trim()
  if (/^(batal|cancel)$/i.test(text)) {
    wizard.delete(wkey(from, sender))
    await say(sock, from, msg, '❎ Audio sticker dibatalkan.')
    return true
  }
  const px = [].concat(prefix || []).filter((x) => typeof x === 'string' && x)
  if (text && px.some((x) => text.startsWith(x))) return false // perintah lain: biarkan diproses normal

  const k = kindOf(msg.message)
  if (!k) return false
  const target = { key: msg.key, message: k.holder }

  if (w.step === 'image') {
    if (k.kind !== 'image' && k.kind !== 'sticker') {
      await say(sock, from, msg, 'Langkah 1/2 — kirim *gambar atau stiker* dulu ya. (*batal* untuk membatalkan)')
      return true
    }
    try {
      const buf = await download(sock, target)
      if (!buf?.length) throw new Error('Media kosong.')
      if (buf.length > RAW_LIMIT) throw new Error('Ukuran gambar terlalu besar.')
      w.image = buf
      w.imageKind = k.kind
      w.step = 'audio'
      w.at = Date.now()
      await reactTo(sock, from, msg, '🖼️')
      await say(sock, from, msg, '✅ Gambar diterima.\nLangkah 2/2 — sekarang kirim *audio / voice note*.')
    } catch (e) {
      await reactTo(sock, from, msg, '❌')
      await say(sock, from, msg, `${e.message}\nKirim ulang gambarnya, atau ketik *batal*.`)
    }
    return true
  }

  // step 'audio': audio / voice note (video juga boleh, yang diambil suaranya saja)
  if (k.kind !== 'audio' && k.kind !== 'video') {
    await say(sock, from, msg, 'Langkah 2/2 — kirim *audio / voice note* ya. (*batal* untuk membatalkan)')
    return true
  }
  let audio
  try {
    audio = await download(sock, target)
    if (!audio?.length) throw new Error('Media kosong.')
    if (audio.length > AUDIO_LIMIT) throw new Error('Audio terlalu besar (maks 20 MB).')
  } catch (e) {
    await reactTo(sock, from, msg, '❌')
    await say(sock, from, msg, `${e.message}\nKirim ulang audionya, atau ketik *batal*.`)
    return true
  }
  await finishWizard({ sock, msg, from, sender }, w, audio)
  return true
}

// ---------- eksekusi ----------
// jid   : tujuan kirim (chat atau @newsletter)
// label : nama tujuan untuk pesan hasil (opsional)
async function execute({ sock, msg, from, sender, prefix, command, text, reply, react, jid, label }) {
  const target = jid || from
  const toChannel = target.endsWith('@newsletter')
  const opts = parseOpts(text)
  opts.max = toChannel ? MAX_STICKER_CH : MAX_STICKER
  const found = findMedia({ msg, from })
  if (!found) return startWizard({ from, sender, target, label, opts, prefix, command, reply })
  if (busy.has(sender)) return reply('Masih memproses sebelumnya, tunggu sebentar ya.')
  busy.add(sender)
  let dir
  try {
    await react('⏳')
    let media
    try {
      media = await baileys().downloadMediaMessage(found.target, 'buffer', {}, { reuploadRequest: sock.updateMediaMessage, logger: sock.logger })
    } catch {
      throw new Error('Gagal mengunduh media (mungkin sudah kedaluwarsa). Kirim ulang.')
    }
    if (!media?.length) throw new Error('Media kosong.')

    // --- langkah 1 mode 2 langkah: simpan audio ---
    if (found.kind === 'audio') {
      if (media.length > AUDIO_LIMIT) throw new Error('Audio terlalu besar (maks 20 MB).')
      const w = getWizard(from, sender)
      if (w && w.step === 'audio' && w.image) return await finishWizard({ sock, msg, from, sender }, w, media, { held: true })
      savedAudio.set(sender, { buf: media, at: Date.now() })
      await react('🎵')
      return reply(`✅ Audio disimpan (10 menit).\nSekarang reply *gambar/stiker* dengan *${prefix}${command}*.`)
    }
    if (media.length > RAW_LIMIT) throw new Error('Ukuran media terlalu besar (maks 150 MB sebelum kompres).')

    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'audiosticker2-'))
    const webpPath = path.join(dir, 'sticker.webp')
    let webp, opus = null, note = ''

    if (found.kind === 'video') {
      const input = path.join(dir, 'input.mp4')
      await fs.writeFile(input, media)
      let src = input
      const dur = await probeDuration(input).catch(() => 0)
      if (dur > MAX_INPUT_SEC || media.length > MAX_VIDEO) {
        const comp = path.join(dir, 'compressed.mp4')
        await compressVideo(input, comp)
        src = comp
      }
      await videoToWebp(src, webpPath, opts.sec, await probeFps(src), opts.shape, opts.max)
      webp = await stamp(await fs.readFile(webpPath), STICKER_WM, STICKER_WM)
      opus = found.gif ? null : await toOpus(src, path.join(dir, 'audio.ogg'), opts.sec)
      if (!opus) note = found.gif ? 'GIF tidak punya suara' : 'video tidak punya audio'
    } else {
      // gambar / stiker + audio tersimpan
      const saved = getSaved(sender)
      if (!saved) {
        wizard.set(wkey(from, sender), { step: 'audio', target, label, opts, image: media, imageKind: found.kind, at: Date.now() })
        await react('🖼️')
        return reply(`✅ Gambar diterima.\nLangkah 2/2 — sekarang kirim *audio / voice note* (atau reply audio dengan *${prefix}${command}*). Ketik *batal* untuk membatalkan.`)
      }
      ;({ webp, opus } = await buildFromImageAudio(dir, media, found.kind, saved.buf, opts))
    }

    if (opus) {
      try {
        await sendAudioSticker(sock, target, webp, opus, { avatar: opts.avatar })
        if (found.kind !== 'video') savedAudio.delete(sender)
        await react('✅')
        return toChannel ? reply(`✅ Audio sticker terkirim ke saluran${label ? ` *${label}*` : ''}.`) : undefined
      } catch (e) {
        console.error('[AUDIOSTICKER2] kirim audio sticker gagal:', e.message)
        note = 'audio sticker tidak didukung library ini'
      }
    }
    // cadangan: stiker biasa
    await sock.sendMessage(target, { sticker: webp }, toChannel ? {} : { quoted: msg })
    await react('✅')
    if (note) await reply(`Catatan: ${note}, jadi dikirim sebagai stiker biasa${toChannel ? ' ke saluran' : ''}.`)
  } catch (e) {
    console.error('[AUDIOSTICKER2]', e)
    await react('❌')
    return reply(`Gagal membuat audio sticker.\n${e.message}`)
  } finally {
    busy.delete(sender)
    if (dir) fs.rm(dir, { recursive: true, force: true }).catch(() => {})
  }
}

module.exports = { sendAudioSticker, forwardAudioSticker, execute, wizardPassive, startWizard, parseOpts, shapeFilter, LADDER, IMG_LADDER, FPS_TARGET }
