// .volume <1-500>%  (reply audio)      .volvideo <1-500>%  (reply video)
// Premium / owner. Butuh ffmpeg (sudah ada lewat ffmpeg-static / installer).
import fs from 'fs'
import os from 'os'
import path from 'path'
import _m277 from 'child_process'
const { execFile } = _m277
import _m278 from 'util'
const { promisify } = _m278
import _m279 from '../../lib/hm/ffm.js'
const { resolveBin } = _m279
const run = promisify(execFile)

export default {
  platform: 'whatsapp',
  name: 'volume',
  alias: ['volvideo'],
  category: 'tools',
  desc: 'Ubah volume audio / video (.volume 150%, reply media)',

  async run({ sock, m, command, text, prefix, isPremium, reply }) {
    if (!isPremium) return reply('❌ Fitur ini khusus premium / owner.')
    const isVideo = command === 'volvideo'
    const want = isVideo ? 'videoMessage' : 'audioMessage'
    const src = m.quoted?.type === want ? m.quoted : m.type === want ? m : null
    if (!src) return reply(`❌ Reply ${isVideo ? 'video' : 'audio'} yang mau diubah volumenya!\nContoh: ${prefix}${command} 150%`)

    const mt = String(text || '').trim().match(/^(\d+(?:\.\d+)?)%?$/)
    if (!mt) return reply(`❌ Format salah! Pakai angka persen.\nContoh: ${prefix}${command} 50%  atau  ${prefix}${command} 200%`)
    const percent = parseFloat(mt[1])
    if (!(percent >= 1 && percent <= 500)) return reply('❌ Volume harus antara 1% sampai 500%')

    const stamp = `${process.pid}_${Date.now()}`
    const inFile = path.join(os.tmpdir(), `vol_${stamp}_in`)
    const outFile = path.join(os.tmpdir(), `vol_${stamp}_out.${isVideo ? 'mp4' : 'mp3'}`)
    try {
      fs.writeFileSync(inFile, await src.download())
      const af = `volume=${percent / 100}`
      const args = isVideo
        ? ['-y', '-i', inFile, '-c:v', 'copy', '-af', af, outFile]
        : ['-y', '-i', inFile, '-af', af, '-c:a', 'libmp3lame', '-q:a', '2', outFile]
      await run(resolveBin('ffmpeg'), args, { timeout: 180000, maxBuffer: 20 * 1024 * 1024 })
      const data = fs.readFileSync(outFile)
      if (isVideo) await sock.sendMessage(m.chat, { video: data, mimetype: 'video/mp4', caption: `✅ Volume video: ${percent}%` }, { quoted: m.msg })
      else await sock.sendMessage(m.chat, { audio: data, mimetype: 'audio/mpeg' }, { quoted: m.msg })
    } catch (e) {
      console.error('[volume]', e)
      await reply(`❌ Gagal: ${String(e.message || e).split('\n')[0]}`)
    } finally {
      for (const f of [inFile, outFile]) try { fs.unlinkSync(f) } catch {}
    }
  }
}
