// cr: haimiya md saca
// =====================================================================
//  lib/kurezamenu.js — 12 tampilan menu Kureza (V1–V12) dibawa ke Haimiya MD.
//  Dipakai lewat `.setmenu` (pilihan 4–15) -> disimpan oleh lib/uimode.js sebagai kz1..kz12.
//
//  Beda dengan versi aslinya: daftar kategori TIDAK di-hardcode (.menu-store, .menu-owner, dst.) tetapi
//  dibaca dari plugin Haimiya yang benar-benar ada, tiap baris tombol memanggil `.menu <kategori>`.
//  Semua varian punya fallback bertingkat (interactive -> gambar -> teks) supaya menu tidak pernah kosong.
// =====================================================================
'use strict'

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const hm = require('./haimiyamenu.js')

const MEDIA = path.join(__dirname, 'media', 'kureza')
const FILE_IMG_MENU = path.join(MEDIA, 'imgmenu.jpg')
const FILE_IMG_DOC = path.join(MEDIA, 'imgdokumen.jpg')
const FILE_VIDEO = path.join(MEDIA, 'menuv2.mp4')

// ---- daftar varian (12 varian bawaan) ----------------------------------
const VARIANTS = [
  { id: 'kz1', n: 1, title: 'V1 Interactive Message', desc: 'Menu interactive message dasar (header gambar + tombol)' },
  { id: 'kz2', n: 2, title: 'V2 Video Menu', desc: 'Menu dengan video GIF' },
  { id: 'kz3', n: 3, title: 'V3 Button Menu', desc: 'Menu dengan tombol (gambar + list menu)' },
  { id: 'kz4', n: 4, title: 'V4 Document Menu', desc: 'Menu bergaya dokumen' },
  { id: 'kz5', n: 5, title: 'V5 Simple Text Menu', desc: 'Menu gambar + teks sederhana' },
  { id: 'kz6', n: 6, title: 'V6 Product Card Menu', desc: 'Menu bergaya card produk (bisa reply foto/video)' },
  { id: 'kz7', n: 7, title: 'V7 Simple Button Menu', desc: 'Menu tombol sederhana' },
  { id: 'kz8', n: 8, title: 'V8 ButtonV2 Menu', desc: 'Menu pakai ButtonV2' },
  { id: 'kz9', n: 9, title: 'V9 Orbit Flow Menu', desc: 'Kartu lokasi dengan tombol flow interaktif' },
  { id: 'kz10', n: 10, title: 'V10 Nova Dashboard Menu', desc: 'Dashboard animasi video (GIF) dengan tombol kategori & info' },
  { id: 'kz11', n: 11, title: 'V11 A2UI Blocks Widget', desc: 'Blocks widget A2UI dengan card profil, tombol menu & info' },
  { id: 'kz12', n: 12, title: 'V12 Eclipse Panel Menu', desc: 'Panel info bot & user bergaya blok dengan tombol menu & info' }
]
const IDS = VARIANTS.map((v) => v.id)
const get = (id) => VARIANTS.find((v) => v.id === id)

// ---- util kecil --------------------------------------------------------------------------------
const botName = () => global.botname || global.namaBot || 'Haimiya MD'
const sc = hm.sc
const readFile = (f) => { try { return fs.readFileSync(f) } catch { return null } }
const menuImage = () => readFile(FILE_IMG_MENU) || readFile(FILE_IMG_DOC)
const docImage = () => readFile(FILE_IMG_DOC) || menuImage()
const tinyLog = (tag, e) => {
  const msg = String(e?.message || e || '')
  if (/Connection Closed|Timed Out/i.test(msg)) return
  console.log(`[KUREZAMENU] ${tag}:`, msg)
}

let _baileys = null
const baileys = () => (_baileys ??= require('./baileys-compat.js'))

async function resize(buf, w, h, jpegQ = 85) {
  if (!buf) return null
  try {
    return await require('sharp')(buf).resize(w, h, { fit: 'cover', position: 'center' }).jpeg({ quality: jpegQ }).toBuffer()
  } catch { return buf }
}

const _avatarCache = new Map()
async function avatarThumb(sock, jid) {
  const hit = _avatarCache.get(jid)
  if (hit && Date.now() - hit.t < 300000) return hit.b
  let out = null
  try {
    const url = await Promise.race([sock.profilePictureUrl(jid, 'image'), new Promise((_, r) => setTimeout(() => r(new Error('timeout')), 2500))])
    if (url) {
      const res = await require('axios').get(url, { responseType: 'arraybuffer', timeout: 3500 })
      out = await resize(Buffer.from(res.data), 300, 300, 80)
    }
  } catch {}
  out = out || (await resize(docImage(), 300, 300, 80)) || Buffer.alloc(0)
  _avatarCache.set(jid, { t: Date.now(), b: out })
  return out
}

