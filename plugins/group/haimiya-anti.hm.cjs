// cr: haimiya md saca
// group/haimiya-anti — perintah proteksi grup dari haimiyaai. Deteksinya ada di plugins/system/haimiya-anti-hook.js, data di lib/haimiyaguard.js.
//   .antilink2  .antilinkcapcut  .antipromosi  .antitoxickick  .antitagswkick  .antibotkick [list|del <nomor>]
//   .antistatus  .sidercek  .siderkick  .addbadword  .delbadword  .listbadword
const G = require('../../haimiya/lib/haimiyaguard.js')
const { userOf } = require('../../haimiya/lib/utils.js')

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// perintah -> kunci pengaturan
const TOGGLE = {
  antilink2: 'antilink2',
  antilinkcapcut: 'antilinkCapcut',
  antipromosi: 'antiPromosi',
  antitoxickick: 'antiToxicKick',
  antitagswkick: 'antitagswkick',
  antibotkick: 'antibotkick'
}

const ONOFF = (arg) => {
  const a = String(arg || '').toLowerCase()
  if (['on', 'enable', '1', 'aktif'].includes(a)) return true
  if (['off', 'disable', '0', 'mati'].includes(a)) return false
  return null
}

const participantsOf = async (sock, gid) => (await sock.groupMetadata(gid)).participants

async function toggle(ctx, cmd) {
  const { from, args, prefix, reply } = ctx
  const key = TOGGLE[cmd]
  const label = G.SETTINGS[key]

  // antibotkick punya sub-perintah: list / del
  if (cmd === 'antibotkick') {
    const sub = (args[0] || '').toLowerCase()
    if (sub === 'list') {
      const bots = G.bots()
      if (!bots.length) return reply('📋 Belum ada nomor bot yang terdeteksi.')
      return ctx.sock.sendMessage(from, {
        text: `\`⌜ 🤖 ᴅᴀғᴛᴀʀ ʙᴏᴛ ᴛᴇʀᴅᴇᴛᴇᴋsɪ ⌟\`\n> Total: ${bots.length} nomor bot\n\n` + bots.map((b, i) => `${i + 1}. @${b.number || String(b.jid || b).split('@')[0]}`).join('\n'),
        mentions: bots.map((b) => b.jid || b)
      }, { quoted: ctx.msg })
    }
    if (sub === 'del' || sub === 'hapus') {
      const ctxInfo = ctx.msg.message?.extendedTextMessage?.contextInfo
      const target = ctxInfo?.mentionedJid?.[0] || (args[1] ? `${args[1].replace(/\D/g, '')}@s.whatsapp.net` : '')
      if (!target) return reply(`Format: ${prefix}antibotkick del <nomor atau tag>`)
      return reply(G.removeBot(target) ? `✅ @${userOf(target)} dihapus dari daftar bot.` : `❌ @${userOf(target)} tidak ada di daftar bot.`)
    }
  }

  const cur = G.get(from, key)
  const want = ONOFF(args[0] ?? args[1])
  if (args[0] && want === null && !(cmd === 'antibotkick' && ['list', 'del', 'hapus'].includes((args[0] || '').toLowerCase())))
    return reply(`Pakai: ${prefix}${cmd} on / off`)
  if (!args[0] && cmd !== 'antibotkick') {
    // tanpa argumen: balik status (seperti haimiyaai)
    G.set(from, key, !cur)
    return reply(`\n*Hasil Pengaturan*\n│ ${!cur ? '🟢' : '🔴'} ${label}\n`)
  }
  if (!args[0]) return reply(`\`⌜ ⚙️ ᴀɴᴛɪ-ʙᴏᴛ (ᴋɪᴄᴋ) ⌟\`\n> Status: ${cur ? '✅ AKTIF' : '❌ NONAKTIF'}\n\nPenggunaan:\n• ${prefix}antibotkick on / off\n• ${prefix}antibotkick list\n• ${prefix}antibotkick del <nomor>`)
  G.set(from, key, want)
  return reply(`\n*Hasil Pengaturan*\n│ ${want ? '🟢' : '🔴'} ${label}\n`)
}

async function status(ctx) {
  const rows = Object.entries(G.SETTINGS).map(([k, name]) => `│ ${G.get(ctx.from, k) ? '🟢' : '🔴'} ${name}`)
  return ctx.reply(`╭─❏ *Proteksi Grup (haimiyaai)*\n${rows.join('\n')}\n╰─❏\nAktifkan: ${ctx.prefix}<fitur> on`)
}

