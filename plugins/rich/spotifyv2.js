/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : 𝘾𝙍𝙀𝘼𝙏𝙊𝙍 : @rnzdzy_
 * © : 𝙒𝙃𝘼𝙏𝙎𝘼𝙋𝙋 : wa.me/6283165835004
 * © : 𝘾𝙃𝘼𝙉𝙉𝙀𝙇 : https://whatsapp.com/channel/0029Vb91zWW2UPBL81ZqwJ39
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

// Porting dari Haimiya AI V16 (rich/spotifyv2) -> format plugin Haimiya. Helper: library/spotifyV2Helper.js
import spv2 from '../../library/spotifyV2Helper.js'
import _m165 from '../../lib/htmlcard.js'
const { sendHtmlCard } = _m165

try { spv2.ensureStarted() } catch (e) { console.warn('[spotifyv2] warmup warn:', e && e.message || e) }

function resolveUserKey(m) {
    const raw = m?.senderPn || m?.sender || m?.key?.participant || m?.chat || 'default';
    if (String(raw).endsWith('@lid') && false) {
        const pn = ownerHelper.resolveLidDigits(raw);
        if (pn) return spv2.normalizeUserKey(pn);
    }
    if (false) {
        const d = ownerHelper.normalizeDigits(raw);
        if (d) return spv2.normalizeUserKey(d);
    }
    return spv2.normalizeUserKey(raw);
}

