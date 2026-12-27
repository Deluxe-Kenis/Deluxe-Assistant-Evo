// #status — estado de la conexión, tráfico de mensajes salientes y recursos del bot (port de Haimiya MD). Solo owner.
import bs from '../../lib/botstats.js'
import loader from '../../lib/loader.js'
import config from '../../lib/config.js'
import _m121 from '../../lib/util.js'
const { runtime } = _m121

const bytes = (n) => {
  n = Number(n) || 0
  const u = ['B', 'KB', 'MB', 'GB']
  const i = Math.min(u.length - 1, n ? Math.floor(Math.log(n) / Math.log(1024)) : 0)
  return `${(n / 1024 ** i).toFixed(i ? 1 : 0)} ${u[i]}`
}
const pct = (a, b) => (b > 0 ? Math.min(100, Math.round((a / b) * 100)) : 0)
const barOf = (p, len = 10) => { const f = Math.round((p / 100) * len); return `${'█'.repeat(f)}${'░'.repeat(len - f)} ${p}%` }
const ago = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000))
  return s < 60 ? `hace ${s} s` : s < 3600 ? `hace ${Math.floor(s / 60)} min` : `hace ${Math.floor(s / 3600)} h`
}

export default {
  name: 'status',
  alias: ['botstatus'],
  category: 'main',
  owner: true,
  desc: 'Estado del bot: conexión, tráfico de mensajes salientes, RAM',

  async run({ sock, reply, platform }) {
    bs.install(sock) // si no se instaló desde index.js, empieza a contar desde ahora
    const o = bs.outgoing()
    const mem = process.memoryUsage()
    const connected = !!(sock && sock.user && sock.user.id)
    const number = connected ? String(sock.user.id).split('@')[0].split(':')[0] : '-'
    const st = bs.getStats()
    let fitur = 0
    try { fitur = loader.getEntries().length } catch {}
    const mode = String(config.get('mode') || 'public')

    let out =
`╭━━━〔 *ESTADO DEL BOT* 〕━━━⬣
┃ ✦ Estado : ${connected ? '🟢 Conectado' : '🔴 Desconectado'}
╰━━━━━━━━━━━━━━━━⬣

╭─▣「 *CONEXIÓN* 」▣─╮
│ ✦ Plataforma : ${platform || 'whatsapp'}
│ ✦ Número : ${number}
│ ✦ Modo : ${mode}
│ ✦ Uptime : ${runtime(process.uptime())}
│ ✦ Reconexiones : ${Math.max(0, o.reconnects - 1)}x
╰─➤

╭─▣「 *MENSAJES SALIENTES* 」▣─╮
│ ✦ 1 minuto : ${o.m1}
│ ✦ Chat más activo : ${o.busiest} por minuto
│ ✦ 5 minutos : ${o.m5}
│ ✦ 1 hora : ${o.m60}
│ ✦ Total desde el inicio : ${o.total}
│ ✦ Mensajes ligeros : ${o.light}
│ ✦ Envíos fallidos : ${o.failed}
│ ✦ Último envío : ${o.lastAt ? ago(Date.now() - o.lastAt) : '-'}
│ ✦ Promedio de envío : ${o.avgMs} ms
╰─➤

╭─▣「 *RECURSOS* 」▣─╮
│ ✦ RAM del proceso : ${bytes(mem.rss)}
│ ✦ Heap : ${bytes(mem.heapUsed)} / ${bytes(mem.heapTotal)}
│   ${barOf(pct(mem.heapUsed, mem.heapTotal))}
│ ✦ Funciones activas : ${fitur}
│ ✦ Comandos procesados : ${st.total.toLocaleString('es-ES')} (hoy ${st.today.toLocaleString('es-ES')})
╰─➤`
    if (o.lastError) out += `\n\n⚠️ Último error de envío (${ago(Date.now() - o.lastError.t)}):\n${o.lastError.msg}`
    return reply(out)
  }
}
