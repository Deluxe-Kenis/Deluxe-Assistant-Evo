// © @rnzdzy_ — diport dari Diezy AI MD
// Reply audio/VN/video dengan .toplayvid, lalu kirim foto berkaption judul|artist
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
const { normalizeMessageContent } = require('@whiskeysockets/baileys')
const R = require('../../lib/toplayvid')

const TTL = 5 * 60 * 1000
const sessions = global.__toplayvidSessions || (global.__toplayvidSessions = new Map())
const busy = new Set()
const keyOf = (m) => `${m.chat}:${m.sender}`

function clear(key) {
  const s = sessions.get(key)
  if (!s) return
  clearTimeout(s.timer)
  fs.rmSync(s.audioPath, { force: true })
  sessions.delete(key)
}

// 'image' | 'audio' | null
function kindOf(x) {
  if (!x) return null
  const t = x.type || ''
  if (t === 'imageMessage') return 'image'
  if (t === 'audioMessage' || t === 'videoMessage') return 'audio'
  if (t !== 'documentMessage') return null
  const content = normalizeMessageContent(x.msg?.message || x.message) || {}
  const mime = String(content.documentMessage?.mimetype || '')
  return mime.startsWith('image/') ? 'image' : mime.startsWith('audio/') ? 'audio' : null
}

// teks -> { title, artist, durationSec, deviceLabel }
function parse(raw) {
  const [title = '', artist = '', ...rest] = String(raw || '').split('|').map((s) => s.trim())
  const out = { title, artist, durationSec: null, deviceLabel: '' }
  for (const x of rest.filter(Boolean)) {
    const d = x.match(/^(\d{1,3})s?$/i)
    if (d) out.durationSec = Math.max(R.MIN_DURATION, Math.min(R.MAX_DURATION, Number(d[1])))
    else out.deviceLabel = x.slice(0, 22)
  }
  return out
}

async function render({ sock, m, reply }, src, info) {
  const key = keyOf(m)
  const s = sessions.get(key)
  const title = info.title || s?.title
  const artist = info.artist || s?.artist
  if (!title || !artist) return reply('⚠️ Sertakan caption `judul|nama artist` pada foto.\nContoh: `Mangu|Fourtwnty`')
  if (busy.has(m.chat)) return reply('⏳ Masih ada render toplayvid di chat ini, tunggu sebentar.')
  busy.add(m.chat)
  if (s) clearTimeout(s.timer) // jangan sampai audio terhapus saat sedang dirender
  const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})
  const deviceLabel = info.deviceLabel || s?.deviceLabel || 'iPhone'
  try {
    await react('⏳')
    const res = await R.renderToPlayVid({
      imageBuffer: await src.download(),
      audioPath: s?.audioPath || null,
      title, artist, deviceLabel,
      durationSec: s?.durationSec || info.durationSec || R.DEFAULT_DURATION
    })
    await sock.sendMessage(m.chat, {
      video: res.buffer,
      mimetype: 'video/mp4',
      caption: `*TOPLAYVID*\n> ◦ Judul: ${title}\n> ◦ Artist: ${artist}\n> ◦ Durasi: ${R.formatDotTime(res.duration)}\n> ◦ Audio: ${res.hasAudio ? 'aktif' : 'tanpa audio'}`
    }, { quoted: m.msg })
    await react('✅')
  } catch (e) {
    await react('❌')
    throw e
  } finally {
    busy.delete(m.chat)
    clear(key)
  }
}

async function saveAudio({ sock, m, reply }, src, info) {
  const key = keyOf(m)
  const file = path.join(os.tmpdir(), `toplayvid_aud_${crypto.randomBytes(6).toString('hex')}`)
  try {
    fs.writeFileSync(file, await src.download())
    const raw = await R.probeDurationSec(file)
    const durationSec = Math.max(R.MIN_DURATION, Math.min(R.MAX_DURATION, raw))
    clear(key)
    const timer = setTimeout(() => clear(key), TTL)
    timer.unref?.()
    sessions.set(key, { ...info, audioPath: file, durationSec, timer })
    await sock.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {})
    return reply(`*Audio tersimpan* (${R.formatDotTime(durationSec)})\n\nSekarang kirim atau reply *foto* dengan caption:\n\`judul lagu|nama artist\`\n\n> Berlaku 5 menit, ketik *batal* untuk membatalkan.`)
  } catch (e) {
    fs.rmSync(file, { force: true })
    throw e
  }
}

export default {
  name: 'toplayvid',
  alias: ['playvid', 'musiccardvid', 'iosplayer'],
  category: 'maker',
  platform: 'whatsapp',
  desc: 'Video player musik gaya iOS dari audio + foto',

  async run(ctx) {
    const { m, text, reply, prefix, command } = ctx
    if (/^(batal|cancel|stop|hapus)$/i.test(text.trim())) {
      const had = sessions.has(keyOf(m))
      clear(keyOf(m))
      return reply(had ? '✅ Sesi toplayvid dibatalkan.' : 'Tidak ada sesi toplayvid yang aktif.')
    }
    const info = parse(text)
    const src = kindOf(m) ? m : m.quoted
    const kind = kindOf(src)
    if (kind === 'audio') return saveAudio(ctx, src, info)
    if (kind === 'image') return render(ctx, src, info)
    const p = prefix + command
    return reply(`*TOPLAYVID*\n\n1. Reply audio / VN / video dengan ${p}\n2. Kirim foto dengan caption \`judul|artist\`\n\nTanpa audio: reply/kirim foto dengan ${p} judul|artist\nOpsional: tambah \`|AirPods Pro\` untuk nama device.`)
  },

  // dipanggil handler.js untuk pesan TANPA prefix: foto susulan atau "batal"
  hasSession(m) { return sessions.has(keyOf(m)) },
  async intercept(ctx) {
    const { m, reply } = ctx
    if (/^(batal|cancel)$/i.test(String(m.text || '').trim())) {
      clear(keyOf(m))
      await reply('✅ Sesi toplayvid dibatalkan.')
      return true
    }
    if (kindOf(m) !== 'image') return false
    await render(ctx, m, parse(m.text))
    return true
  }
}
