/*
 * Plugin : welcome — banner de bienvenida/despedida cuando alguien entra/sale del grupo (estilo Haimiya MD)
 * Uso    : .welcome on|off              -> activar/desactivar
 *          .setwelcome <texto>           -> cambiar el texto de bienvenida
 *          .setleft <texto>              -> cambiar el texto de despedida (alias: .setgoodbye)
 *          .testwelcome / .testleft     -> ver un ejemplo del banner
 * Placeholders de texto: @user  @group  @count
 * Requisito: en grupo, admin del grupo / owner.
 */
import store from '../../lib/group/welcomeStore.js'
import welcome from '../../lib/group/welcome.js'
import _m119 from '../../lib/group/banner.js'
const { buildBanner } = _m119

const num = (jid) => String(jid || '').split('@')[0].split(':')[0]
const isAdminRole = (p) => p?.admin === 'admin' || p?.admin === 'superadmin'
const matches = (p, ids) => [p.id, p.lid, p.jid, p.phoneNumber].some((x) => x && ids.has(num(x)))

async function requireAdmin(sock, m, isOwner) {
  const meta = await sock.groupMetadata(m.chat).catch(() => null)
  if (!meta) return 'No se pudieron obtener los datos del grupo.'
  const senderIds = new Set([num(m.sender), ...(m.altIds || []).map(num)].filter(Boolean))
  const senderIsAdmin = meta.participants?.some((p) => matches(p, senderIds) && isAdminRole(p))
  if (!senderIsAdmin && !isOwner) return 'Solo para admins del grupo / owner.'
  return { meta }
}

export default {
  platform: 'whatsapp',
  name: 'welcome',
  alias: ['setwelcome', 'setleft', 'setgoodbye', 'testwelcome', 'testleft', 'testgoodbye'],
  category: 'group',
  group: true,
  desc: 'Banner de bienvenida/despedida del grupo (#welcome on|off, #setwelcome, #setleft)',
  init(sock) { welcome.attach(sock) }, // añade el listener group-participants.update (idempotente)

  async run(ctx) {
    const { sock, m, text, command, reply, isOwner, prefix } = ctx
    const group = m.chat
    const cfg = store.get(group)

    if (command === 'welcome') {
      const arg = text.trim().toLowerCase()
      if (!['on', 'off'].includes(arg)) {
        return reply([
          `*BIENVENIDA / DESPEDIDA* — estado: ${cfg.on ? '🟢 activado' : '⚪ desactivado'}`,
          '',
          `• ${prefix}welcome on|off`,
          `• ${prefix}setwelcome <texto>`,
          `• ${prefix}setleft <texto>`,
          `• ${prefix}testwelcome / ${prefix}testleft`,
          '',
          'Placeholders: @user  @group  @count',
          '',
          `Bienvenida actual:\n${cfg.welcome || welcome.DEFAULT_WELCOME}`,
          `Despedida actual:\n${cfg.goodbye || welcome.DEFAULT_GOODBYE}`
        ].join('\n'))
      }
      const check = await requireAdmin(sock, m, isOwner)
      if (typeof check === 'string') return reply(`❌ ${check}`)
      store.set(group, { on: arg === 'on' })
      return reply(`✅ Bienvenida/despedida ${arg === 'on' ? 'activada' : 'desactivada'} para este grupo.`)
    }

    if (command === 'setwelcome' || command === 'setleft' || command === 'setgoodbye') {
      const check = await requireAdmin(sock, m, isOwner)
      if (typeof check === 'string') return reply(`❌ ${check}`)
      if (!text.trim()) return reply(`Escribe el texto. Ejemplo:\n${prefix}${command} ¡Bienvenido @user a @group!\n\nPlaceholders: @user @group @count`)
      const field = command === 'setwelcome' ? 'welcome' : 'goodbye'
      store.set(group, { [field]: text })
      return reply(`✅ Texto de ${field === 'welcome' ? 'bienvenida' : 'despedida'} cambiado.`)
    }

    // testwelcome / testleft / testgoodbye
    const isWelcome = command === 'testwelcome'
    const meta = await sock.groupMetadata(group).catch(() => null)
    const groupName = meta?.subject || group
    let avatarBuf = null
    try {
      const url = await sock.profilePictureUrl(m.sender, 'image')
      if (url) { const res = await fetch(url); if (res.ok) avatarBuf = Buffer.from(await res.arrayBuffer()) }
    } catch {}
    const banner = await buildBanner({
      type: isWelcome ? 'welcome' : 'goodbye',
      avatarBuf,
      title: isWelcome ? 'BIENVENIDO' : 'ADIÓS',
      name: m.pushName || num(m.sender),
      line1: isWelcome ? `Miembro n.º ${meta?.participants?.length || '?'}` : 'Ha salido del grupo',
      line2: groupName
    })
    const template = isWelcome ? (cfg.welcome || welcome.DEFAULT_WELCOME) : (cfg.goodbye || welcome.DEFAULT_GOODBYE)
    const caption = `(ejemplo)\n` + template.replace(/@user/g, '@' + num(m.sender)).replace(/@group/g, groupName).replace(/@count/g, String(meta?.participants?.length || '?'))
    return sock.sendMessage(group, { image: banner, caption, mentions: [m.sender] }, { quoted: m.msg })
  }
}
