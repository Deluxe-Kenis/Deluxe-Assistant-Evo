// cr: haimiya md saca
// search/playcall — disalin dari haimiyaai (plugins/tools/playcall.js): putar musik lewat panggilan suara WhatsApp.
// Alur sama persis dengan haimiyaai: .playcall (grup & privat), antrean, .skipcall, .stopcall, .statuscall, .queuecall.
// Memakai library/groupCall.js + lib/voip/callMusicManager.js (identik dengan haimiyaai) dan baileys fork haimiyasync (sock.offerCall).
// Perintah join (.joincall/.calljoin/.joinpcall) ditangani plugins/group/callvoip.js supaya tidak bentrok.
// Butuh paket: yt-search, axios, @zapo-js/voip, @roamhq/wrtc (kalau belum ada, bot membalas cara pasangnya).
const __hm = require("../../haimiya/lib/adapter/e3.js")
const COMMANDS_META = [
  "playcall", "pcall", "callplay",
  "ringcall", "callring", "panggilcall",
  "skipcall", "scall", "nextcall",
  "stopcall", "endcall", "leavecall",
  "statuscall", "npcall", "nowplayingcall",
  "queuecall", "listcall", "antreancall"
]
const __meta = {
  "name": "playcall",
  "command": COMMANDS_META,
  "category": "search",
  "desc": "Putar musik lewat panggilan suara (privat & grup), antrean, skip, stop, status (dari haimiyaai)",
  "usage": ".playcall <judul / link YouTube>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": true,
  "admin": false,
  "botAdmin": false,
  "cooldown": 0,
  "energi": 0,
  "needs": { "apikeys": [], "scrapers": [], "assets": [] }
}
module.exports = __hm.plugin("search/playcall", __meta, async function () {
  const __hmExports = {}
  const pluginConfig = { name: "playcall", category: "search", isEnabled: true }
  const fs = require("fs")
  const path = require("path")
  const axios = (require("axios").default || require("axios"))

  let __loadErr = null
  let yts, groupCallPkg, callMusicPkg
  try {
    yts = require("yt-search")
    groupCallPkg = require("../../haimiya/library/groupCall.js")
    callMusicPkg = require("../../haimiya/lib/voip/callMusicManager.js")
  } catch (e) { __loadErr = e }

  const {
    callMusicManager, formatCallBox, checkCallAccess, formatAccessDeniedMessage, formatBusySessionMessage, formatCallGuide
  } = callMusicPkg || {}
  const {
    offerGroupCall, offerDirectCall, ringGroupCallParticipant, terminateCall, getCallSession, setCallSession,
    clearCallSession, enqueueSong, dequeueSong, cleanJid
  } = groupCallPkg || {}

  // limit gaya haimiyaai (useLimit/refundLimit) dipetakan ke sistem limit Haimiya (lib/limit.js)
  const useLimit = (m, cost = 1) => {
    const lim = require("../../haimiya/lib/limit.js")
    const msg = lim.lack(m.sender, cost, !!m.isOwner)
    if (msg) { m.reply(msg); return false }
    lim.spend(m.sender, cost, !!m.isOwner)
    return true
  }
  const refundLimit = (sender, amount = 1) => {
    try {
      const db = require("../../haimiya/lib/db.js")
      const u = db.getUser(sender)
      if (u && typeof u.limit === "number") { u.limit += amount; db.save() }
    } catch (e) { console.error("[refundLimit Error]", e.message) }
  }

  const WORKER_URL = (process.env.CALL_WORKER_URL || 'http://127.0.0.1:3901').replace(/\/+$/, '')
  const WORKER_TOKEN = process.env.CALL_WORKER_TOKEN || 'worker_haimiya_call_secret_token'

  const API_BASE = (process.env.CALL_API_BASE || 'https://asura.biz.id').replace(/\/+$/, '')
  const API_KEY = process.env.CALL_API_KEY || ''
  const API_HEADERS = API_KEY ? { 'x-api-key': API_KEY } : {}

  const PRIVATE_PREMIUM_ONLY = true
  const GROUP_PREMIUM_ONLY = true
  const COST = 1
  const COOLDOWN_MS = 8_000

  const COMMANDS = [
      'playcall', 'pcall', 'callplay',
      'ringcall', 'callring', 'panggilcall',
      'skipcall', 'scall', 'nextcall',
      'stopcall', 'endcall', 'leavecall',
      'statuscall', 'npcall', 'nowplayingcall',
      'queuecall', 'listcall', 'antreancall'
  ]

  const cooldown = new Map()
  const chatLocks = new Set()

  async function isWorkerAvailable() {
      try {
          const res = await fetch(`${WORKER_URL}/status`, {
              method: 'POST',
              headers: {
                  'content-type': 'application/json',
                  ...(WORKER_TOKEN ? { 'x-token': WORKER_TOKEN } : {})
              },
              body: JSON.stringify({ ping: true }),
              signal: AbortSignal.timeout(1500)
          })
          return res.ok || res.status === 200 || res.status === 400
      } catch (_) {
          return false
      }
  }

  async function callWorker(path, body, timeoutMs = 15_000) {
      try {
          const res = await fetch(WORKER_URL + path, {
              method: 'POST',
              headers: {
                  'content-type': 'application/json',
                  ...(WORKER_TOKEN ? { 'x-token': WORKER_TOKEN } : {})
              },
              body: JSON.stringify(body),
              signal: AbortSignal.timeout(timeoutMs)
          })
          return await res.json().catch(() => null)
      } catch (_) {
          return null
      }
  }

  async function downloadToBuffer(url, timeoutMs = 45_000) {
      if (!url) return null
      try {
          const res = await axios.get(url, {
              responseType: 'arraybuffer',
              timeout: timeoutMs,
              headers: {
                  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
              }
          })
          if (res.data) return Buffer.from(res.data)
      } catch (e) {
          console.log('[playcall downloadToBuffer notice]:', e.message)
      }

      try {
          const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) })
          if (res.ok) {
              const ab = await res.arrayBuffer()
              return Buffer.from(ab)
          }
      } catch (_) {}

      return null
  }

  async function resolveSongAndAudio(input) {
      if (/^https?:\/\/.+\.(mp3|m4a|wav|ogg|opus)(\?.*)?$/i.test(input)) {
          return {
              title: 'Audio Direct Stream',
              url: input,
              audioUrl: input,
              duration: '03:30',
              thumbnail: 'https://raw.githubusercontent.com/saurusrawr/saurusdb/refs/heads/main/saurus_fakecall.jpg'
          }
      }

      let vid = null
      try {
          const searchRes = await yts(input)
          vid = searchRes?.videos?.[0]
      } catch (e) {
          console.error('[playcall] yt-search error:', e.message)
      }

      if (!vid) {
          throw new Error('Lagu tidak ditemukan. Masukkan judul yang lebih spesifik atau link audio.')
      }

      const songInfo = {
          title: vid.title,
          url: vid.url,
          duration: vid.timestamp || '03:30',
          author: vid.author?.name || 'YouTube Music',
          thumbnail: vid.thumbnail || vid.image || 'https://raw.githubusercontent.com/saurusrawr/saurusdb/refs/heads/main/saurus_fakecall.jpg',
          audioUrl: null
      }

      const btcKey = global.api?.btc?.key || 'haimiya-botcahx404'
      const btcUrl = global.api?.btc?.url || 'https://api.botcahx.eu.org'

      try {
          const res = await fetch(`${btcUrl}/api/dowloader/yt?url=${encodeURIComponent(vid.url)}&apikey=${encodeURIComponent(btcKey)}`, {
              signal: AbortSignal.timeout(15_000)
          })
          const j = await res.json().catch(() => null)
          if (j?.result?.mp3) {
              songInfo.audioUrl = j.result.mp3
              return songInfo
          }
      } catch (_) {}

      if (API_KEY) {
          try {
              const res = await fetch(`${API_BASE}/api/music/audio?url=${encodeURIComponent(vid.url)}&apikey=${encodeURIComponent(API_KEY)}`, {
                  headers: API_HEADERS,
                  signal: AbortSignal.timeout(15_000)
              })
              const j = await res.json().catch(() => null)
              if (j?.audio || j?.url) {
                  songInfo.audioUrl = j.audio || j.url
                  return songInfo
              }
          } catch (_) {}
      }

      try {
          const res = await fetch(`https://my.izuka-api.xyz/api/downloader/ytmp3?url=${encodeURIComponent(vid.url)}`, {
              signal: AbortSignal.timeout(15_000)
          })
          const j = await res.json().catch(() => null)
          const dl = j?.result?.download_url || j?.result?.download
          if (dl) {
              songInfo.audioUrl = dl
              return songInfo
          }
      } catch (_) {}

      if (!songInfo.audioUrl) {
          songInfo.audioUrl = vid.url
      }

      return songInfo
  }

  function parseCommand(m, ctx) {
      const raw = String(m.text ?? m.body ?? m.budy ?? '').trim()
      const first = raw.split(/\s+/)[0] || ''
      const firstCmd = first.replace(/^[^a-z0-9]+/i, '').toLowerCase()

      let cmd = String(ctx.command ?? m.command ?? '').toLowerCase()
      if (!COMMANDS.includes(cmd)) cmd = COMMANDS.includes(firstCmd) ? firstCmd : 'playcall'

      let q = ctx.text ?? (Array.isArray(ctx.args) ? ctx.args.join(' ') : undefined)
      if (q === undefined) q = COMMANDS.includes(firstCmd) ? raw.slice(first.length) : raw
      return { cmd, q: String(q).trim() }
  }

  let handler = async (m, ctx = {}) => {
      const client = ctx.sock || ctx.conn || ctx.haimiya || global.conn
      const chat = m.chat || m.key?.remoteJid
      if (!chat) return

      const isGroup = Boolean(m.isGroup ?? chat.endsWith('@g.us'))
      const { cmd, q } = parseCommand(m, ctx)
      const replyFn = async (msg, extra = {}) => {
          if (extra.mentions && client?.sendMessage) return client.sendMessage(chat, { text: msg, ...extra }, { quoted: m })
          if (typeof ctx.reply === 'function') return ctx.reply(msg)
          return typeof m.reply === 'function' ? m.reply(msg) : null
      }

      const access = checkCallAccess(m, ctx)
      const isUserPrem = access.allowed

      if (isGroup && ['ringcall', 'callring', 'panggilcall'].includes(cmd)) {
          return replyFn
              ? replyFn(formatCallBox('ɪɴғᴏ ʀɪɴɢᴄᴀʟʟ', [
                  ['sᴛᴀᴛᴜs', 'ᴍᴏᴅᴇ ʀɪɴɢɪɴɢ ɢʀᴜᴘ ᴅɪɴᴏɴᴀᴋᴛɪғᴋᴀɴ'],
                  ['ɪɴғᴏ', 'ʙᴏᴛ ᴍᴇɴɢɢᴜɴᴀᴋᴀɴ *Voice Chat / Call Audio Grup* (tanpa ringing member)'],
                  ['ɢᴀʙᴜɴɢ', 'ᴋᴇᴛɪᴋ *.calljoin* ᴜɴᴛᴜᴋ ᴍᴀsᴜᴋ ᴍᴀɴᴜᴀʟ']
              ]))
              : null
      }

      const needPremium = isGroup ? GROUP_PREMIUM_ONLY : PRIVATE_PREMIUM_ONLY
      if (needPremium && !isUserPrem) {
          return replyFn ? replyFn(formatAccessDeniedMessage()) : null
      }

      try {
          if (['stopcall', 'endcall', 'leavecall'].includes(cmd)) {
              await callWorker('/stop', { groupJid: chat }).catch(() => {})
              if (isGroup && client) {
                  await callMusicManager.leaveGroupCall(client, chat).catch(() => {})
              } else if (client) {
                  await terminateCall(client, chat).catch(() => {})
              }
              clearCallSession(chat)
              if (client && client.sendMessage && m.key) {
                  await client.sendMessage(m.chat, { react: { text: '⏹️', key: m.key } }).catch(() => {})
              }
              return replyFn ? replyFn(formatCallBox('ᴘᴀɴɢɢɪʟᴀɴ ᴅɪʜᴇɴᴛɪᴋᴀɴ', [
                  ['sᴛᴀᴛᴜs', '⏹️ *ʙᴏᴛ ᴋᴇʟᴜᴀʀ ᴅᴀʀɪ ᴘᴀɴɢɢɪʟᴀɴ sᴜᴀʀᴀ*'],
                  ['ɪɴғᴏ', 'ᴘᴇᴍᴜᴛᴀʀᴀɴ ʟᴀɢᴜ ᴅɪʜᴇɴᴛɪᴋᴀɴ & sᴇssɪᴏɴ ᴄᴀʟʟ ᴅɪʟᴇᴘᴀs']
              ])) : null
          }

          if (['skipcall', 'scall', 'nextcall'].includes(cmd)) {
              if (isGroup) {
                  const res = await callMusicManager.skip(chat, q || null)
                  if (!res) {
                      return replyFn ? replyFn(formatCallBox('ɪɴғᴏ ᴀɴᴛʀᴇᴀɴ', [
                          ['sᴛᴀᴛᴜs', 'ℹ️ *ᴛɪᴅᴀᴋ ᴀᴅᴀ ʟᴀɢᴜ ʏᴀɴɢ sᴇᴅᴀɴɢ ᴅɪᴘᴜᴛᴀʀ*']
                      ])) : null
                  }
                  if (client && client.sendMessage && m.key) {
                      await client.sendMessage(m.chat, { react: { text: '⏭️', key: m.key } }).catch(() => {})
                  }
                  return replyFn ? replyFn(formatCallBox('ʟᴀɢᴜ ᴅɪʟᴇᴡᴀᴛɪ', [
                      ['ᴅɪʟᴇᴡᴀᴛɪ', `*${res.skipped.title}*`],
                      ['ʙᴇʀɪᴋᴜᴛɴʏᴀ', res.next ? `*${res.next.title}*` : '_Antrean kosong_']
                  ])) : null
              }
              const nextSong = dequeueSong(chat)
              if (!nextSong) {
                  return replyFn ? replyFn(formatCallBox('ɪɴғᴏ ᴀɴᴛʀᴇᴀɴ', [
                      ['sᴛᴀᴛᴜs', 'ℹ️ *ᴛɪᴅᴀᴋ ᴀᴅᴀ ʟᴀɢᴜ ʙᴇʀɪᴋᴜᴛɴʏᴀ ᴅɪ ᴀɴᴛʀᴇᴀɴ*']
                  ])) : null
              }

              await callWorker('/skip', { groupJid: chat }).catch(() => {})

              if (client && client.sendMessage && m.key) {
                  await client.sendMessage(m.chat, { react: { text: '⏭️', key: m.key } }).catch(() => {})
              }

              const currentSession = getCallSession(chat)
              const remaining = currentSession?.queue?.length || 0
              return replyFn ? replyFn(formatCallBox('ʟᴀɢᴜ ᴅɪʟᴇᴡᴀᴛɪ', [
                  ['ᴍᴇᴍᴜᴛᴀʀ', `*${nextSong.title}*`],
                  ['sɪsᴀ ᴀɴᴛʀᴇᴀɴ', `*${remaining}* lagu`]
              ])) : null
          }

          if (['statuscall', 'npcall', 'nowplayingcall'].includes(cmd)) {
              const session = getCallSession(chat)
              if (!session || !session.current?.title) {
                  return replyFn ? replyFn(formatCallBox('sᴛᴀᴛᴜs ᴄᴀʟʟ', [
                      ['sᴛᴀᴛᴜs', '⚪ *ᴛɪᴅᴀᴋ ᴀᴅᴀ sᴇsɪ ᴘᴀɴɢɢɪʟᴀɴ ᴀᴋᴛɪғ*'],
                      ['ᴘᴜᴛᴀʀ ʟᴀɢᴜ', 'ᴋᴇᴛɪᴋ *.playcall <judul>* ᴜɴᴛᴜᴋ ᴍᴇᴍᴜʟᴀɪ']
                  ])) : null
              }

              const req = session.current.requester ? `@${session.current.requester.split('@')[0]}` : 'Pengguna'
              return replyFn ? replyFn(formatCallBox('ɴᴏᴡ ᴘʟᴀʏɪɴɢ ᴄᴀʟʟ', [
                  ['ʟᴀɢᴜ', session.current.title],
                  ['ᴘᴇᴍɪɴᴛᴀ', req],
                  ['ᴅᴜʀᴀsɪ', session.current.duration || '-'],
                  ['ᴛɪᴘᴇ', isGroup ? 'Panggilan Grup' : 'Panggilan Privat'],
                  ['sɪsᴀ ᴀɴᴛʀᴇᴀɴ', `${session.queue?.length || 0} lagu`],
                  ['sᴛᴀᴛᴜs', '🟢 *sᴇsɪ ᴘᴀɴɢɢɪʟᴀɴ ᴀᴋᴛɪғ*']
              ]), { mentions: [session.current.requester].filter(Boolean) }) : null
          }

          if (['joincall', 'calljoin', 'joinpcall'].includes(cmd)) {
              if (!isGroup) {
                  return replyFn ? replyFn(formatCallBox('ᴋʜᴜsᴜs ɢʀᴜᴘ', [
                      ['sᴛᴀᴛᴜs', '⚠️ *ᴘᴇʀɪɴᴛᴀʜ .joincall ᴡᴀᴊɪʙ ᴅɪ ᴅᴀʟᴀᴍ ɢʀᴜᴘ*']
                  ])) : null
              }

              const busy = callMusicManager.getActiveGroupSession(chat)
              if (busy) {
                  return replyFn ? replyFn(formatBusySessionMessage(busy)) : null
              }

              const res = await callMusicManager.joinGroupCall(client, chat, { startIfNone: true })
              if (client && client.sendMessage && m.key) {
                  await client.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {})
              }
              return replyFn ? replyFn(formatCallBox('ᴠᴏɪᴄᴇ ᴄʜᴀᴛ ᴛᴇʀʜᴜʙᴜɴɢ', [
                  ['sᴛᴀᴛᴜs', res.status],
                  ['ᴄᴀʟʟ ɪᴅ', `\`${res.callId}\``],
                  ['ᴘᴜᴛᴀʀ ʟᴀɢᴜ', '*.playcall <judul>*  |  *.callplaylist*']
              ])) : null
          }

          if (['ringcall', 'callring', 'panggilcall'].includes(cmd)) {
              return replyFn
                  ? replyFn(formatCallBox('ɪɴғᴏ ʀɪɴɢᴄᴀʟʟ', [
                      ['sᴛᴀᴛᴜs', 'ᴍᴏᴅᴇ ʀɪɴɢɪɴɢ ᴍᴀssᴀʟ ᴅɪɴᴏɴᴀᴋᴛɪғᴋᴀɴ'],
                      ['sᴏʟᴜsɪ', 'ɢᴜɴᴀᴋᴀɴ *.calljoin* ᴜɴᴛᴜᴋ ᴠᴏɪᴄᴇ ᴄʜᴀᴛ ɢʀᴜᴘ ᴛᴀɴᴘᴀ ʀɪɴɢɪɴɢ']
                  ]))
                  : null
          }

          if (['queuecall', 'listcall', 'antreancall'].includes(cmd)) {
              const session = getCallSession(chat)
              if (!session || (!session.current && (!session.queue || session.queue.length === 0))) {
                  return replyFn ? replyFn(formatCallBox('ᴀɴᴛʀᴇᴀɴ ᴘᴀɴɢɢɪʟᴀɴ', [
                      ['sᴛᴀᴛᴜs', 'ℹ️ *ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴀɴᴛʀᴇᴀɴ ʟᴀɢᴜ ᴀᴋᴛɪғ*']
                  ])) : null
              }
              const rows = []
              if (session.current) {
                  const req = session.current.requester ? `@${session.current.requester.split('@')[0]}` : 'Pengguna'
                  rows.push(['sᴇᴅᴀɴɢ ᴘᴜᴛᴀʀ', `${session.current.title} (${session.current.duration || '-'})`])
                  rows.push(['ᴘᴇᴍɪɴᴛᴀ', req])
              }
              if (session.queue && session.queue.length > 0) {
                  session.queue.forEach((s, idx) => {
                      const sReq = s.requester ? `@${s.requester.split('@')[0]}` : 'Pengguna'
                      rows.push([`${idx + 1}.`, `${s.title} (${s.duration || '-'}) — ${sReq}`])
                  })
              } else {
                  rows.push(['ᴀɴᴛʀᴇᴀɴ', 'ᴋᴏsᴏɴɢ — ᴋᴇᴛɪᴋ *.playcall <judul>* ᴜɴᴛᴜᴋ ᴍᴇɴᴀᴍʙᴀʜ'])
              }
              const allMentions = [
                  session.current?.requester,
                  ...(session.queue || []).map(s => s.requester)
              ].filter(Boolean)
              return replyFn ? replyFn(formatCallBox('ᴅᴀғᴛᴀʀ ᴀɴᴛʀᴇᴀɴ ᴘᴀɴɢɢɪʟᴀɴ', rows), { mentions: allMentions }) : null
          }

          if (!q || ['help', 'guide', 'panduan', 'cara', 'menu'].includes(q.toLowerCase())) {
              const prefix = ctx.usedPrefix || ctx.prefix || m.prefix || '.'
              return replyFn ? replyFn(formatCallGuide(prefix)) : null
          }

          const busy = callMusicManager.getActiveGroupSession(chat)
          if (busy) {
              return replyFn ? replyFn(formatBusySessionMessage(busy)) : null
          }

          const lastCall = cooldown.get(m.sender) || 0
          const wait = COOLDOWN_MS - (Date.now() - lastCall)
          if (wait > 0 && !isUserPrem) {
              return replyFn ? replyFn(formatCallBox('ᴄᴏᴏʟᴅᴏᴡɴ', [
                  ['ᴛᴜɴɢɢᴜ', `*${Math.ceil(wait / 1000)} detik* lagi sebelum memanggil lagu berikutnya`]
              ])) : null
          }

          if (chatLocks.has(chat)) {
              return replyFn ? replyFn(formatCallBox('ᴍᴇᴍᴘʀᴏsᴇs', [
                  ['sᴛᴀᴛᴜs', '⏳ *sᴇᴅᴀɴɢ ᴍᴇᴍᴘʀᴏsᴇs ᴘᴀɴɢɢɪʟᴀɴ ʟᴀɢᴜ ᴅɪ ᴄʜᴀᴛ ɪɴɪ*']
              ])) : null
          }
          chatLocks.add(chat)

          if (!useLimit(m, COST)) {
              chatLocks.delete(chat)
              return
          }
          const charged = !isUserPrem
          cooldown.set(m.sender, Date.now())

          try {
              if (client && client.sendMessage && m.key) {
                  await client.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {})
              }

              if (replyFn) {
                  await replyFn(formatCallBox('ᴍᴇɴᴄᴀʀɪ ʟᴀɢᴜ', [
                      ['ǫᴜᴇʀʏ', q],
                      ['sᴛᴀᴛᴜs', 'ᴍᴇɴɢʜᴜʙᴜɴɢᴋᴀɴ ᴘᴀɴɢɢɪʟᴀɴ sᴜᴀʀᴀ...']
                  ]))
              }

              const song = await resolveSongAndAudio(q)

              const existingSession = getCallSession(chat)
              if (existingSession && existingSession.active && existingSession.current) {
                  const queuePos = enqueueSong(chat, { ...song, requester: m.sender })
                  await callWorker('/play', {
                      groupJid: chat,
                      url: song.audioUrl || song.url,
                      title: song.title,
                      callerJid: m.sender
                  }).catch(() => {})

                  if (client && client.sendMessage && m.key) {
                      await client.sendMessage(m.chat, { react: { text: '📋', key: m.key } }).catch(() => {})
                  }
                  return replyFn ? replyFn(formatCallBox(`ᴀɴᴛʀᴇᴀɴ #${queuePos}`, [
                      ['ʟᴀɢᴜ', song.title],
                      ['ᴘᴇᴍɪɴᴛᴀ', `@${m.sender.split('@')[0]}`],
                      ['sᴛᴀᴛᴜs', 'ʙᴇʀʜᴀsɪʟ ᴍᴀsᴜᴋ ᴋᴇ ᴅᴀʟᴀᴍ ᴀɴᴛʀᴇᴀɴ']
                  ]), { mentions: [m.sender] }) : null
              }

              if (client) {
                  if (isGroup) {
                      await callMusicManager.joinGroupCall(client, chat)
                  } else {
                      await offerDirectCall(client, m.sender, {
                          title: song.title,
                          isVideo: false
                      }).catch(err => {
                          console.log('[playcall offerDirectCall notice]:', err.message)
                      })
                  }
              }

              setCallSession(chat, {
                  current: { ...song, requester: m.sender },
                  active: true,
                  isGroup,
                  chatJid: chat
              })

              await callWorker('/play', {
                  groupJid: chat,
                  url: song.audioUrl || song.url,
                  title: song.title,
                  callerJid: m.sender,
                  isGroup
              }).catch(() => {})

              if (client && client.sendMessage && m.key) {
                  await client.sendMessage(m.chat, { react: { text: '📞', key: m.key } }).catch(() => {})
              }

              let audioPayload = null
              if (song.audioUrl && !song.audioUrl.includes('youtube.com/watch')) {
                  const audioBuf = await downloadToBuffer(song.audioUrl, 45_000).catch(() => null)
                  if (audioBuf) audioPayload = audioBuf
              }

              let thumbBuffer = null
              if (song.thumbnail) {
                  thumbBuffer = await downloadToBuffer(song.thumbnail, 10_000).catch(() => null)
              }

              if (audioPayload && client && typeof client.sendMessage === 'function') {
                  await client.sendMessage(m.chat, {
                      audio: audioPayload,
                      mimetype: 'audio/mp4',
                      ptt: true,
                      contextInfo: {
                          mentionedJid: [m.sender],
                          externalAdReply: {
                              title: `📞 ${song.title}`,
                              body: `▶️ Sesi Panggilan Suara Aktif • ${isGroup ? 'Panggilan Grup' : 'Privat'}`,
                              thumbnail: thumbBuffer || undefined,
                              thumbnailUrl: song.thumbnail,
                              sourceUrl: song.url,
                              mediaType: 1,
                              renderLargerThumbnail: true
                          }
                      }
                  }, { quoted: m }).catch(e => {
                      console.log('[playcall sendAudio notice]:', e.message)
                  })
              }

              const confirmMsg = isGroup
                  ? formatCallBox('ᴘᴀɴɢɢɪʟᴀɴ ɢʀᴜᴘ ᴅɪʙᴜᴋᴀ', [
                      ['ʟᴀɢᴜ', song.title],
                      ['ᴘᴇᴍɪɴᴛᴀ', `@${m.sender.split('@')[0]}`],
                      ['ᴅᴜʀᴀsɪ', song.duration],
                      ['sᴛᴀᴛᴜs', '✅ *sᴇsɪ ᴘᴀɴɢɢɪʟᴀɴ sᴜᴀʀᴀ ʙᴇʀʜᴀsɪʟ ᴅɪʙᴜᴋᴀ*'],
                      ['ᴋᴏɴᴛʀᴏʟ', '*.skipcall*  |  *.stopcall*  |  *.callleave*']
                  ])
                  : formatCallBox('ᴘᴀɴɢɢɪʟᴀɴ ᴘʀɪᴠᴀᴛ ᴅɪʙᴜᴋᴀ', [
                      ['ʟᴀɢᴜ', song.title],
                      ['ᴅᴜʀᴀsɪ', song.duration],
                      ['sᴛᴀᴛᴜs', '📞 *ʙᴏᴛ sᴇᴅᴀɴɢ ᴍᴇɴᴇʟᴇᴘᴏɴ ᴀɴᴅᴀ...*'],
                      ['ɪɴғᴏ', 'sɪʟᴀʜᴋᴀɴ ᴀɴɢᴋᴀᴛ ᴘᴀɴɢɢɪʟᴀɴ ᴜɴᴛᴜᴋ ᴍᴇɴᴅᴇɴɢᴀʀᴋᴀɴ ʟᴀɢᴜ']
                  ])

              return replyFn ? replyFn(confirmMsg, { mentions: [m.sender] }) : null

          } catch (e) {
              if (charged) refundLimit(m.sender, COST)
              if (client && client.sendMessage && m.key) {
                  await client.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})
              }
              throw e
          } finally {
              chatLocks.delete(chat)
          }

      } catch (err) {
          if (err?.code === 'CALL_SESSION_BUSY' || err?.busySession) {
              return replyFn ? replyFn(formatBusySessionMessage(err.busySession)) : null
          }
          return replyFn ? replyFn(formatCallBox('ɢᴀɢᴀʟ ᴍᴇᴍᴘʀᴏsᴇs ᴘᴀɴɢɢɪʟᴀɴ', [
              ['ᴘᴇsᴀɴ', err.message || err]
          ])) : null
      }
  }

  const __realHandler = handler
  handler = async (m, ctx) => {
    if (__loadErr) {
      const miss = /Cannot find module '([^']+)'/.exec(String(__loadErr.message))
      return m.reply(
        "*PLAYCALL BELUM SIAP*\n" + (miss ? "Paket belum terpasang: " + miss[1] : "Gagal memuat: " + String(__loadErr.message).split("\n")[0].slice(0, 160)) +
        "\n\nPasang dulu di server bot:\nnpm i yt-search @zapo-js/voip @roamhq/wrtc zapo-js\nlalu jalankan ulang bot.")
    }
    return __realHandler(m, ctx)
  }
  Object.defineProperty(__hmExports, "config", { enumerable: true, get: () => pluginConfig })
  Object.defineProperty(__hmExports, "handler", { enumerable: true, get: () => handler })
  return __hmExports
})
