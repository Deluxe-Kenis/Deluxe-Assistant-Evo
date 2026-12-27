// Posting ke saluran (channel) WhatsApp milik bot (port Haimiya MD). Khusus owner.
//   .setch <link saluran | id@newsletter>   -> atur saluran tujuan bawaan   (.setch off = hapus, .setch = lihat)
//   .swch <teks>                              -> posting teks
//   kirim / reply foto, video, audio + .swch <caption>   -> posting media
//   .swch <link saluran> <teks>               -> posting ke saluran lain (tanpa mengubah tujuan bawaan)
// Syarat: nomor bot harus pemilik/admin saluran tersebut.
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import _m251 from '../../lib/channel.js'
const { getChannel, pageName } = _m251
import jpm from '../../lib/group/jpm.js'

const FILE = path.join(__dirname, '..', '..', 'database', 'channel.json')
const readCfg = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { return {} } }
const writeCfg = (o) => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(o, null, 2)) }
const getCurrent = () => readCfg().current || null
const setCurrent = (c) => writeCfg({ ...readCfg(), current: c })

class ChannelError extends Error {}

function parseRef(input) {
  const s = String(input || '').trim()
  let m = s.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/i)
  if (m) return { type: 'invite', key: m[1] }
  m = s.match(/^(\d{8,25})@newsletter$/i)
  if (m) return { type: 'jid', key: `${m[1]}@newsletter` }
  return null
}

const textOf = (v) => (v && typeof v === 'object' ? v.text ?? '' : v ?? '')
async function metadata(sock, ref) {
  if (typeof sock.newsletterMetadata !== 'function') throw new ChannelError('Versi Baileys terpasang belum mendukung saluran (newsletterMetadata).')
  const md = await getChannel(sock, ref.type, ref.key)
  if (!md?.id) throw new ChannelError('Saluran tidak ditemukan. Periksa link atau ID-nya.')
  const tm = md.thread_metadata || {}
  const vm = md.viewer_metadata || {}
  let name = String(textOf(md.name) || textOf(tm.name) || '').trim()
  if (!name) name = (await pageName(md.invite || tm.invite)) || '-'
  return {
    id: md.id, name,
    subs: Number(md.subscribers ?? tm.subscribers_count ?? 0) || 0,
    role: String(vm.role || vm.view_role || '').toUpperCase()
  }
}
const isAdminRole = (r) => r === 'OWNER' || r === 'ADMIN'

function explain(err) {
  const m = String((err && (err.message || err)) || 'error tidak diketahui')
  if (err instanceof ChannelError) return m
  if (/not-authorized|forbidden|\b40[13]\b|unauthorized/i.test(m)) return 'Akun bot tidak punya izin di saluran ini (harus pemilik/admin saluran).'
  if (/\b404\b|not-found|item-not-found/i.test(m)) return 'Saluran tidak ditemukan. Periksa link/ID-nya.'
  if (/time(d)? ?out/i.test(m)) return 'WhatsApp tidak merespons (timeout). Coba lagi sebentar lagi.'
  return m
}

export default {
  platform: 'whatsapp',
  name: 'swch',
  alias: ['setch', 'postch'],
  category: 'channel',
  owner: true,
  desc: 'Posting ke saluran WhatsApp (.setch <link>, .swch <teks> / reply media)',

  async run({ sock, m, command, text, reply, prefix }) {
    const p = prefix || '.'
    try {
      if (command === 'setch') {
        const arg = text.trim()
        const cur = getCurrent()
        if (!arg) return reply(`📌 *SALURAN TUJUAN*\n\n${cur ? `Nama : ${cur.name}\nID : ${cur.id}\nPeran bot : ${cur.role ? cur.role.toLowerCase() : 'tidak diketahui'}` : 'Belum diatur'}\n\n${p}setch <link saluran>\n${p}setch off  (hapus)\nSetelah itu: ${p}swch <teks>\n\n💡 Nomor bot harus pemilik/admin saluran.`)
        if (['off', 'hapus', 'reset'].includes(arg.toLowerCase())) { setCurrent(null); return reply('Saluran bawaan dihapus.') }
        const ref = parseRef(arg)
        if (!ref) return reply(`Itu bukan link/ID saluran.\nContoh: ${p}setch https://whatsapp.com/channel/0029VaXXXXXXXXXX`)
        const md = await metadata(sock, ref)
        setCurrent({ id: md.id, name: md.name, role: md.role })
        const warn = md.role && !isAdminRole(md.role) ? `\n⚠️ Akun bot hanya "${md.role.toLowerCase()}" di saluran ini. Jadikan admin dulu supaya bisa memposting.` : ''
        return reply(`✅ Saluran bawaan: *${md.name}*\nPengikut: ${md.subs.toLocaleString('id-ID')}${md.role ? `\nPeran bot: ${md.role.toLowerCase()}` : ''}${warn}`)
      }

      // swch: tentukan tujuan (link di awal teks, atau saluran bawaan)
      const first = text.trim().match(/^(\S+)\s*([\s\S]*)$/)
      let target, rest
      if (first && parseRef(first[1])) {
        const md = await metadata(sock, parseRef(first[1]))
        target = { id: md.id, name: md.name, role: md.role }; rest = first[2].trim()
      } else {
        const cur = getCurrent()
        if (!cur) return reply(`Belum ada saluran tujuan. Atur dulu: ${p}setch <link saluran>\n(atau tulis link saluran di awal perintah ini)`)
        target = cur; rest = text.trim()
      }

      const media = await jpm.getMedia(m, ['image', 'video', 'audio'])
      let content, kind
      if (media) {
        const cap = rest || media.caption || ''
        if (media.kind === 'image') [content, kind] = [{ image: media.buffer, caption: cap }, 'gambar']
        else if (media.kind === 'video') [content, kind] = [{ video: media.buffer, caption: cap }, 'video']
        else [content, kind] = [{ audio: media.buffer, mimetype: media.mime || 'audio/mpeg', ptt: !!media.ptt }, 'audio']
      } else {
        const body = rest || m.quoted?.text || ''
        if (!body) return reply(`📣 *POSTING SALURAN*\n\n${p}swch <teks> → posting teks\nKirim/reply gambar atau video + ${p}swch <caption>\nReply audio + ${p}swch → posting audio\n${p}swch <link saluran> <teks> → ke saluran lain\n\n${getCurrent() ? `💡 Tujuan saat ini: ${getCurrent().name}` : `💡 Atur tujuan dulu: ${p}setch <link saluran>`}`)
        if (body.length > 2000) return reply('Teks terlalu panjang (maks 2000 karakter).')
        ;[content, kind] = [{ text: body }, 'teks']
      }

      if (target.role && !isAdminRole(target.role)) return reply(`❌ Akun bot hanya "${target.role.toLowerCase()}" di saluran *${target.name}*, bukan admin/pemilik, jadi tidak bisa memposting.`)
      await sock.sendMessage(target.id, content)
      return reply(`✅ Pembaruan (${kind}) terkirim ke saluran *${target.name}*.`)
    } catch (err) {
      console.error('[swch]', err?.message || err)
      return reply(`❌ ${explain(err)}`)
    }
  }
}
