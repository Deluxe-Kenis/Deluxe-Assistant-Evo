/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : 𝘾𝙍𝙀𝘼𝙏𝙊𝙍 : @rnzdzy_
 * © : 𝙒𝙃𝘼𝙏𝙎𝘼𝙋𝙋 : wa.me/6283165835004
 * © : 𝘾𝙃𝘼𝙉𝙉𝙀𝙇 : https://whatsapp.com/channel/0029Vb91zWW2UPBL81ZqwJ39
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/



import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import axios from 'axios'
import path from 'path'
import os from 'os'
import fs from 'fs/promises'
import fsSync from 'fs'
import _m51 from 'child_process'
const { spawn, spawnSync } = _m51

const LRCLIB_URL = 'https://lrclib.net/api';
const OPUS_MIME = 'audio/webm;codecs=opus';
const OPUS_CHAIN = ['24k', '16k', '12k'];
const MAX_B64_BYTES = 800_000;

let _play2FfmpegCache = null;
function resolvePlay2FfmpegBin() {
    if (_play2FfmpegCache) return _play2FfmpegCache;
    const candidates = [];
    if (process.env.FFMPEG_PATH) candidates.push(process.env.FFMPEG_PATH);
    if (fsSync.existsSync('/usr/local/bin/ffmpeg')) candidates.push('/usr/local/bin/ffmpeg');
    if (fsSync.existsSync('/usr/bin/ffmpeg')) candidates.push('/usr/bin/ffmpeg');
    try {
        const ffStatic = require('ffmpeg-static');
        if (typeof ffStatic === 'string' && fsSync.existsSync(ffStatic)) candidates.push(ffStatic);
    } catch (_) {}
    try {
        const ffInst = require('@ffmpeg-installer/ffmpeg');
        if (ffInst?.path && fsSync.existsSync(ffInst.path)) candidates.push(ffInst.path);
    } catch (_) {}
    for (const c of candidates) {
        if (c && fsSync.existsSync(c)) {
            try { if (path.isAbsolute(c)) fsSync.chmodSync(c, 0o755); } catch (_) {}
            _play2FfmpegCache = c;
            return c;
        }
    }
    try {
        const w = spawnSync('which', ['ffmpeg'], { encoding: 'utf8', timeout: 3000 });
        const found = w.status === 0 ? String(w.stdout || '').trim().split('\n')[0] : '';
        if (found && fsSync.existsSync(found)) {
            _play2FfmpegCache = found;
            return found;
        }
    } catch (_) {}
    _play2FfmpegCache = 'ffmpeg';
    return 'ffmpeg';
}

const SVG_STROKE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
const SVG_FILL =
    '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';

const ICONS = {
    play: SVG_FILL + '<path d="M8 5v14l11-7z"/></svg>',
    pause: SVG_FILL + '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    volume: SVG_STROKE + '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
    mute: SVG_STROKE + '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/></svg>',
    loop: SVG_STROKE + '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="m7 22-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></svg>',
    back: SVG_STROKE + '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><text x="12" y="15.5" text-anchor="middle" font-size="7" font-weight="700" fill="currentColor" stroke="none" font-family="Arial">10</text></svg>',
    fwd: SVG_STROKE + '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/><text x="12" y="15.5" text-anchor="middle" font-size="7" font-weight="700" fill="currentColor" stroke="none" font-family="Arial">10</text></svg>'
};

const esc = (s) =>
    String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

function jsonForScript(value) {
    return JSON.stringify(value ?? '')
        .replace(/</g, '\\u003C')
        .replace(/>/g, '\\u003E')
        .replace(/&/g, '\\u0026')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');
}

function fmtTime(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function cleanTitle(s) {
    return String(s || '')
        .replace(/\s*[\(\[](official|lyrics?|audio|video|mv|hd|4k|remix)[^\)\]]*[\)\]]/gi, '')
        .trim();
}

