/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : 𝘾𝙍𝙀𝘼𝙏𝙊𝙍 : @rnzdzy_
 * © : 𝙒𝙃𝘼𝙏𝙎𝘼𝙋𝙋 : wa.me/6283165835004
 * © : 𝘾𝙃𝘼𝙉𝙉𝙀𝙇 : https://whatsapp.com/channel/0029Vb91zWW2UPBL81ZqwJ39
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/



import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import http from 'http'
import crypto from 'crypto'
import fs from 'fs'
import fsp from 'fs/promises'
import os from 'os'
import path from 'path'
import _m94 from 'events'
const { EventEmitter } = _m94
import _m95 from 'child_process'
const { spawn, spawnSync } = _m95
import axios from 'axios'
import yts from 'yt-search'

let sharp = null;
try { sharp = require('sharp'); } catch (_) {}

let spotifyFallback = null;
try { spotifyFallback = require('../lib/spotifyHelper.js'); } catch (_) {}

let splayHelper = null;
try { splayHelper = require('./splayHelper.js'); } catch (_) {}

const PORT = parseInt(process.env.SPOTIFYV2_PORT || '3943', 10);
const WS_MAGIC = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_WS_MSG = 512 * 1024;
const AUDIO_CHUNK_B64 = 160 * 1024;
const MAX_AUDIO_BYTES = 24 * 1024 * 1024;
const KEY_TTL_MS = 72 * 60 * 60 * 1000;
const HMAC_SECRET = process.env.SPOTIFYV2_SECRET || 'rzx-spotifyv2-hmac-2026';
const PUBLIC_BASE_URL = String(process.env.SPOTIFYV2_PUBLIC_URL || 'https://api-diezy.clutch.ai.id').replace(/\/$/, '');
const PLAYLIST_DB_PATH = path.join(__dirname, 'database', 'spotifyv2_playlists.json');
const MEDIA_CACHE_DIR = path.join(__dirname, 'database', 'spotifyv2_cache');
const MAX_PLAYLIST_TRACKS = 50;

const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID || 'd0b7f73c049d4f079d2c42e15f10568f';
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET || '63a72d79d7744e33906c6fb0c048cb82';
const LRCLIB_URL = 'https://lrclib.net/api';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';

const CATALOG_SEEDS = {
    barat: [
        { q: 'Leaked Lil Tjay', vibe: 'BARAT', pin: true },
        { q: 'The Way Life Goes Lil Uzi Vert', vibe: 'BARAT', pin: true },
        { q: 'F.N Lil Tjay', vibe: 'BARAT' },
        { q: 'Calling My Phone Lil Tjay 6LACK', vibe: 'BARAT' },
        { q: 'XO Tour Llif3 Lil Uzi Vert', vibe: 'BARAT' },
        { q: '20 Min Lil Uzi Vert', vibe: 'BARAT' },
        { q: 'Lucid Dreams Juice WRLD', vibe: 'BARAT' },
        { q: 'Robbery Juice WRLD', vibe: 'BARAT' },
        { q: 'goosebumps Travis Scott', vibe: 'BARAT' },
        { q: 'FE!N Travis Scott Playboi Carti', vibe: 'BARAT' },
        { q: 'Timeless The Weeknd Playboi Carti', vibe: 'BARAT' },
        { q: 'Starboy The Weeknd', vibe: 'BARAT' },
        { q: 'Die With A Smile Lady Gaga Bruno Mars', vibe: 'BARAT' },
        { q: 'Not Like Us Kendrick Lamar', vibe: 'BARAT' },
        { q: 'luther Kendrick Lamar SZA', vibe: 'BARAT' },
        { q: 'See You Again Tyler The Creator', vibe: 'BARAT' },
        { q: 'No Role Modelz J Cole', vibe: 'BARAT' },
        { q: 'Ransom Lil Tecca', vibe: 'BARAT' },
        { q: 'Pop Out Polo G Lil Tjay', vibe: 'BARAT' },
        { q: 'BIRDS OF A FEATHER Billie Eilish', vibe: 'BARAT' },
        { q: 'Sunflower Post Malone Swae Lee', vibe: 'BARAT' },
        { q: 'Snooze SZA', vibe: 'BARAT' }
    ],
    dj: [
        { q: 'Tabola Bale DJ Desa Mix', vibe: 'DJ VIRAL', pin: true },
        { q: 'DJ Garam Dan Madu Remix Full Bass', vibe: 'DJ VIRAL', pin: true },
        { q: 'Garam & Madu Sakit Dadaku Tenxi Naykilla', vibe: 'DJ VIRAL' },
        { q: 'Stecu Stecu Faris Adam', vibe: 'DJ VIRAL' },
        { q: 'Pica Pica Juan Reza', vibe: 'DJ VIRAL' },
        { q: 'DJ Lamunan Remix Full Bass', vibe: 'DJ VIRAL' },
        { q: 'DJ Nemen Breakbeat Remix', vibe: 'DJ VIRAL' },
        { q: 'DJ Mangku Purel Remix', vibe: 'DJ VIRAL' },
        { q: 'DJ Rungkad Breakbeat', vibe: 'DJ VIRAL' },
        { q: 'DJ Ikan Dalam Kolam Remix', vibe: 'DJ VIRAL' },
        { q: 'DJ Sia Sia Mengharap Cintamu Remix', vibe: 'DJ VIRAL' },
        { q: 'DJ Kisinan 2 Remix', vibe: 'DJ VIRAL' },
        { q: 'DJ Malam Pagi Remix', vibe: 'DJ VIRAL' },
        { q: 'DJ Cikini Ke Gondangdia Remix', vibe: 'DJ VIRAL' },
        { q: 'DJ Care Bebek Remix', vibe: 'DJ VIRAL' },
        { q: 'DJ Tiara Remix Full Bass', vibe: 'DJ VIRAL' },
        { q: 'DJ Mangu Remix', vibe: 'DJ VIRAL' }
    ],
    hiphop: [
        { q: 'Leaked Lil Tjay', vibe: 'HIP-HOP', pin: true },
        { q: 'The Way Life Goes Lil Uzi Vert', vibe: 'HIP-HOP', pin: true },
        { q: 'Mood Swings Pop Smoke Lil Tjay', vibe: 'HIP-HOP' },
        { q: 'Drip Too Hard Lil Baby Gunna', vibe: 'HIP-HOP' },
        { q: 'All Girls Are The Same Juice WRLD', vibe: 'HIP-HOP' },
        { q: 'SICKO MODE Travis Scott', vibe: 'HIP-HOP' },
        { q: 'HIGHEST IN THE ROOM Travis Scott', vibe: 'HIP-HOP' },
        { q: 'Type Shit Future Metro Boomin', vibe: 'HIP-HOP' },
        { q: 'Like That Future Metro Boomin Kendrick Lamar', vibe: 'HIP-HOP' },
        { q: 'Gods Plan Drake', vibe: 'HIP-HOP' },
        { q: 'Blueberry Faygo Lil Mosey', vibe: 'HIP-HOP' },
        { q: 'Martin & Gina Polo G', vibe: 'HIP-HOP' },
        { q: 'No Idea Don Toliver', vibe: 'HIP-HOP' },
        { q: 'Ransom Lil Tecca', vibe: 'HIP-HOP' }
    ],
    indo: [
        { q: 'Mangu Fourtwnty', vibe: 'INDO' },
        { q: 'Sialan Adrian Khalif Juicy Luicy', vibe: 'INDO' },
        { q: 'Satu Bulan Bernadya', vibe: 'INDO' },
        { q: 'Untungnya Hidup Harus Tetap Berjalan Bernadya', vibe: 'INDO' },
        { q: 'Evaluasi Hindia', vibe: 'INDO' },
        { q: 'Rumah Ke Rumah Hindia', vibe: 'INDO' },
        { q: 'Komang Raim Laode', vibe: 'INDO' },
        { q: 'Sorai Nadin Amizah', vibe: 'INDO' },
        { q: 'Hati Hati di Jalan Tulus', vibe: 'INDO' },
        { q: 'Gala Bunga Matahari Sal Priadi', vibe: 'INDO' },
        { q: 'Nina Feast', vibe: 'INDO' },
        { q: 'Tampar Juicy Luicy', vibe: 'INDO' },
        { q: 'Aku Yang Tersakiti Judika', vibe: 'INDO' }
    ],
    rnb: [
        { q: 'Blinding Lights The Weeknd', vibe: 'R&B' },
        { q: 'Die For You The Weeknd', vibe: 'R&B' },
        { q: 'Kill Bill SZA', vibe: 'R&B' },
        { q: 'Pink + White Frank Ocean', vibe: 'R&B' },
        { q: 'Best Part Daniel Caesar H.E.R.', vibe: 'R&B' },
        { q: 'Heartbreak Anniversary Giveon', vibe: 'R&B' },
        { q: 'WILDFLOWER Billie Eilish', vibe: 'R&B' },
        { q: 'Talking to the Moon Bruno Mars', vibe: 'R&B' },
        { q: 'Creepin Metro Boomin The Weeknd', vibe: 'R&B' },
        { q: 'Reminder The Weeknd', vibe: 'R&B' }
    ]
};

const CAT_LABELS = {
    mix: 'MIX RANDOM • BARAT & DJ VIRAL',
    barat: 'TRENDING BARAT HITS',
    dj: 'DJ VIRAL INDONESIA',
    hiphop: 'HIP-HOP & TRAP HITS',
    indo: 'HITS INDONESIA POPULER',
    rnb: 'R&B & LATE NIGHT CHILL'
};

let _ffmpegCache = null;
function resolveFfmpegBin() {
    if (_ffmpegCache) return _ffmpegCache;
    const candidates = [process.env.FFMPEG_PATH, '/usr/local/bin/ffmpeg', '/usr/bin/ffmpeg'].filter(Boolean);
    try {
        const ffStatic = require('ffmpeg-static');
        if (typeof ffStatic === 'string') candidates.push(ffStatic);
    } catch (_) {}
    try {
        const ffInst = require('@ffmpeg-installer/ffmpeg');
        if (ffInst?.path) candidates.push(ffInst.path);
    } catch (_) {}
    for (const c of candidates) {
        if (c && fs.existsSync(c)) {
            _ffmpegCache = c;
            return c;
        }
    }
    try {
        const w = spawnSync('which', ['ffmpeg'], { encoding: 'utf8', timeout: 3000 });
        const found = w.status === 0 ? String(w.stdout || '').trim().split('\n')[0] : '';
        if (found && fs.existsSync(found)) {
            _ffmpegCache = found;
            return found;
        }
    } catch (_) {}
    _ffmpegCache = 'ffmpeg';
    return 'ffmpeg';
}

function runFfmpeg(inputBuf, outExt, argsFn) {
    return new Promise(async (resolve, reject) => {
        if (!Buffer.isBuffer(inputBuf) || inputBuf.length < 512) {
            return reject(new Error('Audio buffer tidak valid'));
        }
        const uid = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const inPath = path.join(os.tmpdir(), `spv2_in_${uid}.tmp`);
        const outPath = path.join(os.tmpdir(), `spv2_out_${uid}.${outExt}`);
        const cleanup = async () => {
            try { await fsp.unlink(inPath); } catch (_) {}
            try { await fsp.unlink(outPath); } catch (_) {}
        };
        try {
            await fsp.writeFile(inPath, inputBuf);
        } catch (e) {
            await cleanup();
            return reject(e);
        }
        const args = argsFn(inPath, outPath);
        const ff = spawn(resolveFfmpegBin(), args);
        let stderr = '';
        ff.stderr.on('data', (d) => { stderr += d.toString(); });
        ff.on('error', async (err) => { await cleanup(); reject(err); });
        ff.on('close', async (code) => {
            if (code !== 0) {
                await cleanup();
                return reject(new Error(`ffmpeg exit ${code}: ${stderr.slice(-220)}`));
            }
            try {
                const out = await fsp.readFile(outPath);
                await cleanup();
                if (!out.length) return reject(new Error('Output audio kosong'));
                resolve(out);
            } catch (err) {
                await cleanup();
                reject(err);
            }
        });
    });
}