async function sidercek(ctx) {
  const { sock, from, msg, reply } = ctx
  const parts = await participantsOf(sock, from)
  const { siders, active, admins } = G.siders(from, parts)
  if (!siders.length) return reply(`✅ *TIDAK ADA SIDER*\n\nTotal: ${parts.length}\nAktif: ${active}\nAdmin: ${admins}`)
  const meta = await sock.groupMetadata(from)
  let t = `📊 *SIDER REPORT*\n\n👥 *Grup:* ${meta.subject}\n📈 *Statistik:*\n• Total: ${parts.length} member\n• Sider: ${siders.length}\n• Aktif: ${active}\n• Admin: ${admins}\n\n📌 *Kriteria:*\n1. Tidak chat di grup >7 hari\n2. Tercatat >7 hari tapi belum pernah chat\n\n👤 *DAFTAR SIDER:*\n`
  siders.slice(0, 20).forEach((s, i) => {
    t += s.never
      ? `${i + 1}. @${userOf(s.jid)}\n   📛 ${s.name} - ${s.days} hari belum chat\n\n`
      : `${i + 1}. @${userOf(s.jid)}\n   ⏳ ${s.name} - ${s.days} hari (${new Date(s.last).toLocaleDateString('id-ID')})\n\n`
  })
  if (siders.length > 20) t += `📋 +${siders.length - 20} sider lainnya\n\n`
  t += `⚡ *Gunakan:* ${ctx.prefix}siderkick untuk membersihkan\n\n_Catatan: aktivitas dicatat sejak fitur ini aktif, jadi member baru terbaca sider setelah lewat 7 hari._`
  return sock.sendMessage(from, { text: t, mentions: siders.slice(0, 20).map((s) => s.jid) }, { quoted: msg })
}

async function siderkick(ctx) {
  const { sock, from, msg, reply } = ctx
  const parts = await participantsOf(sock, from)
  const { siders } = G.siders(from, parts)
  if (!siders.length) return reply('Tidak ada member yang perlu dikick')
  let t = `⚠️ *KICK WARNING*\n\n${siders.length} member akan dikick:\n\n`
  siders.slice(0, 10).forEach((s, i) => {
    t += `${i + 1}. @${userOf(s.jid)}\n   ${s.name}\n   ${s.never ? `${s.days} hari belum pernah chat` : `${s.days} hari tidak chat`}\n\n`
  })
  if (siders.length > 10) t += `📋 +${siders.length - 10} member lainnya\n\n`
  t += '⏳ Proses mulai dalam 5 detik...'
  await sock.sendMessage(from, { text: t, mentions: siders.slice(0, 10).map((s) => s.jid) }, { quoted: msg })
  await sleep(5000)
  let ok = 0, fail = 0
  for (const s of siders) {
    try { await sock.groupParticipantsUpdate(from, [s.jid], 'remove'); ok++; await sleep(1200) } catch { fail++ }
  }
  return reply(`✅ *KICK COMPLETE*\n\n• Berhasil: ${ok}\n• Gagal: ${fail}\n• Total: ${siders.length}`)
}

const CMDS = [...Object.keys(TOGGLE), 'antistatus', 'sidercek', 'siderkick', 'addbadword', 'delbadword', 'listbadword']

module.exports = {
  name: 'haimiya-anti',
  command: CMDS,
  category: 'group',
  desc: 'Proteksi grup haimiyaai: antilink2, capcut, promosi, toxic kick, tagsw kick, antibot kick, sider',
  usage: '.antilink2 on|off',
  group: true,
  admin: true,
  run: async (ctx) => {
    const cmd = ctx.command.toLowerCase()
    try {
      if (TOGGLE[cmd]) return await toggle(ctx, cmd)
      if (cmd === 'antistatus') return await status(ctx)
      if (cmd === 'sidercek') return await sidercek(ctx)
      if (cmd === 'siderkick') {
        const { getGroupInfo } = require('../../haimiya/lib/utils.js')
        const info = await getGroupInfo(ctx.sock, ctx.from, ctx.sender)
        if (!info.isBotAdmin) return ctx.reply('Bot bukan admin')
        return await siderkick(ctx)
      }
      if (cmd === 'listbadword') {
        const w = G.badwords()
        return ctx.reply(w.length ? `📋 Daftar Badwords (${w.length} kata):\n${w.map((x, i) => `${i + 1}. ${x}`).join('\n')}` : '📭 Belum ada kata kasar yang terdaftar.')
      }
      if (cmd === 'addbadword' || cmd === 'delbadword') {
        const word = ctx.text.toLowerCase().trim()
        if (!word) return ctx.reply(`Contoh: ${ctx.prefix}${cmd} kata`)
        if (cmd === 'addbadword') return ctx.reply(G.addBadword(word) ? '✅ Selesai' : `❌ Kata "${word}" sudah ada!`)
        return ctx.reply(G.delBadword(word) ? '✅ Selesai' : `❌ Kata "${word}" tidak ditemukan!`)
      }
    } catch (err) {
      console.log('[HAIMIYA-ANTI]', cmd, err.message)
      return ctx.reply(`❌ Gagal: ${err.message}`)
    }
  }
}
