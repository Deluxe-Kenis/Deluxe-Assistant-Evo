import { pathToFileURL } from 'node:url'
// Gestor de plugins por chat (owner):
//   #addplugin <categoría/nombre>   (responde código / archivo .js, o escribe el código tras el nombre)
//   #delplugin <categoría/nombre | comando>
//   #getplugin <categoría/nombre | comando>   -> envía el archivo .js
//   #listplugin [categoría]
// Alias: addfitur, delfitur, getfitur, listfitur
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import vm from 'vm'
import loader from '../../lib/loader.js'

const PLUGIN_DIR = path.join(__dirname, '..')
const TRASH_DIR = path.join(__dirname, '..', '..', 'database', 'trash')
const MAX_BYTES = 300 * 1024
const DEFAULT_CATEGORY = 'tools'
const PROTECTED = new Set(['owner/pluginmgr.js']) // no borrar este gestor por chat

const SEG = /^[A-Za-z0-9][A-Za-z0-9_-]*$/

function walk(dir, base = dir) {
  let out = []
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, f.name)
    if (f.isDirectory()) out = out.concat(walk(full, base))
    else if (f.name.endsWith('.js')) out.push(path.relative(base, full).split(path.sep).join('/'))
  }
  return out.sort()
}

// "categoría/nombre" | "nombre" | "nombre.js" -> ruta relativa válida o null
function toRel(input, fallbackCategory) {
  const parts = String(input || '').trim().replace(/\\/g, '/').replace(/\.js$/i, '').split('/').filter(Boolean)
  if (!parts.length || parts.length > 2) return null
  if (!parts.every((p) => SEG.test(p))) return null
  if (parts.length === 1 && fallbackCategory) parts.unshift(fallbackCategory)
  return parts.join('/') + '.js'
}

// buscar archivo de plugin: nombre exacto -> (categoría/nombre) -> comando dentro del plugin
function findFile(input) {
  const files = walk(PLUGIN_DIR)
  const q = String(input || '').trim().replace(/\\/g, '/').replace(/\.js$/i, '').toLowerCase()
  if (!q) return null
  const exact = files.find((f) => f.replace(/\.js$/, '').toLowerCase() === q)
  if (exact) return exact
  const byBase = files.filter((f) => !path.basename(f).startsWith('_') && path.basename(f, '.js').toLowerCase() === q)
  if (byBase.length === 1) return byBase[0]
  if (byBase.length > 1) return { ambiguous: byBase }
  const re = new RegExp(`['"\`]${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"\`]`, 'i')
  const byCmd = files.filter((f) => {
    if (path.basename(f).startsWith('_')) return false
    try { return re.test(fs.readFileSync(path.join(PLUGIN_DIR, f), 'utf8').slice(0, 4000)) } catch { return false }
  })
  if (byCmd.length === 1) return byCmd[0]
  if (byCmd.length > 1) return { ambiguous: byCmd }
  return null
}

import syntaxError from '../../lib/syntax.js'

async function readCode(m, rawBody) {
  const q = m.quoted
  if (q) {
    const doc = q.message?.documentMessage || q.message?.documentWithCaptionMessage?.message?.documentMessage
    if (doc) return (await q.download()).toString('utf8')
    if (q.text) return q.text
  }
  return rawBody
}

const ADD = ['addplugin', 'addfitur']
const DEL = ['delplugin', 'delfitur']
const GET = ['getplugin', 'getfitur']
const LIST = ['listplugin', 'listfitur', 'plugins']

