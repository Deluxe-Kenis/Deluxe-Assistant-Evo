// Adapter plugin format lama Haimiya MD ( let handler = async (m, {KUREZA, Reply, ...}) ; handler.command=[...] )
// -> format plugin Haimiya MD ( { name, command, run(ctx) } ).
// Sumber plugin asli disimpan di lib/hm-src/ (tidak diload langsung oleh loader).
import path from 'path'

const idOf = (j) => String(j || '').split('@')[0].split(':')[0]

async function adminInfo(sock, m) {
  if (!m.isGroup) return { isAdmin: false, isBotAdmin: false }
  try {
    const meta = await sock.groupMetadata(m.chat)
    const isAdm = (ids) => {
      const set = new Set(ids.filter(Boolean).map(idOf))
      return meta.participants.some((p) => p.admin && [p.id, p.lid, p.phoneNumber, p.jid].filter(Boolean).some((x) => set.has(idOf(x))))
    }
    return {
      isAdmin: isAdm([m.sender, ...(m.altIds || [])]),
      isBotAdmin: isAdm([sock.user?.id, sock.user?.lid])
    }
  } catch { return { isAdmin: false, isBotAdmin: false } }
}

function wrap(handler, meta = {}) {
  const cmds = [...new Set([].concat(handler.command || []).map((c) => String(c).toLowerCase()))]
  if (!cmds.length) throw new Error('handler tanpa command')
  return {
    name: cmds[0],
    command: cmds,
    category: meta.category || (handler.tags && handler.tags[0]) || 'tools',
    owner: !!meta.owner,
    group: !!meta.group,
    desc: meta.desc || (handler.help && handler.help[0]) || '',
    hidden: meta.hidden,
    async run(ctx) {
      const { sock, m: base, reply } = ctx
      const adm = await adminInfo(sock, base)
      const mentioned = base.contextInfo?.mentionedJid || []
      // m versi Rzplus: bawa semua properti m Haimiya + field tambahan yang dipakai plugin lama
      const m = Object.assign(Object.create(base), {
        reply,
        message: base.msg?.message,
        mentionedJid: mentioned,
        isAdmin: adm.isAdmin,
        isBotAdmin: adm.isBotAdmin,
        isCreator: ctx.isOwner
      })
      if (base.quoted) m.quoted = Object.assign(Object.create(base.quoted), { fromMe: idOf(base.quoted.sender) === idOf(sock.user?.id) || idOf(base.quoted.sender) === idOf(sock.user?.lid) })
      const mess = global.mess || {}
      const extra = {
        KUREZA: sock, sock, command: ctx.command, args: ctx.args, text: ctx.text, prefix: ctx.prefix,
        Reply: reply, reply, isCreator: ctx.isOwner, isOwner: ctx.isOwner, isPremium: !!ctx.isPremium,
        isRegistered: () => true, checkLimit: () => false, addLimit: () => {}, // Haimiya tidak punya sistem limit/registrasi per-game
        example: (t) => `Contoh: ${ctx.prefix}${ctx.command} ${t}`,
        isAdmin: adm.isAdmin, isBotAdmin: adm.isBotAdmin, config: ctx.config, mess
      }
      return handler(m, extra)
    }
  }
}

const _exports = { wrap }

export default _exports
export { _exports as 'module.exports' }
