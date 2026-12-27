// Moderasi grup & ban global (port gaya Haimiya MD): antitoxic, antispam, mute, ban.
// Data di database/moderation.json:
//   { groups: { '<jid>': { antitoxic:{on,action,limit}, antispam:{on,action,max,window}, mute:['628..'], absen:{...} } },
//     banned: ['628..'], toxic: ['kata', ...] }
// enforce(sock, m) dipanggil handler.js untuk SETIAP pesan grup; true = pesan sudah ditangani (dihapus).
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import access from '../access.js'

const FILE = path.join(__dirname, '..', '..', 'database', 'moderation.json')
const DEFAULT_TOXIC = ['anjing', 'anjg', 'bangsat', 'bgst', 'kontol', 'memek', 'pepek', 'ngentot', 'goblok', 'tolol', 'bajingan', 'jancok', 'jancuk', 'babi', 'asu', 'tai', 'keparat', 'brengsek', 'bego', 'idiot', 'pantek', 'kampret', 'sialan', 'bacot']
let db = null

function load() {
  if (db) return db
  try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { db = {} }
  if (!db || typeof db !== 'object') db = {}
  db.groups = db.groups || {}
  db.banned = Array.isArray(db.banned) ? db.banned : []
  db.toxic = Array.isArray(db.toxic) ? db.toxic : DEFAULT_TOXIC.slice()
  return db
}
function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.writeFileSync(FILE + '.tmp', JSON.stringify(db, null, 2))
  fs.renameSync(FILE + '.tmp', FILE)
}

const num = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '')
const isAdminRole = (p) => p?.admin === 'admin' || p?.admin === 'superadmin'
const idsOf = (p) => [p.id, p.lid, p.jid, p.phoneNumber].filter(Boolean).map(num)
const findParticipant = (meta, wanted) => {
  const w = new Set(wanted.filter(Boolean).map(num))
  return (meta.participants || []).find((p) => idsOf(p).some((x) => w.has(x)))
}

// ── data grup ──
const DEFAULTS = {
  antitoxic: { on: false, action: 'delete', limit: 3 },
  antispam: { on: false, action: 'delete', max: 7, window: 8 }
}
function getFeature(group, feature) {
  return { ...(DEFAULTS[feature] || {}), ...(((load().groups[group] || {})[feature]) || {}) }
}
function setFeature(group, feature, patch) {
  const d = load()
  d.groups[group] = d.groups[group] || {}
  d.groups[group][feature] = { ...getFeature(group, feature), ...patch }
  save()
  return d.groups[group][feature]
}
const getMuted = (group) => ((load().groups[group] || {}).mute || []).slice()
function setMuted(group, list) {
  const d = load()
  d.groups[group] = d.groups[group] || {}
  d.groups[group].mute = [...new Set(list)]
  save()
}
function getRaw(group, key, def) { const v = (load().groups[group] || {})[key]; return v === undefined ? def : v }
function setRaw(group, key, value) {
  const d = load()
  d.groups[group] = d.groups[group] || {}
  d.groups[group][key] = value
  save()
}

// ── ban global ──
const getBanned = () => load().banned.slice()
const isBanned = (ids) => { const b = load().banned; return b.length > 0 && ids.filter(Boolean).map(num).some((n) => n && b.includes(n)) }
function ban(n) { const d = load(); if (d.banned.includes(n)) return false; d.banned.push(n); save(); return true }
function unban(n) { const d = load(); const i = d.banned.indexOf(n); if (i < 0) return false; d.banned.splice(i, 1); save(); return true }

// ── kata toxic ──
const getToxic = () => load().toxic.slice()
function addToxic(w) { const d = load(); w = w.toLowerCase().trim(); if (!w || d.toxic.includes(w)) return false; d.toxic.push(w); save(); return true }
function delToxic(w) { const d = load(); const i = d.toxic.indexOf(w.toLowerCase().trim()); if (i < 0) return false; d.toxic.splice(i, 1); save(); return true }

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' }
function tokens(text) {
  const t = String(text || '').toLowerCase().replace(/[013457@$]/g, (c) => LEET[c]).replace(/(.)\1{2,}/g, '$1')
  return t.split(/[^a-z]+/).filter(Boolean)
}
function findToxic(text) {
  const words = load().toxic
  if (!words.length) return null
  const toks = tokens(text)
  for (const w of words) for (const t of toks) {
    if (t === w || (w.length >= 5 && t.startsWith(w) && t.length <= w.length + 4)) return w
  }
  return null
}

// ── target (mention / reply / nomor) ──
function targetsOf(m, args = []) {
  const out = []
  for (const j of (m.contextInfo?.mentionedJid || [])) out.push(j)
  if (!out.length && m.quoted?.sender) out.push(m.quoted.sender)
  if (!out.length) for (const a of args) { const d = a.replace(/\D/g, ''); if (d.length >= 8) out.push(d + '@s.whatsapp.net') }
  return [...new Set(out)]
}

