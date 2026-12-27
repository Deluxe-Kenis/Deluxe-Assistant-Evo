// Penjaga grup tambahan: anti media, virtex, tag massal, promosi channel, kudeta, warn, blacklist.
// Setelan per grup disimpan lewat lib/group/moderation.js (database/moderation.json, kunci 'shield').
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import mod from './moderation.js'
import access from '../access.js'
const { normalizeMessageContent } = require('@whiskeysockets/baileys')

const FEATURES = {
  antifoto: 'Hapus foto',
  antivideo: 'Hapus video',
  antiaudio: 'Hapus audio / VN',
  antistiker: 'Hapus stiker',
  antidokumen: 'Hapus dokumen',
  antivirtex: 'Hapus teks bom / virtex',
  antitagall: 'Hapus tag massal / hidetag',
  antipromosi: 'Hapus link & terusan channel',
  antikudeta: 'Turunkan admin yang mencopot admin lain'
}
const MEDIA = {
  imageMessage: 'antifoto', videoMessage: 'antivideo', ptvMessage: 'antivideo', audioMessage: 'antiaudio',
  stickerMessage: 'antistiker', audioStickerMessage: 'antistiker', documentMessage: 'antidokumen'
}
const MAX_TEXT = 5000   // karakter
const MAX_TAGS = 15     // orang per pesan

const get = (group) => ({ ...mod.getRaw(group, 'shield', {}) })
const set = (group, patch) => mod.setRaw(group, 'shield', { ...get(group), ...patch })

const num = mod.num
const isAdmin = (p) => p?.admin === 'admin' || p?.admin === 'superadmin'
const idsOf = (p) => [p?.id, p?.lid, p?.jid, p?.phoneNumber].filter(Boolean).map(num)
const find = (meta, ids) => {
  const w = new Set(ids.filter(Boolean).map(num))
  return (meta.participants || []).find((p) => idsOf(p).some((x) => w.has(x)))
}

// Jenis pelanggaran pesan ini, atau null.
function detect(cfg, m) {
  const content = normalizeMessageContent(m.msg?.message) || {}
  const media = MEDIA[m.type]
  if (media && cfg[media]) return media
  const node = content[m.type]
  const info = (typeof node === 'object' && node?.contextInfo) || {}
  const text = m.text || ''
  if (cfg.antivirtex && (text.length > MAX_TEXT || (text.match(/[​-‏‪-‮⁦-⁩]/g) || []).length > 300)) return 'antivirtex'
  if (cfg.antitagall && ((info.mentionedJid || []).length > MAX_TAGS || info.nonJidMentions || (info.groupMentions || []).length)) return 'antitagall'
  if (cfg.antipromosi && (/whatsapp\.com\/channel\//i.test(text) || info.forwardedNewsletterMessageInfo)) return 'antipromosi'
  return null
}

// true = pesan dihapus (handler berhenti).
async function enforce(sock, m) {
  if (!m.isGroup || m.fromMe) return false
  const cfg = get(m.chat)
  const hit = detect(cfg, m)
  if (!hit) return false
  const ids = [m.sender, ...(m.altIds || []), m.key?.participant].filter(Boolean)
  if (access.isOwner(ids)) return false
  const meta = await sock.groupMetadata(m.chat).catch(() => null)
  if (!meta) return false
  if (!isAdmin(find(meta, [sock.user?.id, sock.user?.lid]))) return false
  if (isAdmin(find(meta, ids))) return false
  await sock.sendMessage(m.chat, { delete: m.key }).catch((e) => console.error('[shield:delete]', e.message))
  return true
}

// ── Perubahan anggota: blacklist masuk lagi & kudeta ──
async function onParticipants(sock, ev) {
  const { id: group, action, author } = ev || {}
  if (!group || !['add', 'demote'].includes(action)) return
  const blacklist = mod.getRaw(group, 'blacklist', [])
  const cfg = get(group)
  if (action === 'add' && !blacklist.length) return
  if (action === 'demote' && !cfg.antikudeta) return

  const meta = await sock.groupMetadata(group).catch(() => null)
  if (!meta) return
  const botIds = [sock.user?.id, sock.user?.lid]
  if (!isAdmin(find(meta, botIds))) return
  const people = (ev.participants || []).map((p) => (typeof p === 'string' ? { id: p } : p))

  if (action === 'add') {
    for (const person of people) {
      const p = find(meta, [person.id, person.lid, person.phoneNumber])
      if (![...idsOf(person), ...idsOf(p)].some((n) => blacklist.includes(n))) continue
      const jid = p?.id || person.id
      await sock.groupParticipantsUpdate(group, [jid], 'remove').catch(() => {})
      await sock.sendMessage(group, { text: `⛔ @${num(jid)} ada di blacklist grup ini.`, mentions: [jid] }).catch(() => {})
    }
    return
  }

  // demote: abaikan kalau pelakunya bot, owner, pembuat grup, atau turun sendiri
  if (!author) return
  const actor = find(meta, [author, ev.authorPn])
  const actorIds = [author, ev.authorPn, actor?.id, actor?.lid, actor?.phoneNumber].filter(Boolean)
  const trusted = new Set([...botIds, meta.owner, meta.ownerPn].filter(Boolean).map(num))
  if (actorIds.some((x) => trusted.has(num(x))) || access.isOwner(actorIds) || actor?.admin === 'superadmin') return
  const victims = people.map((x) => find(meta, [x.id, x.lid, x.phoneNumber])?.id || x.id).filter((j) => !actorIds.map(num).includes(num(j)))
  if (!victims.length) return
  const actorJid = actor?.id || author
  await sock.groupParticipantsUpdate(group, [actorJid], 'demote').catch(() => {})
  await sock.groupParticipantsUpdate(group, victims, 'promote').catch(() => {})
  await sock.sendMessage(group, { text: `🛡️ Antikudeta: @${num(actorJid)} diturunkan, admin dikembalikan.`, mentions: [actorJid, ...victims] }).catch(() => {})
}

// aman dipanggil berulang (socket baru / hot reload)
function attach(sock) {
  if (!sock?.ev) return
  if (sock.__shield) sock.ev.off('group-participants.update', sock.__shield)
  sock.__shield = (ev) => { onParticipants(sock, ev).catch((e) => console.error('[shield]', e.message)) }
  sock.ev.on('group-participants.update', sock.__shield)
}

const _exports = { FEATURES, get, set, detect, enforce, onParticipants, attach }

export default _exports
export { _exports as 'module.exports' }
