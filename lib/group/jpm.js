// Inti JPM (jasa pesan massal ke grup) & pushkontak. Port gaya Haimiya MD.
// Data: database/jpm.json
//   { delayJpm, delayJpmTag, delayPush, blacklist:[jid grup], blAuto:[jid grup],
//     auto: { on, interval(ms), text, tag } }
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'

const FILE = path.join(__dirname, '..', '..', 'database', 'jpm.json')
const DEFAULTS = { delayJpm: 3000, delayJpmTag: 3000, delayPush: 2000, blacklist: [], blAuto: [] }
const MIN_DELAY = 1000
let db = null

function load() {
  if (db) return db
  try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { db = {} }
  if (!db || typeof db !== 'object') db = {}
  return db
}
function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.writeFileSync(FILE + '.tmp', JSON.stringify(db, null, 2))
  fs.renameSync(FILE + '.tmp', FILE)
}
const cfg = () => ({ ...DEFAULTS, ...load() })
function setCfg(key, value) { load(); db[key] = value; save() }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const num = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '')

// Status job: satu proses massal pada satu waktu (jpm / push / auto)
const state = (global.__rezeJpm = global.__rezeJpm || { running: null, stop: false, timer: null })
const isBusy = () => !!state.running
function begin(name) { if (state.running) return false; state.running = name; state.stop = false; return true }
function end() { state.running = null; state.stop = false }
function requestStop() { if (!state.running) return false; state.stop = true; return true }

async function groups(sock, { auto = false } = {}) {
  const all = await sock.groupFetchAllParticipating()
  const c = cfg()
  const skip = new Set([...c.blacklist, ...(auto ? c.blAuto : [])])
  return Object.values(all).filter((g) => !skip.has(g.id))
}

// Kirim ke banyak target dengan jeda. send(target) -> Promise. Berhenti kalau stop diminta.
async function loop(targets, delay, send) {
  let ok = 0, fail = 0, done = 0
  for (const t of targets) {
    if (state.stop) break
    try { await send(t); ok++ } catch (e) { fail++; console.error('[jpm]', e?.message || e) }
    done++
    await sleep(Math.max(delay, MIN_DELAY))
  }
  return { ok, fail, done, total: targets.length, stopped: state.stop }
}

// ── media (kirim/reply foto, video, dokumen, audio) ──
const KIND = { imageMessage: 'image', videoMessage: 'video', audioMessage: 'audio', documentMessage: 'document' }
function findNode(obj, key, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 6) return null
  if (obj[key] && typeof obj[key] === 'object') return obj[key]
  for (const v of Object.values(obj)) { const r = findNode(v, key, depth + 1); if (r) return r }
  return null
}
async function getMedia(m, kinds = ['image', 'video', 'document', 'audio']) {
  let holder = null, type = null, raw = null
  if (KIND[m.type]) { holder = m; type = m.type; raw = m.msg?.message }
  else if (m.quoted && KIND[m.quoted.type]) { holder = m.quoted; type = m.quoted.type; raw = m.quoted.message }
  if (!holder || !kinds.includes(KIND[type])) return null
  const node = findNode(raw, type) || {}
  const buffer = await holder.download()
  if (!buffer || !buffer.length) return null
  return { kind: KIND[type], buffer, mime: node.mimetype || '', fileName: node.fileName || 'file', ptt: !!node.ptt, caption: node.caption || '' }
}
function mediaContent(media, caption = '', mentions) {
  const c = { [media.kind]: media.buffer }
  if (caption && media.kind !== 'audio') c.caption = caption
  if (media.kind !== 'image' && media.mime) c.mimetype = media.mime
  if (media.kind === 'audio') c.ptt = media.ptt
  if (media.kind === 'document') c.fileName = media.fileName
  if (mentions) c.mentions = mentions
  return c
}

// ── anggota grup -> JID nomor (untuk pushkontak). LID dicoba diterjemahkan lewat phoneNumber/jid ──
function memberJids(meta, exclude = [], opts = {}) {
  const ex = new Set(exclude.filter(Boolean).map(num))
  const out = new Set()
  let skipped = 0
  for (const p of meta.participants || []) {
    if (opts.skipAdmin && p.admin) continue // admin/superadmin dilewati
    let jid = null
    if (p.phoneNumber) jid = String(p.phoneNumber).includes('@') ? p.phoneNumber : p.phoneNumber + '@s.whatsapp.net'
    else if (p.jid && String(p.jid).endsWith('@s.whatsapp.net')) jid = p.jid
    else if (String(p.id || '').endsWith('@s.whatsapp.net')) jid = p.id
    if (!jid) { skipped++; continue }
    if (ex.has(num(jid))) continue
    out.add(jid.split(':')[0].replace(/@.*/, '') + '@s.whatsapp.net')
  }
  return { jids: [...out], skipped }
}

// ── VCF: file kontak berisi nomor member yang dituju (gaya reze: FN 'WA[xx] nomor') ──
const rand2 = () => Array.from({ length: 2 }, () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[Math.floor(Math.random() * 36)]).join('')
const buildVcf = (jids) => jids.map((j) => `BEGIN:VCARD\nVERSION:3.0\nFN:WA[${rand2()}] ${num(j)}\nTEL;type=CELL;type=VOICE;waid=${num(j)}:+${num(j)}\nEND:VCARD`).join('\n')
async function sendVcf(sock, to, jids, groupName) {
  if (!jids.length) return
  const name = String(groupName || 'Grup').replace(/[^\w\- ]/g, '').trim() || 'Grup'
  await sock.sendMessage(to, { document: Buffer.from(buildVcf(jids)), mimetype: 'text/vcard', fileName: `Kontak_${name}_${jids.length}.vcf`, caption: `📇 *AUTO-SAVE KONTAK*\n• Total : ${jids.length} kontak\n• Grup  : ${groupName || '-'}\n\nImport file ini ke HP untuk menyimpan semua kontak.` })
}

// pengaturan pushkontak (disimpan di database/jpm.json)
const pushOpts = () => { const c = cfg(); return { autoVcf: c.pushAutoVcf !== false, vcfTarget: c.pushVcfTarget === 'group' ? 'group' : 'private', skipAdmin: c.pushSkipAdmin === true, delay: c.delayPush } }

const parseInterval = (raw) => {
  const mt = String(raw || '').toLowerCase().match(/^(\d+(?:\.\d+)?)(ms|s|m|h)?$/)
  return mt ? Math.round(parseFloat(mt[1]) * { ms: 1, s: 1e3, m: 6e4, h: 36e5 }[mt[2] || 'm']) : null // tanpa satuan = menit
}
const fmtMs = (ms) => (ms >= 3600e3 ? `${+(ms / 3600e3).toFixed(2)} jam` : ms >= 60e3 ? `${+(ms / 60e3).toFixed(2)} menit` : `${+(ms / 1e3).toFixed(1)} detik`)

const _exports = { cfg, setCfg, groups, loop, begin, end, requestStop, isBusy, state, getMedia, mediaContent, memberJids, buildVcf, sendVcf, pushOpts, sleep, num, parseInterval, fmtMs, MIN_DELAY }

export default _exports
export { _exports as 'module.exports' }
