import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'node:fs'
import path from 'node:path'
import _m86 from 'node:child_process'
const { spawn, execFile } = _m86
import _m87 from 'node:util'
const { promisify } = _m87
import axios from 'axios'
import yts from 'yt-search'
import _m88 from './baileysVoipBridge.js'
const { ensureVoipBridge, CallState, EndCallReason } = _m88
let groupCallHelper = null;
try {
    groupCallHelper = require('../../library/groupCall');
} catch {}

const SMALLCAPS_MAP = {
    a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ',
    k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ',
    u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ'
};

function toSmallCaps(str) {
    return String(str || '').toLowerCase().split('').map((c) => SMALLCAPS_MAP[c] || c).join('');
}

function formatCallBox(title, rows = [], footer = '') {
    const header = `\`⌜ ${toSmallCaps(title)} ⌟\``;
    const body = (Array.isArray(rows) ? rows : [])
        .filter((r) => r !== null && r !== undefined && r !== false)
        .map((row) => {
            if (Array.isArray(row)) {
                const [label, val] = row;
                return `> ◦  ${toSmallCaps(label)} : ${val ?? '-'}`;
            }
            if (row && typeof row === 'object') {
                return `> ◦  ${toSmallCaps(row.label)} : ${row.value ?? '-'}`;
            }
            return `> ◦  ${row}`;
        });
    const parts = [header, ...body];
    if (footer) {
        parts.push('', footer);
    }
    return parts.join('\n');
}

function checkCallAccess(m = {}, ctx = {}) {
    const sender = m.sender || ctx.sender || '';
    const senderPn = m.senderPn || ctx.senderPn || null;
    const isOwner = Boolean(
        ctx.isOwner || ctx.isCreator || m.isOwner || m.isCreator ||
        m.key?.fromMe ||
        (sender && typeof global.isCreator === 'function' && global.isCreator(sender))
    );
    const isPremium = Boolean(
        ctx.isPremium || ctx.isPrem || m.isPremium || m.isPrem ||
        (sender && typeof global.isPrem === 'function' && global.isPrem(sender, senderPn))
    );
    return { allowed: isOwner || isPremium, isOwner, isPremium };
}

function formatAccessDeniedMessage() {
    return formatCallBox('ᴀᴋsᴇs ᴅɪᴛᴏʟᴀᴋ', [
        ['sᴛᴀᴛᴜs', '*ᴋʜᴜsᴜs ᴏᴡɴᴇʀ & ᴜsᴇʀ ᴘʀᴇᴍɪᴜᴍ*'],
        ['ɪɴғᴏ', 'ғɪᴛᴜʀ ᴄᴀʟʟ / ᴠᴏɪᴘ ᴍᴜsɪᴄ ʜᴀɴʏᴀ ᴅᴀᴘᴀᴛ ᴅɪᴀᴋsᴇs ᴏʟᴇʜ *Owner* ᴀᴛᴀᴜ *User Premium*'],
        ['sᴇssɪᴏɴ', 'ᴍᴀᴋsɪᴍᴀʟ *1 ɢʀᴜᴘ* ᴀᴋᴛɪғ ᴅᴀʟᴀᴍ 1 ᴡᴀᴋᴛᴜ'],
        ['ᴜᴘɢʀᴀᴅᴇ', 'ᴋᴇᴛɪᴋ *.buyprem* ᴜɴᴛᴜᴋ ᴍᴇɴᴅᴀᴘᴀᴛᴋᴀɴ ᴀᴋsᴇs ᴘʀᴇᴍɪᴜᴍ']
    ]);
}

function formatBusySessionMessage(busy = {}) {
    const trackInfo = busy?.current?.title ? `*${busy.current.title}*` : '_Voice Chat / Call Audio Aktif_';
    return formatCallBox('sᴇssɪᴏɴ ᴄᴀʟʟ ᴀᴋᴛɪғ', [
        ['sᴛᴀᴛᴜs', '*ʙᴏᴛ sᴇᴅᴀɴɢ ᴅɪɢᴜɴᴀᴋᴀɴ ᴅɪ ɢʀᴜᴘ ʟᴀɪɴ*'],
        ['ᴀᴛᴜʀᴀɴ', '*sᴇssɪᴏɴ ᴄᴀʟʟ ʜᴀɴʏᴀ 1 ɢʀᴜᴘ ᴅᴀʟᴀᴍ 1 ᴡᴀᴋᴛᴜ*'],
        ['ᴘᴇᴍᴜᴛᴀʀᴀɴ', trackInfo],
        ['ɪɴғᴏ', 'sɪʟᴀʜᴋᴀɴ ᴛᴜɴɢɢᴜ ʜɪɴɢɢᴀ sᴇssɪᴏɴ ᴅɪ ɢʀᴜᴘ ʟᴀɪɴ sᴇʟᴇsᴀɪ (*.callleave*)']
    ]);
}

function formatCallGuide(prefix = '.') {
    return [
        formatCallBox('ᴠᴏɪᴘ ᴄᴀʟʟ ᴍᴜsɪᴄ ɢᴜɪᴅᴇ', [
            ['ᴀᴋsᴇs', '*ᴋʜᴜsᴜs ᴏᴡɴᴇʀ & ᴜsᴇʀ ᴘʀᴇᴍɪᴜᴍ*'],
            ['sᴇssɪᴏɴ', '*ᴍᴀᴋsɪᴍᴀʟ 1 ɢʀᴜᴘ ᴀᴋᴛɪғ ᴅᴀʟᴀᴍ 1 ᴡᴀᴋᴛᴜ*'],
            ['ᴋᴜᴀʟɪᴛᴀs', '*ʜɪ-ʀᴇs ᴀᴜᴅɪᴏ (ᴇǫ & ᴠᴏʟᴜᴍᴇ ᴄᴏɴᴛʀᴏʟ)*']
        ]),
        formatCallBox('ᴛᴀᴛᴀ ᴄᴀʀᴀ ᴘᴇɴɢɢᴜɴᴀᴀɴ', [
            ['ʟᴀɴɢᴋᴀʜ 1', 'ᴍᴜʟᴀɪ *ᴏʙʀᴏʟᴀɴ sᴜᴀʀᴀ (ᴠᴏɪᴄᴇ ᴄʜᴀᴛ)* ᴅɪ ʜᴇᴀᴅᴇʀ ɢʀᴜᴘ ᴡʜᴀᴛsᴀᴘᴘ'],
            ['ʟᴀɴɢᴋᴀʜ 2', `ᴋᴇᴛɪᴋ *${prefix}calljoin* ᴀᴛᴀᴜ ʟᴀɴɢsᴜɴɢ *${prefix}callplay <judul>*`],
            ['ʟᴀɴɢᴋᴀʜ 3', 'ʙᴏᴛ ᴍᴀsᴜᴋ ᴋᴇ ᴠᴏɪᴄᴇ ᴄʜᴀᴛ & ᴍᴇᴍᴜᴛᴀʀ ʟᴀɢᴜ sᴇᴄᴀʀᴀ ᴏᴛᴏᴍᴀᴛɪs'],
            ['ʟᴀɴɢᴋᴀʜ 4', `ɢᴜɴᴀᴋᴀɴ *${prefix}callleave* sᴇᴛᴇʟᴀʜ sᴇʟᴇsᴀɪ ᴀɢᴀʀ ɢʀᴜᴘ ʟᴀɪɴ ʙɪsᴀ ᴍᴇᴍᴀᴋᴀɪ`]
        ]),
        formatCallBox('ᴘᴇʀɪɴᴛᴀʜ ᴘᴇᴍᴜᴛᴀʀᴀɴ', [
            ['ᴘᴜᴛᴀʀ ʟᴀɢᴜ', `*${prefix}callplay <judul / link YT>*  _(atau ${prefix}playcall / ${prefix}pcall)_`],
            ['ᴘᴜᴛᴀʀ ʟᴀɴɢsᴜɴɢ', `*${prefix}callplaynow <judul / link>*`],
            ['ʀᴇᴘʟʏ ᴀᴜᴅɪᴏ', `Reply VN / MP3 / Video lalu ketik *${prefix}callplay*`],
            ['ᴘᴜᴛᴀʀ ᴘʟᴀʏʟɪsᴛ', `*${prefix}callplay playlist <nama> [nomor]*`]
        ]),
        formatCallBox('ᴋᴏɴᴇᴋsɪ & sᴇssɪᴏɴ', [
            ['ɢᴀʙᴜɴɢ ᴄᴀʟʟ', `*${prefix}calljoin*`],
            ['ᴄᴇᴋ sᴛᴀᴛᴜs', `*${prefix}calljoin status*`],
            ['ᴀᴜᴛᴏ-ᴊᴏɪɴ', `*${prefix}calljoin auto <on/off>*  _(Admin/Owner)_`],
            ['ᴋᴇʟᴜᴀʀ ᴄᴀʟʟ', `*${prefix}callleave*  _(atau ${prefix}leavecall / ${prefix}stopcall)_`]
        ]),
        formatCallBox('ᴋᴏɴᴛʀᴏʟ & ᴀɴᴛʀᴇᴀɴ', [
            ['ᴊᴇᴅᴀ / ʟᴀɴᴊᴜᴛ', `*${prefix}callpause*  |  *${prefix}callresume*`],
            ['ʟᴇᴡᴀᴛɪ / ᴜʟᴀɴɢ', `*${prefix}callskip [nomor|judul]*  |  *${prefix}callprev*`],
            ['ɴᴏᴡ ᴘʟᴀʏɪɴɢ', `*${prefix}callnp*  |  *${prefix}callqueue*`],
            ['ᴀᴛᴜʀ ᴀɴᴛʀᴇᴀɴ', `*${prefix}callmove <dari> <ke>*  |  *${prefix}callremove <no>*`],
            ['ᴀᴄᴀᴋ / ʜᴇɴᴛɪᴋᴀɴ', `*${prefix}callshuffle*  |  *${prefix}callclear*  |  *${prefix}callstop*`]
        ]),
        formatCallBox('ᴀᴜᴅɪᴏ, ʟᴏᴏᴘ & ᴘʟᴀʏʟɪsᴛ', [
            ['ᴠᴏʟᴜᴍᴇ', `*${prefix}callvol <0-200>*`],
            ['ᴇǫᴜᴀʟɪᴢᴇʀ', `*${prefix}calleq [balanced|bass|clear|chill|flat]*`],
            ['ʟᴏᴏᴘɪɴɢ', `*${prefix}callloop [off|track|queue|auto]*`],
            ['sᴇᴇᴋ ᴅᴜʀᴀsɪ', `*${prefix}callseek <mm:ss>*`],
            ['ᴘʟᴀʏʟɪsᴛ', `*${prefix}callplaylist [create|add|list|play|del|clear|delete]*`],
            ['ᴇᴋsᴛʀᴀ', `*${prefix}callreact [emoji]*  |  *${prefix}callhand*`]
        ]),
        formatCallBox('ᴄᴏɴᴛᴏʜ ᴄᴇᴘᴀᴛ', [
            ['ᴄᴀʀɪ ʟᴀɢᴜ', `*${prefix}callplay bernadya satu bulan*`],
            ['ʟɪɴᴋ ʏᴛ', `*${prefix}callplay https://youtu.be/dQw4w9WgXcQ*`],
            ['sᴇᴛᴇʟᴀɴ', `*${prefix}calleq bass*  |  *${prefix}callvol 120*  |  *${prefix}callskip 2*`]
        ])
    ].join('\n\n');
}

const execFileAsync = promisify(execFile);

