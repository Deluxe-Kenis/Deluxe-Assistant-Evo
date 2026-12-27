// #ping / #uptime / #status — tarjeta HTML (uptime en vivo, ping, RAM, CPU) | si falla o está desactivada -> caja de texto ordenada
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import os from 'os'
import config from '../../lib/config.js'
import _m120 from '../../lib/util.js'
const { smallcaps, runtime } = _m120

const bar = (pct, n = 10) => { const f = Math.max(0, Math.min(n, Math.round((pct / 100) * n))); return '▰'.repeat(f) + '▱'.repeat(n - f) }

export default {
  name: 'ping',
  alias: ['speed', 'uptime', 'runtime'], // #status = función aparte (solo owner)
  category: 'main',
  desc: 'Ver ping, uptime, RAM y CPU del bot',

  async run(ctx) {
    const { m, reply } = ctx
    const html = String(config.get('richMenu')).toLowerCase() !== 'false' && (require('../../lib/uimode').isRich() || String(config.get('menuHtml')) === 'true') // tarjeta: modo rich, o forzado con menuHtml = true
    if (html && (ctx.sock && ctx.sock.platform || 'whatsapp') === 'whatsapp') {
      try { if (await require('../../lib/neonmenu').sendStatus(ctx)) return } catch (e) { console.log('[ping] tarjeta falló, usando texto:', e.message) }
    }
    const t = Date.now()
    const total = os.totalmem(), rss = process.memoryUsage().rss
    const ramPct = Math.round((rss / total) * 100)
    const cores = Math.max(1, (os.cpus() || []).length)
    const cpuPct = Math.min(100, Math.round((os.loadavg()[0] / cores) * 100))
    const raw = m && m.msg && m.msg.messageTimestamp
    const ts = Number(raw && raw.low !== undefined ? raw.low : raw || 0)
    let ping = ts ? Date.now() - ts * 1000 : NaN
    if (!Number.isFinite(ping) || ping < 0 || ping > 30000) ping = Date.now() - t
    ping = Math.max(1, Math.round(ping))
    const label = ping < 300 ? 'rápido' : ping < 900 ? 'normal' : 'lento'
    await reply([
      `╭┈┈⬡「 *${smallcaps('estado del bot')}* 」`,
      `┃ ✧ ${smallcaps('ping')}    : ${ping} ms (${label})`,
      `┃ ✧ ${smallcaps('uptime')}  : ${runtime(process.uptime())}`,
      `┃ ✧ ${smallcaps('memoria')} : ${Math.round(rss / 1048576)} MB  ${bar(ramPct)} ${ramPct}%`,
      `┃ ✧ ${smallcaps('cpu')}     : ${bar(cpuPct)} ${cpuPct}% (${cores} núcleos)`,
      `┃ ✧ ${smallcaps('node')}    : ${process.version}`,
      '╰┈┈┈┈┈┈┈┈⬡'
    ].join('\n'))
  }
}