// kutipan "Verified Business" ala Business (location message dari status@broadcast)
async function verifiedQuote(sock, m, labelOverride) {
  const thumb = await avatarThumb(sock, m.sender)
  const owner = String((Array.isArray(global.owner) ? global.owner[0] : global.owner) || '').replace(/[^0-9]/g, '')
  const saluranId = global.channel || ''
  const saluranName = global.channeln || botName()
  const stanzaId = 'HM' + crypto.randomBytes(8).toString('hex').toUpperCase()
  const name = labelOverride || `👑 ${m.pushName || 'WhatsApp User'} • WhatsApp Business Status`
  const loc = { locationMessage: { name, address: 'Verified Business Account ✓', jpegThumbnail: thumb } }
  const contextInfo = {
    stanzaId,
    isForwarded: true,
    forwardingScore: 9999,
    ...(owner ? { businessMessageForwardInfo: { businessOwnerJid: `${owner}@s.whatsapp.net` } } : {}),
    ...(saluranId ? { forwardedNewsletterMessageInfo: { newsletterName: `${saluranName} • Verified Official`, newsletterJid: saluranId, serverMessageId: 100 } } : {}),
    participant: '0@s.whatsapp.net',
    remoteJid: 'status@broadcast',
    quotedMessage: loc,
    mentionedJid: [m.sender]
  }
  const quotedLocation = { key: { id: stanzaId, fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: loc }
  return { quotedLocation, contextInfo }
}

// kutipan pesanan (order) untuk V10
async function orderQuote(title) {
  const thumb = (await resize(docImage(), 300, 300, 80)) || Buffer.alloc(0)
  return {
    participant: '0@s.whatsapp.net',
    remoteJid: 'status@broadcast',
    quotedMessage: { orderMessage: { orderId: String(Date.now()), thumbnail: thumb, itemCount: 2026, status: 0, surface: 0, message: title, orderTitle: '', sellerJid: '0@s.whatsapp.net', totalAmount1000: '0', totalCurrencyCode: 'IDR' } }
  }
}

const BIZ_NODE = [{ tag: 'biz', attrs: {}, content: [{ tag: 'interactive', attrs: { type: 'native_flow', v: '1' }, content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }] }] }]
const newId = (sock) => (typeof sock.generateMessageTag === 'function' ? sock.generateMessageTag() : crypto.randomBytes(16).toString('hex').toUpperCase())

// ---- teks standar (INFO BOT / INFO USER / CATATAN) ---------------------------------------------
function standardText(ctx, extra = '') {
  const akses = ctx.isOwner ? 'ᴏᴡɴᴇʀ' : ctx.isPremium ? 'ᴘʀᴇᴍɪᴜᴍ' : 'ᴜꜱᴇʀ'
  const mode = ctx.mode === 'self' ? 'ꜱᴇʟꜰ' : 'ᴘᴜʙʟɪᴄ'
  let t = `╭┈┈⬡「 *ɪɴꜰᴏ ʙᴏᴛ* 」
┃ ✧ ɴᴀᴍᴇ     : ${botName()}
┃ ✧ ᴠᴇʀꜱɪᴏɴ  : v${ctx.botVersion}
┃ ✧ ᴄᴏᴍᴍᴀɴᴅꜱ : ${ctx.totalCmds}
┃ ✧ ᴍᴏᴅᴇ     : ${mode}
┃ ✧ ᴘʀᴇꜰɪx   : ${ctx.prefix}
╰┈┈┈┈┈┈┈┈⬡

╭┈┈⬡「 *ɪɴꜰᴏ ᴜꜱᴇʀ* 」
┃ ✧ ɴᴀᴍᴀ   : ${ctx.name}
┃ ✧ ᴀᴋꜱᴇꜱ  : ${akses}
┃ ✧ ʟɪᴍɪᴛ  : ${ctx.limitText}
╰┈┈┈┈┈┈┈┈⬡

╭┈┈⬡「 *ᴄᴀᴛᴀᴛᴀɴ* 」
┃ ✧ 🅟 = ᴋʜᴜsᴜs ᴘʀᴇᴍɪᴜᴍ
┃ ✧ 🅐 = ᴋʜᴜsᴜs ᴀᴅᴍɪɴ
┃ ✧ 🅞 = ᴋʜᴜsᴜs ᴏᴡɴᴇʀ
╰┈┈┈┈┈┈┈┈⬡`
  if (extra && String(extra).trim()) t += `\n\n${String(extra).trim()}`
  return t
}

// daftar kategori sebagai teks (untuk V2 & V5, memakai readmore)
function categoryText(ctx) {
  const lines = [`┃ ✧ ${ctx.prefix}menu all`, ...ctx.catIds.map((c) => `┃ ✧ ${ctx.prefix}menu ${c}`)]
  return `${String.fromCharCode(8206).repeat(4001)}╭┈┈⬡「 *ᴋᴀᴛᴇɢᴏʀɪ ᴍᴇɴᴜ* 」\n${lines.join('\n')}\n╰┈┈┈┈┈┈┈┈⬡`
}

