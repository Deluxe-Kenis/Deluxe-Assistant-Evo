/*
 * Adapter Telegram untuk Haimiya.
 * Memakai Bot API langsung (fetch bawaan Node 20+, tanpa dependensi baru) dan membuat objek `sock`
 * yang meniru subset Baileys (sendMessage text/react/edit/image/video/audio/document/sticker,
 * groupMetadata, groupFetchAllParticipating) + `serialize` yang menghasilkan objek `m` seperti di WhatsApp.
 * Jadi handler.js, plugin, dan case.js yang sama bisa jalan di Telegram.
 *
 * ID: chat = `<chat_id>@telegram`, pengirim = `<user_id>@telegram`.
 */
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import config from './config.js'
import loader from './loader.js'

const CHATS_FILE = path.join(__dirname, '..', 'database', 'tg-chats.json')
const MAX_TEXT = 4000
const MAX_CAPTION = 1024
const REACT_MAP = { '⏳': '👀', '🕕': '👀', '📞': '👀', '✅': '👍', '❌': '👎', '😭': '😭' }

// ---------- format: markdown WhatsApp -> HTML Telegram ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
function waToHtml(text) {
  const slots = []
  const keep = (h) => `\u0000${slots.push(h) - 1}\u0000`
  let s = String(text).replace(/‎/g, '') // READMORE WhatsApp tidak dipakai di Telegram
    .replace(/```([\s\S]*?)```/g, (_, c) => keep(`<pre>${esc(c.replace(/^\n|\n$/g, ''))}</pre>`))
    .replace(/`([^`\n]+)`/g, (_, c) => keep(`<code>${esc(c)}</code>`))
  s = esc(s)
  const edge = '(?=$|[\\s).,!?:;])'
  s = s.replace(new RegExp(`(^|[\\s(])\\*([^\\s*][^*\\n]*?)\\*${edge}`, 'g'), '$1<b>$2</b>')
    .replace(new RegExp(`(^|[\\s(])_([^\\s_][^_\\n]*?)_${edge}`, 'g'), '$1<i>$2</i>')
    .replace(new RegExp(`(^|[\\s(])~([^\\s~][^~\\n]*?)~${edge}`, 'g'), '$1<s>$2</s>')
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => slots[i])
}
const stripWa = (t) => String(t).replace(/‎/g, '')

function chunkText(text, size = MAX_TEXT) {
  const out = []
  let rest = stripWa(text)
  while (rest.length > size) {
    let cut = rest.lastIndexOf('\n', size)
    if (cut < size / 2) cut = size
    out.push(rest.slice(0, cut))
    rest = rest.slice(cut).replace(/^\n/, '')
  }
  out.push(rest)
  return out
}

// ---------- penyimpanan daftar grup (untuk .bc) ----------
function readChats() { try { return JSON.parse(fs.readFileSync(CHATS_FILE, 'utf8')) } catch { return {} } }
function rememberChat(id, title) {
  const o = readChats()
  if (o[id] === title) return
  o[id] = title
  try { fs.mkdirSync(path.dirname(CHATS_FILE), { recursive: true }); fs.writeFileSync(CHATS_FILE, JSON.stringify(o, null, 2)) } catch {}
}

// ---------- socket Telegram ----------
function createSock(token, apiBase = 'https://api.telegram.org') {
  const base = String(apiBase).replace(/\/+$/, '')
  const threads = new Map() // chat_id -> message_thread_id (grup forum/topik)
  let me = null

  async function api(method, params = {}, files = null, timeoutMs = 60000) {
    let body, headers
    if (files) {
      const fd = new FormData()
      for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) fd.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v))
      for (const [k, f] of Object.entries(files)) fd.append(k, new Blob([f.buffer], { type: f.mime || 'application/octet-stream' }), f.name || 'file')
      body = fd
    } else {
      body = JSON.stringify(params)
      headers = { 'content-type': 'application/json' }
    }
    const res = await fetch(`${base}/bot${token}/${method}`, { method: 'POST', body, headers, signal: AbortSignal.timeout(timeoutMs) })
    const j = await res.json().catch(() => null)
    if (!j?.ok) {
      const e = new Error(j?.description || `HTTP ${res.status}`)
      e.code = j?.error_code
      e.retryAfter = j?.parameters?.retry_after
      throw e
    }
    return j.result
  }

  const idOf = (jid) => String(jid).split('@')[0]
  const result = (jid, r) => ({ key: { remoteJid: jid, id: String(r?.message_id ?? ''), fromMe: true }, message: {}, tg: r })

  async function sendText(chatId, text, extra) {
    let last
    for (const part of chunkText(text)) {
      if (!part.trim()) continue
      try { last = await api('sendMessage', { chat_id: chatId, text: waToHtml(part), parse_mode: 'HTML', link_preview_options: { is_disabled: true }, ...extra }) }
      catch (e) {
        if (!/parse entities|can't find end/i.test(e.message)) throw e
        last = await api('sendMessage', { chat_id: chatId, text: part, link_preview_options: { is_disabled: true }, ...extra }) // gagal parse -> teks polos
      }
      extra = { ...extra, reply_markup: undefined, reply_parameters: undefined } // tombol & kutipan hanya di bagian pertama
    }
    return last
  }

  async function download(url) {
    if (/^https?:\/\//i.test(url)) {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(120000) })
      if (!r.ok) throw new Error(`Gagal unduh media (HTTP ${r.status})`)
      return Buffer.from(await r.arrayBuffer())
    }
    return fs.readFileSync(url)
  }

  const KINDS = {
    image: ['sendPhoto', 'photo'], video: ['sendVideo', 'video'], audio: ['sendAudio', 'audio'],
    document: ['sendDocument', 'document'], sticker: ['sendSticker', 'sticker']
  }

  async function sendMedia(chatId, kind, content, extra) {
    let [method, field] = KINDS[kind]
    if (kind === 'audio' && content.ptt) { method = 'sendVoice'; field = 'voice' }
    const src = content[kind]
    let caption = content.caption || ''
    const params = { chat_id: chatId, ...extra }
    let tail = ''
    if (caption.length > MAX_CAPTION) { tail = caption.slice(MAX_CAPTION); caption = caption.slice(0, MAX_CAPTION) }
    if (caption && kind !== 'sticker') { params.caption = waToHtml(caption); params.parse_mode = 'HTML' }
    if (kind === 'video') params.supports_streaming = true
    if (kind === 'document' && content.fileName) params.file_name = content.fileName
    const name = content.fileName || (kind === 'image' ? 'image.jpg' : kind === 'video' ? 'video.mp4' : kind === 'audio' ? 'audio.mp3' : kind === 'sticker' ? 'sticker.webp' : 'file')
    const mime = content.mimetype

    const upload = async (m, f, buf) => api(m, params, { [f]: { buffer: buf, name, mime } }, 300000)
    let r
    const isUrl = src && !Buffer.isBuffer(src) && /^https?:\/\//i.test(src.url || '')
    if (isUrl) { // coba biarkan Telegram menarik URL-nya langsung (lebih cepat)
      try { r = await api(method, { ...params, [field]: src.url }, null, 120000) } catch (e) { r = null }
    }
    if (!r) {
      const buf = Buffer.isBuffer(src) ? src : await download(src.url || src)
      try { r = await upload(method, field, buf) }
      catch (e) {
        if (kind === 'image' || kind === 'video' || kind === 'audio') r = await upload('sendDocument', 'document', buf) // terlalu besar/format tidak didukung -> kirim sebagai dokumen
        else throw e
      }
    }
    if (tail.trim()) await sendText(chatId, tail, { reply_parameters: params.reply_parameters })
    return r
  }

  const sock = {
    platform: 'telegram',
    get me() { return me },
    user: { id: '', name: '' },
    api,
    token,

    async sendMessage(jid, content = {}, opts = {}) {
      const chatId = idOf(jid)
      const extra = {}
      const th = threads.get(chatId)
      if (th) extra.message_thread_id = th
      const q = opts.quoted?.key?.id
      if (q) extra.reply_parameters = { message_id: Number(q), allow_sending_without_reply: true }

      if (content.react) {
        const emoji = REACT_MAP[content.react.text] || content.react.text
        await api('setMessageReaction', {
          chat_id: chatId, message_id: Number(content.react.key?.id),
          reaction: emoji ? [{ type: 'emoji', emoji }] : []
        })
        return null
      }
      if (content.edit) {
        const params = { chat_id: chatId, message_id: Number(content.edit.id), text: waToHtml(stripWa(content.text || '').slice(0, MAX_TEXT)), parse_mode: 'HTML', link_preview_options: { is_disabled: true } }
        try { return result(jid, await api('editMessageText', params)) }
        catch (e) {
          if (/not modified/i.test(e.message)) return result(jid, { message_id: content.edit.id })
          if (/parse entities/i.test(e.message)) return result(jid, await api('editMessageText', { ...params, text: stripWa(content.text || '').slice(0, MAX_TEXT), parse_mode: undefined }))
          throw e
        }
      }
      for (const kind of Object.keys(KINDS)) {
        if (content[kind]) return result(jid, await sendMedia(chatId, kind, content, extra))
      }
      if (content.tgButtons) {
        extra.reply_markup = {
          inline_keyboard: content.tgButtons.map((row) => row.map((b) => (b.url ? { text: b.text, url: b.url } : { text: b.text, callback_data: String(b.data).slice(0, 64) })))
        }
      }
      if (content.text !== undefined) return result(jid, await sendText(chatId, content.text, extra))
      return null
    },

    async groupMetadata(jid) {
      const id = idOf(jid)
      const [chat, admins] = await Promise.all([api('getChat', { chat_id: id }), api('getChatAdministrators', { chat_id: id })])
      return {
        id: jid, subject: chat.title || '',
        participants: admins.map((a) => ({ id: `${a.user.id}@telegram`, admin: a.status === 'creator' ? 'superadmin' : 'admin' }))
      }
    },
    async groupFetchAllParticipating() {
      const out = {}
      for (const [id, title] of Object.entries(readChats())) out[id] = { id, subject: title }
      return out
    },

    // ---- serialize: update Telegram -> objek m (sama bentuknya dengan serialize WhatsApp di handler.js) ----
    serialize(msg) {
      const chat = msg.chat
      const isGroup = chat.type !== 'private'
      const chatJid = `${chat.id}@telegram`
      const from = msg.from || {}
      const senderId = msg.sender_chat?.id ?? from.id
      const sender = `${senderId}@telegram`
      if (isGroup) rememberChat(chatJid, chat.title || '')
      if (msg.is_topic_message && msg.message_thread_id) threads.set(String(chat.id), msg.message_thread_id)
      else threads.delete(String(chat.id))

      const kindOf = (x) => x.photo ? 'imageMessage' : (x.video || x.animation || x.video_note) ? 'videoMessage'
        : (x.audio || x.voice) ? 'audioMessage' : x.document ? 'documentMessage' : x.sticker ? 'stickerMessage' : x.text ? 'conversation' : 'unknown'
      const fileIdOf = (x) => x.photo ? x.photo[x.photo.length - 1].file_id
        : (x.video || x.animation || x.video_note || x.audio || x.voice || x.document || x.sticker)?.file_id
      const downloader = (x) => async () => {
        const id = fileIdOf(x)
        if (!id) throw new Error('Pesan ini tidak berisi media')
        const f = await api('getFile', { file_id: id })
        const r = await fetch(`${base}/file/bot${token}/${f.file_path}`, { signal: AbortSignal.timeout(120000) })
        if (!r.ok) throw new Error(`Gagal unduh file (HTTP ${r.status})`)
        return Buffer.from(await r.arrayBuffer())
      }

      let text = msg.text || msg.caption || ''
      // "/cmd@NamaBot args" -> "/cmd args"; kalau ditujukan ke bot lain, abaikan
      const mt = /^(\S+?)@(\w+)(\s|$)/.exec(text)
      if (mt && /^[/!.#]/.test(mt[1])) {
        if (me?.username && mt[2].toLowerCase() !== me.username.toLowerCase()) text = ''
        else text = mt[1] + text.slice(mt[0].length - mt[3].length)
      }

      const key = { remoteJid: chatJid, id: String(msg.message_id), participant: isGroup ? sender : undefined, fromMe: false }
      const mentioned = (msg.entities || msg.caption_entities || []).filter((e) => e.type === 'text_mention' && e.user).map((e) => `${e.user.id}@telegram`)
      const type = kindOf(msg)
      const m = {
        msg: { key, message: { conversation: text }, tg: msg },
        key, chat: chatJid, isGroup, type, sender, altIds: [], fromMe: false,
        pushName: [from.first_name, from.last_name].filter(Boolean).join(' ') || from.username || chat.title || '',
        username: from.username || '',
        text,
        isImage: type === 'imageMessage',
        quoted: null,
        contextInfo: { mentionedJid: mentioned },
        download: downloader(msg)
      }
      const r = msg.reply_to_message
      if (r && !r.forum_topic_created) {
        const rType = kindOf(r)
        m.quoted = {
          key: { remoteJid: chatJid, id: String(r.message_id), participant: r.from ? `${r.sender_chat?.id ?? r.from.id}@telegram` : undefined, fromMe: !!r.from?.is_bot && r.from.id === me?.id },
          id: String(r.message_id), message: { [rType]: {} }, type: rType,
          sender: r.from || r.sender_chat ? `${r.sender_chat?.id ?? r.from.id}@telegram` : '',
          text: r.text || r.caption || '',
          download: downloader(r)
        }
      }
      return m
    }
  }
  sock._setMe = (u) => { me = u; sock.user = { id: `${u.id}@telegram`, name: u.first_name } }
  return sock
}

// ---------- jalankan bot (long polling) ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function registerCommands(sock) {
  try {
    const seen = new Set()
    const cmds = []
    for (const e of loader.getEntries()) {
      if (e.hidden || e.owner) continue
      if (e.platform && ![].concat(e.platform).includes('telegram')) continue
      const c = String(e.cmd).toLowerCase()
      if (!/^[a-z0-9_]{1,32}$/.test(c) || seen.has(c)) continue
      seen.add(c)
      cmds.push({ command: c, description: (e.desc || c).slice(0, 200) })
    }
    if (cmds.length) await sock.api('setMyCommands', { commands: cmds.slice(0, 100) })
  } catch (e) { console.warn('[telegram] setMyCommands gagal:', e.message) }
}

async function run(handler) {
  const token = process.env.TELEGRAM_BOT_TOKEN || config.get('telegramToken')
  if (!token) {
    console.error('[telegram] Token belum diisi. Isi global.telegramToken di settings.js (atau env TELEGRAM_BOT_TOKEN). Token dari @BotFather.')
    return
  }
  const sock = createSock(token, process.env.TELEGRAM_API_BASE || config.get('telegramApi') || undefined)
  const me = await sock.api('getMe')
  sock._setMe(me)
  global.tgSock = sock
  await sock.api('deleteWebhook', { drop_pending_updates: false }).catch(() => {})
  await registerCommands(sock)
  console.log(`[telegram] terhubung sebagai @${me.username} (id ${me.id})`)

  const dispatch = (msg) => {
    if (!msg || msg.from?.is_bot) return
    if (!msg.text && !msg.caption) return
    handler(sock, msg).catch((e) => console.error('[telegram handler]', e))
  }

  let offset = 0
  for (;;) {
    try {
      const updates = await sock.api('getUpdates', { offset, timeout: 50, allowed_updates: ['message', 'callback_query'] }, null, 70000)
      for (const u of updates) {
        offset = u.update_id + 1
        if (u.message) dispatch(u.message)
        else if (u.callback_query) { // tombol inline (mis. menu) -> dijalankan seperti perintah yang diketik
          const cb = u.callback_query
          sock.api('answerCallbackQuery', { callback_query_id: cb.id }).catch(() => {})
          if (cb.message && cb.data) dispatch({ ...cb.message, from: cb.from, text: cb.data, caption: undefined, entities: undefined, reply_to_message: undefined })
        }
      }
    } catch (e) {
      if (e.code === 409) { console.error('[telegram] 409: bot ini sedang dipolling di tempat lain (instance ganda). Coba lagi...'); await sleep(8000) }
      else if (e.code === 401) { console.error('[telegram] Token tidak valid (401). Berhenti.'); return }
      else { if (e.code !== 429) console.error('[telegram] polling error:', e.message); await sleep((e.retryAfter || 3) * 1000) }
    }
  }
}

const _exports = { createSock, run, waToHtml, chunkText }

export default _exports
export { _exports as 'module.exports' }
