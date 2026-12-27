// cr: Haimiya MD
/*
 * lib/security.js — ANTIBACKDOOR
 *  1. scan()      : pemindai statis kode proyek (eval, new Function, _compile, kode terenkripsi,
 *                   obfuscation, owner dimanipulasi, dll). Kode terenkripsi gaya RVO / votech DIBUKA
 *                   dulu lalu isinya ikut dipindai.
 *  2. integrity   : baseline hash semua file kode (database/security-baseline.json). Ada file
 *                   berubah / baru / hilang -> owner diberi peringatan.
 *  3. owner guard : daftar owner tambahan (database/access.json) dikunci. Perubahan di luar
 *                   .addowner / .delowner (mis. disisipi nomor asing) otomatis dikembalikan + alert.
 *  Semua pengaturan di database/security.json: { on, interval }.
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'

const ROOT = path.join(__dirname, '..')
const DB = path.join(ROOT, 'database')
const BASELINE = path.join(DB, 'security-baseline.json')
const SETTINGS = path.join(DB, 'security.json')
const SKIP_DIRS = new Set(['node_modules', 'session', 'database', 'tmp', 'temp', '.git', 'assets', 'test'])
const CODE_EXT = new Set(['.js', '.cjs', '.mjs'])

function readJson(f, d) { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return d } }
function writeJson(f, o) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(o, null, 2)); fs.renameSync(f + '.tmp', f) }
const settings = () => ({ on: true, interval: 300, ...readJson(SETTINGS, {}) })
const setSettings = (p) => { const s = { ...settings(), ...p }; writeJson(SETTINGS, s); return s }

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(path.join(dir, e.name), out) }
    else if (CODE_EXT.has(path.extname(e.name))) out.push(path.join(dir, e.name))
  }
  return out
}
const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/')
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex')

// ── 1. Pemindai statis ─────────────────────────────────────────────────────
const RULES = [
  { sev: 'HIGH', id: 'eval',        re: /(^|[^\w.$])eval\s*\(/,                          msg: 'eval() — menjalankan teks sebagai kode' },
  { sev: 'HIGH', id: 'new-function', re: /new\s+Function\s*\(/,                          msg: 'new Function() — menjalankan teks sebagai kode' },
  { sev: 'HIGH', id: 'compile',     re: /\._compile\s*\(/,                               msg: '_compile() — kode dibangun/dijalankan saat runtime' },
  { sev: 'HIGH', id: 'remote-require', re: /require\(\s*[`'"]https?:/,                   msg: 'require() dari URL' },
  { sev: 'HIGH', id: 'owner-tamper', re: /global\.owner\s*(=[^=]|\.push|\.unshift|\.splice)/, msg: 'global.owner diubah lewat kode' },
  { sev: 'MED',  id: 'vm',          re: /require\(\s*['"](node:)?vm['"]\s*\)|\bvm\.run\w*\(/, msg: 'modul vm (eksekusi kode dinamis)' },
  { sev: 'MED',  id: 'shell-exec',  re: /(^|[^.\w$])(exec|execSync)\s*\(|shell\s*:\s*true/,       msg: 'exec/shell — rawan command injection kalau ada input user' },
  { sev: 'MED',  id: 'obf-hex',     re: /_0x[a-f0-9]{4,}|(\\x[0-9a-f]{2}){10,}/i,        msg: 'pola obfuscation (_0x… / \\x…)' },
  { sev: 'MED',  id: 'b64-exec',    re: /(eval|Function|_compile)\s*\(\s*(Buffer\.from|atob)\(/, msg: 'base64 langsung dieksekusi' },
  { sev: 'LOW',  id: 'long-blob',   re: /[A-Za-z0-9+/=]{1500,}/,                         msg: 'blob base64 panjang tertanam di kode' }
]
// pola kode terenkripsi
const ENC_RVO = /require\(['"]\.\.\/rvo-loader(?:\.js)?['"]\)\.run\(module,\s*__filename,\s*'([^']+)'\)/
const ENC_INLINE = /createDecipheriv\('aes-256-gcm',_k,Buffer\.from\('([^']+)','base64'\)\);_d\.setAuthTag\(Buffer\.from\('([^']+)','base64'\)\);const _s=Buffer\.concat\(\[_d\.update\(Buffer\.from\('([^']+)','base64'\)\)/
const ENC_KEY = /Buffer\.from\(\[([\d,]+)\]\.map\(\(b,i\)=>b\^\(\(i\*37\+11\)&255\)\)\)/

function tryDecrypt(src) {
  try {
    let m = src.match(ENC_RVO)
    if (m) {
      const key = Buffer.from(fs.readFileSync(path.join(__dirname, '.rvo.key'), 'utf8').trim(), 'base64')
      const b = Buffer.from(m[1], 'base64')
      const d = crypto.createDecipheriv('aes-256-gcm', key, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28))
      return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')
    }
    m = src.match(ENC_INLINE); const k = src.match(ENC_KEY)
    if (m && k) {
      const key = Buffer.from(JSON.parse('[' + k[1] + ']').map((x, i) => x ^ ((i * 37 + 11) & 255)))
      const d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(m[1], 'base64')); d.setAuthTag(Buffer.from(m[2], 'base64'))
      return Buffer.concat([d.update(Buffer.from(m[3], 'base64')), d.final()]).toString('utf8')
    }
  } catch {}
  return null
}

// file yang sudah diaudit manual & isinya terbukti bukan backdoor (jangan dilaporkan LOW/blob)
const BLOB_OK = new Set(['lib/canvas/kataTimothy.js'])

function scanText(src, file, { decrypted = false } = {}) {
  const out = []
  const lines = src.split(/\r?\n/)
  lines.forEach((line, i) => {
    const t = line.trim()
    if (!t || t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return
    if (/^\s*(async\s+)?function\s+exec\b/.test(line)) return
    for (const r of RULES) {
      if (r.id === 'compile' && file === 'lib/rvo-loader.js') continue // loader RVO resmi (kuncinya lokal, isinya dipindai)
      if (r.id === 'owner-tamper' && file === 'settings.js') continue // tempat sah mengisi owner
      if (r.id === 'long-blob' && (BLOB_OK.has(file) || /^[A-Za-z0-9+/=]{1500,}$/.test(t) && file.startsWith('lib/rich-rvo/'))) continue
      if (r.re.test(line)) out.push({ sev: r.sev, id: r.id, file, line: i + 1, msg: r.msg + (decrypted ? ' (di dalam kode terenkripsi)' : ''), sample: t.slice(0, 90) })
    }
  })
  return out
}

function scan() {
  const findings = []
  const files = walk(ROOT)
  const encrypted = []
  for (const f of files) {
    const file = rel(f)
    if (file === 'lib/security.js' || file === 'plugins/owner/antibackdoor.js') continue // berisi pola yang dicari
    let src
    try { src = fs.readFileSync(f, 'utf8') } catch { continue }
    const dec = tryDecrypt(src)
    if (dec !== null) {
      const inner = scanText(dec, file, { decrypted: true }).filter((x) => x.sev !== 'LOW')
      encrypted.push({ file, bytes: dec.length, issues: inner.length })
      findings.push(...inner)
      findings.push({ sev: inner.length ? 'HIGH' : 'INFO', id: 'encrypted', file, line: 1,
        msg: inner.length ? 'kode terenkripsi MENGANDUNG pola berbahaya' : 'kode terenkripsi — isi dibuka & dipindai: bersih', sample: '' })
      continue
    }
    findings.push(...scanText(src, file))
    if (/createDecipheriv/.test(src) && /_compile|eval\(|new\s+Function/.test(src) && !/rvo-loader\.js$/.test(file))
      findings.push({ sev: 'HIGH', id: 'encrypted-unknown', file, line: 1, msg: 'dekripsi + eksekusi kode dengan format yang tidak dikenali (tidak bisa diaudit)', sample: '' })
  }
  // owner tambahan di access.json: tampilkan semua untuk diperiksa manual
  try {
    const owners = (readJson(path.join(DB, 'access.json'), {}).owners || [])
    if (owners.length) findings.push({ sev: 'INFO', id: 'owners', file: 'database/access.json', line: 1, msg: 'owner tambahan: ' + owners.join(', '), sample: '' })
  } catch {}
  const order = { HIGH: 0, MED: 1, LOW: 2, INFO: 3 }
  findings.sort((a, b) => order[a.sev] - order[b.sev] || a.file.localeCompare(b.file))
  return { files: files.length, findings, encrypted }
}

// ── 2. Integritas file ─────────────────────────────────────────────────────
const hashCache = new Map() // file -> { mtimeMs, size, hash }
function snapshot() {
  const out = {}
  for (const f of walk(ROOT)) {
    try {
      const st = fs.statSync(f); const c = hashCache.get(f)
      if (c && c.mtimeMs === st.mtimeMs && c.size === st.size) { out[rel(f)] = c.hash; continue }
      const h = sha(fs.readFileSync(f)); hashCache.set(f, { mtimeMs: st.mtimeMs, size: st.size, hash: h }); out[rel(f)] = h
    } catch {}
  }
  return out
}
function saveBaseline() {
  const owners = (readJson(path.join(DB, 'access.json'), {}).owners || []).map(String)
  const b = { at: new Date().toISOString(), files: snapshot(), owners }
  writeJson(BASELINE, b); ownerSnap = owners
  return b
}
function diff() {
  const b = readJson(BASELINE, null)
  if (!b) return null
  const now = snapshot(); const changed = [], added = [], removed = []
  for (const [f, h] of Object.entries(now)) { if (!(f in b.files)) added.push(f); else if (b.files[f] !== h) changed.push(f) }
  for (const f of Object.keys(b.files)) if (!(f in now)) removed.push(f)
  return { at: b.at, changed, added, removed, clean: !changed.length && !added.length && !removed.length }
}

// ── 3. Penjaga owner + pemantau berkala ────────────────────────────────────
let ownerSnap = null
let timers = []
let lastAlert = ''

function ownerJids() { return [].concat(global.owner || []).map((n) => String(n).replace(/\D/g, '')).filter(Boolean).map((n) => n + '@s.whatsapp.net') }
async function alert(sock, text) {
  console.error('[antibackdoor]', text.replace(/\n/g, ' | '))
  for (const jid of ownerJids().slice(0, 2)) await sock?.sendMessage?.(jid, { text }).catch(() => {})
}

function guardOwners(sock) {
  const access = require('./access')
  if (ownerSnap === null) ownerSnap = (access.read().owners || []).map(String)
  if (access.__guarded) return
  access.__guarded = true
  for (const fn of ['addOwner', 'delOwner']) { // perubahan sah lewat command -> perbarui snapshot
    const orig = access[fn]
    if (typeof orig !== 'function') continue
    access[fn] = function (...a) { const r = orig.apply(this, a); ownerSnap = (access.read().owners || []).map(String); return r }
  }
  const tick = () => {
    try {
      const cur = (access.read().owners || []).map(String)
      if (JSON.stringify([...cur].sort()) === JSON.stringify([...ownerSnap].sort())) return
      const extra = cur.filter((n) => !ownerSnap.includes(n))
      const o = access.read(); o.owners = [...ownerSnap]
      fs.writeFileSync(path.join(DB, 'access.json'), JSON.stringify(o, null, 2))
      alert(sock, `🚨 *ANTIBACKDOOR*\nDaftar owner tambahan diubah di luar perintah .addowner/.delowner dan sudah DIKEMBALIKAN.${extra.length ? '\nNomor yang disisipkan: ' + extra.join(', ') : ''}\nPeriksa file/plugin yang menulis database/access.json.`)
    } catch (e) { console.error('[antibackdoor:owner]', e.message) }
  }
  timers.push(setInterval(tick, 15000))
}

function startMonitor(sock) {
  const s = settings()
  if (!s.on) return
  const check = async () => {
    try {
      const d = diff()
      if (!d || d.clean) return
      const sig = JSON.stringify([d.changed, d.added, d.removed])
      if (sig === lastAlert) return
      lastAlert = sig
      const f = (a) => a.slice(0, 8).map((x) => '• ' + x).join('\n') + (a.length > 8 ? `\n… +${a.length - 8}` : '')
      await alert(sock, ['🚨 *ANTIBACKDOOR* — kode proyek berubah dari baseline', d.changed.length ? `\nBerubah (${d.changed.length}):\n${f(d.changed)}` : '', d.added.length ? `\nBaru (${d.added.length}):\n${f(d.added)}` : '', d.removed.length ? `\nHilang (${d.removed.length}):\n${f(d.removed)}` : '', '\nKalau perubahan ini dari kamu: .antibackdoor baseline\nKalau bukan: .antibackdoor scan'].filter(Boolean).join('\n'))
    } catch (e) { console.error('[antibackdoor:check]', e.message) }
  }
  timers.push(setInterval(check, Math.max(60, s.interval) * 1000))
  setTimeout(check, 20000).unref?.()
}

// dipanggil dari index.js setiap socket baru (idempotent)
function install(sock) {
  for (const t of timers) clearInterval(t)
  timers = []
  try {
    if (!fs.existsSync(BASELINE)) { saveBaseline(); console.log('[antibackdoor] baseline pertama dibuat (anggap kode saat ini terpercaya)') }
    else ownerSnap = readJson(BASELINE, {}).owners || ownerSnap
    guardOwners(sock)
    startMonitor(sock)
    const r = scan(); const high = r.findings.filter((x) => x.sev === 'HIGH').length
    console.log(`[antibackdoor] aktif — ${r.files} file dipindai, ${high} temuan HIGH`)
    if (high) alert(sock, `🚨 *ANTIBACKDOOR*\nPemindaian awal menemukan ${high} temuan HIGH. Ketik .antibackdoor scan untuk detail.`)
  } catch (e) { console.error('[antibackdoor:install]', e.message) }
  for (const t of timers) t.unref?.()
}

const _exports = { scan, diff, saveBaseline, install, settings, setSettings }

export default _exports
export { _exports as 'module.exports' }
