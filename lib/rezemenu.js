// ============================================================
//  MENU DEFAULT Haimiya MD — kartu header + blok kutipan bersih, tampilan utama .menu
//    • menu utama : judul, sapaan, tanggal & jam, info bot (bar RAM), daftar kategori (★ = terbanyak)
//    • kategori   : fitur bernomor + deskripsi, halaman otomatis, tombol Jalankan Fitur (tap = jalan)
//    Tanpa emoji: hanya simbol teks biasa, supaya rapi di semua perangkat.
//    • .allmenu   : semua fitur per kategori
//  Dipakai plugins/main/menu.js. Gagal / dimatikan -> return false, menu lama (kartu HTML / teks) jadi cadangan.
//    Pilih lewat .uimode default (menu ini) | rich | button | text.   Matikan cepat : .set rezeMenu false
//    Tanpa deskripsi : .set rezeMenuDesc false
//    Paksa menu lama sekali : .menu rich | .menu text
//  lib/menu.js TIDAK diubah (dijaga kunci devchannel).
// ============================================================
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import config from './config.js'
import menu from './menu.js'
import loader from './loader.js'
import flowbtn from './flowbtn.js'
import devchannel from './devchannel.js'
import cats from './hm/categories.js'
import _m56 from './thumb.js'
const { getThumb } = _m56
import _m57 from './util.js'
const { smallcaps: sc, runtime, greeting } = _m57

const PAGE = 25
const READMORE = String.fromCharCode(8206).repeat(4001)
const off = (v) => ['false', '0', 'off'].includes(String(v).toLowerCase())
const clip = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s))
const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1).toLowerCase()
const bar = (pct, n = 10) => { const f = Math.max(0, Math.min(n, Math.round((pct / 100) * n))); return '▰'.repeat(f) + '▱'.repeat(n - f) }
const num = (i) => String(i).padStart(2, '0')
// huruf tebal sans-serif (𝗔𝗕𝗖 𝟭𝟮𝟯): tegak, tidak ikut miring seperti teks italic WhatsApp
const sans = (s) => String(s)
  .replace(/[a-z]/gi, (ch) => String.fromCodePoint(0x1d5d4 + ch.toUpperCase().charCodeAt(0) - 65))
  .replace(/[0-9]/g, (d) => String.fromCodePoint(0x1d7ec + Number(d)))

const catLabel = (c) => cap(cats.labelOf(c))
const catDesc = (c) => cats.descOf(c)
const tz = () => config.get('timezone') || 'Asia/Jakarta'

const timeOf = () => { try { return new Date().toLocaleTimeString('es-ES', { timeZone: tz(), hour: '2-digit', minute: '2-digit' }) } catch { return '' } }
const dateOf = () => { try { return new Date().toLocaleDateString('es-ES', { timeZone: tz(), weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }) } catch { return '' } }
// kategori -> fitur yang boleh dilihat pengguna ini (owner-only disembunyikan, kategori kosong dibuang)
function visibleGroups(isOwner) {
  const out = new Map()
  const byLabel = new Map() // label -> kunci kategori pertama (main + info jadi satu "Info", grup + group jadi satu "Grup")
  for (const [cat, list] of menu.groups('whatsapp')) {
    const items = list.filter((e) => isOwner || !e.owner)
    if (!items.length) continue
    const lb = catLabel(cat).toLowerCase()
    const key = byLabel.get(lb) || cat
    byLabel.set(lb, key)
    out.set(key, (out.get(key) || []).concat(items))
  }
  return out
}
const tagOf = (e) => (e.owner ? '[O] ' : e.group ? '[G] ' : '')
const LINE = '━━━━━━━━━━━━━━━━━━'
const title = (text, sub) => [LINE, `  ${sans(text)}`, ...(sub ? [`  ${sub}`] : []), LINE].join('\n')

const TIPS = [
  'Pulsa Ejecutar función en la página de categoría para usar la función directamente sin escribir.',
  '¿Categoría larga? Abre otra página con el botón Pág.',
  '¿Necesitas todas las funciones? Pulsa Todos los comandos.',
  'Las funciones marcadas con [G] solo funcionan en grupos, [O] solo para el owner.'
]
const tip = () => TIPS[Math.floor(Date.now() / 60000) % TIPS.length]

