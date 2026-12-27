// cr: haimiya md saca
// group/setjadwal-haimiya — .setopentime / .setclosetime / .resetjadwal (diadaptasi dari haimiyaai)
// Memakai penyimpanan & penjadwal bawaan Haimiya (group.scheduleOpen / group.scheduleClose), jadi tidak ada penjadwal ganda.
const __hm = require("../../haimiya/lib/adapter/e3.js")
const __meta = {
  "name": "setjadwal-haimiya",
  "command": ["setopentime", "setclosetime", "resetjadwal"],
  "category": "group",
  "desc": "Atur jam buka/tutup grup otomatis (HH:MM WIB)",
  "usage": ".setopentime 05:00 | .setclosetime 22:00 | .resetjadwal",
  "owner": false,
  "group": true,
  "private": false,
  "premium": false,
  "admin": true,
  "botAdmin": true,
  "cooldown": 3,
  "energi": 0,
  "needs": { "apikeys": [], "scrapers": [], "assets": [] }
}
const __vdir = require('path').join(__dirname, '../../haimiya/lib/ext/plugins/group').split('\\').join('/')
module.exports = __hm.plugin("group/setjadwal-haimiya", __meta, async function () {
  const __hmExports = {}
  const pluginConfig = { name: "setjadwal-haimiya", category: "group", isGroup: true, isAdmin: true, isBotAdmin: true, isEnabled: true }

  function parseTime(raw) {
    const t = String(raw || '').trim().split('|')[0].trim().replace(/\s+/g, '')
    const mt = t.match(/^(\d{1,2})[:.](\d{2})$/)
    if (!mt) return null
    const h = Number(mt[1]), mi = Number(mt[2])
    if (h > 23 || mi > 59) return null
    return String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0')
  }

  async function handler(m, { db }) {
    const cmd = String(m.command || '').toLowerCase()
    const group = (db.getGroup(m.chat) || {})

    if (cmd === 'resetjadwal') {
      delete group.scheduleOpen
      delete group.scheduleClose
      db.setGroup(m.chat, group)
      return m.reply('✅ Jadwal buka & tutup grup dihapus.')
    }

    const isOpen = cmd === 'setopentime'
    const jam = parseTime(m.text)
    if (!m.text) return m.reply(`📌 *Contoh penggunaan:*\n> ◦ .${cmd} ${isOpen ? '05:00' : '22:00'}`)
    if (!jam) return m.reply('❌ Format jam salah! Gunakan HH:MM (contoh: 05:00)')

    if (isOpen) group.scheduleOpen = jam
    else group.scheduleClose = jam
    db.setGroup(m.chat, group)
    return m.reply(`✅ ${isOpen ? '🔓 Jam BUKA' : '🔒 Jam TUTUP'} grup diset ${jam} WIB (setiap hari).`)
  }

  Object.defineProperty(__hmExports, "config", { enumerable: true, get: () => pluginConfig })
  Object.defineProperty(__hmExports, "handler", { enumerable: true, get: () => handler })
  return __hmExports
})