// ---- section tombol "single_select" (dinamis dari kategori Haimiya) ----------------------------
// style: 'emoji' (V1) | 'plain' (V3/V4/V6) | 'caps' (V7/V8/V9/V10-12)
function menuSections(ctx, style = 'plain') {
  const bot = botName()
  const taken = new Set()
  const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1)
  const title = (label, emoji) => {
    if (style === 'caps') return sc(`menu ${label}`)
    if (style === 'emoji') return `${emoji} Menu ${cap(label)}`
    return `Menu ${cap(label)}`
  }
  const desc = (id) => (style === 'emoji' ? `➜ ${ctx.categories[id].length} perintah di ${bot}` : `➜ ${bot}`)
  const all = { title: style === 'caps' ? sc('semua fitur') : style === 'emoji' ? '✨ Semua Fitur' : 'Semua Fitur', description: style === 'emoji' ? `➜ Tampilkan seluruh command ${bot}` : `➜ ${bot}`, id: `${ctx.prefix}menu all` }
  const MAIN = ['owner', 'store', 'premium']
  const main = MAIN.filter((c) => ctx.catIds.includes(c))
  const rest = ctx.catIds.filter((c) => !main.includes(c))
  const row = (id) => ({ title: title(id, hm.iconFor(id, taken)), description: desc(id), id: `${ctx.prefix}menu ${id}` })
  const sections = [{ title: style === 'caps' ? 'Menu Utama' : 'Menu Utama', highlight_label: style === 'emoji' || style === 'caps' ? '🔥' : 'Rekomendasi', rows: [all, ...main.map(row)] }]
  if (rest.length) sections.push({ title: style === 'caps' ? sc('kategori menu lain') : 'Kategori Menu Lain', rows: rest.map(row) })
  return sections
}

function infoSections(ctx) {
  const bot = botName()
  const p = ctx.prefix
  return [{
    title: 'Informasi Bot',
    highlight_label: 'ℹ️',
    rows: [
      { title: 'ᴘɪɴɢ / sᴘᴇᴇᴅ', description: `➜ ${bot}`, id: `${p}ping` },
      { title: 'ᴏᴡɴᴇʀ ʙᴏᴛ', description: `➜ ${bot}`, id: `${p}owner` },
      { title: 'sᴄʀɪᴘᴛ ɪɴꜰᴏ', description: `➜ ${bot}`, id: `${p}script` },
      { title: 'ʀᴜʟᴇs ʙᴏᴛ', description: `➜ ${bot}`, id: `${p}rules` }
    ]
  }]
}

// native flow dua tombol (menu + info) untuk V10/V11/V12
function menuNativeFlow(ctx) {
  const bName = botName()
  return {
    messageParamsJson: JSON.stringify({
      bottom_sheet: { in_thread_buttons_limit: 2, divider_indices: [1, 2, 3, 999], list_title: bName, button_title: sc('menu') },
      tap_target_configuration: { title: '▸ Menu & Info ◂', description: 'Pilih Menu', canonical_url: bName, domain: 'shop.example.com', button_index: 0 }
    }),
    buttons: [
      { name: 'single_select', buttonParamsJson: JSON.stringify({ icon: 'DOCUMENT', title: sc('menu'), sections: menuSections(ctx, 'caps'), has_multiple_buttons: true }) },
      { name: 'single_select', buttonParamsJson: JSON.stringify({ icon: 'REVIEW', title: sc('info'), sections: infoSections(ctx), has_multiple_buttons: true }) }
    ]
  }
}

// ---- fallback bertingkat: gambar -> teks --------------------------------------------------------
async function sendText(sock, m, text, quoted) {
  return sock.sendMessage(m.chat, { text, contextInfo: { mentionedJid: [m.sender] } }, { quoted: quoted || m })
}

// ======================================================================================================
//  V1 — Interactive Message dasar (header gambar + single_select + cta_url + quick_reply)
// ======================================================================================================
async function v1(sock, m, ctx) {
  const text = standardText(ctx, ctx.teks)
  const vq = await verifiedQuote(sock, m)
  try {
    const { generateWAMessageFromContent, proto, prepareWAMessageMedia } = baileys()
    let header = { title: botName(), hasMediaAttachment: false }
    try {
      const vid = readFile(FILE_VIDEO)
      if (vid) {
        const media = await prepareWAMessageMedia({ video: vid, gifPlayback: true }, { upload: sock.waUploadToServer })
        if (media?.videoMessage) header = { hasMediaAttachment: true, videoMessage: media.videoMessage }
      }
    } catch {}
    const buttons = [
      { name: 'single_select', buttonParamsJson: JSON.stringify({ title: '☰ DAFTAR MENU', sections: menuSections(ctx, 'emoji') }) },
      { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '⚡ Ping', id: `${ctx.prefix}ping` }) },
      { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '🔎 Script', id: `${ctx.prefix}script` }) }
    ]
    if (global.linkSaluran || global.channelLink) {
      buttons.splice(1, 0, { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: '📢 Saluran Resmi', url: global.linkSaluran || global.channelLink, merchant_url: global.linkSaluran || global.channelLink }) })
    }
    const msg = generateWAMessageFromContent(m.chat, {
      messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2, messageSecret: crypto.randomBytes(32) },
      interactiveMessage: proto.Message.InteractiveMessage.create({
        body: proto.Message.InteractiveMessage.Body.create({ text }),
        footer: proto.Message.InteractiveMessage.Footer.create({ text: `⚡ ${botName()} • Multi-Device v${ctx.botVersion}` }),
        header: proto.Message.InteractiveMessage.Header.create(header),
        nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({ buttons, messageParamsJson: '{}' }),
        contextInfo: { ...vq.contextInfo, mentionedJid: [m.sender] }
      })
    }, { userJid: sock.user?.id || m.sender, quoted: vq.quotedLocation })
    await sock.relayMessage(m.chat, msg.message, { messageId: msg.key.id, additionalNodes: BIZ_NODE })
  } catch (e) {
    tinyLog('V1', e)
    try { await sock.sendMessage(m.chat, { text, contextInfo: vq.contextInfo }, { quoted: vq.quotedLocation }) } catch { await sendText(sock, m, text) }
  }
}

