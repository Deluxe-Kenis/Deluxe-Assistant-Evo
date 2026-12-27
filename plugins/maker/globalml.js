// Canvas "Top Global ML V2" karya Razeerh (lib/canvas/globalML.js).
// .globalml Nama|NomorGlobal|rank|totalGame|totalMCL   (rank boleh dikosongkan) - reply/caption foto
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import _m129 from '../../lib/basic/media.js'
const { mediaOf } = _m129

export default {
  platform: 'whatsapp',
  name: 'globalml',
  alias: ['topglobal', 'topglobalml'],
  category: 'maker',
  limit: true,
  desc: 'Kartu Top Global ML: Nama|No|rank|game|mcl',

  async run(ctx) {
    const { sock, m, command, prefix, text, isOwner, isPremium } = ctx
    const cancel = (msg) => {
      require('../../lib/limit').refund([m.sender, ...m.altIds], isOwner || isPremium)
      return ctx.reply(msg)
    }
    const usage = `Reply atau kirim foto dengan caption:\n${prefix}${command} Nama|1|immortal|1200|80\n\nRank: mythic, honor, glory, immortal (boleh dikosongkan, otomatis dari nomor).`
    const media = mediaOf(m)
    if (!media || media.kind !== 'image' || !text.includes('|')) return cancel(usage)
    try {
      const canvas = require('../../lib/canvas/globalML')
      // kolom "foto" diisi penanda, fotonya diganti buffer (tidak pernah membaca path/URL dari pengguna)
      const { photo, output, ...data } = canvas.parseGlobalMLInput('foto|' + text)
      await ctx.react('⏳')
      const res = await canvas.renderGlobalMLWithMeta({ ...data, photo: await media.download(), format: 'jpg' })
      await sock.sendMessage(m.chat, { image: res.buffer, caption: `Global No. ${data.globalNo} • ${res.meta.rank}` }, { quoted: m.msg })
      await ctx.react('✅')
    } catch (e) {
      return cancel(`Gagal: ${e.message}\n\n${usage}`)
    }
  }
}
