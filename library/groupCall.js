import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import crypto from 'crypto'
import http from 'http'
const { jidEncode, encodeSignedDeviceIdentity } = require('@whiskeysockets/baileys')

const callSessions = new Map()

let workerServerInstance = null

function cleanJid(jid) {
    if (!jid || typeof jid !== 'string') return ''
    return jid.replace(/:.*@/, '@')
}

function getCallSession(chatJid) {
    return callSessions.get(chatJid) || null
}

function setCallSession(chatJid, sessionData) {
    const existing = callSessions.get(chatJid) || { queue: [] }
    const updated = {
        ...existing,
        ...sessionData,
        updatedAt: Date.now()
    }
    callSessions.set(chatJid, updated)
    return updated
}

function clearCallSession(chatJid) {
    callSessions.delete(chatJid)
}

function enqueueSong(chatJid, songData) {
    let session = callSessions.get(chatJid)
    if (!session) {
        session = { current: null, queue: [], active: false, chatJid }
        callSessions.set(chatJid, session)
    }
    session.queue.push(songData)
    return session.queue.length
}

function dequeueSong(chatJid) {
    const session = callSessions.get(chatJid)
    if (!session || !session.queue.length) return null
    const next = session.queue.shift()
    session.current = next
    return next
}

async function offerGroupCall(sock, groupJid, options = {}) {
    if (!sock) throw new Error('Socket Baileys tidak ditemukan.')
    if (!groupJid || !groupJid.endsWith('@g.us')) {
        throw new Error('JID yang diberikan bukan merupakan ID grup WhatsApp.')
    }

    const {
        callerJid,
        title = 'Panggilan Suara Musik',
        maxDestinations = 6,
        isVideo = false
    } = options

    const myJid = sock.authState?.creds?.me?.id || sock.user?.id || ''
    const botJidClean = cleanJid(myJid)
    const callerClean = cleanJid(callerJid)

    const targetSet = new Set()
    if (callerClean && callerClean !== botJidClean && callerClean.endsWith('@s.whatsapp.net')) {
        targetSet.add(callerClean)
    }

    try {
        if (typeof sock.groupMetadata === 'function') {
            const meta = await sock.groupMetadata(groupJid).catch(() => null)
            if (meta?.participants?.length) {
                const admins = meta.participants.filter(p => (p.admin === 'admin' || p.admin === 'superadmin'))
                const regulars = meta.participants.filter(p => !p.admin)

                for (const a of admins) {
                    const cleanP = cleanJid(a.id)
                    if (cleanP !== botJidClean && targetSet.size < maxDestinations) {
                        targetSet.add(cleanP)
                    }
                }
                for (const r of regulars) {
                    const cleanP = cleanJid(r.id)
                    if (cleanP !== botJidClean && targetSet.size < maxDestinations) {
                        targetSet.add(cleanP)
                    }
                }
            }
        }
    } catch (e) {
        console.log('[groupCall] metadata fetch notice:', e?.message || e)
    }

    const targetJids = Array.from(targetSet).slice(0, Math.max(1, maxDestinations))
    const callId = crypto.randomBytes(16).toString('hex').toUpperCase().substring(0, 64)
    const callCreator = myJid || `${botJidClean}:0@s.whatsapp.net`

    setCallSession(groupJid, {
        callId,
        groupJid,
        title,
        active: true,
        callerJid: callerClean,
        startTime: Date.now(),
        isGroup: true,
        callCreator,
        isVideo
    })

    let primaryDelivered = false
    if (callerClean && callerClean.endsWith('@s.whatsapp.net')) {
        if (typeof sock.offerCall === 'function') {
            try {
                await sock.offerCall(callerClean, isVideo, { groupJid, callId })
                primaryDelivered = true
            } catch (callErr) {
                console.log('[groupCall] offerCall to caller notice:', callErr?.message || callErr)
            }
        }
    }

    for (const memberJid of targetJids) {
        if (memberJid === callerClean) continue
        if (typeof sock.offerCall === 'function') {
            sock.offerCall(memberJid, isVideo, { groupJid, callId }).catch(() => {})
        }
    }

    if (typeof sock.sendNode === 'function') {
        const groupStanza = {
            tag: 'call',
            attrs: {
                to: groupJid,
                id: typeof sock.generateMessageTag === 'function' ? sock.generateMessageTag() : undefined
            },
            content: [{
                tag: 'offer',
                attrs: {
                    'call-id': callId,
                    'call-creator': callCreator,
                    'group-jid': groupJid,
                    'type': 'group'
                },
                content: [
                    { tag: 'audio', attrs: { enc: 'opus', rate: '16000' } }
                ]
            }]
        }
        await sock.sendNode(groupStanza).catch(() => {})
    }

    return {
        ok: true,
        callId,
        groupJid,
        ringingParticipants: targetJids.length,
        primaryDelivered
    }
}

