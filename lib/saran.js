// Saran / request / feedback ke owner (port dari Haimiya MD). Disimpan di database/saran.json { seq, list: [...] }
// Atur lewat chat (owner): .setsaran on|off  — atau config 'saran': { on, cooldownDetik, maksMenunggu, maxPanjang }
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import config from './config.js'
import _m67 from './util.js'
const { digits } = _m67

const FILE = path.join(__dirname, '..', 'database', 'saran.json')
const DEF = { on: true, cooldownDetik: 60, maksMenunggu: 3, maxPanjang: 500 }
const STATUS = { menunggu: '🕐 Menunggu', diproses: '🛠️ Diproses', selesai: '✅ Selesai', ditolak: '❌ Ditolak' }

const cfg = () => ({ ...DEF, ...(config.get('saran') || {}) })
const setCfg = (patch) => config.set('saran', { ...(config.get('saran') || {}), ...patch })

function read() {
  try { const o = JSON.parse(fs.readFileSync(FILE, 'utf8')); return { seq: o.seq || 0, list: Array.isArray(o.list) ? o.list : [] } } catch { return { seq: 0, list: [] } }
}
function write(o) { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(o, null, 2)) }

const numsOf = (ids) => [...new Set([].concat(ids).map((x) => digits(String(x || '').split('@')[0].split(':')[0])).filter(Boolean))]
const mine = (item, nums) => (item.nums || []).some((n) => nums.includes(n))

function kirim(ids, jid, nama, teks) {
  const c = cfg()
  if (!c.on) return { ok: false, msg: 'Fitur saran sedang dimatikan.' }
  teks = String(teks || '').trim()
  if (teks.length < 5) return { ok: false, msg: 'Tulis sarannya minimal 5 karakter.' }
  if (teks.length > c.maxPanjang) return { ok: false, msg: `Saran terlalu panjang (maksimal ${c.maxPanjang} karakter).` }
  const nums = numsOf(ids)
  const db = read()
  const own = db.list.filter((x) => mine(x, nums))
  const wait = own.reduce((a, x) => Math.max(a, x.at), 0) + c.cooldownDetik * 1000 - Date.now()
  if (wait > 0) return { ok: false, msg: `Tunggu ${Math.ceil(wait / 1000)} detik lagi sebelum kirim saran berikutnya.` }
  if (own.filter((x) => x.status === 'menunggu').length >= c.maksMenunggu) {
    return { ok: false, msg: `Kamu masih punya ${c.maksMenunggu} saran yang belum dibaca owner. Tunggu ada yang diproses dulu ya.` }
  }
  const item = { id: ++db.seq, jid, nums, nama: nama || nums[0] || '-', teks, status: 'menunggu', catatan: '', at: Date.now(), upd: Date.now() }
  db.list.push(item)
  if (db.list.length > 500) db.list.splice(0, db.list.length - 500)
  write(db)
  return { ok: true, item }
}

async function notifOwner(sock, item, prefix = '.') {
  const owners = [...new Set([].concat(config.get('owner') || []).map(digits).filter(Boolean))]
  const teks = `📩 *SARAN BARU #${item.id}*\n\nDari: ${item.nama} (${item.nums[0] || '-'})\n\n${item.teks}\n\nBalas dengan:\n*${prefix}setsaran ${item.id} diproses|selesai|ditolak catatan*`
  for (const o of owners) await sock.sendMessage(`${o}@s.whatsapp.net`, { text: teks }).catch(() => null)
}

const milik = (ids) => { const n = numsOf(ids); return read().list.filter((x) => mine(x, n)).slice(-8).reverse() }
const daftar = (status) => read().list.filter((x) => !status || x.status === status).slice(-15).reverse()

function set(id, status, catatan = '') {
  const db = read()
  const i = db.list.findIndex((x) => x.id === Number(id))
  if (i < 0) return { ok: false, msg: `Saran #${id} tidak ditemukan.` }
  if (status === 'hapus') { const [item] = db.list.splice(i, 1); write(db); return { ok: true, hapus: true, item } }
  if (!STATUS[status]) return { ok: false, msg: `Status harus salah satu: ${Object.keys(STATUS).join(', ')}, atau hapus.` }
  const item = db.list[i]
  item.status = status; item.catatan = String(catatan || '').trim(); item.upd = Date.now()
  write(db)
  return { ok: true, item }
}

const _exports = { STATUS, cfg, setCfg, kirim, notifOwner, milik, daftar, set }

export default _exports
export { _exports as 'module.exports' }
