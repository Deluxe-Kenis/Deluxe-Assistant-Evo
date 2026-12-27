// Menu KUREZA: teks ringkas bergaya muted + navigasi WhatsApp Native Flow.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import config from './config.js'
import loader from './loader.js'
import _m40 from './thumb.js'
const { getThumb } = _m40
import menustyle from './menustyle.js'
import _m41 from './util.js'
const { smallcaps, runtime, greeting } = _m41
import devchannel from './devchannel.js'

const READMORE = String.fromCharCode(8206).repeat(4001)
const BOTTOM = '╰┈┈┈┈┈┈┈┈⬡'
const box = (title, lines) => `╭┈┈⬡「 *${title}* 」\n${lines.join('\n')}\n${BOTTOM}`
const bar = (pct, n = 10) => { const f = Math.max(0, Math.min(n, Math.round((pct / 100) * n))); return '▰'.repeat(f) + '▱'.repeat(n - f) }
const visible = (e, platform) => !e.hidden && (!e.platform || [].concat(e.platform).includes(platform))

function groups(platform = 'whatsapp') {
  const map = new Map()
  for (const e of loader.getEntries()) {
    if (!visible(e, platform)) continue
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
  return new Map(keys.map((k) => [k, map.get(k)]))
}


// Baris list "Jalankan Fitur": tap = perintah langsung jalan (id = .perintah), tanpa mengetik.
// Perintah yang butuh teks/media (dari plugin.usage, lib/pending.js) lewat .isi: bot minta input, pesan berikutnya otomatis jadi perintahnya.
const PAGE_ROWS = 30
const clip = (str, n) => (str.length > n ? str.slice(0, n - 1) + '…' : str)
function commandRows(ctx, category) {
  const list = (groups('whatsapp').get(category) || []).filter((e) => !(e.owner && !ctx.isOwner))
  // global.menuTapOnly (settings.js): true = list tap cuma fitur tanpa input | false = fitur butuh teks/media ikut (lewat .isi)
  const tapOnly = !['false', '0'].includes(String(config.get('menuTapOnly')).toLowerCase())
  return list.map((e) => {
    let kind = null
    try { kind = require('./pending').kindOf(loader.findPlugin(e.cmd)) } catch {}
    if (kind && tapOnly) return null // butuh teks/media -> tidak masuk list tap (tetap ada di daftar teks menu)
    const tag = e.owner ? '🅞 ' : e.group ? '🅖 ' : ''
    const hint = { text: '⌨️ ketik teks', media: '🖼️ kirim gambar', any: '⌨️ teks / 🖼️ gambar' }[kind] || ''
    const desc = [hint, e.desc || ''].filter(Boolean).join(' • ')
    // butuh input -> .isi (bot minta teks/media dulu, lalu otomatis dijalankan); tanpa input -> langsung jalan
    return { title: clip(`${tag}${ctx.prefix}${e.cmd}`, 24), description: clip(desc || `Jalankan ${ctx.prefix}${e.cmd}`, 72), id: kind ? `${ctx.prefix}isi ${e.cmd}` : `${ctx.prefix}${e.cmd}` }
  }).filter(Boolean)
}

const platformOf = (ctx) => (ctx.sock && ctx.sock.platform) || 'whatsapp'

// ---- Menu TEKS gaya reze: huruf kecil-kapital, blok "⌯ bot info / users info / menu <kategori>", baris "▢ .cmd" ----
const font = (t) => smallcaps(t)
const nameOf = (e) => e.cmd

function botInfoBlock(ctx) {
  const pkg = (() => { try { return require('../package.json') } catch { return {} } })()
  const prefixes = [].concat(config.get('prefix') || ['.'])
  const prfx = prefixes.length > 1 ? `[${prefixes.join(' ')}]` : `[${prefixes[0] || '.'}]`
  return `${font('*⌯ bot info:*')}
- bot name : *${config.get('botName')}*
- creator : *${config.get('ownerName') || '-'}*
- prefix : \`${prfx}\`
- mode : *${config.get('mode') === 'self' ? 'self' : 'public'}*
- library : *baileys*
- version : \`${pkg.version || '1.0.0'}\`
- runtime : *${runtime(process.uptime())}*
- type : *case x plugin*
- database : *json*`
}

function userInfoBlock(ctx) {
  const m = ctx.m
  const num = String((m.sender || '').split('@')[0])
  const status = ctx.isOwner ? 'owner' : ctx.isPremium ? 'premium' : 'free user'
  let limitInfo = 'unlimited'
  if (!ctx.isOwner && !ctx.isPremium) {
    try { const st = require('./limit').status([m.sender, ...(m.altIds || [])], false); limitInfo = `${st.left}/${st.max}` } catch { limitInfo = '-' }
  }
  return `${font('*⌯ users info:*')}
- name : *${m.pushName || 'kak'}*
- number/username : *${num}*
- status : *${status}*
- limit : \`${limitInfo}\``
}

function sectionBlock(name, list, prefix) {
  if (!list || !list.length) return ''
  const lines = list.map((e) => `▢ ${prefix}${nameOf(e)}`)
  return font(`*⌯ menu ${name}*\n${lines.join('\n')}`)
}

// which: undefined -> menu utama | 'list' -> indeks kategori | 'all' | nama kategori
function build(ctx, which) {
  const g = groups(platformOf(ctx))
  const p = ctx.prefix
  const greetName = ctx.m.pushName || 'kak'
  const botInfo = botInfoBlock(ctx)
  const userInfo = userInfoBlock(ctx)
  const promo = String(config.get('menuPromo') || '').trim()
  const tail = promo ? `\n\n${promo}` : ''
  const notice = devchannel.notice(smallcaps)

  if (which === 'all') {
    const body = [...g].map(([k, v]) => sectionBlock(k, v, p)).filter(Boolean).join('\n\n')
    return `${font(`Hello *${greetName}*`)}\n${font('Here are all the *commands* in this source!')}\n\n${botInfo}\n\n${userInfo}\n\n${READMORE}\n${body}\n\n${notice}${tail}`
  }
  if (which && which !== 'list') {
    if (g.has(which)) {
      return `Hello ${greetName}\n${font(`this is the result for the *menu ${which}*`)}\n\n${userInfo}\n\n${sectionBlock(which, g.get(which), p)}\n\n${notice}${tail}`
    }
    return `*Kategori ${which}* tidak ditemukan.\n\nKategori tersedia:\n${[...g.keys()].map((k) => `- ${k}`).join('\n')}`
  }
  const list = ['all', ...g.keys()]
  return `hi ${greetName} ◈, i am an automated system (WhatsApp Bot) that can help to do something, search and get data / information only through WhatsApp.\n\n${botInfo}\n\n${userInfo}\n\n${font('*⌯ cmd category*')}\n${list.map((c) => `- ${c}`).join('\n')}\n\n${font(`*use:* ${p}menu [category]`)}\n${font(`*ex:* ${p}menu all`)}\n\n${notice}${tail}`
}

async function send(ctx, text, index, which) {
  const { sock } = ctx
  if (platformOf(ctx) === 'whatsapp') {
    return sock.sendMessage(ctx.m.chat, { text }, { quoted: ctx.m.msg })
  }
  if (platformOf(ctx) === 'telegram') {
    const btns = [...groups('telegram')].map(([k, v]) => ({ text: `${k} (${v.length})`, data: `${ctx.prefix}menu ${k}` }))
    btns.push({ text: '📜 ALL', data: `${ctx.prefix}allmenu` })
    const tgButtons = []
    for (let i = 0; i < btns.length; i += 2) tgButtons.push(btns.slice(i, i + 2))
    return sock.sendMessage(ctx.m.chat, { text, tgButtons }, { quoted: ctx.m.msg })
  }

  const thumb = await getThumb()
  const cats = [...groups('whatsapp')]
  const g_has = (k) => cats.some(([name]) => name === k)
  const categoryRows = cats.map(([k, v]) => ({
    title: `${smallcaps(k)} MENU`,
    description: `${v.length} fitur tersedia`,
    id: `${ctx.prefix}menu ${k}`
  }))

  // Halaman utama dibuat seperti contoh: kategori tertulis di pesan, tombol ALL/LIST/OWNER di bawah.
  // Halaman LIST menampilkan pemilih kategori Native Flow.
  let sections = which === 'list' ? [{ title: 'DAFTAR KATEGORI', rows: categoryRows }] : []
  let actions, listTitle
  if (!which) {
    actions = [
      { label: '▦ ALL', id: `${ctx.prefix}allmenu` },
      { label: '☰ LIST', id: `${ctx.prefix}listmenu` }
    ]
  } else if (which === 'list') {
    actions = [{ label: '⌂ MENU UTAMA', id: `${ctx.prefix}menu` }]
  } else if (which === 'all') {
    actions = [
      { label: '☰ LIST', id: `${ctx.prefix}listmenu` },
      { label: '⌂ MENU UTAMA', id: `${ctx.prefix}menu` }
    ]
  } else {
    actions = [
      { label: '☰ LIST', id: `${ctx.prefix}listmenu` },
      { label: '▦ ALL', id: `${ctx.prefix}allmenu` }
    ]
  }
  // Halaman kategori: semua fitur jadi list yang bisa di-tap (langsung jalan), 30 per halaman -> .menu <kategori> <halaman>
  if (which && which !== 'list' && which !== 'all' && g_has(which)) {
    const rows = commandRows(ctx, which)
    if (rows.length) {
      const total = Math.ceil(rows.length / PAGE_ROWS)
      const page = Math.min(total, Math.max(1, parseInt(ctx.args && ctx.args[1], 10) || 1))
      sections = [{ title: clip(`${which} ${page}/${total}`, 24), rows: rows.slice((page - 1) * PAGE_ROWS, page * PAGE_ROWS) }]
      listTitle = '⚡ Jalankan Fitur'
      actions = page < total
        ? [{ label: `▶ Hal ${page + 1}`, id: `${ctx.prefix}menu ${which} ${page + 1}` }, { label: '☰ LIST', id: `${ctx.prefix}listmenu` }]
        : [{ label: '☰ LIST', id: `${ctx.prefix}listmenu` }, { label: '▦ ALL', id: `${ctx.prefix}allmenu` }]
    }
  }
  // Menu utama mengikuti gaya yang dipilih di .setmenu; kalau gagal, jatuh ke tampilan standar
  if (!which && thumb) {
    try { return await menustyle.render(menustyle.current(), ctx, text, [{ title: 'DAFTAR KATEGORI', rows: categoryRows }], thumb) }
    catch (e) { console.error(`[menu ${menustyle.current()}]`, e.message) }
  }
  return menustyle.renderNavigation(ctx, text, sections, actions, thumb, listTitle)
}

const _exports = { build, send, groups }

export default _exports
export { _exports as 'module.exports' }