// ======================================================================================================
//  V2 — Video Menu (GIF)
// ======================================================================================================
async function v2(sock, m, ctx) {
  let text = standardText(ctx, ctx.teks)
  if (ctx.isMain) text += `\n\n${categoryText(ctx)}`
  try {
    const video = readFile(FILE_VIDEO)
    if (!video) throw new Error('menuv2.mp4 tidak ditemukan')
    const owner = String((Array.isArray(global.owner) ? global.owner[0] : global.owner) || '').replace(/[^0-9]/g, '')
    await sock.sendMessage(m.chat, {
      video, caption: text, gifPlayback: true,
      contextInfo: {
        mentionedJid: [m.sender],
        isForwarded: false,
        forwardingScore: 9999,
        ...(owner ? { businessMessageForwardInfo: { businessOwnerJid: `${owner}@s.whatsapp.net` } } : {}),
        ...(global.channel ? { forwardedNewsletterMessageInfo: { newsletterName: botName(), newsletterJid: global.channel } } : {})
      }
    }, { quoted: m })
  } catch (e) {
    tinyLog('V2', e)
    await sendText(sock, m, text)
  }
}

// ======================================================================================================
//  V3 — Button Menu (gambar + caption + tombol single_select, kutipan kontak)
// ======================================================================================================
async function v3(sock, m, ctx) {
  const text = standardText(ctx, ctx.teks)
  const owner = String((Array.isArray(global.owner) ? global.owner[0] : global.owner) || '').replace(/[^0-9]/g, '')
  const stanzaId = 'HM' + crypto.randomBytes(6).toString('hex').toUpperCase()
  const bn = botName()
  const qkontak = {
    key: { participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast', fromMe: false, id: stanzaId },
    message: { contactMessage: { displayName: bn, vcard: `BEGIN:VCARD\nVERSION:3.0\nN:${bn};;;;\nFN:${bn}\nORG:${bn};\nTEL;type=CELL;type=VOICE;waid=${owner || '0'}:+${owner || '0'}\nEND:VCARD`, sendEphemeral: true } }
  }
  try {
    await sock.sendMessage(m.chat, {
      buttons: [{ buttonId: 'action', buttonText: { displayText: 'Lihat Menu' }, type: 4, nativeFlowInfo: { name: 'single_select', paramsJson: JSON.stringify({ title: 'Select menu', sections: menuSections(ctx, 'plain') }) } }],
      headerType: 4,
      viewOnce: true,
      video: readFile(FILE_VIDEO), gifPlayback: true,
      caption: text,
      contextInfo: {
        stanzaId, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast', quotedMessage: qkontak.message,
        mentionedJid: [m.sender], isForwarded: true, forwardingScore: 9999,
        ...(owner ? { businessMessageForwardInfo: { businessOwnerJid: `${owner}@s.whatsapp.net` } } : {}),
        ...(global.channel ? { forwardedNewsletterMessageInfo: { newsletterName: global.channeln || bn, newsletterJid: global.channel, serverMessageId: 100 } } : {})
      }
    }, { quoted: qkontak })
  } catch (e) {
    tinyLog('V3', e)
    try { await sock.sendMessage(m.chat, { video: readFile(FILE_VIDEO), gifPlayback: true, caption: text, contextInfo: { mentionedJid: [m.sender] } }, { quoted: m }) } catch { await sendText(sock, m, text) }
  }
}

// ======================================================================================================
//  V4 — Document Menu
// ======================================================================================================
async function v4(sock, m, ctx) {
  const text = standardText(ctx, ctx.teks)
  const thumb = menuImage()
  const ad = { title: `📆 ${ctx.tanggal}`, body: `v${ctx.botVersion}`, thumbnail: thumb, mediaType: 1, renderLargerThumbnail: true, sourceUrl: global.linkSaluran || 'https://whatsapp.com' }
  try {
    await sock.sendMessage(m.chat, {
      footer: '',
      buttons: [{ buttonId: 'action', buttonText: { displayText: 'Lihat Menu' }, type: 4, nativeFlowInfo: { name: 'single_select', paramsJson: JSON.stringify({ title: `Menu ${botName()}`, sections: menuSections(ctx, 'plain') }) } }],
      headerType: 1,
      viewOnce: true,
      document: readFile(path.join(__dirname, '..', 'package.json')) || Buffer.from('{}'),
      fileName: 'ㅤ',
      mimetype: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      fileLength: 0,
      caption: text,
      contextInfo: {
        mentionedJid: [m.sender], isForwarded: false,
        ...(global.channel ? { forwardedNewsletterMessageInfo: { newsletterJid: global.channel, newsletterName: botName(), serverId: 200 } } : {}),
        externalAdReply: ad
      }
    }, { quoted: m })
  } catch (e) {
    tinyLog('V4', e)
    try { await sock.sendMessage(m.chat, { text, contextInfo: { mentionedJid: [m.sender], externalAdReply: { ...ad, title: botName(), body: ctx.tanggal } } }, { quoted: m }) } catch { await sendText(sock, m, text) }
  }
}

// ======================================================================================================
//  V5 — Simple Text Menu (gambar + caption)
// ======================================================================================================
async function v5(sock, m, ctx) {
  let text = standardText(ctx, ctx.teks)
  if (ctx.isMain) text += `\n\n${categoryText(ctx)}`
  try {
    await sock.sendMessage(m.chat, { video: readFile(FILE_VIDEO), gifPlayback: true, caption: text, contextInfo: { mentionedJid: [m.sender] } }, { quoted: m })
  } catch (e) {
    tinyLog('V5', e)
    await sendText(sock, m, text)
  }
}

// ======================================================================================================
//  V6 — Product Card Menu (reply foto/video untuk ganti gambar produk)
// ======================================================================================================
async function v6(sock, m, ctx) {
  const text = standardText(ctx, ctx.teks)
  try {
    const { prepareWAMessageMedia, downloadContentFromMessage } = baileys()
    let product = null
    let isVideo = false
    const q = m.quoted && (m.quoted.msg || m.quoted)
    try {
      const kind = q?.imageMessage ? 'image' : q?.videoMessage ? 'video' : null
      if (kind) {
        const stream = await downloadContentFromMessage(q.imageMessage || q.videoMessage, kind)
        const chunks = []
        for await (const c of stream) chunks.push(c)
        product = await prepareWAMessageMedia({ [kind]: Buffer.concat(chunks) }, { upload: sock.waUploadToServer })
        isVideo = kind === 'video'
      }
    } catch {}
    if (!product) product = await prepareWAMessageMedia({ image: menuImage() }, { upload: sock.waUploadToServer })

    const msg = {
      interactiveMessage: {
        body: { text },
        header: {
          hasMediaAttachment: true,
          productMessage: {
            product: {
              productImage: isVideo ? null : product.imageMessage || product,
              videoMessage: isVideo ? product.videoMessage || product : null,
              productId: `MENU-${Date.now()}`,
              title: botName(),
              description: ctx.tanggal,
              url: global.linkSaluran || 'https://whatsapp.com',
              productImageCount: 1,
              retailerId: botName(),
              reviewStatus: 'NO_REVIEW'
            },
            businessOwnerJid: '0@s.whatsapp.net'
          }
        },
        nativeFlowMessage: { buttons: [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: 'Select Menu', sections: menuSections(ctx, 'plain') }) }] },
        contextInfo: {
          forwardingScore: 999, isForwarded: false,
          ...(global.channel ? { forwardedNewsletterMessageInfo: { newsletterJid: global.channel, serverMessageId: 1, newsletterName: global.channeln || botName() } } : {}),
          mentionedJid: [m.sender],
          externalAdReply: { title: botName(), body: `📆 ${ctx.tanggal}`, thumbnail: menuImage(), sourceUrl: global.linkSaluran || 'https://whatsapp.com', mediaType: 1, renderLargerThumbnail: true }
        }
      }
    }
    await sock.relayMessage(m.chat, { viewOnceMessage: { message: msg } }, { messageId: newId(sock) })
  } catch (e) {
    tinyLog('V6', e)
    try {
      await sock.sendMessage(m.chat, { text, contextInfo: { mentionedJid: [m.sender], externalAdReply: { title: `— ${botName()}`, body: `© Powered by ${global.namaOwner || 'Owner'}`, thumbnail: menuImage(), sourceUrl: global.linkSaluran || 'https://whatsapp.com', mediaType: 1, renderLargerThumbnail: true } } }, { quoted: m })
    } catch { await sendText(sock, m, text) }
  }
}

