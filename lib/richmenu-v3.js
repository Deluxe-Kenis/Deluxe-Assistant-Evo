// Menu RICH V3 — kartu HTML bergaya gelap-merah dengan welcome splash, profil, info bot, dan kategori yang bisa dicari.
// Desain kartu: Kaneki MD / YannRzy Tech (template menu.html), disesuaikan & di-rename untuk Haimiya MD.
// Template: lib/rich-rvo/richv3.html (penanda /*DATA_START*/ ... /*DATA_END*/ diisi data di bawah).
// Data kategori/perintah memakai loader Haimiya (collect() di lib/richmenu.js), jadi otomatis ikut bertambah.
// Aktif lewat:  .setmenu rich v3   (config menuCard = 'v3'). Gagal -> return false, lalu menu lama/teks dipakai.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import os from 'os'
import path from 'path'
import config from './config.js'
import users from './users.js'
import limit from './limit.js'
import _m60 from './util.js'
const { greeting, runtime } = _m60
import cats from './hm/categories.js'
import _m61 from './thumb.js'
const { getThumb } = _m61

const TEMPLATE = path.join(__dirname, 'rich-rvo', 'richv3.html')
const DATA_RE = /\/\*DATA_START\*\/[\s\S]*?\/\*DATA_END\*\//
const MAX_BYTES = 1350 * 1024 // di atas ini WhatsApp diam-diam membuang pesan

let tplCache = { mtime: 0, html: '' }
function loadTemplate() {
  const mtime = fs.statSync(TEMPLATE).mtimeMs
  if (tplCache.mtime !== mtime) tplCache = { mtime, html: fs.readFileSync(TEMPLATE, 'utf8') }
  if (!DATA_RE.test(tplCache.html)) throw new Error('los marcadores DATA_START/DATA_END no existen en richv3.html')
  return tplCache.html
}

// JSON aman untuk disisipkan di <script> (tanpa </script>, tanpa pemisah baris unicode)
const safeJson = (obj) => JSON.stringify(obj)
  .replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028|\u2029/g, '')

async function bannerUri(thumb) {
  if (!thumb) return ''
  try {
    const sharp = require('sharp')
    const buf = await sharp(thumb).resize(760, 428, { fit: 'cover', position: 'attention' }).jpeg({ quality: 78 }).toBuffer()
    return 'data:image/jpeg;base64,' + buf.toString('base64')
  } catch (e) { console.log('[RICHV3] gagal proses banner:', e.message); return '' }
}

async function avatarOf(sock, jid) {
  try {
    const richui = require('./rich-rvo/richui.cjs')
    const url = await Promise.race([sock.profilePictureUrl(jid, 'image'), new Promise((r) => setTimeout(() => r(''), 4000))])
    if (!url) return ''
    const r = await fetch(url)
    if (!r.ok) return ''
    const uri = await richui.avatarUri(Buffer.from(await r.arrayBuffer()))
    return uri && uri.length <= 16000 ? uri : '' // foto besar = kartu ikut besar; pakai gambar kosong
  } catch { return '' }
}

async function sendHtml(sock, m, html, label) {
  try { await require('./rich-rvo/richui.cjs').sendHtml(sock, m.chat, html, label); return true } catch (e) {
    console.log('[RICHV3] sendHtml gagal, coba pengirim cadangan:', e.message)
  }
  try { await require('./richcard').sendHtmlCard(sock, m, html, label); return true } catch (e) {
    console.log('[RICHV3] pengirim cadangan gagal:', e.message); return false
  }
}

// sub: undefined (menu utama) | nama kategori (langsung dibuka di kartu)
async function send(ctx, sub) {
  const { sock, m, prefix, isOwner, isPremium } = ctx
  const { collect } = require('./richmenu')
  const botName = config.get('botName') || global.botName || 'Haimiya MD'
  const { groups, order } = collect(isOwner)
  if (!order.length) return false

  const key = String(sub || '').trim().toLowerCase()
  const open = order.find((c) => c.toLowerCase() === key) || ''
  const label = (c) => (cats.canon(c) === String(c).toLowerCase() ? cats.labelOf(c) : String(c).toUpperCase())

  const categories = order.map((c) => ({
    name: label(c),
    emoji: cats.iconOf(c),
    total: groups.get(c).length,
    cmds: groups.get(c).map((e) => e.cmd)
  }))
  const total = categories.reduce((a, c) => a + c.total, 0)

  const ids = [m.sender, ...(m.altIds || [])]
  const reg = (() => { try { return users.get(ids) } catch { return null } })()
  const unlimited = !!(isOwner || isPremium)
  let limitLeft = '∞'
  try { if (!unlimited) { const s = limit.status(ids, false); limitLeft = Math.max(0, s.max - s.used) } } catch {}
  const userCount = (() => { try { return users.list().length } catch { return 0 } })()
  const mode = String(config.get('mode') || 'public') === 'self' ? 'Privado' : 'Público'
  const pn = ids.find((j) => /@s\.whatsapp\.net$/.test(String(j))) || m.sender
  const number = String(pn).split('@')[0].split(':')[0]
  const rss = process.memoryUsage().rss
  const owner = String(global.ownerName || config.get('ownerName') || '-')
  const creator = String(config.get('credit') || global.ownerName || 'Haimiya MD')
  let version = '1.0.0'
  try { version = require('../package.json').version || version } catch {}

  const [photo, avatar] = await Promise.all([bannerUri(await getThumb().catch(() => null)), avatarOf(sock, m.sender)])

  const data = {
    bot: botName,
    footer: `${botName} • ${prefix} • ${creator}`,
    creator,
    name: (reg && reg.name) || m.pushName || number,
    prefix,
    mode,
    photo,
    overlayVideo: '',
    open: open ? label(open) : '',
    features: total,
    commands: total,
    welcomeAudio: String(config.get('menuWelcomeAudio') || ''),
    info: [
      ['Versión', version],
      ['Tiempo activo', runtime(process.uptime())],
      ['Node', process.version],
      ['Plataforma', os.platform()],
      ['Memoria', `${Math.round(rss / 1048576)} MB / ${(os.totalmem() / 1073741824).toFixed(1)} GB`],
      ['Categorías', String(order.length)],
      ['Usuarios', String(userCount || '-')],
      ['Prefijo', prefix],
      ['Owner', owner],
      ['Modo', mode]
    ],
    profile: {
      name: (reg && reg.name) || m.pushName || number,
      number,
      photo: avatar,
      status: isOwner ? 'OWNER' : isPremium ? 'PREMIUM' : 'MIEMBRO',
      device: m.isGroup ? 'Grupo' : 'Privado',
      stats: [['Límite', String(limitLeft)], ['Saludo', greeting(config.get('timezone'))], ['Chat', m.isGroup ? 'Grupo' : 'Privado']]
    },
    categories
  }

  const html = loadTemplate().replace(DATA_RE, () => `/*DATA_START*/${safeJson(data)}/*DATA_END*/`)
  const size = Buffer.byteLength(html)
  if (size > MAX_BYTES) { console.log(`[RICHV3] kartu ${Math.round(size / 1024)} KB > ${Math.round(MAX_BYTES / 1024)} KB, WhatsApp bisa membuangnya`); return false }
  const ok = await sendHtml(sock, m, html, 'Menú Rich')
  console.log(`[RICHV3] ${ok ? 'terkirim' : 'GAGAL'} ${Math.round(size / 1024)} KB`)
  return ok
}

const _exports = { send }

export default _exports
export { _exports as 'module.exports' }
