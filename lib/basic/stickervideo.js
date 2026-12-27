// Gabungkan gambar stiker (diam / animasi) + suara jadi satu video MP4.
import sharp from 'sharp'
import ffm from '../hm/ffm.js'

const EVEN = 'scale=trunc(iw/2)*2:trunc(ih/2)*2:flags=lanczos,fps=15,format=yuv420p'

// webp -> { buf, animated, seconds } (png untuk diam, gif untuk animasi)
async function visual(webp) {
  const meta = await sharp(webp, { animated: true }).metadata()
  const animated = (meta.pages || 1) > 1
  const img = sharp(webp, { animated }).flatten({ background: '#000' })
  return {
    animated,
    buf: await (animated ? img.gif() : img.png()).toBuffer(),
    seconds: animated ? (meta.delay || []).reduce((a, b) => a + b, 0) / 1000 : 0
  }
}

async function toVideo(webp, audio) {
  const v = await visual(webp)
  // ada suara: ikut durasi suara (gambar diulang). Tanpa suara: durasi animasi, minimal 3 detik.
  const seconds = (audio ? await ffm.duration(audio) : Math.max(3, v.seconds)) || 15
  const loop = v.animated ? ['-ignore_loop', '0'] : ['-loop', '1']
  return ffm.runMulti(audio ? [v.buf, audio] : [v.buf], 'mp4', (i, o) => [
    ...loop, '-i', i[0],
    ...(audio ? ['-i', i[1], '-map', '0:v:0', '-map', '1:a:0', '-c:a', 'aac', '-b:a', '128k'] : []),
    '-vf', EVEN, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23',
    '-t', String(seconds), '-movflags', '+faststart', o
  ], 240000)
}

const toMp3 = (audio) => ffm.run(audio, 'mp3', (i, o) => ['-i', i, '-vn', '-c:a', 'libmp3lame', '-b:a', '128k', o])

const _exports = { toVideo, toMp3 }

export default _exports
export { _exports as 'module.exports' }
