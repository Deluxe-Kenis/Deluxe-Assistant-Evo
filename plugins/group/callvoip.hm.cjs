// cr: haimiya md saca
// group/callvoip — fitur voice chat grup dari haimiyaai (join, putar musik, playlist, loop, EQ, volume, seek, dll).
// Perintah yang sama dengan .playcall (playcall, skipcall, stopcall, queuecall, statuscall, listcall, ...) TIDAK dipakai di sini
// supaya .playcall Haimiya tetap jalan. Butuh paket: @zapo-js/voip, @roamhq/wrtc, yt-search, zapo-js (kalau belum ada,
// plugin membalas pesan cara pasangnya, bot tidak error).
const __hm = require("../../haimiya/lib/adapter/e3.js")
const __meta = {
  "name": "callvoip",
  "command": ["callhelp", "callguide", "callmenu", "callvoip", "panduancall", "calljoin", "joincall", "vcjoin", "joinpcall", "joinvc", "callgroup", "callgroup2", "groupcall2", "callvoice", "voicechat", "vc", "callleave", "callout", "vcleave", "vcplay", "callplaynow", "callplaylist", "callpl", "playlistcall", "listplaylist", "playlists", "callpause", "callresume", "callskip", "callnext", "calljump", "jumpcall", "callprev", "prevcall", "callback", "callstop", "callclear", "clearcall", "callmove", "movecall", "callqueue", "callq", "callnp", "callloop", "loopcall", "repeatcall", "callautoloop", "autoloop", "calleq", "eqcall", "callbass", "basscall", "callshuffle", "callremove", "callrm", "callvol", "callvolume", "volcall", "volumecall", "callseek", "callreact", "callhand"],
  "category": "group",
  "desc": "Voice chat grup: join, putar musik, playlist, loop, EQ, volume (dari haimiyaai)",
  "usage": ".callhelp",
  "owner": false,
  "group": true,
  "private": false,
  "premium": true,
  "admin": false,
  "botAdmin": false,
  "cooldown": 3,
  "energi": 0,
  "needs": { "apikeys": [], "scrapers": [], "assets": [] }
}
module.exports = __hm.plugin("group/callvoip", __meta, async function () {
  const __hmExports = {}
  const pluginConfig = { name: "callvoip", category: "group", isEnabled: true }
  let callMusicPkg = null, __loadErr = null
  try { callMusicPkg = require("../../haimiya/lib/voip/callMusicManager.js") } catch (e) { __loadErr = e }
  const {
    callMusicManager, resolveTracks, formatDuration, parseTimeToSeconds, toSmallCaps, formatCallBox,
    checkCallAccess, formatAccessDeniedMessage, formatBusySessionMessage, formatCallGuide
  } = callMusicPkg || {}

const activePlayLocks = new Set();

function normalizeMediaKeyBuf(mk) {
    if (!mk) return null;
    if (Buffer.isBuffer(mk)) return mk.length > 0 ? mk : null;
    if (typeof mk === 'string') {
        const cleaned = mk.replace(/^data:.*?base64,/, '').trim();
        if (!cleaned) return null;
        const buf = Buffer.from(cleaned, 'base64');
        return buf.length > 0 ? buf : null;
    }
    if (mk?.data && Array.isArray(mk.data)) {
        const buf = Buffer.from(mk.data);
        return buf.length > 0 ? buf : null;
    }
    if (mk instanceof ArrayBuffer) return mk.byteLength > 0 ? Buffer.from(mk) : null;
    if (mk instanceof Uint8Array || ArrayBuffer.isView(mk)) {
        const buf = Buffer.from(mk.buffer, mk.byteOffset || 0, mk.byteLength);
        return buf.length > 0 ? buf : null;
    }
    if (typeof mk === 'object') {
        const keys = Object.keys(mk);
        if (keys.length > 0 && keys.every((k) => /^\d+$/.test(k))) {
            const buf = Buffer.from(keys.sort((a, b) => Number(a) - Number(b)).map((k) => Number(mk[k])));
            return buf.length > 0 ? buf : null;
        }
    }
    return null;
}

function extractAudioVideoNode(raw, depth = 0) {
    if (!raw || typeof raw !== 'object' || depth > 8) return null;
    const wrappers = [
        raw.msg,
        raw.message,
        raw.ephemeralMessage?.message,
        raw.viewOnceMessage?.message,
        raw.viewOnceMessageV2?.message,
        raw.viewOnceMessageV2Extension?.message,
        raw.documentWithCaptionMessage?.message,
        raw.associatedChildMessage?.message,
        raw.editedMessage?.message,
        raw.botInvokeMessage?.message
    ];
    if (raw.audioMessage) return { node: raw.audioMessage, kind: 'audio', mime: raw.audioMessage.mimetype || 'audio/ogg' };
    if (raw.videoMessage) return { node: raw.videoMessage, kind: 'video', mime: raw.videoMessage.mimetype || 'video/mp4' };
    if (raw.ptvMessage) return { node: raw.ptvMessage, kind: 'video', mime: raw.ptvMessage.mimetype || 'video/mp4' };
    if (raw.stickerAudio) return { node: raw.stickerAudio, kind: 'audio', mime: raw.stickerAudio.mimetype || 'audio/mp4' };
    if (raw.documentMessage) {
        const doc = raw.documentMessage;
        const dMime = String(doc.mimetype || '');
        const dName = String(doc.fileName || '');
        if (/audio|video/i.test(dMime) || /\.(mp3|m4a|ogg|opus|wav|aac|flac|mp4|webm|mkv)$/i.test(dName)) {
            return { node: doc, kind: /video/i.test(dMime) ? 'video' : 'audio', mime: dMime };
        }
    }
    const selfMime = String(raw.mimetype || '');
    const selfName = String(raw.fileName || '');
    if (/audio|video/i.test(selfMime) || /\.(mp3|m4a|ogg|opus|wav|aac|flac|mp4|webm|mkv)$/i.test(selfName)) {
        return { node: raw, kind: /video/i.test(selfMime) ? 'video' : 'audio', mime: selfMime };
    }
    for (const w of wrappers) {
        if (w && typeof w === 'object' && w !== raw) {
            const found = extractAudioVideoNode(w, depth + 1);
            if (found) return found;
        }
    }
    return null;
}

async function resolveDownloadableMedia(conn, m, ctx, qMsg) {
    if (qMsg?.stickerAudio && normalizeMediaKeyBuf(qMsg.stickerAudio.mediaKey)) {
        try {
            const buf = await conn.downloadMediaMessage({ msg: qMsg.stickerAudio, type: 'audioMessage', id: qMsg.id, key: qMsg.key, chat: m.chat });
            if (buf?.length) return { buffer: buf, mime: qMsg.stickerAudio.mimetype || 'audio/mp4', title: 'Audio Sticker' };
        } catch {}
    }

    if (typeof qMsg?.download === 'function') {
        try {
            const buf = await qMsg.download();
            if (buf?.length) return { buffer: buf, mime: qMsg.mimetype || qMsg.msg?.mimetype || ctx.mime || '', title: qMsg.fileName || qMsg.msg?.fileName || '' };
        } catch (err) {
            const msgErr = String(err?.message || err);
            if (!/empty media key/i.test(msgErr)) {
                throw err;
            }
        }
    }

    if (typeof m.getQuotedObj === 'function') {
        try {
            const fullQuoted = await m.getQuotedObj();
            if (fullQuoted && typeof fullQuoted.download === 'function') {
                const buf = await fullQuoted.download();
                if (buf?.length) {
                    return {
                        buffer: buf,
                        mime: fullQuoted.mimetype || fullQuoted.msg?.mimetype || '',
                        title: fullQuoted.fileName || fullQuoted.msg?.fileName || ''
                    };
                }
            }
        } catch {}
    }

    const targetId = qMsg?.id || qMsg?.key?.id || m.quoted?.id;
    if (targetId && typeof conn?.downloadMediaMessage === 'function') {
        const storedCandidates = [
            global.__mediaStore?.get?.(targetId),
            globalThis.__rvoMessageStore?.get?.(targetId),
            global.__waMessageStore?.get?.(targetId)
        ].filter(Boolean);
        for (const cand of storedCandidates) {
            const found = extractAudioVideoNode(cand?.media || cand?.message || cand);
            if (found && normalizeMediaKeyBuf(found.node?.mediaKey)) {
                const buf = await conn.downloadMediaMessage({ msg: found.node, type: `${found.kind}Message`, id: targetId, key: cand?.key, chat: m.chat });
                if (buf?.length) return { buffer: buf, mime: found.mime, title: found.node?.fileName || '' };
            }
        }
    }

    return null;
}

function renderProgressBar(elapsedSec, totalSec, size = 14) {
    if (!totalSec || totalSec <= 0) return `[${'▬'.repeat(size)}] LIVE`;
    const ratio = Math.max(0, Math.min(1, elapsedSec / totalSec));
    const pos = Math.min(size - 1, Math.floor(ratio * size));
    let bar = '';
    for (let i = 0; i < size; i++) {
        bar += i === pos ? '🔘' : '▬';
    }
    return `[${bar}] ${formatDuration(elapsedSec)} / ${formatDuration(totalSec)}`;
}

async function reactMsg(conn, m, emoji) {
    try {
        if (typeof m.react === 'function') {
            await m.react(emoji);
        } else if (conn?.sendMessage && m?.key) {
            await conn.sendMessage(m.chat, { react: { text: emoji, key: m.key } });
        }
    } catch {}
}

function formatErrorBox(title, err, extraRows = []) {
    if (err?.code === 'CALL_SESSION_BUSY' || err?.busySession) {
        return formatBusySessionMessage(err.busySession);
    }
    return formatCallBox(title, [
        ['sᴛᴀᴛᴜs', '*ɢᴀɢᴀʟ ᴍᴇᴍᴘʀᴏsᴇs*'],
        ['ᴘᴇsᴀɴ', err?.message || String(err || 'Terjadi kesalahan')],
        ...extraRows
    ]);
}

let handler = async (m, ctx) => {
    const conn = ctx.sock || ctx.conn || m.conn;
    const text = String(ctx.text || '').trim();
    const args = text ? text.split(/\s+/) : [];
    const cmd = String(ctx.command || m.command || '').toLowerCase();
    const prefix = ctx.usedPrefix || ctx.prefix || m.prefix || '.';
    const groupJid = m.chat;
    const isAdminOrOwner = !!(m.isAdmin || ctx.isOwner || ctx.isCreator);
    const actorInfo = {
        jid: m.sender,
        role: (ctx.isOwner || ctx.isCreator) ? 'Owner' : (m.isAdmin ? 'Admin Grup' : 'Member')
    };

    const reply = async (msg, extra = {}) => {
        if (typeof ctx.reply === 'function' && !extra.mentions) {
            return ctx.reply(msg);
        }
        return conn.sendMessage(groupJid, { text: msg, ...extra }, { quoted: m });
    };

    const access = checkCallAccess(m, ctx);
    if (!access.allowed) {
        return reply(formatAccessDeniedMessage());
    }

    const bridge = callMusicManager.initBridge(conn);

    if (['callhelp', 'callguide', 'callmenu', 'callvoip', 'panduancall'].includes(cmd)) {
        return reply(formatCallGuide(prefix));
    }

    if (['calljoin', 'joincall', 'vcjoin', 'joinpcall', 'joinvc', 'callgroup', 'callgroup2', 'groupcall2', 'callvoice', 'voicechat', 'vc'].includes(cmd)) {
        const sub = (args[0] || '').toLowerCase();

        if (sub === 'help' || sub === 'guide' || sub === 'panduan' || sub === 'cara') {
            return reply(formatCallGuide(prefix));
        }

        if (sub === 'auto' || sub === 'on' || sub === 'off') {
            if (!isAdminOrOwner) {
                return reply(formatCallBox('ᴀᴋsᴇs ᴅɪᴛᴏʟᴀᴋ', [
                    ['sᴛᴀᴛᴜs', '*ᴋʜᴜsᴜs ᴀᴅᴍɪɴ ɢʀᴜᴘ / ᴏᴡɴᴇʀ*'],
                    ['ɪɴғᴏ', 'ʜᴀɴʏᴀ ᴀᴅᴍɪɴ ɢʀᴜᴘ ᴀᴛᴀᴜ ᴏᴡɴᴇʀ ʏᴀɴɢ ᴅᴀᴘᴀᴛ ᴍᴇɴɢᴜʙᴀʜ ᴀᴜᴛᴏ-ᴊᴏɪɴ']
                ]));
            }
            const nextVal = sub === 'on'
                ? true
                : sub === 'off'
                    ? false
                    : (args[1]?.toLowerCase() === 'on'
                        ? true
                        : args[1]?.toLowerCase() === 'off'
                            ? false
                            : !callMusicManager.getAutoJoin(groupJid));
            callMusicManager.setAutoJoin(groupJid, nextVal);
            return reply(formatCallBox('ᴀᴜᴛᴏ-ᴊᴏɪɴ ᴠᴏɪᴄᴇ ᴄʜᴀᴛ', [
                ['sᴛᴀᴛᴜs', nextVal ? '✅ *ᴀᴋᴛɪғ*' : '❌ *ɴᴏɴᴀᴋᴛɪғ*'],
                ['ᴋᴇᴛᴇʀᴀɴɢᴀɴ', nextVal
                    ? 'Bot akan otomatis masuk saat Voice Chat / Call Audio grup dimulai (jika tidak ada grup lain yang aktif).'
                    : `Gunakan *${prefix}calljoin* secara manual untuk masuk ke Voice Chat grup.`]
            ]));
        }

        if (sub === 'leave' || sub === 'out' || sub === 'keluar') {
            const left = await callMusicManager.leaveGroupCall(conn, groupJid);
            return reply(formatCallBox(left ? 'ᴋᴇʟᴜᴀʀ ᴅᴀʀɪ ᴄᴀʟʟ' : 'ɪɴғᴏ ᴄᴀʟʟ', [
                ['sᴛᴀᴛᴜs', left ? '📴 *ʙᴇʀʜᴀsɪʟ ᴋᴇʟᴜᴀʀ*' : 'ℹ️ *ᴛɪᴅᴀᴋ ᴅᴀʟᴀᴍ sᴇsɪ*'],
                ['ɪɴғᴏ', left ? 'Bot keluar dari Voice Chat & melepas session call grup.' : 'Bot sedang tidak berada di Voice Chat grup ini.']
            ]));
        }

        if (sub === 'status' || sub === 'info') {
            const st = callMusicManager.getStatus(conn, groupJid);
            const busyOther = callMusicManager.getActiveGroupSession(groupJid, bridge);
            return reply(formatCallBox('sᴛᴀᴛᴜs ᴠᴏɪᴄᴇ ᴄʜᴀᴛ ɢʀᴜᴘ', [
                ['sᴛᴀᴛᴜs ᴄᴀʟʟ', st.inCall ? '🟢 *ᴛᴇʀʜᴜʙᴜɴɢ*' : (st.callState ? `🟡 *${toSmallCaps(st.callState)}*` : '⚪ *ᴛɪᴅᴀᴋ ᴅᴀʟᴀᴍ sᴇsɪ*')],
                ['ɢʀᴜᴘ ʟᴀɪɴ', busyOther ? '🔴 *sᴇᴅᴀɴɢ ᴅɪᴘᴀᴋᴀɪ ᴅɪ ɢʀᴜᴘ ʟᴀɪɴ*' : '🟢 *ᴛᴇʀsᴇᴅɪᴀ (ʙᴇʙᴀs)*'],
                ['ᴀᴜᴛᴏ-ᴊᴏɪɴ', st.autoJoin ? '✅ *ᴀᴋᴛɪғ*' : '❌ *ɴᴏɴᴀᴋᴛɪғ*'],
                ['ᴘᴇsᴇʀᴛᴀ', `${st.participants.length} orang`],
                ['ᴠᴏʟᴜᴍᴇ & ʟᴏᴏᴘ', `${st.volume}%  |  Loop: ${st.loop}`],
                ['sᴇᴅᴀɴɢ ᴘᴜᴛᴀʀ', st.current ? `${st.current.title} (${st.paused ? '⏸️ Pause' : '▶️ Play'})` : '-'],
                ['ᴀɴᴛʀᴇᴀɴ', `${st.queue.length} lagu`]
            ]));
        }

        const busy = callMusicManager.getActiveGroupSession(groupJid, bridge);
        if (busy) {
            return reply(formatBusySessionMessage(busy));
        }

        await reactMsg(conn, m, '🎙️');
        try {
            const mentioned = Array.isArray(m.mentionedJid) ? m.mentionedJid.filter(Boolean) : [];
            const res = await callMusicManager.joinGroupCall(conn, groupJid, {
                startIfNone: false,
                allowRingingOffer: sub === 'ring',
                participants: mentioned.length ? mentioned : undefined
            });

            await reactMsg(conn, m, '✅');
            const labelMap = {
                already_active: 'Bot sudah berada di dalam Voice Chat / Call Audio grup!',
                accepted: 'Bot berhasil masuk ke Voice Chat / Call Audio grup!',
                joined: 'Bot berhasil bergabung ke Voice Chat / Call Audio grup!',
                connected: 'Bot terhubung ke sesi audio grup!',
                started_vc: 'Panggilan grup berhasil dibuka & terhubung!',
                started_vc_lobby: 'Panggilan grup dibuka! Musik otomatis diputar saat peserta masuk.',
                started: 'Voice Chat grup terhubung!'
            };
            return reply(formatCallBox('ᴠᴏɪᴄᴇ ᴄʜᴀᴛ ᴛᴇʀʜᴜʙᴜɴɢ', [
                ['sᴛᴀᴛᴜs', `✅ ${labelMap[res.status] || 'Berhasil masuk ke sesi audio grup!'}`],
                ['ᴄᴀʟʟ ɪᴅ', `\`${res.callId}\``],
                ['ᴘᴜᴛᴀʀ ʟᴀɢᴜ', `*${prefix}callplay <judul / link YT>*`],
                ['ᴘᴀɴᴅᴜᴀɴ', `*${prefix}callhelp*`]
            ]));
        } catch (err) {
            await reactMsg(conn, m, '❌');
            return reply(formatErrorBox('ɢᴀɢᴀʟ ᴊᴏɪɴ ᴄᴀʟʟ', err));
        } finally {
            activePlayLocks.delete(groupJid);
        }
    }

    if (['callleave', 'callout', 'vcleave', 'leavecall', 'stopcall'].includes(cmd)) {
        const left = await callMusicManager.leaveGroupCall(conn, groupJid);
        await reactMsg(conn, m, left ? '👋' : 'ℹ️');
        return reply(formatCallBox(left ? 'ᴘᴀɴɢɢɪʟᴀɴ ᴅɪʜᴇɴᴛɪᴋᴀɴ' : 'ɪɴғᴏ ᴄᴀʟʟ', [
            ['sᴛᴀᴛᴜs', left ? '📴 *ᴍᴜsɪᴋ ᴅɪʜᴇɴᴛɪᴋᴀɴ & ʙᴏᴛ ᴋᴇʟᴜᴀʀ*' : 'ℹ️ *ʙᴏᴛ ᴛɪᴅᴀᴋ ᴅᴀʟᴀᴍ ᴄᴀʟʟ*'],
            ['ɪɴғᴏ', left
                ? 'Sesi panggilan grup dihentikan dan slot session call telah dilepas.'
                : 'Bot sedang tidak berada di Voice Chat / Call Audio grup ini.']
        ]));
    }

    if (['callplay', 'playcall', 'pcall', 'vcplay', 'callplaynow'].includes(cmd)) {
        const playNow = cmd === 'callplaynow';
        const sub = (args[0] || '').toLowerCase();

        if (['help', 'guide', 'panduan', 'cara', 'menu'].includes(sub)) {
            return reply(formatCallGuide(prefix));
        }

        if (sub === 'playlist' || sub === 'pl') {
            const plName = args[1] ? args[1].trim() : '';
            const startTarget = args.slice(2).join(' ').trim();
            if (!plName) {
                return reply(formatCallBox('ғᴏʀᴍᴀᴛ ᴘʟᴀʏʟɪsᴛ', [
                    ['ᴘᴇɴɢɢᴜɴᴀᴀɴ', `*${prefix}callplay playlist <nama_playlist> [nomor]*`],
                    ['ᴅᴀғᴛᴀʀ', `ᴋᴇᴛɪᴋ *${prefix}callplaylist* ᴜɴᴛᴜᴋ ᴍᴇʟɪʜᴀᴛ & ᴍᴇɴɢᴇʟᴏʟᴀ ᴘʟᴀʏʟɪsᴛ`]
                ]));
            }
            const busy = callMusicManager.getActiveGroupSession(groupJid, bridge);
            if (busy) {
                return reply(formatBusySessionMessage(busy));
            }
            if (activePlayLocks.has(groupJid)) {
                return reply(formatCallBox('ᴍᴇᴍᴘʀᴏsᴇs', [
                    ['sᴛᴀᴛᴜs', '⏳ *ᴍᴀsɪʜ ᴍᴇᴍᴘʀᴏsᴇs ᴘᴇʀᴍɪɴᴛᴀᴀɴ sᴇʙᴇʟᴜᴍɴʏᴀ*'],
                    ['ɪɴғᴏ', 'ᴍᴏʜᴏɴ ᴛᴜɴɢɢᴜ sᴇʙᴇɴᴛᴀʀ...']
                ]));
            }
            activePlayLocks.add(groupJid);
            await reactMsg(conn, m, '🎵');
            try {
                const result = await callMusicManager.playPlaylist(conn, groupJid, plName, {
                    playNow,
                    autoStartCall: true,
                    startTarget: startTarget || undefined,
                    requestedBy: m.sender
                });
                await reactMsg(conn, m, '✅');
                const loopTag = result.loop === 'queue' ? '🔁 Auto-Loop Playlist: *AKTIF*' : `🔁 Loop: *${result.loop}*`;
                const statusLine = result.action === 'queued_waiting_vc'
                    ? `Menunggu *Voice Chat Grup* aktif (mulai di header grup, bot auto-join)`
                    : result.action === 'queued'
                        ? `Ditambahkan ke antrean`
                        : result.action === 'queued_lobby'
                            ? `Voice Chat dibuka, memutar *${result.track.title}* saat peserta masuk`
                            : `Memutar sekarang: *${result.track.title}*`;
                return reply(formatCallBox('ᴘʟᴀʏʟɪsᴛ ᴅɪᴍᴜᴀᴛ', [
                    ['ᴘʟᴀʏʟɪsᴛ', `*${result.playlistKey.toUpperCase()}* (${result.totalTracks} lagu)`],
                    ['ᴍᴜʟᴀɪ ᴅᴀʀɪ', `*#${result.startIndex}* — ${result.track.title}`],
                    ['ʟᴏᴏᴘ', loopTag],
                    ['sᴛᴀᴛᴜs', statusLine]
                ]));
            } catch (err) {
                await reactMsg(conn, m, '❌');
                return reply(formatErrorBox('ɢᴀɢᴀʟ ᴍᴇᴍᴜᴛᴀʀ ᴘʟᴀʏʟɪsᴛ', err));
            } finally {
                activePlayLocks.delete(groupJid);
            }
        }

        const qMsg = m.quoted || (extractAudioVideoNode(m) ? m : null);
        const extractedMedia = qMsg ? extractAudioVideoNode(qMsg) : null;
        const qMtype = String(qMsg?.mtype || qMsg?.type || '');
        const qMime = String(extractedMedia?.mime || qMsg?.mimetype || qMsg?.msg?.mimetype || (m.quoted ? ctx.mime : '') || '');
        const isQuotedAudioOrVideo = !!(qMsg && (extractedMedia || /audio|video/i.test(qMime) || /audioMessage|videoMessage|ptvMessage|audioStickerMessage/i.test(qMtype)));
        if (!text && isQuotedAudioOrVideo) {
            const busy = callMusicManager.getActiveGroupSession(groupJid, bridge);
            if (busy) {
                return reply(formatBusySessionMessage(busy));
            }
            await reactMsg(conn, m, '⏳');
            try {
                const downloaded = await resolveDownloadableMedia(conn, m, ctx, qMsg);
                if (!downloaded?.buffer?.length) {
                    await reactMsg(conn, m, '❌');
                    return reply(formatCallBox('ᴍᴇᴅɪᴀ ᴛɪᴅᴀᴋ ᴛᴇʀʙᴀᴄᴀ', [
                        ['ᴋᴇɴᴅᴀʟᴀ', 'Media audio/video tidak memiliki *mediaKey* atau sudah kedaluwarsa.'],
                        ['sᴏʟᴜsɪ', `Kirim ulang / forward audio lalu reply dengan *${prefix}callplay*.`]
                    ]));
                }
                const effectiveMime = String(downloaded.mime || qMime || '');
                const ext = effectiveMime.includes('ogg')
                    ? 'ogg'
                    : (effectiveMime.includes('mp4') || effectiveMime.includes('m4a') || /video/i.test(effectiveMime))
                        ? 'm4a'
                        : effectiveMime.includes('wav')
                            ? 'wav'
                            : 'mp3';
                const localPath = callMusicManager.saveTempAudioBuffer(downloaded.buffer, ext);
                const track = {
                    id: `local_${Date.now()}`,
                    title: downloaded.title || qMsg.fileName || qMsg.msg?.fileName || 'Audio Kiriman Member',
                    artist: `@${m.sender.split('@')[0]}`,
                    duration: '-',
                    seconds: 0,
                    localPath,
                    cleanupTemp: true,
                    source: 'local',
                    requestedBy: m.sender,
                    _announceOnStart: true
                };
                const result = await callMusicManager.playTracks(conn, groupJid, [track], { playNow });
                await reactMsg(conn, m, '🎶');
                const statusVal = result.action === 'queued_waiting_vc'
                    ? `Antrean siap (#${result.queueLength}) — Mulai *Voice Chat* di header grup`
                    : result.action === 'queued'
                        ? `Ditambahkan ke antrean (#${result.queueLength})`
                        : result.action === 'queued_lobby'
                            ? `Voice Chat dibuka! Memutar otomatis saat peserta masuk`
                            : `Memutar langsung di Voice Chat grup`;
                return reply(formatCallBox('ᴀᴜᴅɪᴏ ʟᴏᴋᴀʟ ᴄᴀʟʟ', [
                    ['ᴊᴜᴅᴜʟ', track.title],
                    ['ʀᴇǫᴜᴇsᴛ', `@${m.sender.split('@')[0]}`],
                    ['sᴛᴀᴛᴜs', statusVal]
                ], '',), { mentions: [m.sender] });
            } catch (err) {
                await reactMsg(conn, m, '❌');
                return reply(formatErrorBox('ɢᴀɢᴀʟ ᴍᴇᴍᴜᴛᴀʀ ᴀᴜᴅɪᴏ', err));
            }
        }

        let query = text;
        const autoStartCall = true;
        if (sub === 'start' && args.length > 1) {
            query = args.slice(1).join(' ').trim();
        }

        if (!query) {
            return reply(formatCallGuide(prefix));
        }

        const busy = callMusicManager.getActiveGroupSession(groupJid, bridge);
        if (busy) {
            return reply(formatBusySessionMessage(busy));
        }

        if (activePlayLocks.has(groupJid)) {
            return reply(formatCallBox('ᴍᴇᴍᴘʀᴏsᴇs', [
                ['sᴛᴀᴛᴜs', '⏳ *ᴍᴀsɪʜ ᴍᴇᴍᴘʀᴏsᴇs ᴘᴇʀᴍɪɴᴛᴀᴀɴ sᴇʙᴇʟᴜᴍɴʏᴀ*'],
                ['ɪɴғᴏ', 'ᴍᴏʜᴏɴ ᴛᴜɴɢɢᴜ sᴇʙᴇɴᴛᴀʀ...']
            ]));
        }
        activePlayLocks.add(groupJid);

        await reactMsg(conn, m, '🔎');
        try {
            const { playlistTitle, tracks } = await resolveTracks(query, m.sender);
            tracks.forEach((t, idx) => { t._announceOnStart = idx > 0; });

            const result = await callMusicManager.playTracks(conn, groupJid, tracks, {
                playNow,
                autoStartCall,
                isPlaylist: Boolean(playlistTitle && tracks.length > 1),
                playlistName: playlistTitle || undefined
            });
            await reactMsg(conn, m, '🎶');

            if (playlistTitle && tracks.length > 1) {
                const loopTag = result.loop === 'queue' ? '🔁 Auto-Loop Playlist: *AKTIF*' : `🔁 Loop: *${result.loop}*`;
                return reply(formatCallBox('ᴘʟᴀʏʟɪsᴛ ᴅɪᴀɴᴛʀᴇᴋᴀɴ', [
                    ['ᴘʟᴀʏʟɪsᴛ', `${playlistTitle} (${tracks.length} lagu)`],
                    ['ᴍᴇᴍᴜᴛᴀʀ', `${result.track.title} (${result.track.duration || '-'})`],
                    ['ʟᴏᴏᴘ', loopTag],
                    ['ʀᴇǫᴜᴇsᴛ', `@${m.sender.split('@')[0]}`],
                    ['ᴋᴏɴᴛʀᴏʟ', `*${prefix}callqueue*  |  *${prefix}callskip <nomor|judul>*`]
                ]), { mentions: [m.sender] });
            }

            const t = tracks[0];
            if (result.action === 'queued_waiting_vc') {
                return reply(formatCallBox('ᴍᴇɴᴜɴɢɢᴜ ᴠᴏɪᴄᴇ ᴄʜᴀᴛ', [
                    ['ᴊᴜᴅᴜʟ', t.title],
                    ['ᴀʀᴛɪs', t.artist || '-'],
                    ['ᴅᴜʀᴀsɪ', t.duration || '-'],
                    ['ᴀɴᴛʀᴇᴀɴ', `#${result.queueLength}`],
                    ['ʟᴀɴɢᴋᴀʜ', `Buka *Obrolan Suara (Voice Chat)* di header grup (atau panggil *${result.botLabel || 'nomor bot'}*), bot auto-join & langsung memutar.`]
                ]));
            }

            if (result.action === 'queued') {
                return reply(formatCallBox(`ᴀɴᴛʀᴇᴀɴ #${result.queueLength}`, [
                    ['ᴊᴜᴅᴜʟ', t.title],
                    ['ᴀʀᴛɪs', t.artist || '-'],
                    ['ᴅᴜʀᴀsɪ', t.duration || '-'],
                    ['ʀᴇǫᴜᴇsᴛ', `@${m.sender.split('@')[0]}`]
                ]), { mentions: [m.sender] });
            }

            if (result.action === 'queued_lobby') {
                return reply(formatCallBox('ᴠᴏɪᴄᴇ ᴄʜᴀᴛ ᴅɪʙᴜᴋᴀ', [
                    ['ᴊᴜᴅᴜʟ', t.title],
                    ['ᴀʀᴛɪs', t.artist || '-'],
                    ['ᴅᴜʀᴀsɪ', t.duration || '-'],
                    ['ʀᴇǫᴜᴇsᴛ', `@${m.sender.split('@')[0]}`],
                    ['sᴛᴀᴛᴜs', 'Gabung lewat banner Obrolan Suara grup; audio otomatis menyala saat peserta masuk.']
                ]), { mentions: [m.sender] });
            }

            return reply(formatCallBox('ᴍᴇᴍᴜᴛᴀʀ ᴅɪ ᴛᴇʟᴇᴘᴏɴ ɢʀᴜᴘ', [
                ['ᴊᴜᴅᴜʟ', t.title],
                ['ᴀʀᴛɪs', t.artist || '-'],
                ['ᴅᴜʀᴀsɪ', t.duration || '-'],
                ['ʀᴇǫᴜᴇsᴛ', `@${m.sender.split('@')[0]}`],
                ['ᴋᴏɴᴛʀᴏʟ', `*${prefix}callpause*  •  *${prefix}callskip*  •  *${prefix}callqueue*  •  *${prefix}callleave*`]
            ]), { mentions: [m.sender] });
        } catch (err) {
            await reactMsg(conn, m, '❌');
            return reply(formatErrorBox('ɢᴀɢᴀʟ ᴍᴇᴍᴜᴛᴀʀ ʟᴀɢᴜ', err));
        } finally {
            activePlayLocks.delete(groupJid);
        }
    }

    if (['callplaylist', 'callpl', 'playlistcall', 'listplaylist', 'playlists'].includes(cmd)) {
        const sub = (args[0] || '').toLowerCase();
        const playlists = callMusicManager.getPlaylists(groupJid);
        const playlistMeta = callMusicManager.getPlaylistMeta(groupJid);
        const stNow = callMusicManager.getStatus(conn, groupJid);

        if (!sub || sub === 'lists' || sub === 'all') {
            const names = Object.keys(playlists);
            if (!names.length) {
                return reply(formatCallBox('ᴘʟᴀʏʟɪsᴛ ɢʀᴜᴘ ᴋᴏsᴏɴɢ', [
                    ['sᴛᴀᴛᴜs', 'ʙᴇʟᴜᴍ ᴀᴅᴀ ᴘʟᴀʏʟɪsᴛ ᴛᴇʀsɪᴍᴘᴀɴ ᴅɪ ɢʀᴜᴘ ɪɴɪ'],
                    ['ʙᴜᴀᴛ', `*${prefix}callplaylist create <nama>*  _(Admin/Owner)_`],
                    ['ᴛᴀᴍʙᴀʜ', `*${prefix}callplaylist add <nama> <judul/link YT>*`],
                    ['ᴘᴜᴛᴀʀ', `*${prefix}callplaylist play <nama> [nomor]*`]
                ]));
            }
            const mentionSet = new Set();
            const showFullPreview = names.length <= 5;
            const rows = [
                ['ᴛᴏᴛᴀʟ', `${names.length} playlist`],
                ['ᴀᴜᴛᴏ-ʟᴏᴏᴘ', stNow.autoLoop ? '✅ *ᴀᴋᴛɪғ*' : '❌ *ɴᴏɴᴀᴋᴛɪғ*']
            ];
            for (let i = 0; i < names.length; i++) {
                const n = names[i];
                const list = Array.isArray(playlists[n]) ? playlists[n] : [];
                const meta = playlistMeta[n] || {};
                const ownerJid = meta.updatedBy || meta.createdBy || list.find((t) => t.addedBy)?.addedBy || '';
                const ownerRole = meta.updatedByRole || meta.createdByRole || list.find((t) => t.addedByRole)?.addedByRole || 'Admin/Owner Grup';
                if (ownerJid) mentionSet.add(ownerJid);
                const byText = ownerJid ? `@${ownerJid.split('@')[0]} (${ownerRole})` : ownerRole;
                const activeBadge = stNow.activePlaylist === n ? ' 🔊 [AKTIF]' : '';
                rows.push([`${i + 1}. ${n}`, `*${list.length} lagu*${activeBadge} • oleh ${byText}`]);
                if (showFullPreview && list.length > 0) {
                    const previewCount = names.length <= 3 ? 5 : 3;
                    list.slice(0, previewCount).forEach((t, idx) => {
                        const isPlaying = stNow.current && (stNow.current.id === t.id || stNow.current.title === t.title);
                        rows.push(`${isPlaying ? '▶️' : `${idx + 1}.`} ${t.title} (${t.duration || '-'})`);
                    });
                    if (list.length > previewCount) {
                        rows.push(`_...dan ${list.length - previewCount} lagu lainnya_`);
                    }
                }
            }
            const footerBox = formatCallBox('ᴘᴇʀɪɴᴛᴀʜ ᴄᴇᴘᴀᴛ ᴘʟᴀʏʟɪsᴛ', [
                ['ʟɪʜᴀᴛ ɪsɪ', `*${prefix}callplaylist list <nama>*`],
                ['ᴘᴜᴛᴀʀ', `*${prefix}callplaylist play <nama> [nomor]*`],
                ['ʟᴏᴍᴘᴀᴛ ʟᴀɢᴜ', `*${prefix}callskip <nomor|judul>*`],
                ['ᴛᴀᴍʙᴀʜ ʟᴀɢᴜ', `*${prefix}callplaylist add <nama> <judul/link>*  _(Admin/Owner)_`]
            ]);
            return reply(formatCallBox('ᴅᴀғᴛᴀʀ ᴘʟᴀʏʟɪsᴛ ɢʀᴜᴘ', rows, footerBox), { mentions: Array.from(mentionSet) });
        }

        if (sub === 'create' || sub === 'buat') {
            if (!isAdminOrOwner) {
                return reply(formatCallBox('ᴀᴋsᴇs ᴅɪᴛᴏʟᴀᴋ', [
                    ['sᴛᴀᴛᴜs', '*ᴋʜᴜsᴜs ᴀᴅᴍɪɴ ɢʀᴜᴘ / ᴏᴡɴᴇʀ*'],
                    ['ɪɴғᴏ', 'ʜᴀɴʏᴀ *Owner* ᴀᴛᴀᴜ *Admin Grup* ʏᴀɴɢ ᴅᴀᴘᴀᴛ ᴍᴇᴍʙᴜᴀᴛ ᴘʟᴀʏʟɪsᴛ ɢʀᴜᴘ']
                ]));
            }
            const rawCreate = args.slice(1).join(' ').trim();
            if (!rawCreate) {
                return reply(formatCallBox('ғᴏʀᴍᴀᴛ ʙᴜᴀᴛ ᴘʟᴀʏʟɪsᴛ', [
                    ['ᴄᴏɴᴛᴏʜ 1', `*${prefix}callplaylist create santuy*`],
                    ['ᴄᴏɴᴛᴏʜ 2', `*${prefix}callplaylist create santuy | satu bulan bernadya*`]
                ]));
            }
            const pipeIdx = rawCreate.indexOf('|');
            if (pipeIdx > 0) {
                const plName = rawCreate.slice(0, pipeIdx).trim();
                const songQuery = rawCreate.slice(pipeIdx + 1).trim();
                const key = callMusicManager.createPlaylist(groupJid, plName, actorInfo);
                if (!songQuery) {
                    return reply(formatCallBox('ᴘʟᴀʏʟɪsᴛ ᴅɪʙᴜᴀᴛ', [
                        ['ɴᴀᴍᴀ', `*${key}*`],
                        ['ᴏʟᴇʜ', `*${actorInfo.role}*`],
                        ['ᴛᴀᴍʙᴀʜ ʟᴀɢᴜ', `*${prefix}callplaylist add ${key} <judul/link>*`]
                    ]));
                }
                args.splice(0, args.length, 'add', key, songQuery);
            } else {
                const key = callMusicManager.createPlaylist(groupJid, rawCreate, actorInfo);
                return reply(formatCallBox('ᴘʟᴀʏʟɪsᴛ ᴅɪʙᴜᴀᴛ', [
                    ['ɴᴀᴍᴀ', `*${key}*`],
                    ['ᴏʟᴇʜ', `*${actorInfo.role}*`],
                    ['ᴛᴀᴍʙᴀʜ ʟᴀɢᴜ', `*${prefix}callplaylist add ${key} <judul/link>*`]
                ]));
            }
        }

        const effectiveSub = (args[0] || '').toLowerCase();
        const isKnownSub = ['lists', 'all', 'create', 'buat', 'add', 'tambah', '+', 'list', 'isi', 'show', 'del', 'remove', 'hapus', 'clear', 'delete', 'play', 'putar'].includes(effectiveSub);

        let addName = null;
        let addQuery = '';
        let skipAutoPlay = false;

        if (effectiveSub === 'add' || effectiveSub === 'tambah' || effectiveSub === '+') {
            addName = args[1];
            addQuery = args.slice(2).join(' ').trim();
            if (!addQuery && m.quoted?.text) addQuery = String(m.quoted.text).trim();
        } else if (!isKnownSub && effectiveSub) {
            if (args.length >= 2) {
                if (playlists[effectiveSub] && /^\d+$/.test(args[1])) {
                    args.splice(0, args.length, 'play', effectiveSub, args[1]);
                } else {
                    addName = args[0];
                    addQuery = args.slice(1).join(' ').trim();
                }
            } else if (playlists[effectiveSub]) {
                args.splice(0, args.length, 'play', effectiveSub);
            }
        }

        if (addName !== null) {
            if (!isAdminOrOwner) {
                return reply(formatCallBox('ᴀᴋsᴇs ᴅɪᴛᴏʟᴀᴋ', [
                    ['sᴛᴀᴛᴜs', '*ᴋʜᴜsᴜs ᴀᴅᴍɪɴ ɢʀᴜᴘ / ᴏᴡɴᴇʀ*'],
                    ['ɪɴғᴏ', 'ʜᴀɴʏᴀ *Owner* ᴀᴛᴀᴜ *Admin Grup* ʏᴀɴɢ ᴅᴀᴘᴀᴛ ᴍᴇɴᴀᴍʙᴀʜ ʟᴀɢᴜ ᴋᴇ ᴘʟᴀʏʟɪsᴛ'],
                    ['ᴀʟᴛᴇʀɴᴀᴛɪғ', `ᴘᴜᴛᴀʀ ʟᴀɢᴜ ʟᴀɴɢsᴜɴɢ ᴅᴇɴɢᴀɴ *${prefix}callplay <judul>*`]
                ]));
            }
            if (/\s--noplay$/i.test(addQuery)) {
                skipAutoPlay = true;
                addQuery = addQuery.replace(/\s--noplay$/i, '').trim();
            }
            if (!addName || !addQuery) {
                return reply(formatCallBox('ғᴏʀᴍᴀᴛ ᴛᴀᴍʙᴀʜ ᴘʟᴀʏʟɪsᴛ', [
                    ['ᴄᴏɴᴛᴏʜ 1', `*${prefix}callplaylist add santuy bernadya satu bulan*`],
                    ['ᴄᴏɴᴛᴏʜ 2', `*${prefix}callplaylist santuy komang; sial*`],
                    ['ᴏᴘsɪ', 'ᴛᴀᴍʙᴀʜᴋᴀɴ *--noplay* ᴅɪ ᴀᴋʜɪʀ ᴊɪᴋᴀ ᴛɪᴅᴀᴋ ɪɴɢɪɴ ʟᴀɴɢsᴜɴɢ ᴍᴇᴍᴜᴛᴀʀ']
                ]));
            }
            await reactMsg(conn, m, '⏳');
            try {
                const isSingleLink = /^https?:\/\/\S+$/i.test(addQuery);
                const queries = isSingleLink
                    ? [addQuery]
                    : addQuery.split(/[;\n]+/).map((s) => s.trim()).filter(Boolean);
                const allTracks = [];
                for (const qItem of queries.slice(0, 15)) {
                    const { tracks } = await resolveTracks(qItem, m.sender);
                    allTracks.push(...tracks);
                }
                if (!allTracks.length) {
                    throw new Error(`Lagu "${addQuery}" tidak ditemukan`);
                }
                const { key, total, addedTracks } = callMusicManager.addToPlaylist(groupJid, addName, allTracks, actorInfo);
                const savedRows = addedTracks.slice(0, 5).map((t, i) => `${i + 1}. *${t.title}* (${t.duration || '-'})`);
                if (addedTracks.length > 5) savedRows.push(`_...dan ${addedTracks.length - 5} lagu lainnya_`);

                if (skipAutoPlay) {
                    await reactMsg(conn, m, '✅');
                    return reply(formatCallBox('ᴘʟᴀʏʟɪsᴛ ᴅɪᴘᴇʀʙᴀʀᴜɪ', [
                        ['ᴘʟᴀʏʟɪsᴛ', `*${key.toUpperCase()}* (${total} lagu)`],
                        ['ᴅɪᴛᴀᴍʙᴀʜ', `${addedTracks.length} lagu oleh *${actorInfo.role}*`],
                        ...savedRows
                    ]));
                }

                const busy = callMusicManager.getActiveGroupSession(groupJid, bridge);
                if (busy) {
                    await reactMsg(conn, m, '✅');
                    return reply(formatCallBox('ᴘʟᴀʏʟɪsᴛ ᴅɪsɪᴍᴘᴀɴ', [
                        ['ᴘʟᴀʏʟɪsᴛ', `*${key.toUpperCase()}* (${total} lagu)`],
                        ['ᴅɪᴛᴀᴍʙᴀʜ', `${addedTracks.length} lagu oleh *${actorInfo.role}*`],
                        ...savedRows,
                        ['ɪɴғᴏ ᴄᴀʟʟ', 'ᴛɪᴅᴀᴋ ᴏᴛᴏᴍᴀᴛɪs ᴍᴇᴍᴜᴛᴀʀ ᴋᴀʀᴇɴᴀ sᴇssɪᴏɴ ᴄᴀʟʟ ᴀᴋᴛɪғ ᴅɪ ɢʀᴜᴘ ʟᴀɪɴ']
                    ]));
                }

                try {
                    const cloned = addedTracks.map((t, idx) => ({ ...t, requestedBy: m.sender, playlistName: key, _announceOnStart: idx > 0 }));
                    const playRes = await callMusicManager.playTracks(conn, groupJid, cloned, {
                        autoStartCall: true,
                        isPlaylist: true,
                        playlistName: key
                    });
                    await reactMsg(conn, m, '🎶');
                    const statusLine = playRes.action === 'queued_waiting_vc'
                        ? `Masuk antrean (#${playRes.queueLength}): *${playRes.track.title}* — Buka *Voice Chat* di header grup`
                        : playRes.action === 'queued'
                            ? `Ditambahkan ke antrean (#${playRes.queueLength}): *${playRes.track.title}*`
                            : playRes.action === 'queued_lobby'
                                ? `Voice Chat dibuka! Memutar *${playRes.track.title}* saat peserta masuk`
                                : `Otomatis memutar sekarang: *${playRes.track.title}*`;
                    return reply(formatCallBox('ᴘʟᴀʏʟɪsᴛ ᴅɪᴘᴇʀʙᴀʀᴜɪ', [
                        ['ᴘʟᴀʏʟɪsᴛ', `*${key.toUpperCase()}* (${total} lagu)`],
                        ['sᴛᴀᴛᴜs', statusLine],
                        ...savedRows
                    ]));
                } catch (playErr) {
                    await reactMsg(conn, m, '✅');
                    return reply(formatCallBox('ᴘʟᴀʏʟɪsᴛ ᴅɪᴘᴇʀʙᴀʀᴜɪ', [
                        ['ᴘʟᴀʏʟɪsᴛ', `*${key.toUpperCase()}* (${total} lagu)`],
                        ['ᴅɪᴛᴀᴍʙᴀʜ', `${addedTracks.length} lagu`],
                        ...savedRows,
                        ['ᴄᴀᴛᴀᴛᴀɴ', `${playErr?.message || playErr} — Ketik *${prefix}callplaylist play ${key}* setelah Voice Chat aktif.`]
                    ]));
                }
            } catch (err) {
                await reactMsg(conn, m, '❌');
                return reply(formatErrorBox('ɢᴀɢᴀʟ ᴍᴇɴᴀᴍʙᴀʜ ᴘʟᴀʏʟɪsᴛ', err));
            }
        }

        const effectiveAction = (args[0] || '').toLowerCase();

        if (effectiveAction === 'list' || effectiveAction === 'isi' || effectiveAction === 'show') {
            const name = args.slice(1).join(' ').trim().toLowerCase();
            if (!name || !playlists[name]) {
                return reply(formatCallBox('ᴘʟᴀʏʟɪsᴛ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ', [
                    ['ɴᴀᴍᴀ', name || '-'],
                    ['ɪɴғᴏ', `ʟɪʜᴀᴛ ᴅᴀғᴛᴀʀ ᴘʟᴀʏʟɪsᴛ: *${prefix}callplaylist*`]
                ]));
            }
            const list = playlists[name];
            if (!list.length) {
                return reply(formatCallBox(`ᴘʟᴀʏʟɪsᴛ ${name}`, [
                    ['sᴛᴀᴛᴜs', 'ᴘʟᴀʏʟɪsᴛ ɪɴɪ ᴍᴀsɪʜ ᴋᴏsᴏɴɢ'],
                    ['ᴛᴀᴍʙᴀʜ', `*${prefix}callplaylist add ${name} <judul/link>*`]
                ]));
            }
            const meta = playlistMeta[name] || {};
            const mentionSet = new Set();
            const ownerJid = meta.updatedBy || meta.createdBy || '';
            if (ownerJid) mentionSet.add(ownerJid);
            const lines = list.map((t, i) => {
                const isPlaying = stNow.current && (stNow.current.id === t.id || stNow.current.title === t.title);
                if (t.addedBy) mentionSet.add(t.addedBy);
                const adder = t.addedBy ? ` — _oleh @${t.addedBy.split('@')[0]}_` : '';
                return `${isPlaying ? '▶️' : `*${i + 1}.*`} *${t.title}* (${t.duration || '-'})${adder}`;
            });
            const headerOwner = ownerJid ? `@${ownerJid.split('@')[0]} (${meta.updatedByRole || meta.createdByRole || 'Admin/Owner'})` : 'Owner / Admin Grup';
            const footerBox = formatCallBox('ᴋᴏɴᴛʀᴏʟ ᴘʟᴀʏʟɪsᴛ', [
                ['ᴘᴜᴛᴀʀ ᴀᴡᴀʟ', `*${prefix}callplaylist play ${name}*`],
                ['ᴘᴜᴛᴀʀ ᴋᴇ-ɴ', `*${prefix}callplaylist play ${name} <nomor>*`],
                ['sᴋɪᴘ ʟᴀɢᴜ', `*${prefix}callskip <nomor|judul>*`]
            ]);
            return reply(formatCallBox(`ᴘʟᴀʏʟɪsᴛ ${name}`, [
                ['ᴛᴏᴛᴀʟ', `${list.length} lagu`],
                ['ᴅɪᴋᴇʟᴏʟᴀ', headerOwner],
                ...lines
            ], footerBox), { mentions: Array.from(mentionSet) });
        }

        if (effectiveAction === 'del' || effectiveAction === 'remove' || effectiveAction === 'hapus') {
            if (!isAdminOrOwner) {
                return reply(formatCallBox('ᴀᴋsᴇs ᴅɪᴛᴏʟᴀᴋ', [
                    ['sᴛᴀᴛᴜs', '*ᴋʜᴜsᴜs ᴀᴅᴍɪɴ ɢʀᴜᴘ / ᴏᴡɴᴇʀ*'],
                    ['ɪɴғᴏ', 'ʜᴀɴʏᴀ *Owner* ᴀᴛᴀᴜ *Admin Grup* ʏᴀɴɢ ᴅᴀᴘᴀᴛ ᴍᴇɴɢʜᴀᴘᴜs ʟᴀɢᴜ ᴘʟᴀʏʟɪsᴛ']
                ]));
            }
            const name = args[1];
            const idx = args[2];
            if (!name || !idx) {
                return reply(formatCallBox('ғᴏʀᴍᴀᴛ ʜᴀᴘᴜs ʟᴀɢᴜ', [
                    ['ᴄᴏɴᴛᴏʜ', `*${prefix}callplaylist del santuy 1*`]
                ]));
            }
            try {
                const removed = callMusicManager.removeFromPlaylist(groupJid, name, idx);
                return reply(formatCallBox('ʟᴀɢᴜ ᴘʟᴀʏʟɪsᴛ ᴅɪʜᴀᴘᴜs', [
                    ['ᴘʟᴀʏʟɪsᴛ', name],
                    ['ᴅɪʜᴀᴘᴜs', `*${removed.title}*`]
                ]));
            } catch (err) {
                return reply(formatErrorBox('ɢᴀɢᴀʟ ᴍᴇɴɢʜᴀᴘᴜs ʟᴀɢᴜ', err));
            }
        }

        if (effectiveAction === 'clear') {
            if (!isAdminOrOwner) {
                return reply(formatCallBox('ᴀᴋsᴇs ᴅɪᴛᴏʟᴀᴋ', [
                    ['sᴛᴀᴛᴜs', '*ᴋʜᴜsᴜs ᴀᴅᴍɪɴ ɢʀᴜᴘ / ᴏᴡɴᴇʀ*'],
                    ['ɪɴғᴏ', 'ʜᴀɴʏᴀ *Owner* ᴀᴛᴀᴜ *Admin Grup* ʏᴀɴɢ ᴅᴀᴘᴀᴛ ᴍᴇɴɢᴏsᴏɴɢᴋᴀɴ ᴘʟᴀʏʟɪsᴛ']
                ]));
            }
            const name = args.slice(1).join(' ').trim();
            if (!name) {
                return reply(formatCallBox('ғᴏʀᴍᴀᴛ ᴋᴏsᴏɴɢᴋᴀɴ ᴘʟᴀʏʟɪsᴛ', [
                    ['ᴄᴏɴᴛᴏʜ', `*${prefix}callplaylist clear santuy*`]
                ]));
            }
            try {
                const count = callMusicManager.clearPlaylist(groupJid, name);
                return reply(formatCallBox('ᴘʟᴀʏʟɪsᴛ ᴅɪᴋᴏsᴏɴɢᴋᴀɴ', [
                    ['ᴘʟᴀʏʟɪsᴛ', name],
                    ['ᴅɪʜᴀᴘᴜs', `${count} lagu`]
                ]));
            } catch (err) {
                return reply(formatErrorBox('ɢᴀɢᴀʟ ᴍᴇɴɢᴏsᴏɴɢᴋᴀɴ ᴘʟᴀʏʟɪsᴛ', err));
            }
        }

        if (effectiveAction === 'delete') {
            if (!isAdminOrOwner) {
                return reply(formatCallBox('ᴀᴋsᴇs ᴅɪᴛᴏʟᴀᴋ', [
                    ['sᴛᴀᴛᴜs', '*ᴋʜᴜsᴜs ᴀᴅᴍɪɴ ɢʀᴜᴘ / ᴏᴡɴᴇʀ*'],
                    ['ɪɴғᴏ', 'ʜᴀɴʏᴀ *Owner* ᴀᴛᴀᴜ *Admin Grup* ʏᴀɴɢ ᴅᴀᴘᴀᴛ ᴍᴇɴɢʜᴀᴘᴜs ᴘʟᴀʏʟɪsᴛ']
                ]));
            }
            const name = args.slice(1).join(' ').trim();
            if (!name) {
                return reply(formatCallBox('ғᴏʀᴍᴀᴛ ʜᴀᴘᴜs ᴘʟᴀʏʟɪsᴛ', [
                    ['ᴄᴏɴᴛᴏʜ', `*${prefix}callplaylist delete santuy*`]
                ]));
            }
            const ok = callMusicManager.deletePlaylist(groupJid, name);
            return reply(formatCallBox(ok ? 'ᴘʟᴀʏʟɪsᴛ ᴅɪʜᴀᴘᴜs' : 'ᴘʟᴀʏʟɪsᴛ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ', [
                ['ᴘʟᴀʏʟɪsᴛ', name],
                ['sᴛᴀᴛᴜs', ok ? '🗑️ *ʙᴇʀʜᴀsɪʟ ᴅɪʜᴀᴘᴜs*' : '❌ *ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ*']
            ]));
        }

        if (effectiveAction === 'play' || effectiveAction === 'putar') {
            const name = (args[1] || '').trim().toLowerCase();
            const startTarget = args.slice(2).join(' ').trim();
            if (!name) {
                return reply(formatCallBox('ғᴏʀᴍᴀᴛ ᴘᴜᴛᴀʀ ᴘʟᴀʏʟɪsᴛ', [
                    ['ᴄᴏɴᴛᴏʜ', `*${prefix}callplaylist play <nama> [nomor|judul]*`]
                ]));
            }
            const busy = callMusicManager.getActiveGroupSession(groupJid, bridge);
            if (busy) {
                return reply(formatBusySessionMessage(busy));
            }
            if (activePlayLocks.has(groupJid)) {
                return reply(formatCallBox('ᴍᴇᴍᴘʀᴏsᴇs', [
                    ['sᴛᴀᴛᴜs', '⏳ *ᴍᴀsɪʜ ᴍᴇᴍᴘʀᴏsᴇs ᴘᴇʀᴍɪɴᴛᴀᴀɴ sᴇʙᴇʟᴜᴍɴʏᴀ*'],
                    ['ɪɴғᴏ', 'ᴍᴏʜᴏɴ ᴛᴜɴɢɢᴜ sᴇʙᴇɴᴛᴀʀ...']
                ]));
            }
            activePlayLocks.add(groupJid);
            await reactMsg(conn, m, '🎵');
            try {
                const result = await callMusicManager.playPlaylist(conn, groupJid, name, {
                    autoStartCall: true,
                    startTarget: startTarget || undefined,
                    requestedBy: m.sender
                });
                await reactMsg(conn, m, '✅');
                const loopTag = result.loop === 'queue' ? '🔁 Auto-Loop Playlist: *AKTIF*' : `🔁 Loop: *${result.loop}*`;
                const statusLine = result.action === 'queued_waiting_vc'
                    ? `Menunggu *Voice Chat Grup* aktif (mulai di header grup, bot auto-join)`
                    : result.action === 'queued'
                        ? `Ditambahkan ke antrean`
                        : result.action === 'queued_lobby'
                            ? `Voice Chat dibuka, memutar *${result.track.title}* saat peserta masuk`
                            : `Memutar: *${result.track.title}*`;
                return reply(formatCallBox('ᴘʟᴀʏʟɪsᴛ ᴅɪᴘᴜᴛᴀʀ', [
                    ['ᴘʟᴀʏʟɪsᴛ', `*${result.playlistKey.toUpperCase()}* (${result.totalTracks} lagu)`],
                    ['ᴍᴜʟᴀɪ ᴅᴀʀɪ', `*#${result.startIndex}* — ${result.track.title}`],
                    ['ʟᴏᴏᴘ', loopTag],
                    ['sᴛᴀᴛᴜs', statusLine]
                ]));
            } catch (err) {
                await reactMsg(conn, m, '❌');
                return reply(formatErrorBox('ɢᴀɢᴀʟ ᴍᴇᴍᴜᴛᴀʀ ᴘʟᴀʏʟɪsᴛ', err));
            } finally {
                activePlayLocks.delete(groupJid);
            }
        }

        return reply(formatCallBox('sᴜʙᴄᴏᴍᴍᴀɴᴅ ᴛɪᴅᴀᴋ ᴅɪᴋᴇɴᴀʟ', [
            ['ɪɴғᴏ', `ᴋᴇᴛɪᴋ *${prefix}callplaylist* ᴜɴᴛᴜᴋ ᴍᴇʟɪʜᴀᴛ ᴅᴀғᴛᴀʀ & ᴘᴀɴᴅᴜᴀɴ`]
        ]));
    }

    if (cmd === 'callpause') {
        const ok = callMusicManager.pause(groupJid);
        return reply(formatCallBox(ok ? 'ᴍᴜsɪᴋ ᴅɪᴊᴇᴅᴀ' : 'ɪɴғᴏ ᴘᴇᴍᴜᴛᴀʀᴀɴ', [
            ['sᴛᴀᴛᴜs', ok ? '⏸️ *ᴅɪᴊᴇᴅᴀ*' : 'ℹ️ *ᴛɪᴅᴀᴋ ᴀᴅᴀ ʟᴀɢᴜ ʏᴀɴɢ ᴅɪᴘᴜᴛᴀʀ*'],
            ['ʟᴀɴᴊᴜᴛᴋᴀɴ', ok ? `ᴋᴇᴛɪᴋ *${prefix}callresume*` : `ᴋᴇᴛɪᴋ *${prefix}callplay <judul>*`]
        ]));
    }

    if (cmd === 'callresume') {
        const ok = callMusicManager.resume(groupJid);
        return reply(formatCallBox(ok ? 'ᴍᴜsɪᴋ ᴅɪʟᴀɴᴊᴜᴛᴋᴀɴ' : 'ɪɴғᴏ ᴘᴇᴍᴜᴛᴀʀᴀɴ', [
            ['sᴛᴀᴛᴜs', ok ? '▶️ *ᴍᴇᴍᴜᴛᴀʀ ᴋᴇᴍʙᴀʟɪ*' : 'ℹ️ *ᴛɪᴅᴀᴋ ᴀᴅᴀ ʟᴀɢᴜ ʏᴀɴɢ ᴅɪᴊᴇᴅᴀ*']
        ]));
    }

    if (['callskip', 'callnext', 'skipcall', 'scall', 'nextcall', 'calljump', 'jumpcall'].includes(cmd)) {
        const target = args.join(' ').trim();
        if ((cmd === 'calljump' || cmd === 'jumpcall') && !target) {
            return reply(formatCallBox('ғᴏʀᴍᴀᴛ ʟᴏᴍᴘᴀᴛ ʟᴀɢᴜ', [
                ['ᴄᴏɴᴛᴏʜ 1', `*${prefix}${cmd} 3*`],
                ['ᴄᴏɴᴛᴏʜ 2', `*${prefix}${cmd} <judul lagu>*`]
            ]));
        }
        try {
            const res = await callMusicManager.skip(groupJid, target || null);
            if (!res) {
                return reply(formatCallBox('ɪɴғᴏ ᴀɴᴛʀᴇᴀɴ', [
                    ['sᴛᴀᴛᴜs', 'ℹ️ *ᴛɪᴅᴀᴋ ᴀᴅᴀ ʟᴀɢᴜ ʏᴀɴɢ sᴇᴅᴀɴɢ ᴅɪᴘᴜᴛᴀʀ*']
                ]));
            }
            const jumpedInfo = res.jumpedCount > 1 ? ` (lompat ${res.jumpedCount} lagu)` : '';
            return reply(formatCallBox('ʟᴀɢᴜ ᴅɪʟᴇᴡᴀᴛɪ', [
                ['ᴅɪʟᴇᴡᴀᴛɪ', `*${res.skipped.title}*${jumpedInfo}`],
                ['ʙᴇʀɪᴋᴜᴛɴʏᴀ', res.next ? `🎶 *${res.next.title}*` : '_Antrean kosong_']
            ]));
        } catch (err) {
            return reply(formatErrorBox('ɢᴀɢᴀʟ ᴍᴇʟᴇᴡᴀᴛɪ ʟᴀɢᴜ', err));
        }
    }

    if (['callprev', 'prevcall', 'callback'].includes(cmd)) {
        const prev = await callMusicManager.previous(groupJid);
        return reply(formatCallBox(prev ? 'ʟᴀɢᴜ sᴇʙᴇʟᴜᴍɴʏᴀ' : 'ɪɴғᴏ ʀɪᴡᴀʏᴀᴛ', [
            ['sᴛᴀᴛᴜs', prev ? `⏮️ Memutar: *${prev.title}*` : 'ℹ️ *ʙᴇʟᴜᴍ ᴀᴅᴀ ʀɪᴡᴀʏᴀᴛ ʟᴀɢᴜ sᴇʙᴇʟᴜᴍɴʏᴀ*']
        ]));
    }

    if (cmd === 'callstop') {
        const stopped = callMusicManager.stop(groupJid);
        return reply(formatCallBox(stopped ? 'ᴍᴜsɪᴋ ᴅɪʜᴇɴᴛɪᴋᴀɴ' : 'ɪɴғᴏ ᴘᴇᴍᴜᴛᴀʀᴀɴ', [
            ['sᴛᴀᴛᴜs', stopped ? '⏹️ *ᴍᴜsɪᴋ ᴅɪʜᴇɴᴛɪᴋᴀɴ & ᴀɴᴛʀᴇᴀɴ ᴅɪᴋᴏsᴏɴɢᴋᴀɴ*' : 'ℹ️ *ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴍᴜsɪᴋ ʏᴀɴɢ ʙᴇʀᴊᴀʟᴀɴ*'],
            ['ᴄᴀᴛᴀᴛᴀɴ', stopped ? `Bot masih berada di call grup. Ketik *${prefix}callleave* untuk keluar & melepas session.` : `Ketik *${prefix}callplay <judul>* untuk memutar lagu.`]
        ]));
    }

    if (cmd === 'callclear' || cmd === 'clearcall') {
        const count = callMusicManager.clearQueue(groupJid);
        return reply(formatCallBox('ᴀɴᴛʀᴇᴀɴ ᴅɪʙᴇʀsɪʜᴋᴀɴ', [
            ['sᴛᴀᴛᴜs', count ? `🧹 *ᴍᴇɴɢʜᴀᴘᴜs ${count} ʟᴀɢᴜ ᴅᴀʀɪ ᴀɴᴛʀᴇᴀɴ*` : 'ℹ️ *ᴀɴᴛʀᴇᴀɴ sᴜᴅᴀʜ ᴋᴏsᴏɴɢ*']
        ]));
    }

    if (cmd === 'callmove' || cmd === 'movecall') {
        const moved = callMusicManager.moveInQueue(groupJid, args[0], args[1]);
        return reply(formatCallBox(moved ? 'ᴀɴᴛʀᴇᴀɴ ᴅɪᴘɪɴᴅᴀʜᴋᴀɴ' : 'ғᴏʀᴍᴀᴛ sᴀʟᴀʜ', [
            ['sᴛᴀᴛᴜs', moved ? `↕️ Memindahkan *${moved.title}* ke posisi *#${args[1]}*` : '❌ *ɴᴏᴍᴏʀ ᴀɴᴛʀᴇᴀɴ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ*'],
            moved ? null : ['ᴄᴏɴᴛᴏʜ', `*${prefix}callmove 3 1*`]
        ]));
    }

    if (['callqueue', 'callq', 'callnp', 'queuecall', 'listcall', 'antreancall', 'statuscall', 'npcall', 'nowplayingcall'].includes(cmd)) {
        const st = callMusicManager.getStatus(conn, groupJid);
        const busyOther = callMusicManager.getActiveGroupSession(groupJid, bridge);
        if (!st.current && !st.queue.length) {
            return reply(formatCallBox('ᴀɴᴛʀᴇᴀɴ ᴍᴜsɪᴋ ᴋᴏsᴏɴɢ', [
                ['sᴛᴀᴛᴜs ᴄᴀʟʟ', st.inCall ? '🟢 *ᴛᴇʀʜᴜʙᴜɴɢ ᴅɪ ɢʀᴜᴘ*' : '⚪ *ʙᴇʟᴜᴍ ᴊᴏɪɴ*'],
                ['ɢʀᴜᴘ ʟᴀɪɴ', busyOther ? '🔴 *sᴇsɪ ᴄᴀʟʟ ᴀᴋᴛɪғ ᴅɪ ɢʀᴜᴘ ʟᴀɪɴ*' : '🟢 *ᴛᴇʀsᴇᴅɪᴀ*'],
                ['ᴀᴜᴛᴏ-ᴊᴏɪɴ', `${st.autoJoin ? '✅ Aktif' : '❌ Nonaktif'}  |  Auto-Loop: ${st.autoLoop ? '✅ Aktif' : '❌ Nonaktif'}`],
                ['ᴇǫ ᴘʀᴏғɪʟᴇ', `*${st.eqLabel}*`],
                ['ᴘᴜᴛᴀʀ ʟᴀɢᴜ', `*${prefix}callplay <judul>*  |  *${prefix}callplaylist*`]
            ]));
        }
        const bar = st.current ? renderProgressBar(st.elapsedSec, st.current.seconds) : '';
        const queueRows = st.queue.slice(0, 15).map((t, i) => `${i + 1}. *${t.title}* (${t.duration || '-'})`);
        if (st.queue.length > 15) queueRows.push(`_...dan ${st.queue.length - 15} lagu lainnya_`);

        const npRows = [
            st.activePlaylist ? ['ᴘʟᴀʏʟɪsᴛ', `*${st.activePlaylist.toUpperCase()}*`] : null,
            ['ᴊᴜᴅᴜʟ', st.current ? `*${st.current.title}*` : '_Tidak ada_'],
            st.current ? ['ᴀʀᴛɪs', st.current.artist || '-'] : null,
            st.current ? ['ᴘʀᴏɢʀᴇss', bar] : null,
            st.current ? ['sᴛᴀᴛᴜs', `${st.paused ? '⏸️ Dijeda' : '▶️ Memutar'}  |  Vol: ${st.volume}%  |  Loop: ${st.loop}`] : null,
            st.current ? ['ᴇǫ & ʟᴏᴏᴘ', `*${st.eqLabel}*  |  Auto-Loop: ${st.autoLoop ? '✅' : '❌'}`] : null
        ];

        const isNpOnly = (cmd === 'callnp' || cmd === 'npcall' || cmd === 'nowplayingcall');
        const queueBox = isNpOnly
            ? ''
            : formatCallBox(`ᴀɴᴛʀᴇᴀɴ (${st.queue.length} ʟᴀɢᴜ)`, [
                ...(queueRows.length ? queueRows : ['_Antrean kosong_']),
                st.queue.length ? ['sᴋɪᴘ ᴄᴇᴘᴀᴛ', `*${prefix}callskip <nomor|judul>*`] : null
            ]);

        return reply(formatCallBox('ɴᴏᴡ ᴘʟᴀʏɪɴɢ ᴄᴀʟʟ', npRows, queueBox));
    }

    if (['callloop', 'loopcall', 'repeatcall', 'callautoloop', 'autoloop'].includes(cmd)) {
        const st = callMusicManager.getStatus(conn, groupJid);
        const subArg = (args[0] || '').toLowerCase();

        if (cmd === 'callautoloop' || cmd === 'autoloop' || subArg === 'auto') {
            const valArg = (cmd === 'callautoloop' || cmd === 'autoloop') ? subArg : (args[1] || '').toLowerCase();
            const nextAuto = valArg === 'on' ? true : valArg === 'off' ? false : !st.autoLoop;
            callMusicManager.setAutoLoop(groupJid, nextAuto);
            return reply(formatCallBox('ᴀᴜᴛᴏ-ʟᴏᴏᴘ ᴘʟᴀʏʟɪsᴛ', [
                ['sᴛᴀᴛᴜs', nextAuto ? '✅ *ᴀᴋᴛɪғ*' : '❌ *ɴᴏɴᴀᴋᴛɪғ*'],
                ['ɪɴғᴏ', nextAuto
                    ? 'Playlist akan otomatis mengulang seluruh daftar lagu secara berurutan.'
                    : `Auto-Loop dimatikan. Gunakan *${prefix}callloop queue* untuk mengulang manual.`]
            ]));
        }

        let mode = subArg;
        if (mode === 'playlist' || mode === 'all' || mode === 'on') mode = 'queue';
        if (mode === 'song' || mode === 'one' || mode === 'single') mode = 'track';
        if (!['off', 'track', 'queue'].includes(mode)) {
            const order = ['off', 'track', 'queue'];
            mode = order[(order.indexOf(st.loop) + 1) % order.length];
        }
        callMusicManager.setLoop(groupJid, mode);
        const label = mode === 'track' ? '🔂 Loop Lagu Ini' : mode === 'queue' ? '🔁 Loop Semua Playlist / Antrean' : '➡️ Loop Mati';
        return reply(formatCallBox('ᴍᴏᴅᴇ ʟᴏᴏᴘ ᴄᴀʟʟ', [
            ['ᴍᴏᴅᴇ', `*${label}*`]
        ]));
    }

    if (['calleq', 'eqcall', 'callbass', 'basscall'].includes(cmd)) {
        const st = callMusicManager.getStatus(conn, groupJid);
        const targetPreset = (cmd === 'callbass' || cmd === 'basscall')
            ? (args[0] || (st.eq === 'bass' ? 'balanced' : 'bass'))
            : args[0];
        if (!targetPreset) {
            const listRows = callMusicManager.getEqPresets().map((p) => [
                p.key,
                `${st.eq === p.key ? '✅ ' : ''}${p.label}`
            ]);
            return reply(formatCallBox('ᴘʀᴏғɪʟ sᴜᴀʀᴀ (ʜɪ-ʀᴇs ᴇǫ)', [
                ['ᴀᴋᴛɪғ', `*${st.eq}* (${st.eqLabel})`],
                ...listRows,
                ['ɢᴀɴᴛɪ ᴘʀᴏғɪʟ', `*${prefix}calleq <nama>*  _(contoh: ${prefix}calleq bass)_`]
            ]));
        }
        try {
            const res = await callMusicManager.setEq(groupJid, targetPreset);
            return reply(formatCallBox('ᴇǫᴜᴀʟɪᴢᴇʀ ᴅɪᴘᴇʀʙᴀʀᴜɪ', [
                ['ᴘʀᴏғɪʟ', `*${res.key.toUpperCase()}* (${res.label})`],
                ['sᴛᴀᴛᴜs', res.reloaded ? '✅ Efek suara langsung diterapkan ke lagu aktif!' : '✅ Profil tersimpan untuk pemutaran berikutnya.']
            ]));
        } catch (err) {
            return reply(formatErrorBox('ɢᴀɢᴀʟ ᴍᴇɴɢᴜʙᴀʜ ᴇǫ', err));
        }
    }

    if (cmd === 'callshuffle') {
        const count = callMusicManager.shuffleQueue(groupJid);
        return reply(formatCallBox('ᴀᴄᴀᴋ ᴀɴᴛʀᴇᴀɴ', [
            ['sᴛᴀᴛᴜs', count ? `🔀 *ʙᴇʀʜᴀsɪʟ ᴍᴇɴɢᴀᴄᴀᴋ ${count} ʟᴀɢᴜ*` : 'ℹ️ *ᴀɴᴛʀᴇᴀɴ ᴍɪɴɪᴍᴀʟ 2 ʟᴀɢᴜ ᴜɴᴛᴜᴋ ᴅɪᴀᴄᴀᴋ*']
        ]));
    }

    if (cmd === 'callremove' || cmd === 'callrm') {
        const removed = callMusicManager.removeFromQueue(groupJid, args[0]);
        return reply(formatCallBox(removed ? 'ʟᴀɢᴜ ᴅɪʜᴀᴘᴜs' : 'ғᴏʀᴍᴀᴛ sᴀʟᴀʜ', [
            ['sᴛᴀᴛᴜs', removed ? `🗑️ Menghapus *${removed.title}* dari antrean` : `❌ Nomor antrean tidak valid. Cek *${prefix}callqueue*.`]
        ]));
    }

    if (cmd === 'callvol' || cmd === 'callvolume' || cmd === 'volcall' || cmd === 'volumecall') {
        if (!args[0]) {
            const st = callMusicManager.getStatus(conn, groupJid);
            return reply(formatCallBox('ᴠᴏʟᴜᴍᴇ ᴀᴜᴅɪᴏ ᴄᴀʟʟ', [
                ['ᴠᴏʟᴜᴍᴇ', `*${st.volume}%*`],
                ['ᴜʙᴀʜ', `*${prefix}callvol <0-200>*  _(contoh: ${prefix}callvol 120)_`]
            ]));
        }
        try {
            const vol = callMusicManager.setVolume(groupJid, args[0]);
            return reply(formatCallBox('ᴠᴏʟᴜᴍᴇ ᴅɪᴀᴛᴜʀ', [
                ['ᴠᴏʟᴜᴍᴇ', vol === 0 ? '🔇 *0% (Mute)*' : `🔊 *${vol}%*`]
            ]));
        } catch (err) {
            return reply(formatErrorBox('ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴛᴜʀ ᴠᴏʟᴜᴍᴇ', err));
        }
    }

    if (cmd === 'callseek') {
        const sec = parseTimeToSeconds(args[0]);
        if (sec === null) {
            return reply(formatCallBox('ғᴏʀᴍᴀᴛ sᴇᴇᴋ', [
                ['ᴄᴏɴᴛᴏʜ 1', `*${prefix}callseek 1:30*`],
                ['ᴄᴏɴᴛᴏʜ 2', `*${prefix}callseek 90*`]
            ]));
        }
        const ok = await callMusicManager.seek(groupJid, sec);
        return reply(formatCallBox('sᴇᴇᴋ ᴅᴜʀᴀsɪ', [
            ['sᴛᴀᴛᴜs', ok ? `⏩ Melompat ke *${formatDuration(sec)}*` : 'ℹ️ *ᴛɪᴅᴀᴋ ᴀᴅᴀ ʟᴀɢᴜ ʏᴀɴɢ sᴇᴅᴀɴɢ ᴅɪᴘᴜᴛᴀʀ*']
        ]));
    }

    if (cmd === 'callreact') {
        const live = bridge.getActiveCallForGroup(groupJid);
        if (!live) {
            return reply(formatCallBox('ɪɴғᴏ ᴄᴀʟʟ', [
                ['sᴛᴀᴛᴜs', 'ℹ️ *ʙᴏᴛ sᴇᴅᴀɴɢ ᴛɪᴅᴀᴋ ʙᴇʀᴀᴅᴀ ᴅɪ ᴛᴇʟᴇᴘᴏɴ ɢʀᴜᴘ*']
            ]));
        }
        const emoji = args[0] || '🎵';
        const sent = bridge.voip.sendReaction(live.callId, emoji);
        return reply(formatCallBox('ʀᴇᴀᴋsɪ ᴄᴀʟʟ', [
            ['sᴛᴀᴛᴜs', sent ? `✨ Mengirim reaksi ${emoji} ke telepon grup` : '⚠️ *ɢᴀɢᴀʟ ᴍᴇɴɢɪʀɪᴍ ʀᴇᴀᴋsɪ (sᴛʀᴇᴀᴍ ʙᴇʟᴜᴍ sɪᴀᴘ)*']
        ]));
    }

    if (cmd === 'callhand') {
        const live = bridge.getActiveCallForGroup(groupJid);
        if (!live) {
            return reply(formatCallBox('ɪɴғᴏ ᴄᴀʟʟ', [
                ['sᴛᴀᴛᴜs', 'ℹ️ *ʙᴏᴛ sᴇᴅᴀɴɢ ᴛɪᴅᴀᴋ ʙᴇʀᴀᴅᴀ ᴅɪ ᴛᴇʟᴇᴘᴏɴ ɢʀᴜᴘ*']
            ]));
        }
        const nextRaised = !live.stateData?.handRaised;
        await bridge.voip.setHandRaised(live.callId, nextRaised);
        return reply(formatCallBox('ʀᴀɪsᴇ ʜᴀɴᴅ ᴄᴀʟʟ', [
            ['sᴛᴀᴛᴜs', nextRaised ? '✋ *ʙᴏᴛ ᴍᴇɴɢᴀɴɢᴋᴀᴛ ᴛᴀɴɢᴀɴ*' : '👇 *ʙᴏᴛ ᴍᴇɴᴜʀᴜɴᴋᴀɴ ᴛᴀɴɢᴀɴ*']
        ]));
    }
};




  const __realHandler = handler
  handler = async (m, ctx) => {
    if (__loadErr) {
      const miss = /Cannot find module '([^']+)'/.exec(String(__loadErr.message))
      return m.reply(
        "*CALLVOIP BELUM SIAP*\n" + (miss ? "Paket belum terpasang: " + miss[1] : "Gagal memuat: " + String(__loadErr.message).split("\n")[0].slice(0, 160)) +
        "\n\nPasang dulu di server bot:\nnpm i @zapo-js/voip @roamhq/wrtc yt-search zapo-js @ffmpeg-installer/ffmpeg\nlalu jalankan ulang bot.")
    }
    return __realHandler(m, ctx)
  }
  Object.defineProperty(__hmExports, "config", { enumerable: true, get: () => pluginConfig })
  Object.defineProperty(__hmExports, "handler", { enumerable: true, get: () => handler })
  return __hmExports
})
