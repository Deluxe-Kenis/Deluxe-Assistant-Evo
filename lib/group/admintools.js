// Admin tools grup (diport dari reze): slowmode, mutegc (kunci command bot), votekick.
// Setelan per grup lewat lib/group/moderation.js (database/moderation.json, kunci 'admintools').
import mod from './moderation.js'
import access from '../access.js'

const num = mod.num
const isAdmin = (p) => p?.admin === 'admin' || p?.admin === 'superadmin'
const idsOf = (p) => [p?.id, p?.lid, p?.jid, p?.phoneNumber].filter(Boolean).map(num)
const find = (meta, ids) => {
  const w = new Set(ids.filter(Boolean).map(num))
  return (meta.participants || []).find((p) => idsOf(p).some((x) => w.has(x)))
}

const all = (group) => mod.getRaw(group, 'admintools', {})
const get = (group, key, def) => (all(group)[key] === undefined ? def : all(group)[key])
const set = (group, key, value) => mod.setRaw(group, 'admintools', { ...all(group), [key]: value })

const senderIds = (m) => [m.sender, ...(m.altIds || []), m.key?.participant].filter(Boolean)

// ── slowmode ──
const PRESETS = { santai: 10, normal: 30, ketat: 60, superketat: 120, max: 300 }
const last = new Map()      // 'grup|nomor' -> waktu pesan terakhir yang lolos
const noticed = new Map()   // 'grup|nomor' -> waktu peringatan terakhir

// true = pesan melanggar slowmode dan sudah dihapus -> handler berhenti.
async function slowEnforce(sock, m, prefixes) {
  if (!m.isGroup || m.fromMe) return false
  const sm = get(m.chat, 'slowmode', null)
  if (!sm?.on) return false
  const isCmd = [].concat(prefixes || ['.']).some((p) => String(m.text || '').startsWith(p))
  if (sm.mode === 'onlycommand' && !isCmd) return false
  const ids = senderIds(m)
  if (access.isOwner(ids)) return false

  const key = `${m.chat}|${num(m.sender)}`
  const now = Date.now()
  const passed = (now - (last.get(key) || 0)) / 1000
  if (passed >= sm.delay) {
    last.set(key, now)
    if (last.size > 5000) for (const [k, v] of last) if (now - v > 600e3) last.delete(k)
    return false
  }

  const meta = await sock.groupMetadata(m.chat).catch(() => null)
  if (!meta) return false
  if (!isAdmin(find(meta, [sock.user?.id, sock.user?.lid]))) return false // bot bukan admin: tidak bisa hapus
  if (isAdmin(find(meta, ids))) return false // admin bebas
  const delKey = { remoteJid: m.chat, fromMe: false, id: m.key.id, participant: m.key.participant || m.key.participantAlt || m.key.participantPn || m.sender }
  await sock.sendMessage(m.chat, { delete: delKey }).catch((e) => console.error('[slowmode:hapus]', e.message))
  if (now - (noticed.get(key) || 0) > 30e3) { // peringatan maksimal 1x per 30 detik per orang
    noticed.set(key, now)
    await sock.sendMessage(m.chat, { text: `🐢 Slowmode: @${num(m.sender)} espera ${Math.ceil(sm.delay - passed)} segundos más.`, mentions: [m.sender] }).catch(() => {})
  }
  return true
}

// ── mutegc: member biasa tidak boleh pakai command bot ──
async function locked(sock, m) {
  if (!m.isGroup || !get(m.chat, 'mutegc', false)) return false
  const ids = senderIds(m)
  if (access.isOwner(ids)) return false
  const meta = await sock.groupMetadata(m.chat).catch(() => null)
  if (!meta) return false
  return !isAdmin(find(meta, ids))
}

// ── votekick (dalam memori, kedaluwarsa 10 menit) ──
const votes = new Map() // grup -> { target, threshold, voters:Set, expire, by }
const VOTE_TTL = 10 * 60e3
const getVote = (group) => {
  const v = votes.get(group)
  if (v && v.expire < Date.now()) { votes.delete(group); return null }
  return v || null
}

const _exports = { PRESETS, get, set, slowEnforce, locked, votes, getVote, VOTE_TTL, isAdmin, find, num, senderIds }

export default _exports
export { _exports as 'module.exports' }