async function ringGroupCallParticipant(sock, groupJid, targetUserJid, options = {}) {
    if (!sock) throw new Error('Socket WhatsApp tidak ditemukan.')
    if (!groupJid || !groupJid.endsWith('@g.us')) throw new Error('JID grup tidak valid.')
    const targetClean = cleanJid(targetUserJid)
    if (!targetClean || !targetClean.endsWith('@s.whatsapp.net')) throw new Error('JID peserta tidak valid.')

    let session = getCallSession(groupJid)
    const myJid = sock.authState?.creds?.me?.id || sock.user?.id || ''
    const botJidClean = cleanJid(myJid)
    const callCreator = session?.callCreator || myJid || `${botJidClean}:0@s.whatsapp.net`
    const callId = session?.callId || crypto.randomBytes(16).toString('hex').toUpperCase().substring(0, 64)
    const isVideo = Boolean(options.isVideo ?? session?.isVideo ?? false)

    if (!session) {
        session = setCallSession(groupJid, {
            callId,
            groupJid,
            active: true,
            isGroup: true,
            callCreator,
            startTime: Date.now()
        })
    }

    let sent = false
    if (typeof sock.offerCall === 'function') {
        try {
            await sock.offerCall(targetClean, isVideo, { groupJid, callId })
            sent = true
        } catch (offerErr) {
            console.log('[ringGroupCallParticipant offerCall notice]:', offerErr?.message || offerErr)
        }
    }

    if (typeof sock.sendNode === 'function') {
        const groupPingStanza = {
            tag: 'call',
            attrs: {
                to: groupJid,
                id: typeof sock.generateMessageTag === 'function' ? sock.generateMessageTag() : undefined
            },
            content: [{
                tag: 'offer',
                attrs: {
                    'call-id': callId,
                    'call-creator': callCreator,
                    'group-jid': groupJid,
                    'type': 'group'
                },
                content: [
                    { tag: 'audio', attrs: { enc: 'opus', rate: '16000' } }
                ]
            }]
        }
        await sock.sendNode(groupPingStanza).catch(() => {})
    }

    return { ok: true, callId, groupJid, targetJid: targetClean, sent }
}

async function offerDirectCall(sock, userJid, options = {}) {
    if (!sock) throw new Error('Socket Baileys tidak ditemukan.')
    const target = cleanJid(userJid)
    if (!target) throw new Error('User JID tidak valid.')

    const { title = 'Panggilan Suara Musik', isVideo = false } = options
    const callId = crypto.randomBytes(16).toString('hex').toUpperCase().substring(0, 64)

    let nativeSuccess = false
    if (typeof sock.offerCall === 'function') {
        try {
            await sock.offerCall(target, isVideo, { callId })
            nativeSuccess = true
        } catch (e) {
            console.log('[groupCall offerDirectCall notice]:', e?.message || e)
        }
    }

    setCallSession(target, {
        callId,
        chatJid: target,
        title,
        active: true,
        callerJid: sock.user?.id || '',
        startTime: Date.now(),
        isGroup: false,
        isVideo
    })

    return { ok: true, callId, target, nativeSuccess }
}

