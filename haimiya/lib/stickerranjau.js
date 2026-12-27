// cr: haimiya md saca
// lib/stickerranjau.js — Anti Sticker Ranjau (dari plugin JoooTzyh / Lulli Bot): stiker yang masuk blacklist (.blstik) dihapus otomatis.
// Blacklist: database/blacklist_sticker.json (format sama dengan aslinya: [{ sha256, visual }]). Status per grup: database/stickerranjau.json
'use strict'
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const { createStore } = require('./store')

const FILE = path.join(__dirname, '..', 'database', 'blacklist_sticker.json')
const store = createStore('stickerranjau', { groups: {} })

const isOn = (gid) => store.data.groups[gid] === true
const setOn = (gid, v) => { store.data.groups[gid] = !!v; store.save() }

function normalizeSha256(value) {
  if (!value) return null
  try {
    let buf
    if (Buffer.isBuffer(value) || value instanceof Uint8Array) buf = Buffer.from(value)
    else if (Array.isArray(value)) buf = Buffer.from(value)
    else if (value?.type === 'Buffer' && Array.isArray(value.data)) buf = Buffer.from(value.data)
    else if (typeof value === 'object' && Object.keys(value).length && Object.values(value).every((v) => typeof v === 'number')) buf = Buffer.from(Object.values(value))
    else if (typeof value === 'string') {
      const s = value.trim()
      if (!s) return null
      buf = /^[a-f\d]{64}$/i.test(s) ? Buffer.from(s, 'hex') : Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64')
    } else return null
    return buf.length === 32 ? buf.toString('base64') : null
  } catch { return null }
}

function findStickerNode(value, depth = 0, seen = new Set()) {
  if (!value || typeof value !== 'object' || depth > 20 || seen.has(value)) return null
  if (Buffer.isBuffer(value) || value instanceof Uint8Array) return null
  seen.add(value)
  if (value.audioStickerMessage?.message?.stickerMessage) return value.audioStickerMessage.message.stickerMessage
  if (value.stickerMessage && typeof value.stickerMessage === 'object') return value.stickerMessage
  if (value.fileSha256 && (value.mimetype || value.fileLength || value.fileEncSha256)) return value
  for (const c of Object.values(value)) {
    const f = findStickerNode(c, depth + 1, seen)
    if (f) return f
  }
  return null
}

function read() {
  try {
    const parsed = JSON.parse(fs.readFileSync(FILE, 'utf8'))
    let entries
    if (Array.isArray(parsed)) entries = parsed
    else {
      const hashes = Array.isArray(parsed?.sha256) ? parsed.sha256 : Array.isArray(parsed?.stickers) ? parsed.stickers : []
      const visuals = Array.isArray(parsed?.visual) ? parsed.visual : []
      entries = Array.from({ length: Math.max(hashes.length, visuals.length) }, (_, i) => {
        const v = hashes[i]
        return v && typeof v === 'object' ? { ...v, visual: v.visual || visuals[i] || null } : { sha256: v || null, visual: visuals[i] || null }
      })
    }
    return entries
      .map((e) => ({ ...e, sha256: normalizeSha256(e?.sha256), visual: typeof e?.visual === 'string' && e.visual.trim() ? e.visual.trim() : null }))
      .filter((e) => e.sha256 || e.visual)
  } catch { return [] }
}
function write(list) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.writeFileSync(FILE, JSON.stringify(list.map(({ sha256, visual, addedAt, addedBy }) => ({ sha256, visual, addedAt, addedBy })), null, 2))
}

// hash visual 16x16 grayscale (sama dengan aslinya); null kalau sharp tidak tersedia
async function visualHash(buffer) {
  try {
    const sharp = require('sharp')
    const raw = await sharp(buffer, { animated: false, page: 0 }).resize(16, 16, { fit: 'fill' }).grayscale().raw().toBuffer()
    return crypto.createHash('sha256').update(raw).digest('hex')
  } catch { return null }
}

// tambah stiker ke blacklist -> { added, total, error? }
// buffer boleh kosong (media stiker lama sering sudah kedaluwarsa di server WA): cukup fileSha256 dari info.
async function add({ buffer, info }, by) {
  const hasBuf = Buffer.isBuffer(buffer) && buffer.length > 0
  const sha = normalizeSha256(info?.fileSha256) || (hasBuf ? crypto.createHash('sha256').update(buffer).digest('base64') : null)
  if (!sha) return { added: false, total: read().length, error: 'hash stiker tidak terbaca' }
  const visual = hasBuf ? await visualHash(buffer) : null
  const list = read()
  const same = list.findIndex((e) => (e.sha256 && e.sha256 === sha) || (visual && e.visual === visual))
  if (same >= 0) {
    // sudah ada; kalau entri lama belum punya hash visual dan sekarang bisa dihitung, lengkapi
    if (visual && !list[same].visual) { list[same].visual = visual; write(list) }
    return { added: false, total: list.length }
  }
  list.push({ sha256: sha, visual, addedAt: new Date().toISOString(), addedBy: by || null })
  write(list)
  return { added: true, total: list.length }
}
function removeAt(i) {
  const list = read()
  if (i < 0 || i >= list.length) return false
  list.splice(i, 1)
  write(list)
  return true
}

// cocokkan stiker masuk dengan blacklist. download() dipanggil hanya kalau perlu (hash visual) -> Buffer
async function matches(node, download) {
  const list = read()
  if (!list.length) return null
  const h = normalizeSha256(node?.fileSha256)
  if (h && list.some((e) => e.sha256 === h)) return 'fileSha256'
  if (!list.some((e) => e.visual)) return null
  const buf = await download().catch(() => null)
  if (!buf?.length) return null
  const mediaHash = crypto.createHash('sha256').update(buf).digest('base64')
  if (list.some((e) => e.sha256 === mediaHash)) return 'downloadedMediaSha256'
  const v = await visualHash(buf)
  if (v && list.some((e) => e.visual === v)) return 'visual'
  return null
}

module.exports = { isOn, setOn, read, add, removeAt, matches, findStickerNode, normalizeSha256 }