const SAMPLE_RATE = 16000;
const CHUNK_SAMPLES = 320;
const CHUNK_BYTES = CHUNK_SAMPLES * 4;
const TARGET_BUFFER_MS = 160;
const MIN_PREBUFFER_CHUNKS = 8;
const FADE_IN_SAMPLES = 2560;
const MAX_LOCAL_CHUNKS = 240;
const MAX_PLAYLIST_TRACKS = 50;
const MAX_HISTORY_TRACKS = 20;

const EQ_PRESETS = {
    balanced: {
        label: 'Balanced Hi-Res (All Genre)',
        filter: 'aformat=channel_layouts=stereo,pan=mono|c0=0.5*c0+0.5*c1,highpass=f=28,equalizer=f=68:t=q:w=1.1:g=3.2,equalizer=f=280:t=q:w=1.4:g=-1.2,equalizer=f=3200:t=q:w=1.2:g=1.8,treble=g=2.2:f=5800:w=0.7,lowpass=f=7750:poles=2,acompressor=threshold=-20dB:ratio=2.2:attack=15:release=180:makeup=2dB:knee=4,alimiter=level_in=1:level_out=0.92:limit=0.90:attack=7:release=80:asc=1,aresample=16000:resampler=soxr:precision=28'
    },
    bass: {
        label: 'Deep Clean Bass',
        filter: 'aformat=channel_layouts=stereo,pan=mono|c0=0.5*c0+0.5*c1,highpass=f=26,equalizer=f=60:t=q:w=1.0:g=5.0,equalizer=f=110:t=q:w=1.2:g=2.2,equalizer=f=280:t=q:w=1.4:g=-1.8,equalizer=f=3500:t=q:w=1.2:g=1.6,treble=g=1.8:f=5800:w=0.7,lowpass=f=7750:poles=2,acompressor=threshold=-20dB:ratio=2.4:attack=14:release=180:makeup=1.5dB:knee=4,alimiter=level_in=1:level_out=0.92:limit=0.90:attack=7:release=80:asc=1,aresample=16000:resampler=soxr:precision=28'
    },
    clear: {
        label: 'Crystal Vocal & Acoustic',
        filter: 'aformat=channel_layouts=stereo,pan=mono|c0=0.5*c0+0.5*c1,highpass=f=35,equalizer=f=75:t=q:w=1.2:g=1.5,equalizer=f=260:t=q:w=1.4:g=-1.5,equalizer=f=2800:t=q:w=1.1:g=2.5,treble=g=3.0:f=5600:w=0.7,lowpass=f=7750:poles=2,acompressor=threshold=-20dB:ratio=2.0:attack=15:release=170:makeup=2dB:knee=4,alimiter=level_in=1:level_out=0.92:limit=0.90:attack=7:release=80:asc=1,aresample=16000:resampler=soxr:precision=28'
    },
    chill: {
        label: 'Warm Calm / Lo-Fi',
        filter: 'aformat=channel_layouts=stereo,pan=mono|c0=0.5*c0+0.5*c1,highpass=f=28,equalizer=f=65:t=q:w=1.1:g=2.8,equalizer=f=300:t=q:w=1.4:g=-1.0,equalizer=f=3000:t=q:w=1.3:g=0.8,treble=g=0.8:f=5500:w=0.8,lowpass=f=7400:poles=2,acompressor=threshold=-21dB:ratio=2.0:attack=18:release=200:makeup=1.8dB:knee=4,alimiter=level_in=1:level_out=0.90:limit=0.88:attack=8:release=90:asc=1,aresample=16000:resampler=soxr:precision=28'
    },
    flat: {
        label: 'Flat Studio Pure',
        filter: 'aformat=channel_layouts=stereo,pan=mono|c0=0.5*c0+0.5*c1,highpass=f=24,lowpass=f=7800:poles=2,alimiter=level_in=1:level_out=0.94:limit=0.92:attack=6:release=60:asc=1,aresample=16000:resampler=soxr:precision=28'
    }
};

function getEqPresetChain(eqName) {
    const key = String(eqName || 'balanced').toLowerCase();
    return (EQ_PRESETS[key] || EQ_PRESETS.balanced).filter;
}

function parseVolumePercent(input) {
    const raw = String(input ?? '').trim().toLowerCase();
    if (!raw) return null;
    if (raw === 'mute' || raw === 'silent' || raw === 'off') return 0;
    const cleaned = raw.replace(/%/g, '').trim();
    if (!/^[+-]?\d+(\.\d+)?$/.test(cleaned)) return null;
    const num = Number(cleaned);
    if (!Number.isFinite(num)) return null;
    return Math.max(0, Math.min(200, Math.round(num)));
}

function computeVolumeGain(volumePct) {
    const vol = Number.isFinite(volumePct) ? volumePct : 100;
    if (vol <= 0) return 0;
    if (Math.abs(vol - 100) <= 0.5) return 1;
    if (vol < 100) {
        return Math.pow(vol / 100, 1.35);
    }
    return 1 + ((vol - 100) / 100) * 1.5;
}

function softLimitSample(s) {
    const abs = Math.abs(s);
    if (abs <= 0.85) return s;
    const excess = (abs - 0.85) / 0.15;
    return Math.sign(s) * (0.85 + 0.13 * Math.tanh(excess));
}

const DB_PATH = path.resolve(__dirname, '../../library/database/callvoip.json');
const TMP_DIR = path.resolve(__dirname, '../../tmp');

let FFMPEG_BIN = 'ffmpeg';
try {
    const ffInstaller = require('@ffmpeg-installer/ffmpeg');
    if (ffInstaller?.path && fs.existsSync(ffInstaller.path)) {
        FFMPEG_BIN = ffInstaller.path;
    }
} catch {}
if (fs.existsSync('/usr/local/bin/ffmpeg')) {
    FFMPEG_BIN = '/usr/local/bin/ffmpeg';
}

const YTDLP_BIN = fs.existsSync('/usr/local/bin/yt-dlp') ? '/usr/local/bin/yt-dlp' : 'yt-dlp';

function loadDb() {
    try {
        if (!fs.existsSync(DB_PATH)) return { groups: {}, sessions: {} };
        const data = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
        if (!data || typeof data !== 'object') return { groups: {}, sessions: {} };
        if (!data.groups || typeof data.groups !== 'object') data.groups = {};
        if (!data.sessions || typeof data.sessions !== 'object') data.sessions = {};
        return data;
    } catch {
        return { groups: {}, sessions: {} };
    }
}

function saveDb(db) {
    try {
        fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
        fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
    } catch (err) {
        console.error('[CALLVOIP DB] save failed:', err?.message || err);
    }
}

function getGroupCfg(groupJid) {
    const db = loadDb();
    const g = db.groups[groupJid] || {};
    const eqKey = String(g.eq || 'balanced').toLowerCase();
    const loopMode = ['off', 'track', 'queue'].includes(g.loop) ? g.loop : 'off';
    return {
        autoJoin: g.autoJoin === undefined ? true : !!g.autoJoin,
        explicitAutoJoin: g.autoJoin === true,
        volume: Number.isFinite(Number(g.volume)) ? Number(g.volume) : 100,
        eq: EQ_PRESETS[eqKey] ? eqKey : 'balanced',
        loop: loopMode,
        autoLoop: g.autoLoop === undefined ? true : !!g.autoLoop,
        playlists: g.playlists && typeof g.playlists === 'object' ? g.playlists : {},
        playlistMeta: g.playlistMeta && typeof g.playlistMeta === 'object' ? g.playlistMeta : {}
    };
}

function updateGroupCfg(groupJid, mutator) {
    const db = loadDb();
    if (!db.groups[groupJid] || typeof db.groups[groupJid] !== 'object') {
        db.groups[groupJid] = { autoJoin: true, volume: 100, eq: 'balanced', loop: 'off', autoLoop: true, playlists: {}, playlistMeta: {} };
    }
    if (!db.groups[groupJid].playlists) db.groups[groupJid].playlists = {};
    if (!db.groups[groupJid].playlistMeta) db.groups[groupJid].playlistMeta = {};
    mutator(db.groups[groupJid]);
    saveDb(db);
    return db.groups[groupJid];
}

function formatDuration(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function parseTimeToSeconds(input) {
    const str = String(input || '').trim();
    if (!str) return null;
    if (/^\d+$/.test(str)) return parseInt(str, 10);
    const parts = str.split(':').map((n) => Number(n));
    if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return null;
}

function parseHmsToSeconds(hms) {
    return parseTimeToSeconds(hms) || 0;
}

function extractYoutubeVideoId(url) {
    const m = String(url || '').match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/)([\w-]{11})/);
    return m ? m[1] : null;
}

function extractYoutubePlaylistId(url) {
    const m = String(url || '').match(/[?&]list=([a-zA-Z0-9_-]+)/);
    return m ? m[1] : null;
}

function isUrl(str) {
    return /^https?:\/\//i.test(String(str || '').trim());
}

function isDirectAudioUrl(url) {
    return /\.(mp3|m4a|ogg|opus|wav|aac|flac|webm|m3u8)(\?|$)/i.test(String(url || '').trim());
}

const PLAYER_CLIENTS = [
    {
        ua: 'com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)',
        extra: { 'X-Ios-Bundle-Identifier': 'com.google.ios.youtube' },
        ctx: () => ({
            context: {
                client: {
                    clientName: 'IOS',
                    clientVersion: '20.10.4',
                    deviceModel: 'iPhone16,2',
                    osName: 'iPhone',
                    osVersion: '18.3.2.21E236',
                    hl: 'en',
                    gl: 'ID'
                }
            }
        })
    },
    {
        ua: 'com.google.android.apps.youtube.vr.oculus/1.61.48 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip',
        extra: {},
        ctx: () => ({
            context: {
                client: {
                    clientName: 'ANDROID_VR',
                    clientVersion: '1.61.48',
                    deviceMake: 'Oculus',
                    deviceModel: 'Quest 3',
                    osName: 'Android',
                    osVersion: '12L',
                    androidSdkVersion: 32,
                    hl: 'en',
                    gl: 'ID'
                }
            }
        })
    }
];

async function resolveYoutubeAudioStream(videoId, videoUrl) {
    if (fs.existsSync(YTDLP_BIN) || YTDLP_BIN === 'yt-dlp') {
        return { mode: 'ytdlp_pipe', url: videoUrl || `https://www.youtube.com/watch?v=${videoId}` };
    }

    for (const c of PLAYER_CLIENTS) {
        try {
            const body = { ...c.ctx(), videoId, contentCheckOk: true, racyCheckOk: true };
            const res = await axios.post('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', body, {
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': c.ua,
                    'Accept-Language': 'en,id;q=0.9',
                    ...c.extra
                },
                timeout: 12000,
                responseType: 'json'
            });
            const d = res.data;
            if (d?.playabilityStatus?.status !== 'OK') continue;
            const sd = d.streamingData || {};
            const audios = [].concat(sd.adaptiveFormats || [], sd.formats || [])
                .filter((f) => /^audio\//.test(f.mimeType || '') && f.url);
            if (!audios.length) continue;
            audios.sort((a, b) => {
                const am = /audio\/mp4/.test(a.mimeType) ? 1 : 0;
                const bm = /audio\/mp4/.test(b.mimeType) ? 1 : 0;
                return bm - am || (b.bitrate || 0) - (a.bitrate || 0);
            });
            return {
                mode: 'url',
                url: audios[0].url,
                userAgent: c.ua
            };
        } catch {}
    }

    return { mode: 'ytdlp_pipe', url: videoUrl };
}

