// #cekfitur <comando> — muestra el archivo, línea, categoría y requisitos de una función.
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
  desc: 'Buscar la ubicación del archivo de una función (#cekfitur menu)',

  async run({ text, prefix, reply, config }) {
    let name = String(text || '').trim().split(/\s+/)[0].toLowerCase()
    if (!name) return reply(`*UBICACIÓN DE FUNCIÓN*\n\nEjemplo:\n${prefix}cekfitur menu\n${prefix}cekfitur sticker`)
    for (const p of [].concat(config.get('prefix') || []).filter(Boolean).sort((a, b) => b.length - a.length)) {
      if (name.startsWith(p.toLowerCase()) && name.length > p.length) { name = name.slice(p.length); break }
    }

    const plugin = loader.findPlugin(name)
    if (plugin) {
      const file = loader.fileOf(plugin)
      const rel = file ? path.relative(ROOT, file).replace(/\\/g, '/') : '(archivo no rastreado)'
      let line = ''
      try { const src = fs.readFileSync(file, 'utf8'); const i = src.search(/\bname\s*:|\bcommand\s*:/); if (i >= 0) line = ` (línea ${lineOf(src, i)})` } catch {}
      const cmds = [...new Set([plugin.name, ...(plugin.alias || []), ...(plugin.command || [])].filter(Boolean))]
      const flags = ['owner', 'premium', 'group', 'private', 'limit', 'hidden'].filter((f) => plugin[f])
      return reply(`*UBICACIÓN DE FUNCIÓN: ${name}*\n\n📁 *${rel}*${line}\n-▢ *command:* ${cmds.join(', ')}\n-▢ *categoría:* ${plugin.category || '-'}` + (flags.length ? `\n-▢ *requisitos:* ${flags.join(', ')}` : ''))
    }

    // función en case.js
    try {
      const file = path.join(ROOT, 'case.js')
      const src = fs.readFileSync(file, 'utf8')
      const re = new RegExp(`case\\s+['"]${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"]\\s*:`)
      const i = src.search(re)
      if (i >= 0) return reply(`*UBICACIÓN DE FUNCIÓN: ${name}*\n\n📁 *case.js* (línea ${lineOf(src, i)})\n-▢ *tipo:* case`)
    } catch {}

    const similar = [...new Set(loader.getEntries().flatMap((e) => [e.cmd, ...(e.alias || [])]))].filter((c) => c.includes(name)).sort().slice(0, 15)
    return reply(`La función *${name}* no se encontró.` + (similar.length ? `\n\nQuizá quisiste decir:\n${similar.map((c) => `• ${c}`).join('\n')}` : ''))
  }
}
