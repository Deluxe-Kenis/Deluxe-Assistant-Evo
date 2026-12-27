// Data & penegakan tambahan grup (port dari Haimiya MD): hukum, pemantau aktivitas, jadwal buka/tutup, giveaway.
// Disimpan di database/groupextras.json:
//   { hukum: { '<grup>': { '628..': { by, at } } },
//     activity: { '<grup>': { since: <ms>, seen: { '628..': <ms> } } },
//     jadwal: { '<grup>': { openTime, closeTime, openMessage, closeMessage, lastOpen, lastClose } },
//     giveaway: { '<grup>': { prize, until, winners, users: { '628..': { jid, name } }, by, done } } }
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import access from '../access.js'

const FILE = path.join(__dirname, '..', '..', 'database', 'groupextras.json')
let db = null
let timer = null

function load() {
  if (db) return db
  try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { db = {} }
  if (!db || typeof db !== 'object') db = {}
  for (const k of ['hukum', 'activity', 'jadwal', 'giveaway']) if (!db[k] || typeof db[k] !== 'object') db[k] = {}
  return db
}
function flush() {
  if (!db) return
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true })
    fs.writeFileSync(FILE + '.tmp', JSON.stringify(db))
    fs.renameSync(FILE + '.tmp', FILE)
  } catch (e) { console.error('[groupextras] gagal simpan:', e.message) }
}
function save() { if (timer) return; timer = setTimeout(() => { timer = null; flush() }, 3000); timer.unref?.() }
process.on('exit', () => { try { flush() } catch {} })

const num = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '')
const idsOf = (m) => [m.sender, ...(m.altIds || []), m.key?.participant].filter(Boolean).map(num).filter(Boolean)

// ── hukum: semua pesan user dihapus bot ──
const hukumOf = (chat) => (load().hukum[chat] ||= {})
function addHukum(chat, n, by) { const h = hukumOf(chat); if (h[n]) return false; h[n] = { by, at: Date.now() }; save(); return true }
function removeHukum(chat, n) { const h = hukumOf(chat); if (!h[n]) return false; delete h[n]; save(); return true }
const listHukum = (chat) => Object.keys(hukumOf(chat))
function isHukum(chat, ids) { const h = load().hukum[chat]; return !!h && ids.some((n) => h[n]) }

// ── aktivitas: kapan terakhir member kirim pesan ──
function activityOf(chat) { return (load().activity[chat] ||= { since: Date.now(), seen: {} }) }
function track(m) {
  if (!m.isGroup || m.fromMe) return
  const a = activityOf(m.chat), now = Date.now()
  const ids = idsOf(m)
  for (const n of ids) a.seen[n] = now
  if (ids[0]) { a.count ||= {}; a.count[ids[0]] = (a.count[ids[0]] || 0) + 1 } // dipakai .topchat
  save()
}
const getActivity = (chat) => activityOf(chat)

// ── dipanggil handler.js untuk SETIAP pesan grup; true = pesan dihapus ──
async function enforce(sock, m) {
  if (!m.isGroup || m.fromMe) return false
  track(m)
  const h = load().hukum[m.chat]
  if (!h || !Object.keys(h).length) return false
  const ids = idsOf(m)
  if (!isHukum(m.chat, ids)) return false
  if (access.isOwner([m.sender, ...(m.altIds || [])])) return false
  try { await sock.sendMessage(m.chat, { delete: m.key }); return true } catch { return false }
}

// ── jadwal buka/tutup grup ──
const jadwalOf = (chat) => load().jadwal[chat]
function setJadwal(chat, patch) { const j = (load().jadwal[chat] ||= {}); Object.assign(j, patch); save(); return j }
function resetJadwal(chat) { if (!load().jadwal[chat]) return false; delete load().jadwal[chat]; save(); return true }

