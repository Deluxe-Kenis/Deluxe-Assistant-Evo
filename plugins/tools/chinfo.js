// .chinfo <link saluran | id@newsletter> — info saluran WhatsApp: nama, pengikut, tanggal dibuat, JID, deskripsi (port Haimiya MD).
// Tanpa argumen -> pakai saluran tujuan bawaan dari .setch.
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import _m183 from '../../lib/channel.js'
const { getChannel, pageName } = _m183

const CUR = path.join(__dirname, '..', '..', 'database', 'channel.json')
const current = () => { try { return JSON.parse(fs.readFileSync(CUR, 'utf8')).current || null } catch { return null } }
const textOf = (v) => (v && typeof v === 'object' ? v.text ?? '' : v ?? '')

function parseRef(input) {
  const s = String(input || '').trim()
  let m = s.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/i)
  if (m) return { type: 'invite', key: m[1] }
  m = s.match(/^(\d{8,25})@newsletter$/i)
  if (m) return { type: 'jid', key: `${m[1]}@newsletter` }
  return null
}

function explain(err) {
  const m = String((err && (err.message || err)) || 'error tidak diketahui')
  if (/not-authorized|forbidden|\b40[13]\b|unauthorized/i.test(m)) return 'WhatsApp menolak permintaan info saluran ini.'
  if (/\b404\b|not-found|item-not-found/i.test(m)) return 'Saluran tidak ditemukan. Periksa link/ID-nya.'
  if (/time(d)? ?out/i.test(m)) return 'WhatsApp tidak merespons (timeout). Coba lagi sebentar lagi.'
  return m
}

export default {
  platform: 'whatsapp',
  name: 'chinfo',
  alias: ['infoch', 'channelinfo'],
  category: 'channel',
  desc: 'Info saluran WhatsApp: nama, pengikut, dibuat, JID (.chinfo <link saluran>)',

  async run({ sock, text, prefix, reply }) {
    const arg = String(text || '').trim().split(/\s+/)[0]
    try {
      let ref = parseRef(arg)
      if (!ref && !arg && current()) ref = { type: 'jid', key: current().id }
      if (!ref) return reply(`Kirim link saluran.\nContoh: ${prefix}chinfo https://whatsapp.com/channel/0029VaXXXXXXXXXX`)
      if (typeof sock.newsletterMetadata !== 'function') return reply('Versi Baileys terpasang belum mendukung saluran (newsletterMetadata).')

      const md = await getChannel(sock, ref.type, ref.key)
      if (!md || !md.id) return reply('Saluran tidak ditemukan. Periksa link atau ID-nya.')
      const tm = md.thread_metadata || {}
      const vm = md.viewer_metadata || {}
      const invite = md.invite || tm.invite
      let name = String(textOf(md.name) || textOf(tm.name) || '').trim()
      if (!name) name = (await pageName(invite)) || '-'
      const subs = Number(md.subscribers ?? tm.subscribers_count ?? 0) || 0
      const created = Number(md.creation_time ?? tm.creation_time ?? 0) || 0
      const verified = String(tm.verification || md.verification || '').toUpperCase() === 'VERIFIED'
      const role = String(vm.role || vm.view_role || '').toLowerCase()
      let desc = String(textOf(tm.description) || textOf(md.description) || '').trim()
      if (desc.length > 300) desc = `${desc.slice(0, 299)}…`
      const date = created ? new Date(created * 1000).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric' }) : '-'

      return reply(
        `ℹ️ *INFO SALURAN*\n\n📢 *SALURAN*\n` +
        `Nama : ${name}${verified ? ' ✅' : ''}\n` +
        `Pengikut : ${subs ? subs.toLocaleString('id-ID') : '-'}\n` +
        `Dibuat : ${date}\n` +
        (role ? `Peran bot : ${role}\n` : '') +
        (invite ? `Link : https://whatsapp.com/channel/${invite}\n` : '') +
        `\n🆔 *ID (JID)*\n${md.id}` +
        (desc ? `\n\n📝 *DESKRIPSI*\n${desc}` : '')
      )
    } catch (err) {
      console.log('[chinfo]', err.message)
      return reply(`❌ ${explain(err)}`)
    }
  }
}
