/*
 * Plugin   : playcall — musik lewat panggilan suara (versi Haimiya MD, di-port ke Haimiya)
 * Asal     : reze_ai_MD_V15_0_0/plugins/tools/playcall.js (ESM) -> CommonJS + adapter Haimiya
 *
 * Perintah : .playcall <judul/link audio>   (alias .pcall .callplay)  putar lagu di panggilan
 *            .joincall (.calljoin .joinpcall)  gabung Voice Chat grup
 *            .skipcall (.scall .nextcall)      lagu berikutnya
 *            .stopcall (.endcall .leavecall)   keluar dari panggilan + hapus sesi
 *            .statuscall (.npcall .nowplayingcall)  lagu yang sedang diputar
 *            .queuecall (.listcall .antreancall)    daftar antrean
 *            .ringcall (.callring .panggilcall)     info mode ringing (dinonaktifkan)
 *
 * Catatan  : - Chat PRIBADI  -> logika playcall Haimiya MD: bot menelepon kamu + kirim audio.
 *            - GRUP          -> perintah yang juga dimiliki mesin Voice Chat (lib/voip/handlers/callvoip.js)
 *                               diteruskan ke sana supaya musik benar-benar diputar di Voice Chat.
 *            - Haimiya MD memakai worker HTTP (port 3901 + token) untuk catat sesi; di Haimiya langsung memakai
 *              library/groupCall.js (sesi dalam proses yang sama), jadi tidak perlu token/port.
 *            - Akses: owner & premium (atau semua orang kalau .set callAllowAll true).
 */
import axios from 'axios'
import yts from 'yt-search'
import limitDb from '../../lib/limit.js'
import callvoipHandler from '../../lib/voip/handlers/callvoip.js'
import _m229 from '../../lib/voip/adapter.js'
const { adapt } = _m229
import groupCallPkg from '../../library/groupCall.js'
import callMusicPkg from '../../lib/voip/callMusicManager.js'

const {
    callMusicManager,
    formatCallBox,
    checkCallAccess,
    formatAccessDeniedMessage,
    formatBusySessionMessage,
    formatCallGuide
} = callMusicPkg

const {
    offerDirectCall,
    terminateCall,
    getCallSession,
    setCallSession,
    clearCallSession,
    enqueueSong,
    dequeueSong
} = groupCallPkg

const API_BASE = (process.env.CALL_API_BASE || 'https://asura.biz.id').replace(/\/+$/, '')
const API_KEY = process.env.CALL_API_KEY || ''
const API_HEADERS = API_KEY ? { 'x-api-key': API_KEY } : {}

const PRIVATE_PREMIUM_ONLY = true
const GROUP_PREMIUM_ONLY = true
const COST = 1
const COOLDOWN_MS = 8_000

const COMMANDS = [
    'playcall', 'pcall', 'callplay',
    'joincall', 'calljoin', 'joinpcall',
    'ringcall', 'callring', 'panggilcall',
    'skipcall', 'scall', 'nextcall',
    'stopcall', 'endcall', 'leavecall',
    'statuscall', 'npcall', 'nowplayingcall',
    'queuecall', 'listcall', 'antreancall'
]
const HIDDEN = [
    'pcall', 'callplay', 'calljoin', 'joinpcall', 'callring', 'panggilcall',
    'scall', 'nextcall', 'endcall', 'leavecall', 'npcall', 'nowplayingcall', 'listcall', 'antreancall'
]
// perintah yang juga dipunyai mesin Voice Chat grup -> di grup diteruskan ke sana
const VC_COMMANDS = new Set([].concat(callvoipHandler.command || []).map((c) => String(c).toLowerCase()))

const cooldown = new Map()
const chatLocks = new Set()

// limit harian Haimiya (lib/limit). Premium/owner tak dihitung.
function useLimit(m, cost = 1) {
    const ids = [m.sender, ...(m.altIds || [])]
    const unlimited = !!(m.isPremium || m.isOwner)
    if (unlimited) return true
    if (limitDb.isExhausted(ids, false)) {
        const s = limitDb.status(ids, false)
        m.reply?.(`Limit harian kamu habis (${s.used}/${s.max}).\nReset otomatis besok. Premium & owner tanpa batas.`)
        return false
    }
    for (let i = 0; i < cost; i++) limitDb.add(ids, false)
    return true
}
function refundLimit(m, amount = 1) {
    const ids = [m.sender, ...(m.altIds || [])]
    for (let i = 0; i < amount; i++) limitDb.refund(ids, false)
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

    const btcKey = global.api?.btc?.key || 'rzx-botcahx404'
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

const handler = async (m, ctx = {}) => {
    const client = ctx.sock || ctx.conn || ctx.reze || global.conn
    const chat = m.chat || m.key?.remoteJid
    if (!chat) return

    const isGroup = Boolean(m.isGroup ?? chat.endsWith('@g.us'))
    const { cmd, q } = parseCommand(m, ctx)
    const replyFn = typeof ctx.Reply === 'function' ? ctx.Reply : (typeof m.reply === 'function' ? m.reply.bind(m) : null)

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
                }, { quoted: m.msg || m }).catch(e => {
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
            if (charged) refundLimit(m, COST)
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


const _exports = {
    platform: 'whatsapp',
    name: 'playcall',
    // Pasang pendeteksi Voice Chat sejak socket dibuat (termasuk tiap reconnect),
    // supaya event mulai Voice Chat tidak terlewat sebelum ada perintah call pertama.
    init(sock) {
        if (!sock?.ws || !sock?.ev) return
        callMusicManager.initBridge(sock)
        console.log('[VOIP] pendeteksi Voice Chat aktif')
    },
    command: COMMANDS,
    multi: true,
    hidden: HIDDEN,
    category: 'call',
    desc: 'Musik di panggilan suara (playcall Haimiya MD)',
    descs: {
        playcall: 'Putar lagu lewat panggilan suara (.pcall .callplay)',
        joincall: 'Gabung Voice Chat grup (.calljoin)',
        skipcall: 'Lewati lagu panggilan (.scall)',
        stopcall: 'Keluar panggilan & hapus sesi (.endcall .leavecall)',
        statuscall: 'Lagu yang sedang diputar (.npcall)',
        queuecall: 'Antrean panggilan (.listcall .antreancall)',
        ringcall: 'Info mode ringing (.callring)'
    },
    async run(ctx) {
        const cmd = String(ctx.command || '').toLowerCase()
        const { m: mm, c } = await adapt(ctx)
        // grup + perintah milik mesin Voice Chat -> teruskan (musik beneran diputar di VC)
        if (ctx.m.isGroup && VC_COMMANDS.has(cmd)) return callvoipHandler(mm, c)
        return handler(mm, c)
    }
}

export default _exports
export { _exports as 'module.exports' }
