// Menu RICH HTML (kartu interaktif: kategori, cari fitur, halaman) — di-port dari Haimiya MD (lib/richmenu.js).
// Data kategori/perintah diambil dari loader reze-md (plugin + case.js), jadi menu otomatis ikut bertambah.
// Engine kartu = lib/rich-rvo/richui.cjs (terenkripsi, dipakai apa adanya) + lib/rvo-loader.js + lib/.rvo.key.
// Gagal/dimatikan -> return false, lalu plugin menu memakai menu teks lama.
//   Matikan:  .set richMenu false   |   paksa menu teks sekali:  .menu text
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import config from './config.js'
import loader from './loader.js'
import users from './users.js'
import limit from './limit.js'
import _m65 from './util.js'
const { greeting } = _m65
import cats from './hm/categories.js'
import _m66 from './hm/menuicons.js'
const { cmdIcon } = _m66

const CAP_HOME = 4   // perintah per kategori di tampilan utama (kartu HTML punya batas ukuran)
const CAP_CAT = 60   // perintah di tampilan satu kategori

// Skin kartu menu HTML Rzplus (lib/rich-rvo/polos.css = datar & bersih, rzplus.css = Blue Glass). Dipilih lewat .setmenu polos | rzplus
const SKINS = ['polos', 'rzplus']
function skinCss(id) {
  if (!SKINS.includes(id)) return ''
  try { return require('fs').readFileSync(require('path').join(__dirname, 'rich-rvo', id + '.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '') } catch { return '' }
}

function collect(isOwner) {
  const map = new Map()
  for (const e of loader.getEntries()) {
    if (e.hidden || (e.platform && ![].concat(e.platform).includes('whatsapp'))) continue
    if (e.owner && !isOwner) continue
    if (!map.has(e.category)) map.set(e.category, [])
    map.get(e.category).push(e)
  }
  for (const arr of map.values()) arr.sort((a, b) => a.cmd.localeCompare(b.cmd))
  const order = config.get('categoryOrder') || []
  const keys = [...map.keys()].sort((a, b) => {
    const ia = order.indexOf(a), ib = order.indexOf(b)
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
    return a.localeCompare(b)
  })
  return { groups: map, order: keys }
}

async function avatarOf(richui, sock, jid) {
  try {
    const url = await sock.profilePictureUrl(jid, 'image')
    if (!url) return ''
    const r = await fetch(url)
    if (!r.ok) return ''
    const uri = await richui.avatarUri(Buffer.from(await r.arrayBuffer()))
    return uri && uri.length <= 16000 ? uri : '' // foto besar = kartu ikut besar; pakai inisial
  } catch { return '' }
}

async function sendCard(ctx, sub) {
  const richui = require('./rich-rvo/richui.cjs')
  const { sock, m, prefix, isOwner, isPremium } = ctx
  // engine membaca nama bot dari global
  global.botname = global.namaBot = config.get('botName') || global.botName || 'Bot'
  global.footer = global.botname + ' • ' + (config.get('credit') || 'Haimiya MD')

  const { groups, order } = collect(isOwner)
  const popular = new Set([...order].filter((c) => groups.get(c).length >= 10).sort((a, b) => groups.get(b).length - groups.get(a).length).slice(0, 2))
  const key = String(sub || '').trim().toLowerCase()
  const hit = order.find((c) => c.toLowerCase() === key)
  const start = key === 'all' ? 'all' : hit ? 'cat' : 'home'
  const catList = order.map((c) => {
    const cap = start === 'cat' && c === hit ? CAP_CAT : CAP_HOME
    return {
      id: c,
      icon: cats.iconOf(c),
      label: cats.canon(c) === String(c).toLowerCase() ? cats.labelOf(c) : String(c).toUpperCase(), // alias (mis. main->info) jangan menimpa nama kategori
      desc: cats.descOf(c),
      hot: popular.has(c),
      count: groups.get(c).length,
      items: groups.get(c).slice(0, cap).map((e) => ({ i: cmdIcon({ command: [e.cmd, ...e.alias] }, c), c: e.cmd, d: e.desc || '' }))
    }
  })

  const ids = [m.sender, ...(m.altIds || [])]
  const reg = users.get(ids)
  const unlimited = !!(isOwner || isPremium)
  let limitLeft = '∞'
  try { if (!unlimited) { const s = limit.status(ids, false); limitLeft = Math.max(0, s.max - s.used) } } catch {}
  const total = catList.reduce((a, c) => a + c.count, 0)

  const card = richui.menuApp({
    banner: '', // menu HTML tanpa banner
    prefix,
    start,
    cat: hit || '',
    link: '',
    user: {
      greeting: greeting(config.get('timezone')),
      name: (reg && reg.name) || m.pushName || String(m.sender).split('@')[0],
      status: isOwner ? 'OWNER' : isPremium ? 'PREMIUM' : 'MIEMBRO',
      chat: m.isGroup ? 'Grupo' : 'Privado',
      avatar: await avatarOf(richui, sock, m.sender),
      // reze-md tidak punya sistem level/uang: tampilkan nilai netral supaya tidak muncul "undefined"
      level: 0, pct: 0, exp: '0', expNeed: '0', money: '-', bank: '-',
      limit: limitLeft, rank: 0, rankTotal: 0
    },
    info: { mode: config.get('mode') === 'self' ? 'Privado' : 'Público', users: users.list().length, total, uptime: Math.floor(process.uptime()) },
    cats: catList
  })
  // skin Rzplus (.setmenu polos | rzplus): CSS disisipkan ke kartu karena engine kartu tidak membaca tema sendiri
  const css = skinCss(String(config.get('rzplusSkin') || '').toLowerCase())
  if (css) card.html += '<style>' + css + '</style>'
  await richui.sendHtml(sock, m.chat, card.html, card.label)
  return true
}

// sub: undefined (menu utama) | 'all' | nama kategori | 'text'/'biasa' (paksa menu teks)
async function send(ctx, sub) {
  const key = String(sub || '').trim().toLowerCase()
  if (['text', 'biasa'].includes(key)) return false
  // .uimode text -> menu teks. Paksa kartu sekali walau mode text: .menu rich / .menu html
  const force = ['rich', 'html', 'kartu', 'card'].includes(key)
  if (force) sub = ''
  else if (!require('./uimode').isRich() && String(config.get('menuHtml')).toLowerCase() !== 'true') return false // menuHtml (settings.js): menu selalu kartu HTML walau .uimode text
  if (String(config.get('richMenu')).toLowerCase() === 'false') return false
  if ((ctx.sock && ctx.sock.platform) === 'telegram') return false
  // kartu V6 biru grid (lib/richmenu-v6.js, .setmenu rich v6). Gagal -> lanjut ke kartu di bawah
  if (String(config.get('menuCard') || 'neon').toLowerCase() === 'v6') {
    try { if (await require('./richmenu-v6').send(ctx, sub)) return true } catch (e) { console.log('[RICHV6] gagal, pakai kartu neon:', e.message) }
  }
  // kartu V5 (lib/richmenu-v5.js, .setmenu rich v5). Gagal -> lanjut ke kartu di bawah
  if (String(config.get('menuCard') || 'neon').toLowerCase() === 'v5') {
    try { if (await require('./richmenu-v5').send(ctx, sub)) return true } catch (e) { console.log('[RICHV5] gagal, pakai kartu neon:', e.message) }
  }
  // kartu V4 = port kartu rich reze (lib/richmenu-v4.js, .setmenu rich v4). Gagal -> lanjut ke kartu di bawah
  if (String(config.get('menuCard') || 'neon').toLowerCase() === 'v4') {
    try { if (await require('./richmenu-v4').send(ctx, sub)) return true } catch (e) { console.log('[RICHV4] gagal, pakai kartu neon:', e.message) }
  }
  // kartu V3 (lib/richmenu-v3.js, .setmenu rich v3). Gagal -> lanjut ke kartu neon di bawah
  if (String(config.get('menuCard') || 'neon').toLowerCase() === 'v3') {
    try { if (await require('./richmenu-v3').send(ctx, sub)) return true } catch (e) { console.log('[RICHV3] gagal, pakai kartu neon:', e.message) }
  }
  // kartu neon (lib/neonmenu.js, tema bisa diganti: .menutema). .menutema engine lama -> pakai kartu lama di bawah
  if (String(config.get('menuCard') || 'neon').toLowerCase() !== 'classic') {
    try { if (await require('./neonmenu').send(ctx, sub)) return true } catch (e) { console.log('[NEONMENU] gagal, pakai kartu lama:', e.message) }
  }
  try {
    return await sendCard(ctx, sub)
  } catch (e) {
    console.log('[RICHMENU] kartu HTML gagal, pakai menu teks:', e.message)
    return false
  }
}

const _exports = { send, collect }

export default _exports
export { _exports as 'module.exports' }
