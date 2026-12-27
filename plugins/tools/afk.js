// cr: Haimiya MD (fitur dari Furina MD)
/*
 * Plugin : afk — tandai diri AFK. Kalau ada yang menandai/membalas pesanmu, bot memberi tahu kamu sedang AFK.
 * Pakai  : .afk [alasan]   -> mulai AFK. Kirim pesan apa saja nanti -> otomatis kembali.
 * Data   : database/afk.json
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
const { jidNormalizedUser, normalizeMessageContent, getContentType } = require('@whiskeysockets/baileys')
const config = require('../../lib/config')

const FILE = path.join(__dirname, '..', '..', 'database', 'afk.json')
const hooked = new WeakSet()
const load = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { return {} } }
const save = (o) => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(o, null, 2)) }
const norm = (j) => { try { return jidNormalizedUser(j) } catch { return j } }
const bare = (j) => String(j || '').split('@')[0].split(':')[0]

function dur(ms) {
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), mi = Math.floor((s % 3600) / 60)
  return [d && `${d} hari`, h && `${h} jam`, mi && `${mi} menit`].filter(Boolean).join(' ') || `${s % 60} detik`
}
const AVATAR = path.join(__dirname, '..', '..', 'assets', 'default-avatar.jpg')

// kirim teks + kartu canvas; canvas gagal -> foto profil biasa; gagal semua -> teks saja
async function sendWithPhoto(sock, chat, ids, text, quoted, mentions, card) {
  let image = null
  for (const id of ids) {
    try {
      const url = await Promise.race([sock.profilePictureUrl(id, 'image'), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 6000))])
      if (url) { image = { url }; break }
    } catch {}
  }
  if (!image && fs.existsSync(AVATAR)) image = fs.readFileSync(AVATAR)
  if (image && card) {
    try {
      const avatar = Buffer.isBuffer(image) ? image : Buffer.from(await (await fetch(image.url, { signal: AbortSignal.timeout(8000) })).arrayBuffer())
      const { default: afkCard } = await import('../../lib/afkcard.js')
      image = await afkCard({ ...card, avatar })
    } catch (e) { console.error('[afk] canvas gagal:', e.message) }
  }
  if (image) {
    try { return await sock.sendMessage(chat, { image, caption: text, mentions }, { quoted }) } catch (e) { console.error('[afk] foto gagal:', e.message) }
  }
  return sock.sendMessage(chat, { text, mentions }, { quoted })
}
const findByIds = (db, ids) => {
  const set = new Set(ids.filter(Boolean).map(bare))
  return Object.entries(db).find(([, v]) => v.ids.some((i) => set.has(bare(i))))
}

export default {
  platform: 'whatsapp',
  name: 'afk',
  category: 'tools',
  desc: 'Tandai AFK, bot balas otomatis saat kamu di-tag (.afk [alasan])',

  init(sock) {
    if (!sock?.ev || hooked.has(sock)) return
    hooked.add(sock)
    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify') return
      for (const msg of messages || []) {
        try {
          const key = msg.key
          if (!key?.remoteJid || key.remoteJid === 'status@broadcast' || !msg.message) continue
          const db = load()
          if (!Object.keys(db).length) continue
          const chat = key.remoteJid
          const content = normalizeMessageContent(msg.message) || {}
          const ctype = getContentType(content)
          const text = content.conversation || content[ctype]?.text || content[ctype]?.caption || ''
          const prefixes = [].concat(config.get('prefix') || ['.'])
          if (prefixes.some((p) => new RegExp('^' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + 'afk(\\s|$)', 'i').test(text))) continue

          // 1) pemilik AFK mengirim pesan -> kembali
          const senderIds = [key.fromMe ? sock.user?.id : (key.participant || msg.participant || chat), key.participantPn, key.participantAlt, key.remoteJidAlt].filter(Boolean).map(norm)
          const me = findByIds(db, senderIds)
          if (me) {
            const [id, v] = me
            delete db[id]; save(db)
            await sendWithPhoto(sock, chat, v.ids, `👋 Selamat datang kembali @${bare(senderIds[0])}!\nKamu AFK selama *${dur(Date.now() - v.since)}*${v.reason ? ` — ${v.reason}` : ''}.`, msg, [senderIds[0]],
              { back: true, name: v.name, duration: dur(Date.now() - v.since), reason: v.reason })
            continue
          }
          if (key.fromMe) continue

          // 2) ada yang menandai / membalas pemilik AFK
          const ci = content[ctype]?.contextInfo
          const targets = [...(ci?.mentionedJid || []), ci?.participant].filter(Boolean).map(norm)
          if (!targets.length) continue
          const hit = findByIds(db, targets)
          if (!hit) continue
          const [, v] = hit
          await sendWithPhoto(sock, chat, v.ids, `💤 *${v.name || 'Dia'}* sedang AFK\n⏱️ Sejak ${dur(Date.now() - v.since)} lalu${v.reason ? `\n📝 ${v.reason}` : ''}\n\n_Jangan ditag dulu ya._`, msg, undefined,
            { name: v.name || 'Dia', duration: dur(Date.now() - v.since), reason: v.reason })
        } catch (e) { console.error('[afk]', e.message) }
      }
    })
  },

  async run({ sock, m, text }) {
    const db = load()
    const ids = [m.sender, ...m.altIds].filter(Boolean).map(norm)
    const old = findByIds(db, ids)
    if (old) delete db[old[0]]
    db[ids[0]] = { ids, name: m.pushName || bare(ids[0]), reason: String(text || '').trim().slice(0, 200), since: Date.now() }
    save(db)
    return sendWithPhoto(sock, m.chat, ids, `💤 *${m.pushName || 'Kamu'}* sekarang AFK${text ? `\n📝 ${String(text).trim().slice(0, 200)}` : ''}\n\n_Kirim pesan apa saja untuk kembali._`, m.msg, undefined,
      { name: db[ids[0]].name, duration: 'baru saja', reason: db[ids[0]].reason })
  }
}
