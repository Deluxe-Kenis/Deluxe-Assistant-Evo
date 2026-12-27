// Lapisan kompatibilitas untuk plugin hasil port dari reze.
//   plugin(label, factory)  : gaya reze "config + handler(m, {sock})"  (m.reply, m.react, m.prefix, ...)
//   fromVan(obj)            : gaya reze "run({ sock, msg, from, args, reply, ... })"
// Semua plugin hasil port otomatis premium (dicek di handler.js lewat plugin.premium).
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { jidNormalizedUser, normalizeMessageContent, getContentType } = require('@whiskeysockets/baileys')

const MEDIA = new Set(['imageMessage', 'videoMessage', 'audioMessage', 'stickerMessage', 'documentMessage'])
const mimeOf = (message) => {
  try { const c = normalizeMessageContent(message) || {}; const t = getContentType(c); return (c[t] && c[t].mimetype) || '' } catch { return '' }
}

function buildM(ctx) {
  const m0 = ctx.m
  const mm = Object.create(m0) // warisi key, message, chat, sender, pushName, download, ...
  mm.reply = (t, o) => (typeof t === 'string' ? ctx.reply(t) : ctx.sock.sendMessage(m0.chat, t, { quoted: m0.msg, ...(o || {}) }))
  mm.react = (e) => ctx.react ? ctx.react(e) : Promise.resolve()
  mm.prefix = ctx.prefix
  mm.command = ctx.command
  mm.args = ctx.args
  mm.text = ctx.text
  mm.body = m0.text || ctx.body || ''
  mm.pushName = m0.pushName
  mm.mentionedJid = (m0.contextInfo?.mentionedJid || []).map((j) => jidNormalizedUser(j))
  mm.isMedia = MEDIA.has(m0.type)
  mm.mimetype = mimeOf(m0.message)
  const q = m0.quoted
  mm.isQuoted = !!q
  mm.hasQuotedMedia = !!(q && MEDIA.has(q.type))
  if (q) mm.quoted = Object.assign(Object.create(q), { mimetype: mimeOf(q.message), isMedia: MEDIA.has(q.type), isImage: q.type === 'imageMessage', isVideo: q.type === 'videoMessage', isSticker: q.type === 'stickerMessage' })
  else mm.quoted = null
  return mm
}

// gaya "config + handler"
function plugin(label, factory) {
  const ex = factory()
  const c = ex.config || {}
  const names = [c.name, ...(c.alias || [])].filter(Boolean).map((x) => String(x).toLowerCase())
  return {
    platform: 'whatsapp',
    name: names[0] || label.split('/').pop(),
    alias: names.slice(1),
    category: 'premium',
    premium: true,
    owner: !!c.isOwner,
    group: !!c.isGroup,
    private: !!c.isPrivate,
    desc: c.description || c.desc || label,
    async run(ctx) {
      const m = buildM(ctx)
      return ex.handler(m, { sock: ctx.sock, args: ctx.args, text: ctx.text, prefix: ctx.prefix, command: ctx.command, config: {}, db: null, context: ctx })
    }
  }
}

// gaya "run({ sock, msg, from, ... })"
function fromVan(p) {
  const cmds = [].concat(p.command || p.name || []).map((x) => String(x).toLowerCase())
  const name = String(p.name || cmds[0]).toLowerCase()
  return {
    platform: 'whatsapp',
    name,
    alias: cmds.filter((c) => c !== name),
    category: 'premium',
    premium: true,
    owner: !!p.owner,
    group: !!p.group,
    private: !!p.private,
    desc: p.desc || name,
    run: (ctx) => p.run(ctx)
  }
}

const _exports = { plugin, fromVan }

export default _exports
export { _exports as 'module.exports' }
