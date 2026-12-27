// .catbox / .litterbox / .catboxdel / .catboxalbum — logika: lib/catbox.cjs (by Rizky Muhammad Yusuf)
import catbox from '../../lib/catbox.cjs'
import _media from '../../lib/basic/media.js'
const { mediaOf } = _media

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'video/mp4': 'mp4', 'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'application/pdf': 'pdf' }

export default {
  platform: 'whatsapp',
  name: 'catbox',
  alias: ['litterbox', 'catboxdel', 'catboxalbum'],
  category: 'tools',
  desc: 'Upload catbox/litterbox (.catbox reply media / url, .litterbox 1h|12h|24h|72h)',

  async run({ m, command, args, prefix, isOwner, reply }) {
    // userhash = rahasia akun, hanya dipakai untuk owner
    const userhash = isOwner ? (global.catboxUserhash || '') : ''
    let res

    if (command === 'catboxdel') {
      if (!isOwner) return reply('Khusus owner.')
      res = await catbox.hapus(args, { userhash })
    } else if (command === 'catboxalbum') {
      if (!isOwner) return reply('Khusus owner.')
      const [judul, ...files] = args
      res = await catbox.albumBuat({ judul, files, userhash })
    } else if (command === 'catbox' && /^https?:\/\//i.test(args[0] || '')) {
      res = await catbox.uploadUrl(args[0], { userhash })
    } else {
      const media = mediaOf(m)
      if (!media) return reply(`Reply media dengan ${prefix}catbox atau ${prefix}litterbox 24h\nLink: ${prefix}catbox https://...\nOwner: ${prefix}catboxdel nama.jpg | ${prefix}catboxalbum Judul a.jpg b.jpg`)
      if (media.size > 100 * 1024 * 1024) return reply('File terlalu besar (maks 100MB).')
      const ext = EXT[media.mime] || 'bin'
      const input = { buffer: await media.download(), namaFile: `kureza-${Date.now()}.${ext}` }
      res = command === 'litterbox' ? await catbox.sementara(input, args[0] || '24h') : await catbox.upload(input, { userhash })
    }

    if (!res.status) return reply('Gagal: ' + res.result)
    return reply(res.result.url ? `Upload berhasil\n${res.result.url}` : `Selesai\n${res.result.pesanServer}`)
  }
}