function nowWib() {
  const tz = global.timezone || 'Asia/Jakarta'
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date()).map((x) => [x.type, x.value]))
  return { date: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour}:${p.minute}` }
}

let queue = Promise.resolve()
async function tickJadwal(sock) {
  const j = load().jadwal
  const { date, hm } = nowWib()
  for (const [chat, g] of Object.entries(j)) {
    for (const [kind, field, last, setting, title] of [
      ['close', 'closeTime', 'lastClose', 'announcement', 'GRUPO CERRADO'],
      ['open', 'openTime', 'lastOpen', 'not_announcement', 'GRUPO ABIERTO']
    ]) {
      if (g[field] !== hm || g[last] === date) continue
      g[last] = date; save()
      const custom = g[kind === 'close' ? 'closeMessage' : 'openMessage']
      queue = queue.then(async () => {
        try {
          await sock.groupSettingUpdate(chat, setting)
          const body = custom ? `📢 *INFORMACIÓN DEL GRUPO*\n\n${custom}\n\n🕒 ${hm} WIB` : `${kind === 'close' ? '🔒' : '🔓'} *${title}*\n\nModo: ${kind === 'close' ? 'Solo administradores' : 'Todos los miembros'}\n🕒 ${hm} WIB`
          await sock.sendMessage(chat, { text: body })
        } catch (e) { console.error('[jadwalgc]', chat, e.message) }
        await new Promise((r) => setTimeout(r, 3000))
      })
    }
  }
}

// ── giveaway ──
const giveawayOf = (chat) => load().giveaway[chat]
function setGiveaway(chat, g) { load().giveaway[chat] = g; save() }

async function finishGiveaway(sock, chat) {
  const g = giveawayOf(chat)
  if (!g || g.done) return
  g.done = true
  const pool = Object.keys(g.users)
  for (let i = pool.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [pool[i], pool[k]] = [pool[k], pool[i]] }
  const winners = pool.slice(0, g.winners)
  g.result = winners
  save()
  const text = winners.length
    ? `🎉 *GIVEAWAY SELESAI*\n🎁 Hadiah: ${g.prize}\n👥 Peserta: ${pool.length}\n\n🏆 Pemenang:\n${winners.map((w, i) => `${i + 1}. @${w}`).join('\n')}\n\nSelamat! Hubungi admin untuk klaim hadiah.`
    : `😢 *GIVEAWAY SELESAI*\nHadiah: ${g.prize}\nTidak ada peserta, tidak ada pemenang.`
  await sock.sendMessage(chat, { text, mentions: winners.map((w) => g.users[w].jid) }).catch(() => null)
}
async function tickGiveaway(sock) {
  for (const [chat, g] of Object.entries(load().giveaway)) if (g && !g.done && Date.now() >= g.until) await finishGiveaway(sock, chat)
}

// satu interval global; dipanggil dari init(sock) plugin (idempotent, selalu pakai socket terbaru)
let interval = null
function startScheduler() {
  global.__groupExtrasSock = global.mainSock
  if (interval) return
  interval = setInterval(() => {
    const sock = global.mainSock
    if (!sock || sock.platform === 'telegram') return
    tickJadwal(sock).catch((e) => console.error('[jadwalgc:tick]', e.message))
    tickGiveaway(sock).catch((e) => console.error('[giveaway:tick]', e.message))
  }, 20000)
  interval.unref?.()
}

function parseDuration(s) {
  const m = String(s || '').trim().match(/^(\d+)\s*(s|m|h|d)$/i)
  if (!m) return 0
  return Number(m[1]) * { s: 1e3, m: 6e4, h: 36e5, d: 864e5 }[m[2].toLowerCase()]
}
function formatDuration(ms) {
  const s = Math.max(0, Math.round(ms / 1000))
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), mi = Math.floor((s % 3600) / 60), se = s % 60
  return [d && d + ' días', h && h + ' horas', mi && mi + ' minutos', !d && !h && se && se + ' segundos'].filter(Boolean).join(' ') || '0 segundos'
}

const _exports = { _tickJadwal: tickJadwal, num, idsOf, enforce, track, getActivity, addHukum, removeHukum, listHukum, isHukum, jadwalOf, setJadwal, resetJadwal, nowWib, giveawayOf, setGiveaway, finishGiveaway, startScheduler, parseDuration, formatDuration, save }

export default _exports
export { _exports as 'module.exports' }