function walkObject(obj, visitor) {
    if (!obj || typeof obj !== 'object') return;
    if (Array.isArray(obj)) {
        for (const item of obj) walkObject(item, visitor);
        return;
    }
    if (visitor(obj) === true) return;
    for (const k of Object.keys(obj)) {
        const v = obj[k];
        if (v && typeof v === 'object') walkObject(v, visitor);
    }
}

async function searchYoutubeInnerTube(query) {
    try {
        const res = await axios.post(
            'https://music.youtube.com/youtubei/v1/search?prettyPrint=false',
            {
                context: { client: { hl: 'en', gl: 'ID', clientName: 'WEB_REMIX', clientVersion: '1.20261027.10.00' } },
                query,
                params: 'EgWKAQIIAWoMEA4QChADEAQQCRAF'
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
                    Origin: 'https://music.youtube.com',
                    'X-Youtube-Client-Name': '67',
                    'X-Youtube-Client-Version': '1.20261027.10.00'
                },
                timeout: 12000,
                responseType: 'json'
            }
        );
        let found = null;
        walkObject(res.data, (o) => {
            if (found) return true;
            const item = o.musicResponsiveListItemRenderer;
            if (!item) return;
            const vid = item.playlistItemData?.videoId
                || item.overlay?.musicItemThumbnailOverlayRenderer?.content?.musicPlayButtonRenderer?.playNavigationEndpoint?.watchEndpoint?.videoId;
            if (!vid) return;
            const runs0 = item.flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
            const runs1 = item.flexColumns?.[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
            const title = runs0.map((r) => r.text).join('').trim();
            const plain1 = runs1.map((r) => (r.text || '').trim()).filter((t) => t && t !== '•');
            const durText = [...plain1].reverse().find((t) => /^\d{1,2}:\d{2}(?::\d{2})?$/.test(t)) || null;
            const artist = plain1.find((t) => !/^song$/i.test(t) && !/^\d{1,2}:\d{2}(?::\d{2})?$/.test(t)) || 'YouTube Music';
            found = {
                id: vid,
                title: title || query,
                artist,
                url: `https://www.youtube.com/watch?v=${vid}`,
                duration: durText || '-',
                seconds: durText ? parseHmsToSeconds(durText) : 0,
                thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
                source: 'youtube'
            };
            return true;
        });
        if (found) return found;
    } catch {}

    try {
        const res = await axios.post(
            'https://www.youtube.com/youtubei/v1/search?prettyPrint=false',
            {
                context: { client: { hl: 'id', gl: 'ID', clientName: 'WEB', clientVersion: '2.20251027.01.00' } },
                query
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
                },
                timeout: 12000,
                responseType: 'json'
            }
        );
        let found = null;
        walkObject(res.data, (o) => {
            if (found) return true;
            const vr = o.videoRenderer;
            if (!vr?.videoId) return;
            const title = vr.title?.runs?.map((r) => r.text).join('').trim() || vr.title?.simpleText || query;
            const artist = vr.ownerText?.runs?.map((r) => r.text).join('').trim() || 'YouTube';
            const durText = vr.lengthText?.simpleText || null;
            found = {
                id: vr.videoId,
                title,
                artist,
                url: `https://www.youtube.com/watch?v=${vr.videoId}`,
                duration: durText || 'LIVE',
                seconds: durText ? parseHmsToSeconds(durText) : 0,
                thumbnail: `https://i.ytimg.com/vi/${vr.videoId}/hqdefault.jpg`,
                source: 'youtube'
            };
            return true;
        });
        if (found) return found;
    } catch {}

    try {
        const { stdout } = await execFileAsync(
            YTDLP_BIN,
            ['--flat-playlist', '--dump-single-json', '--no-warnings', `ytsearch1:${query}`],
            { timeout: 20000 }
        );
        const parsed = JSON.parse(stdout);
        const entry = parsed?.entries?.[0];
        if (entry?.id) {
            const sec = Number(entry.duration || 0);
            return {
                id: entry.id,
                title: entry.title || query,
                artist: entry.uploader || entry.channel || 'YouTube',
                url: `https://www.youtube.com/watch?v=${entry.id}`,
                duration: sec ? formatDuration(sec) : '-',
                seconds: sec,
                thumbnail: `https://i.ytimg.com/vi/${entry.id}/hqdefault.jpg`,
                source: 'youtube'
            };
        }
    } catch {}

    return null;
}

async function fetchYoutubeVideoMeta(videoId) {
    for (const c of PLAYER_CLIENTS) {
        try {
            const res = await axios.post(
                'https://www.youtube.com/youtubei/v1/player?prettyPrint=false',
                { ...c.ctx(), videoId, contentCheckOk: true, racyCheckOk: true },
                { headers: { 'Content-Type': 'application/json', 'User-Agent': c.ua, ...c.extra }, timeout: 10000, responseType: 'json' }
            );
            const vd = res.data?.videoDetails;
            if (vd?.title) {
                const sec = Number(vd.lengthSeconds || 0);
                return {
                    id: videoId,
                    title: vd.title,
                    artist: vd.author || 'YouTube',
                    url: `https://www.youtube.com/watch?v=${videoId}`,
                    duration: sec ? formatDuration(sec) : '-',
                    seconds: sec,
                    thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
                    source: 'youtube'
                };
            }
        } catch {}
    }
    return {
        id: videoId,
        title: `YouTube (${videoId})`,
        artist: 'YouTube',
        url: `https://www.youtube.com/watch?v=${videoId}`,
        duration: '-',
        seconds: 0,
        thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        source: 'youtube'
    };
}

async function resolveTracks(queryOrUrl, requestedBy = '') {
    const raw = String(queryOrUrl || '').trim();
    if (!raw) throw new Error('Masukkan judul lagu atau URL YouTube/playlist');

    if (isUrl(raw)) {
        const isYt = /(?:youtube\.com|youtu\.be)/i.test(raw);
        if (isYt) {
            const listId = extractYoutubePlaylistId(raw);
            const videoId = extractYoutubeVideoId(raw);
            const isExplicitPlaylist = /\/playlist\b/i.test(raw) || (listId && !videoId);

            if (isExplicitPlaylist && listId) {
                try {
                    const { stdout } = await execFileAsync(
                        YTDLP_BIN,
                        ['--flat-playlist', '--dump-single-json', '--no-warnings', '--playlist-end', String(MAX_PLAYLIST_TRACKS), raw],
                        { timeout: 25000, maxBuffer: 8 * 1024 * 1024 }
                    );
                    const parsed = JSON.parse(stdout);
                    const entries = Array.isArray(parsed?.entries) ? parsed.entries : [];
                    const tracks = entries
                        .filter((e) => e && (e.id || e.url))
                        .slice(0, MAX_PLAYLIST_TRACKS)
                        .map((e) => {
                            const vid = e.id || extractYoutubeVideoId(e.url);
                            const sec = Number(e.duration || 0);
                            return {
                                id: vid || e.url,
                                title: e.title || 'Unknown Title',
                                artist: e.uploader || e.channel || 'YouTube',
                                url: vid ? `https://www.youtube.com/watch?v=${vid}` : e.url,
                                duration: sec ? formatDuration(sec) : '-',
                                seconds: sec,
                                thumbnail: vid ? `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` : null,
                                source: 'youtube',
                                requestedBy
                            };
                        });
                    if (tracks.length) {
                        return { playlistTitle: parsed?.title || 'YouTube Playlist', tracks };
                    }
                } catch {}

                const pl = await yts({ listId });
                if (pl?.videos?.length) {
                    const tracks = pl.videos.slice(0, MAX_PLAYLIST_TRACKS).map((v) => ({
                        id: v.videoId,
                        title: v.title || 'Unknown Title',
                        artist: v.author?.name || 'YouTube',
                        url: `https://www.youtube.com/watch?v=${v.videoId}`,
                        duration: v.duration?.timestamp || formatDuration(v.duration?.seconds || 0),
                        seconds: Number(v.duration?.seconds || 0),
                        thumbnail: v.thumbnail || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
                        source: 'youtube',
                        requestedBy
                    }));
                    return { playlistTitle: pl.title || 'YouTube Playlist', tracks };
                }
                throw new Error('Playlist kosong atau tidak dapat diakses');
            }

            if (videoId) {
                const meta = await fetchYoutubeVideoMeta(videoId);
                return {
                    playlistTitle: null,
                    tracks: [{ ...meta, requestedBy }]
                };
            }
        }

        if (isDirectAudioUrl(raw)) {
            const name = decodeURIComponent(raw.split('?')[0].split('/').pop() || 'Audio Stream');
            return {
                playlistTitle: null,
                tracks: [{
                    id: raw,
                    title: name,
                    artist: 'Audio URL',
                    url: raw,
                    duration: 'STREAM',
                    seconds: 0,
                    thumbnail: null,
                    source: 'direct',
                    requestedBy
                }]
            };
        }

        const { stdout } = await execFileAsync(
            YTDLP_BIN,
            ['--dump-single-json', '--no-warnings', '--playlist-end', String(MAX_PLAYLIST_TRACKS), raw],
            { timeout: 25000, maxBuffer: 8 * 1024 * 1024 }
        );
        const info = JSON.parse(stdout);
        const list = Array.isArray(info?.entries) ? info.entries : [info];
        const tracks = list
            .filter(Boolean)
            .slice(0, MAX_PLAYLIST_TRACKS)
            .map((item) => {
                const sec = Number(item.duration || 0);
                return {
                    id: item.id || item.webpage_url || raw,
                    title: item.title || 'Audio',
                    artist: item.uploader || item.artist || item.channel || 'Audio',
                    url: item.webpage_url || item.original_url || raw,
                    directStreamUrl: item.url && /^https?:\/\//.test(item.url) ? item.url : undefined,
                    duration: sec ? formatDuration(sec) : '-',
                    seconds: sec,
                    thumbnail: item.thumbnail || null,
                    source: item.url && !Array.isArray(info?.entries) ? 'direct_ytdlp' : 'ytdlp',
                    requestedBy
                };
            });
        if (!tracks.length) throw new Error('Audio tidak ditemukan dari URL tersebut');
        return {
            playlistTitle: Array.isArray(info?.entries) ? (info.title || 'Playlist') : null,
            tracks
        };
    }

    const found = await searchYoutubeInnerTube(raw);
    if (!found) throw new Error(`Lagu "${raw}" tidak ditemukan`);
    return {
        playlistTitle: null,
        tracks: [{ ...found, requestedBy }]
    };
}

class CallMusicManager {
    constructor() {
        this.groupStates = new Map();
        this.attachedBridges = new WeakSet();
        this.joiningCallIds = new Set();
        this.joiningGroups = new Set();
        this.joiningPromises = new Map();
        this.voiceChatWarnedAt = new Map();
        this.externalAudioCalls = new Set();
        this.lastBridge = null;
    }

    _ensureExternalAudioMode(bridge, callId) {
        if (!bridge?.voip || !callId) return;
        if (this.externalAudioCalls.has(callId)) return;
        this.externalAudioCalls.add(callId);
        try {
            bridge.voip.setExternalAudioMode(callId, true);
        } catch {
            this.externalAudioCalls.delete(callId);
        }
    }

    _getBotPhoneLabel(sock) {
        const raw = String(sock?.authState?.creds?.me?.id || sock?.user?.id || '');
        const num = raw.split(':')[0].split('@')[0].replace(/\D/g, '');
        return num ? `+${num}` : 'nomor bot';
    }

