// .removebg (foto) -> PNG transparan | .removebg stiker -> langsung jadi stiker
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import _m235 from '../../lib/basic/media.js'
const { mediaOf } = _m235
import st from '../../lib/basic/sticker.js'

let busy = false

export default {
  platform: 'whatsapp',
  name: 'removebg',
  alias: ['rmbg', 'nobg', 'hapusbg'],
  category: 'tools',
  limit: true,
  desc: 'Hapus background foto (.removebg stiker = jadi stiker)',

  async run(ctx) {
    const { sock, m, command, prefix, text, config, isOwner, isPremium } = ctx
    const cancel = (msg) => {
      require('../../lib/limit').refund([m.sender, ...m.altIds], isOwner || isPremium)
      return ctx.reply(msg)
    }
    const media = mediaOf(m)
    if (!media || !['image', 'sticker'].includes(media.kind)) return cancel(`Reply atau kirim foto dengan caption ${prefix}${command}`)
    if (busy) return cancel('Masih memproses foto lain, coba sebentar lagi.')
    busy = true
    try {
      await ctx.react('⏳')
      const png = await require('../../lib/basic/removebg').removeBackground(await media.download(), config.get('removebgModel') || 'lite')
      if (/^(stiker|sticker|s)$/i.test(text.trim())) {
        const webp = await st.fromImage(png)
        await sock.sendMessage(m.chat, { sticker: await st.setExif(webp, config.get('packname') || 'Haimiya MD', config.get('author') || '') }, { quoted: m.msg })
      } else {
        // dikirim sebagai dokumen supaya transparansinya tidak hilang
        await sock.sendMessage(m.chat, { document: png, mimetype: 'image/png', fileName: 'tanpa-background.png' }, { quoted: m.msg })
      }
      await ctx.react('✅')
    } catch (e) {
      await ctx.react('❌')
      return cancel(`Gagal: ${e.message}`)
    } finally {
      busy = false
    }
  }
}
