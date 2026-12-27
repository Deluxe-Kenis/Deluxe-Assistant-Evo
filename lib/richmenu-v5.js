// Menu RICH V5 — kartu HTML tema biru: banner anime, info bot, kategori lipat.
// Banner memakai foto menu bot (assets/thumbnail.jpg), jadi ikut berubah lewat .setthumb
// Aktif lewat:  .setmenu rich v5
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import config from './config.js'
import _m62 from './util.js'
const { runtime } = _m62
import cats from './hm/categories.js'
import _m63 from './thumb.js'
const { getThumb } = _m63

const MAX_BYTES = 1350 * 1024

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

async function bannerUri() {
  try {
    const thumb = await getThumb()
    if (!thumb) return ''
    const buf = await require('sharp')(thumb).resize(720, 405, { fit: 'cover', position: 'attention' }).jpeg({ quality: 78 }).toBuffer()
    return 'data:image/jpeg;base64,' + buf.toString('base64')
  } catch (e) { console.log('[RICHV5] banner dilewati:', e.message); return '' }
}

function build({ botName, info, list, open, img }) {
  const rows = info.map(([k, v]) => `<div class="row"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')
  const body = list.map((c) => `<details${open === c.id || open === 'all' ? ' open' : ''}><summary>${esc(c.title)}<i>${c.cmds.length}</i></summary><div class="cmds">${c.cmds.map((x) => `<code>${esc(x)}</code>`).join('')}</div></details>`).join('')
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:system-ui,sans-serif;color:#eaf4ff;background:radial-gradient(circle at 80% 0,#0b3fbf 0,#04102e 45%,#01040c 100%);padding:10px}
.card{border:1px solid #1e7bff;border-radius:14px;overflow:hidden;box-shadow:0 0 18px #0a6cff99;background:#020817cc}
img{width:100%;display:block}
h1{text-align:center;font-style:italic;letter-spacing:3px;font-size:24px;padding:10px 0 2px;text-shadow:0 0 6px #fff,0 0 18px #1e90ff,0 0 32px #0050ff}
p{text-align:center;font-size:11px;color:#7fbfff;letter-spacing:4px;padding-bottom:10px}
.box{margin:8px;padding:8px 10px;border-left:3px solid #27a7ff;background:#0a1c4480;border-radius:6px}
.row{display:flex;justify-content:space-between;gap:8px;font-size:13px;padding:3px 0}
.row span{color:#7fbfff}
details{margin:8px;border:1px solid #1557c9;border-radius:9px;background:linear-gradient(90deg,#071a45,#030a1f)}
summary{list-style:none;cursor:pointer;padding:11px 12px;font-weight:700;font-size:13px;display:flex;justify-content:space-between}
details[open]{box-shadow:0 0 12px #1e90ff88}
summary i{font-style:normal;background:#0d6efd;border-radius:20px;padding:1px 9px;font-size:11px}
.cmds{display:flex;flex-wrap:wrap;gap:5px;padding:0 10px 10px}
code{font-size:11px;background:#0c2a66;border:1px solid #2b7de9;border-radius:5px;padding:3px 7px}
</style></head><body><div class="card">${img ? `<img src="${img}" alt="">` : ''}
<h1>${esc(botName)}</h1><p>RÁPIDO &bull; ESTABLE &bull; POTENTE</p><div class="box">${rows}</div>${body}<p style="padding-top:6px">Escribe el comando en el chat</p></div></body></html>`
}

async function send(ctx, sub) {
  const { sock, m, prefix, isOwner } = ctx
  const { groups, order } = require('./richmenu').collect(isOwner)
  if (!order.length) return false

  const botName = config.get('botName') || global.botName || 'Haimiya MD'
  const key = String(sub || '').trim().toLowerCase()
  const open = key === 'all' ? 'all' : order.find((c) => c.toLowerCase() === key) || ''
  const list = order.map((c) => ({
    id: c,
    title: cats.canon(c) === String(c).toLowerCase() ? cats.labelOf(c) : String(c).toUpperCase(),
    cmds: groups.get(c).map((e) => prefix + e.cmd)
  }))
  let version = '1.0.0'
  try { version = require('../package.json').version || version } catch {}
  const info = [
    ['Nombre', m.pushName || 'Usuario'],
    ['Versión', 'v' + version],
    ['Funciones', list.reduce((a, c) => a + c.cmds.length, 0)],
    ['Modo', config.get('mode') === 'self' ? 'Privado' : 'Público'],
    ['Prefijo', prefix],
    ['Tiempo activo', runtime(process.uptime())],
    ['Hora', new Date().toLocaleTimeString('es-ES', { timeZone: config.get('timezone') || 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' })]
  ]

  let html = build({ botName, info, list, open, img: await bannerUri() })
  if (Buffer.byteLength(html) > MAX_BYTES) html = build({ botName, info, list, open, img: '' })
  if (Buffer.byteLength(html) > MAX_BYTES) return false

  try { await require('./rich-rvo/richui.cjs').sendHtml(sock, m.chat, html, botName); return true } catch (e) {
    console.log('[RICHV5] sendHtml gagal, coba pengirim cadangan:', e.message)
  }
  await require('./richcard').sendHtmlCard(sock, m, html, botName)
  return true
}

const _exports = { send, build }

export default _exports
export { _exports as 'module.exports' }