function ownerButton(p) {
  const number = String(config.get('ownerContact') || [].concat(config.get('owner') || [])[0] || '').replace(/\D/g, '')
  if (!number) return { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'Owner', id: `${p}owner` }) }
  const url = `https://wa.me/${number}`
  return { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: 'Contactar al owner', url, merchant_url: url }) }
}
const quick = (label, id) => ({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: label, id }) })
const select = (title, sections) => ({ name: 'single_select', buttonParamsJson: JSON.stringify({ title, sections }) })
const legacy = (b) => ({ buttonId: b.name, buttonText: { displayText: 'x' }, type: 1, nativeFlowInfo: { name: b.name, paramsJson: b.buttonParamsJson } })

async function relay(ctx, text, buttons, thumb) {
  const { sock, m } = ctx
  const name = config.get('botName')
  const cr = config.get('credit') || ''
  return flowbtn.relay(sock, m.chat, {
    buttonsMessage: {
      headerType: thumb ? 6 : 1,
      ...(thumb ? { locationMessage: { degreesLatitude: 0, degreesLongitude: 0, name, address: `${dateOf()} • ${timeOf()}`, jpegThumbnail: thumb } } : {}),
      contentText: text,
      footerText: sc(cr && cr !== name ? `${name} • ${cr}` : name),
      buttons: buttons.map(legacy),
      contextInfo: { mentionedJid: [m.sender] }
    }
  }, { quoted: m.msg })
}

// Gaya .setmenu v1-v10 (header + tombol berbeda, isi menu tetap sama seperti menu default).
// 'default' / kosong = tampilan bawaan di atas (tidak berubah).
const menustyle = require('./menustyle')
const locked = () => !off(config.get('lockMenu'))
const chosenStyle = () => { if (locked()) return null; const v = String(config.get('menuStyle') || '').toLowerCase(); return menustyle.STYLES.some((st) => st.id === v) ? v : null }
async function layoutOf(ctx, sections, thumb) {
  const st = chosenStyle()
  if (!st || !thumb) return null
  try { return await menustyle.layout(st, ctx, sections, thumb) } catch (e) { console.log(`[REZEMENU] gaya ${st} gagal, pakai tampilan bawaan:`, e.message); return null }
}
async function relayStyled(ctx, text, buttons, lay) {
  const { sock, m } = ctx
  const name = config.get('botName')
  const cr = config.get('credit') || ''
  return flowbtn.relay(sock, m.chat, {
    buttonsMessage: {
      ...lay.head,
      contentText: text,
      footerText: sc(cr && cr !== name ? `${name} • ${cr}` : name),
      buttons: buttons.map(legacy),
      contextInfo: { mentionedJid: [m.sender], ...(lay.extra || {}) }
    }
  }, { quoted: m.msg })
}

// Kotak nama bot digambar langsung di foto (meniru card lokasi, yang gambarnya tidak tampil di WhatsApp)
async function cardImage(buf, name, sub) {
  try {
    const { createCanvas, loadImage, GlobalFonts } = await import('@napi-rs/canvas')
    const path = require('path')
    const fonts = path.join(__dirname, '..', 'assets', 'fonts')
    GlobalFonts.registerFromPath(path.join(fonts, 'Poppins-Bold.ttf'), 'CardBold')
    GlobalFonts.registerFromPath(path.join(fonts, 'Poppins-Regular.ttf'), 'CardReg')
    const W = 720, H = 405, BOX = 108
    const img = await loadImage(buf)
    const canvas = createCanvas(W, H)
    const g = canvas.getContext('2d')
    const k = Math.max(W / img.width, (H - BOX) / img.height) // foto mengisi area di atas kotak
    g.drawImage(img, (W - img.width * k) / 2, (H - BOX - img.height * k) / 2, img.width * k, img.height * k)
    g.fillStyle = '#10261f'
    g.fillRect(0, H - BOX, W, BOX)
    g.fillStyle = '#ffffff'
    g.font = '34px CardBold'
    g.fillText(String(name), 24, H - 60, W - 48)
    g.fillStyle = '#9fb5ad'
    g.font = '26px CardReg'
    g.fillText(String(sub), 24, H - 24, W - 48)
    return await canvas.encode('jpeg', 90)
  } catch (e) {
    console.log('[REZEMENU] kotak nama gagal, pakai foto polos:', e.message)
    return buf
  }
}

