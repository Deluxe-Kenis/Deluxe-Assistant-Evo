// .polaroid (kirim/reply foto) dan .codesnap (teks/reply kode). Dirender lokal dengan sharp, tanpa API.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const module = { exports: {} }
const exports = module.exports
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

function codeSvg(code) {
  const lines = code.replace(/\t/g, '  ').replace(/[\x00-\x08\x0B-\x1F]/g, '').split('\n').slice(0, 60)
    .map((l) => (l.length > 90 ? l.slice(0, 89) + '…' : l))
  const w = Math.max(480, Math.max(...lines.map((l) => l.length)) * 11 + 140)
  const h = lines.length * 26 + 130
  const rows = lines.map((l, i) => `<text x="60" y="${110 + i * 26}" fill="#5c6b8a" text-anchor="end">${i + 1}</text><text x="80" y="${110 + i * 26}" fill="#e6edf7" xml:space="preserve">${esc(l)}</text>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" font-family="DejaVu Sans Mono, monospace" font-size="18"><rect width="100%" height="100%" fill="#0b3fbf"/><rect x="20" y="20" width="${w - 40}" height="${h - 40}" rx="14" fill="#0e1424"/><circle cx="46" cy="48" r="7" fill="#ff5f56"/><circle cx="68" cy="48" r="7" fill="#ffbd2e"/><circle cx="90" cy="48" r="7" fill="#27c93f"/>${rows}</svg>`
}

async function polaroid(buf) {
  const sharp = require('sharp')
  const { data, info } = await sharp(buf).rotate().resize(720, 900, { fit: 'inside' }).jpeg().toBuffer({ resolveWithObject: true })
  const side = 36
  return sharp({ create: { width: info.width + side * 2, height: info.height + side + 140, channels: 3, background: '#f6f3eb' } })
    .composite([{ input: data, left: side, top: side }])
    .jpeg({ quality: 92 })
    .toBuffer()
}

module.exports = [
  {
    name: 'polaroid',
    command: ['polaroid', 'pola'],
    category: 'maker',
    desc: 'Foto jadi bingkai polaroid (kirim/reply foto)',
    run: async ({ sock, m, prefix, reply }) => {
      const src = m.isImage ? m : m.quoted?.type === 'imageMessage' ? m.quoted : null
      if (!src) return reply(`Kirim atau reply foto dengan ${prefix}polaroid`)
      const image = await polaroid(await src.download())
      await sock.sendMessage(m.chat, { image }, { quoted: m.msg })
    }
  },
  {
    name: 'codesnap',
    command: ['codesnap', 'carbon'],
    category: 'maker',
    desc: 'Screenshot kode bergaya editor (teks/reply)',
    run: async ({ sock, m, text, prefix, reply }) => {
      // ambil dari pesan asli supaya baris baru & indentasi tidak hilang
      const own = String(m.body || m.text || '').replace(/^\S+[ \t]*\n?/, '')
      const code = (own.trim() ? own : String(m.quoted?.text || text || '')).replace(/\s+$/, '')
      if (!code.trim()) return reply(`Contoh: ${prefix}codesnap console.log("halo")\nAtau reply pesan berisi kode.`)
      const image = await require('sharp')(Buffer.from(codeSvg(code))).png().toBuffer()
      await sock.sendMessage(m.chat, { image }, { quoted: m.msg })
    }
  }
]
module.exports.codeSvg = codeSvg

const _exports = module.exports
export default _exports
export { _exports as 'module.exports' }
