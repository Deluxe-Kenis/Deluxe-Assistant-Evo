// cr: haimiya md saca
// Hook proteksi grup dari haimiyaai: antibot (hapus/kick), antitagsw kick, antilink2, antilinkcapcut, antipromosi, antitoxic (hapus/kick)
// + pelacak aktivitas untuk .sidercek / .siderkick. Pengaturan: .antilink2 .antilinkcapcut .antipromosi .antitoxic .antitoxickick .antitagswkick .antibotkick
const A = require('../../haimiya/lib/adapter/group.js')
const G = require('../../haimiya/lib/haimiyaguard.js')
const { userOf } = require('../../haimiya/lib/utils.js')

const tag = (j) => `@${userOf(j)}`
const textOf = (msg, body) => {
  if (body) return body
  const m = msg.message || {}
  const x = m.ephemeralMessage?.message || m.viewOnceMessage?.message || m
  return x.conversation || x.extendedTextMessage?.text || x.imageMessage?.caption || x.videoMessage?.caption || x.documentMessage?.caption || ''
}

module.exports = {
  name: 'haimiya-anti-hook',
  hook: true,
  passive: async ({ sock, msg, from, sender, isGroup, body, isOwner }) => {
    if (!isGroup || !sender || msg.key.fromMe || from === 'status@broadcast') return false

    // pelacak aktivitas (untuk sider) — tidak menghentikan pesan
    try { G.seen(from, sender, msg.pushName) } catch {}

    const g = G.group(from)
    const on = (k) => g[k] === true
    const want = on('antibotkick') || on('antitagswkick') || on('antilink2') || on('antilinkCapcut') || on('antiPromosi') || on('antiToxic') || on('antiToxicKick')
    if (!want || isOwner) return false

    const info = await A.admins(sock, from).catch(() => null)
    if (!info) return false
    const isAdmin = info.admins.has(userOf(sender))
    if (isAdmin) return false

    const text = textOf(msg, body)
    const say = (t, extra = {}) => sock.sendMessage(from, { text: t, mentions: [sender], ...extra }, { quoted: msg }).catch(() => {})
    const noAdmin = (title, why) => say(`\`⌜ ${title} ⌟\`\n> ◦  ᴜsᴇʀ : ${tag(sender)}\n> ◦  ᴘᴇʀɪɴɢᴀᴛᴀɴ : ${why}, namun bot bukan admin grup. Harap jadikan bot admin!`)
    const kick = () => sock.groupParticipantsUpdate(from, [sender], 'remove').catch(() => {})

    // ---- anti bot (hapus / kick)
    if (on('antibotkick')) {
      let bot = false
      try { bot = G.isBotMessage(msg, sender) } catch {}
      if (bot) {
        G.registerBot(sender, `msg_${msg.key.id}`)
        if (!info.botAdmin) { await noAdmin('ᴀɴᴛɪ ʙᴏᴛ', 'Bot lain terdeteksi'); return false }
        A.del(sock, from, msg)
        await say(`\`⌜ ᴀɴᴛɪ ʙᴏᴛ ⌟\`\n> ◦  ᴜsᴇʀ : ${tag(sender)}\n> ◦  ɪɴғᴏ : Bot lain terdeteksi\n> ◦  sᴛᴀᴛᴜs : Pesan dihapus & bot dikeluarkan`)
        await kick()
        return true
      }
    }

    // ---- anti tag status grup (kick setelah batas peringatan)
    if (on('antitagswkick')) {
      const { isTagSw, isSwgc } = G.detectGroupStatus(msg)
      if (isTagSw || isSwgc) {
        if (!info.botAdmin) { await noAdmin('ᴀɴᴛɪ ᴛᴀɢ sᴡ', 'Terdeteksi menandai grup ke status WA'); return false }
        const max = G.maxWarn()
        const w = G.warn(from, sender, max)
        A.del(sock, from, msg)
        if (!w.kick) {
          await say(`\`⌜ ᴀɴᴛɪ ᴛᴀɢ sᴡ ⌟\`\n> ◦  ᴜsᴇʀ : ${tag(sender)}\n> ◦  ᴘᴇʀɪɴɢᴀᴛᴀɴ : ${w.n}/${max}\n> ◦  ɪɴғᴏ : Terdeteksi menandai grup ke status WA\n> ◦  sᴛᴀᴛᴜs : Pesan status mention berhasil dihapus`)
        } else {
          await say(`\`⌜ ᴀɴᴛɪ ᴛᴀɢ sᴡ ⌟\`\n> ◦  ᴜsᴇʀ : ${tag(sender)}\n> ◦  ɪɴғᴏ : Batas ${max} peringatan tercapai\n> ◦  sᴛᴀᴛᴜs : Member dikeluarkan dari grup`)
          await kick()
        }
        return true
      }
    }

    if (!text) return false

    // ---- antilink2: hapus pesan berisi link WA (tanpa kick), link grup sendiri boleh
    if (on('antilink2') && G.RE.link.test(text) && !(await G.isOwnGroupLink(sock, from, text))) {
      if (!info.botAdmin) { await noAdmin('ᴀɴᴛɪ ʟɪɴᴋ', 'Pesan mengandung link'); return false }
      await say(`\`⌜ ᴀɴᴛɪ ʟɪɴᴋ ⌟\`\n> ◦  ᴜsᴇʀ : ${tag(sender)}\n> ◦  ɪɴғᴏ : Pesan mengandung link telah dihapus\n> ◦  sᴛᴀᴛᴜs : Pesan dihapus`)
      A.del(sock, from, msg)
      return true
    }

    // ---- antilink capcut: hapus + peringatan, kick di batas
    if (on('antilinkCapcut') && G.RE.capcut.test(text)) {
      if (!info.botAdmin) { await noAdmin('ᴀɴᴛɪ ʟɪɴᴋ ᴄᴀᴘᴄᴜᴛ', 'Link CapCut terdeteksi'); return false }
      const max = G.maxWarn()
      const w = G.warn(from, sender, max)
      A.del(sock, from, msg)
      if (!w.kick) await say(`\`⌜ ᴀɴᴛɪ ʟɪɴᴋ ᴄᴀᴘᴄᴜᴛ ⌟\`\n> ◦  ᴜsᴇʀ : ${tag(sender)}\n> ◦  ᴘᴇʀɪɴɢᴀᴛᴀɴ : ${w.n}/${max}\n> ◦  ɪɴғᴏ : Link template CapCut terdeteksi\n> ◦  sᴛᴀᴛᴜs : Pesan dihapus`)
      else {
        await say(`\`⌜ ᴀɴᴛɪ ʟɪɴᴋ ᴄᴀᴘᴄᴜᴛ ⌟\`\n> ◦  ᴜsᴇʀ : ${tag(sender)}\n> ◦  ɪɴғᴏ : Batas ${max} peringatan tercapai\n> ◦  sᴛᴀᴛᴜs : Member dikeluarkan dari grup`)
        await kick()
      }
      return true
    }

    // ---- anti promosi
    if (on('antiPromosi') && info.botAdmin && G.isPromosi(text)) {
      await say(`\`⌜ ᴀɴᴛɪ ᴘʀᴏᴍᴏsɪ ⌟\`\n> ◦  ᴜsᴇʀ : ${tag(sender)}\n> ◦  ɪɴғᴏ : Promosi atau iklan tidak diperbolehkan di grup ini\n> ◦  sᴛᴀᴛᴜs : Pesan dihapus`)
      A.del(sock, from, msg)
      return true
    }

    // ---- anti toxic (kick lebih diutamakan daripada hapus)
    if ((on('antiToxicKick') || on('antiToxic')) && info.botAdmin && G.isToxic(text)) {
      A.del(sock, from, msg)
      if (on('antiToxicKick')) {
        const max = G.maxWarn()
        const w = G.warn(from, sender, max)
        if (!w.kick) await say(`\`⌜ ᴀɴᴛɪ ᴛᴏxɪᴄ ⌟\`\n> ◦  ᴜsᴇʀ : ${tag(sender)}\n> ◦  ᴘᴇʀɪɴɢᴀᴛᴀɴ : ${w.n}/${max}\n> ◦  ɪɴғᴏ : Penggunaan kata tidak sopan dilarang di grup ini\n> ◦  sᴛᴀᴛᴜs : Pesan dihapus`)
        else {
          await say(`\`⌜ ᴀɴᴛɪ ᴛᴏxɪᴄ ⌟\`\n> ◦  ᴜsᴇʀ : ${tag(sender)}\n> ◦  ɪɴғᴏ : Batas ${max} peringatan tercapai\n> ◦  sᴛᴀᴛᴜs : Member dikeluarkan dari grup`)
          await kick()
        }
      } else {
        await say(`\`⌜ ᴀɴᴛɪ ᴛᴏxɪᴄ ⌟\`\n> ◦  ᴜsᴇʀ : ${tag(sender)}\n> ◦  ɪɴғᴏ : Kata kasar dilarang di grup ini\n> ◦  sᴛᴀᴛᴜs : Pesan dihapus`)
      }
      return true
    }
    return false
  }
}
