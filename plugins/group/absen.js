// Asistencia grupal (port de Haimiya MD).
//   .absen mulai [título]  (admin)   .absen / .hadir  -> marcar presente   .absen cek   .absen hapus (admin)
import mod from '../../lib/group/moderation.js'

export default {
  platform: 'whatsapp',
  name: 'absen',
  alias: ['hadir', 'mulaiabsen', 'cekabsen', 'hapusabsen'],
  category: 'group',
  group: true,
  desc: 'Asistencia grupal (#absen mulai, #hadir, #absen cek, #absen hapus)',

  async run({ sock, m, command, args, reply, isOwner, prefix }) {
    let sub = (args[0] || '').toLowerCase()
    if (command === 'mulaiabsen') sub = 'mulai'
    else if (command === 'cekabsen') sub = 'cek'
    else if (command === 'hapusabsen') sub = 'hapus'
    else if (command === 'hadir') sub = 'hadir'
    const data = mod.getRaw(m.chat, 'absen', null)
    const fmt = (d) => `*📋 ${d.title}*\nInicio: ${new Date(d.start).toLocaleString('id-ID', { timeZone: global.timezone || 'Asia/Jakarta' })}\n\nPresentes (${d.list.length}):\n` + (d.list.length ? d.list.map((n, i) => `${i + 1}. @${n}`).join('\n') : '-')
    const send = (d) => sock.sendMessage(m.chat, { text: fmt(d), mentions: d.list.map((n) => n + '@s.whatsapp.net') }, { quoted: m.msg })

    if (sub === 'mulai' || sub === 'start') {
      const check = await mod.requireAdmin(sock, m, isOwner)
      if (check.error) return reply(`❌ ${check.error}`)
      const title = args.slice(1).join(' ').trim() || 'Asistencia'
      const d = { title, start: Date.now(), list: [] }
      mod.setRaw(m.chat, 'absen', d)
      return reply(`✅ Asistencia "${title}" iniciada.\nEscribe *${prefix}hadir* para registrarte.`)
    }
    if (sub === 'hapus' || sub === 'stop' || sub === 'selesai') {
      const check = await mod.requireAdmin(sock, m, isOwner)
      if (check.error) return reply(`❌ ${check.error}`)
      if (!data) return reply('No hay ninguna asistencia activa.')
      await send(data)
      mod.setRaw(m.chat, 'absen', null)
      return reply('🗑️ Asistencia finalizada y eliminada.')
    }
    if (!data) return reply(`No hay ninguna asistencia activa.\nAdmin: ${prefix}absen mulai <título>`)
    if (sub === 'cek' || sub === 'list') return send(data)
    const n = mod.num(m.sender)
    if (data.list.includes(n)) return reply('Ya estás registrado en la asistencia.')
    data.list.push(n)
    mod.setRaw(m.chat, 'absen', data)
    return send(data)
  }
}
