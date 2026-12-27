// .unreg — hapus pendaftaran sendiri
import users from '../../lib/users.js'

export default {
  name: 'unreg',
  alias: ['batalreg', 'unregister'],
  category: 'main',
  desc: 'Batalkan pendaftaran',

  async run({ m, reply, prefix }) {
    const ids = [m.sender, ...m.altIds]
    if (!users.unregister(ids)) return reply('Kamu belum terdaftar.')
    return reply(`Pendaftaran dihapus. Ketik ${prefix}daftar untuk daftar ulang.`)
  }
}
