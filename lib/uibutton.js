// Mode BUTTON (.uimode button): balasan perintah otomatis dikirim sebagai pesan bertombol interaktif
// (buttonsMessage, sama seperti banner "Akses Denied" di lib/register.js), tanpa mengubah plugin satu per satu.
//  - install(sock): membungkus sock.sendMessage. Hanya balasan teks / gambar / video-berkaption yang keluar dari DALAM
//    perintah (run) ke chat asal yang dijadikan tombol. Pesan lain (welcome, broadcast, react, edit, dll) tidak disentuh.
//  - Gagal bikin/kirim tombol -> otomatis kirim biasa. Perintah di global.uiPlain tetap polos.
//  - Saklar: config 'uiButton' (diatur lewat .uimode button | rich | text, langsung aktif tanpa restart).
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import _m70 from 'async_hooks'
const { AsyncLocalStorage } = _m70
import config from './config.js'

const als = new AsyncLocalStorage()
const enabled = () => String(config.get('uiButton')) === 'true'
const set = (v) => config.set('uiButton', !!v)

const TEXT_KEYS = new Set(['text', 'mentions'])
const MEDIA_KEYS = new Set(['image', 'video', 'caption', 'mentions', 'mimetype'])

const btn = (label, id) => ({ buttonId: id, buttonText: { displayText: label }, type: 1,
  nativeFlowInfo: { name: 'quick_reply', paramsJson: JSON.stringify({ display_text: label, id }) } })

function plan(content) {
  if (!content || typeof content !== 'object') return null
  const keys = Object.keys(content)
  if (typeof content.text === 'string' && content.text.trim() && keys.every((k) => TEXT_KEYS.has(k))) {
    return { kind: 'text', text: content.text, mentions: content.mentions }
  }
  const media = content.image ? 'image' : content.video ? 'video' : null
  if (media && !(content.image && content.video) && keys.every((k) => MEDIA_KEYS.has(k)) && typeof content.caption === 'string' && content.caption.trim()) {
    return { kind: media, media: content[media], text: content.caption, mentions: content.mentions }
  }
  return null
}

async function convert(sock, ctx, jid, content) {
  const p = plan(content)
  if (!p) return null
  const baileys = require('@whiskeysockets/baileys')
  let head = { headerType: 1 }
  if (p.kind !== 'text') {
    const up = await baileys.prepareWAMessageMedia({ [p.kind]: p.media }, { upload: sock.waUploadToServer })
    head = p.kind === 'image' ? { headerType: 4, imageMessage: up.imageMessage } : { headerType: 5, videoMessage: up.videoMessage }
  }
  const pre = ctx.prefix || '.'
  const mentioned = [...new Set([].concat(p.mentions || []))]
  const msg = await require('./flowbtn').relay(sock, jid, {
    buttonsMessage: {
      ...head, contentText: p.text,
      footerText: `© ${config.get('botName') || global.botName || 'Bot'} • ${config.get('credit') || 'Haimiya MD'}`,
      buttons: [btn('📜 Menu', `${pre}menu`), btn('👤 Owner', `${pre}owner`)],
      contextInfo: { mentionedJid: mentioned }
    }
  }, { quoted: ctx.m && ctx.m.msg })
  return msg
}

function install(sock) {
  if (!sock || sock.__uibutton || typeof sock.relayMessage !== 'function') return sock
  sock.__uibutton = true
  const orig = sock.sendMessage.bind(sock)
  sock.sendMessage = async (jid, content, options) => {
    const ctx = als.getStore()
    if (ctx && jid === ctx.m.chat && enabled()) {
      const plain = [].concat(global.uiPlain || []).map((x) => String(x).toLowerCase())
      if (!plain.includes(String(ctx.command || '').toLowerCase())) {
        try { const sent = await convert(sock, ctx, jid, content); if (sent) return sent }
        catch (e) { console.log('[UIBUTTON] gagal, kirim biasa:', e.message) }
      }
    }
    return orig(jid, content, options)
  }
  return sock
}

// jalankan fn dengan konteks perintah supaya wrapper tahu balasan ini bagian dari perintah
function run(ctx, fn) {
  if (!ctx || ctx.platform !== 'whatsapp') return fn()
  return als.run(ctx, fn)
}

const _exports = { install, run, enabled, set, plan }

export default _exports
export { _exports as 'module.exports' }
