/*
 * Plugin : welcome — banner welcome/goodbye saat ada yang masuk/keluar grup (gaya Haimiya MD)
 * Pakai  : .welcome on|off              -> nyalakan/matikan
 *          .setwelcome <teks>           -> ganti teks welcome
 *          .setleft <teks>              -> ganti teks goodbye (alias: .setgoodbye)
 *          .testwelcome / .testleft     -> lihat contoh bannernya
 * Placeholder teks: @user  @group  @count
 * Syarat: di grup, admin grup / owner.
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
  if (!meta) return 'Gagal mengambil metadata grup.'
  const senderIds = new Set([num(m.sender), ...(m.altIds || []).map(num)].filter(Boolean))
  const senderIsAdmin = meta.participants?.some((p) => matches(p, senderIds) && isAdminRole(p))
  if (!senderIsAdmin && !isOwner) return 'Khusus admin grup / owner.'
  return { meta }
}

export default {
  platform: 'whatsapp',
  name: 'welcome',
  alias: ['setwelcome', 'setleft', 'setgoodbye', 'testwelcome', 'testleft', 'testgoodbye'],
  category: 'group',
  group: true,
  desc: 'Banner welcome/goodbye grup (.welcome on|off, .setwelcome, .setleft)',
  init(sock) { welcome.attach(sock) }, // pasang listener group-participants.update (idempotent)

  async run(ctx) {
    const { sock, m, text, command, reply, isOwner, prefix } = ctx
    const group = m.chat
    const cfg = store.get(group)

    if (command === 'welcome') {
      const arg = text.trim().toLowerCase()
      if (!['on', 'off'].includes(arg)) {
        return reply([
          `*WELCOME / GOODBYE* — status: ${cfg.on ? '🟢 aktif' : '⚪ nonaktif'}`,
          '',
          `• ${prefix}welcome on|off`,
          `• ${prefix}setwelcome <teks>`,
          `• ${prefix}setleft <teks>`,
          `• ${prefix}testwelcome / ${prefix}testleft`,
          '',
          'Placeholder: @user  @group  @count',
          '',
          `Welcome saat ini:\n${cfg.welcome || welcome.DEFAULT_WELCOME}`,
          `Goodbye saat ini:\n${cfg.goodbye || welcome.DEFAULT_GOODBYE}`
        ].join('\n'))
      }
      const check = await requireAdmin(sock, m, isOwner)
      if (typeof check === 'string') return reply(`❌ ${check}`)
      store.set(group, { on: arg === 'on' })
      return reply(`✅ Welcome/goodbye di-${arg === 'on' ? 'aktifkan' : 'matikan'} untuk grup ini.`)
    }

    if (command === 'setwelcome' || command === 'setleft' || command === 'setgoodbye') {
      const check = await requireAdmin(sock, m, isOwner)
      if (typeof check === 'string') return reply(`❌ ${check}`)
      if (!text.trim()) return reply(`Isi teksnya. Contoh:\n${prefix}${command} Selamat datang @user di @group!\n\nPlaceholder: @user @group @count`)
      const field = command === 'setwelcome' ? 'welcome' : 'goodbye'
      store.set(group, { [field]: text })
      return reply(`✅ Teks ${field === 'welcome' ? 'welcome' : 'goodbye'} diubah.`)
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
      title: isWelcome ? 'WELCOME' : 'GOODBYE',
      name: m.pushName || num(m.sender),
      line1: isWelcome ? `Member ke-${meta?.participants?.length || '?'}` : 'Telah meninggalkan grup',
      line2: groupName
    })
    const template = isWelcome ? (cfg.welcome || welcome.DEFAULT_WELCOME) : (cfg.goodbye || welcome.DEFAULT_GOODBYE)
    const caption = `(contoh)\n` + template.replace(/@user/g, '@' + num(m.sender)).replace(/@group/g, groupName).replace(/@count/g, String(meta?.participants?.length || '?'))
    return sock.sendMessage(group, { image: banner, caption, mentions: [m.sender] }, { quoted: m.msg })
  }
}
