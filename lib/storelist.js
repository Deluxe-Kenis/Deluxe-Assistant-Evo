// Data store per grup (database/storelist.json): list pesan/produk, template proses/done/list, sesi transaksi.
// Media list disimpan di database/storelist-media/.
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'

const FILE = path.join(__dirname, '..', 'database', 'storelist.json')
const MEDIA_DIR = path.join(__dirname, '..', 'database', 'storelist-media')

let cache = null
const load = () => {
  if (cache) return cache
  try { cache = JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { cache = {} }
  if (!cache.groups) cache.groups = {}
  return cache
}
const save = () => {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.writeFileSync(FILE, JSON.stringify(load(), null, 2))
}
const group = (chat) => {
  const d = load()
  const g = d.groups[chat] || (d.groups[chat] = {})
  g.items = g.items || {}
  g.sessions = g.sessions || {}
  g.stats = g.stats || { done: 0 }
  return g
}

// "  Netflix  Premium " -> "netflix premium"
const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 60)

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4', 'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'application/pdf': 'pdf' }
function saveMedia(buffer, mime) {
  fs.mkdirSync(MEDIA_DIR, { recursive: true })
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${EXT[mime] || String(mime || 'bin').split('/')[1]?.split(';')[0] || 'bin'}`
  fs.writeFileSync(path.join(MEDIA_DIR, name), buffer)
  return name
}
const dropMedia = (item) => { if (item?.file) try { fs.rmSync(path.join(MEDIA_DIR, item.file), { force: true }) } catch {} }

async function sendItem(sock, chat, item, quoted) {
  const opt = quoted ? { quoted } : {}
  if (!item.file) return sock.sendMessage(chat, { text: item.text || '-' }, opt)
  const buf = fs.readFileSync(path.join(MEDIA_DIR, item.file))
  const caption = item.text || undefined
  const mime = item.mime || ''
  if (mime.startsWith('image/') && mime !== 'image/webp') return sock.sendMessage(chat, { image: buf, caption }, opt)
  if (mime === 'image/webp') return sock.sendMessage(chat, { sticker: buf }, opt)
  if (mime.startsWith('video/')) return sock.sendMessage(chat, { video: buf, caption }, opt)
  if (mime.startsWith('audio/')) return sock.sendMessage(chat, { audio: buf, mimetype: mime }, opt)
  return sock.sendMessage(chat, { document: buf, mimetype: mime || 'application/octet-stream', fileName: item.fileName || item.file, caption }, opt)
}

// ---------- template ----------
const DEFAULT = {
  list: '┏━『 *LIST {group}* 』\n┃\n{list}\n┗━━━━━━━◧\n\n_Ketik nama list untuk melihat isinya_ ({jumlah} list)',
  proses: '「 *TRANSAKSI DIPROSES* 」\n\n◈ JAM     : {jam}\n✦ STATUS  : Diproses\n\n*◉ Buyer:*\n@{buyer_number}\n\nMohon tunggu ya, pesanan sedang diproses ◈',
  done: '「 *TRANSAKSI BERHASIL* 」\n\n◈ JAM     : {jam}\n✦ STATUS  : Berhasil\n\n*◉ Buyer:*\n@{buyer_number}\n\nTerima kasih sudah order ◈'
}
const PLACEHOLDERS = {
  list: '{group} = nama grup\n{list} = daftar list (┣⌬ nama)\n{jumlah} = jumlah list',
  proses: '{buyer} = nama/nomor buyer\n{buyer_number} = nomor buyer\n{jam} / {time} = jam (HH.MM.SS)\n{date} = tanggal (DD-MM-YYYY)\n{pesanan} = catatan dari .proses <catatan>',
  done: '{buyer} = nama/nomor buyer\n{buyer_number} = nomor buyer\n{jam} / {time} = jam (HH.MM.SS)\n{date} = tanggal (DD-MM-YYYY)\n{pesanan} = isi dari .done <pesanan>|<catatan>\n{note} = catatan\n{durasi} = lama proses'
}
const pad = (n) => String(n).padStart(2, '0')
function fill(tpl, vars) {
  const now = new Date()
  const jam = `${pad(now.getHours())}.${pad(now.getMinutes())}.${pad(now.getSeconds())}`
  const all = { jam, time: jam, date: `${now.getDate()}-${now.getMonth() + 1}-${now.getFullYear()}`, ...vars }
  return String(tpl).replace(/\{([a-z_]+)\}/gi, (x, k) => (k.toLowerCase() in all ? String(all[k.toLowerCase()] ?? '') : x))
}
const getTpl = (chat, kind) => group(chat)[`tpl_${kind}`] || DEFAULT[kind]
const setTpl = (chat, kind, text) => { const g = group(chat); if (text) g[`tpl_${kind}`] = text; else delete g[`tpl_${kind}`]; save() }
const hasCustom = (chat, kind) => !!group(chat)[`tpl_${kind}`]

const durasi = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)} jam ${Math.floor((s % 3600) / 60)} menit` : s >= 60 ? `${Math.floor(s / 60)} menit ${s % 60} detik` : `${s} detik` }

// ---------- jawaban otomatis: ketik nama list (tanpa prefix) ----------
const lastHit = new Map()
async function passive(sock, m) {
  if (!m.isGroup || !m.text || m.text.length > 60) return false
  const g = load().groups[m.chat]
  if (!g || !g.items) return false
  const key = norm(m.text)
  const item = g.items[key]
  if (!item) return false
  const k = m.chat + '|' + key
  if (Date.now() - (lastHit.get(k) || 0) < 3000) return true
  lastHit.set(k, Date.now())
  await sendItem(sock, m.chat, item, m.msg).catch((e) => console.error('[storelist]', e.message))
  return true
}

const _exports = { group, save, norm, saveMedia, dropMedia, sendItem, DEFAULT, PLACEHOLDERS, fill, getTpl, setTpl, hasCustom, durasi, passive }

export default _exports
export { _exports as 'module.exports' }