// Menu utama: gambar di atas, isi lengkap menu Haimiya, tombol Pilih Menu + Owner
async function sendStenly(ctx, groups, rows, thumb) {
  const { sock, m, prefix: p } = ctx
  const name = config.get('botName')
  const credit = config.get('credit') || ''
  // bentuk tombol persis StenlyBotBase
  const single = select('Elegir menú', [{ title: 'Opciones de menú', rows }])
  const buttons = [
    { buttonId: 'allmenu', buttonText: { displayText: 'Elegir menú' }, type: 1, nativeFlowInfo: { name: single.name, paramsJson: single.buttonParamsJson } },
    { buttonId: `${p}owner`, buttonText: { displayText: 'Owner' }, type: 1 }
  ]
  // card lokasi = bentuk tombol berdampingan (jangan diganti imageMessage, tombolnya jadi bertumpuk).
  // Ukuran thumbnail disamakan dengan StenlyBotBase: JPEG 300x300 kualitas 80.
  let image = thumb
  try { image = await (await import('sharp')).default(thumb).resize(300, 300).jpeg({ quality: 80 }).toBuffer() }
  catch (e) { console.log('[REZEMENU] sharp gagal mengecilkan thumbnail:', e.message) }
  const { generateWAMessageFromContent } = require('@whiskeysockets/baileys')
  const content = {
    buttonsMessage: {
      headerType: 6,
      locationMessage: { degreesLatitude: 0, degreesLongitude: 0, name, address: config.get('ownerName') || 'Bot de WhatsApp', jpegThumbnail: image },
      contentText: homeText(ctx, groups, ''),
      footerText: sc(credit && credit !== name ? `${name} • ${credit}` : name),
      buttons,
      contextInfo: { mentionedJid: [m.sender] }
    }
  }
  // dikirim langsung (bukan flowbtn.relay) supaya bentuk dua tombolnya tetap
  const msg = generateWAMessageFromContent(m.chat, content, { userJid: sock.user?.id, quoted: m.msg })
  await sock.relayMessage(m.chat, msg.message, { messageId: msg.key.id, additionalNodes: flowbtn.BIZ })
}