const MASTER_MP3_AF = 'aresample=44100:resampler=soxr,highpass=f=28,equalizer=f=3200:t=q:w=1.1:g=1.5,treble=g=1.8:f=7000,loudnorm=I=-13.5:TP=-1.0:LRA=9';
const FALLBACK_MP3_AF = 'highpass=f=28,alimiter=limit=0.95:attack=5:release=50';
const EMBED_AUDIO_AF = 'aresample=44100:resampler=soxr,highpass=f=32,equalizer=f=3200:t=q:w=1.1:g=1.5,treble=g=1.8:f=7000,loudnorm=I=-13.5:TP=-1.0:LRA=9';

async function masterStudioMp3(inputBuf, bitrate = '192k') {
    const buildArgs = (af) => (i, o) => [
        '-y', '-i', i, '-vn', '-af', af, '-ac', '2', '-ar', '44100',
        '-c:a', 'libmp3lame', '-b:a', bitrate, '-q:a', '0', o
    ];
    try {
        return await runFfmpeg(inputBuf, 'mp3', buildArgs(MASTER_MP3_AF));
    } catch (_) {
        return await runFfmpeg(inputBuf, 'mp3', buildArgs(FALLBACK_MP3_AF));
    }
}

async function encodeCardAudio(inputBuf, { bitrate = '64k', maxSec = 0 } = {}) {
    const sr = parseInt(bitrate, 10) >= 48 ? '44100' : '32000';
    const buildMp3Args = (af) => (i, o) => {
        const args = ['-y', '-i', i, '-vn'];
        if (maxSec > 0) args.push('-t', String(maxSec));
        args.push('-af', af, '-ac', '2', '-ar', sr, '-c:a', 'libmp3lame', '-b:a', bitrate, o);
        return args;
    };
    try {
        return { buffer: await runFfmpeg(inputBuf, 'mp3', buildMp3Args(EMBED_AUDIO_AF)), mime: 'audio/mpeg' };
    } catch (_) {
        return { buffer: await runFfmpeg(inputBuf, 'mp3', buildMp3Args(FALLBACK_MP3_AF)), mime: 'audio/mpeg' };
    }
}

function createLru(max) {
    const map = new Map();
    return {
        get(k) {
            if (!map.has(k)) return undefined;
            const v = map.get(k);
            map.delete(k);
            map.set(k, v);
            return v;
        },
        set(k, v) {
            if (map.has(k)) map.delete(k);
            else if (map.size >= max) map.delete(map.keys().next().value);
            map.set(k, v);
        }
    };
}

const thumbSmallCache = createLru(500);
const coverLargeCache = createLru(120);
const rawAudioCache = createLru(18);
const masteredMp3Cache = createLru(24);
const embedAudioCache = createLru(48);
const lyricsCache = createLru(260);
const searchCache = createLru(180);
const trackRegistry = createLru(600);
const seedResolveCache = new Map();
const SEARCH_CACHE_TTL = 10 * 60 * 1000;
const SEED_CACHE_TTL = 60 * 60 * 1000;
const MAX_SINGLE_EMBED_B64 = 360000;
const MAX_SPOTLIGHT_EMBED_B64 = 110000;
const SPOTLIGHT_CLIP_SEC = 16;

function safeCacheId(id) {
    const clean = String(id || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
    return clean || 'track';
}

function normalizeUserKey(userKey) {
    const raw = String(userKey || '').trim();
    if (!raw) return 'default';
    const clean = raw.replace(/@.*/, '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
    return clean || 'default';
}

function ensureCacheDirSync() {
    try { fs.mkdirSync(MEDIA_CACHE_DIR, { recursive: true }); } catch (_) {}
    try { fs.mkdirSync(path.dirname(PLAYLIST_DB_PATH), { recursive: true }); } catch (_) {}
}

function loadPlaylistDb() {
    ensureCacheDirSync();
    try {
        if (!fs.existsSync(PLAYLIST_DB_PATH)) return { users: {} };
        const raw = JSON.parse(fs.readFileSync(PLAYLIST_DB_PATH, 'utf8'));
        if (!raw || typeof raw !== 'object' || typeof raw.users !== 'object') return { users: {} };
        return raw;
    } catch (_) {
        return { users: {} };
    }
}

function savePlaylistDb(db) {
    ensureCacheDirSync();
    const tmp = `${PLAYLIST_DB_PATH}.tmp.${process.pid}.${Date.now()}`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmp, PLAYLIST_DB_PATH);
}

function getUserPlaylist(userKey) {
    const uk = normalizeUserKey(userKey);
    const db = loadPlaylistDb();
    const entry = db.users?.[uk];
    const list = Array.isArray(entry?.tracks) ? entry.tracks.map((t) => ({ ...t })) : [];
    list.forEach((tr) => { if (tr?.id) trackRegistry.set(tr.id, tr); });
    return list;
}

function isTrackInAnyPlaylist(db, trackId) {
    if (!trackId || !db?.users) return false;
    return Object.values(db.users).some((u) => Array.isArray(u?.tracks) && u.tracks.some((t) => t?.id === trackId));
}

async function readCachedStudioMp3(trackId) {
    if (!trackId) return null;
    try {
        const p = path.join(MEDIA_CACHE_DIR, `aud2_${safeCacheId(trackId)}.mp3`);
        if (!fs.existsSync(p)) return null;
        const buf = await fsp.readFile(p);
        return buf && buf.length > 4096 ? { buffer: buf, mime: 'audio/mpeg', bitrate: '192k' } : null;
    } catch (_) {
        return null;
    }
}

async function atomicWriteFile(filePath, data) {
    ensureCacheDirSync();
    const tmp = `${filePath}.tmp.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}`;
    try {
        await fsp.writeFile(tmp, data);
        await fsp.rename(tmp, filePath);
    } catch (e) {
        try { await fsp.unlink(tmp); } catch (_) {}
        throw e;
    }
}

async function writeCachedStudioMp3(trackId, buf) {
    if (!trackId || !Buffer.isBuffer(buf) || buf.length < 4096) return;
    try {
        const p = path.join(MEDIA_CACHE_DIR, `aud2_${safeCacheId(trackId)}.mp3`);
        await atomicWriteFile(p, buf);
    } catch (_) {}
}

async function readCachedEmbedAudio(trackId, maxB64, maxSec) {
    if (!trackId) return null;
    try {
        const p = path.join(MEDIA_CACHE_DIR, `emb3_${safeCacheId(trackId)}_${maxSec}s_${maxB64}.json`);
        if (!fs.existsSync(p)) return null;
        const data = JSON.parse(await fsp.readFile(p, 'utf8'));
        return data && data.b64 ? data : null;
    } catch (_) {
        return null;
    }
}

async function writeCachedEmbedAudio(trackId, maxB64, maxSec, obj) {
    if (!trackId || !obj?.b64) return;
    try {
        const p = path.join(MEDIA_CACHE_DIR, `emb3_${safeCacheId(trackId)}_${maxSec}s_${maxB64}.json`);
        await atomicWriteFile(p, JSON.stringify(obj));
    } catch (_) {}
}

async function readCachedLyrics(trackId) {
    if (!trackId) return null;
    try {
        const p = path.join(MEDIA_CACHE_DIR, `lyr_${safeCacheId(trackId)}.json`);
        if (!fs.existsSync(p)) return null;
        return JSON.parse(await fsp.readFile(p, 'utf8'));
    } catch (_) {
        return null;
    }
}

async function writeCachedLyrics(trackId, lyr) {
    if (!trackId || !lyr) return;
    try {
        const p = path.join(MEDIA_CACHE_DIR, `lyr_${safeCacheId(trackId)}.json`);
        await atomicWriteFile(p, JSON.stringify(lyr));
    } catch (_) {}
}

async function readCachedCover(trackId) {
    if (!trackId) return null;
    try {
        const p = path.join(MEDIA_CACHE_DIR, `cov_${safeCacheId(trackId)}.json`);
        if (!fs.existsSync(p)) return null;
        return JSON.parse(await fsp.readFile(p, 'utf8'));
    } catch (_) {
        return null;
    }
}

async function writeCachedCover(trackId, cov) {
    if (!trackId || !cov) return;
    try {
        const p = path.join(MEDIA_CACHE_DIR, `cov_${safeCacheId(trackId)}.json`);
        await atomicWriteFile(p, JSON.stringify(cov));
    } catch (_) {}
}

async function cleanupOrphanTrackCache(trackId) {
    if (!trackId) return;
    const safe = safeCacheId(trackId);
    try {
        const files = await fsp.readdir(MEDIA_CACHE_DIR);
        for (const f of files) {
            if (f.startsWith(`aud_${safe}.`) || f.startsWith(`aud2_${safe}.`) || f.startsWith(`emb_${safe}_`) || f.startsWith(`emb2_${safe}_`) || f.startsWith(`emb3_${safe}_`) || f.startsWith(`lyr_${safe}.`) || f.startsWith(`cov_${safe}.`)) {
                await fsp.unlink(path.join(MEDIA_CACHE_DIR, f)).catch(() => {});
            }
        }
    } catch (_) {}
}

async function extractAccentRgb(buf) {
    try {
        if (!sharp || !buf || buf.length < 64) return '29,185,84';
        const { data } = await sharp(buf)
            .resize(12, 12, { fit: 'cover' })
            .removeAlpha()
            .raw()
            .toBuffer({ resolveWithObject: true });
        let r = 0, g = 0, b = 0, wsum = 0;
        for (let i = 0; i + 2 < data.length; i += 3) {
            const cr = data[i], cg = data[i + 1], cb = data[i + 2];
            const sat = Math.max(cr, cg, cb) - Math.min(cr, cg, cb);
            const lum = (cr + cg + cb) / 3;
            const w = (sat * 1.9 + 8) * (lum > 28 && lum < 235 ? 1.4 : 0.45);
            r += cr * w; g += cg * w; b += cb * w; wsum += w;
        }
        if (!wsum) return '29,185,84';
        r /= wsum; g /= wsum; b /= wsum;
        const mx = Math.max(r, g, b) || 1;
        const boost = mx < 168 ? 168 / mx : 1;
        const cl = (v) => Math.max(38, Math.min(245, Math.round(v * boost)));
        return `${cl(r)},${cl(g)},${cl(b)}`;
    } catch (_) {
        return '29,185,84';
    }
}

async function fetchCoverData(url, size = 84, quality = 70, timeoutMs = 4000) {
    if (!url || !/^https?:\/\//i.test(url)) return { dataUri: '', buffer: null, accent: '29,185,84' };
    const cache = size <= 120 ? thumbSmallCache : coverLargeCache;
    const key = `${size}:${url}`;
    const hit = cache.get(key);
    if (hit !== undefined) return hit;

    try {
        const res = await axios.get(url, {
            responseType: 'arraybuffer',
            timeout: timeoutMs,
            maxContentLength: 4 * 1024 * 1024,
            headers: { 'User-Agent': UA }
        });
        const raw = Buffer.from(res.data);
        let out = raw;
        if (sharp) {
            out = await sharp(raw).resize(size, size, { fit: 'cover' }).jpeg({ quality }).toBuffer();
        }
        const accent = await extractAccentRgb(out);
        const val = { dataUri: `data:image/jpeg;base64,${out.toString('base64')}`, buffer: out, accent };
        cache.set(key, val);
        return val;
    } catch (_) {
        const empty = { dataUri: '', buffer: null, accent: '29,185,84' };
        cache.set(key, empty);
        return empty;
    }
}

let spToken = null;
let spTokenExp = 0;

async function getSpotifyToken() {
    if (spToken && Date.now() < spTokenExp) return spToken;
    const auth = Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64');
    const { data } = await axios.post(
        'https://accounts.spotify.com/api/token',
        'grant_type=client_credentials',
        {
            headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
            timeout: 12000
        }
    );
    spToken = data.access_token;
    spTokenExp = Date.now() + (Number(data.expires_in) || 3600) * 1000 - 15000;
    return spToken;
}

function parseDurationToMs(dur) {
    if (typeof dur === 'number' && Number.isFinite(dur) && dur > 0) return dur > 10000 ? dur : dur * 1000;
    const parts = String(dur || '').trim().split(':').map(Number);
    if (parts.length === 2 && parts.every(Number.isFinite)) return (parts[0] * 60 + parts[1]) * 1000;
    if (parts.length === 3 && parts.every(Number.isFinite)) return (parts[0] * 3600 + parts[1] * 60 + parts[2]) * 1000;
    return 180000;
}

async function searchTracksFast(query, limit = 12) {
    const q = String(query || '').trim();
    if (!q) return [];
    const normKey = `${q.toLowerCase()}::${limit}`;
    const hit = searchCache.get(normKey);
    if (hit && hit.exp > Date.now()) return hit.list;

    let tracks = [];

    const spUrlMatch = q.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/([a-zA-Z0-9]+)/i);
    if (spUrlMatch) {
        try {
            const token = await getSpotifyToken();
            const { data: t } = await axios.get(`https://api.spotify.com/v1/tracks/${spUrlMatch[1]}`, {
                params: { market: 'ID' },
                headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
                timeout: 10000
            });
            if (t?.id) {
                const imgs = t.album?.images || [];
                const coverLarge = imgs[0]?.url || '';
                const coverSmall = (imgs.length > 1 ? imgs[imgs.length - 1]?.url : imgs[0]?.url) || coverLarge;
                tracks = [{
                    id: t.id,
                    title: t.name || 'Tanpa Judul',
                    artist: (t.artists || []).map((a) => a.name).filter(Boolean).join(', ') || 'Unknown Artist',
                    album: t.album?.name || '',
                    year: String(t.album?.release_date || '').slice(0, 4),
                    durationMs: Number(t.duration_ms) || 180000,
                    explicit: Boolean(t.explicit),
                    coverUrl: coverLarge,
                    thumbUrl: coverSmall,
                    url: t.external_urls?.spotify || `https://open.spotify.com/track/${t.id}`,
                    source: 'spotify'
                }];
            }
        } catch (e) {
            console.warn('[spotifyv2] Spotify URL lookup fallback:', e?.message || e);
        }
    }

    const ytUrlMatch = q.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([a-zA-Z0-9_-]{11})/i);
    if (!tracks.length && ytUrlMatch) {
        try {
            const v = await yts({ videoId: ytUrlMatch[1] });
            if (v?.videoId) {
                tracks = [{
                    id: v.videoId,
                    title: v.title || 'Tanpa Judul',
                    artist: v.author?.name || 'YouTube Music',
                    album: 'YouTube Audio',
                    year: '',
                    durationMs: (Number(v.seconds || v.duration?.seconds) || 180) * 1000,
                    explicit: false,
                    coverUrl: v.thumbnail || v.image || '',
                    thumbUrl: v.thumbnail || v.image || '',
                    url: v.url || `https://www.youtube.com/watch?v=${v.videoId}`,
                    source: 'youtube'
                }];
            }
        } catch (_) {}
    }

    if (!tracks.length) {
        try {
            const token = await getSpotifyToken();
            const { data } = await axios.get('https://api.spotify.com/v1/search', {
                params: { q, type: 'track', market: 'ID', limit: Math.min(15, Math.max(1, limit)) },
                headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
                timeout: 10000
            });
            const items = data?.tracks?.items || [];
            if (items.length) {
                tracks = items.map((t, idx) => {
                    const imgs = t.album?.images || [];
                    const coverLarge = imgs[0]?.url || '';
                    const coverSmall = (imgs.length > 1 ? imgs[imgs.length - 1]?.url : imgs[0]?.url) || coverLarge;
                    return {
                        id: t.id || `sp_${idx}_${Date.now()}`,
                        title: t.name || 'Tanpa Judul',
                        artist: (t.artists || []).map((a) => a.name).filter(Boolean).join(', ') || 'Unknown Artist',
                        album: t.album?.name || '',
                        year: String(t.album?.release_date || '').slice(0, 4),
                        durationMs: Number(t.duration_ms) || 180000,
                        explicit: Boolean(t.explicit),
                        coverUrl: coverLarge,
                        thumbUrl: coverSmall,
                        url: t.external_urls?.spotify || (t.id ? `https://open.spotify.com/track/${t.id}` : ''),
                        source: 'spotify'
                    };
                });
            }
        } catch (e) {
            console.warn('[spotifyv2] Spotify API fallback:', e?.message || e);
        }
    }

    if (!tracks.length && spotifyFallback && typeof spotifyFallback.searchSpotifyTracks === 'function') {
        try {
            const list = await spotifyFallback.searchSpotifyTracks(q);
            if (Array.isArray(list) && list.length) {
                tracks = list.slice(0, limit).map((t, idx) => ({
                    id: `sp_${idx}_${Date.now()}`,
                    title: t.title || 'Tanpa Judul',
                    artist: t.artist || 'Spotify Artist',
                    album: '',
                    year: '',
                    durationMs: parseDurationToMs(t.duration),
                    explicit: false,
                    coverUrl: t.thumbnail || '',
                    thumbUrl: t.thumbnail || '',
                    url: t.url || '',
                    source: 'spotify'
                }));
            }
        } catch (_) {}
    }

    if (!tracks.length) {
        try {
            const res = await yts(q);
            tracks = (res?.videos || []).slice(0, limit).map((v) => ({
                id: v.videoId || `yt_${Date.now()}`,
                title: v.title || 'Tanpa Judul',
                artist: v.author?.name || 'YouTube Music',
                album: 'YouTube Audio',
                year: '',
                durationMs: (Number(v.seconds || v.duration?.seconds) || 180) * 1000,
                explicit: false,
                coverUrl: v.thumbnail || v.image || '',
                thumbUrl: v.thumbnail || v.image || '',
                url: v.url || '',
                source: 'youtube'
            }));
        } catch (_) {}
    }

    if (tracks.length) {
        tracks.forEach((tr) => trackRegistry.set(tr.id, tr));
        searchCache.set(normKey, { list: tracks, exp: Date.now() + SEARCH_CACHE_TTL });
    }
    return tracks;
}

