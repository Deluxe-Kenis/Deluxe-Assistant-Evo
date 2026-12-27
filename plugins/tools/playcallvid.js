/*
 * Plugin   : playcallvid — musik/video lewat PANGGILAN VIDEO (chat pribadi)
 * Dibuat   : native untuk Haimiya, memakai mesin lib/voip/ + playcall (sesi, antrean, limit, akses sama)
 *
 * Perintah : .playcallvid <judul/link>   (alias .pcallvid .callplayvid .vidcall)
 *            Bot menelepon kamu lewat panggilan VIDEO + mengirim videonya.
 *
 * Kontrol  : .skipcall / .stopcall / .statuscall / .queuecall (dari plugin playcall, sesi sama)
 * Catatan  : - Hanya chat PRIBADI. Grup belum punya panggilan video (Voice Chat grup = audio).
 *            - Akses: owner & premium (atau semua orang kalau .set callAllowAll true).
 */
import axios from 'axios'
import yts from 'yt-search'
import limitDb from '../../lib/limit.js'
import _m230 from '../../lib/voip/adapter.js'
const { adapt } = _m230
import groupCallPkg from '../../library/groupCall.js'
import callMusicPkg from '../../lib/voip/callMusicManager.js'

const {
    callMusicManager,
    formatCallBox,
    checkCallAccess,
    formatAccessDeniedMessage,
    formatBusySessionMessage
} = callMusicPkg
const { offerDirectCall, getCallSession, setCallSession, enqueueSong } = groupCallPkg

const COMMANDS = ['playcallvid', 'pcallvid', 'callplayvid', 'vidcall']
const HIDDEN = ['pcallvid', 'callplayvid', 'vidcall']
const COST = 1
const COOLDOWN_MS = 8_000
const FALLBACK_THUMB = 'https://raw.githubusercontent.com/saurusrawr/saurusdb/refs/heads/main/saurus_fakecall.jpg'
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

const cooldown = new Map()
const chatLocks = new Set()

