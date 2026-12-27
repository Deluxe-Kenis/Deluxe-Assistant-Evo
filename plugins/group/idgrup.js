// Muestra el ID del grupo (solo owner) — port de Haimiya MD.
export default {
  platform: 'whatsapp',
  name: 'idgrup',
  alias: ['groupid'],
  category: 'group',
  group: true,
  owner: true,
  desc: 'Ver el ID (JID) de este grupo',
  async run({ m, reply }) { return reply(m.chat) }
}