// ======================================================================================================
//  V7 — Simple Button Menu (greeting di body, info di footer)
// ======================================================================================================
const greeting = (m) => `☘️ Hi @${m.sender.split('@')[0]} welcome to *${botName()}*, your smart assistant 2026. ready to help you anytime with fast, simple, and powerful features.`

async function v7(sock, m, ctx) {
  const text = standardText(ctx, ctx.teks)
  try {
    const { generateWAMessageFromContent, proto, prepareWAMessageMedia } = baileys()
    const media = await prepareWAMessageMedia({ video: readFile(FILE_VIDEO), gifPlayback: true }, { upload: sock.waUploadToServer })
    const msg = generateWAMessageFromContent(m.chat, {
      viewOnceMessage: {
        message: {
          interactiveMessage: proto.Message.InteractiveMessage.create({
            contextInfo: { mentionedJid: [m.sender] },
            body: proto.Message.InteractiveMessage.Body.create({ text: greeting(m) }),
            footer: proto.Message.InteractiveMessage.Footer.create({ text }),
            header: proto.Message.InteractiveMessage.Header.create({ hasMediaAttachment: true, videoMessage: media.videoMessage }),
            nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
              buttons: [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: '𝕃𝕚𝕤𝕥 𝕄𝕖𝕟𝕦', sections: menuSections(ctx, 'caps') }) }]
            })
          })
        }
      }
    }, { quoted: m })
    await sock.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
  } catch (e) {
    tinyLog('V7', e)
    await sendText(sock, m, text)
  }
}

