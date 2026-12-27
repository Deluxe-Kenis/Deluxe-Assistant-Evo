// Sugerencias / request / feedback al owner (port de Haimiya MD).
//   #saran <texto>   (alias: #request #feedback #usul)   -> envía al owner, recibe número #id
//   #saranku         (alias: #cekrequest #statussaran)   -> ver el estado de tu sugerencia
// El owner responde con #setsaran / #listsaran (plugins/owner/setsaran.js).
import sr from '../../lib/saran.js'

const CEK = new Set(['saranku', 'statussaran', 'cekrequest'])

export default {
  name: 'saran',
  alias: ['request', 'feedback', 'usul', 'saranku', 'statussaran', 'cekrequest'],
  category: 'main',
  desc: 'Envía sugerencias/feedback al owner y revisa su estado (#saranku)',

  async run({ sock, m, command, text, prefix, reply }) {
    const ids = [m.sender, ...(m.altIds || [])]

    if (CEK.has(command)) {
      const list = sr.milik(ids)
      if (!list.length) return reply('Todavía no has enviado ninguna sugerencia.')
      const baris = list.map((x) => `*#${x.id}* ${sr.STATUS[x.status]}\n${x.teks.slice(0, 120)}${x.teks.length > 120 ? '…' : ''}${x.catatan ? `\n💬 Owner: ${x.catatan}` : ''}`)
      return reply(`📋 *TUS SUGERENCIAS*\n\n${baris.join('\n\n')}`)
    }

    if (!text) return reply(`Ejemplo: ${prefix}${command} añade una función de horóscopo diario\n\nRevisa el estado de tus sugerencias: ${prefix}saranku`)
    const r = sr.kirim(ids, m.sender, m.pushName, text)
    if (!r.ok) return reply(`⚠️ ${r.msg}`)
    await sr.notifOwner(sock, r.item, prefix).catch(() => null)
    return reply(`✅ Sugerencia enviada con el número *#${r.item.id}*.\nRevisa su estado cuando quieras con *${prefix}saranku*.`)
  }
}