// ---------- konten ----------
function homeText(ctx, groups, notFound) {
  const { m, prefix: p, isOwner, isPremium } = ctx
  const name = config.get('botName')
  const total = [...groups.values()].reduce((a, l) => a + l.length, 0)
  const rss = process.memoryUsage().rss
  const ramPct = Math.min(100, Math.round((rss / require('os').totalmem()) * 100))
  const badge = isOwner ? 'Owner' : isPremium ? 'Premium' : 'Miembro'
  const who = String(m.sender || '').split('@')[0]
  const top = new Set([...groups].filter(([, l]) => l.length >= 8).sort((a, b) => b[1].length - a[1].length).slice(0, 2).map(([c]) => c))

  const info = [
    `\`「 ${sc('info del bot')} 」\``,
    `> ◦ ${sc('dev')} : *${config.get('ownerName')}*`,
    `> ◦ ${sc('prefijo')} : *${p}*`,
    `> ◦ ${sc('modo')} : *${config.get('mode') === 'self' ? 'Privado' : 'Público'}*`,
    `> ◦ ${sc('estado')} : *${badge}*`,
    `> ◦ ${sc('tiempo activo')} : *${runtime(process.uptime())}*`,
    `> ◦ ${sc('ram')} : *${(rss / 1024 / 1024).toFixed(0)} MB* ${bar(ramPct, 6)} ${ramPct}%`,
    `> ◦ ${sc('funciones')} : *${total}* • ${sc('categorías')} : *${groups.size}*`
  ].join('\n')

  const list = [...groups].map(([c, l]) => `> ${catLabel(c)} ┈ *${l.length}*${top.has(c) ? ' ★' : ''}`)

  return [
    notFound ? `Categoría *${notFound}* no encontrada.\n` : '',
    title(name, sc('bot de whatsapp')),
    '',
    `${greeting(tz())}, @${who}`,
    `${dateOf()} • ${timeOf()}`,
    '',
    info,
    '',
    String(config.get('menuPromo') || '').trim(),
    '',
    [`\`「 ${sc('categorías del menú')} 」\``, ...list].join('\n'),
    '',
    `Pista: ${tip()}`,
    '',
    devchannel.notice(sc)
  ].join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

function categoryPage(ctx, groups, cat, pageArg) {
  const p = ctx.prefix
  const items = groups.get(cat)
  const pages = Math.max(1, Math.ceil(items.length / PAGE))
  const page = Math.min(pages, Math.max(1, parseInt(pageArg, 10) || 1))
  const start = (page - 1) * PAGE
  const slice = items.slice(start, page * PAGE)
  const withDesc = !off(config.get('rezeMenuDesc'))

  const lines = slice.map((e, i) => `> ${num(start + i + 1)} ▸ ${tagOf(e)}${p}${e.cmd}${withDesc && e.desc ? ` — ${clip(e.desc, 30)}` : ''}`)
  const legend = []
  if (slice.some((e) => e.owner)) legend.push('[O] owner')
  if (slice.some((e) => e.group)) legend.push('[G] grupo')

  const text = [
    title(`${catLabel(cat)} Menú`, sc(catDesc(cat).toLowerCase())),
    '',
    `\`「 ${sc(catLabel(cat))} ${sc('menú')} 」\``,
    lines.join('\n'),
    '',
    `Página ${page}/${pages} • ${items.length} funciones${legend.length ? ' • ' + legend.join(' • ') : ''}`,
    `Pulsa *Ejecutar función* para usarla al instante`
  ].join('\n')

  // tap = perintah jalan; fitur yang butuh teks/media lewat .isi (bot minta input dulu)
  const rows = slice.map((e) => {
    let kind = null
    try { kind = require('./pending').kindOf(loader.findPlugin(e.cmd)) } catch {}
    const hint = { text: 'escribe texto', media: 'envía imagen', any: 'texto / imagen' }[kind] || ''
    const desc = [hint, e.desc || ''].filter(Boolean).join(' • ')
    return { title: clip(`${tagOf(e)}${p}${e.cmd}`, 24), description: clip(desc || `Ejecutar ${p}${e.cmd}`, 72), id: kind ? `${p}isi ${e.cmd}` : `${p}${e.cmd}` }
  })
  const buttons = [
    select('Ejecutar función', [{ title: clip(`${catLabel(cat)} ${page}/${pages}`, 24), rows }]),
    quick('Menú principal', `${p}menu`),
    page < pages ? quick(`Pág ${page + 1} »`, `${p}menu ${cat} ${page + 1}`) : quick('Todos los comandos', `${p}allmenu`)
  ]
  return { text, buttons }
}

// gaya .allmenu seperti reze: huruf kecil-kapital, blok "⌯", daftar "▢"
const font = (t) => String(t).replace(/[a-z]/g, (c) => 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ'[c.charCodeAt(0) - 97])

function allText(ctx, groups) {
  const { m, prefix: p, isOwner, isPremium } = ctx
  const number = String(m.sender || '').split('@')[0].split(':')[0]
  const botInfo = [
    font('*⌯ info del bot:*'),
    `- nombre del bot : *${config.get('botName')}*`,
    `- creador : *${config.get('ownerName')}*`,
    `- prefijo : \`${p}\``,
    `- modo : *${config.get('mode') === 'self' ? 'privado' : 'público'}*`,
    `- tiempo activo : *${runtime(process.uptime())}*`
  ].join('\n')
  const userInfo = [
    font('*⌯ info del usuario:*'),
    `- nombre : *${m.pushName || 'usuario'}*`,
    `- número : *${number}*`,
    `- estado : *${isOwner ? 'owner' : isPremium ? 'premium' : 'usuario gratis'}*`
  ].join('\n')
  const body = [...groups]
    .sort((a, b) => catLabel(a[0]).localeCompare(catLabel(b[0])))
    .map(([c, l]) => font([`*⌯ menú ${catLabel(c).toLowerCase()}*`, ...[...new Set(l.map((e) => e.cmd))].sort().map((cmd) => `▢ ${p}${cmd}`)].join('\n')))
    .join('\n\n')

  return [
    font(`Hola *${m.pushName || 'usuario'}*`),
    font('¡Aquí están todos los *comandos* de este bot!'),
    '',
    botInfo,
    '',
    userInfo,
    '',
    body,
    '',
    devchannel.notice(sc),
    '',
    String(config.get('menuPromo') || '').trim()
  ].join('\n').trim()
}

// ---------- pintu masuk ----------
// sub: undefined (menu utama) | 'list' | 'all' | nama kategori [+ halaman di ctx.args[1]]
async function send(ctx, sub) {
  try {
    if ((ctx.sock && ctx.sock.platform) === 'telegram') return false
    let key = String(sub || '').trim().toLowerCase()
    // .menu selalu memakai tampilan card + Pilih Menu/Owner, apa pun mode atau gaya yang tersimpan
    if (!key || key === 'list') {
      const groups = visibleGroups(ctx.isOwner)
      if (!groups.size) return false
      const rows = [...groups].map(([c, l]) => ({ title: clip(catLabel(c), 24), description: clip(`${l.length} funciones • ${catDesc(c)}`, 72), id: `${ctx.prefix}menu ${c}` }))
      await sendStenly(ctx, groups, rows, await getThumb())
      return true
    }
    if (!locked() && !require('./uimode').isDefault()) return false // .uimode rich / button / text, atau .set rezeMenu false
    if (locked() && ['text', 'biasa', 'rich', 'html', 'kartu', 'card'].includes(key)) key = ''
    if (['text', 'biasa', 'rich', 'html', 'kartu', 'card'].includes(key)) return false // jalur menu lama

    const groups = visibleGroups(ctx.isOwner)
    if (!groups.size) return false
    const p = ctx.prefix

    if (key === 'all') {
      // daftarnya puluhan ribu huruf: foto (dengan kotak nama) dikirim dulu, lalu daftar sebagai pesan teks biasa
      // supaya tidak terpotong sebagai caption. Bagian panjang dilipat di balik "Baca selengkapnya".
      const send = (c) => ctx.sock.sendMessage(ctx.m.chat, c, { quoted: ctx.m.msg })
      try {
        const image = await cardImage(await getThumb(), config.get('botName'), config.get('ownerName') || 'Bot de WhatsApp')
        await send({ image })
      } catch (e) { console.log('[REZEMENU] foto allmenu gagal:', e.message) }
      const full = allText(ctx, groups)
      const cut = full.indexOf(font('*⌯ menú '))
      await send({ text: cut > 0 ? full.slice(0, cut) + READMORE + '\n' + full.slice(cut) : full })
      return true
    }

    const thumb = await getThumb()
    const hit = key && key !== 'list' ? [...groups.keys()].find((c) => c.toLowerCase() === key || catLabel(c).toLowerCase() === catLabel(key).toLowerCase()) : null
    if (hit) {
      const { text, buttons } = categoryPage(ctx, groups, hit, ctx.args && ctx.args[1])
      const lay = await layoutOf(ctx, [], thumb)
      if (lay) await relayStyled(ctx, text, buttons, lay)
      else await relay(ctx, text, buttons, thumb)
      return true
    }

    const rows = [...groups].map(([c, l]) => ({
      title: clip(catLabel(c), 24),
      description: clip(`${l.length} funciones • ${catDesc(c)}`, 72),
      id: `${p}menu ${c}`
    }))
    const buttons = [select('Elegir categoría', [{ title: 'Opciones de menú', rows }]), quick('Todos los comandos', `${p}allmenu`), ownerButton(p)]
    const homeTxt = homeText(ctx, groups, key && key !== 'list' ? clip(key, 20) : '')
    const lay = await layoutOf(ctx, [{ title: 'Opciones de menú', rows }], thumb)
    if (lay) await relayStyled(ctx, homeTxt, lay.buttons, lay)
    else await relay(ctx, homeTxt, buttons, thumb)
    return true
  } catch (e) {
    console.log('[REZEMENU] gagal:', e.message)
    if (!locked() || (ctx.sock && ctx.sock.platform) === 'telegram') return false
    // terkunci: tombol gagal -> teks menu yang sama, tanpa tombol
    try {
      const groups = visibleGroups(ctx.isOwner)
      const text = homeText(ctx, groups, '')
      const image = await getThumb().catch(() => null)
      await ctx.sock.sendMessage(ctx.m.chat, image ? { image, caption: text, mentions: [ctx.m.sender] } : { text, mentions: [ctx.m.sender] }, { quoted: ctx.m.msg })
      return true
    } catch (err) { console.log('[REZEMENU] cadangan gagal:', err.message); return false }
  }
}

const _exports = { send, visibleGroups, homeText, categoryPage, allText }

export default _exports
export { _exports as 'module.exports' }
