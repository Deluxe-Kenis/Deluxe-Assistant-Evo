// Gaya menu (.setmenu), mengikuti pola Haimiya MD. Thumbnail: assets/thumbnail.jpg, GIF: assets/menu.mp4
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
const baileys = require('@whiskeysockets/baileys')
const config = require('./config')
const devchannel = require('./devchannel')

const GIF = path.join(__dirname, '..', 'assets', 'menu.mp4')
const STYLES = [
  ['v1', 'V1 Menú de lista', 'Imagen + lista de categorías'],
  ['v2', 'V2 Menú de video', 'GIF + botones'],
  ['v3', 'V3 Menú de botones', 'Imagen + botones'],
  ['v4', 'V4 Menú de documento', 'Menú con estilo de documento'],
  ['v5', 'V5 Menú de texto simple', 'Texto + tarjeta de miniatura + botones'],
  ['v6', 'V6 Menú de tarjeta de producto', 'Tarjeta de producto'],
  ['v7', 'V7 Menú de botón simple', 'Botones simples'],
  ['v8', 'V8 Menú ButtonV2', 'Tarjeta de ubicación + lista'],
  ['v9', 'V9 Menú Orbit Flow', 'Tarjeta de ubicación + 2 botones'],
  ['v10', 'V10 Panel Nova', 'GIF + botones de categoría'],
  ['v11', 'V11 Menú Stenly', 'Tarjeta + info del bot + Elegir menú/Owner (estilo StenlyBotBase)']
].map(([id, title, desc]) => ({ id, title, desc }))

const current = () => STYLES.some((s) => s.id === config.get('menuStyle')) ? config.get('menuStyle') : 'v3'
const hasGif = () => fs.existsSync(GIF)

const list = (title, sections) => ({ name: 'single_select', buttonParamsJson: JSON.stringify({ title, sections }) })
const quick = (label, id) => ({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: label, id }) })
const ownerUrl = () => {
  const number = String(config.get('ownerContact') || (config.get('owner') || [])[0] || '').replace(/\D/g, '')
  if (!number) return null
  const url = `https://wa.me/${number}`
  return { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: '👤 CONTACTAR AL OWNER', url, merchant_url: url }) }
}
// bentuk tombol untuk buttonsMessage
const legacy = (b) => ({
  buttonId: b.name,
  buttonText: { displayText: JSON.parse(b.buttonParamsJson).title || JSON.parse(b.buttonParamsJson).display_text },
  type: 1,
  nativeFlowInfo: { name: b.name, paramsJson: b.buttonParamsJson }
})

// semua pesan bertombol lewat lib/flowbtn.js (buttonsMessage -> interactiveMessage native flow) supaya tombol bisa dipencet
async function relay(ctx, content) {
  const { sock, m } = ctx
  return require('./flowbtn').relay(sock, m.chat, content, { quoted: m.msg })
}

const media = (ctx, content) => baileys.prepareWAMessageMedia(content, { upload: ctx.sock.waUploadToServer })

// Semua gaya bertombol disusun sebagai buttonsMessage lalu diubah ke interactiveMessage native flow oleh flowbtn.relay
const interactive = (ctx, header, text, buttons) => {
  const { hasMediaAttachment, ...media_ } = header || {}
  const headerType = media_.imageMessage ? 4 : media_.videoMessage ? 5 : 1
  return buttonsMsg(ctx, { headerType, ...media_ }, text, buttons)
}

const buttonsMsg = (ctx, head, text, buttons, extraContext = {}) => relay(ctx, {
  buttonsMessage: {
    ...head, contentText: text, footerText: `© ${config.get('botName')} • ${config.get('credit') || 'Haimiya MD'}`,
    buttons: buttons.map(legacy), contextInfo: { mentionedJid: [ctx.m.sender], ...extraContext }
  }
})