function shuffleArr(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
}

async function resolveSeedTrack(seed) {
    const key = seed.q.toLowerCase();
    const hit = seedResolveCache.get(key);
    if (hit && hit.exp > Date.now()) {
        return { ...hit.track, vibe: seed.vibe };
    }
    try {
        const res = await searchTracksFast(seed.q, 4);
        const wantsRemix = /\b(dj|remix|mix|breakbeat|slowed|speed)\b/i.test(seed.q);
        const pickRaw = (!wantsRemix && res?.length > 1)
            ? (res.find((t) => !/\b(remix|mix|karaoke|instrumental|tribute)\b/i.test(t.title || '')) || res[0])
            : (res && res[0]);
        const pick = pickRaw ? { ...pickRaw, vibe: seed.vibe } : null;
        if (pick) {
            seedResolveCache.set(key, { track: pick, exp: Date.now() + SEED_CACHE_TTL });
            trackRegistry.set(pick.id, pick);
            return pick;
        }
    } catch (_) {}
    return null;
}

async function resolveSeedsBatch(seeds, concurrency = 5) {
    const out = [];
    const seen = new Set();
    for (let i = 0; i < seeds.length; i += concurrency) {
        const slice = seeds.slice(i, i + concurrency);
        const settled = await Promise.allSettled(slice.map((s) => resolveSeedTrack(s)));
        for (const r of settled) {
            if (r.status === 'fulfilled' && r.value && !seen.has(r.value.id)) {
                seen.add(r.value.id);
                out.push(r.value);
            }
        }
    }
    return out;
}

async function getDiscoverTracks(category = 'mix', limit = 14) {
    const cat = String(category || 'mix').toLowerCase();
    let pickedSeeds = [];

    if (cat === 'mix') {
        const baratPinned = CATALOG_SEEDS.barat.filter((s) => s.pin);
        const baratRest = shuffleArr(CATALOG_SEEDS.barat.filter((s) => !s.pin));
        const djPinned = CATALOG_SEEDS.dj.filter((s) => s.pin);
        const djRest = shuffleArr(CATALOG_SEEDS.dj.filter((s) => !s.pin));
        const indoShuf = shuffleArr(CATALOG_SEEDS.indo);
        const rnbShuf = shuffleArr(CATALOG_SEEDS.rnb);

        const chosen = [
            ...baratPinned,
            ...baratRest.slice(0, 4),
            ...djPinned,
            ...djRest.slice(0, 4),
            ...indoShuf.slice(0, 2),
            ...rnbShuf.slice(0, 2)
        ];
        const spotlight = shuffleArr([baratPinned[0], baratPinned[1], djPinned[0], djPinned[1]]).filter(Boolean);
        const rest = shuffleArr(chosen.filter((s) => !spotlight.includes(s)));
        pickedSeeds = [...spotlight, ...rest].slice(0, limit + 2);
    } else if (CATALOG_SEEDS[cat]) {
        const pinned = CATALOG_SEEDS[cat].filter((s) => s.pin);
        const rest = shuffleArr(CATALOG_SEEDS[cat].filter((s) => !s.pin));
        pickedSeeds = [...shuffleArr(pinned), ...rest].slice(0, limit + 2);
    } else {
        return await searchTracksFast(cat, limit);
    }

    const resolved = await resolveSeedsBatch(pickedSeeds, 6);
    if (resolved.length) return resolved.slice(0, limit);
    return await searchTracksFast('Leaked Lil Tjay', limit);
}

let catalogWarmStarted = false;
function warmCatalogBackground() {
    if (catalogWarmStarted) return;
    catalogWarmStarted = true;
    setTimeout(async () => {
        try {
            const db = loadPlaylistDb();
            const seen = new Set();
            const toWarm = [];
            for (const entry of Object.values(db.users || {})) {
                for (const tr of (entry?.tracks || [])) {
                    if (tr?.id && !seen.has(tr.id)) {
                        seen.add(tr.id);
                        toWarm.push(tr);
                    }
                }
            }
            for (const tr of toWarm.slice(0, 20)) {
                try {
                    const hasAud = await readCachedStudioMp3(tr.id);
                    if (!hasAud) {
                        await withTimeout(warmTrackDiskAssets(tr), 18000, null);
                    }
                } catch (_) {}
            }
        } catch (_) {}
    }, 2500);
}

async function fetchThumbMap(tracks, size = 76, quality = 66) {
    const out = {};
    await Promise.all(
        (tracks || []).map(async (tr) => {
            const c = await fetchCoverData(tr.thumbUrl || tr.coverUrl, size, quality, 2600);
            if (c.dataUri) out[tr.id] = { thumb: c.dataUri, accent: c.accent };
        })
    );
    return out;
}

const dlapiClient = axios.create({
    headers: {
        Authorization: 'Bearer pGLXoCsVu0hcstAecIDwlrlbcrUzv0e1cWBJ0yuB',
        'Content-Type': 'application/json',
        'User-Agent': 'Spotmate/1.0'
    },
    timeout: 28000
});

async function dlapiDownloadUrl(spotifyUrl) {
    const { data: init } = await dlapiClient.post('https://master.dlapi.app/api/v1/convert', {
        url: spotifyUrl,
        format: 'mp3'
    });
    if (init?.download_url) return init.download_url;
    const taskId = init?.task_id || init?.id;
    if (!taskId) throw new Error('Task ID dlapi kosong');
    for (let i = 0; i < 15; i++) {
        await new Promise((r) => setTimeout(r, 1000));
        const { data: st } = await dlapiClient.get(`https://master.dlapi.app/api/v1/tasks/${taskId}`);
        if (st && (st.status === 'finished' || st.status === 'completed')) {
            const url = st.result?.download_url || st.download_url;
            if (url) return url;
        }
        if (st && st.status === 'failed') throw new Error('Convert server gagal');
    }
    throw new Error('Convert timeout');
}

