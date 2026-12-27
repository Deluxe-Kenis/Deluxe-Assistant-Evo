// Owner: gestionar las sugerencias recibidas.
//   #listsaran [menunggu|diproses|selesai|ditolak]
//   #setsaran <id> <diproses|selesai|ditolak|hapus> [nota]   -> el usuario recibe aviso automático
//   #setsaran on|off                                         -> activar/desactivar la función de sugerencias
import sr from '../../lib/saran.js'

export default {
  platform: 'whatsapp',
  name: 'setsaran',
  alias: ['listsaran'],
  category: 'owner',
  owner: true,
  desc: 'Gestionar sugerencias recibidas (#listsaran, #setsaran <id> <estado> [nota], #setsaran on|off)',

  async run({ sock, command, text, prefix, reply }) {
    if (command === 'listsaran') {
      const status = String(text || '').trim().toLowerCase()
      if (status && !sr.STATUS[status]) return reply(`El estado debe ser uno de: ${Object.keys(sr.STATUS).join(', ')}`)
      const list = sr.daftar(status || null)
      if (!list.length) return reply('No hay sugerencias.')
      const baris = list.map((x) => `*#${x.id}* ${sr.STATUS[x.status]} • ${x.nama} (${x.nums[0] || '-'})\n${x.teks.slice(0, 160)}${x.teks.length > 160 ? '…' : ''}`)
      return reply(`📩 *LISTA DE SUGERENCIAS* (${list.length})\n\n${baris.join('\n\n')}`)
    }

    const [id, status, ...rest] = String(text || '').trim().split(/\s+/)
    if (/^(on|off)$/i.test(id || '')) {
      sr.setCfg({ on: id.toLowerCase() === 'on' })
      return reply(`✅ La función de sugerencias ahora está *${id.toLowerCase() === 'on' ? 'ACTIVA' : 'INACTIVA'}*.`)
    }
    if (!id || !status) return reply(`Ejemplo: ${prefix}setsaran 3 diproses en progreso\nEstados: ${Object.keys(sr.STATUS).join(', ')}, hapus\n\nFunción de sugerencias: ${sr.cfg().on ? 'ACTIVA' : 'INACTIVA'} (${prefix}setsaran on|off)`)
    const r = sr.set(id, status.toLowerCase(), rest.join(' '))
    if (!r.ok) return reply(`⚠️ ${r.msg}`)
    if (r.hapus) return reply(`🗑️ Sugerencia #${id} eliminada.`)
    await sock.sendMessage(r.item.jid, {
      text: `📢 *ACTUALIZACIÓN DE TU SUGERENCIA #${r.item.id}*\n\nEstado: ${sr.STATUS[r.item.status]}${r.item.catatan ? `\n💬 Nota del owner: ${r.item.catatan}` : ''}\n\n"${r.item.teks.slice(0, 200)}"`
    }).catch(() => null)
    return reply(`✅ Sugerencia #${r.item.id} → ${sr.STATUS[r.item.status]}. El usuario ya fue avisado.`)
  }
}
