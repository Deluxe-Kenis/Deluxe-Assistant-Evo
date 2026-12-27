// .sticker (.s) foto/video -> stiker | .toimg stiker -> foto | .take pack|author ganti nama stiker
import sharp from 'sharp'
import _m134 from '../../lib/basic/media.js'
const { mediaOf } = _m134
import st from '../../lib/basic/sticker.js'
import sv from '../../lib/basic/stickervideo.js'

export default {
  platform: 'whatsapp',
  name: 'sticker',
  command: ['sticker', 's', 'stiker', 'toimg', 'tovideo', 'take', 'swm'],
  multi: true,
  hidden: ['s', 'stiker', 'swm'],
  category: 'maker',
  desc: 'Stiker',
  descs: {
    sticker: 'Foto / video (maks 10 dtk) jadi stiker (.s)',
    toimg: 'Stiker jadi foto / video (.toimg pisah = gambar & suara terpisah)',
    tovideo: 'Stiker animasi / bersuara jadi video',
    take: 'Ganti nama stiker (.take pack|author)'
  },

  async run({ sock, m, command, text, reply, prefix, config }) {
    const media = mediaOf(m)

    if (command === 'toimg' || command === 'tovideo') {
      if (media?.kind !== 'sticker') return reply(`Reply stiker dengan ${prefix}${command}`)
      const webp = await media.download()
      const audio = media.audio ? await media.audio() : null
      const split = /^(pisah|split)$/i.test(text.trim())
      const send = (content) => sock.sendMessage(m.chat, content, { quoted: m.msg })
      const moving = media.animated || (await sharp(webp).metadata()).pages > 1

      // suara + .pisah: gambar/video dan audionya dikirim sendiri-sendiri
      if (audio && split) {
        if (moving) await send({ video: await sv.toVideo(webp, null), mimetype: 'video/mp4' })
        else await send({ image: await sharp(webp).png().toBuffer() })
        return send({ audio: await sv.toMp3(audio), mimetype: 'audio/mpeg' })
      }
      if (audio || moving) {
        const caption = audio ? `Mau dipisah? ${prefix}${command} pisah` : 'Suara tidak ditemukan di stiker ini.'
        return send({ video: await sv.toVideo(webp, audio), mimetype: 'video/mp4', caption })
      }
      if (command === 'tovideo') return reply(`Stiker ini diam dan tanpa suara. Pakai ${prefix}toimg.`)
      return send({ image: await sharp(webp).png().toBuffer() })
    }

    const renaming = command === 'take' || command === 'swm'
    const allowed = renaming ? ['sticker'] : ['image', 'video', 'sticker']
    if (!media || !allowed.includes(media.kind)) {
      return reply(renaming ? `Reply stiker dengan ${prefix}${command} pack|author` : `Reply atau kirim foto/video dengan caption ${prefix}${command}`)
    }
    if (media.kind === 'video' && media.seconds > 15) return reply('Video maksimal 15 detik (yang dipakai 10 detik pertama).')

    let [pack, author] = renaming ? text.split('|').map((s) => s.trim()) : []
    pack = pack || config.get('packname') || 'Haimiya MD'
    author = author ?? config.get('author') ?? ''

    const buf = await media.download()
    const webp = media.kind === 'video' ? await st.fromVideo(buf) : media.kind === 'image' ? await st.fromImage(buf) : buf
    await sock.sendMessage(m.chat, { sticker: await st.setExif(webp, pack, author) }, { quoted: m.msg })
  }
}