export default {
  name: 'addplugin',
  alias: [...ADD.slice(1), ...DEL, ...GET, ...LIST],
  category: 'owner',
  owner: true,
  platform: 'whatsapp',
  desc: 'Gestionar plugins por chat (addplugin, delplugin, getplugin, listplugin)',

  async run({ sock, m, command, args, reply, prefix }) {
    // ---------- LIST ----------
    if (LIST.includes(command)) {
      const files = walk(PLUGIN_DIR).filter((f) => !path.basename(f).startsWith('_'))
      const filter = (args[0] || '').toLowerCase()
      const shown = filter ? files.filter((f) => f.toLowerCase().startsWith(filter + '/')) : files
      if (!shown.length) return reply(filter ? `No hay plugins en la categoría "${filter}".` : 'Aún no hay plugins.')
      const groups = {}
      for (const f of shown) { const [c, ...r] = f.split('/'); const k = r.length ? c : 'otros'; (groups[k] = groups[k] || []).push(path.basename(f, '.js')) }
      const body = Object.keys(groups).sort().map((c) => `*${c}* (${groups[c].length})\n${groups[c].join(', ')}`).join('\n\n')
      return reply(`*LISTA DE PLUGINS* (${shown.length})\n\n${body}`)
    }

    // ---------- ADD ----------
    if (ADD.includes(command)) {
      // tomar el cuerpo en bruto para no perder los saltos de línea del código
      const raw = m.text.replace(/^\S+\s*/, '')
      const nameArg = args[0]
      if (!nameArg) return reply(`Ejemplo:\n${prefix}${command} tools/halo  (responde código / archivo .js)\n${prefix}${command} halo  (categoría por defecto: ${DEFAULT_CATEGORY})`)
      const rel = toRel(nameArg, DEFAULT_CATEGORY)
      if (!rel) return reply('Nombre no válido. Usa solo letras/números/_/-, formato: categoría/nombre')
      if (path.basename(rel).startsWith('_')) return reply('El nombre del archivo no puede empezar con "_" (no se cargaría).')

      let body = raw.slice(raw.indexOf(nameArg) + nameArg.length).replace(/^[ \t]*\r?\n?/, '')
      let code
      try { code = await readCode(m, body) } catch (e) { return reply('No se pudo leer el archivo: ' + e.message) }
      code = String(code || '').replace(/^```(?:js|javascript)?\s*\n?/i, '').replace(/\n?```\s*$/, '').trim()
      if (!code) return reply('Código vacío. Responde a un mensaje con código / archivo .js, o escribe el código después del nombre.')
      if (Buffer.byteLength(code) > MAX_BYTES) return reply('Código demasiado grande (máx. 300 KB).')
      const err = syntaxError(code)
      if (err) return reply('❌ Error de sintaxis, plugin no guardado:\n' + err)

      const target = path.join(PLUGIN_DIR, rel)
      if (!target.startsWith(PLUGIN_DIR + path.sep)) return reply('Ruta no válida.')
      const existed = fs.existsSync(target)
      const old = existed ? fs.readFileSync(target) : null
      fs.mkdirSync(path.dirname(target), { recursive: true })
      fs.writeFileSync(target, code + '\n')

      // validación: debe exportar { name, run }
      let meta
      try {
        meta = (await import(pathToFileURL(target).href + '?cek=' + Date.now())).default
        if (!meta || !meta.name || typeof meta.run !== 'function') throw new Error('el plugin debe exportar un objeto con name y run()')
      } catch (e) {
        if (old) fs.writeFileSync(target, old); else fs.rmSync(target, { force: true })
        return reply('❌ Plugin rechazado, se restauró como estaba:\n' + e.message)
      }
      await loader.load()
      const cmd = String(meta.name).toLowerCase()
      const active = loader.findPlugin(cmd) === meta || !!loader.findPlugin(cmd)
      return reply(`✅ Plugin ${existed ? 'actualizado' : 'añadido'}: *${rel}*\nComando: ${prefix}${cmd}${active ? '' : '\n⚠️ El nombre del comando choca con otro plugin, revisa #listplugin'}`)
    }

    // ---------- DEL / GET: necesitan objetivo ----------
    const target = args[0]
    if (!target) return reply(`Ejemplo: ${prefix}${command} tools/halo  o  ${prefix}${command} halo`)
    const found = findFile(target)
    if (!found) return reply(`El plugin "${target}" no se encontró. Consulta ${prefix}listplugin`)
    if (typeof found === 'object') return reply(`El nombre "${target}" es ambiguo, elige uno:\n${found.ambiguous.map((f) => '• ' + f.replace(/\.js$/, '')).join('\n')}`)
    const full = path.join(PLUGIN_DIR, found)

    if (GET.includes(command)) {
      const buf = fs.readFileSync(full)
      await sock.sendMessage(m.chat, { document: buf, mimetype: 'application/javascript', fileName: path.basename(found) }, { quoted: m.msg })
      return
    }

    // DEL
    if (path.basename(found) === 'index.js') return reply(`*${found}* contiene todos los plugins de una categoría. Borra la parte del comando directamente en ese archivo.`)
    if (PROTECTED.has(found)) return reply('Este plugin está protegido (gestor de plugins) y no se puede borrar por chat.')
    fs.mkdirSync(TRASH_DIR, { recursive: true })
    const trash = path.join(TRASH_DIR, `${found.replace(/\//g, '__').replace(/\.js$/, '')}-${Date.now()}.js`)
    fs.copyFileSync(full, trash)
    fs.rmSync(full, { force: true })
    await loader.load()
    return reply(`🗑️ Plugin eliminado: *${found}*\nCopia de respaldo: database/trash/${path.basename(trash)}`)
  }
}
