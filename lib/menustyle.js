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
  ['v1', 'V1 List Menu', 'Gambar + list kategori'],
  ['v2', 'V2 Video Menu', 'GIF + tombol'],
  ['v3', 'V3 Button Menu', 'Gambar + tombol'],
  ['v4', 'V4 Document Menu', 'Menu bergaya dokumen'],
  ['v5', 'V5 Simple Text Menu', 'Teks + card thumbnail + tombol'],
  ['v6', 'V6 Product Card Menu', 'Card produk'],
  ['v7', 'V7 Simple Button Menu', 'Tombol sederhana'],
  ['v8', 'V8 ButtonV2 Menu', 'Card lokasi + list'],
  ['v9', 'V9 Orbit Flow Menu', 'Card lokasi + 2 tombol'],
  ['v10', 'V10 Nova Dashboard', 'GIF + tombol kategori'],
  ['v11', 'V11 Stenly Menu', 'Card + Info bot + Pilih Menu/Owner (gaya StenlyBotBase)']
].map(([id, title, desc]) => ({ id, title, desc }))

const current = () => STYLES.some((s) => s.id === config.get('menuStyle')) ? config.get('menuStyle') : 'v3'
const hasGif = () => fs.existsSync(GIF)

const list = (title, sections) => ({ name: 'single_select', buttonParamsJson: JSON.stringify({ title, sections }) })
const quick = (label, id) => ({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: label, id }) })
const ownerUrl = () => {
  const number = String(config.get('ownerContact') || (config.get('owner') || [])[0] || '').replace(/\D/g, '')
  if (!number) return null
  const url = `https://wa.me/${number}`
  return { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: '👤 HUBUNGI OWNER', url, merchant_url: url }) }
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
  const menuList = list('☰ Pilih Menu', sections)
  const all = quick('📜 All Menu', `${p}allmenu`)
  const owner = quick('👤 Owner', `${p}owner`)
  const ownerContact = ownerUrl()
  const own = ownerContact || owner
  const image = async () => (await media(ctx, { image: thumb })).imageMessage
  const video = async () => (await media(ctx, { video: fs.readFileSync(GIF), gifPlayback: true })).videoMessage
  const location = { headerType: 6, locationMessage: { degreesLatitude: 0, degreesLongitude: 0, name,
    address: new Date().toLocaleTimeString('id-ID', { timeZone: config.get('timezone') }), jpegThumbnail: thumb } }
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
    default: throw new Error('gaya tidak dikenal')
  }
}

// ctx, teks menu, sections kategori, thumbnail (Buffer)
async function render(style, ctx, text, sections, thumb) {
  const { head, buttons, extra } = await layout(style, ctx, sections, thumb)
  return buttonsMsg(ctx, head, text, buttons, extra || {})
}


// Menu navigasi universal: semua halaman memakai WhatsApp Native Flow (tombol/list interaktif).
async function renderNavigation(ctx, text, sections, actions = [], thumb, listTitle = '☰ PILIH KATEGORI') {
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
  ['v1', 'Kartu menu HTML neon'],
  ['v2', 'Kartu menu HTML datar & bersih'],
  ['v3', 'Kartu menu HTML gelap-merah + welcome'],
  ['v4', 'Kartu menu HTML interaktif (cari & halaman)'],
  ['v5', 'Kartu menu HTML biru + banner anime'],
  ['v6', 'Kartu menu biru muda + grid kategori']
]
const richRows = (p) => RICH.map(([v, desc]) => ({ title: `Rich ${v.toUpperCase()}`, description: desc, id: `${p}setmenu rich ${v}` }))

// daftar pilihan untuk .setmenu
async function picker(ctx, thumb) {
  const p = ctx.prefix
  const off = ['false', '0', 'off'].includes(String(config.get('rezeMenu')).toLowerCase())
  const now = off ? 'text / rich' : (STYLES.some((s) => s.id === config.get('menuStyle')) ? config.get('menuStyle') : 'default')
  const mark = (id) => (id === now ? ' ✓' : '')
  const items = [['default', 'Tampilan bawaan'], ...STYLES.map((s) => [s.id, s.title.replace(/^V\d+ /, '')])]
  const text = [
    `╭─❏ *sᴇᴛ ᴍᴇɴᴜ*`,
    `│ ◦ ʙᴏᴛ : *${config.get('botName')}*`,
    `│ ◦ ᴅɪᴘᴀᴋᴀɪ : *${now}*`,
    '╰───────────⬣',
    '',
    `╭─❏ *ᴘɪʟɪʜᴀɴ ɢᴀʏᴀ*`,
    ...items.map(([id, label]) => `│ ▢ *${id}* — ${label}${mark(id)}`),
    '╰───────────⬣',
    '',
    `╭─❏ *ᴍᴇɴᴜ ʜᴛᴍʟ*`,
    ...RICH.map(([v, desc]) => `│ ▢ *rich ${v}* — ${desc}`),
    '╰───────────⬣',
    '',
    `Tekan tombol di bawah, atau ketik:`,
    `*${p}setmenu v1*`
  ].join('\n')
  const rows = items.map(([id, label]) => ({ title: `${id === 'default' ? 'Default' : id.toUpperCase()}${mark(id)}`, description: label, id: `${p}setmenu ${id}` }))
  const sections = [
    { title: 'Gaya menu', rows },
    { title: 'Menu HTML', rows: richRows(p) }
  ]
  try {
    if (!thumb) throw new Error('thumbnail kosong')
    const image = (await media(ctx, { image: thumb })).imageMessage
    await buttonsMsg(ctx, { headerType: 4, imageMessage: image }, text, [list('☰ Pilih Gaya', sections)])
  } catch (e) {
    console.log('[setmenu] tombol gagal, kirim teks:', e.message)
    await ctx.reply(text)
  }
}

// daftar pilihan untuk .setmenu rich
async function pickerRich(ctx, thumb, cur) {
  const sections = [{ title: `Saat ini: rich ${cur}`, rows: richRows(ctx.prefix) }]
  const text = `\`⌜ sᴇᴛ ᴍᴇɴᴜ ʀɪᴄʜ ⌟\`\n> ◦ ʙᴏᴛ : ${config.get('botName')}\n> ◦ sᴀᴀᴛ ɪɴɪ : *rich ${cur}*\n> ◦ ᴘɪʟɪʜ ᴠᴇʀsɪ ᴅɪ ʙᴀᴡᴀʜ :`
  const head = thumb
    ? { headerType: 6, locationMessage: { degreesLatitude: 0, degreesLongitude: 0, name: config.get('botName'), address: 'Menu Rich', jpegThumbnail: thumb } }
    : { headerType: 1 }
  await buttonsMsg(ctx, head, text, [list('☰ Pilih menu rich', sections)])
}

const _exports = { STYLES, GIF, current, hasGif, layout, render, renderNavigation, picker, pickerRich, relay }

export default _exports
export { _exports as 'module.exports' }