    initBridge(sock) {
        const bridge = ensureVoipBridge(sock);
        this.lastBridge = bridge;
        try {
            const db = loadDb();
            if (db.sessions && Object.keys(db.sessions).length > 0) {
                bridge.hydratePersistedRecords?.(db.sessions);
            }
        } catch {}
        if (!this.attachedBridges.has(bridge)) {
            this.attachedBridges.add(bridge);
            this._wireBridgeEvents(bridge);
        }
        return bridge;
    }

    getActiveGroupSession(excludeGroupJid = null, bridgeArg = null) {
        for (const gJid of this.joiningGroups) {
            if (gJid && gJid !== excludeGroupJid) {
                return {
                    groupJid: gJid,
                    callId: null,
                    state: 'joining',
                    current: this.groupStates.get(gJid)?.current || null
                };
            }
        }

        const bridge = bridgeArg || this.lastBridge || global.__activeVoipBridge || null;
        if (bridge?.voip?.getCalls) {
            for (const call of bridge.voip.getCalls()) {
                if (!call || call.isEnded) continue;
                const chatJid = call.groupJid || (call.callId ? bridge.callIdToGroup?.get(call.callId) : null) || call.peerJid || null;
                if (!chatJid || chatJid === excludeGroupJid) continue;
                const cState = call.stateData?.state;
                const stForChat = this.groupStates.get(chatJid);
                const isParticipating =
                    cState === CallState.Active ||
                    cState === CallState.Connecting ||
                    (cState === CallState.Ringing && Boolean(call.relayData?.endpoints?.length)) ||
                    (stForChat && stForChat.callId === call.callId);
                if (isParticipating) {
                    return {
                        groupJid: chatJid,
                        callId: call.callId,
                        state: cState || 'active',
                        current: stForChat?.current || null
                    };
                }
            }
        }

        for (const [gJid, st] of this.groupStates.entries()) {
            if (!gJid || gJid === excludeGroupJid) continue;
            if (st.callId) {
                const call = bridge?.voip?.getCall?.(st.callId);
                if (call && call.isEnded) {
                    this._stopPlaybackResources(st);
                    st.callId = null;
                    st.current = null;
                    st.paused = false;
                } else if (!call && bridge?.voip && !st.current) {
                    st.callId = null;
                } else {
                    return {
                        groupJid: gJid,
                        callId: st.callId,
                        state: call?.stateData?.state || 'active',
                        current: st.current || null
                    };
                }
            }
            if (st.current) {
                return {
                    groupJid: gJid,
                    callId: st.callId || null,
                    state: 'playing',
                    current: st.current
                };
            }
        }

        return null;
    }

    _assertSingleGroupSession(groupJid, bridge = null) {
        const busy = this.getActiveGroupSession(groupJid, bridge);
        if (busy) {
            const err = new Error(
                `Bot sedang aktif di session call grup lain. Hanya 1 grup yang dapat menggunakan fitur call dalam 1 waktu.`
            );
            err.code = 'CALL_SESSION_BUSY';
            err.busySession = busy;
            throw err;
        }
    }

    _persistSessions(bridge) {
        try {
            const db = loadDb();
            db.sessions = bridge.exportPersistableRecords?.() || {};
            saveDb(db);
        } catch {}
    }

    _getState(groupJid) {
        let st = this.groupStates.get(groupJid);
        if (!st) {
            const cfg = getGroupCfg(groupJid);
            st = {
                groupJid,
                callId: null,
                queue: [],
                history: [],
                current: null,
                activePlaylist: null,
                paused: false,
                loop: cfg.loop,
                autoLoop: cfg.autoLoop,
                eq: cfg.eq,
                volume: cfg.volume,
                pcmChunks: [],
                remainder: Buffer.alloc(0),
                ffmpegProc: null,
                ytdlpProc: null,
                pacerTimer: null,
                streamEnded: false,
                prebuffered: false,
                fadeInRemaining: 0,
                playedSamples: 0,
                seekOffsetSec: 0,
                trackGeneration: 0,
                sock: null,
                bridge: null,
                lastNotifiedTrackId: null
            };
            this.groupStates.set(groupJid, st);
        }
        return st;
    }

    async _connectToGroupCall(bridge, groupJid, { call = null, callId = '', callCreator = '', isVideo = false, cause = 'group_call' } = {}) {
        const voip = bridge.voip;
        const live = bridge.getActiveCallForGroup(groupJid);
        if (live) {
            if (live.stateData?.state === CallState.Active) {
                return { status: 'already_active', callId: live.callId, call: live };
            }
            if (live.canAccept) {
                await voip.acceptCall(live.callId);
                await bridge.waitForCallActive(live.callId, 25000);
                return { status: 'accepted', callId: live.callId, call: voip.getCall(live.callId) };
            }
            if (live.stateData?.state === CallState.Connecting) {
                await bridge.waitForCallActive(live.callId, 25000);
                return { status: 'connected', callId: live.callId, call: voip.getCall(live.callId) };
            }
        }

        const targetCallId = call?.callId || callId;
        if (!targetCallId) {
            throw new Error('Call ID / Session ID tidak tersedia pada sinyal panggilan');
        }

        bridge.seedJoinableGroupCall({
            callId: targetCallId,
            callCreator: call?.callCreator || callCreator,
            groupJid,
            isVideo: Boolean(call?.isVideo ?? isVideo),
            cause
        });

        await voip.joinCall(targetCallId);
        await bridge.waitForCallActive(targetCallId, 25000);
        return { status: 'joined', callId: targetCallId, call: voip.getCall(targetCallId) };
    }

    async _handleAutoJoin(bridge, groupJid, opts = {}) {
        if (!groupJid) return;
        const cfg = getGroupCfg(groupJid);
        if (!cfg.autoJoin) return;
        if (opts.isVideo && !cfg.explicitAutoJoin) return;

        if (this.getActiveGroupSession(groupJid, bridge)) {
            return;
        }

        const stPre = this._getState(groupJid);
        const creator = opts.call?.callCreator || opts.callCreator || '';
        const creatorIsPrivileged = Boolean(
            creator &&
            !String(creator).endsWith('@g.us') &&
            (Boolean(global.isCreator?.(creator)) || Boolean(global.isPrem?.(creator)))
        );
        if (!cfg.explicitAutoJoin && stPre.queue.length === 0 && !creatorIsPrivileged) {
            return;
        }

        const targetCallId = opts.call?.callId || opts.callId || '';
        if (targetCallId && bridge.isCallConflicted?.(targetCallId)) return;
        if (this.joiningGroups.has(groupJid)) return;
        if (targetCallId && this.joiningCallIds.has(targetCallId)) return;

        if (bridge.getActiveCallForGroup(groupJid)?.stateData?.state === CallState.Active) return;

        this.joiningGroups.add(groupJid);
        if (targetCallId) this.joiningCallIds.add(targetCallId);

        try {
            const res = await this._connectToGroupCall(bridge, groupJid, opts);
            const activeCallId = res.callId;
            const st = this._getState(groupJid);
            st.callId = activeCallId;
            st.sock = bridge.sock;
            st.bridge = bridge;
            try { this._ensureExternalAudioMode(bridge, activeCallId); } catch {}
            console.log('[VOIP AUTO-JOIN] Connected:', activeCallId, 'group:', groupJid, 'via:', opts.cause || 'incoming');

            const activeCall = bridge.voip.getCall(activeCallId);
            if (activeCall?.stateData?.state === CallState.Active && !st.current && st.queue.length > 0) {
                this._startNextTrack(st).catch(() => {});
            }

            if (res.status !== 'already_active' && bridge.sock?.sendMessage) {
                const label = opts.isVoiceChat ? 'VOICE CHAT GRUP' : 'CALL AUDIO GRUP';
                const extraLine = st.queue.length > 0
                    ? `Memulai pemutaran *${st.queue.length} lagu* di antrean!`
                    : `Ketik *.callplay <judul/link>* atau *.callplaylist* untuk memutar musik.`;
                await bridge.sock.sendMessage(groupJid, {
                    text: formatCallBox(`ᴀᴜᴛᴏ-ᴊᴏɪɴ ${label}`, [
                        ['sᴛᴀᴛᴜs', '*ʙᴏᴛ ᴏᴛᴏᴍᴀᴛɪs ᴍᴀsᴜᴋ ᴋᴇ sᴇsɪ ᴀᴜᴅɪᴏ ɢʀᴜᴘ*'],
                        ['ɪɴғᴏ', extraLine]
                    ])
                }).catch(() => {});
            }
        } catch (err) {
            const errMsg = String(err?.message || err);
            console.error('[CALLVOIP AUTO-JOIN ERROR]', groupJid, targetCallId || '-', errMsg);
            const lastWarn = this.voiceChatWarnedAt.get(groupJid) || 0;
            if (Date.now() - lastWarn >= 180000 && bridge.sock?.sendMessage) {
                this.voiceChatWarnedAt.set(groupJid, Date.now());
                const hint = /409|accepted_elsewhere/i.test(errMsg)
                    ? formatCallBox('ᴀᴜᴛᴏ-ᴊᴏɪɴ ᴅɪʟᴇᴡᴀᴛɪ', [
                        ['sᴛᴀᴛᴜs', '*ᴀᴋᴜɴ ᴜᴛᴀᴍᴀ ʙᴏᴛ sᴇᴅᴀɴɢ ʙᴇʀᴀᴅᴀ ᴅɪ ᴘᴀɴɢɢɪʟᴀɴ (`409`)*'],
                        ['sᴏʟᴜsɪ', 'ᴋᴇʟᴜᴀʀᴋᴀɴ ʜᴘ ᴜᴛᴀᴍᴀ ʙᴏᴛ ᴅᴀʀɪ ᴠᴏɪᴄᴇ ᴄʜᴀᴛ ᴀɢᴀʀ ʙᴏᴛ ᴅᴀᴘᴀᴛ ᴍᴀsᴜᴋ']
                    ])
                    : formatCallBox('ᴀᴜᴛᴏ-ᴊᴏɪɴ ɢᴀɢᴀʟ', [
                        ['sᴛᴀᴛᴜs', `*ᴛᴇʀᴅᴇᴛᴇᴋsɪ ${opts.isVoiceChat ? 'ᴠᴏɪᴄᴇ ᴄʜᴀᴛ' : 'ᴄᴀʟʟ ᴀᴜᴅɪᴏ'} ɢʀᴜᴘ*`],
                        ['ᴋᴇɴᴅᴀʟᴀ', errMsg],
                        ['sᴏʟᴜsɪ', 'ᴋᴇᴛɪᴋ *.calljoin* sᴀᴀᴛ sᴇsɪ ᴀᴜᴅɪᴏ ɢʀᴜᴘ ᴍᴀsɪʜ ʙᴇʀʟᴀɴɢsᴜɴɢ']
                    ]);
                await bridge.sock.sendMessage(groupJid, { text: hint }).catch(() => {});
            }
        } finally {
            this.joiningGroups.delete(groupJid);
            if (targetCallId) this.joiningCallIds.delete(targetCallId);
        }
    }

