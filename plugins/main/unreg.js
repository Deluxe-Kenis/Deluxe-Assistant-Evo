// #unreg — elimina tu propio registro
import users from '../../lib/users.js'

export default {
  name: 'unreg',
  alias: ['batalreg', 'unregister'],
  category: 'main',
  desc: 'Cancelar el registro',

  async run({ m, reply, prefix }) {
    const ids = [m.sender, ...m.altIds]
    if (!users.unregister(ids)) return reply('Todavía no estás registrado.')
    return reply(`Registro eliminado. Escribe ${prefix}daftar para registrarte de nuevo.`)
  }
}
