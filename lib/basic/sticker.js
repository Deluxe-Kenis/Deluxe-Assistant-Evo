// Buat stiker webp + nama pack/author (chunk EXIF).
import sharp from 'sharp'
import ffm from '../hm/ffm.js'

const BOX = { r: 0, g: 0, b: 0, alpha: 0 }

function chunk(id, data) {
  const head = Buffer.alloc(8)
  head.write(id, 0, 'ascii')
  head.writeUInt32LE(data.length, 4)
  return Buffer.concat([head, data, Buffer.alloc(data.length % 2)])
}

// Tulis / ganti EXIF. Berlaku untuk webp diam maupun animasi.
async function setExif(webp, pack, author) {
  const chunks = []
  for (let i = 12; i + 8 <= webp.length;) {
    const id = webp.toString('ascii', i, i + 4)
    const len = webp.readUInt32LE(i + 4)
    chunks.push({ id, data: Buffer.from(webp.subarray(i + 8, i + 8 + len)) })
    i += 8 + len + (len % 2)
  }
  let vp8x = chunks.find((c) => c.id === 'VP8X')
  if (!vp8x) {
    const { width, height, hasAlpha } = await sharp(webp).metadata()
    const data = Buffer.alloc(10)
    if (hasAlpha) data[0] |= 0x10
    data.writeUIntLE(width - 1, 4, 3)
    data.writeUIntLE(height - 1, 7, 3)
    vp8x = { id: 'VP8X', data }
    chunks.unshift(vp8x)
  }
  vp8x.data[0] |= 0x08

  const json = Buffer.from(JSON.stringify({ 'sticker-pack-id': 'reze-md', 'sticker-pack-name': pack, 'sticker-pack-publisher': author, emojis: [''] }))
  const tiff = Buffer.from([0x49, 0x49, 0x2a, 0, 8, 0, 0, 0, 1, 0, 0x41, 0x57, 7, 0, 0, 0, 0, 0, 22, 0, 0, 0])
  tiff.writeUInt32LE(json.length, 14)

  const body = Buffer.concat([
    Buffer.from('WEBP'),
    ...chunks.filter((c) => c.id !== 'EXIF').map((c) => chunk(c.id, c.data)),
    chunk('EXIF', Buffer.concat([tiff, json]))
  ])
  return chunk('RIFF', body)
}

const fromImage = (buf) => sharp(buf).rotate().resize(512, 512, { fit: 'contain', background: BOX }).webp({ quality: 85 }).toBuffer()

// Video/GIF -> stiker animasi; turunkan kualitas sampai muat (±1 MB).
async function fromVideo(buf) {
  let out
  for (const [fps, quality] of [[15, 50], [12, 35], [10, 20]]) {
    out = await ffm.run(buf, 'webp', (i, o) => ['-t', '10', '-i', i,
      '-vf', `fps=${fps},scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=black@0`,
      '-c:v', 'libwebp_anim', '-quality', String(quality), '-loop', '0', '-an', o])
    if (out.length <= 1000 * 1024) break
  }
  return out
}

const _exports = { setExif, fromImage, fromVideo }

export default _exports
export { _exports as 'module.exports' }