const handler = async (m, ctx = {}) => {
    const {
        conn: ctxConn,
        sock: ctxSock,
        rzx: ctxRzx,
        text = '',
        command = 'spotifyv2',
        prefix = '.',
        reply: ctxReply,
        isCreator = false,
        isPremium = false,
        checkLimit: ctxCheckLimit,
        addLimit: ctxAddLimit
    } = ctx;

    const conn = ctxConn || ctxSock || ctxRzx || m.conn || global.conn;
    const replyFn = typeof ctxReply === 'function' ? ctxReply : (msg) => m.reply(msg);
    const checkLimitFn = typeof ctxCheckLimit === 'function' ? ctxCheckLimit : (typeof global.checkLimit === 'function' ? global.checkLimit : null);
    const addLimitFn = typeof ctxAddLimit === 'function' ? ctxAddLimit : (typeof global.addLimit === 'function' ? global.addLimit : null);

    if (checkLimitFn && checkLimitFn(m.sender, isPremium, isCreator)) {
        return replyFn(global.mess?.limit || 'Limit harian kamu sudah habis.');
    }

    const cmdLower = String(command || m.command || 'spotifyv2').toLowerCase();
    const rawText = String(text || '').trim();
    const userKey = resolveUserKey(m);
    const botName = conn?.user?.name || global.botname || 'Haimiya AI';
    const userName = m.pushName || ctx.pushname || (m.sender ? m.sender.split('@')[0] : 'Listener');
    const pfx = prefix || '.';

    let action = 'auto';
    let payload = rawText;

    if (cmdLower === 'addplaylist') {
        action = 'addplaylist';
    } else if (cmdLower === 'delplaylist') {
        action = 'delplaylist';
    } else if (rawText) {
        const subMatch = rawText.match(/^(addplaylist|addpl|tambahplaylist|delplaylist|delpl|rmplaylist|removeplaylist|hapusplaylist|clearplaylist|playlist|myplaylist|listplaylist|list|playpl|playplaylist|play)\b(?:\s+([\s\S]*))?$/i);
        if (subMatch) {
            const sub = subMatch[1].toLowerCase();
            const rest = String(subMatch[2] || '').trim();
            if (['addplaylist', 'addpl', 'tambahplaylist'].includes(sub)) {
                action = 'addplaylist';
                payload = rest;
            } else if (['delplaylist', 'delpl', 'rmplaylist', 'removeplaylist', 'hapusplaylist'].includes(sub)) {
                action = 'delplaylist';
                payload = rest;
            } else if (sub === 'clearplaylist') {
                action = 'delplaylist';
                payload = rest || 'all';
            } else if (['playlist', 'myplaylist', 'listplaylist', 'list'].includes(sub)) {
                action = 'playlist';
                payload = rest;
            } else if (['playpl', 'playplaylist', 'play'].includes(sub)) {
                const plMatch = rest ? spv2.findTrackInUserPlaylist(userKey, rest) : null;
                if (sub !== 'play' || plMatch || /^\d+$/.test(rest)) {
                    action = 'play';
                    payload = rest;
                } else {
                    action = 'query';
                    payload = rawText;
                }
            }
        } else {
            action = 'query';
        }
    } else {
        action = 'playlist';
    }

    try { await m.react?.('⏳'); } catch (_) {}

    try {
        spv2.ensureStarted();
        const sessionKey = spv2.createSessionKey(userKey);

        if (action === 'addplaylist') {
            if (!payload) {
                try { await m.react?.('ℹ️'); } catch (_) {}
                return replyFn(
                    `🎵 *SPOTIFY V2 — PLAYLIST*\n` +
                    `> ◦ Tambah lagu: *${pfx}spotifyv2 addplaylist <judul>*\n` +
                    `> ◦ Multi lagu: *${pfx}spotifyv2 addplaylist Judul 1 | Judul 2*\n` +
                    `> ◦ Putar langsung: *${pfx}spotifyv2 <judul>*\n` +
                    `> ◦ Buka playlist: *${pfx}spotifyv2*`
                );
            }

            const queries = payload.split('|').map((s) => s.trim()).filter(Boolean).slice(0, 6);
            const addedTracks = [];
            const dupTracks = [];
            const failedQueries = [];

            for (const q of queries) {
                try {
                    const res = await spv2.addTrackToPlaylist(userKey, q);
                    if (res.duplicate) dupTracks.push(res.track);
                    else addedTracks.push(res.track);
                } catch (err) {
                    failedQueries.push(`${q} (${err?.message || 'gagal'})`);
                }
            }

            if (!addedTracks.length && !dupTracks.length) {
                throw new Error(failedQueries[0] || `Lagu "${payload}" tidak ditemukan.`);
            }

            const latest = addedTracks[addedTracks.length - 1] || dupTracks[dupTracks.length - 1];
            const toastParts = [];
            if (addedTracks.length) toastParts.push(`+${addedTracks.length} ditambahkan: ${addedTracks.map((t) => t.title).join(', ')}`);
            if (dupTracks.length) toastParts.push(`Sudah ada: ${dupTracks.map((t) => t.title).join(', ')}`);
            const toastMsg = toastParts.join(' • ').slice(0, 120);

            const pack = await spv2.prepareCardPack({
                userKey,
                mode: 'playlist',
                activeTrackId: latest?.id || '',
                toastMsg
            });

            const airichHtml = spv2.buildAirichCardHtml({
                botName,
                userName,
                sessionKey,
                pack,
                startTab: 'pl'
            });

            const headerTitle = latest
                ? `Playlist (${pack.playlist.length}) — ${latest.title}`.slice(0, 72)
                : `SPOTIFY V2 — PLAYLIST`;

            const ok = await sendHtmlCard(conn, m, airichHtml, headerTitle, '', { quoted: m });
            if (!ok) throw new Error('Gagal mengirim kartu AIRich ke WhatsApp.');

            if (failedQueries.length) {
                await replyFn(`⚠️ Sebagian lagu gagal ditambahkan:\n• ${failedQueries.join('\n• ')}`);
            }
            try { await m.react?.('✅'); } catch (_) {}
            if (addLimitFn) addLimitFn(m.sender, isPremium, isCreator);
            return;
        }

        if (action === 'delplaylist') {
            if (!payload) {
                try { await m.react?.('ℹ️'); } catch (_) {}
                return replyFn(
                    `🗑️ *HAPUS LAGU PLAYLIST*\n` +
                    `> ◦ Hapus nomor/judul: *${pfx}spotifyv2 delplaylist <no|judul>*\n` +
                    `> ◦ Kosongkan semua: *${pfx}spotifyv2 delplaylist all*`
                );
            }

            const res = await spv2.removeTrackFromPlaylist(userKey, payload);
            if (!res.removed.length) {
                try { await m.react?.('ℹ️'); } catch (_) {}
                return replyFn(`Playlist kamu masih kosong. Tambahkan lagu dengan *${pfx}spotifyv2 addplaylist <judul>*`);
            }

            const removedNames = res.removed.length > 2
                ? `${res.removed.length} lagu`
                : res.removed.map((t) => `*${t.title}*`).join(', ');
            try { await m.react?.('✅'); } catch (_) {}
            return replyFn(
                `✅ Berhasil menghapus ${removedNames} dari playlist.\n` +
                `> ◦ Sisa lagu: *${res.playlist.length}*\n` +
                `> ◦ Buka playlist: *${pfx}spotifyv2*`
            );
        }

        if (action === 'play') {
            const picked = payload ? spv2.findTrackInUserPlaylist(userKey, payload) : null;
            if (!picked) {
                if (!payload) {
                    const list = spv2.getUserPlaylist(userKey);
                    if (!list.length) {
                        return replyFn(`Playlist kosong. Input lagu lewat *${pfx}spotifyv2 <judul>* atau *${pfx}spotifyv2 addplaylist <judul>*`);
                    }
                } else {
                    throw new Error(`Lagu "${payload}" tidak ada di playlist kamu. Coba *${pfx}spotifyv2 ${payload}*`);
                }
            }
            const pack = await spv2.prepareCardPack({
                userKey,
                mode: 'play',
                activeTrackId: picked?.id || ''
            });
            const airichHtml = spv2.buildAirichCardHtml({
                botName,
                userName,
                sessionKey,
                pack,
                startTab: 'np'
            });
            const headerTitle = pack.activeTrack
                ? `${pack.activeTrack.title} — ${pack.activeTrack.artist}`.slice(0, 72)
                : 'SPOTIFY V2 — iOS 3D';
            const ok = await sendHtmlCard(conn, m, airichHtml, headerTitle, '', { quoted: m });
            if (!ok) throw new Error('Gagal mengirim kartu AIRich ke WhatsApp.');
            try { await m.react?.('✅'); } catch (_) {}
            if (addLimitFn) addLimitFn(m.sender, isPremium, isCreator);
            return;
        }

        const pack = await spv2.prepareCardPack({
            userKey,
            query: action === 'query' ? payload : '',
            mode: action === 'query' ? 'query' : 'playlist'
        });

        const startTab = pack.startTab || (action === 'query' ? 'np' : 'pl');
        const airichHtml = spv2.buildAirichCardHtml({
            botName,
            userName,
            sessionKey,
            pack,
            startTab
        });

        const headerTitle = (action === 'query' && pack.activeTrack)
            ? `${pack.activeTrack.title} — ${pack.activeTrack.artist}`.slice(0, 72)
            : (pack.playlist?.length ? `SPOTIFY V2 — PLAYLIST (${pack.playlist.length})` : `SPOTIFY V2 — iOS 3D`);

        const ok = await sendHtmlCard(conn, m, airichHtml, headerTitle, '', { quoted: m });
        if (!ok) throw new Error('Gagal mengirim kartu AIRich ke WhatsApp.');

        try { await m.react?.('✅'); } catch (_) {}
        if (addLimitFn) addLimitFn(m.sender, isPremium, isCreator);
    } catch (err) {
        console.error('[Plugin spotifyv2 error]:', err?.message || err);
        try { await m.react?.('❌'); } catch (_) {}
        await replyFn(`Gagal memuat Spotify V2: ${err?.message || err}`);
    }
};


export default {
  name: 'spotifyv2',
  alias: ['spv2', 'spotify2', 'addplaylist', 'delplaylist'],
  category: 'rich',
  desc: 'Pemutar Spotify V2 (kartu rich 3D) + playlist pribadi: .spotifyv2 <judul> | addplaylist | delplaylist',

  async run(ctx) {
    const { sock, msg, reply } = ctx
    const react = (text) => sock.sendMessage(ctx.m.chat, { react: { text, key: msg.key } })
    const m = Object.assign({}, ctx.m, { key: msg.key, message: msg.message, reply, react, pushName: ctx.m.pushName || '' })
    return handler(m, {
      sock, text: ctx.text, command: ctx.command, prefix: ctx.prefix, reply,
      isCreator: !!ctx.isOwner, isPremium: !!ctx.isPremium, pushname: m.pushName
    })
  }
}