// ── penegakan ──
const metaCache = new Map()
async function getMeta(sock, jid) {
  const c = metaCache.get(jid)
  if (c && Date.now() - c.t < 60e3) return c.meta
  const meta = await sock.groupMetadata(jid)
  metaCache.set(jid, { t: Date.now(), meta })
  return meta
}
const warns = new Map()   // `${group}:${num}` -> jumlah warn toxic
const spamLog = new Map() // `${group}:${num}` -> [timestamp]
const spamState = new Map() // `${group}:${num}` -> { strikes, lastWarn }

async function enforce(sock, m) {
  if (!m.isGroup || m.fromMe) return false
  const g = load().groups[m.chat]
  if (!g) return false
  const tox = getFeature(m.chat, 'antitoxic'), spam = getFeature(m.chat, 'antispam'), muted = g.mute || []
  if (!tox.on && !spam.on && !muted.length) return false

  const ids = [m.sender, ...(m.altIds || []), m.key?.participant].filter(Boolean)
  if (access.isOwner(ids)) return false

  const isMuted = muted.length && ids.map(num).some((n) => muted.includes(n))
  let toxicWord = null
  if (tox.on && m.text) toxicWord = findToxic(m.text)
  const key = `${m.chat}:${num(m.sender)}`
  let spamHit = false
  if (spam.on) {
    const now = Date.now()
    const arr = (spamLog.get(key) || []).filter((t) => now - t < spam.window * 1000)
    arr.push(now); spamLog.set(key, arr)
    spamHit = arr.length > spam.max
  }
  if (!isMuted && !toxicWord && !spamHit) return false

  let meta
  try { meta = await getMeta(sock, m.chat) } catch { return false }
  const botP = findParticipant(meta, [sock.user?.id, sock.user?.lid])
  if (!botP || !isAdminRole(botP)) return false
  const target = findParticipant(meta, ids)
  if (target && isAdminRole(target)) return false
  const mention = target?.id || m.sender
  const del = () => sock.sendMessage(m.chat, { delete: m.key }).catch(() => {})
  const say = (text) => sock.sendMessage(m.chat, { text, mentions: [mention] }).catch(() => {})
  const kick = () => sock.groupParticipantsUpdate(m.chat, [mention], 'remove').then(() => true).catch(() => false)

  if (isMuted) { await del(); return true }

  if (toxicWord) {
    await del()
    const n = (warns.get(key) || 0) + 1
    if (tox.action === 'kick' && n >= tox.limit) {
      warns.delete(key)
      const ok = await kick()
      await say(`🚫 @${num(mention)} expulsado por usar palabras obscenas ${tox.limit} veces.${ok ? '' : ' (no se pudo expulsar)'}`)
    } else {
      warns.set(key, n)
      await say(`⚠️ @${num(mention)} cuida tu lenguaje, no se permiten palabras obscenas.${tox.action === 'kick' ? `\nAviso ${n}/${tox.limit}.` : ''}`)
    }
    return true
  }

  if (spamHit) {
    await del()
    const st = spamState.get(key) || { strikes: 0, lastWarn: 0 }
    const now = Date.now()
    if (now - st.lastWarn > 30e3) {
      st.strikes++; st.lastWarn = now
      if (spam.action === 'kick' && st.strikes >= 3) {
        spamState.delete(key); spamLog.delete(key)
        const ok = await kick()
        await say(`🚫 @${num(mention)} expulsado por spam.${ok ? '' : ' (no se pudo expulsar)'}`)
      } else {
        spamState.set(key, st)
        await say(`⚠️ @${num(mention)} no hagas spam.${spam.action === 'kick' ? ` Aviso ${st.strikes}/3.` : ''}`)
      }
    } else spamState.set(key, st)
    return true
  }
  return false
}

async function requireAdmin(sock, m, isOwner) {
  const meta = await sock.groupMetadata(m.chat).catch(() => null)
  if (!meta) return { error: 'No se pudieron obtener los metadatos del grupo.' }
  const p = findParticipant(meta, [m.sender, ...(m.altIds || []), m.key?.participant])
  if (!(p && isAdminRole(p)) && !isOwner) return { error: 'Solo para administradores del grupo / owner.' }
  const bot = findParticipant(meta, [sock.user?.id, sock.user?.lid])
  return { meta, botAdmin: !!(bot && isAdminRole(bot)) }
}

const _exports = { enforce, requireAdmin, getFeature, setFeature, getMuted, setMuted, getRaw, setRaw, getBanned, isBanned, ban, unban, getToxic, addToxic, delToxic, targetsOf, num }

export default _exports
export { _exports as 'module.exports' }
