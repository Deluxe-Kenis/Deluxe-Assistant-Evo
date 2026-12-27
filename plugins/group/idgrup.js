// Tampilkan ID grup (khusus owner) — port Haimiya MD.
export default {
  platform: 'whatsapp',
  name: 'idgrup',
  alias: ['groupid'],
  category: 'group',
  group: true,
  owner: true,
  desc: 'Lihat ID (JID) grup ini',
  async run({ m, reply }) { return reply(m.chat) }
}
