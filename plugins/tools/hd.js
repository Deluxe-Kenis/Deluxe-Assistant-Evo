// .hd (foto) & .hdvid (video) - reply media, atau kirim dengan caption perintah.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import fs from 'fs'
import os from 'os'
import path from 'path'
import _m199 from '../../lib/basic/media.js'
const { mediaOf } = _m199

const VIDEO_CMDS = ['hdvid', 'hdvideo']
let videoBusy = false // encode video berat: satu per satu

export default {
  platform: 'whatsapp',
  name: 'hd',
  alias: ['remini', 'hdfoto', ...VIDEO_CMDS],
  category: 'tools',
  limit: true,
  desc: 'Perjernih foto (.hd) / video (.hdvid, premium)',

  async run(ctx) {
    const { sock, m, command, prefix, isOwner, isPremium, mess } = ctx
    // handler sudah memotong limit sebelum run(); kembalikan kalau tidak jadi diproses
    const cancel = (text) => {
      require('../../lib/limit').refund([m.sender, ...m.altIds], isOwner || isPremium)
      return ctx.reply(text)
    }
    const wantVideo = VIDEO_CMDS.includes(command)
    const media = mediaOf(m)
    const isVideo = media?.kind === 'video'
    if (!media || !['image', 'video'].includes(media.kind)) {
      return cancel(`Reply atau kirim ${wantVideo ? 'video' : 'foto'} dengan caption ${prefix}${command}`)
    }
    if (isVideo && !isOwner && !isPremium) return cancel(mess.premium || 'HD video khusus premium.')
    if (isVideo && videoBusy) return cancel('Masih ada video lain yang diproses, coba sebentar lagi.')

    const { enhanceImageHd, enhanceVideoHd, formatBytes } = require('../../lib/basic/hd')
    await ctx.react('⏳')
    if (!isVideo) {
      const res = await enhanceImageHd(await media.download())
      await sock.sendMessage(m.chat, {
        image: res.buffer,
        caption: `HD ${res.origWidth}×${res.origHeight} → ${res.width}×${res.height}\n${res.engine} • ${formatBytes(res.buffer.length)}`
      }, { quoted: m.msg })
    } else {
      videoBusy = true
      let dir
      try {
        dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hd-'))
        const input = path.join(dir, 'in.bin')
        const output = path.join(dir, 'out.mp4')
        fs.writeFileSync(input, await media.download())
        const res = await enhanceVideoHd(input, output)
        await sock.sendMessage(m.chat, {
          video: fs.readFileSync(output),
          mimetype: 'video/mp4',
          caption: `HD ${res.origWidth}×${res.origHeight} → ${res.width}×${res.height}\n${res.mode} • ${formatBytes(res.size)}`
        }, { quoted: m.msg })
      } finally {
        videoBusy = false
        if (dir) fs.rmSync(dir, { recursive: true, force: true })
      }
    }
    await ctx.react('✅')
  }
}
