// Gestor de case.js por chat (owner):
//   #addcase [categoría]  (responde código / archivo .js, o escribe el código tras el comando)
//   #delcase <comando>
//   #getcase <comando>
//   #listcase
// El código case debe tener la forma:  case 'nombre': case 'alias': { ... break }
// El case nuevo se inserta justo antes de `default:` en case.js.
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import checkSyntax from '../../lib/syntax.js'
import loader from '../../lib/loader.js'

const CASE_FILE = path.join(__dirname, '..', '..', 'case.js')
const TRASH_DIR = path.join(__dirname, '..', '..', 'database', 'trash')
const MAX_BYTES = 100 * 1024
const BOUNDARY = /^ {4}(case\s|default\s*:|\/\/\s*=====)/ // inicio del siguiente bloque (sangría de 4 espacios)

const labelsOf = (line) => [...line.matchAll(/case\s+(['"])(.*?)\1\s*:/g)].map((x) => x[2].toLowerCase())
const backup = () => {
  fs.mkdirSync(TRASH_DIR, { recursive: true })
  const f = path.join(TRASH_DIR, `case-${Date.now()}.js`)
  fs.copyFileSync(CASE_FILE, f)
  return path.basename(f)
}

// -> { start, end, labels } (end exclusivo) para el bloque que contiene `name`
function findBlock(lines, name) {
  const n = name.toLowerCase()
  let start = lines.findIndex((l) => /^ {4}case\s/.test(l) && labelsOf(l).includes(n))
  if (start < 0) return null
  while (start > 0 && /^ {4}case\s+(['"]).*?\1\s*:\s*$/.test(lines[start - 1])) start-- // etiquetas apiladas
  let end = start + 1
  while (end < lines.length && !(BOUNDARY.test(lines[end]) && !/^ {4}case\s+(['"]).*?\1\s*:\s*$/.test(lines[end - 1]))) end++
  while (end > start + 1 && lines[end - 1].trim() === '') end--
  // la cabecera de categoría que queda sola también se elimina
  const isHdr = (l) => /^ {4}\/\/\s*=====/.test(l || '')
  if (start > 0 && isHdr(lines[start - 1]) && (end >= lines.length || BOUNDARY.test(lines[end]) && (isHdr(lines[end]) || /^ {4}default/.test(lines[end])))) start--
  const labels = []
  for (let i = start; i < end; i++) if (/^ {4}case\s/.test(lines[i])) labels.push(...labelsOf(lines[i]))
  return { start, end, labels: [...new Set(labels)] }
}

async function readCode(m, rawBody) {
  const q = m.quoted
  if (q) {
    const doc = q.message?.documentMessage || q.message?.documentWithCaptionMessage?.message?.documentMessage
    if (doc) return (await q.download()).toString('utf8')
    if (q.text) return q.text
  }
  return rawBody
}

const reloadSoon = async () => { try { await loader.reloadAll() } catch (e) { console.error('[casemgr] reload:', e.message) } }

export default {
  name: 'addcase',
  alias: ['delcase', 'getcase', 'listcase'],
  category: 'owner',
  owner: true,
  platform: 'whatsapp',
  desc: 'Gestionar case.js por chat (addcase, delcase, getcase, listcase)',

  async run({ m, command, args, reply, prefix }) {
    const src = fs.readFileSync(CASE_FILE, 'utf8')
    const eol = src.includes('\r\n') ? '\r\n' : '\n'
    const lines = src.split(/\r?\n/)

    if (command === 'listcase') {
      const items = loader.getEntries().filter((e) => e.source === 'case')
      if (!items.length) return reply('Aún no hay cases.')
      const by = {}
      for (const e of items) (by[e.category] = by[e.category] || []).push([e.cmd, ...e.alias].join('/'))
      return reply(`*LISTA DE CASES* (${items.length})\n\n` + Object.keys(by).map((c) => `*${c}*\n${by[c].join(', ')}`).join('\n\n'))
    }

    if (command === 'getcase') {
      if (!args[0]) return reply(`Ejemplo: ${prefix}getcase say`)
      const b = findBlock(lines, args[0])
      if (!b) return reply(`El case "${args[0]}" no se encontró. Consulta ${prefix}listcase`)
      return reply(lines.slice(b.start, b.end).join('\n'))
    }

    if (command === 'delcase') {
      if (!args[0]) return reply(`Ejemplo: ${prefix}delcase say`)
      const b = findBlock(lines, args[0])
      if (!b) return reply(`El case "${args[0]}" no se encontró. Consulta ${prefix}listcase`)
      const next = lines.slice(0, b.start).concat(lines.slice(b.end))
      // ordenar líneas vacías dobles
      const out = next.join(eol).replace(/(\r?\n){3,}/g, eol + eol)
      const err = checkSyntax(out)
      if (err) return reply('❌ Error al eliminar, el resultado tiene error de sintaxis (case.js sin cambios):\n' + err)
      const bk = backup()
      fs.writeFileSync(CASE_FILE, out)
      await reloadSoon()
      return reply(`🗑️ Case eliminado: ${b.labels.join(', ')}\nRespaldo: database/trash/${bk}`)
    }

    // ---------- addcase ----------
    const raw = m.text.replace(/^\S+[ \t]*/, '')
    let code = String(await readCode(m, raw).catch((e) => { throw new Error('No se pudo leer el archivo: ' + e.message) }) || '')
    code = code.replace(/^```(?:js|javascript)?\s*\n?/i, '').replace(/\n?```\s*$/, '').replace(/\r\n/g, '\n')

    // primera palabra sin "case" = categoría opcional
    let category = ''
    const first = code.trimStart().match(/^([\w-]+)[ \t]*\n/)
    if (first && first[1] !== 'case' && first[1] !== 'default') { category = first[1].toLowerCase(); code = code.trimStart().slice(first[0].length) }
    code = code.replace(/^\s*\n/, '').trimEnd()

    if (!code) return reply(`Ejemplo:\n${prefix}addcase tools\ncase 'halo': {\n  await reply('¡Hola!')\n  break\n}`)
    if (Buffer.byteLength(code) > MAX_BYTES) return reply('Código demasiado grande (máx. 100 KB).')
    if (!/^\s*case\s+(['"]).+?\1\s*:/.test(code)) return reply("El código debe empezar con  case 'nombre': { ... }")
    if (/^\s*default\s*:/m.test(code)) return reply('No incluyas `default:` — case.js ya tiene uno.')

    const newLabels = [...code.matchAll(/^\s*case\s+(['"])(.*?)\1\s*:/gm)].map((x) => x[2].toLowerCase())
    const existing = new Set(lines.flatMap((l) => (/^ {4}case\s/.test(l) ? labelsOf(l) : [])))
    const dup = newLabels.filter((l) => existing.has(l))
    if (dup.length) return reply(`❌ Ya existe en case.js: ${dup.join(', ')}\nElimínalo primero con ${prefix}delcase ${dup[0]}`)
    const shadow = newLabels.filter((l) => loader.findPlugin(l))
    // sangría de 4 espacios si no la tiene
    const pad = /^ {4}/.test(code) ? '' : '    '
    const body = code.split('\n').map((l) => (l.trim() ? pad + l : l)).join('\n')
    const block = (category ? `    // ===== CATEGORY: ${category} =====\n` : '') + body

    const di = lines.map((l, i) => (/^ {4}default\s*:/.test(l) ? i : -1)).filter((i) => i >= 0).pop()
    if (di === undefined) return reply('No se encontró `default:` en case.js, no se puede insertar.')
    const out = lines.slice(0, di).concat(block.split('\n'), [''], lines.slice(di)).join(eol)
    const err = checkSyntax(out)
    if (err) return reply('❌ Error de sintaxis, case.js sin cambios:\n' + err)

    const bk = backup()
    fs.writeFileSync(CASE_FILE, out)
    await reloadSoon()
    return reply(`✅ Case añadido: ${newLabels.join(', ')}${category ? ` (categoría ${category})` : ''}${shadow.length ? `\n⚠️ Hay un plugin con el mismo nombre (${shadow.join(', ')}); el plugin tiene prioridad sobre el case.` : ''}\nRespaldo: database/trash/${bk}`)
  }
}
