// Shim: meniru API engine Rzx (wrapPlugin / wrapClassic / oneCommand / te) agar plugin Rzx jalan apa adanya di Haimiya.
export const te = (prefix = '.', command = '', _name = '') => `❌ Gagal menjalankan ${prefix}${command}. Coba lagi nanti.`

export function wrapPlugin(config = {}, handler) {
  const fn = (m, ctx) => handler(m, ctx)
  fn.command = [].concat(config.name || [], config.alias || []).map(x => String(x).toLowerCase())
  fn.description = config.description
  fn.config = config
  return fn
}

export function wrapClassic(handler) {
  const fn = (m, ctx) => handler(m, ctx)
  fn.command = handler.command
  fn.help = handler.help
  fn.tags = handler.tags
  return fn
}

export function oneCommand(fn, name, _opts = {}) {
  const cmds = new Set([String(name).toLowerCase(), ...[].concat(fn.command || []).map(x => String(x).toLowerCase())])
  fn.command = [...cmds]
  return fn
}
