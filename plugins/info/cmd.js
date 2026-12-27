/*
 * Plugin : cmd — detalle de comandos y búsqueda de funciones (estilo reze).
 *   #cmd <comando>       detalle: categoría, función, alias, uso, requisitos
 *   #carifitur <palabra> busca comandos por nombre / alias / descripción / categoría
 * Fuente de datos: loader.getEntries() (todos los plugins + case.js), así que sigue el hot reload.
 */
import loader from '../../lib/loader.js'

const names = (e) => [e.cmd, ...(e.alias || [])].map((x) => String(x).toLowerCase())

function score(e, words) {
  const n = names(e), desc = String(e.desc || '').toLowerCase(), cat = String(e.category || '').toLowerCase()
  let total = 0
  for (const w of words) {
    let s = 0
    if (n.includes(w)) s = 100
    else if (n.some((x) => x.startsWith(w))) s = 60
    else if (n.some((x) => x.includes(w))) s = 40
    if (desc.includes(w)) s += 20
    if (cat === w) s += 10
    else if (!s && cat.includes(w)) s += 5
    if (!s) return 0 // todas las palabras deben coincidir
    total += s
  }
  return total
}

export default {
  name: 'cmd',
  alias: ['cekcmd', 'carifitur', 'caricmd', 'cari'],
  category: 'info',
  desc: 'Ver el detalle de un comando o buscar funciones',

  async run({ command, args, prefix, isOwner, platform, reply }) {
    const searching = command === 'carifitur' || command === 'caricmd' || command === 'cari'
    const pfx = String(prefix || '.').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const q = args.join(' ').toLowerCase().replace(new RegExp(`^${pfx}`), '').trim()

    const visible = loader.getEntries().filter((e) => !e.hidden && (isOwner || !e.owner) && (!e.platform || [].concat(e.platform).includes(platform || 'whatsapp')))

    if (!q) {
      return reply(
        `*BUSCAR COMANDOS* 🔎\n\n` +
        `${prefix}cmd <comando> → detalle y uso\n` +
        `${prefix}carifitur <palabra> → buscar comandos\n\n` +
        `Ejemplo:\n${prefix}cmd play\n${prefix}carifitur sticker\n\n` +
        `Total: ${visible.length} comandos. Ver todos: ${prefix}allmenu`
      )
    }

    const search = () =>
      visible
        .map((e) => [e, score(e, q.split(/\s+/))])
        .filter(([, s]) => s > 0)
        .sort((a, b) => b[1] - a[1] || a[0].cmd.localeCompare(b[0].cmd))
        .map(([e]) => e)

    if (searching) {
      const found = search()
      if (!found.length) return reply(`No hay comandos que coincidan con "${q}". Prueba otra palabra o mira ${prefix}allmenu.`)
      const shown = found.slice(0, 15)
      return reply(
        `*RESULTADOS DE BÚSQUEDA* 🔎\n"${q}" • ${found.length} coincidencia(s)\n\n` +
        shown.map((e) => `• ${prefix}${e.cmd}${e.desc ? ` — ${e.desc}` : ` _(${e.category})_`}`).join('\n') +
        `\n\nⓘ Detalle: ${prefix}cmd <comando>` +
        (found.length > shown.length ? `\n(${found.length - shown.length} más no se muestran, afina la búsqueda)` : '')
      )
    }

    // detalle de un comando (nombre principal o alias)
    const word = q.split(/\s+/)[0]
    const e = visible.find((x) => names(x).includes(word))
    if (!e) {
      const sim = search().slice(0, 5)
      return reply(
        `El comando "${word}" no se encontró.` +
        (sim.length ? `\n\nQuizá quisiste decir:\n${sim.map((x) => `• ${prefix}${x.cmd}`).join('\n')}` : `\n\nPrueba ${prefix}carifitur <palabra>.`)
      )
    }
    const p = loader.findPlugin(e.cmd) || {}
    const alias = (e.alias || []).filter((a) => a !== e.cmd)
    const syarat = [e.owner && 'Solo owner', p.premium && 'Solo premium', e.group && 'Solo en grupos', p.admin && 'Debe ser admin del grupo', p.private && 'Solo chat privado', p.limit && 'Usa límite'].filter(Boolean)
    return reply(
      `*${prefix}${e.cmd.toUpperCase()}*\n\n` +
      [
        `Categoría : ${e.category}`,
        e.desc && `Función   : ${e.desc}`,
        alias.length && `Alias     : ${alias.map((a) => prefix + a).join(', ')}`,
        `Uso       : ${prefix}${e.cmd}${p.usage ? ' ' + p.usage : ''}`,
        syarat.length && `Requisitos : ${syarat.join(' • ')}`
      ].filter(Boolean).join('\n') +
      `\n\nⓘ Comandos similares: ${prefix}menu ${e.category}`
    )
  }
}