// ======================================================================================================
//  V8 — ButtonV2 Menu
// ======================================================================================================
function newButtonV2(sock) {
  const { ButtonV2 } = require('./haimiya/library/baileys-mbuilder/index')
  return new ButtonV2(sock)
}

async function v8(sock, m, ctx) {
  const text = standardText(ctx, ctx.teks)
  try {
    const btn = newButtonV2(sock)
    btn.setContextInfo({ mentionedJid: [m.sender] })
    btn.setBody(greeting(m)).setFooter(text).setThumbnail(docImage()).addRawButton({
      buttonText: { displayText: '☘️ ʟɪsᴛ ᴍᴇɴᴜ' }, buttonId: 'menu_list', type: 1,
      nativeFlowInfo: { name: 'single_select', paramsJson: JSON.stringify({ title: '☘️ ʟɪsᴛ ᴍᴇɴᴜ', sections: menuSections(ctx, 'caps') }) }
    })
    await btn.send(m.chat)
  } catch (e) {
    tinyLog('V8', e)
    await sendText(sock, m, text)
  }
}

// ======================================================================================================
//  V9 — Orbit Flow Menu (kartu lokasi + tombol menu & script)
// ======================================================================================================
function infoFooterShort(ctx, extra) {
  const role = ctx.isOwner ? 'ᴏᴡɴᴇʀ' : ctx.isPremium ? 'ᴘʀᴇᴍɪᴜᴍ' : 'ᴜsᴇʀ'
  const display = botName().replace(/ai$/i, 'ᴀɪ')
  let t = `╭┈┈⬡「 *ɪɴꜰᴏ ʙᴏᴛ* 」
┃ ✧ ɴᴀᴍᴇ      : ${display} ᴠ${ctx.botVersion}
┃ ✧ ʀᴏʟᴇ      : ${role}
┃ ✧ ғᴇᴀᴛᴜʀᴇ's : ${ctx.totalCmds}
┃ ✧ ᴜsᴇʀ      : ${ctx.name}
┃ ✧ ᴘʀᴇꜰɪx    : ${ctx.prefix}
╰┈┈┈┈┈┈┈┈⬡

╭┈┈⬡「 *ᴄᴀᴛᴀᴛᴀɴ* 」
┃ ✧ 🅟 = ᴋʜᴜsᴜs ᴘʀᴇᴍɪᴜᴍ
┃ ✧ 🅐 = ᴋʜᴜsᴜs ᴀᴅᴍɪɴ
┃ ✧ 🅞 = ᴋʜᴜsᴜs ᴏᴡɴᴇʀ
╰┈┈┈┈┈┈┈┈⬡`
  if (extra && String(extra).trim()) t += `\n\n${String(extra).trim()}`
  return `${t}\n\n© ${botName()}`
}

const jamWib = () => new Date().toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false }).replace(/[.:]/g, ' : ')

async function v9(sock, m, ctx) {
  const greet = `ꨄ Hi @${m.sender.split('@')[0]} welcome to *${botName()}*, your smart assistant 2026. ready to help you anytime with fast, simple, and powerful features.`
  const footer = infoFooterShort(ctx, ctx.teks)
  try {
    const btn = newButtonV2(sock)
    btn.loadFrom({
      buttonsMessage: {
        locationMessage: { degreesLatitude: 0, degreesLongitude: 0, name: botName(), address: jamWib(), jpegThumbnail: menuImage() },
        contentText: greet,
        footerText: footer,
        buttons: [
          { buttonId: 'menu', buttonText: { displayText: '☰ menu' }, nativeFlowInfo: { name: 'single_select', paramsJson: JSON.stringify({ title: 'Pilih Menu', sections: menuSections(ctx, 'caps') }) }, type: 1 },
          { buttonId: `${ctx.prefix}script`, buttonText: { displayText: '⌕ script' }, nativeFlowInfo: { name: 'quick_reply', paramsJson: JSON.stringify({ display_text: '⌕ script', id: `${ctx.prefix}script` }) }, type: 1 }
        ],
        headerType: 6,
        contextInfo: { mentionedJid: [m.sender] }
      }
    })
    await btn.send(m.chat)
  } catch (e) {
    tinyLog('V9', e)
    await sock.sendMessage(m.chat, { text: `${greet}\n\n${footer}`, contextInfo: { mentionedJid: [m.sender] } }, { quoted: m })
  }
}

