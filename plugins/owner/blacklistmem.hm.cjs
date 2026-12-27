// cr: haimiya md saca
// owner/blacklistmem — blacklist member global + kick otomatis (diadaptasi dari haimiyaai).
// .blacklistmem @user|nomor  -> masuk blacklist, langsung disisir & dikick dari semua grup (bot harus admin)
// .unblacklistmem @user      -> hapus dari blacklist
// .listblacklistmem          -> daftar blacklist
// Kick otomatis saat join dikerjakan hook: plugins/owner/blacklistmem.hook.js
const __hm = require("../../haimiya/lib/adapter/e3.js")
const BL = require("../../haimiya/lib/blacklistmem.js")
const __meta = {
  "name": "blacklistmem",
  "command": ["blacklistmem", "unblacklistmem", "listblacklistmem"],
  "category": "owner",
  "desc": "Blacklist member global (auto kick di semua grup)",
  "usage": ".blacklistmem @user",
  "owner": true,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 3,
  "energi": 0,
  "needs": { "apikeys": [], "scrapers": [], "assets": [] }
}
const __vdir = require('path').join(__dirname, '../../haimiya/lib/ext/plugins/owner').split('\\').join('/')
module.exports = __hm.plugin("owner/blacklistmem", __meta, async function () {
  const __hmExports = {}
  const pluginConfig = { name: "blacklistmem", category: "owner", isOwner: true, isEnabled: true }
  const KICK_MESSAGE = 'Kamu masuk daftar blacklist dan tidak diizinkan berada di grup ini.'
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  const strip = (v) => String(v || '').replace(/:\d+@/, '@')
  const idsOf = (p) => [p.id, p.jid, p.lid, p.phoneNumber].filter(Boolean).map(strip)

  function getTarget(m, text) {
    if (m.mentionedJid && m.mentionedJid[0]) return BL.normalizeJid(m.mentionedJid[0])
    if (m.quoted && m.quoted.sender) return BL.normalizeJid(m.quoted.sender)
    if (text && text.trim()) return BL.normalizeJid(text.trim().split(/\s+/)[0])
    return ''
  }

  async function sweepAndKick(sock, targetJid) {
    const res = { kicked: [], skippedNotAdmin: [], failed: [] }
    let groups
    try { groups = await sock.groupFetchAllParticipating() } catch { return res }
    const me = strip(sock.user?.id)
    const meLid = strip(sock.user?.lid)
    for (const gid of Object.keys(groups || {})) {
      try {
        const md = await sock.groupMetadata(gid).catch(() => null)
        if (!md || !Array.isArray(md.participants)) continue
        if (!md.participants.some((p) => idsOf(p).includes(targetJid))) continue
        const botAdmin = md.participants.some((p) => p.admin && idsOf(p).some((x) => x === me || x === meLid))
        if (!botAdmin) { res.skippedNotAdmin.push(md.subject || gid); continue }
        await sock.sendMessage(gid, { text: `@${targetJid.split('@')[0]} ${KICK_MESSAGE}`, mentions: [targetJid] }).catch(() => {})
        await sleep(1500)
        await sock.groupParticipantsUpdate(gid, [targetJid], 'remove')
        res.kicked.push(md.subject || gid)
      } catch { res.failed.push(gid) }
    }
    return res
  }

  async function handler(m, { sock }) {
    const cmd = String(m.command || '').toLowerCase()
    const text = m.text || ''

    if (cmd === 'blacklistmem') {
      const target = getTarget(m, text)
      if (!target) return m.reply('📝 *TAMBAH BLACKLIST MEMBER*\n\nTag, reply, atau tulis nomor target.\nContoh: .blacklistmem @user\nContoh: .blacklistmem 628123456789')
      const r = BL.add(target)
      if (!r.ok) return m.reply(`⚠️ ${r.msg}`)
      await sock.sendMessage(m.chat, { text: `✅ @${target.split('@')[0]} masuk blacklist.\n⏳ Menyisir semua grup...`, mentions: [target] })
      const s = await sweepAndKick(sock, target)
      let out = `🚫 *LAPORAN BLACKLIST*\n\n👤 Target: @${target.split('@')[0]}\n\n`
      if (s.kicked.length) out += `✅ Dikick dari ${s.kicked.length} grup:\n${s.kicked.map((g) => '• ' + g).join('\n')}\n\n`
      if (s.skippedNotAdmin.length) out += `⚠️ Bot bukan admin di ${s.skippedNotAdmin.length} grup:\n${s.skippedNotAdmin.map((g) => '• ' + g).join('\n')}\n\n`
      out += (!s.kicked.length && !s.skippedNotAdmin.length)
        ? 'ℹ️ Target belum ada di grup mana pun. Akan dikick otomatis kalau masuk grup yang ada bot ini.'
        : 'ℹ️ Target tetap dikick otomatis kalau join grup lain yang ada bot ini.'
      return sock.sendMessage(m.chat, { text: out, mentions: [target] })
    }

    if (cmd === 'unblacklistmem') {
      const target = getTarget(m, text)
      if (!target) return m.reply('📝 *HAPUS BLACKLIST MEMBER*\n\nTag, reply, atau tulis nomor target.\nContoh: .unblacklistmem @user')
      const r = BL.remove(target)
      if (!r.ok) return m.reply(`⚠️ ${r.msg}`)
      return sock.sendMessage(m.chat, { text: `✅ @${target.split('@')[0]} dihapus dari blacklist.`, mentions: [target] })
    }

    if (cmd === 'listblacklistmem') {
      const list = BL.list()
      if (!list.length) return m.reply('📋 Belum ada member yang di-blacklist.')
      let t = '╭─⬣「 *DAFTAR BLACKLIST MEMBER* 」⬣\n│\n'
      list.forEach((jid, i) => {
        const d = BL.detail(jid)
        t += `├─ ${i + 1}. @${jid.split('@')[0]}\n`
        if (d?.reason) t += `│  ├ ⚠️ Alasan: ${d.reason}\n│  └ ⏰ Waktu : ${d.addedAt || '-'}\n`
      })
      t += `│\n╰─⬣ Total: ${list.length} member`
      return sock.sendMessage(m.chat, { text: t, mentions: list })
    }
  }

  Object.defineProperty(__hmExports, "config", { enumerable: true, get: () => pluginConfig })
  Object.defineProperty(__hmExports, "handler", { enumerable: true, get: () => handler })
  return __hmExports
})