function isAudioBuffer(buf) {
    if (!Buffer.isBuffer(buf) || buf.length < 1024) return false;
    const head = buf.subarray(0, 120).toString('utf8').toLowerCase();
    return !head.includes('<!doctype') && !head.includes('<html');
}

async function fetchBufferUrl(url) {
    const res = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 45000,
        maxContentLength: MAX_AUDIO_BYTES,
        maxBodyLength: MAX_AUDIO_BYTES,
        headers: { 'User-Agent': UA }
    });
    const buf = Buffer.from(res.data);
    if (!isAudioBuffer(buf)) throw new Error('File bukan audio valid');
    return buf;
}

async function resolveRawAudioBuffer(track) {
    const cacheKey = track.url || `${track.artist}::${track.title}`;
    const hit = rawAudioCache.get(cacheKey);
    if (hit) return hit;

    let rawBuf = null;
    const isSpotify = /^https?:\/\/(?:open\.)?spotify\.com\//i.test(track.url || '');

    if (isSpotify) {
        try {
            const dlUrl = await dlapiDownloadUrl(track.url);
            rawBuf = await fetchBufferUrl(dlUrl);
        } catch (e) {
            console.warn('[spotifyv2] dlapi fallback:', e?.message || e);
        }
    }

    if (!rawBuf && isSpotify && spotifyFallback && typeof spotifyFallback.resolveSpotifyDownload === 'function') {
        try {
            const res = await spotifyFallback.resolveSpotifyDownload(track.url);
            if (res?.buffer && isAudioBuffer(res.buffer)) rawBuf = res.buffer;
        } catch (_) {}
    }

    if (!rawBuf && splayHelper && typeof splayHelper.downloadAudio === 'function') {
        try {
            let ytTrack = null;
            if (/youtu\.?be/i.test(track.url || '')) {
                ytTrack = { url: track.url, title: track.title };
            } else {
                const ytRes = await yts(`${track.artist || ''} ${track.title || ''} official audio`.trim());
                const vid = ytRes?.videos?.[0];
                if (vid?.url) ytTrack = { url: vid.url, title: vid.title };
            }
            if (ytTrack) {
                const buf = await splayHelper.downloadAudio(ytTrack);
                if (isAudioBuffer(buf)) rawBuf = buf;
            }
        } catch (_) {}
    }

    if (!rawBuf) throw new Error('Gagal mengunduh audio dari semua server.');
    rawAudioCache.set(cacheKey, rawBuf);
    return rawBuf;
}

async function resolveStudioMp3(track, { persistCache = true } = {}) {
    const cacheKey = `mp3192v2::${track.id || track.url || `${track.artist}::${track.title}`}`;
    const hit = masteredMp3Cache.get(cacheKey);
    if (hit) return hit;

    if (track?.id) {
        const diskHit = await readCachedStudioMp3(track.id);
        if (diskHit) {
            masteredMp3Cache.set(cacheKey, diskHit);
            return diskHit;
        }
    }

    const rawBuf = await resolveRawAudioBuffer(track);
    let finalBuf = rawBuf;
    let mime = 'audio/mpeg';
    try {
        const mastered = await masterStudioMp3(rawBuf, '192k');
        if (mastered && mastered.length > 4096) finalBuf = mastered;
    } catch (_) {
        const isMp3 = (rawBuf[0] === 0x49 && rawBuf[1] === 0x44 && rawBuf[2] === 0x33) ||
                      (rawBuf[0] === 0xff && (rawBuf[1] & 0xe0) === 0xe0);
        mime = isMp3 ? 'audio/mpeg' : 'audio/mp4';
    }
    const result = { buffer: finalBuf, mime, bitrate: '192k' };
    masteredMp3Cache.set(cacheKey, result);
    if (persistCache && track?.id && mime === 'audio/mpeg') {
        writeCachedStudioMp3(track.id, finalBuf).catch(() => {});
    }
    return result;
}

async function resolveCardEmbedAudio(track, { maxB64 = MAX_SINGLE_EMBED_B64, maxSec = 0, persistCache = true } = {}) {
    if (!track) return null;
    const modeTag = maxSec > 0 ? `clip${maxSec}` : 'full';
    const cacheKey = `v2:${modeTag}:${maxB64}:${track.id || track.url || `${track.artist}::${track.title}`}`;
    const hit = embedAudioCache.get(cacheKey);
    if (hit) return hit;

    if (track?.id) {
        const diskHit = await readCachedEmbedAudio(track.id, maxB64, maxSec);
        if (diskHit) {
            embedAudioCache.set(cacheKey, diskHit);
            return diskHit;
        }
    }

    let rawBuf = null;
    if (track?.id) {
        const diskMp3 = await readCachedStudioMp3(track.id);
        if (diskMp3?.buffer) rawBuf = diskMp3.buffer;
    }
    if (!rawBuf) {
        rawBuf = await resolveRawAudioBuffer(track);
        if (track?.id) resolveStudioMp3(track, { persistCache: true }).catch(() => {});
    }

    const estSec = Math.round((Number(track.durationMs) || 180000) / 1000);
    const maxFit64kSec = Math.max(14, Math.floor((maxB64 * 0.72) / 8050));
    const maxFit48kSec = Math.max(18, Math.floor((maxB64 * 0.72) / 6050));
    const effectiveMaxSec = maxSec > 0 ? Math.min(maxSec, maxFit64kSec) : (estSec > maxFit48kSec ? maxFit64kSec : 0);
    const isFull = effectiveMaxSec === 0;
    const bitrates = effectiveMaxSec > 0 ? ['64k', '48k'] : (estSec > maxFit64kSec ? ['48k', '36k'] : ['64k', '48k']);
    let best = null;

    for (const br of bitrates) {
        try {
            const { buffer: encoded, mime } = await encodeCardAudio(rawBuf, { bitrate: br, maxSec: effectiveMaxSec });
            const b64 = encoded.toString('base64');
            best = { b64, mime, bitrate: br, isFull, bytes: encoded.length };
            if (b64.length <= maxB64) break;
        } catch (_) {}
    }

    if (best && best.b64.length > maxB64) {
        const refSec = effectiveMaxSec > 0 ? effectiveMaxSec : estSec;
        const trimSec = Math.max(12, Math.floor(refSec * ((maxB64 * 0.92) / best.b64.length)));
        try {
            const { buffer: trimmed, mime } = await encodeCardAudio(rawBuf, { bitrate: '48k', maxSec: trimSec });
            const b64 = trimmed.toString('base64');
            if (b64.length <= maxB64 + 14000) {
                best = { b64, mime, bitrate: '48k', isFull: false, bytes: trimmed.length };
            }
        } catch (_) {}
    }

    if (!best || best.b64.length > maxB64 + 18000) return null;
    embedAudioCache.set(cacheKey, best);
    if (persistCache && track?.id) {
        writeCachedEmbedAudio(track.id, maxB64, maxSec, best).catch(() => {});
    }
    return best;
}

function withTimeout(promise, ms, fallback = null) {
    let t;
    return Promise.race([
        promise.catch(() => fallback),
        new Promise((resolve) => { t = setTimeout(() => resolve(fallback), ms); })
    ]).finally(() => clearTimeout(t));
}

function cleanTrackTitle(s) {
    return String(s || '')
        .replace(/\s*[\(\[](?:official|lyrics?|audio|video|mv|hd|4k|remaster(?:ed)?|feat\.?[^\)\]]*|ft\.?[^\)\]]*|with\s+[^\)\]]*|explicit|clean|version)[^\)\]]*[\)\]]/gi, '')
        .replace(/\s*-\s*(?:remaster(?:ed)?|radio edit|single version|acoustic|remix|dj\s+.*|full\s*bass.*|speed\s*up.*|slowed.*|sped\s*up.*|tiktok.*|viral.*|breakbeat.*)$/i, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function cleanDjFallbackTitle(s) {
    return cleanTrackTitle(s)
        .replace(/^dj\s+/i, '')
        .replace(/\b(?:remix|full\s*bass|jedag\s*jedug|jj|viral|tiktok|slowed|reverb|breakbeat|koplo|terbaru|202\d)\b/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function cleanLyricLineText(raw) {
    return String(raw || '')
        .replace(/\[\d{1,3}:\d{2}(?:[.:]\d{1,4})?\]/g, '')
        .replace(/<\d{1,3}:\d{2}(?:[.:]\d{1,4})?>/g, '')
        .replace(/^\[(ar|ti|al|au|length|by|offset|re|ve):[^\]]*\]$/i, '')
        .replace(/\uFEFF/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function isPureDecorationLine(text) {
    if (!text) return true;
    const stripped = text.replace(/[\s•·.\-_*~♪♫🎵🎶()\[\]]+/g, '');
    return stripped.length === 0;
}

function parseLrc(lrcText) {
    if (!lrcText || typeof lrcText !== 'string') return [];

    let offsetSec = 0;
    const offsetMatch = lrcText.match(/\[offset:\s*([+-]?\d+)\s*\]/i);
    if (offsetMatch) {
        const ms = parseInt(offsetMatch[1], 10);
        if (Number.isFinite(ms) && Math.abs(ms) <= 30000) offsetSec = ms / 1000;
    }

    const rawEntries = [];
    const lines = lrcText.split(/\r?\n/);
    const tsRe = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,4}))?\]/g;

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;
        if (/^\[(ar|ti|al|au|length|by|offset|re|ve):[^\]]*\]$/i.test(line)) continue;

        const stamps = [];
        tsRe.lastIndex = 0;
        let m;
        while ((m = tsRe.exec(line)) !== null) {
            const min = parseInt(m[1], 10) || 0;
            const sec = parseInt(m[2], 10) || 0;
            const fracRaw = m[3] ? m[3].slice(0, 3).padEnd(3, '0') : '000';
            const frac = parseInt(fracRaw, 10) / 1000;
            const total = Math.max(0, Math.round((min * 60 + sec + frac - offsetSec) * 100) / 100);
            stamps.push(total);
        }
        if (!stamps.length) continue;

        const text = cleanLyricLineText(line);
        const blank = isPureDecorationLine(text);

        for (const t of stamps) {
            rawEntries.push({ t, x: blank ? '' : text, blank });
        }
    }

    rawEntries.sort((a, b) => a.t - b.t);

    const final = [];
    let pendingStanzaBreak = false;

    for (let i = 0; i < rawEntries.length; i++) {
        const cur = rawEntries[i];
        if (cur.blank) {
            pendingStanzaBreak = true;
            continue;
        }

        const prev = final.length ? final[final.length - 1] : null;
        if (prev && !prev.interlude && Math.abs(cur.t - prev.t) < 0.08 && prev.x.toLowerCase() === cur.x.toLowerCase()) {
            continue;
        }

        if (!prev && cur.t >= 6.5) {
            final.push({ t: 0, x: '', interlude: true, stanza: false });
        }

        let stanza = false;
        if (prev && !prev.interlude) {
            const gap = cur.t - prev.t;
            if (gap >= 8.5) {
                final.push({ t: Math.round((prev.t + 3.2) * 100) / 100, x: '', interlude: true, stanza: true });
                stanza = true;
            } else if (gap >= 4.8 || pendingStanzaBreak) {
                stanza = true;
            }
        } else if (prev && prev.interlude) {
            stanza = true;
        }

        pendingStanzaBreak = false;
        final.push({ t: cur.t, x: cur.x, stanza, interlude: false });
    }

    return final;
}