// Header + tombol tiap gaya v1-v11 (dipakai render() dan lib/rezemenu.js)
// return { head, buttons, extra }
async function layout(style, ctx, sections, thumb) {
  const p = ctx.prefix
  const name = config.get('botName')
  const menuList = list('☰ Elegir menú', sections)
  const all = quick('📜 Todos los comandos', `${p}allmenu`)
  const owner = quick('👤 Owner', `${p}owner`)
  const ownerContact = ownerUrl()
  const own = ownerContact || owner
  const image = async () => (await media(ctx, { image: thumb })).imageMessage
  const video = async () => (await media(ctx, { video: fs.readFileSync(GIF), gifPlayback: true })).videoMessage
  const location = { headerType: 6, locationMessage: { degreesLatitude: 0, degreesLongitude: 0, name,
    address: new Date().toLocaleTimeString('es-ES', { timeZone: config.get('timezone') }), jpegThumbnail: thumb } }
  // gaya yang dulu lewat interactive(): header media tanpa hasMediaAttachment
  const inter = (h) => { const { hasMediaAttachment, ...r } = h; return { headerType: r.imageMessage ? 4 : r.videoMessage ? 5 : 1, ...r } }
  const gifOrImage = async () => hasGif() ? { headerType: 5, videoMessage: await video() } : { headerType: 4, imageMessage: await image() }

  switch (style) {
    case 'v1': return { head: inter({ imageMessage: await image() }), buttons: [menuList, own] }
    case 'v2': return { head: await gifOrImage(), buttons: [menuList, all, own] }
    case 'v3': return { head: { headerType: 4, imageMessage: await image() }, buttons: [menuList, all, own] }
    case 'v4': {
      const doc = (await media(ctx, { document: Buffer.from(name), fileName: name,
        mimetype: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' })).documentMessage
      doc.jpegThumbnail = thumb
      return { head: { headerType: 3, documentMessage: doc }, buttons: [menuList] }
    }
    case 'v5': return { head: { headerType: 1 }, buttons: [menuList, all, own], extra: {
      externalAdReply: { title: name, body: config.get('menuBody'), thumbnail: thumb, sourceUrl: devchannel.url(),
        mediaType: 1, renderLargerThumbnail: true } } }
    case 'v6': return { head: inter({ imageMessage: await image() }), buttons: [menuList] }
    case 'v7': return { head: inter({ imageMessage: await image() }), buttons: [all, own] }
    case 'v8': return { head: location, buttons: [menuList] }
    case 'v9': return { head: location, buttons: [menuList, own] }
    case 'v10': return { head: inter(await gifOrImage()), buttons: [menuList, all, own] }
    case 'v11': return { head: location, buttons: [menuList, own] }
    default: throw new Error('estilo no reconocido')
  }
}

// ctx, teks menu, sections kategori, thumbnail (Buffer)
async function render(style, ctx, text, sections, thumb) {
  const { head, buttons, extra } = await layout(style, ctx, sections, thumb)
  return buttonsMsg(ctx, head, text, buttons, extra || {})
}


// Menu navigasi universal: semua halaman memakai WhatsApp Native Flow (tombol/list interaktif).
async function renderNavigation(ctx, text, sections, actions = [], thumb, listTitle = '☰ ELIGE CATEGORÍA') {
  let header = {};
  if (thumb) {
    try { header = { hasMediaAttachment: true, imageMessage: (await media(ctx, { image: thumb })).imageMessage }; }
    catch (e) { console.error('[menu thumbnail]', e.message); }
  }
  const buttons = [];
  if (sections?.length) buttons.push(list(listTitle, sections));
  const contact = ownerUrl();
  const actionLimit = Math.max(0, 3 - buttons.length - (contact ? 1 : 0));
  for (const a of actions.slice(0, actionLimit)) buttons.push(quick(a.label, a.id));
  if (contact) buttons.push(contact);
  return interactive(ctx, header, text, buttons);
}

// Menu HTML (rich): dipakai di daftar .setmenu dan .setmenu rich
const RICH = [
  ['v1', 'Tarjeta de menú HTML neón'],
  ['v2', 'Tarjeta de menú HTML plana y limpia'],
  ['v3', 'Tarjeta de menú HTML oscuro-roja + bienvenida'],
  ['v4', 'Tarjeta de menú HTML interactiva (búsqueda y páginas)'],
  ['v5', 'Tarjeta de menú HTML azul + banner anime'],
  ['v6', 'Tarjeta de menú HTML azul claro + cuadrícula de categorías']
]
const richRows = (p) => RICH.map(([v, desc]) => ({ title: `Rich ${v.toUpperCase()}`, description: desc, id: `${p}setmenu rich ${v}` }))

// daftar pilihan untuk .setmenu
async function picker(ctx, thumb) {
  const p = ctx.prefix
  const off = ['false', '0', 'off'].includes(String(config.get('rezeMenu')).toLowerCase())
  const now = off ? 'text / rich' : (STYLES.some((s) => s.id === config.get('menuStyle')) ? config.get('menuStyle') : 'default')
  const mark = (id) => (id === now ? ' ✓' : '')
  const items = [['default', 'Apariencia predeterminada'], ...STYLES.map((s) => [s.id, s.title.replace(/^V\d+ /, '')])]
  const text = [
    `╭─❏ *ᴄᴏɴꜰɪɢᴜʀᴀʀ ᴍᴇɴᴜ*`,
    `│ ◦ ʙᴏᴛ : *${config.get('botName')}*`,
    `│ ◦ ᴀᴄᴛɪᴠᴏ : *${now}*`,
    '╰───────────⬣',
    '',
    `╭─❏ *ᴇꜱᴛɪʟᴏꜱ*`,
    ...items.map(([id, label]) => `│ ▢ *${id}* — ${label}${mark(id)}`),
    '╰───────────⬣',
    '',
    `╭─❏ *ᴍᴇɴᴜ ʜᴛᴍʟ*`,
    ...RICH.map(([v, desc]) => `│ ▢ *rich ${v}* — ${desc}`),
    '╰───────────⬣',
    '',
    `Pulsa un botón abajo o escribe:`,
    `*${p}setmenu v1*`
  ].join('\n')
  const rows = items.map(([id, label]) => ({ title: `${id === 'default' ? 'Predeterminado' : id.toUpperCase()}${mark(id)}`, description: label, id: `${p}setmenu ${id}` }))
  const sections = [
    { title: 'Estilo de menú', rows },
    { title: 'Menú HTML', rows: richRows(p) }
  ]
  try {
    if (!thumb) throw new Error('miniatura vacía')
    const image = (await media(ctx, { image: thumb })).imageMessage
    await buttonsMsg(ctx, { headerType: 4, imageMessage: image }, text, [list('☰ Elige estilo', sections)])
  } catch (e) {
    console.log('[setmenu] tombol gagal, kirim teks:', e.message)
    await ctx.reply(text)
  }
}

// daftar pilihan untuk .setmenu rich
async function pickerRich(ctx, thumb, cur) {
  const sections = [{ title: `Actual: rich ${cur}`, rows: richRows(ctx.prefix) }]
  const text = `\`⌜ ᴄᴏɴꜰɪɢᴜʀᴀʀ ᴍᴇɴᴜ ʀɪᴄʜ ⌟\`\n> ◦ ʙᴏᴛ : ${config.get('botName')}\n> ◦ ᴀᴄᴛᴜᴀʟ : *rich ${cur}*\n> ◦ ᴇʟɪɢᴇ ᴠᴇʀꜱɪᴏɴ ᴀʙᴀᴊᴏ :`
  const head = thumb
    ? { headerType: 6, locationMessage: { degreesLatitude: 0, degreesLongitude: 0, name: config.get('botName'), address: 'Menú Rich', jpegThumbnail: thumb } }
    : { headerType: 1 }
  await buttonsMsg(ctx, head, text, [list('☰ Elige menú rich', sections)])
}

const _exports = { STYLES, GIF, current, hasGif, layout, render, renderNavigation, picker, pickerRich, relay }

export default _exports
export { _exports as 'module.exports' }
