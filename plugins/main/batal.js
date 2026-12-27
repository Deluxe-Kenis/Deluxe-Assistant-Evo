// .batal — batalkan input yang sedang ditunggu (lihat .isi)
import pending from '../../lib/pending.js'

export default {
  platform: 'whatsapp',
  name: 'batal',
  alias: ['cancelinput'],
  category: 'main',
  hidden: true,
  desc: 'Batalkan input yang sedang ditunggu bot',

  async run({ m, reply }) {
    return reply(pending.clear(m) ? '✅ Dibatalkan.' : 'Tidak ada input yang sedang ditunggu.')
  }
}