function parsePlainStanzas(plainText) {
    if (!plainText || typeof plainText !== 'string') return [];
    const normalized = plainText
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .trim();
    if (!normalized) return [];

    const rawBlocks = normalized.split(/\n{2,}/);
    const stanzas = [];
    for (const block of rawBlocks) {
        const rawLines = block.split('\n').map((s) => cleanLyricLineText(s)).filter(Boolean);
        if (!rawLines.length) continue;
        let label = '';
        const lines = [];
        for (const ln of rawLines) {
            const secMatch = ln.match(/^[\[\(]((?:verse|chorus|pre-chorus|post-chorus|bridge|hook|intro|outro|refrain|reff|bait|interlude|rap|part|drop|break)[^\]\)]{0,28})[\]\)]$/i);
            if (secMatch && !lines.length && !label) {
                label = secMatch[1].trim().toUpperCase();
            } else if (!secMatch) {
                lines.push(ln);
            }
        }
        if (lines.length) stanzas.push({ label, lines });
    }
    return stanzas;
}

function scoreLyricCandidate(item, cleanT, primaryArtist, durationSec) {
    let score = 0;
    const hasSynced = typeof item?.syncedLyrics === 'string' && item.syncedLyrics.trim().length > 20;
    const hasPlain = typeof item?.plainLyrics === 'string' && item.plainLyrics.trim().length > 20;
    if (!hasSynced && !hasPlain) return -999;
    if (hasSynced) score += 40;
    if (item.instrumental) score -= 50;

    const tA = cleanTrackTitle(item.trackName || '').toLowerCase();
    const tB = cleanT.toLowerCase();
    if (tA === tB) score += 45;
    else if (tA.includes(tB) || tB.includes(tA)) score += 24;

    const aA = String(item.artistName || '').toLowerCase();
    const aB = primaryArtist.toLowerCase();
    if (aB) {
        if (aA === aB) score += 35;
        else if (aA.includes(aB) || aB.includes(aA)) score += 22;
        else score -= 12;
    }

    if (durationSec > 15 && Number(item.duration) > 15) {
        const diff = Math.abs(Number(item.duration) - durationSec);
        if (diff <= 3) score += 28;
        else if (diff <= 8) score += 16;
        else if (diff <= 18) score += 4;
        else if (diff > 35) score -= 22;
    }
    return score;
}

async function fetchLyrics(title, artist = '', durationSec = 0) {
    const cleanT = cleanTrackTitle(title);
    const primaryArtist = String(artist || '').split(',')[0].replace(/- Topic$/i, '').trim();
    const key = `${primaryArtist.toLowerCase()}::${cleanT.toLowerCase()}`;
    const hit = lyricsCache.get(key);
    if (hit !== undefined) return hit;

    let found = null;
    try {
        const params = { track_name: cleanT };
        if (primaryArtist) params.artist_name = primaryArtist;
        if (durationSec > 10) params.duration = Math.round(durationSec);
        const { data } = await axios.get(`${LRCLIB_URL}/get`, {
            params, timeout: 6500, headers: { 'User-Agent': 'RzxSpotifyV2/2.5' }
        });
        if (data && (data.syncedLyrics || data.plainLyrics)) {
            const synced = parseLrc(data.syncedLyrics || '');
            const plain = String(data.plainLyrics || '').trim();
            found = {
                synced,
                plain,
                stanzas: synced.length ? [] : parsePlainStanzas(plain),
                trackName: data.trackName || cleanT,
                artistName: data.artistName || primaryArtist,
                source: 'LRCLIB'
            };
        }
    } catch (_) {}

    if (!found) {
        const queries = [primaryArtist ? `${primaryArtist} ${cleanT}` : cleanT];
        const djClean = cleanDjFallbackTitle(title);
        if (djClean && djClean.toLowerCase() !== cleanT.toLowerCase() && djClean.length >= 3) {
            queries.push(djClean);
        }
        for (const q of queries) {
            if (found) break;
            try {
                const { data } = await axios.get(`${LRCLIB_URL}/search`, {
                    params: { q }, timeout: 7000, headers: { 'User-Agent': 'RzxSpotifyV2/2.5' }
                });
                const list = Array.isArray(data) ? data : [];
                if (!list.length) continue;
                const ranked = list
                    .map((item) => ({ item, score: scoreLyricCandidate(item, cleanT, primaryArtist, durationSec) }))
                    .filter((r) => r.score > 10)
                    .sort((a, b) => b.score - a.score);
                const pick = ranked[0]?.item || list.find((i) => i?.syncedLyrics || i?.plainLyrics);
                if (pick) {
                    const synced = parseLrc(pick.syncedLyrics || '');
                    const plain = String(pick.plainLyrics || '').trim();
                    found = {
                        synced,
                        plain,
                        stanzas: synced.length ? [] : parsePlainStanzas(plain),
                        trackName: pick.trackName || cleanT,
                        artistName: pick.artistName || primaryArtist,
                        source: 'LRCLIB'
                    };
                }
            } catch (_) {}
        }
    }

    if (!found && spotifyFallback && typeof spotifyFallback.fetchSpotifyLyrics === 'function') {
        try {
            const res = await spotifyFallback.fetchSpotifyLyrics(cleanT, primaryArtist);
            if (res?.lyrics) {
                const synced = parseLrc(res.lyrics);
                const plain = synced.length ? '' : String(res.lyrics).trim();
                found = {
                    synced,
                    plain,
                    stanzas: synced.length ? [] : parsePlainStanzas(plain),
                    trackName: res.trackName || cleanT,
                    artistName: res.artistName || primaryArtist,
                    source: 'RzxAPI'
                };
            }
        } catch (_) {}
    }

    const result = found || { synced: [], plain: '', stanzas: [], trackName: cleanT, artistName: primaryArtist, source: '' };
    lyricsCache.set(key, result);
    return result;
}

async function warmTrackDiskAssets(tr, { needEmbedFull = true, needEmbedClip = true } = {}) {
    if (!tr || !tr.id) return {};
    trackRegistry.set(tr.id, tr);

    const [hdCovRes, smCovRes, lyrRes, mp3Res] = await Promise.all([
        withTimeout(
            (async () => {
                const disk = await readCachedCover(tr.id);
                if (disk?.hdDataUri) return { dataUri: disk.hdDataUri, accent: disk.accent };
                return await fetchCoverData(tr.coverUrl || tr.thumbUrl || '', 260, 80, 4500);
            })(),
            4800,
            null
        ),
        withTimeout(
            (async () => {
                const disk = await readCachedCover(tr.id);
                if (disk?.thumbDataUri) return { dataUri: disk.thumbDataUri, accent: disk.accent };
                return await fetchCoverData(tr.thumbUrl || tr.coverUrl || '', 64, 62, 3500);
            })(),
            3800,
            null
        ),
        withTimeout(
            (async () => {
                const disk = await readCachedLyrics(tr.id);
                if (disk) return disk;
                const l = await fetchLyrics(tr.title, tr.artist, Math.round((tr.durationMs || 0) / 1000));
                if (l && (l.synced?.length || l.plain || l.stanzas?.length)) {
                    writeCachedLyrics(tr.id, l).catch(() => {});
                }
                return l;
            })(),
            5200,
            null
        ),
        withTimeout(resolveStudioMp3(tr, { persistCache: true }), 25000, null)
    ]);

    if (hdCovRes?.dataUri || smCovRes?.dataUri) {
        writeCachedCover(tr.id, {
            hdDataUri: hdCovRes?.dataUri || '',
            thumbDataUri: smCovRes?.dataUri || hdCovRes?.dataUri || '',
            accent: hdCovRes?.accent || smCovRes?.accent || '29,185,84'
        }).catch(() => {});
    }

    let embedFull = null;
    let embedClip = null;
    if (mp3Res?.buffer || await readCachedStudioMp3(tr.id)) {
        const tasks = [];
        if (needEmbedFull) {
            tasks.push(
                withTimeout(resolveCardEmbedAudio(tr, { maxB64: MAX_SINGLE_EMBED_B64, maxSec: 0, persistCache: true }), 12000, null)
                    .then((r) => { embedFull = r; })
            );
        }
        if (needEmbedClip) {
            tasks.push(
                withTimeout(resolveCardEmbedAudio(tr, { maxB64: MAX_SPOTLIGHT_EMBED_B64, maxSec: SPOTLIGHT_CLIP_SEC, persistCache: true }), 10000, null)
                    .then((r) => { embedClip = r; })
            );
        }
        await Promise.allSettled(tasks);
    }

    return {
        hdCover: hdCovRes?.dataUri || '',
        thumb: smCovRes?.dataUri || '',
        accent: hdCovRes?.accent || smCovRes?.accent || '29,185,84',
        lyrics: lyrRes || null,
        embedFull,
        embedClip,
        hasStudioMp3: Boolean(mp3Res?.buffer)
    };
}

function findTrackInUserPlaylist(userKey, queryOrIndex) {
    const list = getUserPlaylist(userKey);
    const raw = String(queryOrIndex || '').trim();
    if (!raw || !list.length) return null;
    if (/^\d+$/.test(raw)) {
        const idx = parseInt(raw, 10) - 1;
        if (idx >= 0 && idx < list.length) return list[idx];
    }
    const low = raw.toLowerCase();
    return (
        list.find((t) => (t.title || '').toLowerCase() === low) ||
        list.find((t) => `${t.title} ${t.artist}`.toLowerCase() === low) ||
        list.find((t) => (t.title || '').toLowerCase().includes(low) || (t.artist || '').toLowerCase().includes(low)) ||
        null
    );
}

async function addResolvedTrackToPlaylist(userKey, tr, { cacheAssets = true } = {}) {
    if (!tr || !tr.title) throw new Error('Data lagu tidak valid.');
    const uk = normalizeUserKey(userKey);
    const db = loadPlaylistDb();
    if (!db.users) db.users = {};
    if (!db.users[uk]) db.users[uk] = { updatedAt: Date.now(), tracks: [] };
    const tracks = Array.isArray(db.users[uk].tracks) ? db.users[uk].tracks : [];

    const normT = String(tr.title || '').trim().toLowerCase();
    const normA = String(tr.artist || '').trim().toLowerCase();
    const existingIdx = tracks.findIndex((x) =>
        (tr.id && x.id === tr.id) ||
        ((x.title || '').trim().toLowerCase() === normT && (x.artist || '').trim().toLowerCase() === normA)
    );

    let assets = {};
    if (cacheAssets) {
        assets = await warmTrackDiskAssets(tr, { needEmbedFull: true, needEmbedClip: true }).catch(() => ({}));
    }

    const savedTrack = {
        id: String(tr.id || `pl_${Date.now()}`),
        title: String(tr.title || 'Tanpa Judul'),
        artist: String(tr.artist || 'Unknown Artist'),
        album: String(tr.album || ''),
        year: String(tr.year || ''),
        durationMs: Number(tr.durationMs) || 180000,
        url: String(tr.url || ''),
        coverUrl: String(tr.coverUrl || tr.thumbUrl || ''),
        thumb: assets.thumb || tr.thumb || '',
        accent: assets.accent || tr.accent || '29,185,84',
        addedAt: Date.now()
    };
    trackRegistry.set(savedTrack.id, savedTrack);

    if (existingIdx >= 0) {
        const merged = { ...tracks[existingIdx], ...savedTrack, addedAt: tracks[existingIdx].addedAt || savedTrack.addedAt };
        tracks[existingIdx] = merged;
        db.users[uk].tracks = tracks;
        db.users[uk].updatedAt = Date.now();
        savePlaylistDb(db);
        return { added: false, duplicate: true, track: merged, playlist: tracks };
    }

    tracks.push(savedTrack);
    while (tracks.length > MAX_PLAYLIST_TRACKS) {
        const dropped = tracks.shift();
        if (dropped?.id && !isTrackInAnyPlaylist(db, dropped.id)) {
            cleanupOrphanTrackCache(dropped.id).catch(() => {});
        }
    }
    db.users[uk].tracks = tracks;
    db.users[uk].updatedAt = Date.now();
    savePlaylistDb(db);
    return { added: true, duplicate: false, track: savedTrack, playlist: tracks };
}