// ======================================================================================================
//  V12 — Eclipse Panel (gambar besar + dua tombol Menu/Info). V10 memakai fungsi ini sebagai cadangan.
// ======================================================================================================
async function eclipse(sock, m, ctx, bodyText, footerText) {
  const vq = await verifiedQuote(sock, m, `info contact : ${m.pushName || botName()}`)
  try {
    const { prepareWAMessageMedia } = baileys()
    const vid = readFile(FILE_VIDEO)
    let img
    if (vid) img = (await prepareWAMessageMedia({ video: vid, gifPlayback: true }, { upload: sock.waUploadToServer }))?.videoMessage
    await sock.relayMessage(m.chat, {
      interactiveMessage: {
        header: { hasMediaAttachment: !!img, ...(img ? { videoMessage: img } : {}) },
        body: { text: bodyText },
        footer: { text: footerText || `⚡ ${botName()} • Multi-Device v${ctx.botVersion}` },
        contextInfo: vq.contextInfo,
        nativeFlowMessage: menuNativeFlow(ctx)
      }
    }, { messageId: newId(sock), additionalNodes: BIZ_NODE })
  } catch (e) {
    tinyLog('V12', e)
    try { await sock.sendMessage(m.chat, { video: readFile(FILE_VIDEO), gifPlayback: true, caption: bodyText, contextInfo: vq.contextInfo }, { quoted: vq.quotedLocation }) } catch { await sock.sendMessage(m.chat, { text: bodyText, contextInfo: vq.contextInfo }, { quoted: vq.quotedLocation }) }
  }
}

async function v12(sock, m, ctx) {
  return eclipse(sock, m, ctx, standardText(ctx, ctx.teks))
}

// ======================================================================================================
//  V10 — Nova Dashboard (video GIF + dua tombol Menu/Info)
// ======================================================================================================
async function v10(sock, m, ctx) {
  const greet = `ꨄ Hi @${m.sender.split('@')[0]} welcome to *${botName()}*, your smart assistant 2026. ready to help you anytime with fast, simple, and powerful features.`
  const footer = infoFooterShort(ctx, ctx.isMain ? '' : ctx.teks)
  try {
    const video = readFile(FILE_VIDEO)
    if (!video) throw new Error('menuv2.mp4 tidak ditemukan')
    const oq = await orderQuote(`© ${sc(botName())}`)
    const { prepareWAMessageMedia } = baileys()
    const media = await prepareWAMessageMedia({ video, gifPlayback: true }, { upload: sock.waUploadToServer })
    if (!media?.videoMessage) throw new Error('Gagal menyiapkan video header')
    await sock.relayMessage(m.chat, {
      interactiveMessage: {
        header: { hasMediaAttachment: true, videoMessage: media.videoMessage },
        body: { text: greet },
        footer: { text: footer },
        contextInfo: { forwardingScore: 0, isForwarded: false, participant: oq.participant, remoteJid: oq.remoteJid, quotedMessage: oq.quotedMessage, mentionedJid: [m.sender] },
        nativeFlowMessage: menuNativeFlow(ctx)
      }
    }, { messageId: newId(sock) })
  } catch (e) {
    tinyLog('V10', e)
    await eclipse(sock, m, ctx, `${greet}\n\n${footer}`, footer)
  }
}

