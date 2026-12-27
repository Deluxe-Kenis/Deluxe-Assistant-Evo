// cr: haimiya md saca
// group/cekjadwal-haimiya — .cekjadwal (diadaptasi dari haimiyaai): lihat jam buka/tutup & status grup saat ini
const __hm = require("../../haimiya/lib/adapter/e3.js")
const __meta = {
  "name": "cekjadwal-haimiya",
  "command": ["cekjadwal"],
  "category": "group",
  "desc": "Lihat jadwal buka/tutup grup dan status grup",
  "usage": ".cekjadwal",
  "owner": false,
  "group": true,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 3,
  "energi": 0,
  "needs": { "apikeys": [], "scrapers": [], "assets": [] }
}
const __vdir = require('path').join(__dirname, '../../haimiya/lib/ext/plugins/group').split('\\').join('/')
module.exports = __hm.plugin("group/cekjadwal-haimiya", __meta, async function () {
  const __hmExports = {}
  const pluginConfig = { name: "cekjadwal-haimiya", category: "group", isGroup: true, isEnabled: true }

  async function handler(m, { db, sock, groupMetadata }) {
    const g = db.getGroup(m.chat) || {}
    let md = groupMetadata
    if (!md) md = await sock.groupMetadata(m.chat).catch(() => null)
    const status = md && md.announce ? '🔒 TERTUTUP' : '🔓 TERBUKA'
    return m.reply(
      `╭─❏ *Jadwal Grup*\n` +
      `│▣ Tutup : ${g.scheduleClose || '❌ Belum diatur'}\n` +
      `│▣ Buka  : ${g.scheduleOpen || '❌ Belum diatur'}\n` +
      `│▣ Status : ${status}\n` +
      `╰──────────❏`
    )
  }

  Object.defineProperty(__hmExports, "config", { enumerable: true, get: () => pluginConfig })
  Object.defineProperty(__hmExports, "handler", { enumerable: true, get: () => handler })
  return __hmExports
})