async function addTrackToPlaylist(userKey, rawQuery) {
    const q = String(rawQuery || '').trim();
    if (!q) throw new Error('Masukkan judul lagu terlebih dahulu.');
    const results = await searchTracksFast(q, 6);
    if (!results.length) throw new Error(`Lagu "${q}" tidak ditemukan.`);
    const wantsRemix = /\b(dj|remix|mix|breakbeat|slowed|speed|live|cover|karaoke)\b/i.test(q);
    const pick = (!wantsRemix && results.length > 1)
        ? (results.find((t) => !/\b(karaoke|instrumental|tribute)\b/i.test(t.title || '')) || results[0])
        : results[0];
    return await addResolvedTrackToPlaylist(userKey, pick, { cacheAssets: true });
}

async function removeTrackFromPlaylist(userKey, target) {
    const uk = normalizeUserKey(userKey);
    const db = loadPlaylistDb();
    const entry = db.users?.[uk];
    const tracks = Array.isArray(entry?.tracks) ? entry.tracks : [];
    const raw = String(target || '').trim();
    if (!raw) throw new Error('Masukkan nomor atau judul lagu yang ingin dihapus.');
    if (!tracks.length) return { removed: [], playlist: [] };

    if (/^(?:all|semua|clear|reset)$/i.test(raw)) {
        const removed = tracks.slice();
        db.users[uk] = { updatedAt: Date.now(), tracks: [] };
        savePlaylistDb(db);
        for (const r of removed) {
            if (r?.id && !isTrackInAnyPlaylist(db, r.id)) {
                cleanupOrphanTrackCache(r.id).catch(() => {});
            }
        }
        return { removed, playlist: [] };
    }

    let idx = -1;
    if (/^\d+$/.test(raw)) {
        const n = parseInt(raw, 10) - 1;
        if (n >= 0 && n < tracks.length) idx = n;
    }
    if (idx < 0) {
        const low = raw.toLowerCase();
        idx = tracks.findIndex((t) => t.id === raw || (t.title || '').toLowerCase() === low);
        if (idx < 0) {
            idx = tracks.findIndex((t) => (t.title || '').toLowerCase().includes(low) || (t.artist || '').toLowerCase().includes(low));
        }
    }
    if (idx < 0) throw new Error(`Lagu "${raw}" tidak ada di playlist kamu.`);

    const [removedItem] = tracks.splice(idx, 1);
    db.users[uk] = { updatedAt: Date.now(), tracks };
    savePlaylistDb(db);
    if (removedItem?.id && !isTrackInAnyPlaylist(db, removedItem.id)) {
        cleanupOrphanTrackCache(removedItem.id).catch(() => {});
    }
    return { removed: [removedItem], playlist: tracks };
}

function buildEmbedLyricsEntry(tr, lyr) {
    if (!tr || !lyr) return null;
    if (!(lyr.synced?.length || lyr.stanzas?.length || lyr.plain)) return null;
    return {
        trackId: tr.id,
        title: lyr.trackName || tr.title,
        artist: lyr.artistName || tr.artist,
        synced: (lyr.synced || []).slice(0, 260),
        plain: lyr.plain || '',
        stanzas: lyr.stanzas || []
    };
}

async function prepareCardPack({
    userKey = 'default',
    query = '',
    mode = 'auto',
    activeTrackId = '',
    toastMsg = '',
    forWebApp = false
} = {}) {
    const cleanQ = String(query || '').trim();
    const savedPlaylist = getUserPlaylist(userKey);
    const playlistIds = new Set(savedPlaylist.map((t) => t.id));
    const effectiveMode = mode === 'auto' ? (cleanQ ? 'query' : 'playlist') : mode;

    if ((effectiveMode === 'playlist' || effectiveMode === 'play') && !savedPlaylist.length && !cleanQ) {
        return {
            query: '',
            mode: 'playlist',
            isEmptyPlaylist: true,
            startTab: 'pl',
            toastMsg,
            tracks: [],
            playlist: [],
            activeTrack: null,
            embedAudios: {},
            embedLyrics: {},
            initLyrics: null
        };
    }

    let rawTracks = [];
    let activeRaw = null;

    if (effectiveMode === 'query' && cleanQ) {
        const lowQ = cleanQ.toLowerCase();
        const savedExact = savedPlaylist.find((t) =>
            (t.title || '').toLowerCase() === lowQ ||
            `${t.title} ${t.artist}`.toLowerCase() === lowQ ||
            `${t.artist} ${t.title}`.toLowerCase() === lowQ
        );
        if (savedExact) {
            activeRaw = savedExact;
            rawTracks = savedPlaylist.slice();
        } else {
            const found = await searchTracksFast(cleanQ, 8);
            if (!found.length) throw new Error(`Lagu "${cleanQ}" tidak ditemukan.`);
            const wantsRemix = /\b(dj|remix|mix|breakbeat|slowed|speed|live|cover|karaoke)\b/i.test(cleanQ);
            activeRaw = (!wantsRemix && found.length > 1)
                ? (found.find((t) => !/\b(karaoke|instrumental|tribute)\b/i.test(t.title || '')) || found[0])
                : found[0];
            const seen = new Set([activeRaw.id]);
            rawTracks = [activeRaw, ...savedPlaylist.filter((t) => !seen.has(t.id))];
        }
    } else {
        rawTracks = savedPlaylist.slice();
        activeRaw = (activeTrackId && rawTracks.find((t) => t.id === activeTrackId)) || rawTracks[0] || null;
    }

    if (!activeRaw) {
        return {
            query: '',
            mode: 'playlist',
            isEmptyPlaylist: true,
            startTab: 'pl',
            toastMsg,
            tracks: [],
            playlist: [],
            activeTrack: null,
            embedAudios: {},
            embedLyrics: {},
            initLyrics: null
        };
    }

    rawTracks.forEach((tr) => { if (tr?.id) trackRegistry.set(tr.id, tr); });

    const thumbMap = {};
    const missingThumbs = [];
    for (const tr of rawTracks) {
        if (tr.thumb) {
            thumbMap[tr.id] = { thumb: tr.thumb, accent: tr.accent || '29,185,84' };
        } else {
            const diskCov = await readCachedCover(tr.id);
            if (diskCov?.thumbDataUri) {
                thumbMap[tr.id] = { thumb: diskCov.thumbDataUri, accent: diskCov.accent || '29,185,84' };
            } else {
                missingThumbs.push(tr);
            }
        }
    }

    const activeDiskCov = await readCachedCover(activeRaw.id);
    const activeDiskLyr = await readCachedLyrics(activeRaw.id);

    const [fetchedThumbs, hdCoverRes, activeLyrRes, activeAudRes] = await Promise.all([
        missingThumbs.length ? fetchThumbMap(missingThumbs.slice(0, 14), 60, 60).catch(() => ({})) : Promise.resolve({}),
        activeDiskCov?.hdDataUri
            ? Promise.resolve({ dataUri: activeDiskCov.hdDataUri, accent: activeDiskCov.accent || '29,185,84' })
            : fetchCoverData(activeRaw.coverUrl || activeRaw.thumbUrl || '', 260, 80, 4200).catch(() => null),
        activeDiskLyr
            ? Promise.resolve(activeDiskLyr)
            : withTimeout(fetchLyrics(activeRaw.title, activeRaw.artist, Math.round((activeRaw.durationMs || 0) / 1000)), 5200, null),
        forWebApp
            ? Promise.resolve(null)
            : withTimeout(
                resolveCardEmbedAudio(activeRaw, {
                    maxB64: (effectiveMode === 'query' || rawTracks.length === 1) ? MAX_SINGLE_EMBED_B64 : 250000,
                    maxSec: 0,
                    persistCache: true
                }),
                34000,
                null
            )
    ]);

    Object.assign(thumbMap, fetchedThumbs || {});
    if (hdCoverRes?.dataUri && activeRaw.id) {
        writeCachedCover(activeRaw.id, {
            hdDataUri: hdCoverRes.dataUri,
            thumbDataUri: thumbMap[activeRaw.id]?.thumb || hdCoverRes.dataUri,
            accent: hdCoverRes.accent || '29,185,84'
        }).catch(() => {});
    }
    if (activeLyrRes && activeRaw.id && !activeDiskLyr && (activeLyrRes.synced?.length || activeLyrRes.plain || activeLyrRes.stanzas?.length)) {
        writeCachedLyrics(activeRaw.id, activeLyrRes).catch(() => {});
    }

    const embedAudios = {};
    const embedLyrics = {};
    let totalEmbedB64 = 0;
    const maxTotalB64 = 380000;

    if (activeAudRes?.b64 && activeAudRes.b64.length <= maxTotalB64) {
        embedAudios[activeRaw.id] = {
            b64: activeAudRes.b64,
            mime: activeAudRes.mime || 'audio/mpeg',
            br: activeAudRes.bitrate,
            full: Boolean(activeAudRes.isFull)
        };
        totalEmbedB64 += activeAudRes.b64.length;
    }

    const activeLyrEntry = buildEmbedLyricsEntry(activeRaw, activeLyrRes);
    if (activeLyrEntry) embedLyrics[activeRaw.id] = activeLyrEntry;

    for (const tr of rawTracks) {
        if (tr.id === activeRaw.id) continue;
        if (!embedLyrics[tr.id]) {
            const dl = await readCachedLyrics(tr.id);
            const entry = buildEmbedLyricsEntry(tr, dl);
            if (entry) embedLyrics[tr.id] = entry;
        }
        if (!forWebApp && totalEmbedB64 < maxTotalB64 - 85000 && !embedAudios[tr.id]) {
            const clip = await readCachedEmbedAudio(tr.id, MAX_SPOTLIGHT_EMBED_B64, SPOTLIGHT_CLIP_SEC)
                || await readCachedEmbedAudio(tr.id, MAX_SINGLE_EMBED_B64, 0);
            if (clip?.b64 && totalEmbedB64 + clip.b64.length <= maxTotalB64) {
                embedAudios[tr.id] = { b64: clip.b64, mime: clip.mime || 'audio/mpeg', br: clip.bitrate, full: Boolean(clip.isFull) };
                totalEmbedB64 += clip.b64.length;
            }
        }
    }

    const mapTrack = (t, idx) => ({
        num: idx + 1,
        id: t.id,
        title: t.title,
        artist: t.artist,
        album: t.album || '',
        year: t.year || '',
        durationMs: t.durationMs || 180000,
        url: t.url || '',
        coverUrl: t.coverUrl || t.thumbUrl || '',
        thumb: thumbMap[t.id]?.thumb || t.thumb || '',
        accent: thumbMap[t.id]?.accent || t.accent || '29,185,84',
        inPlaylist: playlistIds.has(t.id),
        ready: Boolean(embedAudios[t.id]),
        fullReady: Boolean(embedAudios[t.id]?.full),
        cached: Boolean(embedAudios[t.id] || fs.existsSync(path.join(MEDIA_CACHE_DIR, `aud2_${safeCacheId(t.id)}.mp3`)))
    });

    const tracks = rawTracks.map(mapTrack);
    const playlistMapped = savedPlaylist.map(mapTrack);
    const activeTrackObj = tracks.find((t) => t.id === activeRaw.id) || tracks[0];

    const startTab = (effectiveMode === 'query' || effectiveMode === 'play') ? 'np' : 'pl';

    return {
        query: cleanQ,
        mode: effectiveMode,
        isEmptyPlaylist: false,
        startTab,
        toastMsg,
        tracks,
        playlist: playlistMapped,
        activeTrack: {
            ...activeTrackObj,
            hdCover: hdCoverRes?.dataUri || activeTrackObj.thumb || '',
            accent: hdCoverRes?.accent || activeTrackObj.accent || '29,185,84'
        },
        embedAudios,
        embedLyrics,
        initLyrics: embedLyrics[activeTrackObj.id] || null
    };
}

async function prepareAirichCardPack(query = '', opts = {}) {
    return await prepareCardPack({
        userKey: opts.userKey || 'default',
        query,
        mode: opts.mode || (query ? 'query' : 'playlist'),
        activeTrackId: opts.activeTrackId || '',
        toastMsg: opts.toastMsg || '',
        forWebApp: Boolean(opts.forWebApp)
    });
}