    _wireBridgeEvents(bridge) {
        bridge.on('group_call_incoming', async ({ call }) => {
            this._persistSessions(bridge);
            const groupJid = call?.groupJid;
            if (!groupJid) return;
            await this._handleAutoJoin(bridge, groupJid, {
                call,
                callId: call.callId,
                callCreator: call.callCreator,
                isVideo: !!call.isVideo,
                isVoiceChat: false,
                cause: 'group_call_incoming'
            });
        });

        bridge.on('group_call_state', ({ call }) => {
            this._persistSessions(bridge);
            const groupJid = call?.groupJid;
            if (!groupJid) return;
            const st = this.groupStates.get(groupJid);
            if (st && st.callId === call.callId && call.stateData?.state === CallState.Active) {
                this._ensureExternalAudioMode(bridge, call.callId);
                try { bridge.voip.setMute(call.callId, st.volume <= 0 || st.paused); } catch {}
                if (!st.current && st.queue.length > 0) {
                    this._startNextTrack(st).catch(() => {});
                }
            }
        });

        bridge.on('group_voice_chat_detected', async ({ groupJid, record }) => {
            this._persistSessions(bridge);
            if (!groupJid) return;
            const callId = record?.callId || record?.sessionId || '';
            if (!callId) {
                const cfg = getGroupCfg(groupJid);
                if (!cfg.explicitAutoJoin) return;
                if (this.getActiveGroupSession(groupJid, bridge)) return;
                const lastWarn = this.voiceChatWarnedAt.get(groupJid) || 0;
                if (Date.now() - lastWarn < 180000) return;
                this.voiceChatWarnedAt.set(groupJid, Date.now());
                if (bridge.sock?.sendMessage) {
                    await bridge.sock.sendMessage(groupJid, {
                        text: formatCallBox('ᴠᴏɪᴄᴇ ᴄʜᴀᴛ ᴛᴇʀᴅᴇᴛᴇᴋsɪ', [
                            ['sᴜᴍʙᴇʀ', record?.source || 'notif'],
                            ['sᴛᴀᴛᴜs', 'ᴍᴇɴᴜɴɢɢᴜ ɪᴅ sᴇsɪ ᴘᴀɴɢɢɪʟᴀɴ ᴀɢᴀʀ ʙᴏᴛ ᴅᴀᴘᴀᴛ ʙᴇʀɢᴀʙᴜɴɢ'],
                            ['ᴘᴇʀɪɴᴛᴀʜ', 'ᴋᴇᴛɪᴋ *.calljoin* ᴜɴᴛᴜᴋ ᴍᴇɴᴄᴏʙᴀ ᴍᴀsᴜᴋ']
                        ])
                    }).catch(() => {});
                }
                return;
            }
            await this._handleAutoJoin(bridge, groupJid, {
                callId,
                callCreator: record?.callCreator || record?.participant || '',
                isVideo: Boolean(record?.isVideo || record?.mediaType === 2 || record?.mediaType === 'video'),
                isVoiceChat: Boolean(record?.isVoiceChat ?? true),
                cause: record?.source || 'voice_chat'
            });
        });

        bridge.on('group_voice_chat_ended', ({ groupJid }) => {
            if (!groupJid) return;
            bridge.clearVoiceChatRecord?.(groupJid);
            this._persistSessions(bridge);
        });

        bridge.on('group_call_ended', ({ call, reason }) => {
            if (call?.callId) this.externalAudioCalls.delete(call.callId);
            this._persistSessions(bridge);
            const groupJid = call?.groupJid;
            if (!groupJid) return;
            const st = this.groupStates.get(groupJid);
            if (!st || st.callId !== call.callId) return;

            this._stopPlaybackResources(st);
            st.callId = null;
            st.current = null;
            st.queue = [];
            st.activePlaylist = null;
            st.paused = false;
            try { groupCallHelper?.clearCallSession?.(groupJid); } catch {}

            if (reason && reason !== EndCallReason.UserEnded && st.sock?.sendMessage) {
                const reasonText = reason === EndCallReason.Invisible
                    ? 'ʙᴏᴛ ᴛᴇʀᴘᴜᴛᴜs ᴅᴀʀɪ sᴇsɪ sᴜᴀʀᴀ (ɪɴᴠɪsɪʙʟᴇ), ᴋᴇᴛɪᴋ *.calljoin* ᴜɴᴛᴜᴋ ɢᴀʙᴜɴɢ ʟᴀɢɪ'
                    : `sᴇsɪ ᴘᴀɴɢɢɪʟᴀɴ sᴜᴀʀᴀ ɢʀᴜᴘ ʙᴇʀᴀᴋʜɪʀ (${reason})`;
                st.sock.sendMessage(groupJid, {
                    text: formatCallBox('sᴇsɪ ᴄᴀʟʟ ʙᴇʀᴀᴋʜɪʀ', [
                        ['sᴛᴀᴛᴜs', reasonText],
                        ['ɪɴғᴏ', 'sᴇssɪᴏɴ ᴄᴀʟʟ ɢʀᴜᴘ ᴛᴇʟᴀʜ ᴅɪʟᴇᴘᴀs']
                    ])
                }).catch(() => {});
            }
        });
    }

    async joinGroupCall(sock, groupJid, opts = {}) {
        const existingPromise = this.joiningPromises.get(groupJid);
        if (existingPromise) {
            return existingPromise;
        }
        const runPromise = this._joinGroupCallInternal(sock, groupJid, opts)
            .finally(() => {
                if (this.joiningPromises.get(groupJid) === runPromise) {
                    this.joiningPromises.delete(groupJid);
                }
            });
        this.joiningPromises.set(groupJid, runPromise);
        return runPromise;
    }

    async _joinGroupCallInternal(sock, groupJid, opts = {}) {
        const bridge = this.initBridge(sock);
        this._assertSingleGroupSession(groupJid, bridge);
        const voip = bridge.voip;
        const st = this._getState(groupJid);
        st.sock = sock;
        st.bridge = bridge;

        const live = bridge.getActiveCallForGroup(groupJid);
        if (live && !opts.forceStart) {
            if (live.stateData?.state === CallState.Active) {
                st.callId = live.callId;
                this._ensureExternalAudioMode(bridge, live.callId);
                return { status: 'already_active', callId: live.callId, call: live };
            }
            if (live.canAccept) {
                await voip.acceptCall(live.callId);
                await bridge.waitForCallActive(live.callId, 25000);
                st.callId = live.callId;
                this._ensureExternalAudioMode(bridge, live.callId);
                return { status: 'accepted', callId: live.callId, call: voip.getCall(live.callId) };
            }
            if (live.stateData?.state === CallState.Ringing && live.relayData?.endpoints?.length) {
                st.callId = live.callId;
                return { status: 'started_vc_lobby', callId: live.callId, call: live };
            }
            await bridge.waitForCallActive(live.callId, 25000);
            st.callId = live.callId;
            this._ensureExternalAudioMode(bridge, live.callId);
            return { status: 'connected', callId: live.callId, call: voip.getCall(live.callId) };
        }

        const tracked = bridge.getTrackedCallRecord(groupJid);
        if (tracked?.callId && tracked.joinable !== false && !opts.forceStart) {
            if (bridge.isCallConflicted?.(tracked.callId)) {
                throw new Error(
                    'Perangkat utama/lain dari akun bot sudah berada di panggilan/Voice Chat ini (`409` / `accepted_elsewhere`).\n' +
                    '💡 Keluarkan HP utama bot dari Voice Chat grup terlebih dahulu, lalu ketik *.calljoin* atau mulai Voice Chat baru.'
                );
            }
            try {
                bridge.seedJoinableGroupCall({
                    callId: tracked.callId,
                    callCreator: tracked.callCreator,
                    groupJid,
                    isVideo: !!tracked.isVideo,
                    cause: 'tracked_group_call'
                });
                bridge.prepareJoinableCallForRejoin?.(tracked.callId);
                await voip.joinCall(tracked.callId);
                await bridge.waitForCallActive(tracked.callId, 25000);
                st.callId = tracked.callId;
                this._ensureExternalAudioMode(bridge, tracked.callId);
                this._persistSessions(bridge);
                return { status: 'joined', callId: tracked.callId, call: voip.getCall(tracked.callId) };
            } catch (err) {
                const errMsg = String(err?.message || err);
                if (/409|accepted_elsewhere/i.test(errMsg)) {
                    throw new Error(errMsg);
                }
                if (/relay_lost|setup_failed|group_call_ended|timeout|404|410|412/i.test(errMsg)) {
                    tracked.joinable = false;
                }
                if (!opts.allowRingingOffer && !opts.preQueueOnIdle) {
                    throw new Error(
                        `Gagal join ke sesi audio grup sebelumnya (${errMsg}).\n` +
                        `Pastikan Voice Chat / Call Audio grup masih berlangsung.`
                    );
                }
            }
        }

        const botLabel = this._getBotPhoneLabel(sock);
        const vcRec = bridge.getVoiceChatRecord(groupJid);
        const vcCallId = vcRec?.callId || vcRec?.sessionId || '';
        if (vcRec && Date.now() - vcRec.detectedAt < 30 * 60 * 1000 && !opts.forceStart) {
            if (vcCallId && vcCallId !== tracked?.callId) {
                if (bridge.isCallConflicted?.(vcCallId)) {
                    throw new Error(
                        'Perangkat utama/lain dari akun bot sudah berada di Voice Chat ini (`409` / `accepted_elsewhere`).\n' +
                        '💡 Keluarkan HP utama bot dari Voice Chat grup terlebih dahulu.'
                    );
                }
                try {
                    bridge.seedJoinableGroupCall({
                        callId: vcCallId,
                        callCreator: vcRec.callCreator || vcRec.participant,
                        groupJid,
                        isVideo: Boolean(vcRec.isVideo || vcRec.mediaType === 2 || vcRec.mediaType === 'video'),
                        cause: vcRec.source || 'voice_chat'
                    });
                    bridge.prepareJoinableCallForRejoin?.(vcCallId);
                    await voip.joinCall(vcCallId);
                    await bridge.waitForCallActive(vcCallId, 25000);
                    st.callId = vcCallId;
                    this._ensureExternalAudioMode(bridge, vcCallId);
                    this._persistSessions(bridge);
                    return { status: 'joined', callId: vcCallId, call: voip.getCall(vcCallId) };
                } catch (err) {
                    const errMsg = String(err?.message || err);
                    if (/409|accepted_elsewhere/i.test(errMsg)) {
                        throw new Error(errMsg);
                    }
                    if (/relay_lost|setup_failed|group_call_ended|timeout|404|410|412/i.test(errMsg)) {
                        bridge.clearVoiceChatRecord?.(groupJid);
                    }
                    if (!opts.allowRingingOffer && !opts.preQueueOnIdle) {
                        throw new Error(
                            `Voice Chat grup terdeteksi (ID: ${vcCallId}), namun gagal tersambung: ${errMsg}\n` +
                            `Pastikan Voice Chat masih aktif atau undang nomor bot (*${botLabel}*).`
                        );
                    }
                }
            }
            if (!opts.allowRingingOffer && !opts.preQueueOnIdle) {
                throw new Error(
                    `Terdeteksi Voice Chat di grup ini, tetapi WhatsApp belum mengirim Call ID yang dapat di-join oleh companion (*${botLabel}*).\n` +
                    `Coba mulai ulang Voice Chat atau pilih nomor bot (*${botLabel}*) saat panggilan grup berlangsung.`
                );
            }
        }

        if (opts.preQueueOnIdle && !opts.allowRingingOffer) {
            return { status: 'waiting_for_vc', callId: null, botLabel };
        }

        if (opts.allowRingingOffer) {
            try {
                const vc = await bridge.startVoiceChat(groupJid, {
                    explicitJids: opts.participants,
                    isVideo: !!opts.isVideo,
                    allowRingingOffer: true
                });
                st.callId = vc.callId;
                this._persistSessions(bridge);
                if (vc.call?.stateData?.state === CallState.Active) {
                    this._ensureExternalAudioMode(bridge, vc.callId);
                }
                return { status: vc.status, callId: vc.callId, call: vc.call };
            } catch (err) {
                throw new Error(
                    `Gagal membuka panggilan grup (${err?.message || err}).\n\n` +
                    '📌 *Cara aman agar bot masuk otomatis (tanpa ringing & bebas batasan):*\n' +
                    `1. Mulai *Voice Chat (Obrolan Suara)* langsung dari header grup WhatsApp (ikon gelombang suara).\n` +
                    `2. Atau mulai *Call Audio Grup* dengan menyertakan nomor bot (*${botLabel}*).`
                );
            }
        }

        throw new Error(
            `Belum ada Voice Chat / Call Audio grup aktif yang terdeteksi di grup ini.\n\n` +
            '📌 *Cara agar bot otomatis masuk (tanpa ringing & aman dari batasan WhatsApp):*\n' +
            `1. Mulai *Voice Chat (Obrolan Suara)* di header grup WhatsApp (ikon gelombang suara), atau mulai *Call Audio Grup* dengan menyertakan nomor bot (*${botLabel}*).\n` +
            '2. Auto-Join otomatis akan langsung masuk begitu Voice Chat grup dimulai!'
        );
    }