function toDataUri(buf) {
    if (!buf || !Buffer.isBuffer(buf) || buf.length < 4) return '';
    if (buf[0] === 0x89 && buf[1] === 0x50) {
        return `data:image/png;base64,${buf.toString('base64')}`;
    }
    if (buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP') {
        return `data:image/webp;base64,${buf.toString('base64')}`;
    }
    return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

async function getLyrics(title, artist = '') {
    const clean = cleanTitle(title);
    const artistClean = String(artist || '').replace(/- Topic$/i, '').trim();

    try {
        const { data } = await axios.get(`${LRCLIB_URL}/get`, {
            params: { track_name: clean, artist_name: artistClean || undefined },
            timeout: 10000,
            headers: { 'User-Agent': 'RezeMdPlayer/2.0' }
        });
        if (data && (data.syncedLyrics || data.plainLyrics)) {
            return {
                synced: data.syncedLyrics || '',
                plain: data.plainLyrics || '',
                title: data.trackName || clean,
                artist: data.artistName || artistClean
            };
        }
    } catch (_) {}

    try {
        const query = artistClean ? `${artistClean} ${clean}` : clean;
        const { data } = await axios.get(`${LRCLIB_URL}/search`, {
            params: { q: query },
            timeout: 12000,
            headers: { 'User-Agent': 'RezeMdPlayer/2.0' }
        });
        const list = Array.isArray(data) ? data : [];
        const match =
            list.find((i) => typeof i?.syncedLyrics === 'string' && i.syncedLyrics.trim()) ||
            list.find((i) => typeof i?.plainLyrics === 'string' && i.plainLyrics.trim());
        if (match) {
            return {
                synced: match.syncedLyrics || '',
                plain: match.plainLyrics || '',
                title: match.trackName || clean,
                artist: match.artistName || artistClean
            };
        }
    } catch (_) {}

    return null;
}

function parseLrc(lrcText) {
    if (!lrcText || typeof lrcText !== 'string') return [];
    const lines = [];
    const re = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]\s*(.*)/g;
    let m;
    while ((m = re.exec(lrcText))) {
        const text = (m[4] || '').trim();
        const frac = m[3] ? Number(m[3].padEnd(3, '0')) / 1000 : 0;
        lines.push({
            t: Number(m[1]) * 60 + Number(m[2]) + frac,
            x: text || '...'
        });
    }
    return lines.sort((a, b) => a.t - b.t);
}

function compressOpus(input, { bitrate, trimSec = 0 }) {
    return new Promise(async (resolve, reject) => {
        if (!input || !Buffer.isBuffer(input) || input.length < 500) {
            return reject(new Error('Audio buffer kosong atau tidak valid'));
        }
        const stamp = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const inPath = path.join(os.tmpdir(), `p2_in_${stamp}.tmp`);
        const outPath = path.join(os.tmpdir(), `p2_out_${stamp}.webm`);
        const cleanup = async () => {
            try { await fs.unlink(inPath); } catch {}
            try { await fs.unlink(outPath); } catch {}
        };

        try {
            await fs.writeFile(inPath, input);
        } catch (e) {
            await cleanup();
            return reject(e);
        }

        const args = [
            '-y', '-i', inPath,
            ...(trimSec > 0 ? ['-t', String(trimSec)] : []),
            '-vn', '-ac', '1', '-ar', '48000',
            '-c:a', 'libopus', '-b:a', bitrate, '-vbr', 'on',
            '-application', 'audio', '-frame_duration', '40',
            '-compression_level', '10',
            outPath
        ];

        const ff = spawn(resolvePlay2FfmpegBin(), args);
        let stderr = '';
        ff.stderr.on('data', (d) => { stderr += d.toString(); });
        ff.on('error', async (e) => {
            await cleanup();
            reject(new Error('ffmpeg error: ' + e.message));
        });
        ff.on('close', async (code) => {
            if (code !== 0) {
                await cleanup();
                return reject(new Error(`ffmpeg exit ${code}: ${stderr.slice(-300)}`));
            }
            try {
                const out = await fs.readFile(outPath);
                await cleanup();
                if (!out.length) throw new Error('output kosong');
                resolve(out);
            } catch (e) {
                await cleanup();
                reject(e);
            }
        });
    });
}

