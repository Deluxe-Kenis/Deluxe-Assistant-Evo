// .cekfitur <command> — tunjukkan file, baris, kategori & syarat dari sebuah fitur.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import loader from '../../lib/loader.js'

const ROOT = path.join(__dirname, '..', '..')
const lineOf = (src, index) => src.slice(0, index).split('\n').length

export default {
  name: 'cekfitur',
  category: 'owner',
  owner: true,
  desc: 'Cari lokasi file sebuah fitur (.cekfitur menu)',

  async run({ text, prefix, reply, config }) {
    let name = String(text || '').trim().split(/\s+/)[0].toLowerCase()
    if (!name) return reply(`*CEK LOKASI FITUR*\n\nContoh:\n${prefix}cekfitur menu\n${prefix}cekfitur sticker`)
    for (const p of [].concat(config.get('prefix') || []).filter(Boolean).sort((a, b) => b.length - a.length)) {
      if (name.startsWith(p.toLowerCase()) && name.length > p.length) { name = name.slice(p.length); break }
    }

    const plugin = loader.findPlugin(name)
    if (plugin) {
      const file = loader.fileOf(plugin)
      const rel = file ? path.relative(ROOT, file).replace(/\\/g, '/') : '(file tidak terlacak)'
      let line = ''
      try { const src = fs.readFileSync(file, 'utf8'); const i = src.search(/\bname\s*:|\bcommand\s*:/); if (i >= 0) line = ` (baris ${lineOf(src, i)})` } catch {}
      const cmds = [...new Set([plugin.name, ...(plugin.alias || []), ...(plugin.command || [])].filter(Boolean))]
      const flags = ['owner', 'premium', 'group', 'private', 'limit', 'hidden'].filter((f) => plugin[f])
      return reply(`*LOKASI FITUR: ${name}*\n\n📁 *${rel}*${line}\n-▢ *command:* ${cmds.join(', ')}\n-▢ *kategori:* ${plugin.category || '-'}` + (flags.length ? `\n-▢ *syarat:* ${flags.join(', ')}` : ''))
    }

    // fitur di case.js
    try {
      const file = path.join(ROOT, 'case.js')
      const src = fs.readFileSync(file, 'utf8')
      const re = new RegExp(`case\\s+['"]${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"]\\s*:`)
      const i = src.search(re)
      if (i >= 0) return reply(`*LOKASI FITUR: ${name}*\n\n📁 *case.js* (baris ${lineOf(src, i)})\n-▢ *tipe:* case`)
    } catch {}

    const similar = [...new Set(loader.getEntries().flatMap((e) => [e.cmd, ...(e.alias || [])]))].filter((c) => c.includes(name)).sort().slice(0, 15)
    return reply(`Fitur *${name}* tidak ditemukan.` + (similar.length ? `\n\nMungkin maksudmu:\n${similar.map((c) => `• ${c}`).join('\n')}` : ''))
  }
}
