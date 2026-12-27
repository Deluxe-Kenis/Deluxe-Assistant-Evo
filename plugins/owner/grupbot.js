// Whitelist grup. Kalau ON: hanya grup di daftar yang dilayani, dan semua member grup itu boleh
// memakai bot walau mode self. Grup lain diabaikan (owner tetap bisa). Dicek di handler.js.
//   .grupbot on|off   .grupbot add [id|link]   .grupbot del [id|link|no]   .grupbot list
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import config from '../../lib/config.js'

const FILE = path.join(__dirname, '..', '..', 'database', 'grupbot.json')
const GROUP_LINK = /chat\.whatsapp\.com\/([0-9A-Za-z]+)/i
const GROUP_JID = /^[\d-]+@g\.us$/

const read = () => { try { const o = JSON.parse(fs.readFileSync(FILE, 'utf8')); return o && typeof o === 'object' ? o : {} } catch { return {} } }
const write = (o) => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(o, null, 2)) }

const isOn = () => config.get('grupbot') === true
const isAllowed = (jid) => !!read()[jid]
const list = () => Object.entries(read()).map(([jid, v]) => ({ jid, ...v })).sort((a, b) => (a.at || 0) - (b.at || 0))

async function resolveGroup(sock, tok) {
  if (GROUP_JID.test(tok)) {
    const meta = await sock.groupMetadata(tok).catch(() => null)
    return { jid: tok, name: meta?.subject || '' }
  }
  const code = tok.match(GROUP_LINK)?.[1]
  if (!code) return null
  const info = await sock.groupGetInviteInfo(code)
  return { jid: info.id, name: info.subject || '' }
}

export default {
  platform: 'whatsapp',
  name: 'grupbot',
  category: 'owner',
  owner: true,
  desc: 'Whitelist grup yang boleh memakai bot',
  isOn,
  isAllowed,

  async run({ sock, m, text, prefix: p, reply }) {
    const args = String(text || '').trim().split(/\s+/).filter(Boolean)
    const sub = (args[0] || '').toLowerCase()
    const rest = args.slice(1)
    const items = list()
    const status = () => `Status: ${isOn() ? '✅ ON' : '❌ OFF'}\nGrup terdaftar: *${items.length}*`

    try {
      if (!sub) {
        return reply(
          `*▢ GRUPBOT (WHITELIST GRUP)*\n${status()}\n\n${p}grupbot on / off\n${p}grupbot add [id|link]  (kosong = grup ini)\n` +
          `${p}grupbot del [id|link|no]\n${p}grupbot list\n\nKalau ON: hanya grup di daftar yang dilayani, dan semua member grup itu boleh pakai bot walau mode self. Grup lain diabaikan (owner tetap bisa).`
        )
      }

      if (/^(on|aktif|1|true|off|mati|nonaktif|0|false)$/.test(sub)) {
        const on = /^(on|aktif|1|true)$/.test(sub)
        if (isOn() === on) return reply(`･ﾟ✦ grupbot sudah ${on ? 'aktif' : 'nonaktif'}.`)
        config.set('grupbot', on)
        return reply(
          `･ﾟ✦ grupbot ${on ? 'diaktifkan' : 'dimatikan'}.` +
          (on ? `\n⚠️ Sekarang bot hanya melayani grup di daftar (${items.length} grup). Tambah grup dengan ${p}grupbot add di grup tujuan.` : '\nBot kembali mengikuti mode self / public biasa.')
        )
      }

      if (sub === 'list' || sub === 'daftar') {
        if (!items.length) return reply(`･ﾟ✦ Belum ada grup di daftar.\n${status()}\n\nTambah dengan ${p}grupbot add di grup tujuan.`)
        return reply(`*▢ DAFTAR GRUPBOT*\n${status()}\n\n` + items.map((g, i) => `${i + 1}. *${g.name || '(tanpa nama)'}*\n   ${g.jid}`).join('\n') + `\n\nHapus: ${p}grupbot del <no>`)
      }

      if (sub === 'add' || sub === 'tambah') {
        let target
        if (rest[0]) target = await resolveGroup(sock, rest[0]).catch(() => null)
        else if (m.isGroup) target = { jid: m.chat, name: (await sock.groupMetadata(m.chat).catch(() => null))?.subject || '' }
        else return reply(`Pakai di dalam grup, atau sertakan id / link grup.\nContoh: ${p}grupbot add https://chat.whatsapp.com/xxxx`)
        if (!target || !GROUP_JID.test(target.jid)) return reply('Grup tidak ditemukan. Pastikan id (xxx@g.us) atau link grup benar.')
        if (isAllowed(target.jid)) return reply(`Grup${target.name ? ` *${target.name}*` : ''} sudah ada di daftar.\n${target.jid}`)
        const db = read(); db[target.jid] = { name: target.name, at: Date.now(), by: m.sender }; write(db)
        return reply(`✅ Grup${target.name ? ` *${target.name}*` : ''} ditambahkan ke daftar.\n${target.jid}\n\n` + (isOn() ? 'Semua member grup ini sekarang bisa memakai bot.' : `Fitur masih OFF. Aktifkan dengan ${p}grupbot on`))
      }

      if (['del', 'delete', 'hapus', 'remove'].includes(sub)) {
        let jid = null
        if (rest[0]) {
          jid = /^\d{1,3}$/.test(rest[0]) ? items[Number(rest[0]) - 1]?.jid : (await resolveGroup(sock, rest[0]).catch(() => null))?.jid
          if (!jid) return reply(`Grup tidak ditemukan. Lihat nomor dengan ${p}grupbot list`)
        } else if (m.isGroup) jid = m.chat
        else return reply(`Pakai di dalam grup, atau sertakan nomor / id / link grup.\nContoh: ${p}grupbot del 1`)
        if (!isAllowed(jid)) return reply('Grup itu tidak ada di daftar.')
        const db = read(); delete db[jid]; write(db)
        return reply(`🗑 Grup dikeluarkan dari daftar.\n${jid}`)
      }

      return reply(`Perintah tidak dikenal. Ketik ${p}grupbot untuk bantuan.`)
    } catch (e) {
      return reply(`[ ! ] ${e?.message || e}`)
    }
  }
}