async function compressOpusForHtml(audioBuffer, durationSec = 180) {
    let best = null;
    for (const bitrate of OPUS_CHAIN) {
        const buf = await compressOpus(audioBuffer, { bitrate });
        best = { buf, bitrate, b64len: Math.ceil((buf.length * 4) / 3), trimSec: 0 };
        if (best.b64len <= MAX_B64_BYTES) return best;
    }

    const targetRaw = Math.floor((MAX_B64_BYTES * 3) / 4);
    const ratio = Math.min(1, targetRaw / best.buf.length) * 0.9;
    const trimSec = Math.max(90, Math.floor((durationSec || 180) * ratio));
    const buf = await compressOpus(audioBuffer, { bitrate: OPUS_CHAIN[0], trimSec });
    const b64len = Math.ceil((buf.length * 4) / 3);
    if (b64len <= MAX_B64_BYTES) {
        return { buf, bitrate: OPUS_CHAIN[0], b64len, trimSec };
    }
    return best;
}

function buildPlay2HtmlPlayer({
    title = 'Music Player',
    artist = 'YouTube Music',
    totalSec = 180,
    poster = '',
    audioDataUri = '',
    bitrate = '24k',
    isTrimmed = false,
    lyrics = null,
    brand = 'Music Player'
}) {
    const synced = lyrics?.synced ? parseLrc(lyrics.synced) : [];
    const plain = !synced.length && lyrics?.plain
        ? lyrics.plain.split(/\r?\n/).filter(Boolean).map((x) => ({ t: null, x: x.trim() }))
        : [];
    let lines = synced.length ? synced : plain;
    if (synced.length && isTrimmed) {
        lines = lines.filter((l) => l.t <= totalSec);
    }
    lines = lines.slice(0, 200);

    const cfg = {
        title,
        channel: artist,
        total: totalSec,
        audio: audioDataUri,
        volume: 0.85,
        icons: ICONS
    };

    const lyricSub = `${lyrics?.title || title} — ${lyrics?.artist || artist}`;
    const badge = isTrimmed ? `TRIM ${fmtTime(totalSec)}` : (bitrate ? `OPUS ${String(bitrate).toUpperCase()}` : 'HI-RES');
    const eqBars = Array.from({ length: 16 }, (_, idx) => `<i style="--d:${(idx % 6) * 0.1}s;--h:${6 + ((idx * 17 + 3) % 16)}px"></i>`).join('');

    return `<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
body{margin:0;background:transparent;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#f8fafc}
button{font-family:inherit;color:inherit}
svg{display:block}
input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:4px;border-radius:999px;background:rgba(255,255,255,.14);outline:none;cursor:pointer}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:13px;height:13px;border-radius:50%;background:linear-gradient(135deg,#fef08a,#f59e0b);border:2px solid #090a10;box-shadow:0 0 10px rgba(251,191,36,.65);cursor:pointer}
input[type=range]::-moz-range-thumb{width:13px;height:13px;border-radius:50%;background:linear-gradient(135deg,#fef08a,#f59e0b);border:2px solid #090a10;box-shadow:0 0 10px rgba(251,191,36,.65);cursor:pointer}
.pw{width:100%;max-width:440px;margin:auto;padding:10px}
.card{position:relative;background:radial-gradient(110% 80% at 10% 0%,rgba(251,191,36,.12),transparent 52%),radial-gradient(100% 90% at 95% 100%,rgba(168,85,247,.18),transparent 58%),linear-gradient(165deg,#0b0d16 0%,#07080e 100%);border:1px solid rgba(251,191,36,.24);border-radius:24px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.68),inset 0 1px 0 rgba(255,255,255,.08)}
.card::before{content:'';position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,#fbbf24 25%,#c084fc 60%,#38bdf8 85%,transparent);opacity:.85}
.content{padding:18px}
.top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}
.status-row{display:flex;align-items:center;gap:7px}
.dot{width:7px;height:7px;border-radius:50%;background:#fbbf24;box-shadow:0 0 10px rgba(251,191,36,.8);transition:background .25s,box-shadow .25s}
.playing .dot{background:#34d399;box-shadow:0 0 12px rgba(52,211,153,.95)}
.top-title{font-size:10.5px;font-weight:800;letter-spacing:1.8px;color:#fde68a;text-transform:uppercase}
.top-sub{display:flex;align-items:center;gap:7px;margin-top:5px;font-size:10px;color:#94a3b8}
.pill-badge{padding:2.5px 8px;border-radius:999px;background:linear-gradient(135deg,rgba(251,191,36,.16),rgba(168,85,247,.16));border:1px solid rgba(251,191,36,.32);color:#fde68a;font-size:8.5px;font-weight:800;letter-spacing:.8px}
.icon-btn{width:35px;height:35px;border:1px solid rgba(255,255,255,.13);border-radius:50%;background:rgba(255,255,255,.06);color:#f8fafc;display:flex;align-items:center;justify-content:center;padding:0;flex-shrink:0;cursor:pointer;transition:all .2s ease}
.icon-btn:hover{background:rgba(251,191,36,.16);border-color:rgba(251,191,36,.45);color:#fde68a}
.icon-btn svg{width:16px;height:16px}
.cover{position:relative;width:100%;aspect-ratio:16/9;border-radius:18px;overflow:hidden;background:linear-gradient(135deg,#171a2b,#0c0e18);border:1px solid rgba(251,191,36,.2);box-shadow:0 14px 34px rgba(0,0,0,.55)}
.cover img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .6s cubic-bezier(.22,1,.36,1)}
.playing .cover img{transform:scale(1.04)}
.cover::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(7,8,14,.1) 30%,rgba(7,8,14,.8) 100%);pointer-events:none}
.cover-tag{position:absolute;left:11px;bottom:11px;z-index:2;padding:4px 10px;border-radius:999px;background:rgba(7,8,14,.74);backdrop-filter:blur(8px);border:1px solid rgba(251,191,36,.28);font-size:8.5px;font-weight:800;letter-spacing:1.2px;color:#fde68a}
.cover-chip{position:absolute;right:11px;bottom:11px;z-index:2;padding:4px 9px;border-radius:999px;background:rgba(168,85,247,.22);backdrop-filter:blur(8px);border:1px solid rgba(192,132,252,.32);font-size:8.5px;font-weight:700;letter-spacing:.9px;color:#e9d5ff}
.big-play{position:absolute;inset:0;z-index:3;display:flex;align-items:center;justify-content:center;transition:opacity .25s ease}
.big-btn{width:64px;height:64px;border:0;border-radius:50%;background:linear-gradient(135deg,#fef08a 0%,#f59e0b 55%,#d97706 100%);color:#090a10;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer;box-shadow:0 0 0 8px rgba(251,191,36,.18),0 12px 30px rgba(0,0,0,.6);transition:transform .15s ease}
.big-btn:active{transform:scale(.94)}
.big-btn svg{width:26px;height:26px}
.playing .big-play{opacity:0;pointer-events:none}
.meta{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;padding-top:16px}
.meta-text{min-width:0;flex:1}
.song-title{font-size:19px;font-weight:800;letter-spacing:-.25px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff}
.artist{font-size:12.5px;color:#cbd5e1;opacity:.78;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.eq{display:flex;align-items:flex-end;gap:2.5px;height:22px;padding-bottom:2px;flex-shrink:0}
.eq i{display:block;width:2.5px;height:4px;border-radius:3px;background:linear-gradient(180deg,#fde68a 0%,#c084fc 60%,#38bdf8 100%);opacity:.4;transition:height .2s}
.playing .eq i{opacity:1;animation:eqPulse .68s ease-in-out infinite alternate;animation-delay:var(--d)}
@keyframes eqPulse{0%{height:4px}100%{height:var(--h)}}
.progress{margin-top:16px}
.times{display:flex;justify-content:space-between;font-size:10.5px;font-weight:700;color:#94a3b8;margin-top:7px;font-variant-numeric:tabular-nums}
.controls{display:flex;align-items:center;justify-content:center;gap:24px;margin-top:14px}
.side-btn{width:42px;height:42px;border:1px solid rgba(255,255,255,.1);border-radius:50%;background:rgba(255,255,255,.05);color:#e2e8f0;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer;transition:all .2s ease}
.side-btn:hover{background:rgba(255,255,255,.12);border-color:rgba(251,191,36,.35);color:#fde68a}
.side-btn svg{width:20px;height:20px}
.main-btn{width:54px;height:54px;border:0;background:linear-gradient(135deg,#fef08a 0%,#f59e0b 65%,#d97706 100%);color:#090a10;box-shadow:0 0 0 5px rgba(251,191,36,.15),0 10px 24px rgba(245,158,11,.35)}
.main-btn:hover{background:linear-gradient(135deg,#fef9c3 0%,#fbbf24 100%);color:#090a10}
.main-btn svg{width:24px;height:24px}
.side-btn:disabled,.big-btn:disabled{opacity:.35;cursor:not-allowed;box-shadow:none}
.bottom{display:flex;align-items:center;justify-content:space-between;margin-top:16px;padding-top:13px;border-top:1px solid rgba(255,255,255,.08);gap:12px}
.bottom-left{display:flex;align-items:center;gap:10px}
.hi-tag{font-size:9px;font-weight:700;letter-spacing:1.1px;color:#64748b;text-transform:uppercase}
.vol-wrap{display:flex;align-items:center;gap:8px;width:132px}
.vol-lbl{font-size:9.5px;font-weight:800;color:#fde68a;letter-spacing:.8px}
.lyrics-card{position:relative;margin-top:12px;background:radial-gradient(100% 80% at 50% 0%,rgba(168,85,247,.12),transparent 65%),#080a12;border:1px solid rgba(255,255,255,.11);border-radius:20px;padding:15px;overflow:hidden;box-shadow:0 16px 36px rgba(0,0,0,.5)}
.lyrics-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-bottom:10px;border-bottom:1px solid rgba(255,255,255,.07)}
.lyrics-title{font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:#fde68a}
.lyrics-sub{font-size:10px;color:#94a3b8;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:240px}
.lyrics-status{font-size:8.5px;font-weight:800;letter-spacing:.8px;padding:4px 9px;border-radius:999px;background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.3);color:#fde68a;white-space:nowrap}
.lyrics-box{position:relative;height:236px;overflow-y:auto;padding:96px 4px;margin-top:6px;scrollbar-width:none;-webkit-mask-image:linear-gradient(180deg,transparent 0%,#000 18%,#000 82%,transparent 100%);mask-image:linear-gradient(180deg,transparent 0%,#000 18%,#000 82%,transparent 100%)}
.lyrics-box::-webkit-scrollbar{display:none}
.lyric-line{font-size:14px;line-height:1.55;font-weight:600;color:#475569;padding:8px 11px;margin:3px 0;border-radius:11px;border:1px solid transparent;transition:all .24s ease;cursor:pointer;text-align:center}
.lyric-line.past{color:#94a3b8}
.lyric-line.active{color:#fef9c3;background:linear-gradient(90deg,rgba(251,191,36,.16),rgba(168,85,247,.16));border-color:rgba(251,191,36,.32);font-size:16px;font-weight:800;text-shadow:0 0 14px rgba(251,191,36,.35);transform:scale(1.01)}
.lyrics-empty{height:175px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:12px;color:#64748b;padding:20px;line-height:1.5}
</style>

<div class="pw" id="root">
<div class="card"><div class="content">

<div class="top">
  <div>
    <div class="status-row">
      <span class="dot"></span>
      <div class="top-title" id="status">MEMUAT AUDIO</div>
    </div>
    <div class="top-sub">
      <span class="pill-badge">${esc(badge)}</span>
      <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px">${esc(title)}</span>
    </div>
  </div>
  <button class="icon-btn" id="muteBtn" type="button" title="Mute / Unmute">${ICONS.volume}</button>
</div>

<div class="cover" id="cover">
  ${poster ? `<img src="${poster}" alt="">` : ''}
  <div class="cover-tag">${esc(brand)}</div>
  <div class="cover-chip">HI-FI AUDIO</div>
  <div class="big-play">
    <button class="big-btn" id="bigBtn" type="button" disabled>${ICONS.play}</button>
  </div>
</div>

<div class="meta">
  <div class="meta-text">
    <div class="song-title">${esc(title)}</div>
    <div class="artist">${esc(artist)}</div>
  </div>
  <div class="eq">${eqBars}</div>
</div>

<div class="progress">
  <input id="bar" type="range" min="0" max="${totalSec || 100}" value="0" step="0.1">
  <div class="times"><span id="ct">0:00</span><span id="dur">${fmtTime(totalSec)}</span></div>
</div>

<div class="controls">
  <button class="side-btn" id="rw" type="button" disabled title="-10s">${ICONS.back}</button>
  <button class="side-btn main-btn" id="pp" type="button" disabled title="Play / Pause">${ICONS.play}</button>
  <button class="side-btn" id="ff" type="button" disabled title="+10s">${ICONS.fwd}</button>
</div>

<div class="bottom">
  <div class="bottom-left">
    <button class="icon-btn" id="loopBtn" type="button" style="opacity:.6" title="Loop">${ICONS.loop}</button>
    <span class="hi-tag">WEB AUDIO</span>
  </div>
  <div class="vol-wrap">
    <span class="vol-lbl">VOL</span>
    <input id="vol" type="range" min="0" max="1" step="0.01" value="0.85">
  </div>
</div>

</div></div>

<div class="lyrics-card">
  <div class="lyrics-head">
    <div>
      <div class="lyrics-title">LIVE LYRICS</div>
      <div class="lyrics-sub">${esc(lyricSub)}</div>
    </div>
    <div class="lyrics-status" id="lyStatus">${synced.length ? 'SYNC LRC' : (plain.length ? 'TEXT' : 'NO LYRICS')}</div>
  </div>
  <div class="lyrics-box" id="lyBox"></div>
</div>
</div>

<script>
(function(){
var C=${jsonForScript(cfg)};
var L=${jsonForScript(lines)};
var IC=C.icons;

var $=function(i){return document.getElementById(i)};
var root=$('root'),cover=$('cover'),statusEl=$('status'),bar=$('bar'),ct=$('ct'),dur=$('dur');
var pp=$('pp'),bigBtn=$('bigBtn'),rw=$('rw'),ff=$('ff');
var muteBtn=$('muteBtn'),loopBtn=$('loopBtn'),vol=$('vol');
var lyBox=$('lyBox');

var ctx=null,gain=null,buffer=null,src=null;
var playing=false,startCtxTime=0,pauseOffset=0,pos=0;
var seeking=false,loop=false,muted=false,lastIdx=-2,rows=[];
var hasSync=L.some(function(l){return typeof l.t==='number'});

function fmt(s){s=Math.max(0,Math.floor(s||0));var m=Math.floor(s/60),r=s%60;return m+':'+(r<10?'0':'')+r}

function ensureCtx(){
  if(ctx)return ctx;
  var Ctor=window.AudioContext||window.webkitAudioContext;
  if(!Ctor){statusEl.textContent='WEB AUDIO TIDAK DIDUKUNG';return null}
  ctx=new Ctor();
  gain=ctx.createGain();
  gain.gain.value=C.volume;
  gain.connect(ctx.destination);
  return ctx;
}

function dataUriToBuffer(uri){
  var i=uri.indexOf(',');
  var bin=atob(i>=0?uri.slice(i+1):uri);
  var bytes=new Uint8Array(bin.length);
  for(var k=0;k<bin.length;k++)bytes[k]=bin.charCodeAt(k);
  return bytes.buffer;
}

function decode(){
  return new Promise(function(resolve,reject){
    var done=false;
    try{
      var p=ctx.decodeAudioData(dataUriToBuffer(C.audio),
        function(b){if(!done){done=true;resolve(b)}},
        function(e){if(!done){done=true;reject(e||new Error('decode error'))}}
      );
      if(p&&p.then)p.then(function(b){if(!done){done=true;resolve(b)}},function(){});
    }catch(e){reject(e)}
  });
}

function setUI(){
  pp.innerHTML=playing?IC.pause:IC.play;
  bigBtn.innerHTML=playing?IC.pause:IC.play;
  root.classList.toggle('playing',playing);
  cover.classList.toggle('playing',playing);
  if(buffer)statusEl.textContent=playing?'NOW PLAYING':'MUSIC PLAYER';
}

function stopSrc(){
  if(src){
    try{src.onended=null;src.stop()}catch(e){}
    try{src.disconnect()}catch(e){}
    src=null;
  }
}

function startAt(off){
  stopSrc();
  src=ctx.createBufferSource();
  src.buffer=buffer;
  src.connect(gain);
  var o=Math.max(0,Math.min(off,Math.max(0,buffer.duration-0.1)));
  src.start(0,o);
  startCtxTime=ctx.currentTime-o;
  pauseOffset=o;
  playing=true;
  setUI();
}

function seekTo(t){
  if(!buffer)return;
  t=Math.max(0,Math.min(buffer.duration,t));
  if(playing)startAt(t);
  else{pauseOffset=t;pos=t}
  lastIdx=-2;
  render();
}

async function toggle(){
  if(!buffer)return;
  var c=ensureCtx();
  if(!c)return;
  if(c.state==='suspended')await c.resume();
  if(playing){
    pauseOffset=ctx.currentTime-startCtxTime;
    stopSrc();
    playing=false;
    setUI();
  }else{
    if(pauseOffset>=buffer.duration-0.2)pauseOffset=0;
    startAt(pauseOffset);
  }
}

function buildLyrics(){
  lyBox.innerHTML='';
  if(!L.length){
    lyBox.style.padding='0 4px';
    var e=document.createElement('div');
    e.className='lyrics-empty';
    e.textContent='Lirik tidak ditemukan untuk lagu ini. Audio tetap dapat diputar di atas.';
    lyBox.appendChild(e);
    return;
  }
  if(!hasSync)lyBox.style.padding='12px 4px';
  L.forEach(function(l){
    var d=document.createElement('div');
    d.className='lyric-line';
    d.textContent=l.x;
    if(typeof l.t==='number'){
      d.onclick=function(){
        seekTo(l.t);
        if(!playing)toggle();
      };
    }
    lyBox.appendChild(d);
    rows.push(d);
  });
}

function idxAt(t){
  if(!hasSync)return -1;
  var i=-1;
  for(var k=0;k<L.length;k++){if(L[k].t<=t+0.05)i=k;else break}
  return i;
}

function centerLine(el){
  var boxRect=lyBox.getBoundingClientRect();
  var elRect=el.getBoundingClientRect();
  var elTopInBox=elRect.top-boxRect.top+lyBox.scrollTop;
  var target=elTopInBox-(lyBox.clientHeight/2)+(elRect.height/2);
  lyBox.scrollTo({top:Math.max(0,target),behavior:'smooth'});
}

function render(){
  if(!seeking){bar.value=pos;ct.textContent=fmt(pos)}
  if(!hasSync)return;
  var i=idxAt(pos);
  if(i!==lastIdx){
    lastIdx=i;
    for(var j=0;j<rows.length;j++){
      rows[j].classList.toggle('active',j===i);
      rows[j].classList.toggle('past',j<i);
    }
    if(i>=0&&rows[i])centerLine(rows[i]);
    else if(i<0)lyBox.scrollTo({top:0,behavior:'smooth'});
  }
}

function step(){
  if(buffer&&playing&&ctx){
    pos=ctx.currentTime-startCtxTime;
    if(pos>=buffer.duration){
      pos=buffer.duration;
      stopSrc();
      playing=false;
      if(loop){pauseOffset=0;pos=0;lastIdx=-2;startAt(0)}
      else{pauseOffset=0;pos=0;lastIdx=-2;setUI()}
    }
  }
  render();
}

pp.onclick=toggle;
bigBtn.onclick=toggle;
rw.onclick=function(){seekTo(pos-10)};
ff.onclick=function(){seekTo(pos+10)};
bar.oninput=function(){seeking=true;ct.textContent=fmt(parseFloat(this.value))};
bar.onchange=function(){seeking=false;seekTo(parseFloat(this.value))};
vol.oninput=function(){
  C.volume=Number(this.value);
  if(gain)gain.gain.value=muted?0:C.volume;
};
muteBtn.onclick=function(){
  muted=!muted;
  if(gain)gain.gain.value=muted?0:C.volume;
  muteBtn.innerHTML=muted?IC.mute:IC.volume;
};
loopBtn.onclick=function(){
  loop=!loop;
  loopBtn.style.opacity=loop?'1':'.55';
  loopBtn.style.borderColor=loop?'rgba(168,85,247,.6)':'rgba(255,255,255,.12)';
  loopBtn.style.background=loop?'rgba(168,85,247,.25)':'rgba(255,255,255,.05)';
};

buildLyrics();
setInterval(step,200);

(async function init(){
  try{
    var c=ensureCtx();
    if(!c)return;
    buffer=await decode();
    bar.max=buffer.duration;
    dur.textContent=fmt(buffer.duration);
    pp.disabled=bigBtn.disabled=rw.disabled=ff.disabled=false;
    statusEl.textContent='READY TO PLAY';
  }catch(e){
    statusEl.textContent='GAGAL DECODE';
  }
})();
})();
</script>`;
}

const _exports = {
    OPUS_MIME,
    getLyrics,
    parseLrc,
    toDataUri,
    compressOpusForHtml,
    buildPlay2HtmlPlayer,
    fmtTime,
    cleanTitle
};
export default _exports
export { _exports as 'module.exports' }
