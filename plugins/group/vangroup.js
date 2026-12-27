/*
 * Fitur grup dari reze yang belum ada di Haimiya (ditulis ulang native):
 *   .listmember  .tagmember <pesan>  .groupstats  .cekasalmember  .topchat [reset]  .tagsider [pesan]
 *   .rules  .setrules <teks>  .resetrules      .resetwelcome  .resetgoodbye
 *   .fullpp (reply/kirim gambar → foto profil grup tanpa terpotong; owner di private = foto bot)
 *   .selfthisgc / .publicthisgc (override mode bot khusus grup ini)
 * Penghitung pesan untuk .topchat dicatat oleh lib/group/extras.js sejak fitur ini terpasang.
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import _m118 from '../../lib/hm/store.js'
const { createStore } = _m118
import mod from '../../lib/group/moderation.js'
import ex from '../../lib/group/extras.js'
import gcmode from '../../lib/group/gcmode.js'
import welcomeStore from '../../lib/group/welcomeStore.js'

const rulesDb = createStore('grouprules', { groups: {} })
const DEFAULT_RULES = `*📜 RULES GRUP*\n\n1. Saling menghormati antar member\n2. Dilarang spam, flood, dan promosi tanpa izin\n3. Dilarang SARA, pornografi, dan konten kekerasan\n4. Dilarang share link sembarangan\n5. Ikuti arahan admin\n\n_Admin bisa mengubah rules dengan .setrules <teks>_`
const ALIAS = {
  listmember: ['memberlist', 'daftarmember', 'listanggota'], tagmember: ['member', 'members'], groupstats: ['statsgrup', 'statsgroup', 'groupsummary'],
  cekasalmember: ['asalmember'], topchat: ['topaktif', 'aktif'], tagsider: [],
  rules: ['rulesgrup'], setrules: ['setrulesgrup'], resetrules: ['resetrulesgrup'], resetwelcome: [], resetgoodbye: [],
  fullpp: [], selfthisgc: [], publicthisgc: []
}
const CANON = Object.fromEntries(Object.entries(ALIAS).flatMap(([k, v]) => [[k, k], ...v.map((a) => [a, k])]))

// kode negara → nama (pencocokan awalan terpanjang)
const CC = { 62: 'Indonesia', 60: 'Malaysia', 65: 'Singapura', 63: 'Filipina', 66: 'Thailand', 84: 'Vietnam', 91: 'India', 92: 'Pakistan', 880: 'Bangladesh', 81: 'Jepang', 82: 'Korea Selatan', 86: 'China', 971: 'UEA', 966: 'Arab Saudi', 90: 'Turki', 20: 'Mesir', 234: 'Nigeria', 44: 'Inggris', 55: 'Brasil', 7: 'Rusia/Kazakhstan', 1: 'AS/Kanada', 61: 'Australia', 49: 'Jerman', 33: 'Prancis', 31: 'Belanda', 673: 'Brunei', 670: 'Timor Leste' }
const countryOf = (n) => { for (let l = 3; l >= 1; l--) if (CC[n.slice(0, l)]) return CC[n.slice(0, l)]; return 'Lainnya' }

const digits = (v) => String(v || '').split('@')[0].split(':')[0].replace(/\D/g, '')
const phoneJid = (p) => p.phoneNumber || p.jid || p.id // JID yang dipakai untuk mention
const shown = (p) => digits(p.phoneNumber || p.jid || p.id)
const isAdm = (p) => p.admin === 'admin' || p.admin === 'superadmin'
const idsOf = (p) => [p.id, p.lid, p.jid, p.phoneNumber].filter(Boolean).map(digits)

async function downloadImage(m) {
  const b = require('@whiskeysockets/baileys')
  const content = b.normalizeMessageContent(m.quoted?.message || m.message)
  const img = content?.imageMessage
  if (!img) return null
  const stream = await b.downloadContentFromMessage(img, 'image')
  const chunks = []; for await (const c of stream) chunks.push(c)
  return Buffer.concat(chunks)
}

export default {
  platform: 'whatsapp',
  name: 'listmember',
  alias: Object.keys(CANON).filter((k) => k !== 'listmember'),
  category: 'group',
  group: true,
  desc: 'Fitur grup reze: .listmember .tagmember .groupstats .topchat .rules .fullpp .selfthisgc ...',

  async run({ sock, m, command, args, text, reply, prefix, isOwner }) {
    const cmd = CANON[command] || command
    const send = (t, mentions = []) => sock.sendMessage(m.chat, { text: t, mentions }, { quoted: m.msg })

    // fullpp boleh di private (owner); selain itu semua khusus grup
    if (cmd === 'fullpp' && !m.isGroup) {
      if (!isOwner) return reply('❌ Di private chat hanya owner.')
      const buf = await downloadImage(m)
      if (!buf) return reply(`Reply gambar (atau kirim gambar dengan caption ${prefix}fullpp).`)
      const out = await require('sharp')(buf).resize(720, 720, { fit: 'contain', background: '#ffffff' }).jpeg({ quality: 90 }).toBuffer()
      await sock.updateProfilePicture(sock.user.id, out)
      return reply('✅ Foto profil bot diganti.')
    }
    if (!m.isGroup) return reply('Perintah ini dipakai di dalam grup.')

    const needAdmin = ['tagmember', 'tagsider', 'setrules', 'resetrules', 'resetwelcome', 'resetgoodbye', 'fullpp', 'selfthisgc', 'publicthisgc'].includes(cmd) || (cmd === 'topchat' && /^reset$/i.test(args[0] || ''))
    const chk = await mod.requireAdmin(sock, m, isOwner)
    if (needAdmin && chk.error) return reply(`❌ ${chk.error}`)
    const meta = chk.meta || await sock.groupMetadata(m.chat).catch(() => null)
    if (!meta) return reply('❌ Gagal mengambil data grup.')
    const parts = meta.participants || []
    const botNum = digits(sock.user?.id), senderIds = [m.sender, ...(m.altIds || [])].map(digits)

    switch (cmd) {
      case 'listmember': {
        const lines = parts.map((p, i) => `${i + 1}. ${p.admin === 'superadmin' ? '♕ Owner' : p.admin ? '✦ Admin' : '◉ Member'} @${shown(p)}`)
        return send(`◉ *DAFTAR MEMBER*\n\nGrup: *${meta.subject || '-'}*\nTotal: *${parts.length}*\n\n${lines.join('\n')}`, parts.map(phoneJid))
      }

      case 'tagmember': {
        const list = parts.filter((p) => !isAdm(p) && !idsOf(p).includes(botNum) && !idsOf(p).some((x) => senderIds.includes(x)))
        if (!list.length) return reply('✗ Tidak ada member biasa (non-admin) untuk di-tag.')
        const body = text.trim() || 'Halo para member!'
        return send(`${body}\n\n${list.map((p) => `@${shown(p)}`).join(' ')}`, list.map(phoneJid))
      }

      case 'groupstats': {
        const admins = parts.filter(isAdm), owner = parts.find((p) => p.admin === 'superadmin')
        const a = ex.getActivity(m.chat), total = Object.values(a.count || {}).reduce((x, y) => x + y, 0)
        const days = Math.max(1, Math.round((Date.now() - a.since) / 864e5))
        return send(`▥ *STATISTIK GRUP*\n\n◉ Total anggota: *${parts.length}*\n✦ Admin: *${admins.length}*\n◉ Member: *${parts.length - admins.length}*\n♕ Owner grup: *${owner ? '@' + shown(owner) : '-'}*\n💬 Pesan tercatat: *${total}* (${days} hari terakhir dipantau)\n⌁ ID: \`${m.chat}\``, owner ? [phoneJid(owner)] : [])
      }

      case 'cekasalmember': {
        const tally = {}; let unknown = 0
        for (const p of parts) { const n = digits(p.phoneNumber || p.jid || (String(p.id).endsWith('@lid') ? '' : p.id)); if (!n) { unknown++; continue } const c = countryOf(n); tally[c] = (tally[c] || 0) + 1 }
        const rows = Object.entries(tally).sort((a, b) => b[1] - a[1])
        return reply(`🌍 *ASAL MEMBER GRUP*\n\n${rows.map(([c, n]) => `• ${c}: ${n}`).join('\n') || '—'}${unknown ? `\n• Tidak diketahui (ID tersembunyi): ${unknown}` : ''}\n\nTotal: ${parts.length}`)
      }

      case 'topchat': {
        const a = ex.getActivity(m.chat)
        if (/^reset$/i.test(args[0] || '')) { a.count = {}; a.since = Date.now(); return reply('✅ Statistik aktivitas grup direset.') }
        const rows = Object.entries(a.count || {}).sort((x, y) => y[1] - x[1]).slice(0, 10)
        if (!rows.length) return reply('Belum ada data aktivitas di grup ini. Data dicatat sejak fitur ini aktif.')
        const total = Object.values(a.count).reduce((x, y) => x + y, 0)
        return send(`*▥ MEMBER PALING AKTIF*\n\n${rows.map(([n, c], i) => `${['🥇', '🥈', '🥉'][i] || `${i + 1}.`} @${n} — ${c} pesan`).join('\n')}\n\nTotal pesan tercatat: ${total}`, rows.map(([n]) => `${n}@s.whatsapp.net`))
      }

      case 'tagsider': {
        const seen = new Set(Object.keys(ex.getActivity(m.chat).seen || {}))
        const silent = parts.filter((p) => !idsOf(p).includes(botNum) && !idsOf(p).some((x) => seen.has(x)))
        if (!silent.length) return reply('Semua member sudah pernah chat. Grup yang hidup! ✦')
        const list = silent.slice(0, 50)
        return send(`${text.trim() || 'Ayo ikut ngobrol, jangan diam saja ya~'}\n\n${list.map((p) => `@${shown(p)}`).join(' ')}${silent.length > list.length ? `\n(+${silent.length - list.length} lainnya)` : ''}`, list.map(phoneJid))
      }

      case 'rules': return send(rulesDb.data.groups[m.chat] || DEFAULT_RULES)
      case 'setrules': {
        const t = (text.trim() || m.quoted?.text || '').trim()
        if (!t) return reply(`Contoh:\n${prefix}setrules 1. Jangan spam\n2. Hormati sesama`)
        rulesDb.data.groups[m.chat] = t; rulesDb.save()
        return reply(`✅ Rules grup diperbarui. Lihat dengan ${prefix}rules`)
      }
      case 'resetrules': { delete rulesDb.data.groups[m.chat]; rulesDb.save(); return reply('✅ Rules kembali ke default.') }

      case 'resetwelcome':
      case 'resetgoodbye': {
        const field = cmd === 'resetwelcome' ? 'welcome' : 'goodbye'
        if (!welcomeStore.get(m.chat)[field]) return reply(`✗ Teks ${field} sudah default.`)
        welcomeStore.set(m.chat, { [field]: undefined })
        return reply(`✅ Teks ${field} dikembalikan ke default.`)
      }

      case 'fullpp': {
        if (!chk.botAdmin) return reply('❌ Jadikan bot admin dulu.')
        const buf = await downloadImage(m)
        if (!buf) return reply(`Reply gambar (atau kirim gambar dengan caption ${prefix}fullpp).`)
        const out = await require('sharp')(buf).resize(720, 720, { fit: 'contain', background: '#ffffff' }).jpeg({ quality: 90 }).toBuffer()
        await sock.updateProfilePicture(m.chat, out)
        return reply('✅ Foto grup diganti (gambar utuh, tidak terpotong).')
      }

      case 'selfthisgc': {
        if (gcmode.isSelf(m.chat)) return reply(`ⓘ Grup ini sudah mode *self*. Buka dengan ${prefix}publicthisgc`)
        gcmode.set(m.chat, 'self')
        return reply(`🔒 *Mode self* untuk grup ini: bot hanya merespons owner.\nGrup lain tidak terpengaruh.\nBuka lagi: ${prefix}publicthisgc`)
      }
      case 'publicthisgc': {
        if (gcmode.isPublic(m.chat)) return reply(`ⓘ Grup ini sudah mode *public*. Tutup dengan ${prefix}selfthisgc`)
        gcmode.set(m.chat, 'public')
        return reply(`🌐 *Mode public* untuk grup ini: semua member bisa pakai bot (walau mode global self).\nGrup lain tidak terpengaruh.\nTutup: ${prefix}selfthisgc`)
      }
    }
  }
}