// ======================================================================================================
//  V11 — A2UI Blocks Widget
// ======================================================================================================
async function v11(sock, m, ctx) {
  const hasTeks = !!(ctx.teks && String(ctx.teks).trim())
  const akses = ctx.isOwner ? 'ᴏᴡɴᴇʀ' : ctx.isPremium ? 'ᴘʀᴇᴍɪᴜᴍ' : 'ᴜꜱᴇʀ'
  const mode = ctx.mode === 'self' ? 'ꜱᴇʟꜰ' : 'ᴘᴜʙʟɪᴄ'
  const infoBot = ['╭┈┈┈┈⬡「 *ɪɴꜰᴏ ʙᴏᴛ* 」', `┃ ✧ ɴᴀᴍᴇ     : ${botName()}`, `┃ ✧ ᴠᴇʀꜱɪᴏɴ  : v${ctx.botVersion}`, `┃ ✧ ᴄᴏᴍᴍᴀɴᴅꜱ : ${ctx.totalCmds}`, `┃ ✧ ᴍᴏᴅᴇ     : ${mode}`, `┃ ✧ ᴘʀᴇꜰɪx   : ${ctx.prefix}`, '╰┈┈┈┈┈┈┈┈┈┈┈┈⬡'].join('\n')
  const infoUser = ['╭┈┈┈┈⬡「 *ɪɴꜰᴏ ᴜꜱᴇʀ* 」', `┃ ✧ ɴᴀᴍᴀ   : ${ctx.name}`, `┃ ✧ ᴀᴋꜱᴇꜱ  : ${akses}`, `┃ ✧ ʟɪᴍɪᴛ  : ${ctx.limitText}`, '╰┈┈┈┈┈┈┈┈┈┈┈┈⬡'].join('\n')
  const catatan = ['╭┈┈┈┈⬡「 *ᴄᴀᴛᴀᴛᴀɴ* 」', '┃ ✧ 🅟 = ᴋʜᴜsᴜs ᴘʀᴇᴍɪᴜᴍ', '┃ ✧ 🅐 = ᴋʜᴜsᴜs ᴀᴅᴍɪɴ', '┃ ✧ 🅞 = ᴋʜᴜsᴜs ᴏᴡɴᴇʀ', '╰┈┈┈┈┈┈┈┈┈┈┈┈⬡'].join('\n')
  const fullText = [infoBot, infoUser, catatan, ...(hasTeks ? [String(ctx.teks).trim()] : [])].join('\n\n')
  const uuid = crypto.randomUUID()
  const children = ['card_info_bot', 'card_info_user', 'card_catatan', ...(hasTeks ? ['card_menu'] : [])]
  const card = (id, child) => ({ id, component: 'Card', child })
  const txt = (id, text) => ({ id, component: 'Text', text, variant: 'body' })
  const components = [
    { id: 'root', component: 'Column', children },
    card('card_info_bot', 'info_bot_text'), txt('info_bot_text', infoBot),
    card('card_info_user', 'info_user_text'), txt('info_user_text', infoUser),
    card('card_catatan', 'catatan_text'), txt('catatan_text', catatan),
    ...(hasTeks ? [card('card_menu', 'menu_text'), txt('menu_text', String(ctx.teks).trim())] : [])
  ]
  const vq = await verifiedQuote(sock, m, `info contact : ${m.pushName || botName()}`)
  try {
    const { generateWAMessageFromContent, prepareWAMessageMedia } = baileys()
    let imgMsg = null
    try {
      const vid = readFile(FILE_VIDEO)
      if (vid) imgMsg = (await prepareWAMessageMedia({ video: vid, gifPlayback: true }, { upload: sock.waUploadToServer }))?.videoMessage || null
    } catch {}
    const msg = generateWAMessageFromContent(m.chat, {
      messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2, messageSecret: crypto.randomBytes(32) },
      interactiveMessage: {
        header: { hasMediaAttachment: !!imgMsg, ...(imgMsg ? { videoMessage: imgMsg } : {}) },
        nativeFlowMessage: menuNativeFlow(ctx),
        bloksWidget: {
          uuid,
          data: JSON.stringify({ version: 'v0.9', createSurface: { surfaceId: `starcore-widget=${uuid}`, catalogId: 'https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json', components } }),
          type: 'im_a2ui',
          fallback: fullText
        },
        contextInfo: { expiration: 7776000, ...vq.contextInfo }
      }
    }, { userJid: sock.user?.id || m.sender, quoted: vq.quotedLocation })
    await sock.relayMessage(m.chat, msg.message, { messageId: msg.key.id, additionalNodes: BIZ_NODE })
  } catch (e) {
    tinyLog('V11', e)
    try { await sock.sendMessage(m.chat, { text: fullText, contextInfo: vq.contextInfo }, { quoted: vq.quotedLocation }) } catch { await sendText(sock, m, fullText) }
  }
}

const SENDERS = { kz1: v1, kz2: v2, kz3: v3, kz4: v4, kz5: v5, kz6: v6, kz7: v7, kz8: v8, kz9: v9, kz10: v10, kz11: v11, kz12: v12 }

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
function tanggalWib() {
  const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }))
  return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`
}

/**
 * Kirim menu dengan varian Kureza.
 * o: { variant, sock, m, categories: {cat:[cmd..]}, teks (teks isi kategori; kosong = menu utama),
 *      prefix, isOwner, isPremium, limitText, botVersion, mode }
 * return true bila varian dikenal & dikirim.
 */
async function send(o) {
  const fn = SENDERS[o.variant]
  if (!fn) return false
  const categories = {}
  let totalCmds = 0
  for (const [cat, cmds] of Object.entries(o.categories || {})) {
    const n = (cmds || []).length
    if (n) { categories[cat] = cmds; totalCmds += n }
  }
  const ctx = {
    categories,
    catIds: Object.keys(categories).sort(),
    totalCmds,
    teks: o.teks || '',
    isMain: !(o.teks && String(o.teks).trim()),
    prefix: o.prefix || '.',
    isOwner: !!o.isOwner,
    isPremium: !!o.isPremium,
    limitText: o.limitText || 'Free',
    botVersion: o.botVersion || global.versi || '1.0',
    mode: o.mode || 'public',
    name: o.m.pushName || 'User',
    tanggal: tanggalWib()
  }
  await fn(o.sock, o.m, ctx)
  return true
}

module.exports = { VARIANTS, IDS, get, send, menuSections, infoSections, standardText }