    async _resolveGroupParticipants(sock, groupJid, explicitJids) {
        const bridge = this.initBridge(sock);
        return bridge.resolveGroupParticipantsToLids(groupJid, explicitJids);
    }

    async leaveGroupCall(sock, groupJid) {
        const bridge = this.initBridge(sock);
        const st = this._getState(groupJid);
        this._stopPlaybackResources(st);
        st.current = null;
        st.queue = [];
        st.activePlaylist = null;
        st.paused = false;

        const live = bridge.getActiveCallForGroup(groupJid);
        const targetId = live?.callId || st.callId;
        st.callId = null;
        try { groupCallHelper?.clearCallSession?.(groupJid); } catch {}

        if (!targetId) {
            return false;
        }
        this.externalAudioCalls.delete(targetId);
        await bridge.voip.leaveCall(targetId).catch(() => {});
        return true;
    }

    async playTracks(sock, groupJid, tracks, opts = {}) {
        const bridge = this.initBridge(sock);
        this._assertSingleGroupSession(groupJid, bridge);
        const st = this._getState(groupJid);
        st.sock = sock;
        st.bridge = bridge;

        let waitingForVc = false;
        let botLabel = this._getBotPhoneLabel(sock);
        const live = bridge.getActiveCallForGroup(groupJid);
        const isLiveActiveOrLobby = live && (
            live.stateData?.state === CallState.Active ||
            (live.stateData?.state === CallState.Ringing && live.relayData?.endpoints?.length)
        );
        if (!live || !isLiveActiveOrLobby) {
            const joined = await this.joinGroupCall(sock, groupJid, {
                startIfNone: false,
                preQueueOnIdle: true,
                allowRingingOffer: !!opts.allowRingingOffer,
                participants: opts.participants
            });
            if (joined.status === 'waiting_for_vc') {
                waitingForVc = true;
                botLabel = joined.botLabel || botLabel;
            } else {
                st.callId = joined.callId;
            }
        } else {
            st.callId = live.callId;
            if (live.stateData?.state === CallState.Active) {
                this._ensureExternalAudioMode(bridge, live.callId);
            }
        }

        if (!tracks || !tracks.length) {
            throw new Error('Tidak ada lagu untuk diputar');
        }

        if (opts.isPlaylist || opts.playlistName) {
            st.activePlaylist = opts.playlistName || st.activePlaylist || 'Playlist';
            const cfg = getGroupCfg(groupJid);
            if (cfg.autoLoop && st.loop === 'off') {
                st.loop = 'queue';
            }
        }

        if (waitingForVc) {
            st.queue.push(...tracks);
            return {
                action: 'queued_waiting_vc',
                track: tracks[0],
                queuedCount: tracks.length,
                queueLength: st.queue.length,
                loop: st.loop,
                botLabel
            };
        }

        const currentCall = st.callId ? bridge.voip.getCall(st.callId) : null;
        const isLobbyWaiting = currentCall && currentCall.stateData?.state !== CallState.Active;
        if (isLobbyWaiting) {
            st.queue.push(...tracks);
            return { action: 'queued_lobby', track: tracks[0], queuedCount: tracks.length, queueLength: st.queue.length, loop: st.loop };
        }

        if (opts.playNow && st.current) {
            st.queue.unshift(...tracks);
            await this._startNextTrack(st);
            return { action: 'playing_now', track: st.current, queuedCount: tracks.length, loop: st.loop };
        }

        const wasIdle = !st.current;
        st.queue.push(...tracks);
        if (wasIdle) {
            await this._startNextTrack(st);
            return { action: 'started', track: st.current, queuedCount: tracks.length, loop: st.loop };
        }

        return { action: 'queued', track: tracks[0], queuedCount: tracks.length, queueLength: st.queue.length, loop: st.loop };
    }

    async playPlaylist(sock, groupJid, playlistName, opts = {}) {
        const bridge = sock ? this.initBridge(sock) : null;
        this._assertSingleGroupSession(groupJid, bridge);
        const key = String(playlistName || '').trim().toLowerCase();
        const playlists = this.getPlaylists(groupJid);
        const list = playlists[key];
        if (!list || !list.length) {
            throw new Error(`Playlist "${playlistName || '-'}" tidak ditemukan atau masih kosong.`);
        }

        let startIdx = 0;
        const startTarget = opts.startTarget;
        if (startTarget !== undefined && startTarget !== null && String(startTarget).trim() !== '') {
            const rawTarget = String(startTarget).trim();
            if (/^\d+$/.test(rawTarget)) {
                const idx = Number(rawTarget) - 1;
                if (idx < 0 || idx >= list.length) {
                    throw new Error(`Nomor lagu #${rawTarget} tidak ada di playlist "${key}" (total ${list.length} lagu).`);
                }
                startIdx = idx;
            } else {
                const qLower = rawTarget.toLowerCase();
                const foundIdx = list.findIndex((t) =>
                    String(t.title || '').toLowerCase().includes(qLower) ||
                    String(t.artist || '').toLowerCase().includes(qLower)
                );
                if (foundIdx < 0) {
                    throw new Error(`Lagu "${rawTarget}" tidak ditemukan di playlist "${key}".`);
                }
                startIdx = foundIdx;
            }
        }

        const ordered = startIdx > 0
            ? [...list.slice(startIdx), ...list.slice(0, startIdx)]
            : [...list];

        const cloned = ordered.map((t, idx) => ({
            ...t,
            requestedBy: opts.requestedBy || t.addedBy || '',
            playlistName: key,
            _announceOnStart: idx > 0
        }));

        const res = await this.playTracks(sock, groupJid, cloned, {
            playNow: opts.playNow !== undefined ? opts.playNow : startIdx > 0,
            autoStartCall: opts.autoStartCall !== false,
            isPlaylist: true,
            playlistName: key
        });
        return { ...res, playlistKey: key, startIndex: startIdx + 1, totalTracks: list.length };
    }

    async _startNextTrack(st, seekSec = 0) {
        this._stopPlaybackResources(st);
        const bridge = st.bridge;
        const voip = bridge?.voip;
        const call = st.callId ? voip?.getCall(st.callId) : null;
        if (!call || call.isEnded) {
            st.current = null;
            st.queue = [];
            return;
        }

        const next = st.queue.shift();
        if (!next) {
            st.current = null;
            st.paused = false;
            return;
        }

        st.current = next;
        st.paused = false;
        st.playedSamples = Math.floor(seekSec * SAMPLE_RATE);
        st.seekOffsetSec = seekSec;
        st.prebuffered = false;
        st.fadeInRemaining = seekSec === 0 ? FADE_IN_SAMPLES : 0;
        const gen = ++st.trackGeneration;

        try {
            this._ensureExternalAudioMode(bridge, st.callId);
            voip.setMute(st.callId, st.volume <= 0);
        } catch {}

        let streamInput;
        try {
            streamInput = await this._resolveStreamInput(next);
        } catch (err) {
            if (st.sock?.sendMessage) {
                st.sock.sendMessage(st.groupJid, {
                    text: formatCallBox('ɢᴀɢᴀʟ ᴍᴇᴍᴜᴀᴛ ʟᴀɢᴜ', [
                        ['ᴊᴜᴅᴜʟ', next.title],
                        ['ᴋᴇɴᴅᴀʟᴀ', err?.message || err],
                        ['sᴛᴀᴛᴜs', 'ᴍᴇʟᴀɴᴊᴜᴛᴋᴀɴ ᴋᴇ ʟᴀɢᴜ ʙᴇʀɪᴋᴜᴛɴʏᴀ...']
                    ])
                }).catch(() => {});
            }
            if (gen === st.trackGeneration) {
                this._cleanupTrackTemp(next);
                await this._startNextTrack(st);
            }
            return;
        }

        if (gen !== st.trackGeneration) return;

        if (seekSec === 0 && st.lastNotifiedTrackId !== `${gen}:${next.id}` && next._announceOnStart && st.sock?.sendMessage) {
            st.lastNotifiedTrackId = `${gen}:${next.id}`;
            st.sock.sendMessage(st.groupJid, {
                text: formatCallBox('ᴍᴇᴍᴜᴛᴀʀ sᴇᴋᴀʀᴀɴɢ', [
                    ['ᴊᴜᴅᴜʟ', next.title],
                    ['ᴀʀᴛɪs', next.artist || '-'],
                    ['ᴅᴜʀᴀsɪ', next.duration || '-'],
                    next.requestedBy ? ['ʀᴇǫᴜᴇsᴛ', `@${next.requestedBy.split('@')[0]}`] : null
                ]),
                mentions: next.requestedBy ? [next.requestedBy] : []
            }).catch(() => {});
        }

        this._spawnAudioPipeline(st, next, streamInput, seekSec, gen);
    }

    async _resolveStreamInput(track) {
        if (track.source === 'local' && track.localPath) {
            return { mode: 'file', url: track.localPath };
        }
        if (track.source === 'direct') {
            return { mode: 'url', url: track.url };
        }
        if (track.source === 'direct_ytdlp' && track.directStreamUrl) {
            return { mode: 'url', url: track.directStreamUrl };
        }
        if (track.source === 'youtube' && track.id) {
            return resolveYoutubeAudioStream(track.id, track.url);
        }
        try {
            const { stdout } = await execFileAsync(
                YTDLP_BIN,
                ['-f', 'bestaudio', '-g', '--no-playlist', '--no-warnings', track.url],
                { timeout: 20000 }
            );
            const directUrl = String(stdout || '').trim().split('\n')[0]?.trim();
            if (directUrl && isUrl(directUrl)) return { mode: 'url', url: directUrl };
        } catch {}
        return { mode: 'ytdlp_pipe', url: track.url };
    }