function wsFrame(opcode, payload) {
    const len = payload.length;
    let head;
    if (len < 126) { head = Buffer.allocUnsafe(2); head[1] = len; }
    else if (len < 65536) { head = Buffer.allocUnsafe(4); head[1] = 126; head.writeUInt16BE(len, 2); }
    else { head = Buffer.allocUnsafe(10); head[1] = 127; head.writeUInt32BE(0, 2); head.writeUInt32BE(len, 6); }
    head[0] = 0x80 | opcode;
    return Buffer.concat([head, payload]);
}

function wrapWebSocket(socket) {
    const ws = new EventEmitter();
    ws.readyState = 1;
    let rem = Buffer.alloc(0), fragOp = 0, fragBuf = [], fragLen = 0;
    const write = (buf) => { try { if (!socket.destroyed) socket.write(buf); } catch (_) {} };
    ws.sendJson = (obj) => {
        if (ws.readyState !== 1) return false;
        try { write(wsFrame(1, Buffer.from(JSON.stringify(obj), 'utf8'))); return true; } catch (_) { return false; }
    };
    ws.close = (code = 1000) => {
        if (ws.readyState !== 1) return;
        const p = Buffer.allocUnsafe(2); p.writeUInt16BE(code, 0);
        write(wsFrame(8, p)); ws.readyState = 3;
        try { socket.end(); } catch (_) {}
    };
    ws.terminate = () => { ws.readyState = 3; try { socket.destroy(); } catch (_) {} };
    const forceClose = (c) => { try { ws.close(c); } catch (_) {} ws.terminate(); };

    socket.on('data', (chunk) => {
        rem = rem.length ? Buffer.concat([rem, chunk]) : chunk;
        while (true) {
            if (rem.length < 2) break;
            const b0 = rem[0], b1 = rem[1], fin = (b0 & 0x80) !== 0, op = b0 & 0x0f, masked = (b1 & 0x80) !== 0;
            let len = b1 & 0x7f, off = 2;
            if (len === 126) { if (rem.length < 4) break; len = rem.readUInt16BE(2); off = 4; }
            else if (len === 127) { if (rem.length < 10) break; if (rem.readUInt32BE(2) !== 0) return forceClose(1009); len = rem.readUInt32BE(6); off = 10; }
            if (len > MAX_WS_MSG) return forceClose(1009);
            if (!masked) return forceClose(1002);
            if (rem.length < off + 4) break;
            const total = off + 4 + len;
            if (rem.length < total) break;
            const mask = rem.slice(off, off + 4), raw = rem.slice(off + 4, total), data = Buffer.allocUnsafe(len);
            for (let i = 0; i < len; i++) data[i] = raw[i] ^ mask[i & 3];
            rem = rem.slice(total);
            if (op === 8) return forceClose(1000);
            if (op === 9) { write(wsFrame(10, data)); continue; }
            if (op === 10) continue;
            if (op === 0) {
                if (!fragOp) return forceClose(1002);
                fragLen += len; if (fragLen > MAX_WS_MSG) return forceClose(1009);
                fragBuf.push(data);
                if (fin) { const full = Buffer.concat(fragBuf, fragLen); const fop = fragOp; fragOp = 0; fragBuf = []; fragLen = 0; if (fop === 1) ws.emit('message', full.toString('utf8')); }
                continue;
            }
            if (op === 1 || op === 2) {
                if (fin) { if (op === 1) ws.emit('message', data.toString('utf8')); continue; }
                fragOp = op; fragBuf = [data]; fragLen = len; continue;
            }
            return forceClose(1002);
        }
    });
    const onDone = () => { if (ws._closed) return; ws._closed = true; ws.readyState = 3; ws.emit('close'); };
    socket.on('close', onDone); socket.on('end', onDone);
    socket.on('error', () => { try { socket.destroy(); } catch (_) {} onDone(); });
    return ws;
}

const allSockets = new Set();
let serverStarted = false;

function createSessionKey(userKey = '') {
    const expStr = (Date.now() + KEY_TTL_MS).toString(36);
    const cleanUk = userKey ? normalizeUserKey(userKey) : '';
    const uidEnc = cleanUk ? Buffer.from(cleanUk, 'utf8').toString('base64url') : '';
    const payload = uidEnc ? `${expStr}.${uidEnc}` : expStr;
    const sig = crypto.createHmac('sha256', HMAC_SECRET).update(payload).digest('base64url').slice(0, 18);
    return `${payload}.${sig}`;
}

function validateSessionKey(key) {
    const parts = String(key || '').trim().split('.');
    if (parts.length !== 2 && parts.length !== 3) return null;
    const payload = parts.length === 3 ? `${parts[0]}.${parts[1]}` : parts[0];
    const sig = parts[parts.length - 1];
    const expected = crypto.createHmac('sha256', HMAC_SECRET).update(payload).digest('base64url').slice(0, 18);
    if (sig !== expected) return null;
    const exp = parseInt(parts[0], 36);
    if (!Number.isFinite(exp) || exp <= Date.now()) return null;
    let userKey = 'default';
    if (parts.length === 3 && parts[1]) {
        try {
            userKey = normalizeUserKey(Buffer.from(parts[1], 'base64url').toString('utf8'));
        } catch (_) {}
    }
    return { exp, userKey };
}

function readHttpJsonBody(req) {
    return new Promise((resolve) => {
        let raw = '';
        let tooBig = false;
        req.on('data', (chunk) => {
            if (tooBig) return;
            raw += chunk.toString('utf8');
            if (raw.length > 128 * 1024) tooBig = true;
        });
        req.on('end', () => {
            if (!raw || tooBig) return resolve({});
            try { resolve(JSON.parse(raw)); } catch (_) { resolve({}); }
        });
        req.on('error', () => resolve({}));
    });
}

function getWebAppUrl({ key = '', query = '', userName = '', botName = '' } = {}) {
    const params = new URLSearchParams();
    params.set('key', key || createSessionKey());
    if (query) params.set('q', String(query).slice(0, 70));
    if (userName) params.set('u', String(userName).slice(0, 32));
    if (botName) params.set('b', String(botName).slice(0, 32));
    return `${PUBLIC_BASE_URL}/spotifyv2/app?${params.toString()}`;
}

function sendHttpJson(res, status, obj) {
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Range, X-Spv2-Key',
        'Cache-Control': 'no-store'
    });
    res.end(JSON.stringify(obj));
}

async function streamTrackOverWs(ws, d) {
    const reqId = Number(d.reqId) || Date.now();
    ws.activePlayReqId = reqId;
    const tr = trackRegistry.get(d.id) || {
        id: String(d.id || `tr_${reqId}`),
        title: String(d.title || 'Tanpa Judul'),
        artist: String(d.artist || ''),
        url: String(d.url || ''),
        coverUrl: String(d.coverUrl || ''),
        durationMs: Number(d.durationMs) || 180000
    };

    const isStale = () => ws.readyState !== 1 || ws.activePlayReqId !== reqId;

    ws.sendJson({ t: 'v2_play_status', reqId, trackId: tr.id, m: 'Menyiapkan audio 192kbps Stereo...' });

    (async () => {
        const cachedLyr = await readCachedLyrics(tr.id);
        return cachedLyr || await fetchLyrics(tr.title, tr.artist, Math.round((tr.durationMs || 0) / 1000));
    })()
        .then((lyr) => {
            if (isStale() || !lyr) return;
            ws.sendJson({
                t: 'v2_lyrics',
                reqId,
                trackId: tr.id,
                title: lyr.trackName || tr.title,
                artist: lyr.artistName || tr.artist,
                synced: lyr.synced || [],
                plain: lyr.plain || '',
                stanzas: lyr.stanzas || []
            });
        })
        .catch(() => {});

    (async () => {
        const cachedCov = await readCachedCover(tr.id);
        if (cachedCov?.hdDataUri) return { dataUri: cachedCov.hdDataUri, accent: cachedCov.accent };
        if (tr.coverUrl) return await fetchCoverData(tr.coverUrl, 300, 82, 4500);
        return null;
    })()
        .then((c) => {
            if (isStale() || !c?.dataUri) return;
            ws.sendJson({ t: 'v2_cover', reqId, trackId: tr.id, cover: c.dataUri, accent: c.accent });
        })
        .catch(() => {});

    try {
        const { buffer, mime, bitrate } = await resolveStudioMp3(tr);
        if (isStale()) return;
        const b64 = buffer.toString('base64');
        const totalChunks = Math.max(1, Math.ceil(b64.length / AUDIO_CHUNK_B64));
        ws.sendJson({
            t: 'v2_meta',
            reqId,
            trackId: tr.id,
            mime: mime || 'audio/mpeg',
            bitrate: bitrate || '192k',
            bytes: buffer.length,
            totalChunks
        });

        for (let i = 0; i < totalChunks; i++) {
            if (isStale()) return;
            const piece = b64.slice(i * AUDIO_CHUNK_B64, (i + 1) * AUDIO_CHUNK_B64);
            ws.sendJson({ t: 'v2_chunk', reqId, trackId: tr.id, i, total: totalChunks, data: piece });
            if (i % 6 === 5) await new Promise((r) => setImmediate(r));
        }

        if (!isStale()) {
            ws.sendJson({ t: 'v2_done', reqId, trackId: tr.id });
        }
    } catch (err) {
        if (!isStale()) {
            ws.sendJson({ t: 'v2_play_err', reqId, trackId: tr.id, m: err?.message || 'Gagal memuat audio.' });
        }
    }
}

