// #listuser — lista de todos los usuarios registrados (owner)
import users from '../../lib/users.js'

export default {
  name: 'listuser',
  alias: ['userlist', 'listreg'],
  category: 'owner',
  owner: true,
  desc: 'Ver la lista de usuarios registrados',

  async run({ config, reply }) {
    const all = users.list()
    if (!all.length) return reply('Todavía no hay nadie registrado.')
    const tz = config.get('timezone')
    const lines = all
      .sort((a, b) => a[1].regAt - b[1].regAt)
      .map(([num, u], i) => `${i + 1}. ${u.name} (${u.age} años) — ${num}\n   registro: ${new Date(u.regAt).toLocaleString('es-ES', { timeZone: tz })}`)
    return reply(`*USUARIOS REGISTRADOS* (${all.length})\n\n${lines.join('\n')}`)
  }
}
