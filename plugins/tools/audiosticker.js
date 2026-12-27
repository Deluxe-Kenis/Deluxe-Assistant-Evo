/*
 * Plugin : audiosticker — stiker yang ada suaranya (porting dari fitur smusik)
 * Pakai  : 1) reply video dengan .audiostiker          -> pakai suara videonya
 *          2) reply foto/stiker/video bisu .audiostiker, lalu reply audio dengan .audiostiker
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import _m169 from 'child_process'
const { execFile } = _m169
const baileys = require('@whiskeysockets/baileys')

const MAX_SECONDS = 5 * 60 // suara maksimal 5 menit
const MAX_ANIM = 50 // animasi maksimal 50 detik, sama seperti Rzplus (batas ukuran stiker ~500 KB)
// [sisi px, fps, kualitas] — seperti Rzplus: kualitas & ukuran diturunkan dulu, fps belakangan
const LADDER = [
  [384, 15, 38], [384, 15, 28], [320, 15, 24], [320, 15, 18], [256, 15, 15], [256, 15, 11], [224, 15, 8],
  [192, 15, 6], [224, 13, 8], [192, 12, 6], [192, 10, 5], [160, 10, 4], [160, 8, 3]
]
const MAX_BYTES = 100 * 1024 * 1024
const TTL = 5 * 60 * 1000
const pending = new Map() // chat|sender -> { buf, type, at }

function ffmpegPath() {
  try { return require('@ffmpeg-installer/ffmpeg').path } catch { return 'ffmpeg' }
}

// jalankan ffmpeg: input Buffer -> output Buffer
async function convert(input, ext, args, inputArgs = []) {
  const base = path.join(os.tmpdir(), `astk_${crypto.randomBytes(6).toString('hex')}`)
  const out = `${base}.${ext}`
  try {
    fs.writeFileSync(base, input)
    await new Promise((res, rej) => execFile(ffmpegPath(), ['-y', '-nostats', '-loglevel', 'error', ...inputArgs, '-i', base, ...args, out],
      { timeout: 240000, maxBuffer: 10 * 1024 * 1024 },
      (err, _o, stderr) => err ? rej(new Error(String(stderr).trim().split('\n').pop() || err.message)) : res()))
    return fs.readFileSync(out)
  } finally {
    for (const f of [base, out]) fs.rmSync(f, { force: true })
  }
}

// makin panjang audionya, makin kecil bitrate-nya biar file tetap ringan
const opus = (buf, kbps) => convert(buf, 'ogg', ['-t', String(MAX_SECONDS), '-map', '0:a:0', '-vn', '-ac', '1', '-ar', '48000',
  '-c:a', 'libopus', '-b:a', `${kbps}k`, '-application', 'voip'])

async function toAudio(buf) {
  let audio = await opus(buf, 32)
  // durasi dibaca dari log ffmpeg (tidak butuh ffprobe)
  const tmp = path.join(os.tmpdir(), `astk_${crypto.randomBytes(6).toString('hex')}.ogg`)
  fs.writeFileSync(tmp, audio)
  const log = await new Promise((res) => execFile(ffmpegPath(), ['-i', tmp], (_e, _o, stderr) => res(String(stderr))))
  fs.rmSync(tmp, { force: true })
  const d = log.match(/Duration: (\d+):(\d+):([\d.]+)/)
  const seconds = d ? Math.max(1, Math.round(d[1] * 3600 + d[2] * 60 + Number(d[3]))) : 15
  if (seconds > 60) audio = await opus(buf, seconds > 180 ? 16 : 24)
  return { audio, seconds }
}

const FIT = (s) => `scale=${s}:${s}:force_original_aspect_ratio=decrease,format=rgba,pad=${s}:${s}:(ow-iw)/2:(oh-ih)/2:color=0x00000000`

async function toSticker(media, seconds) {
  if (media.type === 'stickerMessage') return media.buf
  if (media.type === 'imageMessage') {
    return convert(media.buf, 'webp', ['-vf', FIT(512), '-c:v', 'libwebp', '-q:v', '80', '-frames:v', '1'])
  }
  // video -> stiker bergerak, kualitas diturunkan sampai ukurannya muat
  let out
  // video panjang langsung mulai dari anak tangga bawah supaya tidak buang waktu encode
  const start = seconds > 35 ? 7 : seconds > 20 ? 5 : seconds > 10 ? 2 : 0
  for (const [size, fps, q] of LADDER.slice(start)) {
    out = await convert(media.buf, 'webp',
      ['-t', String(Math.min(seconds, MAX_ANIM)), '-vf', `fps=${fps},${FIT(size)}`, '-c:v', 'libwebp', '-q:v', String(q), '-compression_level', '3', '-loop', '0', '-an'],
      ['-stream_loop', '-1'])
    if (out.length <= 500 * 1024) return out
  }
  throw new Error('Video terlalu ramai/panjang untuk dijadikan stiker. Coba potong videonya.')
}

function isAnimatedWebp(b) {
  return b.length > 20 && b.toString('ascii', 12, 16) === 'VP8X' && (b[20] & 0x02) !== 0
}

// tambahkan field audio stiker ke protobuf (belum ada di Baileys)
function patchProto() {
  const M = baileys.proto.Message
  if (M._audioStickerPatched) return M
  for (const [type, field, tag, schema] of [
    [M, 'audioStickerMessage', 1074, M.FutureProofMessage],
    [M.StickerMessage, 'audioMessage', 210, M.AudioMessage]
  ]) {
    const orig = type.encode
    type.encode = (message, writer) => message[field]
      ? schema.encode(message[field], orig(message, writer).uint32(tag).fork()).ldelim()
      : orig(message, writer)
  }
  M._audioStickerPatched = true
  return M
}

async function send(sock, m, sticker, audio, seconds) {
  patchProto()
  require('../../lib/basic/audiosticker').install()
  const upload = { upload: sock.waUploadToServer }
  const a = await baileys.generateWAMessageContent({ audio, mimetype: 'audio/ogg; codecs=opus', ptt: true }, upload)
  const animated = isAnimatedWebp(sticker)
  const p = await baileys.prepareWAMessageMedia({ sticker, isAnimated: animated }, upload)
  a.audioMessage.seconds = seconds
  p.stickerMessage.audioMessage = a.audioMessage
  p.stickerMessage.isAnimated = animated
  const content = {
    ...p,
    audioStickerMessage: { message: p },
    messageContextInfo: { messageSecret: crypto.randomBytes(32) }
  }
  const id = await sock.relayMessage(m.chat, content, {})
  require('../../lib/basic/audiosticker').remember(id, content) // untuk .toimg stiker buatan bot
}

export default {
  platform: 'whatsapp',
  name: 'audiosticker',
  alias: ['audiostiker', 'smusik', 'stikeraudio'],
  category: 'tools',
  desc: 'Bikin stiker bersuara',

  async run({ sock, m, reply, prefix, command }) {
    const direct = ['imageMessage', 'videoMessage'].includes(m.type)
    const src = direct ? m : m.quoted
    const type = direct ? m.type : m.quoted?.type
    const key = `${m.chat}|${m.sender}`
    for (const [k, v] of pending) if (Date.now() - v.at > TTL) pending.delete(k)

    const guide = `*AUDIO STICKER*\n\n1. Reply *video* dengan ${prefix}${command}\natau\n1. Reply *foto/stiker* dengan ${prefix}${command}\n2. Lalu reply *audio* dengan ${prefix}${command}`
    if (!['imageMessage', 'videoMessage', 'stickerMessage', 'audioMessage', 'documentMessage'].includes(type)) return reply(guide)

    const buf = await src.download()
    if (!buf?.length) return reply('Gagal mengunduh media, kirim ulang.')
    if (buf.length > MAX_BYTES) return reply('File terlalu besar (maks 100 MB).')

    let media, sound
    if (type === 'audioMessage' || type === 'documentMessage') {
      media = pending.get(key)
      if (!media) return reply(`Pilih gambarnya dulu: reply foto/stiker dengan ${prefix}${command}`)
      sound = await toAudio(buf).catch(() => null)
      if (!sound) return reply('File itu tidak punya audio yang bisa dibaca.')
    } else {
      media = { buf, type, at: Date.now() }
      if (type === 'videoMessage') sound = await toAudio(buf).catch(() => null)
      if (!sound) {
        pending.set(key, media)
        return reply(`Gambar disimpan. Sekarang reply *audio/VN* dengan ${prefix}${command} (berlaku 5 menit).`)
      }
    }

    const sticker = await toSticker(media, sound.seconds)
    await send(sock, m, sticker, sound.audio, sound.seconds)
    pending.delete(key)
  },
  _test: { toAudio, toSticker, isAnimatedWebp }
}
