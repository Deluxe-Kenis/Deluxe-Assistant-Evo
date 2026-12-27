// Datos de acceso: owners adicionales y usuarios premium. Se guarda en database/access.json
//   { owners: ['628xx'], premium: { '628xx': 0 | <timestamp de caducidad ms> } }   (0 = permanente)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import config from './config.js'
import _m2 from './util.js'
const { digits } = _m2
const FILE = path.join(__dirname, '..', 'database', 'access.json')

function read() {
  try {
    const o = JSON.parse(fs.readFileSync(FILE, 'utf8'))
    return { owners: Array.isArray(o.owners) ? o.owners : [], premium: o.premium && typeof o.premium === 'object' ? o.premium : {} }
  } catch { return { owners: [], premium: {} } }
}
function write(o) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.writeFileSync(FILE, JSON.stringify(o, null, 2))
}

const baseOwners = () => [].concat(config.get('owner') || [], config.get('ownerTelegram') || []).map(digits).filter(Boolean) // owner WhatsApp (número) + owner Telegram (ID numérico)
const allOwners = () => [...new Set([...baseOwners(), ...read().owners.map(digits)])]

// ids = lista de JID/número del remitente (m.sender + m.altIds)
const idsToNums = (ids) => ids.map((id) => digits(String(id).split('@')[0]))
const isOwner = (ids) => { const o = allOwners(); return idsToNums(ids).some((n) => o.includes(n)) }
const isPremium = (ids) => {
  const p = read().premium, now = Date.now(), nums = idsToNums(ids)
  return nums.some((n) => n in p && (p[n] === 0 || p[n] > now))
}
const premiumExpiry = (ids) => {
  const p = read().premium, nums = idsToNums(ids)
  const n = nums.find((x) => x in p)
  return n === undefined ? null : { num: n, exp: p[n] }
}

function addOwner(num) {
  const o = read(); if (allOwners().includes(num)) return false
  o.owners.push(num); write(o); return true
}
function delOwner(num) {
  const o = read(); const i = o.owners.map(digits).indexOf(num)
  if (i < 0) return false
  o.owners.splice(i, 1); write(o); return true
}
function addPremium(num, ms) { // ms = 0 permanente; si ya es premium, se suma duración
  const o = read(), now = Date.now(), cur = o.premium[num]
  if (!ms) o.premium[num] = 0
  else {
    const base = cur === 0 ? null : (cur && cur > now ? cur : now)
    o.premium[num] = base === null ? 0 : base + ms
  }
  write(o); return o.premium[num]
}
function delPremium(num) {
  const o = read(); if (!(num in o.premium)) return false
  delete o.premium[num]; write(o); return true
}
function listPremium() {
  const o = read(), now = Date.now()
  let dirty = false
  for (const [n, e] of Object.entries(o.premium)) if (e !== 0 && e <= now) { delete o.premium[n]; dirty = true }
  if (dirty) write(o)
  return Object.entries(o.premium)
}

// "30d" "12h" "2w" "1m"(=mes) "perm"; sin número = permanente
function parseDuration(s) {
  const m = /^(\d+)\s*(h|d|w|b|mo|bulan|j|jam|menit|min|hari|minggu|y|th|tahun)$/i.exec(String(s || '').trim())
  if (!m) return null
  const n = +m[1], u = m[2].toLowerCase()
  const H = 3600e3, D = 24 * H
  const map = { j: H, jam: H, h: D, hari: D, d: D, w: 7 * D, minggu: 7 * D, b: 30 * D, mo: 30 * D, bulan: 30 * D, y: 365 * D, th: 365 * D, tahun: 365 * D, min: 60e3, menit: 60e3 }
  return n * map[u]
}
function fmtExpiry(e) {
  if (e === 0) return 'Permanente'
  const left = e - Date.now()
  const d = Math.floor(left / 864e5), h = Math.floor((left % 864e5) / 36e5)
  const date = new Date(e).toLocaleString('es-ES', { timeZone: global.timezone || 'Asia/Jakarta' })
  return `${date} (restante ${d}d ${h}h)`
}

// Buscar número objetivo: respuesta > mención > número en argumentos. Devuelve { num, rest } (rest = argumentos restantes)
async function resolveTarget(sock, m, args) {
  let jid = m.quoted?.sender || m.contextInfo?.mentionedJid?.[0] || ''
  let rest = args.filter((a) => !/^@?\d{5,}$/.test(a) || false)
  if (!jid) {
    const a = args.find((x) => /^[+@]?\d[\d\s-]{6,}$/.test(x))
    if (a) { jid = digits(a) + '@s.whatsapp.net'; rest = args.filter((x) => x !== a) }
  } else rest = args.filter((x) => !x.startsWith('@'))
  if (!jid) return null
  let num = digits(jid.split('@')[0])
  // LID -> número real a través de los metadatos del grupo
  if (jid.endsWith('@lid') && m.isGroup) {
    try {
      const meta = await sock.groupMetadata(m.chat)
      const p = meta.participants.find((x) => x.id === jid || x.lid === jid)
      const pn = digits(String(p?.phoneNumber || '').split('@')[0])
      if (pn) num = pn
    } catch {}
  }
  return { num, rest, lid: jid.endsWith('@lid') && num === digits(jid.split('@')[0]) }
}

const _exports = {
  allOwners, baseOwners, isOwner, isPremium, premiumExpiry,
  addOwner, delOwner, addPremium, delPremium, listPremium, read,
  parseDuration, fmtExpiry, resolveTarget
}

export default _exports
export { _exports as 'module.exports' }
