// Perintah admin grup dasar (dari Haimiya MD, ditulis ulang memakai helper reze-md).
import mod from '../../lib/group/moderation.js'
import access from '../../lib/access.js'

const MEMBER = { kick: 'remove', add: 'add', promote: 'promote', demote: 'demote' }
const DONE = { kick: 'dikeluarkan', add: 'ditambahkan', promote: 'jadi admin', demote: 'bukan admin lagi' }

// nomor yang diketik: "+62 812-3456-789" atau "0812..." -> 62812...
function typedNumber(text) {
  let d = String(text).replace(/\D/g, '')
  if (d.startsWith('0')) d = '62' + d.slice(1)
  return d.length >= 8 && d.length <= 16 ? d + '@s.whatsapp.net' : null
}

const idsOf = (p) => [p.id, p.lid, p.jid, p.phoneNumber].filter(Boolean).map(mod.num)
const find = (meta, jid) => (meta.participants || []).find((p) => idsOf(p).includes(mod.num(jid)))

export default {
  platform: 'whatsapp',
  name: 'kick',
  command: ['kick', 'add', 'promote', 'demote', 'open', 'close', 'linkgc', 'resetlinkgc', 'tagall'],
  multi: true,
  category: 'group',
  group: true,
  desc: 'Admin grup',
  descs: {
    kick: 'Keluarkan member (@tag / reply / nomor)',
    add: 'Tambah member (.add 628xx)',
    promote: 'Jadikan admin',
    demote: 'Turunkan admin',
    open: 'Buka grup (semua bisa chat)',
    close: 'Tutup grup (hanya admin)',
    linkgc: 'Ambil link grup',
    resetlinkgc: 'Reset link grup (owner)',
    tagall: 'Tag semua member (.tagall <pesan>)'
  },

  async run({ sock, m, command, text, reply, isOwner, prefix, mess }) {
    if (command === 'resetlinkgc' && !isOwner) return reply(mess.owner)
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const { meta, botAdmin } = check

    if (command === 'tagall') {
      const ids = meta.participants.map((p) => p.id)
      const list = ids.map((j) => `@${j.split('@')[0]}`).join('\n')
      return sock.sendMessage(m.chat, { text: `${text.trim() || 'Tag semua member'}\n\n${list}`, mentions: ids }, { quoted: m.msg })
    }

    if (!botAdmin) return reply('❌ Bot harus jadi admin grup dulu.')

    if (command === 'open' || command === 'close') {
      await sock.groupSettingUpdate(m.chat, command === 'open' ? 'not_announcement' : 'announcement')
      return reply(command === 'open' ? '🔓 Grup dibuka.' : '🔒 Grup ditutup.')
    }
    if (command === 'linkgc') return reply(`https://chat.whatsapp.com/${await sock.groupInviteCode(m.chat)}`)
    if (command === 'resetlinkgc') {
      await sock.groupRevokeInvite(m.chat)
      return reply('✅ Link grup direset.')
    }

    // kick / add / promote / demote
    let targets = m.contextInfo?.mentionedJid || []
    if (!targets.length && m.quoted?.sender) targets = [m.quoted.sender]
    if (!targets.length) targets = text.split(/[,\n]/).map(typedNumber).filter(Boolean)
    if (!targets.length) return reply(`Tag, reply, atau tulis nomornya.\nContoh: ${prefix}${command} ${command === 'add' ? '628xxxx' : '@user'}`)

    const botIds = [sock.user?.id, sock.user?.lid].filter(Boolean).map(mod.num)
    for (const target of [...new Set(targets)]) {
      const p = find(meta, target)
      const jid = p?.id || target
      const tag = `@${mod.num(jid)}`
      const say = (t) => sock.sendMessage(m.chat, { text: t, mentions: [jid] }, { quoted: m.msg })

      if (command === 'add' && p) { await say(`${tag} sudah ada di grup.`); continue }
      if (command !== 'add' && !p) { await say(`${tag} tidak ada di grup.`); continue }
      if (command === 'kick' || command === 'demote') {
        const ids = [jid, ...(p ? [p.lid, p.phoneNumber] : [])].filter(Boolean)
        if (ids.some((x) => botIds.includes(mod.num(x)))) { await say('❌ Itu nomor bot sendiri.'); continue }
        if (access.isOwner(ids) || p?.admin === 'superadmin') { await say(`❌ ${tag} owner bot / pembuat grup, tidak bisa.`); continue }
      }

      try {
        const [res] = (await sock.groupParticipantsUpdate(m.chat, [jid], MEMBER[command])) || []
        const status = String(res?.status || '200')
        if (status === '200') await say(`✅ ${tag} ${DONE[command]}.`)
        else if (command === 'add' && status === '403') await say(`❌ ${tag} membatasi undangan grup. Kirim link grup saja (${prefix}linkgc).`)
        else await say(`❌ Gagal untuk ${tag} (kode ${status}).`)
      } catch (e) {
        await say(`❌ Gagal untuk ${tag}: ${e.message}`)
      }
    }
  }
}