function useLimit(m, cost = 1) {
    const ids = [m.sender, ...(m.altIds || [])]
    if (m.isPremium || m.isOwner) return true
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

async function downloadToBuffer(url, timeoutMs = 60_000) {
    if (!url) return null
    try {
        const res = await axios.get(url, {
            responseType: 'arraybuffer',
            timeout: timeoutMs,
            maxContentLength: 60 * 1024 * 1024,
            headers: { 'User-Agent': UA }
        })
        if (res.data) return Buffer.from(res.data)
    } catch (e) {
        console.log('[playcallvid download notice]:', e.message)
    }
    return null
}

async function resolveVideo(input) {
    if (/^https?:\/\/.+\.(mp4|mov|webm|mkv)(\?.*)?$/i.test(input)) {
        return { title: 'Video Direct Stream', url: input, videoUrl: input, duration: '-', thumbnail: FALLBACK_THUMB }
    }

    let vid = null
    try {
        const r = await yts(input)
        vid = r?.videos?.[0]
    } catch (e) {
        console.error('[playcallvid] yt-search error:', e.message)
    }
    if (!vid) throw new Error('Video tidak ditemukan. Masukkan judul yang lebih spesifik atau link mp4.')

    const info = {
        title: vid.title,
        url: vid.url,
        duration: vid.timestamp || '-',
        author: vid.author?.name || 'YouTube',
        thumbnail: vid.thumbnail || vid.image || FALLBACK_THUMB,
        videoUrl: null
    }

    const btcKey = global.api?.btc?.key || 'rzx-botcahx404'
    const btcUrl = global.api?.btc?.url || 'https://api.botcahx.eu.org'
    try {
        const res = await fetch(`${btcUrl}/api/dowloader/yt?url=${encodeURIComponent(vid.url)}&apikey=${encodeURIComponent(btcKey)}`, {
            signal: AbortSignal.timeout(15_000)
        })
        const j = await res.json().catch(() => null)
        if (j?.result?.mp4) { info.videoUrl = j.result.mp4; return info }
    } catch (_) {}

    try {
        const res = await fetch(`https://my.izuka-api.xyz/api/downloader/ytmp4?url=${encodeURIComponent(vid.url)}`, {
            signal: AbortSignal.timeout(15_000)
        })
        const j = await res.json().catch(() => null)
        const dl = j?.result?.download_url || j?.result?.download
        if (dl) { info.videoUrl = dl; return info }
    } catch (_) {}

    throw new Error('Gagal mengambil file video. Coba judul lain atau kirim link mp4 langsung.')
}

function parseQuery(m, ctx) {
    const raw = String(m.text ?? m.body ?? m.budy ?? '').trim()
    const first = raw.split(/\s+/)[0] || ''
    const firstCmd = first.replace(/^[^a-z0-9]+/i, '').toLowerCase()
    let q = ctx.text ?? (Array.isArray(ctx.args) ? ctx.args.join(' ') : undefined)
    if (q === undefined) q = COMMANDS.includes(firstCmd) ? raw.slice(first.length) : raw
    return String(q).trim()
}

const handler = async (m, ctx = {}) => {
    const client = ctx.sock || ctx.conn || ctx.reze || global.conn
    const chat = m.chat || m.key?.remoteJid
    if (!chat) return
    const isGroup = Boolean(m.isGroup ?? chat.endsWith('@g.us'))
    const replyFn = typeof ctx.Reply === 'function' ? ctx.Reply : (typeof m.reply === 'function' ? m.reply.bind(m) : null)
    const react = (text) => (client?.sendMessage && m.key)
        ? client.sendMessage(m.chat, { react: { text, key: m.key } }).catch(() => {})
        : null

    if (isGroup) {
        return replyFn ? replyFn(formatCallBox('ᴋʜᴜsᴜs ᴘʀɪᴠᴀᴛ', [
            ['sᴛᴀᴛᴜs', '⚠️ *ᴘᴀɴɢɢɪʟᴀɴ ᴠɪᴅᴇᴏ ʜᴀɴʏᴀ ᴜɴᴛᴜᴋ ᴄʜᴀᴛ ᴘʀɪʙᴀᴅɪ*'],
            ['ɪɴғᴏ', 'Di grup pakai *.playcall <judul>* (Voice Chat audio)']
        ])) : null
    }

    const access = checkCallAccess(m, ctx)
    if (!access.allowed) return replyFn ? replyFn(formatAccessDeniedMessage()) : null

    const q = parseQuery(m, ctx)
    const prefix = ctx.usedPrefix || ctx.prefix || m.prefix || '.'
    if (!q || ['help', 'guide', 'panduan', 'cara', 'menu'].includes(q.toLowerCase())) {
        return replyFn ? replyFn(formatCallBox('ᴘʟᴀʏᴄᴀʟʟᴠɪᴅ', [
            ['ᴘᴇʀɪɴᴛᴀʜ', `*${prefix}playcallvid <judul / link mp4>*`],
            ['ɪɴғᴏ', 'Bot menelepon kamu lewat panggilan *video* + mengirim videonya'],
            ['ᴋᴏɴᴛʀᴏʟ', `*${prefix}skipcall*  |  *${prefix}stopcall*  |  *${prefix}statuscall*  |  *${prefix}queuecall*`]
        ])) : null
    }

    const busy = callMusicManager.getActiveGroupSession(chat)
    if (busy) return replyFn ? replyFn(formatBusySessionMessage(busy)) : null

    const wait = COOLDOWN_MS - (Date.now() - (cooldown.get(m.sender) || 0))
    if (wait > 0) {
        return replyFn ? replyFn(formatCallBox('ᴄᴏᴏʟᴅᴏᴡɴ', [
            ['ᴛᴜɴɢɢᴜ', `*${Math.ceil(wait / 1000)} detik* lagi`]
        ])) : null
    }
    if (chatLocks.has(chat)) {
        return replyFn ? replyFn(formatCallBox('ᴍᴇᴍᴘʀᴏsᴇs', [
            ['sᴛᴀᴛᴜs', '⏳ *sᴇᴅᴀɴɢ ᴍᴇᴍᴘʀᴏsᴇs ᴘᴀɴɢɢɪʟᴀɴ ᴅɪ ᴄʜᴀᴛ ɪɴɪ*']
        ])) : null
    }
    chatLocks.add(chat)

    if (!useLimit(m, COST)) { chatLocks.delete(chat); return }
    const charged = !(m.isPremium || m.isOwner)
    cooldown.set(m.sender, Date.now())

    try {
        await react('⏳')
        if (replyFn) await replyFn(formatCallBox('ᴍᴇɴᴄᴀʀɪ ᴠɪᴅᴇᴏ', [['ǫᴜᴇʀʏ', q], ['sᴛᴀᴛᴜs', 'ᴍᴇɴɢʜᴜʙᴜɴɢᴋᴀɴ ᴘᴀɴɢɢɪʟᴀɴ ᴠɪᴅᴇᴏ...']]))

        const song = await resolveVideo(q)

        const existing = getCallSession(chat)
        if (existing && existing.active && existing.current) {
            const pos = enqueueSong(chat, { ...song, isVideo: true, requester: m.sender })
            await react('📋')
            return replyFn ? replyFn(formatCallBox(`ᴀɴᴛʀᴇᴀɴ #${pos}`, [
                ['ᴠɪᴅᴇᴏ', song.title],
                ['sᴛᴀᴛᴜs', 'ʙᴇʀʜᴀsɪʟ ᴍᴀsᴜᴋ ᴋᴇ ᴅᴀʟᴀᴍ ᴀɴᴛʀᴇᴀɴ']
            ])) : null
        }

        if (client) {
            await offerDirectCall(client, m.sender, { title: song.title, isVideo: true })
                .catch(err => console.log('[playcallvid offerDirectCall notice]:', err.message))
        }

        setCallSession(chat, {
            current: { ...song, isVideo: true, requester: m.sender },
            active: true,
            isGroup: false,
            isVideo: true,
            chatJid: chat
        })
        await react('📹')

        const videoBuf = await downloadToBuffer(song.videoUrl, 60_000)
        if (videoBuf && client?.sendMessage) {
            await client.sendMessage(m.chat, {
                video: videoBuf,
                mimetype: 'video/mp4',
                caption: `📹 ${song.title}\n▶️ Sesi Panggilan Video Aktif`,
                contextInfo: { mentionedJid: [m.sender] }
            }, { quoted: m.msg || m }).catch(e => console.log('[playcallvid sendVideo notice]:', e.message))
        }

        return replyFn ? replyFn(formatCallBox('ᴘᴀɴɢɢɪʟᴀɴ ᴠɪᴅᴇᴏ ᴅɪʙᴜᴋᴀ', [
            ['ᴠɪᴅᴇᴏ', song.title],
            ['ᴅᴜʀᴀsɪ', song.duration],
            ['sᴛᴀᴛᴜs', '📹 *ʙᴏᴛ sᴇᴅᴀɴɢ ᴍᴇɴᴇʟᴇᴘᴏɴ ᴀɴᴅᴀ (ᴠɪᴅᴇᴏ)...*'],
            ['ɪɴғᴏ', 'Angkat panggilan; video juga dikirim ke chat ini']
        ]), { mentions: [m.sender] }) : null
    } catch (e) {
        if (charged) refundLimit(m, COST)
        await react('❌')
        return replyFn ? replyFn(formatCallBox('ɢᴀɢᴀʟ ᴍᴇᴍᴘʀᴏsᴇs ᴘᴀɴɢɢɪʟᴀɴ ᴠɪᴅᴇᴏ', [['ᴘᴇsᴀɴ', e.message || String(e)]])) : null
    } finally {
        chatLocks.delete(chat)
    }
}

export default {
    platform: 'whatsapp',
    name: 'playcallvid',
    command: COMMANDS,
    multi: true,
    hidden: HIDDEN,
    category: 'call',
    desc: 'Video lewat panggilan video (chat pribadi)',
    descs: {
        playcallvid: 'Putar video lewat panggilan video (.pcallvid .vidcall .callplayvid)'
    },
    async run(ctx) {
        const { m: mm, c } = await adapt(ctx)
        return handler(mm, c)
    }
}