    _spawnAudioPipeline(st, track, streamInput, seekSec, gen) {
        st.pcmChunks = [];
        st.remainder = Buffer.alloc(0);
        st.streamEnded = false;
        st.prebuffered = false;

        const filterChain = getEqPresetChain(st.eq);
        const ffArgs = ['-hide_banner', '-loglevel', 'error'];
        if (seekSec > 0 && streamInput.mode !== 'ytdlp_pipe') {
            ffArgs.push('-ss', String(seekSec));
        }

        if (streamInput.mode === 'ytdlp_pipe') {
            const ytdlp = spawn(YTDLP_BIN, ['-f', 'bestaudio/best', '-q', '-o', '-', '--no-playlist', '--no-warnings', streamInput.url], {
                stdio: ['ignore', 'pipe', 'pipe']
            });
            st.ytdlpProc = ytdlp;
            ffArgs.push('-i', 'pipe:0');
            if (seekSec > 0) ffArgs.push('-ss', String(seekSec));
            ffArgs.push('-af', filterChain, '-vn', '-ac', '1', '-ar', String(SAMPLE_RATE), '-f', 'f32le', 'pipe:1');

            const ff = spawn(FFMPEG_BIN, ffArgs, { stdio: ['pipe', 'pipe', 'pipe'] });
            st.ffmpegProc = ff;
            ytdlp.stdout.pipe(ff.stdin);
            ff.stdin.on('error', () => {});
            ytdlp.on('error', () => {});
            ytdlp.stderr.on('data', () => {});
            this._wireFfmpegProcess(st, ff, track, streamInput, gen);
            return;
        }

        if (streamInput.mode === 'url') {
            ffArgs.push('-reconnect', '1', '-reconnect_streamed', '1', '-reconnect_delay_max', '5');
            if (streamInput.userAgent) {
                ffArgs.push('-user_agent', streamInput.userAgent);
            }
        }
        ffArgs.push('-i', streamInput.url, '-af', filterChain, '-vn', '-ac', '1', '-ar', String(SAMPLE_RATE), '-f', 'f32le', 'pipe:1');

        const ff = spawn(FFMPEG_BIN, ffArgs, { stdio: ['ignore', 'pipe', 'pipe'] });
        st.ffmpegProc = ff;
        this._wireFfmpegProcess(st, ff, track, streamInput, gen);
    }

    _wireFfmpegProcess(st, ff, track, streamInput, gen) {
        let stderrText = '';

        ff.stdout.on('data', (buf) => {
            if (gen !== st.trackGeneration) return;
            const combined = st.remainder.length > 0 ? Buffer.concat([st.remainder, buf]) : buf;
            let offset = 0;
            while (offset + CHUNK_BYTES <= combined.length) {
                const slice = combined.subarray(offset, offset + CHUNK_BYTES);
                const copy = Buffer.allocUnsafe(CHUNK_BYTES);
                slice.copy(copy);
                st.pcmChunks.push(new Float32Array(copy.buffer, copy.byteOffset, CHUNK_SAMPLES));
                offset += CHUNK_BYTES;
            }
            st.remainder = offset < combined.length ? Buffer.from(combined.subarray(offset)) : Buffer.alloc(0);

            if (st.pcmChunks.length >= MAX_LOCAL_CHUNKS) {
                try { ff.stdout.pause(); } catch {}
            }
        });

        ff.stderr.on('data', (chunk) => {
            stderrText = (stderrText + chunk.toString()).slice(-1024);
        });

        ff.on('error', (err) => {
            if (gen !== st.trackGeneration) return;
            console.error('[CALLVOIP FFMPEG ERROR]', err?.message || err);
            st.streamEnded = true;
        });

        ff.on('close', (code) => {
            if (gen !== st.trackGeneration) return;
            if (st.remainder.length >= 4) {
                const sampleCount = Math.floor(st.remainder.length / 4);
                const tail = new Float32Array(sampleCount);
                for (let i = 0; i < sampleCount; i++) {
                    tail[i] = st.remainder.readFloatLE(i * 4);
                }
                st.pcmChunks.push(tail);
            }
            st.remainder = Buffer.alloc(0);

            if (code !== 0 && streamInput.mode === 'url' && track.source === 'youtube' && st.playedSamples === Math.floor(st.seekOffsetSec * SAMPLE_RATE)) {
                console.warn('[CALLVOIP] Direct stream failed, falling back to yt-dlp pipe:', stderrText.trim());
                this._spawnAudioPipeline(st, track, { mode: 'ytdlp_pipe', url: track.url }, st.seekOffsetSec, gen);
                return;
            }
            st.streamEnded = true;
        });

        this._startPacer(st, gen);
    }

    _startPacer(st, gen) {
        if (st.pacerTimer) {
            clearInterval(st.pacerTimer);
            st.pacerTimer = null;
        }

        st.pacerTimer = setInterval(() => {
            if (gen !== st.trackGeneration) {
                clearInterval(st.pacerTimer);
                st.pacerTimer = null;
                return;
            }
            const voip = st.bridge?.voip;
            const call = st.callId ? voip?.getCall(st.callId) : null;
            if (!call || call.isEnded) {
                this._stopPlaybackResources(st);
                return;
            }
            if (st.paused) return;

            if (!st.prebuffered) {
                if (st.pcmChunks.length < MIN_PREBUFFER_CHUNKS && !st.streamEnded) return;
                st.prebuffered = true;
            }

            while (st.pcmChunks.length > 0 && voip.getLiveBufferMs(st.callId) < TARGET_BUFFER_MS) {
                const chunk = st.pcmChunks.shift();
                const gain = computeVolumeGain(st.volume);
                const needsFade = st.fadeInRemaining > 0;
                if (gain === 0) {
                    if (needsFade) st.fadeInRemaining = Math.max(0, st.fadeInRemaining - chunk.length);
                    voip.feedLiveAudio(st.callId, new Float32Array(chunk.length));
                } else if (needsFade || Math.abs(gain - 1) > 0.01) {
                    const scaled = new Float32Array(chunk.length);
                    for (let i = 0; i < chunk.length; i++) {
                        let sampleGain = gain;
                        if (st.fadeInRemaining > 0) {
                            const progress = 1 - (st.fadeInRemaining / FADE_IN_SAMPLES);
                            sampleGain *= Math.max(0, Math.min(1, progress));
                            st.fadeInRemaining--;
                        }
                        scaled[i] = softLimitSample(chunk[i] * sampleGain);
                    }
                    voip.feedLiveAudio(st.callId, scaled);
                } else {
                    voip.feedLiveAudio(st.callId, chunk);
                }
                st.playedSamples += chunk.length;
            }

            if (st.pcmChunks.length < MAX_LOCAL_CHUNKS / 2 && st.ffmpegProc?.stdout?.isPaused?.()) {
                try { st.ffmpegProc.stdout.resume(); } catch {}
            }

            if (st.streamEnded && st.pcmChunks.length === 0 && voip.getLiveBufferMs(st.callId) <= 5) {
                this._onTrackFinished(st, gen).catch((err) => {
                    console.error('[CALLVOIP NEXT TRACK ERROR]', err?.message || err);
                });
            }
        }, 20);
    }

    _pushHistory(st, track) {
        if (!track) return;
        const copy = { ...track };
        delete copy._announceOnStart;
        st.history.unshift(copy);
        if (st.history.length > MAX_HISTORY_TRACKS) {
            st.history.length = MAX_HISTORY_TRACKS;
        }
    }

    async _onTrackFinished(st, gen) {
        if (gen !== st.trackGeneration) return;
        const finished = st.current;
        this._stopPlaybackResources(st);

        if (finished) {
            this._pushHistory(st, finished);
            if (st.loop === 'track') {
                st.queue.unshift({ ...finished, _announceOnStart: false });
            } else if (st.loop === 'queue') {
                const isSingleRepeat = st.queue.length === 0;
                st.queue.push({ ...finished, _announceOnStart: !isSingleRepeat });
            } else {
                this._cleanupTrackTemp(finished);
            }
        }

        if (st.queue.length > 0) {
            st.queue[0]._announceOnStart = st.queue[0]._announceOnStart ?? true;
            await this._startNextTrack(st);
        } else {
            st.current = null;
            st.paused = false;
            st.activePlaylist = null;
            if (st.sock?.sendMessage && st.callId) {
                st.sock.sendMessage(st.groupJid, {
                    text: formatCallBox('ᴀɴᴛʀᴇᴀɴ sᴇʟᴇsᴀɪ', [
                        ['sᴛᴀᴛᴜs', 'sᴇᴍᴜᴀ ʟᴀɢᴜ ᴅɪ ᴀɴᴛʀᴇᴀɴ ᴛᴇʟᴀʜ sᴇʟᴇsᴀɪ ᴅɪᴘᴜᴛᴀʀ'],
                        ['ᴘᴜᴛᴀʀ ʟᴀɢɪ', '*.callplay <judul>*'],
                        ['ᴋᴇʟᴜᴀʀ ᴄᴀʟʟ', '*.callleave*  _(agar grup lain dapat memakai bot)_']
                    ])
                }).catch(() => {});
            }
        }
    }

    _cleanupTrackTemp(track) {
        if (track?.cleanupTemp && track?.localPath && fs.existsSync(track.localPath)) {
            try { fs.unlinkSync(track.localPath); } catch {}
        }
    }

    _stopPlaybackResources(st) {
        if (st.pacerTimer) {
            clearInterval(st.pacerTimer);
            st.pacerTimer = null;
        }
        if (st.ffmpegProc) {
            try { st.ffmpegProc.stdout?.removeAllListeners(); } catch {}
            try { st.ffmpegProc.kill('SIGKILL'); } catch {}
            st.ffmpegProc = null;
        }
        if (st.ytdlpProc) {
            try { st.ytdlpProc.kill('SIGKILL'); } catch {}
            st.ytdlpProc = null;
        }
        st.pcmChunks = [];
        st.remainder = Buffer.alloc(0);
        st.streamEnded = false;
    }

    pause(groupJid) {
        const st = this._getState(groupJid);
        if (!st.current) return false;
        st.paused = true;
        try { st.bridge?.voip?.setMute(st.callId, true); } catch {}
        return true;
    }

    resume(groupJid) {
        const st = this._getState(groupJid);
        if (!st.current) return false;
        st.paused = false;
        try { st.bridge?.voip?.setMute(st.callId, false); } catch {}
        return true;
    }

    async skip(groupJid, target = null) {
        const st = this._getState(groupJid);
        if (!st.current) return null;

        let targetIdx = 0;
        const rawTarget = target !== null && target !== undefined ? String(target).trim() : '';
        if (rawTarget) {
            if (!st.queue.length) {
                throw new Error('Tidak ada lagu lain di dalam antrean.');
            }
            if (/^\d+$/.test(rawTarget)) {
                const idx = Number(rawTarget) - 1;
                if (idx < 0 || idx >= st.queue.length) {
                    throw new Error(`Nomor lagu #${rawTarget} tidak ada di antrean (total antrean: ${st.queue.length} lagu).`);
                }
                targetIdx = idx;
            } else {
                const qLower = rawTarget.toLowerCase();
                const foundIdx = st.queue.findIndex((t) =>
                    String(t.title || '').toLowerCase().includes(qLower) ||
                    String(t.artist || '').toLowerCase().includes(qLower)
                );
                if (foundIdx < 0) {
                    throw new Error(`Lagu "${rawTarget}" tidak ditemukan di dalam antrean saat ini.`);
                }
                targetIdx = foundIdx;
            }
        }

        const skipped = st.current;
        this._pushHistory(st, skipped);

        const bypassed = targetIdx > 0 ? st.queue.splice(0, targetIdx) : [];
        if (st.loop === 'queue') {
            st.queue.push({ ...skipped, _announceOnStart: true });
            for (const b of bypassed) {
                st.queue.push({ ...b, _announceOnStart: true });
            }
        } else {
            this._cleanupTrackTemp(skipped);
            for (const b of bypassed) {
                this._cleanupTrackTemp(b);
            }
        }

        if (st.queue.length > 0) {
            st.queue[0]._announceOnStart = false;
            await this._startNextTrack(st);
            return { skipped, next: st.current, jumpedCount: bypassed.length + 1 };
        }
        this._stopPlaybackResources(st);
        st.trackGeneration++;
        st.current = null;
        st.paused = false;
        st.activePlaylist = null;
        return { skipped, next: null, jumpedCount: 1 };
    }