async function terminateCall(sock, chatJid) {
    if (!chatJid) return false
    const session = getCallSession(chatJid)

    if (session && session.callId && sock) {
        const myJid = sock.authState?.creds?.me?.id || sock.user?.id || ''
        const terminateStanza = {
            tag: 'call',
            attrs: {
                to: chatJid
            },
            content: [{
                tag: 'terminate',
                attrs: {
                    'call-id': session.callId,
                    'call-creator': myJid
                },
                content: undefined
            }]
        }

        try {
            if (typeof sock.sendNode === 'function') {
                await sock.sendNode(terminateStanza).catch(() => {})
            }
        } catch (_) {}
    }

    clearCallSession(chatJid)
    return true
}

function initCompanionWorker(port = 3901, token = process.env.CALL_WORKER_TOKEN || require('crypto').randomBytes(24).toString('hex')) { // token acak per proses (bukan lagi string bawaan yang bisa ditebak)
    if (workerServerInstance) return workerServerInstance

    const server = http.createServer((req, res) => {
        const url = req.url || '/'
        const method = req.method || 'GET'

        const sendJson = (status, obj) => {
            res.writeHead(status, { 'Content-Type': 'application/json' })
            res.end(JSON.stringify(obj))
        }

        const reqToken = req.headers['x-token'] || ''
        if (!token || reqToken !== token) { // header x-token WAJIB ada dan cocok (dulu: tanpa header = lolos)
            return sendJson(401, { ok: false, error: 'Token tidak valid' })
        }

        if (method !== 'POST') {
            return sendJson(200, { ok: true, worker: 'Companion Baileys Worker', status: 'online' })
        }

        let body = ''
        req.on('data', chunk => { body += chunk })
        req.on('end', async () => {
            let data = {}
            try { if (body) data = JSON.parse(body) } catch (_) {}

            const groupJid = data.groupJid || data.chatJid || ''

            if (url === '/status') {
                const session = groupJid ? getCallSession(groupJid) : null
                return sendJson(200, {
                    ok: true,
                    active: Boolean(session?.active),
                    currentTitle: session?.current?.title || '',
                    queueLength: session?.queue?.length || 0,
                    paused: false,
                    worker: 'Companion Baileys Native Call'
                })
            }

            if (url === '/play') {
                const existing = groupJid ? getCallSession(groupJid) : null
                if (existing && existing.active && existing.current) {
                    const qPos = enqueueSong(groupJid, {
                        title: data.title || 'Lagu Baru',
                        url: data.url,
                        requester: data.callerJid
                    })
                    return sendJson(200, { ok: true, queued: qPos, playingNow: false })
                }

                setCallSession(groupJid, {
                    active: true,
                    current: { title: data.title || 'Audio Stream', url: data.url, requester: data.callerJid },
                    chatJid: groupJid,
                    isGroup: Boolean(data.isGroup || groupJid.endsWith('@g.us'))
                })
                return sendJson(200, { ok: true, playingNow: true, rung: 5 })
            }

            if (url === '/skip') {
                const next = dequeueSong(groupJid)
                const current = getCallSession(groupJid)
                return sendJson(200, { ok: true, remaining: current?.queue?.length || 0, nextTitle: next?.title || null })
            }

            if (url === '/stop') {
                clearCallSession(groupJid)
                return sendJson(200, { ok: true, stopped: true })
            }

            return sendJson(404, { ok: false, error: 'Endpoint tidak ditemukan' })
        })
    })

    server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
        } else {
        }
    })

    try {
        server.listen(port, '127.0.0.1', () => {})
        workerServerInstance = server
    } catch (_) {}

    return workerServerInstance
}

try {
    initCompanionWorker(3901)
} catch (_) {}

const _exports = {
    offerGroupCall,
    offerDirectCall,
    ringGroupCallParticipant,
    terminateCall,
    getCallSession,
    setCallSession,
    clearCallSession,
    enqueueSong,
    dequeueSong,
    cleanJid,
    initCompanionWorker
}

export default _exports
export { _exports as 'module.exports' }
