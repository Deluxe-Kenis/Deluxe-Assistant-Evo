// Lista de grupos donde está el bot (nombre, cantidad de miembros, ID del grupo).
export default {
  platform: 'whatsapp',
  name: 'grouplist',
  category: 'owner',
  owner: true,
  desc: 'Lista de grupos donde está el bot',

  async run({ sock, reply }) {
    const groups = Object.values(await sock.groupFetchAllParticipating()).sort((a, b) => String(a.subject).localeCompare(String(b.subject)))
    if (!groups.length) return reply('El bot todavía no está en ningún grupo.')
    const lines = groups.map((g, i) => `${i + 1}. ${g.subject}\n   ${g.participants.length} miembros • ${g.id}`)
    let buf = `*LISTA DE GRUPOS* (${groups.length})\n`
    for (const l of lines) {
      if ((buf + '\n' + l).length > 3500) { await reply(buf); buf = '' }
      buf += (buf ? '\n' : '') + l
    }
    if (buf) await reply(buf)
  }
}
