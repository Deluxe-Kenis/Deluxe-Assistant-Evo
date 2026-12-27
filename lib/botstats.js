// Statistik bot (port dari Haimiya MD: .status & .topcmd)
//  - record(command, sender, name): hitung command yang dijalankan -> database/cmdstats.json (dipakai .topcmd), dipanggil handler.js
//  - install(sock): bungkus sock.sendMessage / relayMessage untuk menghitung pesan keluar (dipakai .status), dipasang di index.js
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'

const FILE = path.join(__dirname, '..', 'database', 'cmdstats.json')
const HOUR = 3_600_000
const MAX_SAMPLES = 6000

// ── statistik command ──
let db = null
let timer = null
const wibDay = (t = Date.now()) => new Date(t + 7 * 36e5).toISOString().slice(0, 10)
const userKey = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '')

function load() {
  if (db) return db
  try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { db = null }
  if (!db || typeof db !== 'object') db = {}
  db.since ||= Date.now(); db.total ||= 0
  for (const k of ['cmd', 'users', 'days']) if (!db[k] || typeof db[k] !== 'object') db[k] = {}
  return db
}
function flush() {
  if (!db) return
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true })
    fs.writeFileSync(FILE + '.tmp', JSON.stringify(db))
    fs.renameSync(FILE + '.tmp', FILE)
  } catch (e) { console.error('[cmdstats] gagal simpan:', e.message) }
}
function save() { if (timer) return; timer = setTimeout(() => { timer = null; flush() }, 5000); timer.unref?.() }
process.on('exit', () => { try { flush() } catch {} })

function record(command, sender, name = '') {
  command = String(command || '').toLowerCase()
  if (!command) return
  const s = load()
  s.total++
  s.cmd[command] = (s.cmd[command] || 0) + 1
  const k = userKey(sender)
  if (k) { const u = (s.users[k] ||= { n: 0, name: '' }); u.n++; if (name) u.name = String(name).slice(0, 40) }
  const d = wibDay()
  s.days[d] = (s.days[d] || 0) + 1
  const days = Object.keys(s.days)
  if (days.length > 30) for (const x of days.sort().slice(0, days.length - 30)) delete s.days[x]
  save()
}

function getStats() {
  const s = load()
  const top = (obj, pick) => Object.entries(obj || {}).map(pick).sort((a, b) => b[1] - a[1])
  return {
    since: s.since, total: s.total || 0, today: s.days[wibDay()] || 0,
    commands: top(s.cmd, ([k, v]) => [k, v]),
    users: top(s.users, ([k, v]) => [v.name || `+${k}`, v.n])
  }
}
function resetStats() { db = { since: Date.now(), total: 0, cmd: {}, users: {}, days: {} }; flush() }

// ── statistik pesan keluar ──
const S = (global.__botStatus ||= { since: Date.now(), total: 0, light: 0, failed: 0, samples: [], lastError: null, reconnects: 0 })

function track(jid, ms, ok, light) {
  if (!ok) { S.failed++; return }
  if (light) { S.light++; return }
  S.total++
  S.samples.push({ t: Date.now(), jid, ms })
  if (S.samples.length > MAX_SAMPLES) S.samples.splice(0, S.samples.length - MAX_SAMPLES)
}

function install(sock) {
  if (!sock || sock.__botStats || typeof sock.sendMessage !== 'function') return sock
  sock.__botStats = true
  S.reconnects++
  const self = () => userKey(sock.user && sock.user.id)
  const isLight = (jid, content) => userKey(jid) === self() || jid === 'status@broadcast' || !!(content && (content.edit || content.delete || content.react))
  const wrap = (name, contentOf) => {
    const orig = sock[name]
    if (typeof orig !== 'function') return
    sock[name] = async function (jid, ...rest) {
      const t0 = Date.now()
      const light = isLight(jid, contentOf(rest))
      try {
        const res = await orig.call(this, jid, ...rest)
        track(jid, Date.now() - t0, true, light)
        return res
      } catch (e) {
        S.lastError = { t: Date.now(), msg: String((e && e.message) || e).slice(0, 80) }
        track(jid, Date.now() - t0, false, light)
        throw e
      }
    }
  }
  wrap('sendMessage', (rest) => rest[0])
  wrap('relayMessage', () => null) // tombol interaktif (lib/flowbtn.js) lewat relayMessage
  return sock
}

function outgoing() {
  const now = Date.now()
  while (S.samples.length && now - S.samples[0].t > HOUR) S.samples.shift()
  const count = (ms) => { let n = 0; for (let i = S.samples.length - 1; i >= 0 && now - S.samples[i].t <= ms; i--) n++; return n }
  const perChat = new Map()
  for (let i = S.samples.length - 1; i >= 0 && now - S.samples[i].t <= 60_000; i--) perChat.set(S.samples[i].jid, (perChat.get(S.samples[i].jid) || 0) + 1)
  const last = S.samples.slice(-20)
  return {
    m1: count(60_000), m5: count(300_000), m60: S.samples.length,
    busiest: Math.max(0, ...perChat.values()),
    avgMs: last.length ? Math.round(last.reduce((a, b) => a + b.ms, 0) / last.length) : 0,
    lastAt: S.samples.length ? S.samples[S.samples.length - 1].t : 0,
    total: S.total, light: S.light, failed: S.failed, lastError: S.lastError, reconnects: S.reconnects
  }
}

const _exports = { record, getStats, resetStats, install, outgoing }

export default _exports
export { _exports as 'module.exports' }
