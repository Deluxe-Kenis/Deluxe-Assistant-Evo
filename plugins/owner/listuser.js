// .listuser — daftar semua user terdaftar (owner)
import users from '../../lib/users.js'

export default {
  name: 'listuser',
  alias: ['userlist', 'listreg'],
  category: 'owner',
  owner: true,
  desc: 'Lihat daftar user terdaftar',

  async run({ config, reply }) {
    const all = users.list()
    if (!all.length) return reply('Belum ada yang daftar.')
    const tz = config.get('timezone')
    const lines = all
      .sort((a, b) => a[1].regAt - b[1].regAt)
      .map(([num, u], i) => `${i + 1}. ${u.name} (${u.age} th) — ${num}\n   daftar: ${new Date(u.regAt).toLocaleString('id-ID', { timeZone: tz })}`)
    return reply(`*DAFTAR USER TERDAFTAR* (${all.length})\n\n${lines.join('\n')}`)
  }
}
