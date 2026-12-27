// Helper kecil untuk fitur info grup/user (.infogrup, .infouser, .infowarn, .sidercek, .warn)
import mod from './moderation.js'

const DAY = 864e5
const idsOf = (p) => [p.id, p.lid, p.jid, p.phoneNumber].filter(Boolean)
const isAdminP = (p) => !!p && (p.admin === 'admin' || p.admin === 'superadmin' || p.isAdmin === true)

// peserta grup yang cocok dengan jid (bisa @lid maupun nomor)
function findP(meta, jid) {
  if (!meta || !jid) return null
  const n = mod.num(jid)
  return (meta.participants || []).find((p) => idsOf(p).some((x) => x === jid || mod.num(x) === n)) || null
}
// nomor telepon asli (bukan lid) kalau bisa ditemukan
function phoneOf(p, fallback) {
  const c = p ? idsOf(p).find((x) => String(x).endsWith('@s.whatsapp.net')) : null
  return mod.num(c || (p && p.id) || fallback)
}
// semua id yang mungkin dipakai data bot untuk satu orang
const allIds = (p, jid) => [...new Set([jid, ...(p ? idsOf(p) : [])].filter(Boolean))]

const dateId = (t) => new Date(t).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric' })
const dateTimeId = (t) => new Date(t).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
function ago(ms) {
  const m = Math.floor(ms / 60000)
  if (m < 1) return 'baru saja'
  if (m < 60) return `${m} menit lalu`
  if (m < 1440) return `${Math.floor(m / 60)} jam lalu`
  return `${Math.floor(m / 1440)} hari lalu`
}
const bar = (used, max, len = 10) => {
  const p = max > 0 ? Math.min(1, used / max) : 0
  const f = Math.round(p * len)
  return '█'.repeat(f) + '░'.repeat(len - f)
}

const _exports = { DAY, idsOf, isAdminP, findP, phoneOf, allIds, dateId, dateTimeId, ago, bar }

export default _exports
export { _exports as 'module.exports' }