    async previous(groupJid) {
        const st = this._getState(groupJid);
        if (!st.history.length) return null;
        const prevTrack = st.history.shift();
        if (st.current) {
            st.queue.unshift({ ...st.current, _announceOnStart: false });
        }
        st.queue.unshift({ ...prevTrack, _announceOnStart: false });
        await this._startNextTrack(st);
        return st.current;
    }

    stop(groupJid) {
        const st = this._getState(groupJid);
        const had = !!(st.current || st.queue.length);
        st.trackGeneration++;
        this._stopPlaybackResources(st);
        if (st.current) this._cleanupTrackTemp(st.current);
        for (const t of st.queue) this._cleanupTrackTemp(t);
        st.current = null;
        st.queue = [];
        st.activePlaylist = null;
        st.paused = false;
        return had;
    }

    clearQueue(groupJid) {
        const st = this._getState(groupJid);
        const count = st.queue.length;
        for (const t of st.queue) this._cleanupTrackTemp(t);
        st.queue = [];
        return count;
    }

    moveInQueue(groupJid, from1Based, to1Based) {
        const st = this._getState(groupJid);
        const fromIdx = Number(from1Based) - 1;
        const toIdx = Number(to1Based) - 1;
        if (!Number.isInteger(fromIdx) || !Number.isInteger(toIdx) || fromIdx < 0 || fromIdx >= st.queue.length || toIdx < 0 || toIdx >= st.queue.length) {
            return null;
        }
        const [moved] = st.queue.splice(fromIdx, 1);
        st.queue.splice(toIdx, 0, moved);
        return moved;
    }

    async seek(groupJid, seconds) {
        const st = this._getState(groupJid);
        if (!st.current) return false;
        const track = st.current;
        st.queue.unshift({ ...track, _announceOnStart: false });
        await this._startNextTrack(st, Math.max(0, Math.floor(seconds)));
        return true;
    }

    setVolume(groupJid, vol) {
        const parsed = parseVolumePercent(vol);
        if (parsed === null) {
            throw new Error('Masukkan angka volume yang valid (0-200), contoh: .callvol 80');
        }
        const st = this._getState(groupJid);
        st.volume = parsed;
        updateGroupCfg(groupJid, (g) => { g.volume = parsed; });
        if (st.callId && st.bridge?.voip) {
            try {
                st.bridge.voip.setMute(st.callId, parsed <= 0 || st.paused);
            } catch {}
        }
        return parsed;
    }

    async setEq(groupJid, presetName) {
        const key = String(presetName || '').trim().toLowerCase();
        const aliasMap = {
            default: 'balanced', normal: 'balanced', all: 'balanced', hd: 'balanced', hires: 'balanced',
            bassboost: 'bass', deep: 'bass', jedag: 'bass', remix: 'bass',
            vocal: 'clear', jernih: 'clear', crystal: 'clear', acoustic: 'clear',
            lofi: 'chill', soft: 'chill', tenang: 'chill', relax: 'chill',
            pure: 'flat', studio: 'flat'
        };
        const resolved = EQ_PRESETS[key] ? key : (aliasMap[key] || null);
        if (!resolved) {
            throw new Error(`Preset EQ tidak dikenal. Pilihan: ${Object.keys(EQ_PRESETS).join(', ')}`);
        }
        const st = this._getState(groupJid);
        st.eq = resolved;
        updateGroupCfg(groupJid, (g) => { g.eq = resolved; });

        let reloaded = false;
        if (st.current && st.callId) {
            const elapsedSec = Math.floor(st.playedSamples / SAMPLE_RATE);
            await this.seek(groupJid, elapsedSec).catch(() => {});
            reloaded = true;
        }
        return { key: resolved, label: EQ_PRESETS[resolved].label, reloaded };
    }

    getEqPresets() {
        return Object.entries(EQ_PRESETS).map(([key, val]) => ({ key, label: val.label }));
    }

    setLoop(groupJid, mode) {
        const raw = String(mode || '').trim().toLowerCase();
        const mapped = (raw === 'playlist' || raw === 'all' || raw === 'on') ? 'queue'
            : (raw === 'song' || raw === 'one' || raw === 'single') ? 'track'
                : raw;
        const m = ['off', 'track', 'queue'].includes(mapped) ? mapped : 'off';
        const st = this._getState(groupJid);
        st.loop = m;
        updateGroupCfg(groupJid, (g) => { g.loop = m; });
        return m;
    }

    setAutoLoop(groupJid, enabled) {
        const val = !!enabled;
        const st = this._getState(groupJid);
        st.autoLoop = val;
        updateGroupCfg(groupJid, (g) => { g.autoLoop = val; });
        if (val && st.activePlaylist && st.loop === 'off') {
            st.loop = 'queue';
            updateGroupCfg(groupJid, (g) => { g.loop = 'queue'; });
        }
        return val;
    }

    getAutoLoop(groupJid) {
        return getGroupCfg(groupJid).autoLoop;
    }

    shuffleQueue(groupJid) {
        const st = this._getState(groupJid);
        if (st.queue.length < 2) return 0;
        for (let i = st.queue.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [st.queue[i], st.queue[j]] = [st.queue[j], st.queue[i]];
        }
        return st.queue.length;
    }

    removeFromQueue(groupJid, index1Based) {
        const st = this._getState(groupJid);
        const idx = Number(index1Based) - 1;
        if (!Number.isInteger(idx) || idx < 0 || idx >= st.queue.length) return null;
        const [removed] = st.queue.splice(idx, 1);
        this._cleanupTrackTemp(removed);
        return removed;
    }

    setAutoJoin(groupJid, enabled) {
        updateGroupCfg(groupJid, (g) => { g.autoJoin = !!enabled; });
        return !!enabled;
    }

    getAutoJoin(groupJid) {
        return getGroupCfg(groupJid).autoJoin;
    }

    getPlaylists(groupJid) {
        return getGroupCfg(groupJid).playlists;
    }

    getPlaylistMeta(groupJid) {
        return getGroupCfg(groupJid).playlistMeta;
    }

    createPlaylist(groupJid, name, actor = {}) {
        const key = String(name || '').trim().toLowerCase();
        if (!key) throw new Error('Nama playlist tidak boleh kosong');
        updateGroupCfg(groupJid, (g) => {
            if (!g.playlists[key]) g.playlists[key] = [];
            if (!g.playlistMeta[key]) {
                g.playlistMeta[key] = {
                    createdBy: actor.jid || '',
                    createdByRole: actor.role || 'Admin/Owner',
                    updatedBy: actor.jid || '',
                    updatedByRole: actor.role || 'Admin/Owner',
                    createdAt: Date.now(),
                    updatedAt: Date.now()
                };
            }
        });
        return key;
    }

    addToPlaylist(groupJid, name, tracks, actor = {}) {
        const key = String(name || '').trim().toLowerCase();
        if (!key) throw new Error('Nama playlist tidak boleh kosong');
        let total = 0;
        const addedTracks = [];
        const now = Date.now();
        updateGroupCfg(groupJid, (g) => {
            if (!Array.isArray(g.playlists[key])) g.playlists[key] = [];
            if (!g.playlistMeta[key]) {
                g.playlistMeta[key] = {
                    createdBy: actor.jid || '',
                    createdByRole: actor.role || 'Admin/Owner',
                    createdAt: now
                };
            }
            g.playlistMeta[key].updatedBy = actor.jid || g.playlistMeta[key].updatedBy || '';
            g.playlistMeta[key].updatedByRole = actor.role || g.playlistMeta[key].updatedByRole || 'Admin/Owner';
            g.playlistMeta[key].updatedAt = now;
            for (const t of tracks) {
                if (g.playlists[key].length >= MAX_PLAYLIST_TRACKS) break;
                const entry = {
                    id: t.id,
                    title: t.title,
                    artist: t.artist,
                    url: t.url,
                    duration: t.duration,
                    seconds: t.seconds,
                    thumbnail: t.thumbnail,
                    source: t.source,
                    addedBy: actor.jid || t.requestedBy || '',
                    addedByRole: actor.role || 'Admin/Owner',
                    addedAt: now
                };
                g.playlists[key].push(entry);
                addedTracks.push(entry);
            }
            total = g.playlists[key].length;
        });
        return { key, total, addedCount: addedTracks.length, addedTracks };
    }

    removeFromPlaylist(groupJid, name, index1Based) {
        const key = String(name || '').trim().toLowerCase();
        let removed = null;
        updateGroupCfg(groupJid, (g) => {
            const list = g.playlists[key];
            if (!Array.isArray(list)) throw new Error(`Playlist "${key}" tidak ditemukan`);
            const idx = Number(index1Based) - 1;
            if (!Number.isInteger(idx) || idx < 0 || idx >= list.length) {
                throw new Error('Nomor lagu tidak valid');
            }
            removed = list.splice(idx, 1)[0];
            if (g.playlistMeta?.[key]) {
                g.playlistMeta[key].updatedAt = Date.now();
            }
        });
        return removed;
    }

    clearPlaylist(groupJid, name) {
        const key = String(name || '').trim().toLowerCase();
        let count = 0;
        updateGroupCfg(groupJid, (g) => {
            const list = g.playlists[key];
            if (!Array.isArray(list)) throw new Error(`Playlist "${key}" tidak ditemukan`);
            count = list.length;
            g.playlists[key] = [];
            if (g.playlistMeta?.[key]) g.playlistMeta[key].updatedAt = Date.now();
        });
        return count;
    }

    deletePlaylist(groupJid, name) {
        const key = String(name || '').trim().toLowerCase();
        let deleted = false;
        updateGroupCfg(groupJid, (g) => {
            if (g.playlists[key]) {
                delete g.playlists[key];
                if (g.playlistMeta?.[key]) delete g.playlistMeta[key];
                deleted = true;
            }
        });
        return deleted;
    }

    getStatus(sock, groupJid) {
        const bridge = sock ? this.initBridge(sock) : null;
        const st = this._getState(groupJid);
        const live = bridge?.getActiveCallForGroup(groupJid) || null;
        const cfg = getGroupCfg(groupJid);
        const elapsedSec = Math.floor(st.playedSamples / SAMPLE_RATE);
        return {
            inCall: !!(live && live.stateData?.state === CallState.Active),
            callState: live?.stateData?.state || null,
            callId: live?.callId || st.callId,
            participants: live?.groupComposition?.participants || [],
            current: st.current,
            activePlaylist: st.activePlaylist,
            queue: [...st.queue],
            historyCount: st.history?.length || 0,
            paused: st.paused,
            loop: st.loop,
            autoLoop: cfg.autoLoop,
            eq: st.eq || cfg.eq,
            eqLabel: (EQ_PRESETS[st.eq || cfg.eq] || EQ_PRESETS.balanced).label,
            volume: st.volume,
            autoJoin: cfg.autoJoin,
            elapsedSec
        };
    }

    saveTempAudioBuffer(buffer, ext = 'mp3') {
        fs.mkdirSync(TMP_DIR, { recursive: true });
        const safeExt = String(ext || 'mp3').replace(/[^a-z0-9]/gi, '').slice(0, 8) || 'mp3';
        const filePath = path.join(TMP_DIR, `callvoip_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${safeExt}`);
        fs.writeFileSync(filePath, buffer);
        return filePath;
    }
}

const instance = new CallMusicManager();

const _exports = {
    callMusicManager: instance,
    resolveTracks,
    formatDuration,
    parseTimeToSeconds,
    EQ_PRESETS,
    toSmallCaps,
    formatCallBox,
    checkCallAccess,
    formatAccessDeniedMessage,
    formatBusySessionMessage,
    formatCallGuide
};

export default _exports
export { _exports as 'module.exports' }
