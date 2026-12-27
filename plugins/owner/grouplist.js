// Daftar grup tempat bot berada (nama, jumlah member, ID grup).
export default {
  platform: 'whatsapp',
  name: 'grouplist',
  category: 'owner',
  owner: true,
  desc: 'Daftar grup tempat bot berada',

  async run({ sock, reply }) {
    const groups = Object.values(await sock.groupFetchAllParticipating()).sort((a, b) => String(a.subject).localeCompare(String(b.subject)))
    if (!groups.length) return reply('Bot belum ada di grup mana pun.')
    const lines = groups.map((g, i) => `${i + 1}. ${g.subject}\n   ${g.participants.length} member • ${g.id}`)
    let buf = `*DAFTAR GRUP* (${groups.length})\n`
    for (const l of lines) {
      if ((buf + '\n' + l).length > 3500) { await reply(buf); buf = '' }
      buf += (buf ? '\n' : '') + l
    }
    if (buf) await reply(buf)
  }
}
