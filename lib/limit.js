// Límite diario por usuario (se reinicia cada cambio de día, zona horaria global.timezone). Owner y premium: sin límite.
// Límite diario: settings.js -> global.limitHarian (por defecto 10), se puede cambiar por chat: .set limitHarian 10
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import config from './config.js'
import _m38 from './util.js'
const { digits } = _m38
const FILE = path.join(__dirname, '..', 'database', 'limit.json')

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: global.timezone || 'Asia/Jakarta' }).format(new Date()) // YYYY-MM-DD
function read() { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { return {} } }
function write(o) { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(o, null, 2)) }

const key = (ids) => digits(String(ids[0]).split('@')[0]) // usar el id principal del remitente
const max = () => { const n = parseInt(config.get('limitHarian'), 10); return Number.isFinite(n) && n >= 0 ? n : 10 }

function used(ids) {
  const u = read()[key(ids)]
  return u && u.date === today() ? u.count : 0
}
// true = límite AGOTADO (rechazar)
function isExhausted(ids, unlimited) { return !unlimited && used(ids) >= max() }
function add(ids, unlimited) {
  if (unlimited) return
  const o = read(), k = key(ids), d = today()
  o[k] = o[k] && o[k].date === d ? { date: d, count: o[k].count + 1 } : { date: d, count: 1 }
  write(o)
}
function refund(ids, unlimited) { // devolver 1 de límite si el proceso falló
  if (unlimited) return
  const o = read(), k = key(ids)
  if (o[k] && o[k].date === today() && o[k].count > 0) { o[k].count--; write(o) }
}
const status = (ids, unlimited) => unlimited
  ? { unlimited: true, used: 0, max: Infinity, left: Infinity }
  : { unlimited: false, used: used(ids), max: max(), left: Math.max(0, max() - used(ids)) }

const _exports = { isExhausted, add, refund, status, max }

export default _exports
export { _exports as 'module.exports' }
