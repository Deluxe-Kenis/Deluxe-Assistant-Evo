// cr: haimiya md saca
/*
 * antiloudsticker-hook.js — Hapus stiker audio yang audionya terlalu keras (pasif, jalan di semua pesan grup)
 * Taruh di: plugins/group/antiloudsticker-hook.js   (pasangan: antiloudsticker.js untuk on/off)
 *
 * Cara ukur: kenyaringan audio (LUFS, ffmpeg ebur128). Batas disimpan sebagai level ABSOLUT (LUFS):
 *   .antiloud on -16   → hapus kalau audio lebih keras dari -16 dB (level absolut)   [DEFAULT]
 *   .antiloud on 16    → hapus kalau audio 16 dB di atas level normal (-23) = lebih keras dari -7 dB
 * Admin grup & owner dibebaskan. Bot harus admin supaya bisa menghapus pesan.
 */

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const crypto = require('node:crypto')
const { execFile } = require('node:child_process')

const REF_LUFS = -23
const DEFAULT_ABS = -16
const MAX_BYTES = 3 * 1024 * 1024
const DB_FILE = path.join((global.HM_ROOT || process.cwd()), 'database', 'antiloudsticker.json')

// ─── Penyimpanan pengaturan per grup ─────────────────────────────────────────
let cache = null
const load = () => {
  if (cache) return cache
  try { cache = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) } catch { cache = {} }
  return cache
}
const save = () => {
  try {
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true })
    fs.writeFileSync(DB_FILE, JSON.stringify(cache, null, 2))
  } catch {}
}
const getCfg = (jid) => {
  const stored = load()[jid] || {}
  const cfg = { on: false, abs: DEFAULT_ABS, ...stored }
  // kompatibel dengan versi lama yang menyimpan "limit" (dB di atas -23)
  if (stored.abs === undefined && stored.limit !== undefined) cfg.abs = REF_LUFS + Number(stored.limit)
  return cfg
}
const setCfg = (jid, patch) => {
  load()
  cache[jid] = { ...getCfg(jid), ...patch }
  delete cache[jid].limit
  save()
  return cache[jid]
}

// ─── Helper ──────────────────────────────────────────────────────────────────
function findKey(obj, key, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 6) return null
  if (obj[key]) return obj[key]
  for (const v of Object.values(obj)) {
    if (v && typeof v === 'object' && !Buffer.isBuffer(v) && !(v instanceof Uint8Array)) {
      const f = findKey(v, key, depth + 1)
      if (f) return f
    }
  }
  return null
}

async function downloadAudio(audioMessage) {
  const { downloadContentFromMessage } = require('@whiskeysockets/baileys')
  const stream = await downloadContentFromMessage(audioMessage, 'audio')
  const chunks = []
  let size = 0
  for await (const c of stream) {
    size += c.length
    if (size > MAX_BYTES) throw new Error('audio terlalu besar')
    chunks.push(c)
  }
  return Buffer.concat(chunks)
}

const num = (re, text) => {
  let last = null
  for (const m of text.matchAll(re)) last = m[1]
  const n = last === null ? NaN : Number(last)
  return Number.isFinite(n) ? n : null
}

// Ukur kenyaringan audio. Kembalikan { lufs, peak, mean, max, level }
function measure(buffer) {
  const file = path.join(os.tmpdir(), `aloud-${crypto.randomBytes(5).toString('hex')}.bin`)
  fs.writeFileSync(file, buffer)
  return new Promise((resolve) => {
    execFile(
      'ffmpeg',
      ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', 'ebur128=peak=true,volumedetect', '-f', 'null', '-'],
      { timeout: 20000, maxBuffer: 8 * 1024 * 1024 },
      (_err, stdout, stderr) => {
        try { fs.unlinkSync(file) } catch {}
        const out = `${stderr || ''}\n${stdout || ''}`
        const lufs = num(/\bI:\s+(-?\d+(?:\.\d+)?)\s+LUFS/g, out)
        const peak = num(/\bPeak:\s+(-?\d+(?:\.\d+)?)\s+dBFS/g, out)
        const mean = num(/mean_volume:\s+(-?\d+(?:\.\d+)?)\s+dB/g, out)
        const max = num(/max_volume:\s+(-?\d+(?:\.\d+)?)\s+dB/g, out)
        // cadangan kalau audio terlalu pendek untuk LUFS: pakai mean_volume
        const level = lufs !== null ? lufs : mean
        resolve({ lufs, peak, mean, max, level })
      }
    )
  })
}

const seen = new Set()

module.exports = {
  hook: true,
  name: 'antiloudsticker-hook',
  // command + run hanya agar lolos validasi .addfitur; loader tetap memperlakukan file ini sebagai hook pasif
  command: ['antiloudsticker-hook'],
  category: 'group',
  desc: 'Pendeteksi pasif stiker audio keras (atur lewat .antiloud)',
  run: async ({ reply }) => reply('Ini plugin pasif. Atur lewat *.antiloud on/off*.'),

  getCfg,
  setCfg,
  measure,
  findKey,
  downloadAudio,
  REF_LUFS,
  DEFAULT_ABS,

  passive: async ({ sock, msg, from, sender, isGroup, isOwner }) => {
    try {
      if (!isGroup || !msg?.message || msg.key?.fromMe) return false

      const cfg = getCfg(from)
      if (!cfg.on) return false

      const ast = findKey(msg.message, 'audioStickerMessage')
      if (!ast) return false

      const id = msg.key?.id
      if (id) {
        if (seen.has(id)) return false
        seen.add(id)
        if (seen.size > 500) seen.delete(seen.values().next().value)
      }

      if (isOwner) return false

      const { getGroupInfo } = require('../../haimiya/lib/utils')
      const info = await getGroupInfo(sock, from, sender)
      if (info.isAdmin || !info.isBotAdmin) return false   // admin bebas; bot harus admin untuk menghapus

      const audioMsg = ast.message?.stickerMessage?.audioMessage || findKey(ast, 'audioMessage')
      if (!audioMsg) return false

      const buf = await downloadAudio(audioMsg)
      const m = await measure(buf)
      if (m.level === null) return false

      if (m.level < cfg.abs) return false

      await sock.sendMessage(from, { delete: msg.key }).catch(() => {})
      await sock.sendMessage(from, {
        text:
          `🔇 Stiker audio dari @${String(sender).split('@')[0].split(':')[0]} dihapus.\n` +
          `Audionya terlalu keras: ${m.level.toFixed(1)} dB (batas ${cfg.abs} dB).`,
        mentions: [sender]
      }).catch(() => {})
      return true
    } catch (e) {
      console.log('[ANTILOUD]', e && e.message)
      return false
    }
  }
}
