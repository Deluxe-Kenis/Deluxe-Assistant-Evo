// #batal — cancela la entrada que está esperando el bot (ver #isi)
import pending from '../../lib/pending.js'

export default {
  platform: 'whatsapp',
  name: 'batal',
  alias: ['cancelinput'],
  category: 'main',
  hidden: true,
  desc: 'Cancela la entrada que el bot está esperando',

  async run({ m, reply }) {
    return reply(pending.clear(m) ? '✅ Cancelado.' : 'No hay ninguna entrada pendiente.')
  }
}
