// Jembatan: ctx plugin reze -> format (m, ctx) yang dipakai handler playcall/callvoip.
import config from '../config.js'
import _m82 from './callMusicManager.js'
const { callMusicManager } = _m82

async function isAdminOf(sock, m) {
  if (!m.isGroup) return false
  try {
    const meta = await sock.groupMetadata(m.chat)
    const ids = [m.sender, ...(m.altIds || [])]
    return meta.participants.some((p) => p.admin && ids.some((id) => [p.id, p.phoneNumber, p.lid].filter(Boolean).includes(id)))
  } catch { return false }
}

async function adapt(ctx) {
  const { sock, m, command, text, prefix, isOwner, isPremium: isPrem, reply } = ctx
  // pengaman: pastikan bridge VoIP terpasang di socket aktif (idempotent)
  try { callMusicManager.initBridge(sock) } catch (e) { console.error('[VOIP] initBridge gagal:', e.message) }
  const isAdmin = await isAdminOf(sock, m)
  // akses call: owner, premium, atau semua orang kalau config callAllowAll = true (.set callAllowAll true)
  const allowed = isOwner || !!isPrem || config.get('callAllowAll') === true || config.get('callAllowAll') === 'true'
  const mm = {
    ...m,
    key: m.key,
    message: m.msg.message,
    conn: sock,
    command, prefix,
    isAdmin, isOwner, isPremium: allowed,
    body: m.text, budy: m.text,
    mentionedJid: m.contextInfo?.mentionedJid || [],
    react: (emoji) => sock.sendMessage(m.chat, { react: { text: emoji, key: m.key } }),
    reply: (t, extra = {}) => sock.sendMessage(m.chat, { text: String(t), ...extra }, { quoted: m.msg })
  }
  // handler memakai { quoted: m }: kasih bentuk pesan Baileys utuh
  mm.key = m.key
  const c = {
    sock, conn: sock, command, text, prefix, usedPrefix: prefix,
    isOwner, isCreator: isOwner, isPremium: allowed,
    mime: '',
    reply: (t, extra) => mm.reply(t, extra),
    Reply: (t, extra) => mm.reply(t, extra)
  }
  return { m: mm, c }
}

const _exports = { adapt }

export default _exports
export { _exports as 'module.exports' }