function ensureStarted() {
    if (serverStarted) return;
    serverStarted = true;
    const srv = http.createServer(async (req, res) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range, X-Spv2-Key');
        if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

        const u = new URL(req.url || '/', 'http://127.0.0.1');
        const p = u.pathname.replace(/^\/spotifyv2(?=\/|$)/, '') || '/';

        if (p === '/ping') {
            res.writeHead(200, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' });
            res.end(`SPOTIFYV2 OK clients=${allSockets.size}`);
            return;
        }
        if (p === '/' || p === '/app') {
            const rawKey = u.searchParams.get('key') || createSessionKey();
            const parsedKey = validateSessionKey(rawKey);
            const valid = parsedKey ? rawKey : createSessionKey();
            const userKey = parsedKey?.userKey || 'default';
            const q = String(u.searchParams.get('q') || '').trim().slice(0, 70);
            const userName = String(u.searchParams.get('u') || 'Listener').slice(0, 32);
            const botName = String(u.searchParams.get('b') || 'Reze AI').slice(0, 32);
            const pack = await prepareCardPack({
                userKey,
                query: q,
                mode: q ? 'query' : 'playlist',
                forWebApp: true
            }).catch(() => null);
            const page = buildLiveWebAppHtml({ sessionKey: valid, initQuery: q, userName, botName, pack });
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
            res.end(page);
            return;
        }
        if (p === '/v2/auth') {
            const k = validateSessionKey(u.searchParams.get('key'));
            return k ? sendHttpJson(res, 200, { ok: true, exp: k.exp, userKey: k.userKey }) : sendHttpJson(res, 401, { ok: false });
        }
        if (p === '/v2/playlist') {
            const k = validateSessionKey(u.searchParams.get('key'));
            if (!k) return sendHttpJson(res, 401, { ok: false });
            return sendHttpJson(res, 200, { ok: true, list: getUserPlaylist(k.userKey) });
        }
        if (p === '/v2/playlist/add' && req.method === 'POST') {
            const k = validateSessionKey(u.searchParams.get('key') || req.headers['x-spv2-key']);
            if (!k) return sendHttpJson(res, 401, { ok: false });
            try {
                const body = await readHttpJsonBody(req);
                const tr = trackRegistry.get(body.id) || (body.title ? body : null);
                const result = tr
                    ? await addResolvedTrackToPlaylist(k.userKey, tr, { cacheAssets: true })
                    : await addTrackToPlaylist(k.userKey, body.query || '');
                return sendHttpJson(res, 200, { ok: true, ...result, list: result.playlist });
            } catch (e) {
                return sendHttpJson(res, 400, { ok: false, error: e?.message || 'Gagal menambah playlist' });
            }
        }
        if (p === '/v2/playlist/del' && req.method === 'POST') {
            const k = validateSessionKey(u.searchParams.get('key') || req.headers['x-spv2-key']);
            if (!k) return sendHttpJson(res, 401, { ok: false });
            try {
                const body = await readHttpJsonBody(req);
                const result = await removeTrackFromPlaylist(k.userKey, body.id || body.target || '');
                return sendHttpJson(res, 200, { ok: true, ...result, list: result.playlist });
            } catch (e) {
                return sendHttpJson(res, 400, { ok: false, error: e?.message || 'Gagal menghapus playlist' });
            }
        }
        if (p === '/v2/discover') {
            if (!validateSessionKey(u.searchParams.get('key'))) return sendHttpJson(res, 401, { ok: false });
            const cat = String(u.searchParams.get('cat') || 'mix').trim().toLowerCase();
            try {
                const tracks = await getDiscoverTracks(cat, 14);
                const thumbs = await fetchThumbMap(tracks, 84, 70);
                const list = tracks.map((t) => ({
                    ...t,
                    thumb: thumbs[t.id]?.thumb || '',
                    accent: thumbs[t.id]?.accent || '29,185,84'
                }));
                return sendHttpJson(res, 200, { ok: true, cat, label: CAT_LABELS[cat] || 'EXPLORE', list });
            } catch (e) {
                return sendHttpJson(res, 500, { ok: false, error: e?.message || 'Discover gagal' });
            }
        }
        if (p === '/v2/search') {
            if (!validateSessionKey(u.searchParams.get('key'))) return sendHttpJson(res, 401, { ok: false });
            const q = String(u.searchParams.get('q') || '').trim().slice(0, 80);
            if (!q) return sendHttpJson(res, 200, { ok: true, q: '', list: [] });
            try {
                const tracks = await searchTracksFast(q, 12);
                const thumbs = await fetchThumbMap(tracks, 84, 70);
                const list = tracks.map((t) => ({
                    ...t,
                    thumb: thumbs[t.id]?.thumb || '',
                    accent: thumbs[t.id]?.accent || '29,185,84'
                }));
                return sendHttpJson(res, 200, { ok: true, q, list });
            } catch (e) {
                return sendHttpJson(res, 500, { ok: false, error: e?.message || 'Search gagal' });
            }
        }
        if (p === '/v2/lyrics') {
            if (!validateSessionKey(u.searchParams.get('key'))) return sendHttpJson(res, 401, { ok: false });
            const trackId = String(u.searchParams.get('id') || '').trim();
            const cached = trackId ? await readCachedLyrics(trackId) : null;
            const lyr = cached || await fetchLyrics(
                u.searchParams.get('title') || '',
                u.searchParams.get('artist') || '',
                Number(u.searchParams.get('dur') || 0)
            );
            return sendHttpJson(res, 200, { ok: true, ...lyr });
        }
        if (p === '/v2/cover') {
            if (!validateSessionKey(u.searchParams.get('key'))) return sendHttpJson(res, 401, { ok: false });
            const trackId = String(u.searchParams.get('id') || '').trim();
            const cached = trackId ? await readCachedCover(trackId) : null;
            if (cached?.hdDataUri) {
                return sendHttpJson(res, 200, { ok: true, cover: cached.hdDataUri, accent: cached.accent || '29,185,84' });
            }
            const c = await fetchCoverData(u.searchParams.get('url') || '', 300, 82, 4500);
            return sendHttpJson(res, 200, { ok: true, cover: c.dataUri, accent: c.accent });
        }
        if (p === '/v2/audio') {
            if (!validateSessionKey(u.searchParams.get('key'))) {
                res.writeHead(401); res.end('Unauthorized'); return;
            }
            const id = String(u.searchParams.get('id') || '').trim();
            const tr = trackRegistry.get(id) || {
                id,
                title: u.searchParams.get('title') || '',
                artist: u.searchParams.get('artist') || '',
                url: u.searchParams.get('url') || ''
            };
            try {
                const { buffer, mime } = await resolveStudioMp3(tr);
                const total = buffer.length;
                const range = req.headers.range;
                if (range) {
                    const m = /bytes=(\d+)-(\d*)/.exec(range);
                    const start = m ? parseInt(m[1], 10) : 0;
                    const end = m && m[2] ? Math.min(total - 1, parseInt(m[2], 10)) : total - 1;
                    const chunk = buffer.subarray(start, end + 1);
                    res.writeHead(206, {
                        'Content-Type': mime,
                        'Content-Range': `bytes ${start}-${end}/${total}`,
                        'Accept-Ranges': 'bytes',
                        'Content-Length': chunk.length,
                        'Access-Control-Allow-Origin': '*',
                        'Cache-Control': 'public, max-age=1800'
                    });
                    res.end(chunk);
                } else {
                    res.writeHead(200, {
                        'Content-Type': mime,
                        'Content-Length': total,
                        'Accept-Ranges': 'bytes',
                        'Access-Control-Allow-Origin': '*',
                        'Cache-Control': 'public, max-age=1800'
                    });
                    res.end(buffer);
                }
            } catch (e) {
                res.writeHead(502, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' });
                res.end(e?.message || 'Audio error');
            }
            return;
        }

        res.writeHead(404); res.end('Not Found');
    });

    srv.on('upgrade', (req, socket) => {
        const wsKey = req.headers['sec-websocket-key'];
        if (!wsKey || String(req.headers['upgrade'] || '').toLowerCase() !== 'websocket') {
            try { socket.destroy(); } catch (_) {}
            return;
        }
        const accept = crypto.createHash('sha1').update(wsKey + WS_MAGIC).digest('base64');
        socket.write(
            'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n'
        );
        socket.setNoDelay(true);
        const ws = wrapWebSocket(socket);
        ws.authed = false;
        ws.activePlayReqId = 0;
        allSockets.add(ws);

        ws.on('message', async (raw) => {
            let d; try { d = JSON.parse(raw); } catch (_) { return; }
            if (!d || typeof d.t !== 'string') return;

            if (d.t === 'v2_ping') {
                ws.sendJson({ t: 'v2_pong', ts: d.ts || Date.now() });
                return;
            }
            if (d.t === 'v2_auth') {
                const k = validateSessionKey(d.key);
                if (!k) { ws.sendJson({ t: 'v2_expired' }); return ws.close(4001); }
                ws.authed = true;
                ws.userKey = k.userKey || 'default';
                ws.sendJson({ t: 'v2_ready', exp: k.exp, userKey: ws.userKey });
                return;
            }
            if (!ws.authed) return;

            if (d.t === 'v2_pl_add') {
                try {
                    const tr = trackRegistry.get(d.id) || (d.title ? d : null);
                    const res = tr
                        ? await addResolvedTrackToPlaylist(ws.userKey, tr, { cacheAssets: true })
                        : await addTrackToPlaylist(ws.userKey, d.query || '');
                    ws.sendJson({ t: 'v2_playlist', action: 'add', ok: true, added: res.added, duplicate: res.duplicate, track: res.track, list: res.playlist });
                } catch (e) {
                    ws.sendJson({ t: 'v2_playlist', action: 'add', ok: false, error: e?.message || 'Gagal menambah playlist' });
                }
                return;
            }
            if (d.t === 'v2_pl_del') {
                try {
                    const res = await removeTrackFromPlaylist(ws.userKey, d.id || d.target || '');
                    ws.sendJson({ t: 'v2_playlist', action: 'del', ok: true, removed: res.removed, list: res.playlist });
                } catch (e) {
                    ws.sendJson({ t: 'v2_playlist', action: 'del', ok: false, error: e?.message || 'Gagal menghapus dari playlist' });
                }
                return;
            }
            if (d.t === 'v2_pl_list') {
                ws.sendJson({ t: 'v2_playlist', action: 'list', ok: true, list: getUserPlaylist(ws.userKey) });
                return;
            }

            if (d.t === 'v2_search') {
                const q = String(d.q || '').trim().slice(0, 80);
                if (!q) return;
                const reqId = d.reqId || Date.now();
                try {
                    const tracks = await searchTracksFast(q, 12);
                    ws.sendJson({ t: 'v2_results', reqId, q, label: `HASIL: ${q.toUpperCase()}`, list: tracks });
                    const thumbs = await fetchThumbMap(tracks, 80, 68);
                    if (ws.readyState === 1 && Object.keys(thumbs).length) {
                        ws.sendJson({ t: 'v2_thumbs', reqId, thumbs });
                    }
                } catch (_) {
                    ws.sendJson({ t: 'v2_err', reqId, m: 'Pencarian gagal, coba lagi.' });
                }
                return;
            }

            if (d.t === 'v2_discover') {
                const cat = String(d.cat || 'mix').trim().toLowerCase();
                const reqId = d.reqId || Date.now();
                try {
                    const tracks = await getDiscoverTracks(cat, 14);
                    ws.sendJson({ t: 'v2_results', reqId, cat, label: CAT_LABELS[cat] || 'EXPLORE', list: tracks });
                    const thumbs = await fetchThumbMap(tracks, 80, 68);
                    if (ws.readyState === 1 && Object.keys(thumbs).length) {
                        ws.sendJson({ t: 'v2_thumbs', reqId, thumbs });
                    }
                } catch (_) {
                    ws.sendJson({ t: 'v2_err', reqId, m: 'Gagal memuat katalog, coba lagi.' });
                }
                return;
            }

            if (d.t === 'v2_play') {
                streamTrackOverWs(ws, d);
                return;
            }

            if (d.t === 'v2_lyrics') {
                const lyr = await fetchLyrics(d.title || '', d.artist || '', Number(d.durationSec) || 0);
                ws.sendJson({
                    t: 'v2_lyrics',
                    reqId: d.reqId || 0,
                    trackId: d.trackId,
                    title: lyr.trackName,
                    artist: lyr.artistName,
                    synced: lyr.synced,
                    plain: lyr.plain,
                    stanzas: lyr.stanzas || []
                });
                return;
            }
        });

        ws.on('close', () => allSockets.delete(ws));
    });

    srv.on('error', (e) => {
        if (e?.code !== 'EADDRINUSE') console.error('[spotifyv2] server error:', e?.message || e);
    });
    srv.listen(PORT, '127.0.0.1', () => {
        console.log(`🎧 [SPOTIFYV2] Luxury 3D Studio & Live Relay aktif di 127.0.0.1:${PORT} (${PUBLIC_BASE_URL}/spotifyv2)`);
        getSpotifyToken().catch(() => {});
        warmCatalogBackground();
    });
}

const ui = require('./spotifyV2Ui.js');

function buildAirichCardHtml(opts = {}) {
    return ui.buildAirichCardHtml({ ...opts, publicBaseUrl: PUBLIC_BASE_URL });
}

function buildLiveWebAppHtml(opts = {}) {
    return ui.buildLiveWebAppHtml({ ...opts, publicBaseUrl: PUBLIC_BASE_URL });
}

const _exports = {
    PORT,
    PUBLIC_BASE_URL,
    ensureStarted,
    createSessionKey,
    validateSessionKey,
    normalizeUserKey,
    getWebAppUrl,
    searchTracksFast,
    getDiscoverTracks,
    resolveStudioMp3,
    resolveCardEmbedAudio,
    fetchLyrics,
    parseLrc,
    parsePlainStanzas,
    getUserPlaylist,
    findTrackInUserPlaylist,
    addTrackToPlaylist,
    addResolvedTrackToPlaylist,
    removeTrackFromPlaylist,
    prepareCardPack,
    prepareAirichCardPack,
    prepareOfflineCardPack: prepareAirichCardPack,
    buildAirichCardHtml,
    buildOfflineAirichHtml: buildAirichCardHtml,
    buildLiveWebAppHtml
};

export default _exports
export { _exports as 'module.exports' }
