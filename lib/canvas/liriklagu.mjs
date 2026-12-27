/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : 𝘾𝙍𝙀𝘼𝙏𝙊𝙍 : @rnzdzy_
 * © : 𝙒𝙃𝘼𝙏𝙎𝘼𝙋𝙋 : wa.me/6283165835004
 * © : 𝘾𝙃𝘼𝙉𝙉𝙀𝙇 : https://whatsapp.com/channel/0029Vb91zWW2UPBL81ZqwJ39
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { spawn } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import { access, mkdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { oneCommand, wrapClassic } from '../plugins.js';

const _require = createRequire(import.meta.url);
let AIRichClass = null;
let baileysProto = null;
let generateWAMessageFromContentFn = null;
try {
    ({ AIRich: AIRichClass } = _require('baileys-mbuilder'));
} catch {
    try {
        ({ AIRich: AIRichClass } = _require('@whiskeysockets/baileys'));
    } catch {}
}
try {
    ({
        proto: baileysProto,
        generateWAMessageFromContent: generateWAMessageFromContentFn
    } = _require('@whiskeysockets/baileys'));
} catch {}

const SMALL_CAPS_MAP = {
    a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ',
    k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ',
    u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ'
};

function toSmallCaps(str) {
    return String(str || '')
        .toLowerCase()
        .split('')
        .map((c) => SMALL_CAPS_MAP[c] || c)
        .join('');
}

function formatMessCard(title, rows = []) {
    const lines = [`\`⌜ ${toSmallCaps(title)} ⌟\``];
    for (const row of rows) {
        if (!row) continue;
        if (typeof row === 'string') {
            lines.push(`> ◦  ${row}`);
            continue;
        }
        const [label, value] = row;
        lines.push(`> ◦  ${toSmallCaps(label)} : ${value}`);
    }
    return lines.join('\n');
}

const _liriklagu = (() => {
    const SAMPLE_RATE = 16000;
    const DEFAULT_WINDOW = 12;
    const MIN_WINDOW = 3;
    const DATA_URI_PREFIX = 'data:audio/vnd.shazam.sig;base64,';
    const LRCLIB_API = 'https://lrclib.net/api';
    const LRCLIB_UA = 'RzxAI-LirikVideo/1.0';

    const FONT_FAMILY = (() => {
        const stacks = [];
        const registerFirst = (paths, alias) => {
            for (const p of paths) {
                try {
                    if (fs.existsSync(p)) {
                        GlobalFonts.registerFromPath(p, alias);
                        stacks.push(alias);
                        return true;
                    }
                } catch {}
            }
            return false;
        };
        registerFirst(
            [
                '/usr/share/fonts/truetype/noto/NotoSansMono-Bold.ttf',
                '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf',
                '/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf'
            ],
            'CodeLirikMono'
        );
        registerFirst(['/root/botwa/assets/fonts/Inter-Bold.ttf', '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf'], 'CodeLirikSans');
        registerFirst(['/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'], 'CodeLirikCJK');
        registerFirst(['/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf', '/usr/share/fonts/truetype/noto/NotoKufiArabic-Bold.ttf'], 'CodeLirikArabic');
        registerFirst(['/usr/share/fonts/truetype/noto/NotoLoopedThai-Bold.ttf', '/usr/share/fonts/truetype/noto/NotoSansThai-Bold.ttf'], 'CodeLirikThai');
        registerFirst(['/usr/share/fonts/truetype/noto/NotoSerifDevanagari-Bold.ttf', '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf'], 'CodeLirikDeva');
        stacks.push('DejaVu Sans Mono', 'Noto Sans', 'sans-serif');
        return stacks.join(', ');
    })();

    function runBin(bin, args, timeoutMs = 120000) {
        return new Promise((resolve, reject) => {
            const p = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
            const out = [];
            let err = '';
            const timer = setTimeout(() => {
                try { p.kill('SIGKILL'); } catch {}
                reject(new Error(`${bin} timeout after ${Math.round(timeoutMs / 1000)}s`));
            }, timeoutMs);
            p.stdout.on('data', (d) => out.push(d));
            p.stderr.on('data', (d) => (err += d.toString()));
            p.on('close', (code) => {
                clearTimeout(timer);
                if (code !== 0) reject(new Error(`${bin} ${code}: ${err.slice(-300)}`));
                else resolve({ stdout: Buffer.concat(out), stderr: err });
            });
            p.on('error', (e) => {
                clearTimeout(timer);
                reject(new Error(`${bin} error: ${e.message}`));
            });
        });
    }

    async function probeAudioInfo(filePath) {
        try {
            const { stdout } = await runBin('ffprobe', [
                '-v', 'error',
                '-show_entries', 'format=duration:format_tags=title,artist,album',
                '-of', 'json',
                filePath
            ], 15000);
            const parsed = JSON.parse(stdout.toString('utf8') || '{}');
            const dur = Number(parsed?.format?.duration || 0);
            const tags = parsed?.format?.tags || {};
            return {
                duration: Number.isFinite(dur) && dur > 0 ? dur : 0,
                title: tags.title || tags.TITLE || '',
                artist: tags.artist || tags.ARTIST || '',
                album: tags.album || tags.ALBUM || ''
            };
        } catch {
            return { duration: 0, title: '', artist: '', album: '' };
        }
    }

    async function detectVocalEnvelope(filePath, durationSec) {
        try {
            const { stderr } = await runBin('ffmpeg', [
                '-hide_banner',
                '-i', filePath,
                '-af', 'silencedetect=noise=-30dB:d=0.45',
                '-f', 'null',
                '-'
            ], 30000);
            const silences = [];
            let curStart = null;
            for (const line of stderr.split('\n')) {
                const sMatch = line.match(/silence_start:\s*([0-9.]+)/);
                if (sMatch) curStart = Number(sMatch[1]);
                const eMatch = line.match(/silence_end:\s*([0-9.]+)/);
                if (eMatch) {
                    const end = Number(eMatch[1]);
                    silences.push({ start: curStart ?? 0, end });
                    curStart = null;
                }
            }
            if (curStart !== null) {
                silences.push({ start: curStart, end: durationSec });
            }
            const firstSound = silences[0]?.start === 0 ? Math.min(durationSec * 0.4, silences[0].end) : 0.4;
            const lastSilence = silences[silences.length - 1];
            const lastSound = lastSilence && lastSilence.end >= durationSec - 0.5
                ? Math.max(firstSound + 2, lastSilence.start)
                : Math.max(firstSound + 2, durationSec - 0.4);
            return { firstSound, lastSound, silences };
        } catch {
            return { firstSound: 0.4, lastSound: Math.max(2, durationSec - 0.4), silences: [] };
        }
    }

    async function decodePcm(filePath, offset = 0, duration = DEFAULT_WINDOW) {
        const dur = Math.min(Math.max(duration, MIN_WINDOW), 20);
        const { stdout } = await runBin('ffmpeg', [
            '-hide_banner', '-loglevel', 'error',
            '-ss', String(offset),
            '-t', String(dur),
            '-i', filePath,
            '-f', 's16le', '-ac', '1', '-ar', String(SAMPLE_RATE),
            '-acodec', 'pcm_s16le', 'pipe:1'
        ], 25000);
        if (stdout.length < SAMPLE_RATE * MIN_WINDOW * 2) {
            throw new Error('Audio terlalu pendek untuk sidik jari (< 3 detik)');
        }
        return stdout;
    }

    function fftMag(reIn) {
        const n = reIn.length;
        const re = Float64Array.from(reIn);
        const im = new Float64Array(n);

        for (let i = 1, j = 0; i < n; i++) {
            let bit = n >> 1;
            for (; j & bit; bit >>= 1) j ^= bit;
            j ^= bit;
            if (i < j) {
                const t = re[i];
                re[i] = re[j];
                re[j] = t;
            }
        }

        for (let len = 2; len <= n; len <<= 1) {
            const half = len >> 1;
            const ang = (-2 * Math.PI) / len;
            const wRe0 = Math.cos(ang);
            const wIm0 = Math.sin(ang);
            for (let i = 0; i < n; i += len) {
                let uRe = 1;
                let uIm = 0;
                for (let j = 0; j < half; j++) {
                    const k = i + j;
                    const tRe = uRe * re[k + half] - uIm * im[k + half];
                    const tIm = uRe * im[k + half] + uIm * re[k + half];
                    re[k + half] = re[k] - tRe;
                    im[k + half] = im[k] - tIm;
                    re[k] += tRe;
                    im[k] += tIm;
                    const nRe = uRe * wRe0 - uIm * wIm0;
                    uIm = uRe * wIm0 + uIm * wRe0;
                    uRe = nRe;
                }
            }
        }

        const mag = new Float64Array((n >> 1) + 1);
        for (let i = 0; i < mag.length; i++) mag[i] = Math.hypot(re[i], im[i]);
        return mag;
    }

    const HANNING = (() => {
        const h = new Float64Array(2048);
        for (let i = 0; i < 2048; i++) h[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 2047);
        return h;
    })();

    function numRange(a, b, step = 1) {
        const r = [];
        for (let i = a; i < b; i += step) r.push(i);
        return r;
    }

    function crc32(arr) {
        let c = ~0;
        for (let i = 0; i < arr.length; i++) {
            c ^= arr[i] & 0xff;
            for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
        }
        return (~c) >>> 0;
    }

    class ShazamSigGen {
        constructor() {
            this.reset();
        }

        reset() {
            this.ring = new Float64Array(2048);
            this.ringPos = 0;
            this.numberSamples = 0;
            this.ffts = Array.from({ length: 256 }, () => new Float64Array(1025));
            this.fftPos = 0;
            this.spread = Array.from({ length: 256 }, () => new Float64Array(1025));
            this.spreadPos = 0;
            this.written = 0;
            this.peaks = { 0: [], 1: [], 2: [], 3: [] };
        }

        feed(pcmBuf) {
            const samples = new Int16Array(pcmBuf.buffer, pcmBuf.byteOffset, pcmBuf.byteLength / 2);
            for (let i = 0; i < samples.length; i++) {
                this.ring[this.ringPos] = samples[i] / 32768;
                this.ringPos = (this.ringPos + 1) % 2048;
                this.numberSamples++;
                if (this.numberSamples % 128 === 0) {
                    this.doFft();
                    this.doSpread();
                    this.written++;
                    if (this.written >= 46) this.doPeaks();
                }
            }
        }

        doFft() {
            const re = new Float64Array(2048);
            for (let i = 0; i < 2048; i++) {
                re[i] = this.ring[(this.ringPos + i) % 2048] * HANNING[i];
            }
            this.ffts[this.fftPos] = fftMag(re);
            this.fftPos = (this.fftPos + 1) % 256;
        }

        doSpread() {
            const last = this.ffts[(this.fftPos - 1 + 256) % 256];
            const s = new Float64Array(1025);
            for (let i = 0; i < 1022; i++) s[i] = Math.max(last[i], last[i + 1], last[i + 2]);
            s[1022] = last[1022];
            s[1023] = last[1023];
            s[1024] = last[1024];

            const p = this.spreadPos;
            this.spread[p] = s;
            for (const off of [1, 3, 6]) {
                const t = (p - off + 256) % 256;
                for (let i = 0; i < 1025; i++) this.spread[t][i] = Math.max(this.spread[t][i], s[i]);
            }
            this.spreadPos = (p + 1) % 256;
        }

        doPeaks() {
            const fft46 = this.ffts[(this.fftPos - 46 + 256) % 256];
            const s49 = this.spread[(this.spreadPos - 49 + 256) % 256];
            const fftNum = this.written - 46;
            const neigh = [-10, -7, -4, -3, 1, 2, 5, 8];
            const otherOffs = [-53, -45, ...numRange(165, 201, 7), ...numRange(214, 250, 7)];

            for (let bin = 10; bin < 1015; bin++) {
                const v = fft46[bin];
                if (v < 1 / 64 || v < s49[bin - 1]) continue;

                let maxN = 0;
                for (const o of neigh) {
                    const idx = bin + o;
                    if (idx >= 0 && idx < 1025) maxN = Math.max(maxN, s49[idx]);
                }
                if (v <= maxN) continue;

                let other = maxN;
                for (const o of otherOffs) {
                    other = Math.max(other, this.spread[(this.spreadPos + o + 256) % 256][bin - 1] || 0);
                }
                if (v <= other) continue;

                const mag = Math.log(Math.max(1 / 64, v)) * 1477.3 + 6144;
                const before = Math.log(Math.max(1 / 64, fft46[bin - 1] || 0)) * 1477.3 + 6144;
                const after = Math.log(Math.max(1 / 64, fft46[bin + 1] || 0)) * 1477.3 + 6144;
                const var1 = mag * 2 - before - after;
                if (var1 <= 0) continue;

                const corrected = Math.round(bin * 64 + ((after - before) * 32) / var1) & 0xffff;
                const freq = corrected * (SAMPLE_RATE / 2 / 1024 / 64);

                let band = -1;
                if (freq >= 250 && freq < 520) band = 0;
                else if (freq < 1450) band = 1;
                else if (freq < 3500) band = 2;
                else if (freq <= 5500) band = 3;
                if (band < 0) continue;

                this.peaks[band].push([fftNum, Math.round(mag) & 0xffff, corrected]);
            }
        }

        get sampleMs() {
            return Math.round((this.numberSamples / SAMPLE_RATE) * 1000);
        }

        encodeUri() {
            const writeU32 = (n) => {
                const b = Buffer.alloc(4);
                b.writeUInt32LE(n >>> 0, 0);
                return [...b];
            };
            const writeI32 = (n) => {
                const b = Buffer.alloc(4);
                b.writeInt32LE(n | 0, 0);
                return [...b];
            };
            const writeI16 = (n) => {
                let v = (n | 0) & 0xffff;
                if (v >= 0x8000) v -= 0x10000;
                const b = Buffer.alloc(2);
                b.writeInt16LE(v, 0);
                return [...b];
            };

            let contents = [];
            for (const band of [0, 1, 2, 3]) {
                const peaks = this.peaks[band];
                if (!peaks.length) continue;

                let peaksBuf = [];
                let fftPass = 0;
                for (const [fp, mag, bin] of peaks) {
                    if (fp < fftPass) continue;
                    if (fp - fftPass >= 0xff) {
                        peaksBuf.push(0xff, ...writeI32(fp));
                        fftPass = fp;
                    }
                    peaksBuf.push(fp - fftPass);
                    peaksBuf.push(...writeI16((mag - 1) & 0xffff));
                    peaksBuf.push(...writeI16((bin - 1) & 0xffff));
                    fftPass = fp;
                }

                contents.push(...writeI32(0x60030040 + band));
                contents.push(...writeI32(peaksBuf.length));
                contents = contents.concat(peaksBuf);
                const pad = (4 - (peaksBuf.length % 4)) % 4;
                if (pad) contents.push(...Array(pad).fill(0));
            }

            const header = {
                magic1: 0xcafe2580,
                sizeMinusHeader: contents.length + 8,
                magic2: 0x94119c00,
                shiftedSampleRateId: 3 << 27,
                numberSamplesPlusDividedSampleRate: Math.round(this.numberSamples + SAMPLE_RATE * 0.24),
                fixedValue: (15 << 19) + 0x40000
            };

            let buf = [];
            buf.push(...writeU32(header.magic1));
            buf.push(...writeU32(0));
            buf.push(...writeU32(header.sizeMinusHeader));
            buf.push(...writeU32(header.magic2));
            buf.push(...writeU32(0), ...writeU32(0), ...writeU32(0));
            buf.push(...writeU32(header.shiftedSampleRateId));
            buf.push(...writeU32(0), ...writeU32(0));
            buf.push(...writeU32(header.numberSamplesPlusDividedSampleRate));
            buf.push(...writeU32(header.fixedValue));

            buf.push(...writeI32(0x40000000));
            buf.push(...writeI32(contents.length + 8));
            buf = buf.concat(contents);

            const crc = crc32(buf.slice(8));
            const crcBytes = writeU32(crc);
            buf[4] = crcBytes[0];
            buf[5] = crcBytes[1];
            buf[6] = crcBytes[2];
            buf[7] = crcBytes[3];

            return DATA_URI_PREFIX + Buffer.from(buf).toString('base64');
        }
    }

    function buildShazamSig(pcmBuf) {
        const gen = new ShazamSigGen();
        gen.feed(pcmBuf);
        return { uri: gen.encodeUri(), sampleMs: gen.sampleMs };
    }

    async function queryShazam(uri, sampleMs) {
        const u1 = randomUUID().toUpperCase();
        const u2 = randomUUID().toUpperCase();
        const url =
            `https://amp.shazam.com/discovery/v5/id/ID/iphone/-/tag/${u1}/${u2}` +
            `?sync=true&webv3=true&sampling=true&connected=&shazamapiversion=v3&sharehub=true&video=v0`;
        const res = await fetch(url, {
            method: 'POST',
            headers: {
                'X-Shazam-Platform': 'IPHONE',
                'X-Shazam-AppVersion': '14.1.0',
                Accept: '*/*',
                'Accept-Language': 'id-ID',
                'Content-Type': 'application/json',
                'User-Agent': 'Shazam/3685 CFNetwork/1197 Darwin/20.0.0'
            },
            body: JSON.stringify({
                timezone: 'Asia/Jakarta',
                signature: { uri, samplems: sampleMs },
                timestamp: Date.now(),
                context: {},
                geolocation: {}
            }),
            signal: AbortSignal.timeout(15000)
        });
        if (!res.ok) return null;
        return res.json();
    }

    async function decodePcmTempo(filePath, offset = 0, duration = DEFAULT_WINDOW, tempo = 1.0) {
        const dur = Math.min(Math.max(duration, MIN_WINDOW), 22);
        const args = [
            '-hide_banner', '-loglevel', 'error',
            '-ss', String(offset),
            '-t', String(dur),
            '-i', filePath
        ];
        if (Math.abs(tempo - 1.0) > 0.02) {
            args.push('-af', `atempo=${tempo.toFixed(3)}`);
        }
        args.push('-f', 's16le', '-ac', '1', '-ar', String(SAMPLE_RATE), '-acodec', 'pcm_s16le', 'pipe:1');
        const { stdout } = await runBin('ffmpeg', args, 25000);
        if (stdout.length < SAMPLE_RATE * MIN_WINDOW * 2) {
            throw new Error('Audio terlalu pendek untuk sidik jari (< 3 detik)');
        }
        return stdout;
    }

    async function probeShazamWindow(filePath, start, dur, tempo = 1.0) {
        const pcm = await decodePcmTempo(filePath, start, dur, tempo);
        const { uri, sampleMs } = buildShazamSig(pcm);
        const data = await queryShazam(uri, sampleMs);
        if (!data?.matches?.length || !data?.track) return null;
        const m0 = data.matches[0];
        const matchOffset = Number(m0.offset || 0);
        const clipOffsetInFull = Math.max(0, matchOffset - start * tempo);
        const lyricSection = (data.track.sections || []).find((s) => s.type === 'LYRICS' && Array.isArray(s.text));
        const timeskew = Number(m0.timeskew || 0);
        return {
            title: data.track.title || '',
            artist: data.track.subtitle || '',
            album: '',
            cover: data.track.images?.coverarthq || data.track.images?.coverart || '',
            shazamUrl: data.track.url || '',
            clipOffsetSec: clipOffsetInFull,
            timeskew,
            tempoRatio: tempo,
            shazamLyrics: lyricSection ? lyricSection.text.join('\n') : ''
        };
    }

    async function identifySongFromAudio(filePath, durationSec) {
        const starts = [];
        if (durationSec > 3 * DEFAULT_WINDOW) {
            starts.push(Math.max(0, durationSec / 2 - DEFAULT_WINDOW / 2));
        }
        let cur = 0;
        while (starts.length < 3) {
            if (!starts.includes(cur) && cur < durationSec - MIN_WINDOW) starts.push(cur);
            cur += DEFAULT_WINDOW;
            if (cur >= durationSec) break;
        }
        if (!starts.length) starts.push(0);

        let fallbackHit = null;
        for (const start of starts) {
            try {
                const dur = Math.min(DEFAULT_WINDOW, Math.max(4, durationSec - start));
                const hit = await probeShazamWindow(filePath, start, dur, 1.0);
                if (hit) {
                    if (hit.shazamLyrics) return hit;
                    if (!fallbackHit) fallbackHit = hit;
                }
            } catch {}
        }

        if (fallbackHit) {
            const quickLrc = await fetchLrclib(fallbackHit.title, fallbackHit.artist).catch(() => null);
            if (quickLrc?.syncedLyrics || quickLrc?.plainLyrics) return fallbackHit;
        }

        const midStart = starts[0] || 0;
        const midDur = Math.min(16, Math.max(4, durationSec - midStart));
        for (const tempo of [1.18, 0.85]) {
            try {
                const hit = await probeShazamWindow(filePath, midStart, midDur, tempo);
                if (hit) {
                    if (hit.shazamLyrics) return hit;
                    const lrc = await fetchLrclib(hit.title, hit.artist).catch(() => null);
                    if (lrc?.syncedLyrics || lrc?.plainLyrics) return hit;
                    if (!fallbackHit) fallbackHit = hit;
                }
            } catch {}
        }

        return fallbackHit;
    }

    function parseLrcTimestamp(m) {
        const min = Number(m[1]);
        const sec = Number(m[2]);
        const frac = m[3] || '';
        if (!Number.isFinite(min) || !Number.isFinite(sec) || sec >= 60) return null;
        let ms = 0;
        if (frac.length === 1) ms = Number(frac) * 100;
        else if (frac.length === 2) ms = Number(frac) * 10;
        else if (frac.length >= 3) ms = Number(frac.slice(0, 3));
        return min * 60 + sec + ms / 1000;
    }

    function parseSyncedLrc(lrc = '') {
        const out = [];
        for (const raw of String(lrc).split('\n')) {
            const line = raw.trim();
            if (!line) continue;
            const tags = [...line.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
            if (!tags.length) continue;
            const text = line.replace(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g, '').trim();
            if (!text) continue;
            for (const m of tags) {
                const t = parseLrcTimestamp(m);
                if (t !== null) out.push({ time: t, text });
            }
        }
        return out.sort((a, b) => a.time - b.time);
    }

    function cleanSongString(s) {
        return String(s || '')
            .replace(/\((?:feat\.?|ft\.?|official|video|audio|lyric|lyrics|remix|live|acoustic|remaster|slowed|sped up|reverb)[^)]*\)/gi, '')
            .replace(/\[[^\]]*\]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
    }

    const ARTIST_STOPWORDS = new Set(['feat', 'ft', 'featuring', 'and', 'with', 'the', 'vs', 'x', 'dj']);

    function tokenizeArtist(s) {
        return String(s || '')
            .toLowerCase()
            .replace(/[^\p{L}\p{N}\s]/gu, ' ')
            .split(/\s+/)
            .filter((w) => w.length > 1 && !ARTIST_STOPWORDS.has(w));
    }

    function hasArtistOverlap(expectedArtist, candidateArtist) {
        const expTokens = tokenizeArtist(expectedArtist);
        if (!expTokens.length) return true;
        const candLow = String(candidateArtist || '').toLowerCase();
        const candTokens = new Set(tokenizeArtist(candidateArtist));
        if (!candTokens.size) return false;
        return expTokens.some((t) => candTokens.has(t) || (t.length >= 4 && candLow.includes(t)));
    }

    function scoreLrcCandidate(item, cleanTitle, cleanArtist, rawTitle) {
        if (!item || typeof item !== 'object') return -999;
        const hasSynced = typeof item.syncedLyrics === 'string' && item.syncedLyrics.trim().length > 0;
        const hasPlain = typeof item.plainLyrics === 'string' && item.plainLyrics.trim().length > 0;
        if (!hasSynced && !hasPlain) return -999;

        let score = hasSynced ? 40 : 10;
        const t = String(item.trackName || '').toLowerCase();
        const a = String(item.artistName || '').toLowerCase();
        const qT = cleanTitle.toLowerCase();
        const qA = cleanArtist.toLowerCase();

        if (qT && t === qT) score += 35;
        else if (qT && (t.includes(qT) || qT.includes(t))) score += 20;
        else if (qT) score -= 35;

        if (qA) {
            if (a === qA) score += 35;
            else if (a.includes(qA) || qA.includes(a)) score += 22;
            else if (hasArtistOverlap(cleanArtist, item.artistName)) score += 12;
            else return -999;
        }

        const wantMod = /instrumental|karaoke|cover|remix|sped|slowed|live/i.test(rawTitle || '');
        if (!wantMod && /(instrumental|karaoke|8d audio|nightcore|sped up|slowed)/i.test(t + ' ' + a)) {
            score -= 45;
        }

        if (hasSynced) {
            const lines = parseSyncedLrc(item.syncedLyrics);
            if (lines.length >= 10) {
                const avgLen = lines.reduce((acc, x) => acc + x.text.length, 0) / lines.length;
                if (avgLen >= 10 && avgLen <= 46) score += 28;
                else if (avgLen > 58) score -= 12;
                score += Math.min(15, Math.floor(lines.length / 4));
            } else if (lines.length < 4) {
                score -= 25;
            }
        }
        return score;
    }

    async function fetchLrclib(title, artist) {
        const cleanTitle = cleanSongString(title);
        const cleanArtist = cleanSongString(artist);
        const queries = [];
        if (cleanTitle && cleanArtist) {
            queries.push(`${LRCLIB_API}/get?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(cleanArtist)}`);
            queries.push(`${LRCLIB_API}/search?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(cleanArtist)}`);
            queries.push(`${LRCLIB_API}/search?q=${encodeURIComponent(`${cleanArtist} ${cleanTitle}`)}`);
        } else if (cleanTitle) {
            queries.push(`${LRCLIB_API}/search?q=${encodeURIComponent(cleanTitle)}`);
        }

        const candidates = [];
        for (const url of queries) {
            try {
                const res = await fetch(url, {
                    headers: { Accept: 'application/json', 'User-Agent': LRCLIB_UA },
                    signal: AbortSignal.timeout(10000)
                });
                if (!res.ok) continue;
                const data = await res.json();
                const list = Array.isArray(data) ? data : [data];
                for (const item of list) {
                    const s = scoreLrcCandidate(item, cleanTitle, cleanArtist, title);
                    if (s >= 25) candidates.push({ item, score: s });
                }
                if (candidates.some((c) => c.score >= 105 && c.item.syncedLyrics)) break;
            } catch {}
        }

        if (!candidates.length) return null;
        candidates.sort((a, b) => b.score - a.score);
        const best = candidates[0].item;
        return {
            trackName: best.trackName || title,
            artistName: best.artistName || artist,
            syncedLyrics: best.syncedLyrics || '',
            plainLyrics: best.plainLyrics || '',
            fullDuration: Number(best.duration || 0)
        };
    }

    async function fetchLyricsOvh(title, artist) {
        const cleanT = cleanSongString(title);
        const cleanA = cleanSongString(artist);
        if (cleanT && cleanA) {
            try {
                const url = `https://api.lyrics.ovh/v1/${encodeURIComponent(cleanA)}/${encodeURIComponent(cleanT)}`;
                const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
                if (res.ok) {
                    const j = await res.json();
                    if (typeof j?.lyrics === 'string' && j.lyrics.trim()) return j.lyrics.trim();
                }
            } catch {}
        }
        if (cleanT) {
            try {
                const qUrl = cleanA
                    ? `https://lyrist.vercel.app/api/${encodeURIComponent(cleanT)}/${encodeURIComponent(cleanA)}`
                    : `https://lyrist.vercel.app/api/${encodeURIComponent(cleanT)}`;
                const res = await fetch(qUrl, { signal: AbortSignal.timeout(8000) });
                if (res.ok) {
                    const j = await res.json();
                    if (typeof j?.lyrics === 'string' && j.lyrics.trim()) {
                        if (!cleanA || !j.artist || hasArtistOverlap(cleanA, j.artist)) {
                            return j.lyrics.trim();
                        }
                    }
                }
            } catch {}
        }
        return '';
    }

    async function fetchGeniusLyrics(title, artist) {
        const cleanT = cleanSongString(title);
        const cleanA = cleanSongString(artist);
        const q = `${cleanT} ${cleanA}`.trim();
        if (!q) return null;
        try {
            const cheerio = _require('cheerio');
            const headers = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };
            const searchRes = await fetch(`https://genius.com/api/search/multi?q=${encodeURIComponent(q)}`, {
                headers,
                signal: AbortSignal.timeout(9000)
            });
            if (!searchRes.ok) return null;
            const searchJson = await searchRes.json();
            const hits = (searchJson?.response?.sections || [])
                .flatMap((s) => s.hits || [])
                .filter((h) => h.type === 'song' && h.result?.path)
                .map((h) => h.result);

            const hit = hits.find((item) => {
                const tLow = String(item.title || '').toLowerCase();
                const qLow = cleanT.toLowerCase();
                const titleOk = tLow.includes(qLow) || qLow.includes(tLow);
                const artistOk = !cleanA || hasArtistOverlap(cleanA, item.artist_names || '');
                return titleOk && artistOk;
            });
            if (!hit?.path) return null;

            const pageRes = await fetch(`https://genius.com${hit.path}`, {
                headers,
                signal: AbortSignal.timeout(10000)
            });
            if (!pageRes.ok) return null;
            const html = await pageRes.text();
            const $ = cheerio.load(html);
            const blocks = [];
            $('div[data-lyrics-container="true"]').each((_, elem) => {
                const box = $(elem);
                box.find('[data-exclude-from-selection="true"]').remove();
                box.find('br').replaceWith('\n');
                blocks.push(box.text());
            });
            const text = blocks
                .join('\n')
                .split('\n')
                .map((l) => l.trim())
                .filter((l) => l && !/^\[[^\]]+\]$/.test(l))
                .join('\n')
                .trim();
            if (text.split('\n').length < 4) return null;
            return {
                title: hit.title || title,
                artist: hit.artist_names || artist,
                url: `https://genius.com${hit.path}`,
                lyrics: text
            };
        } catch {
            return null;
        }
    }

    function extractLyricsFromYtDescription(desc = '') {
        const rawLines = String(desc || '').replace(/\r/g, '').split('\n');
        const blacklist = /^(?:song\s*writer|vocal|singer|artis|artist|remixer|arranger|composer|pencipta|produser|producer|mixed|mixing|mastered|mastering|publisher|label|subscribe|follow|instagram|tiktok|facebook|twitter|beatport|soundcloud|bandcamp|spotify|apple\s*music|itunes|deezer|amazon|tidal|joox|resso|youtube|copyright|©|℗|http|#|tracklist|listen|stream|download|buy|support|business|contact|email|more song|music prod|like us)/i;
        const promoRegex = /(?:terima\s*kasih|terimakasih|promo|membeli baju|jangan lupa|like.*comment|subscribe|subcribe|support my music|affiliate link|original mix)/i;
        const cleaned = [];
        let blockedLines = 0;
        for (const raw of rawLines) {
            const line = raw.trim();
            if (!line) continue;
            if (/https?:\/\//i.test(line) || /^#/.test(line) || blacklist.test(line) || promoRegex.test(line)) {
                blockedLines++;
                continue;
            }
            if (/@[A-Za-z0-9_.]+/.test(line) || /^[A-Za-z0-9\s]{2,20}:\s*$/.test(line)) {
                blockedLines++;
                continue;
            }
            if (line.length > 72) continue;
            if (/^[A-Z0-9\s()\-–—.,:|&]+$/.test(line) && line.length > 18 && !/[a-z]/.test(line)) continue;
            if (/^[\[(](?:intro|verse|chorus|reff|bridge|outro|drop|backverse|pre-chorus|musik|music)[^\])]*[\])]$/i.test(line)) continue;
            if (/^\d{1,2}:\d{2}\b/.test(line)) continue;
            if (/^[-–—=_•·*+|~]{3,}$/.test(line)) continue;
            if (/[:/|]/.test(line) && /(?:ft\.|feat\.|cover|official|remix|dj)/i.test(line)) continue;
            cleaned.push(line);
        }
        if (cleaned.length > 4 && /lyric video|lirik lagu|official/i.test(cleaned[0])) {
            cleaned.shift();
        }
        if (cleaned.length < 6) return '';
        const avgLen = cleaned.reduce((a, b) => a + b.length, 0) / cleaned.length;
        if (avgLen > 48 || (blockedLines > cleaned.length * 1.5 && cleaned.length < 12)) return '';
        return cleaned.join('\n');
    }

    async function fetchYoutubeLyrics(title, artist) {
        const cleanT = cleanSongString(title);
        const cleanA = cleanSongString(artist);
        const q = `${cleanT} ${cleanA} lirik`.trim();
        if (!cleanT) return null;
        try {
            const yts = _require('yt-search');
            const res = await yts(q);
            const vids = (res?.videos || [])
                .filter((v) => v.seconds > 30 && v.seconds < 600 && /lirik|lyric/i.test(v.title || ''))
                .slice(0, 5);
            for (const v of vids.slice(0, 3)) {
                const tLow = String(v.title || '').toLowerCase();
                const words = cleanT.toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
                if (words.length && !words.every((w) => tLow.includes(w))) continue;
                const full = await yts({ videoId: v.videoId }).catch(() => null);
                if (cleanA && !hasArtistOverlap(cleanA, `${v.title} ${v.author?.name || ''} ${full?.description || ''}`)) {
                    continue;
                }
                const lyr = extractLyricsFromYtDescription(full?.description || '');
                if (lyr) {
                    return {
                        title: title,
                        artist: artist || v.author?.name || '',
                        url: v.url,
                        lyrics: lyr
                    };
                }
            }
        } catch {}
        return null;
    }

    function buildTimedLinesFromSynced(rawLrcLines, audioDuration, clipOffsetSec = 0, timeskew = 0, tempoRatio = 1.0) {
        const speedFactor = (1 + (Number.isFinite(timeskew) ? timeskew : 0)) / (tempoRatio || 1.0);
        let shifted = [];

        if (clipOffsetSec > 2) {
            const mapped = rawLrcLines.map((item, idx) => {
                const nextT = rawLrcLines[idx + 1]?.time ?? (item.time + 5);
                const start = (item.time - clipOffsetSec) / speedFactor;
                const end = (nextT - clipOffsetSec) / speedFactor;
                return { start, end, text: item.text };
            });
            shifted = mapped.filter((l) => l.end > 0.25 && l.start < audioDuration - 0.3);
            if (shifted.length) {
                shifted = shifted.map((l) => ({
                    start: Math.max(0.15, l.start),
                    end: Math.min(audioDuration, Math.max(l.start + 0.8, l.end)),
                    text: l.text
                }));
            }
        }

        if (!shifted.length) {
            const filtered = rawLrcLines.filter((l) => l.time / speedFactor < audioDuration - 0.3);
            if (filtered.length >= 3) {
                shifted = filtered.map((item, idx) => {
                    const start = Math.max(0.15, Math.min(audioDuration - 0.8, item.time / speedFactor));
                    const nextT = filtered[idx + 1] ? filtered[idx + 1].time / speedFactor : audioDuration;
                    const end = Math.max(start + 0.8, Math.min(audioDuration, nextT));
                    return { start, end, text: item.text };
                });
            }
        }

        return shifted;
    }

    function distributePlainLyricsToAudio(plainText, audioDuration, envelope, clipOffsetSec = 0, fullDuration = 0) {
        let lines = String(plainText || '')
            .split('\n')
            .map((l) => l.trim())
            .filter((l) => l && !/^\[.*\]$/.test(l));
        if (!lines.length) return [];

        if (clipOffsetSec > 2 && fullDuration > audioDuration + 10 && lines.length > 6) {
            const startRatio = Math.max(0, Math.min(0.9, clipOffsetSec / fullDuration));
            const endRatio = Math.max(startRatio + 0.1, Math.min(1, (clipOffsetSec + audioDuration) / fullDuration));
            const i0 = Math.floor(startRatio * lines.length);
            const i1 = Math.max(i0 + 2, Math.ceil(endRatio * lines.length));
            lines = lines.slice(i0, i1);
        }

        const winStart = Math.max(0.25, envelope?.firstSound ?? 0.4);
        const winEnd = Math.max(winStart + 1.5, envelope?.lastSound ?? (audioDuration - 0.4));
        const maxReadable = Math.max(4, Math.floor((winEnd - winStart) / 1.35));
        if (lines.length > maxReadable) {
            lines = lines.slice(0, maxReadable);
        }
        const totalChars = lines.reduce((acc, l) => acc + Math.max(6, l.length), 0);
        const usable = winEnd - winStart;

        let cursor = winStart;
        return lines.map((text) => {
            const weight = Math.max(6, text.length) / totalChars;
            const dur = Math.max(1.0, usable * weight);
            const start = cursor;
            const end = Math.min(audioDuration, start + dur);
            cursor = end;
            return { start, end, text };
        });
    }

    const STYLE_META = {
        1: { id: 1, name: 'Modern Studio', short: 'Tema 1' },
        2: { id: 2, name: 'Neon Macro', short: 'Tema 2' },
        3: { id: 3, name: 'Cyber Glass', short: 'Tema 3' }
    };
    const STYLE_DB_PATH = path.join(process.cwd(), 'library', 'database', 'tolirik_styles.json');

    function loadUserStyles() {
        if (globalThis.__tolirikUserStyles) return globalThis.__tolirikUserStyles;
        let loaded = {};
        try {
            if (fs.existsSync(STYLE_DB_PATH)) {
                loaded = JSON.parse(fs.readFileSync(STYLE_DB_PATH, 'utf8') || '{}') || {};
            }
        } catch {}
        globalThis.__tolirikUserStyles = loaded;
        return loaded;
    }

    function getUserDefaultStyle(senderJid) {
        const map = loadUserStyles();
        const key = String(senderJid || '').split('@')[0].split(':')[0];
        const v = Number(map[key]);
        return v === 2 || v === 3 ? v : 1;
    }

    async function setUserDefaultStyle(senderJid, styleNum) {
        const map = loadUserStyles();
        const key = String(senderJid || '').split('@')[0].split(':')[0];
        if (!key) return;
        map[key] = styleNum;
        try {
            const dir = path.dirname(STYLE_DB_PATH);
            if (!fs.existsSync(dir)) await mkdir(dir, { recursive: true });
            await writeFile(STYLE_DB_PATH, JSON.stringify(map, null, 2));
        } catch {}
    }

    function parseStyleAndText(rawText, fallbackStyle = 1) {
        let s = String(rawText || '').trim();
        let styleNum = fallbackStyle;

        const explicitMatch = s.match(/(?:^|\s)(?:--?style|style|tema|-s|s)\s*[:=]?\s*([123])(?=\s|$|\|)/i);
        if (explicitMatch) {
            styleNum = Number(explicitMatch[1]);
            s = (s.slice(0, explicitMatch.index) + ' ' + s.slice(explicitMatch.index + explicitMatch[0].length)).trim();
        } else if (/^[123]$/.test(s)) {
            styleNum = Number(s);
            s = '';
        } else {
            const leadMatch = s.match(/^([123])\s+([\s\S]+)$/);
            if (leadMatch) {
                styleNum = Number(leadMatch[1]);
                s = leadMatch[2].trim();
            }
        }

        return { styleNum: styleNum === 2 || styleNum === 3 ? styleNum : 1, cleanText: s };
    }

    function toCamel(str) {
        const words = String(str || '')
            .replace(/[^\p{L}\p{N}\s]/gu, ' ')
            .trim()
            .split(/\s+/)
            .filter(Boolean);
        if (!words.length) return 'track';
        return words
            .map((w, i) => (i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)))
            .join('');
    }

    function toPascal(str) {
        const c = toCamel(str);
        return c.charAt(0).toUpperCase() + c.slice(1);
    }

    function sanitizeIdent(w, fallback = 'line') {
        const clean = String(w || '').replace(/[^\p{L}\p{N}_]/gu, '');
        if (!clean || /^\d/.test(clean)) return fallback;
        return clean.toLowerCase();
    }

    function lyricToCodeTokens(lyricText, lineIndex) {
        const raw = String(lyricText || '').replace(/"/g, "'").trim();
        const words = raw.split(/\s+/).filter(Boolean);
        const t = [];
        const mode = lineIndex % 5;

        if (words.length <= 2) {
            t.push({ text: 'await ', type: 'kw' });
            t.push({ text: sanitizeIdent(words[0], 'echo'), type: 'fn' });
            t.push({ text: '(', type: 'punct' });
            t.push({ text: `"${raw}"`, type: 'str' });
            t.push({ text: ');', type: 'punct' });
            return t;
        }

        if (mode === 0) {
            const varName = sanitizeIdent(words[0], 'line');
            const rest = words.slice(1).join(' ');
            t.push({ text: 'const ', type: 'kw' });
            t.push({ text: varName, type: 'cyan' });
            t.push({ text: ' = ', type: 'punct' });
            t.push({ text: `"${rest}"`, type: 'str' });
            t.push({ text: ';', type: 'punct' });
        } else if (mode === 1) {
            const obj = sanitizeIdent(words[0], 'soul');
            const fn = sanitizeIdent(words[1], 'say');
            const rest = words.slice(2).join(' ');
            t.push({ text: obj, type: 'cyan' });
            t.push({ text: '.', type: 'punct' });
            t.push({ text: fn, type: 'fn' });
            t.push({ text: '(', type: 'punct' });
            t.push({ text: `"${rest}"`, type: 'green' });
            t.push({ text: ');', type: 'punct' });
        } else if (mode === 2) {
            const fn = toCamel(words.slice(0, 2).join(' '));
            const rest = words.slice(2).join(' ');
            t.push({ text: 'await ', type: 'kw' });
            t.push({ text: fn, type: 'fn' });
            t.push({ text: '(', type: 'punct' });
            t.push({ text: `"${rest}"`, type: 'str' });
            t.push({ text: ');', type: 'punct' });
        } else if (mode === 3) {
            const left = sanitizeIdent(words[0], 'heart');
            const right = words.slice(1).join(' ');
            t.push({ text: left, type: 'sky' });
            t.push({ text: '.emit(', type: 'punct' });
            t.push({ text: `"${right}"`, type: 'amber' });
            t.push({ text: ');', type: 'punct' });
        } else {
            const sub = sanitizeIdent(words[0], 'voice');
            const rest = words.slice(1).join(' ');
            t.push({ text: 'return ', type: 'kw' });
            t.push({ text: sub, type: 'pink' });
            t.push({ text: '(', type: 'punct' });
            t.push({ text: `"${rest}"`, type: 'green' });
            t.push({ text: ');', type: 'punct' });
        }
        return t;
    }

    function lyricToChainedTokens(lyricText, lineIndex) {
        const cleanWords = String(lyricText || '')
            .replace(/[^\p{L}\p{N}\s']/gu, ' ')
            .replace(/'/g, '')
            .trim()
            .split(/\s+/)
            .filter(Boolean);
        const words = cleanWords.length ? cleanWords : ['feel', 'the', 'beat'];
        const t = [];
        const mode = lineIndex % 4;

        if (words.length <= 2) {
            t.push({ text: sanitizeIdent(words[0], 'i'), type: 'fn' });
            t.push({ text: '.', type: 'punct' });
            t.push({ text: toCamel(words[1] || 'wait'), type: 'cyan' });
            t.push({ text: '()', type: 'amber' });
            return t;
        }

        if (mode === 0) {
            const a = sanitizeIdent(words[0], 'oh');
            const b = toCamel(words[1] || 'soul');
            const tail = toCamel(words.slice(2).join(' '));
            t.push({ text: a, type: 'cyan' });
            t.push({ text: '.', type: 'punct' });
            t.push({ text: b, type: 'amber' });
            t.push({ text: '("', type: 'amber' });
            t.push({ text: tail || words.slice(2).join(' '), type: 'coral' });
            t.push({ text: '")', type: 'amber' });
        } else if (mode === 1) {
            const mid = Math.max(2, Math.ceil(words.length / 2));
            const head = sanitizeIdent(words[0], 'just');
            const arg1 = toCamel(words.slice(1, mid).join(' ') || 'one');
            const meth = toCamel(words[mid] || 'outOf');
            const arg2 = toCamel(words.slice(mid + 1).join(' ') || 'here');
            t.push({ text: head, type: 'kw' });
            t.push({ text: '(', type: 'amber' });
            t.push({ text: arg1, type: 'fn' });
            t.push({ text: ').', type: 'amber' });
            t.push({ text: meth, type: 'cyan' });
            t.push({ text: '(', type: 'amber' });
            t.push({ text: arg2, type: 'green' });
            t.push({ text: ')', type: 'amber' });
        } else if (mode === 2) {
            const obj = sanitizeIdent(words[0], 'now');
            const fn = toCamel(words[1] || 'feel');
            const rest = words.slice(2).join(' ');
            t.push({ text: obj, type: 'green' });
            t.push({ text: '.', type: 'punct' });
            t.push({ text: fn, type: 'amber' });
            t.push({ text: '(', type: 'punct' });
            t.push({ text: toCamel(rest) || rest, type: 'cyan' });
            t.push({ text: ')', type: 'amber' });
        } else {
            const p1 = toCamel(words.slice(0, 2).join(' '));
            const p2 = toCamel(words.slice(2, 4).join(' ') || 'forever');
            const p3 = toCamel(words.slice(4).join(' '));
            t.push({ text: p1, type: 'fn' });
            t.push({ text: '.', type: 'amber' });
            t.push({ text: p2, type: 'cyan' });
            t.push({ text: '(', type: 'amber' });
            if (p3) t.push({ text: p3, type: 'coral' });
            t.push({ text: ')', type: 'amber' });
        }
        return t;
    }

    const CYBER_WORD_TYPES = ['lime', 'pink', 'cyan', 'amber', 'sky', 'kw', 'coral'];
    function lyricToCyberTokens(lyricText, lineIndex) {
        const raw = String(lyricText || '').replace(/"/g, "'").trim();
        const words = raw.split(/\s+/).filter(Boolean);
        if (!words.length) return [{ text: 'alive();', type: 'cyan' }];

        const t = [];
        const hasCallSuffix = lineIndex % 3 === 1 && words.length >= 2;
        const limit = hasCallSuffix ? words.length - 1 : words.length;

        for (let i = 0; i < limit; i++) {
            const cType = CYBER_WORD_TYPES[(lineIndex * 2 + i) % CYBER_WORD_TYPES.length];
            t.push({ text: words[i], type: cType, wordPart: true });
            if (i < limit - 1) t.push({ text: ' ', type: 'punct' });
        }

        if (hasCallSuffix) {
            const last = words[words.length - 1];
            t.push({ text: ' ', type: 'punct' });
            t.push({ text: '("', type: 'cyan' });
            t.push({ text: last, type: 'pink', wordPart: true });
            t.push({ text: '");', type: 'cyan' });
        }
        return t;
    }

    const TOKEN_COLORS = {
        kw: '#c084fc',
        ident: '#fb7185',
        cyan: '#38bdf8',
        fn: '#fbbf24',
        str: '#fde047',
        green: '#6ee7b7',
        punct: '#94a3b8',
        red: '#f87171',
        amber: '#f59e0b',
        pink: '#f472b6',
        lime: '#a3e635',
        sky: '#7dd3fc',
        coral: '#fb923c'
    };

    function wrapTokensToRows(tokens, maxChars = 28, wrapIndent = '') {
        const rows = [[]];
        let curLen = 0;

        for (const tok of tokens) {
            if (tok.type === 'str' || tok.type === 'green' || tok.wordPart) {
                const words = tok.text.split(/(\s+)/);
                for (const piece of words) {
                    if (!piece) continue;
                    if (curLen > 0 && curLen + piece.length > maxChars && !/^\s+$/.test(piece)) {
                        rows.push(wrapIndent ? [{ text: wrapIndent, type: 'punct' }] : []);
                        curLen = wrapIndent.length;
                    }
                    rows[rows.length - 1].push({ text: piece, type: tok.type });
                    curLen += piece.length;
                }
            } else {
                if (curLen > 0 && curLen + tok.text.length > maxChars && tok.text.trim()) {
                    rows.push(wrapIndent ? [{ text: wrapIndent, type: 'punct' }] : []);
                    curLen = wrapIndent.length;
                }
                rows[rows.length - 1].push(tok);
                curLen += tok.text.length;
            }
        }

        return rows.map((rowToks) => {
            const chars = [];
            for (const tk of rowToks) {
                const color = TOKEN_COLORS[tk.type] || '#e2e8f0';
                for (const ch of tk.text) {
                    chars.push({ ch, color, type: tk.type });
                }
            }
            return chars;
        });
    }

    function prepareEditorLines(timedLyrics, songMeta, styleNum = 1) {
        const songSlug = toCamel(songMeta.title || 'midnight').slice(0, 18) || 'track';
        const maxCols = styleNum === 2 ? 24 : styleNum === 3 ? 26 : 28;
        const wrapIndent = styleNum === 1 ? '  ' : '';

        const headerTokens =
            styleNum === 3
                ? [
                      { text: 'function ', type: 'kw' },
                      { text: songSlug, type: 'cyan' },
                      { text: '() {', type: 'amber' }
                  ]
                : styleNum === 2
                  ? [
                        { text: 'function ', type: 'kw' },
                        { text: songSlug, type: 'amber' },
                        { text: '() {', type: 'cyan' }
                    ]
                  : [
                        { text: 'async ', type: 'kw' },
                        { text: 'function ', type: 'kw' },
                        { text: songSlug, type: 'fn' },
                        { text: '() {', type: 'punct' }
                    ];

        const items = [];
        items.push({
            lineNum: 1,
            start: 0,
            end: timedLyrics[0]?.start || 1.2,
            rows: wrapTokensToRows(headerTokens, maxCols + 4, wrapIndent),
            rawText: songMeta.title || 'track',
            words: [songSlug],
            isHeader: true,
            fxMode: 'none'
        });

        timedLyrics.forEach((l, idx) => {
            const toks =
                styleNum === 2
                    ? lyricToChainedTokens(l.text, idx)
                    : styleNum === 3
                      ? lyricToCyberTokens(l.text, idx)
                      : lyricToCodeTokens(l.text, idx);
            const cleanWords = String(l.text || '')
                .replace(/[^\p{L}\p{N}\s]/gu, ' ')
                .trim()
                .split(/\s+/)
                .filter(Boolean);
            const fxMode = styleNum === 2 && idx % 3 === 1 ? 'bracket' : 'none';
            items.push({
                lineNum: idx + 2,
                start: l.start,
                end: l.end,
                rows: wrapTokensToRows(toks, maxCols, wrapIndent),
                rawText: l.text,
                words: cleanWords,
                isHeader: false,
                fxMode
            });
        });

        const lastEnd = timedLyrics[timedLyrics.length - 1]?.end || 1.5;
        items.push({
            lineNum: timedLyrics.length + 2,
            start: Math.max(lastEnd, 1.5),
            end: Math.max(lastEnd + 1.5, 2.5),
            rows: wrapTokensToRows([{ text: '}', type: styleNum === 2 ? 'amber' : 'cyan' }], maxCols, ''),
            rawText: '}',
            words: [],
            isHeader: true,
            fxMode: 'none'
        });

        return items;
    }

    function measureRowCharsWidth(ctx, rowChars, limitCount, charW) {
        const count = Math.min(rowChars.length, limitCount);
        if (count <= 0) return 0;
        let text = '';
        for (let i = 0; i < count; i++) text += rowChars[i].ch;
        if (!/[^\x00-\x7F]/.test(text)) return count * charW;
        return ctx.measureText(text).width || count * charW;
    }

    function drawColorSegments(ctx, rowChars, limitCount, startX, y, charW, glowStrength = 0) {
        const count = Math.min(rowChars.length, limitCount);
        if (count <= 0) return startX;
        let i = 0;
        let rx = startX;
        while (i < count) {
            const color = rowChars[i].color;
            let seg = '';
            while (i < count && rowChars[i].color === color) {
                seg += rowChars[i].ch;
                i++;
            }
            if (glowStrength > 0) {
                ctx.shadowColor = color;
                ctx.shadowBlur = glowStrength;
            } else {
                ctx.shadowBlur = 0;
            }
            ctx.fillStyle = color;
            ctx.fillText(seg, rx, y);
            const hasWide = /[^\x00-\x7F]/.test(seg);
            rx += hasWide ? (ctx.measureText(seg).width || seg.length * charW) : seg.length * charW;
        }
        ctx.shadowBlur = 0;
        return rx;
    }

    async function renderCodeLyricsVideo({ audioPath, outputPath, durationSec, songMeta, timedLyrics, styleNum = 1 }) {
        const W = 720;
        const H = 1280;
        const FPS = 24;
        const totalFrames = Math.max(24, Math.ceil(durationSec * FPS));
        const editorLines = prepareEditorLines(timedLyrics, songMeta, styleNum);

        const canvas = createCanvas(W, H);
        const ctx = canvas.getContext('2d');

        const bgCanvas = createCanvas(W, H);
        const bgCtx = bgCanvas.getContext('2d');
        bgCtx.fillStyle = styleNum === 3 ? '#03060f' : styleNum === 2 ? '#010204' : '#05070e';
        bgCtx.fillRect(0, 0, W, H);
        const amb = bgCtx.createRadialGradient(W * 0.52, H * 0.5, 20, W * 0.52, H * 0.5, 500);
        if (styleNum === 3) {
            amb.addColorStop(0, 'rgba(34, 211, 238, 0.14)');
            amb.addColorStop(0.42, 'rgba(139, 92, 246, 0.11)');
            amb.addColorStop(1, 'rgba(3, 6, 15, 0)');
        } else if (styleNum === 2) {
            amb.addColorStop(0, 'rgba(245, 158, 11, 0.08)');
            amb.addColorStop(0.45, 'rgba(14, 165, 233, 0.07)');
            amb.addColorStop(1, 'rgba(1, 2, 4, 0)');
        } else {
            amb.addColorStop(0, 'rgba(56, 189, 248, 0.10)');
            amb.addColorStop(0.48, 'rgba(99, 102, 241, 0.08)');
            amb.addColorStop(1, 'rgba(5, 7, 14, 0)');
        }
        bgCtx.fillStyle = amb;
        bgCtx.fillRect(0, 0, W, H);

        if (styleNum === 3) {
            bgCtx.fillStyle = 'rgba(226, 232, 240, 0.38)';
            for (let s = 0; s < 28; s++) {
                const sx = ((s * 197 + 53) % (W - 20)) + 10;
                const sy = ((s * 313 + 91) % (H - 20)) + 10;
                const sr = s % 3 === 0 ? 1.4 : 0.9;
                bgCtx.beginPath();
                bgCtx.arc(sx, sy, sr, 0, Math.PI * 2);
                bgCtx.fill();
            }
        }

        const vigCanvas = createCanvas(W, H);
        const vigCtx = vigCanvas.getContext('2d');
        const vigCol = styleNum === 3 ? '3, 6, 15' : styleNum === 2 ? '1, 2, 4' : '5, 7, 14';
        const topVig = vigCtx.createLinearGradient(0, 0, 0, H * (styleNum === 2 ? 0.28 : 0.21));
        topVig.addColorStop(0, `rgba(${vigCol}, 0.98)`);
        topVig.addColorStop(0.55, `rgba(${vigCol}, 0.45)`);
        topVig.addColorStop(1, `rgba(${vigCol}, 0)`);
        vigCtx.fillStyle = topVig;
        vigCtx.fillRect(0, 0, W, H * 0.28);

        const botVig = vigCtx.createLinearGradient(0, H * (styleNum === 2 ? 0.64 : 0.7), 0, H);
        botVig.addColorStop(0, `rgba(${vigCol}, 0)`);
        botVig.addColorStop(0.48, `rgba(${vigCol}, 0.68)`);
        botVig.addColorStop(1, `rgba(${vigCol}, 0.99)`);
        vigCtx.fillStyle = botVig;
        vigCtx.fillRect(0, H * 0.64, W, H * 0.36);

        if (styleNum === 2) {
            const leftEdge = vigCtx.createLinearGradient(0, 0, 90, 0);
            leftEdge.addColorStop(0, `rgba(${vigCol}, 0.85)`);
            leftEdge.addColorStop(1, `rgba(${vigCol}, 0)`);
            vigCtx.fillStyle = leftEdge;
            vigCtx.fillRect(0, 0, 90, H);

            const rightEdge = vigCtx.createLinearGradient(W - 90, 0, W, 0);
            rightEdge.addColorStop(0, `rgba(${vigCol}, 0)`);
            rightEdge.addColorStop(1, `rgba(${vigCol}, 0.85)`);
            vigCtx.fillStyle = rightEdge;
            vigCtx.fillRect(W - 90, 0, 90, H);
        }

        const songSlug = toCamel(songMeta.title || 'lyrics').slice(0, 16) || 'lyrics';
        const tabMain = `${songSlug}.ts`;
        const titleUpper = String(songMeta.title || 'LYRICS').toUpperCase().slice(0, 22);

        const FONT_SIZE = styleNum === 2 ? 50 : styleNum === 3 ? 46 : 42;
        const ROW_H = styleNum === 2 ? 68 : styleNum === 3 ? 64 : 58;
        const LINE_GAP = styleNum === 2 ? 18 : styleNum === 3 ? 16 : 18;

        const GUTTER_W = styleNum === 3 ? 64 : styleNum === 2 ? 28 : 44;
        const CODE_X = 0;
        const EDITOR_X = -(GUTTER_W + 18);
        const EDITOR_W = 1480;

        ctx.font = `700 ${FONT_SIZE}px ${FONT_FAMILY}`;
        const CHAR_W = ctx.measureText('M').width || FONT_SIZE * 0.602;

        const REFLECT_W = EDITOR_W;
        const REFLECT_H = 68;
        const reflectCanvas = createCanvas(REFLECT_W, REFLECT_H);
        const reflectCtx = reflectCanvas.getContext('2d');

        let yAcc = 0;
        for (const item of editorLines) {
            item.y = yAcc;
            item.height = item.rows.length * ROW_H + LINE_GAP;
            yAcc += item.height;
        }

        const ffArgs = [
            '-y',
            '-f', 'rawvideo',
            '-pixel_format', 'rgba',
            '-video_size', `${W}x${H}`,
            '-framerate', String(FPS),
            '-i', 'pipe:0',
            '-i', audioPath,
            '-map', '0:v:0',
            '-map', '1:a:0',
            '-c:v', 'libx264',
            '-preset', 'veryfast',
            '-crf', '21',
            '-maxrate', '2000k',
            '-bufsize', '4000k',
            '-pix_fmt', 'yuv420p',
            '-c:a', 'aac',
            '-b:a', '192k',
            '-shortest',
            '-movflags', '+faststart',
            outputPath
        ];

        const ffProc = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
        let ffErr = '';
        ffProc.stderr.on('data', (d) => {
            ffErr += d.toString();
            if (ffErr.length > 4000) ffErr = ffErr.slice(-2000);
        });

        const ffDone = new Promise((resolve, reject) => {
            ffProc.on('close', (code) => {
                if (code === 0) resolve();
                else reject(new Error(`FFmpeg exit ${code}: ${ffErr.slice(-300)}`));
            });
            ffProc.on('error', reject);
        });

        let activeIdx = 0;
        let smoothScrollY = 0;
        let smoothFocusX = 160;
        const focalCenterY = styleNum === 3 ? 28 : 44;

        for (let f = 0; f < totalFrames; f++) {
            const t = f / FPS;

            while (activeIdx + 1 < editorLines.length && t >= editorLines[activeIdx + 1].start) {
                activeIdx++;
            }

            const cur = editorLines[activeIdx];
            const lineSpan = Math.max(0.55, cur.end - cur.start);
            const typeWindow = Math.min(3.0, Math.max(0.5, lineSpan * 0.72));
            const progress = Math.min(1, Math.max(0, (t - cur.start) / typeWindow));
            const totalCharsInCur = cur.rows.reduce((s, r) => s + r.length, 0);
            const revealedChars = cur.isHeader
                ? totalCharsInCur
                : Math.max(1, Math.floor(progress * totalCharsInCur));

            let rem = revealedChars;
            let activeRowIdx = 0;
            let activeRowObj = cur.rows[0] || [];
            let activeRowChars = activeRowObj.length;
            for (let ri = 0; ri < cur.rows.length; ri++) {
                const r = cur.rows[ri];
                activeRowIdx = ri;
                activeRowObj = r;
                if (rem <= r.length) {
                    activeRowChars = rem;
                    break;
                }
                rem -= r.length;
                activeRowChars = r.length;
            }

            const targetScroll = cur.y + activeRowIdx * ROW_H;
            if (f === 0) smoothScrollY = targetScroll;
            else smoothScrollY += (targetScroll - smoothScrollY) * 0.16;

            ctx.font = `700 ${FONT_SIZE}px ${FONT_FAMILY}`;
            const estCursorX = measureRowCharsWidth(ctx, activeRowObj, activeRowChars, CHAR_W);
            const restMargin = styleNum === 2 ? 195 : styleNum === 3 ? 215 : 210;
            const panLead = styleNum === 2 ? 300 : 320;
            const targetFocusX =
                estCursorX <= panLead ? restMargin : restMargin + (estCursorX - panLead) * 0.85;
            if (f === 0) smoothFocusX = targetFocusX;
            else smoothFocusX += (targetFocusX - smoothFocusX) * 0.13;

            ctx.drawImage(bgCanvas, 0, 0);

            ctx.save();
            let camZoom = 1.0;
            let camTilt = -0.07 + Math.sin(t * 0.5) * 0.006;
            const screenPivotX = W * 0.5;
            const screenPivotY = H * 0.5;

            if (styleNum === 2) {
                camTilt = -0.175 + Math.sin(t * 0.62) * 0.008;
                camZoom = 1.09;
            } else if (styleNum === 3) {
                const intro = Math.min(1, t / 1.4);
                const ease = 1 - Math.pow(1 - intro, 3);
                camZoom = 0.76 + 0.28 * ease;
                camTilt = -0.045 * (1 - ease) - 0.015 + Math.sin(t * 0.45) * 0.004;
            }

            ctx.translate(screenPivotX, screenPivotY);
            ctx.rotate(camTilt);
            ctx.scale(camZoom, camZoom);
            ctx.translate(-smoothFocusX, 0);

            const docTopY = focalCenterY - smoothScrollY;
            const headerBarH = 74;
            const headerOriginY = docTopY - headerBarH - 22;

            if (headerOriginY + headerBarH > -650 && headerOriginY < 550) {
                ctx.save();
                ctx.fillStyle = styleNum === 3 ? 'rgba(15, 23, 42, 0.78)' : 'rgba(15, 23, 42, 0.55)';
                ctx.strokeStyle = styleNum === 3 ? 'rgba(56, 189, 248, 0.4)' : 'rgba(148, 163, 184, 0.18)';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.roundRect(EDITOR_X, headerOriginY, 680, headerBarH, 10);
                ctx.fill();
                ctx.stroke();

                const dots = ['#ef4444', '#f59e0b', '#22c55e'];
                dots.forEach((dc, di) => {
                    ctx.fillStyle = dc;
                    ctx.beginPath();
                    ctx.arc(EDITOR_X + 20 + di * 16, headerOriginY + 22, 4.5, 0, Math.PI * 2);
                    ctx.fill();
                });

                ctx.font = `600 16px ${FONT_FAMILY}`;
                ctx.textBaseline = 'middle';
                ctx.fillStyle = styleNum === 3 ? '#38bdf8' : '#e2e8f0';
                ctx.fillText(tabMain, EDITOR_X + 82, headerOriginY + 22);

                ctx.font = `500 13px ${FONT_FAMILY}`;
                ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
                ctx.fillText(`${titleUpper}  /  ${tabMain}`, EDITOR_X + 20, headerOriginY + 52);
                ctx.restore();
            }

            if (styleNum === 3) {
                const termY = 268;
                ctx.save();
                ctx.fillStyle = 'rgba(5, 9, 20, 0.9)';
                ctx.fillRect(EDITOR_X - 80, termY, EDITOR_W, 240);
                ctx.shadowColor = '#38bdf8';
                ctx.shadowBlur = 8;
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(EDITOR_X - 80, termY);
                ctx.lineTo(EDITOR_X + EDITOR_W, termY);
                ctx.stroke();

                ctx.shadowColor = '#ec4899';
                ctx.strokeStyle = 'rgba(236, 72, 153, 0.55)';
                ctx.beginPath();
                ctx.moveTo(EDITOR_X - 80, termY + 28);
                ctx.lineTo(EDITOR_X + EDITOR_W, termY + 28);
                ctx.stroke();
                ctx.shadowBlur = 0;

                ctx.font = `600 12px ${FONT_FAMILY}`;
                ctx.textBaseline = 'middle';
                ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
                ctx.fillText('PROBLEMS    OUTPUT    TERMINAL', EDITOR_X + 18, termY + 14);
                ctx.fillStyle = '#94a3b8';
                ctx.font = `600 14px ${FONT_FAMILY}`;
                ctx.fillText(`$ bun run ${tabMain}`, EDITOR_X + 18, termY + 54);
                ctx.restore();
            }

            ctx.font = `700 ${FONT_SIZE}px ${FONT_FAMILY}`;
            ctx.textBaseline = 'middle';

            for (let idx = 0; idx < editorLines.length; idx++) {
                const item = editorLines[idx];
                if (idx > activeIdx) break;

                const drawY = focalCenterY + (item.y - smoothScrollY);
                if (drawY + item.height < -650 || drawY > (styleNum === 3 ? 255 : 650)) continue;

                const isActive = idx === activeIdx;
                const dist = activeIdx - idx;
                const lineAlpha = isActive
                    ? 1.0
                    : styleNum === 2
                      ? Math.max(0.18, 0.68 - dist * 0.16)
                      : Math.max(0.22, 0.72 - dist * 0.15);

                const firstRowCenterY = drawY + ROW_H * 0.5;
                const lastRowCenterY = drawY + (item.rows.length - 1) * ROW_H + ROW_H * 0.5;
                const boxPadY = styleNum === 3 ? 7 : 10;
                const boxTop = firstRowCenterY - ROW_H * 0.5 - boxPadY;
                const boxBottom = lastRowCenterY + ROW_H * 0.5 + boxPadY;
                const boxH = boxBottom - boxTop;

                if (isActive) {
                    ctx.save();
                    if (styleNum === 3) {
                        ctx.fillStyle = 'rgba(34, 211, 238, 0.05)';
                        ctx.fillRect(EDITOR_X - 80, boxTop, EDITOR_W, boxH);
                        ctx.shadowColor = '#22d3ee';
                        ctx.shadowBlur = 12;
                        ctx.strokeStyle = '#38bdf8';
                        ctx.lineWidth = 2.2;
                        ctx.beginPath();
                        ctx.moveTo(EDITOR_X - 80, boxTop);
                        ctx.lineTo(EDITOR_X + EDITOR_W, boxTop);
                        ctx.stroke();

                        ctx.shadowColor = '#c084fc';
                        ctx.strokeStyle = '#a855f7';
                        ctx.beginPath();
                        ctx.moveTo(EDITOR_X - 80, boxBottom);
                        ctx.lineTo(EDITOR_X + EDITOR_W, boxBottom);
                        ctx.stroke();
                    } else if (styleNum === 2) {
                        ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
                        ctx.fillRect(EDITOR_X - 60, boxTop, EDITOR_W, boxH);
                        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
                        ctx.lineWidth = 1.4;
                        ctx.beginPath();
                        ctx.moveTo(EDITOR_X - 60, boxTop);
                        ctx.lineTo(EDITOR_X + EDITOR_W, boxTop);
                        ctx.moveTo(EDITOR_X - 60, boxBottom);
                        ctx.lineTo(EDITOR_X + EDITOR_W, boxBottom);
                        ctx.stroke();
                    } else {
                        ctx.fillStyle = 'rgba(56, 189, 248, 0.045)';
                        ctx.beginPath();
                        ctx.roundRect(EDITOR_X, boxTop, EDITOR_W - 120, boxH, 8);
                        ctx.fill();
                        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
                        ctx.lineWidth = 1.2;
                        ctx.stroke();
                    }
                    ctx.restore();
                }

                ctx.save();
                if (styleNum === 2) {
                    ctx.globalAlpha = isActive ? 0.95 : lineAlpha * 0.55;
                    ctx.fillStyle = '#22c55e';
                    ctx.fillRect(CODE_X - 18, drawY + 6, 4.5, item.rows.length * ROW_H - 12);
                } else if (styleNum === 3) {
                    ctx.globalAlpha = isActive ? 0.95 : lineAlpha * 0.42;
                    if (isActive) {
                        ctx.strokeStyle = '#22d3ee';
                        ctx.lineWidth = 1.4;
                        ctx.strokeRect(EDITOR_X + 6, boxTop + 3, GUTTER_W - 12, boxH - 6);
                    }
                    ctx.font = `600 20px ${FONT_FAMILY}`;
                    ctx.fillStyle = isActive ? '#e2e8f0' : '#475569';
                    ctx.fillText(String(item.lineNum).padStart(2, '0'), EDITOR_X + 14, firstRowCenterY);
                } else {
                    ctx.globalAlpha = isActive ? 0.85 : lineAlpha * 0.35;
                    ctx.font = `500 18px ${FONT_FAMILY}`;
                    ctx.fillStyle = isActive ? '#7dd3fc' : '#475569';
                    ctx.fillText(String(item.lineNum).padStart(2, '0'), EDITOR_X + 10, firstRowCenterY);
                }
                ctx.restore();

                ctx.font = `700 ${FONT_SIZE}px ${FONT_FAMILY}`;
                let charQuota = isActive ? revealedChars : Infinity;
                let cursorX = CODE_X;
                let cursorY = firstRowCenterY;
                let lastActiveRow = null;
                let lastActiveCount = 0;

                const glowAmt = isActive ? (styleNum === 2 ? 18 : styleNum === 3 ? 16 : 10) : 0;

                for (let rIdx = 0; rIdx < item.rows.length; rIdx++) {
                    const rowChars = item.rows[rIdx];
                    const ry = drawY + rIdx * ROW_H + ROW_H * 0.5;
                    const count = isActive ? Math.min(rowChars.length, charQuota) : rowChars.length;
                    if (count <= 0) break;

                    ctx.save();
                    ctx.globalAlpha = lineAlpha;
                    const endX = drawColorSegments(ctx, rowChars, count, CODE_X, ry, CHAR_W, glowAmt);
                    ctx.restore();

                    if (isActive) {
                        charQuota -= count;
                        cursorX = endX;
                        cursorY = ry;
                        lastActiveRow = rowChars;
                        lastActiveCount = count;
                    }
                    if (charQuota <= 0) break;
                }

                if (isActive) {
                    if (styleNum === 3) {
                        ctx.save();
                        const cg = ctx.createRadialGradient(cursorX, cursorY, 4, cursorX, cursorY, 105);
                        cg.addColorStop(0, 'rgba(34, 211, 238, 0.32)');
                        cg.addColorStop(0.5, 'rgba(34, 211, 238, 0.1)');
                        cg.addColorStop(1, 'rgba(34, 211, 238, 0)');
                        ctx.fillStyle = cg;
                        ctx.beginPath();
                        ctx.arc(cursorX, cursorY, 105, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.restore();
                    }

                    if (styleNum === 2 && item.fxMode === 'bracket' && lastActiveRow && lastActiveCount > 3) {
                        const bIdx = lastActiveRow.slice(0, lastActiveCount).findIndex((c) => c.ch === ')');
                        if (bIdx >= 0) {
                            const bx = CODE_X + measureRowCharsWidth(ctx, lastActiveRow, bIdx, CHAR_W);
                            const bw = measureRowCharsWidth(ctx, [lastActiveRow[bIdx]], 1, CHAR_W);
                            ctx.save();
                            ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
                            ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
                            ctx.lineWidth = 1.2;
                            ctx.fillRect(bx - 2, cursorY - FONT_SIZE * 0.54, bw + 4, FONT_SIZE * 1.08);
                            ctx.strokeRect(bx - 2, cursorY - FONT_SIZE * 0.54, bw + 4, FONT_SIZE * 1.08);
                            ctx.restore();
                        }
                    }

                    const blink = 0.78 + 0.22 * Math.sin(t * 8.5);
                    ctx.save();
                    ctx.globalAlpha = blink;
                    const caretCol = styleNum === 3 ? '#e2e8f0' : styleNum === 2 ? '#fef9c3' : '#f8fafc';
                    ctx.shadowColor = styleNum === 3 ? '#22d3ee' : styleNum === 2 ? '#fbbf24' : '#7dd3fc';
                    ctx.shadowBlur = styleNum === 2 ? 22 : 16;
                    ctx.fillStyle = caretCol;
                    ctx.fillRect(cursorX + 3, cursorY - FONT_SIZE * 0.56, styleNum === 2 ? 5.5 : 4.5, FONT_SIZE * 1.12);
                    ctx.restore();

                    if (lastActiveRow && lastActiveCount > 0) {
                        reflectCtx.clearRect(0, 0, REFLECT_W, REFLECT_H);
                        reflectCtx.save();
                        reflectCtx.font = `700 ${FONT_SIZE}px ${FONT_FAMILY}`;
                        reflectCtx.textBaseline = 'middle';
                        reflectCtx.translate(-EDITOR_X, 20);
                        reflectCtx.scale(1, -0.74);
                        reflectCtx.globalAlpha = styleNum === 3 ? 0.34 : styleNum === 2 ? 0.26 : 0.22;
                        drawColorSegments(reflectCtx, lastActiveRow, lastActiveCount, CODE_X, 0, CHAR_W, 0);
                        reflectCtx.restore();

                        reflectCtx.save();
                        reflectCtx.globalCompositeOperation = 'destination-out';
                        const rMask = reflectCtx.createLinearGradient(0, 0, 0, REFLECT_H);
                        rMask.addColorStop(0, 'rgba(0,0,0,0.08)');
                        rMask.addColorStop(0.6, 'rgba(0,0,0,0.78)');
                        rMask.addColorStop(1, 'rgba(0,0,0,1)');
                        reflectCtx.fillStyle = rMask;
                        reflectCtx.fillRect(0, 0, REFLECT_W, REFLECT_H);
                        reflectCtx.restore();

                        ctx.drawImage(reflectCanvas, EDITOR_X, boxBottom + 2);
                    }
                }
            }

            ctx.restore();
            ctx.drawImage(vigCanvas, 0, 0);

            const frameBuf = canvas.data();
            if (!ffProc.stdin.write(frameBuf)) {
                await new Promise((r) => ffProc.stdin.once('drain', r));
            }
            if ((f & 7) === 0) {
                await new Promise((r) => setImmediate(r));
            }
        }

        ffProc.stdin.end();
        await ffDone;
    }

    function createRichStepTracker(sock, chatJid, responseId) {
        const stepEntries = [];
        let aiInstance = null;
        let sentMsgId = null;

        const buildEmbeddedScreens = () => [
            {
                __typename: 'FOAUnifiedResponseEmbeddedScreen',
                title: 'Thoughts',
                content: [
                    {
                        __typename: 'FOAEmbeddedScreenContentTabbed',
                        tabs: [
                            {
                                __typename: 'FOAUnifiedResponseTab',
                                id: 'steps',
                                tab_header: 'Steps',
                                sections: [],
                                step_entries: stepEntries
                            }
                        ]
                    }
                ]
            }
        ];

        const syncAndSend = async (sections) => {
            if (!chatJid) return;
            try {
                if (AIRichClass && typeof sock?.relayMessage === 'function') {
                    if (!aiInstance) {
                        aiInstance = new AIRichClass(sock, { dynamic: false });
                        aiInstance.setResponseId(responseId);
                    }
                    aiInstance._nodes.length = 0;
                    aiInstance._idIndex.clear();
                    for (const sec of sections) {
                        aiInstance.addSection(sec);
                    }
                    aiInstance._embeddedScreens = buildEmbeddedScreens();
                    if (!sentMsgId) {
                        const sent = await aiInstance.send(chatJid, {
                            bypassDownload: false,
                            botJid: '259786046210223@bot'
                        });
                        sentMsgId = sent?.key?.id || null;
                    } else {
                        await aiInstance.sendEdit(chatJid, sentMsgId);
                    }
                    return;
                }
                if (typeof sock?.relayMessage === 'function' && !sentMsgId) {
                    const res = await sock.relayMessage(
                        chatJid,
                        {
                            botForwardedMessage: {
                                message: {
                                    richResponseMessage: {
                                        messageType: 1,
                                        unifiedResponse: {
                                            data: Buffer.from(
                                                JSON.stringify({
                                                    __typename: 'GenAIUnifiedResponse',
                                                    response_id: responseId,
                                                    sections,
                                                    embedded_screens: buildEmbeddedScreens()
                                                })
                                            ).toString('base64')
                                        },
                                        contextInfo: {
                                            forwardingScore: 3,
                                            isForwarded: true,
                                            forwardedAiBotMessageInfo: { botJid: '259786046210223@bot' },
                                            forwardOrigin: 4,
                                            botMessageSharingInfo: { botEntryPointOrigin: 1, forwardScore: 4 }
                                        }
                                    }
                                }
                            }
                        },
                        {}
                    );
                    sentMsgId = typeof res === 'string' ? res : res?.key?.id || 'sent';
                }
            } catch (e) {
                console.error('[TOLIRIK STEP ERR]', e?.message || e);
            }
        };

        const addEntry = ({ header, body, sources, artifacts }) => {
            const entry = {
                __typename: 'GenAIStepThoughtEntry',
                header: String(header || 'Step')
            };
            if (body) entry.body = String(body);
            if (Array.isArray(sources) && sources.length) entry.sources = sources;
            if (Array.isArray(artifacts) && artifacts.length) entry.artifacts = artifacts;
            stepEntries.push(entry);
        };

        return {
            async pushStep(entryData, progressTitle) {
                addEntry(entryData);
                await syncAndSend([
                    {
                        __typename: 'GenAIUnifiedResponseSection',
                        view_model: {
                            __typename: 'GenAISingleLayoutViewModel',
                            primitive: {
                                __typename: 'GenAIMarkdownTextUXPrimitive',
                                text: ''
                            }
                        }
                    },
                    {
                        __typename: 'GenAIUnifiedResponseSection',
                        view_model: {
                            __typename: 'GenAISingleLayoutViewModel',
                            primitive: {
                                __typename: 'GenAIBotProgressStatusPrimitive',
                                title: String(progressTitle || entryData.header || 'Memproses...'),
                                is_in_progress: true,
                                icon: 'THINKING'
                            }
                        }
                    }
                ]);
            },
            async finish(finalTitle, finalEntry = null) {
                if (finalEntry) addEntry(finalEntry);
                await syncAndSend([
                    {
                        __typename: 'GenAIUnifiedResponseSection',
                        view_model: {
                            __typename: 'GenAISingleLayoutViewModel',
                            primitive: {
                                __typename: 'GenAIMetadataTextPrimitive',
                                text: String(finalTitle || 'Selesai')
                            }
                        }
                    }
                ]);
            }
        };
    }

    if (!globalThis.__tolirikPending) globalThis.__tolirikPending = new Map();
    if (!globalThis.__tolirikUserPending) globalThis.__tolirikUserPending = new Map();
    if (!globalThis.__tolirikSeenMsgIds) globalThis.__tolirikSeenMsgIds = new Map();
    if (!globalThis.__tolirikActiveJobs) globalThis.__tolirikActiveJobs = new Set();

    function cleanupTolirikStores() {
        const now = Date.now();
        for (const [k, v] of globalThis.__tolirikPending) {
            if (!v || now - v.createdAt > 5 * 60 * 1000) globalThis.__tolirikPending.delete(k);
        }
        for (const [k, v] of globalThis.__tolirikUserPending) {
            if (!v || now - v.createdAt > 5 * 60 * 1000) globalThis.__tolirikUserPending.delete(k);
        }
        for (const [k, ts] of globalThis.__tolirikSeenMsgIds) {
            if (now - ts > 60 * 1000) globalThis.__tolirikSeenMsgIds.delete(k);
        }
    }

    function hasExplicitStyle(rawText) {
        const s = String(rawText || '').trim();
        return (
            /(?:^|\s)(?:--?style|style|tema|-s|s)\s*[:=]?\s*[123](?=\s|$|\|)/i.test(s) ||
            /^[123](?:\s+[\s\S]+)?$/.test(s)
        );
    }

    async function processTolirikRender({ m, sock, mediaBuf, styleNum, cleanText, usedPrefix, command }) {
        const senderKey = `${m.chat}|${String(m.sender || '').split('@')[0].split(':')[0]}`;
        if (globalThis.__tolirikActiveJobs.has(senderKey)) {
            return m.reply(
                formatMessCard('ᴘʀᴏsᴇs ʙᴇʀᴊᴀʟᴀɴ', [
                    ['ɪɴғᴏ', `*${toSmallCaps(`proses .${command} sebelumnya masih berjalan, harap tunggu sebentar.`)}*`],
                    ['sᴛᴀᴛᴜs', `*_${toSmallCaps('tunggu proses aktif selesai dulu.')}_*`]
                ])
            );
        }
        globalThis.__tolirikActiveJobs.add(senderKey);

        const styleInfo = STYLE_META[styleNum] || STYLE_META[1];
        await m.react('⏳');

        const workDir = path.join(process.cwd(), 'tmp');
        if (!fs.existsSync(workDir)) await mkdir(workDir, { recursive: true });
        const jobId = randomUUID().slice(0, 10);
        const rawMediaPath = path.join(workDir, `tolirik_in_${jobId}.bin`);
        const wavAudioPath = path.join(workDir, `tolirik_aud_${jobId}.m4a`);
        const outMp4Path = path.join(workDir, `tolirik_out_${jobId}.mp4`);
        const steps = createRichStepTracker(sock, m.chat, `tolirik-${jobId}`);

        try {
            await steps.pushStep(
                {
                    header: 'Mengunduh & Memproses Audio',
                    body: `Tema dipilih: Style ${styleNum} (${styleInfo.name}). Menormalisasi stream audio...`
                },
                `Style ${styleNum}: Memproses audio...`
            );

            await writeFile(rawMediaPath, mediaBuf);

            const normAttempts = [
                ['-y', '-i', rawMediaPath, '-vn', '-ac', '2', '-ar', '44100', '-c:a', 'aac', '-b:a', '192k', wavAudioPath],
                ['-y', '-i', rawMediaPath, '-vn', '-af', 'pan=stereo|c0=c0|c1=c1', '-ar', '44100', '-c:a', 'aac', '-b:a', '192k', wavAudioPath],
                ['-y', '-i', rawMediaPath, '-vn', '-ac', '1', '-ar', '44100', '-c:a', 'aac', '-b:a', '160k', wavAudioPath]
            ];
            let normOk = false;
            let lastNormErr = null;
            for (const argsAttempt of normAttempts) {
                try {
                    await runBin('ffmpeg', argsAttempt, 60000);
                    normOk = true;
                    break;
                } catch (e) {
                    lastNormErr = e;
                }
            }
            if (!normOk) throw lastNormErr || new Error('Gagal memproses stream audio.');

            const audioInfo = await probeAudioInfo(rawMediaPath);
            const audioDuration = audioInfo.duration || (await probeAudioInfo(wavAudioPath)).duration;
            if (!audioDuration || audioDuration < 2) {
                throw new Error('Durasi audio terlalu pendek atau tidak terbaca.');
            }

            const rawArg = cleanText;
            let userHintTitle = '';
            let userHintArtist = '';
            let customLyricsRaw = '';

            if (rawArg.includes('|')) {
                const [head, ...rest] = rawArg.split('|');
                customLyricsRaw = rest.join('|').trim();
                const [tPart, aPart] = head.split(/\s*-\s*/);
                userHintTitle = (tPart || '').trim();
                userHintArtist = (aPart || '').trim();
            } else if (rawArg.includes('\n') && rawArg.split('\n').length >= 3) {
                customLyricsRaw = rawArg;
            } else if (rawArg) {
                const parts = rawArg.split(/\s*-\s*/);
                if (parts.length >= 2) {
                    userHintTitle = parts[0].trim();
                    userHintArtist = parts.slice(1).join(' - ').trim();
                } else {
                    userHintTitle = rawArg;
                }
            }

            await steps.pushStep(
                {
                    header: 'Mendeteksi Judul & Artis',
                    body: `Durasi audio: ${Math.round(audioDuration)} detik. Menganalisis sidik jari audio (Shazam) & metadata...`
                },
                'Mengenali lagu...'
            );

            let songMeta = {
                title: userHintTitle || audioInfo.title || '',
                artist: userHintArtist || audioInfo.artist || '',
                cover: '',
                shazamUrl: '',
                clipOffsetSec: 0,
                timeskew: 0,
                tempoRatio: 1.0,
                shazamLyrics: ''
            };

            const shazamHit =
                !customLyricsRaw && !userHintTitle
                    ? await identifySongFromAudio(wavAudioPath, audioDuration).catch(() => null)
                    : null;
            if (shazamHit) {
                songMeta = {
                    title: userHintTitle || shazamHit.title || songMeta.title,
                    artist: userHintArtist || shazamHit.artist || songMeta.artist,
                    cover: shazamHit.cover || '',
                    shazamUrl: shazamHit.shazamUrl || '',
                    clipOffsetSec: userHintTitle ? 0 : shazamHit.clipOffsetSec,
                    timeskew: shazamHit.timeskew || 0,
                    tempoRatio: shazamHit.tempoRatio || 1.0,
                    shazamLyrics: shazamHit.shazamLyrics || ''
                };
            }

            const detectSources = [];
            if (songMeta.shazamUrl) {
                detectSources.push({
                    __typename: 'GenAIStepWebLinkSource',
                    url: songMeta.shazamUrl,
                    title: `${songMeta.title || 'Track'} — Shazam`,
                    favicon_url: 'https://www.shazam.com/favicon.ico'
                });
            }
            const detectArtifacts = [];
            if (songMeta.cover) {
                detectArtifacts.push({
                    __typename: 'GenAIImagePrimitive',
                    asset_query_status: 'FETCHED',
                    preview_image: { url: songMeta.cover, mime_type: 'image/jpeg', width: 400, height: 400 },
                    full_image: { url: songMeta.cover, mime_type: 'image/jpeg', width: 400, height: 400 },
                    source: { source_type: 'IMAGE_GEN', source_display_name: `${songMeta.title || 'cover'}.jpg` }
                });
            }

            await steps.pushStep(
                {
                    header: 'Mencari & Sinkronisasi Lirik',
                    body: songMeta.title
                        ? `Lagu terdeteksi: ${songMeta.title}${songMeta.artist ? ' — ' + songMeta.artist : ''}. Mengambil lirik tersinkronisasi...`
                        : 'Mengambil lirik / menyelaraskan ketukan audio...',
                    sources: detectSources,
                    artifacts: detectArtifacts
                },
                'Mencari lirik...'
            );

            let timedLyrics = [];
            let lyricsSource = 'custom';

            if (customLyricsRaw) {
                const parsedCustom = parseSyncedLrc(customLyricsRaw);
                if (parsedCustom.length) {
                    timedLyrics = buildTimedLinesFromSynced(parsedCustom, audioDuration, 0, 0, 1.0);
                } else {
                    const env = await detectVocalEnvelope(wavAudioPath, audioDuration);
                    timedLyrics = distributePlainLyricsToAudio(customLyricsRaw, audioDuration, env);
                }
            } else if (songMeta.title) {
                const lrcData = await fetchLrclib(songMeta.title, songMeta.artist);
                if (lrcData?.syncedLyrics) {
                    const parsed = parseSyncedLrc(lrcData.syncedLyrics);
                    if (parsed.length) {
                        timedLyrics = buildTimedLinesFromSynced(
                            parsed,
                            audioDuration,
                            songMeta.clipOffsetSec,
                            songMeta.timeskew,
                            songMeta.tempoRatio
                        );
                        lyricsSource = 'lrclib-synced';
                    }
                }
                const plainFallback =
                    lrcData?.plainLyrics ||
                    songMeta.shazamLyrics ||
                    (lrcData?.syncedLyrics
                        ? lrcData.syncedLyrics.replace(/\[\d{1,3}:\d{2}(?:[.:]\d{1,3})?\]/g, '')
                        : '');
                if (!timedLyrics.length && plainFallback.trim()) {
                    const env = await detectVocalEnvelope(wavAudioPath, audioDuration);
                    timedLyrics = distributePlainLyricsToAudio(
                        plainFallback,
                        audioDuration,
                        env,
                        songMeta.clipOffsetSec,
                        lrcData?.fullDuration || 0
                    );
                    lyricsSource = 'plain-aligned';
                }
                if (!timedLyrics.length) {
                    const ovh = await fetchLyricsOvh(songMeta.title, songMeta.artist);
                    if (ovh) {
                        const env = await detectVocalEnvelope(wavAudioPath, audioDuration);
                        timedLyrics = distributePlainLyricsToAudio(ovh, audioDuration, env, songMeta.clipOffsetSec, 0);
                        lyricsSource = 'lyrics-ovh';
                    }
                }
                let extraSourceUrl = '';
                if (!timedLyrics.length) {
                    const gen = await fetchGeniusLyrics(songMeta.title, songMeta.artist);
                    if (gen?.lyrics) {
                        const env = await detectVocalEnvelope(wavAudioPath, audioDuration);
                        timedLyrics = distributePlainLyricsToAudio(gen.lyrics, audioDuration, env, songMeta.clipOffsetSec, 0);
                        lyricsSource = 'genius';
                        extraSourceUrl = gen.url;
                        if (gen.title) songMeta.title = gen.title;
                        if (gen.artist && !userHintArtist) songMeta.artist = gen.artist;
                    }
                }
                if (!timedLyrics.length) {
                    const yt = await fetchYoutubeLyrics(songMeta.title, songMeta.artist);
                    if (yt?.lyrics) {
                        const env = await detectVocalEnvelope(wavAudioPath, audioDuration);
                        timedLyrics = distributePlainLyricsToAudio(yt.lyrics, audioDuration, env, songMeta.clipOffsetSec, 0);
                        lyricsSource = 'youtube-lyrics';
                        extraSourceUrl = yt.url;
                    }
                }
                if (lrcData?.trackName) songMeta.title = lrcData.trackName;
                if (lrcData?.artistName) songMeta.artist = lrcData.artistName;
                songMeta.extraSourceUrl = extraSourceUrl;
            }

            if (!timedLyrics.length) {
                await steps.finish('Lirik lagu tidak ditemukan otomatis', {
                    header: 'Lirik Tidak Ditemukan',
                    body: 'Audio ini kemungkinan remix/DJ/indie yang belum ada di database sidik jari atau lirik otomatis.'
                });
                await m.react('❌').catch(() => {});
                return await m.reply(
                    formatMessCard('ʟɪʀɪᴋ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ', [
                        ['ɪɴғᴏ', `*${toSmallCaps('audio remix / dj / lokal ini belum tersedia di database lirik otomatis.')}*`],
                        ['ᴊᴜᴅᴜʟ', `\`${usedPrefix || '.'}${command} tema ${styleNum} Judul Lagu\``],
                        ['ᴀʀᴛɪs', `\`${usedPrefix || '.'}${command} tema ${styleNum} Judul - Artis\``],
                        ['ᴄᴜsᴛᴏᴍ', `\`${usedPrefix || '.'}${command} tema ${styleNum} Judul | baris1\\nbaris2\``]
                    ])
                );
            }

            const lyricsSources = [];
            if (lyricsSource === 'lrclib-synced' || lyricsSource === 'plain-aligned') {
                lyricsSources.push({
                    __typename: 'GenAIStepWebLinkSource',
                    url: `https://lrclib.net/search/${encodeURIComponent(`${songMeta.title} ${songMeta.artist}`.trim())}`,
                    title: 'LRCLIB — Synced Lyrics',
                    favicon_url: 'https://lrclib.net/favicon.ico'
                });
            } else if (lyricsSource === 'lyrics-ovh') {
                lyricsSources.push({
                    __typename: 'GenAIStepWebLinkSource',
                    url: 'https://lyrics.ovh',
                    title: 'Lyrics.ovh',
                    favicon_url: 'https://lyrics.ovh/favicon.ico'
                });
            } else if (lyricsSource === 'genius' && songMeta.extraSourceUrl) {
                lyricsSources.push({
                    __typename: 'GenAIStepWebLinkSource',
                    url: songMeta.extraSourceUrl,
                    title: 'Genius Lyrics',
                    favicon_url: 'https://genius.com/favicon.ico'
                });
            } else if (lyricsSource === 'youtube-lyrics' && songMeta.extraSourceUrl) {
                lyricsSources.push({
                    __typename: 'GenAIStepWebLinkSource',
                    url: songMeta.extraSourceUrl,
                    title: 'YouTube Lyrics',
                    favicon_url: 'https://www.youtube.com/favicon.ico'
                });
            }

            await steps.pushStep(
                {
                    header: 'Merender Video Lirik',
                    body: `Lirik siap (${timedLyrics.length} baris • ${lyricsSource}). Merender Style ${styleNum} (${styleInfo.short}) 720x1280 @ 24fps...`,
                    sources: lyricsSources
                },
                `Merender Style ${styleNum}...`
            );

            await renderCodeLyricsVideo({
                audioPath: wavAudioPath,
                outputPath: outMp4Path,
                durationSec: audioDuration,
                songMeta,
                timedLyrics,
                styleNum
            });

            const videoBuf = await readFile(outMp4Path);
            if (!videoBuf || videoBuf.length < 2048) {
                throw new Error('Output video kosong setelah render.');
            }

            const caption = formatMessCard('ᴄᴏᴅᴇ ʟʏʀɪᴄs ᴠɪᴅᴇᴏ', [
                ['ᴛᴇᴍᴀ', `*${styleInfo.short} (${toSmallCaps(styleInfo.name)})*`],
                ['ᴊᴜᴅᴜʟ', `*${songMeta.title || '-'}*`],
                ['ᴀʀᴛɪs', `*${songMeta.artist || '-'}*`],
                ['ᴅᴜʀᴀsɪ', `*${Math.round(audioDuration)} ${toSmallCaps('detik')}*`],
                ['ʟɪʀɪᴋ', `*${timedLyrics.length} ${toSmallCaps('baris')} (${lyricsSource})*`]
            ]);

            await sock.sendMessage(
                m.chat,
                {
                    video: videoBuf,
                    mimetype: 'video/mp4',
                    fileName: `${toCamel(songMeta.title || 'lirik')}.mp4`,
                    caption
                },
                { quoted: m }
            );
            await steps.finish(
                `${songMeta.title || 'Audio Lyrics'} — ${songMeta.artist || 'Unknown'}`,
                {
                    header: 'Selesai',
                    body: `Video lirik (${Math.round(audioDuration)} detik, ${timedLyrics.length} baris) berhasil dikirim.`
                }
            );
            await m.react('✅');
        } catch (err) {
            console.error('[LIRIKLAGU ERROR]', err);
            await steps.finish(`Gagal: ${err?.message || err}`, {
                header: 'Gagal',
                body: String(err?.message || err)
            });
            await m.react('❌').catch(() => {});
            await m.reply(
                formatMessCard('ᴛᴇʀᴊᴀᴅɪ ᴋᴇsᴀʟᴀʜᴀɴ', [
                    ['ɪɴғᴏ', `*${toSmallCaps('gagal membuat video lirik.')}*`],
                    ['ᴅᴇᴛᴀɪʟ', `*_${err?.message || err}_*`]
                ])
            );
        } finally {
            globalThis.__tolirikActiveJobs.delete(senderKey);
            await Promise.all([
                unlink(rawMediaPath).catch(() => {}),
                unlink(wavAudioPath).catch(() => {}),
                unlink(outMp4Path).catch(() => {})
            ]);
        }
    }

    async function handler(m, { sock, text, usedPrefix, command }) {
        cleanupTolirikStores();

        const msgId = m.key?.id || m.id || '';
        if (msgId) {
            if (globalThis.__tolirikSeenMsgIds.has(msgId)) return false;
            globalThis.__tolirikSeenMsgIds.set(msgId, Date.now());
        }

        const rawInput = String(text || '').trim();
        const p = usedPrefix || '.';

        const pickMatch = rawInput.match(/^__pick\s+([123])\s+([a-zA-Z0-9_-]+)$/i);
        if (pickMatch) {
            const pickedStyle = Number(pickMatch[1]);
            const token = pickMatch[2];
            const job = globalThis.__tolirikPending.get(token);
            if (!job) {
                return m.reply(
                    formatMessCard('sᴇsɪ ᴋᴇᴅᴀʟᴜᴡᴀʀsᴀ', [
                        ['ɪɴғᴏ', `*${toSmallCaps('sesi pemilihan style sudah kedaluwarsa atau sedang diproses.')}*`],
                        ['sᴛᴀᴛᴜs', `*_${toSmallCaps(`reply ulang audio dengan ${p}${command}`)}_*`]
                    ])
                );
            }
            globalThis.__tolirikPending.delete(token);
            globalThis.__tolirikUserPending.delete(`${job.chatJid}|${job.senderBare}`);
            return await processTolirikRender({
                m,
                sock,
                mediaBuf: job.buffer,
                styleNum: pickedStyle,
                cleanText: job.cleanText,
                usedPrefix: job.prefix || p,
                command: job.command || command
            });
        }

        const setStyleMatch = rawInput.match(/^(?:setstyle|settema)\s+([123])$/i);
        if (setStyleMatch) {
            const picked = Number(setStyleMatch[1]);
            await setUserDefaultStyle(m.sender, picked);
            return m.reply(
                formatMessCard('ᴛᴇᴍᴀ ᴛᴇʀsɪᴍᴘᴀɴ', [
                    ['ɪɴғᴏ', `*${toSmallCaps(`tema default .${command} diubah ke tema ${picked} — ${STYLE_META[picked].name}`)}*`],
                    ['sᴛᴀᴛᴜs', `*_${toSmallCaps(`reply audio/video dengan ${p}${command} untuk memilih tema.`)}_*`]
                ])
            );
        }

        const q = m.quoted ? m.quoted : m;
        const mime = (q.msg || q).mimetype || q.mimetype || q.mediaType || '';
        const mtype = String(q.mtype || q.type || '');
        const isAudio = /audio/i.test(mime) || /audioMessage|ptt/i.test(mtype);
        const isVideo = /video/i.test(mime) || /videoMessage|ptvMessage/i.test(mtype);

        if (!isAudio && !isVideo) {
            const curStyle = getUserDefaultStyle(m.sender);
            return m.reply(
                formatMessCard('ᴄᴏᴅᴇ ʟʏʀɪᴄs ᴠɪᴅᴇᴏ', [
                    ['ɪɴғᴏ', `*${toSmallCaps('reply audio / mp3 / vn / video dengan perintah berikut:')}*`],
                    ['ᴘɪʟɪʜ ᴛᴇᴍᴀ', `\`${p}${command}\``],
                    ['ʟᴀɴɢsᴜɴɢ', `\`${p}${command} tema 1\` / \`2\` / \`3\``],
                    ['ᴊᴜᴅᴜʟ ᴍᴀɴᴜᴀʟ', `\`${p}${command} tema 2 Judul - Artis\``],
                    ['ʟɪʀɪᴋ ᴄᴜsᴛᴏᴍ', `\`${p}${command} tema 3 Judul | baris1\\nbaris2\``],
                    ['sᴇᴛ ᴛᴇᴍᴀ', `\`${p}${command} settema 2\` *(saat ini: Tema ${curStyle})*`],
                    ['ᴛᴇᴍᴀ 1', `*${toSmallCaps(STYLE_META[1].name)}*`],
                    ['ᴛᴇᴍᴀ 2', `*${toSmallCaps(STYLE_META[2].name)}*`],
                    ['ᴛᴇᴍᴀ 3', `*${toSmallCaps(STYLE_META[3].name)}*`]
                ])
            );
        }

        const mediaBuf = typeof q.download === 'function' ? await q.download().catch(() => null) : null;
        if (!mediaBuf || !Buffer.isBuffer(mediaBuf) || mediaBuf.length < 1024) {
            await m.react('❌');
            return m.reply(
                formatMessCard('ᴛᴇʀᴊᴀᴅɪ ᴋᴇsᴀʟᴀʜᴀɴ', [
                    ['ɪɴғᴏ', `*${toSmallCaps('gagal mengunduh media.')}*`],
                    ['sᴛᴀᴛᴜs', `*_${toSmallCaps('pastikan me-reply audio/mp3/vn/video yang valid.')}_*`]
                ])
            );
        }

        const savedStyle = getUserDefaultStyle(m.sender);

        if (!hasExplicitStyle(rawInput)) {
            const token = randomUUID().slice(0, 8);
            const senderBare = String(m.sender || '').split('@')[0].split(':')[0];
            const job = {
                buffer: mediaBuf,
                cleanText: rawInput,
                chatJid: m.chat,
                senderBare,
                prefix: p,
                command,
                createdAt: Date.now()
            };
            globalThis.__tolirikPending.set(token, job);
            globalThis.__tolirikUserPending.set(`${m.chat}|${senderBare}`, { token, createdAt: Date.now() });

            const promptText = formatMessCard('ᴘɪʟɪʜ ᴛᴇᴍᴀ ᴠɪᴅᴇᴏ', [
                ['ᴛᴇᴍᴀ 1', `*${toSmallCaps(STYLE_META[1].name)}*`],
                ['ᴛᴇᴍᴀ 2', `*${toSmallCaps(STYLE_META[2].name)}*`],
                ['ᴛᴇᴍᴀ 3', `*${toSmallCaps(STYLE_META[3].name)}*`],
                ['ɪɴғᴏ', `*_${toSmallCaps('pilih tombol di bawah atau balas 1, 2, 3')}_*`]
            ]);

            if (baileysProto && generateWAMessageFromContentFn && typeof sock?.relayMessage === 'function') {
                try {
                    const buttons = [1, 2, 3].map((num) => ({
                        name: 'quick_reply',
                        buttonParamsJson: JSON.stringify({
                            display_text: `Tema ${num}`,
                            id: `${p}${command} __pick ${num} ${token}`
                        })
                    }));
                    const interactiveMsg = await generateWAMessageFromContentFn(
                        m.chat,
                        {
                            messageContextInfo: {
                                deviceListMetadata: {},
                                deviceListMetadataVersion: 2,
                                messageSecret: randomBytes(32)
                            },
                            interactiveMessage: baileysProto.Message.InteractiveMessage.create({
                                header: baileysProto.Message.InteractiveMessage.Header.create({
                                    hasMediaAttachment: false
                                }),
                                body: baileysProto.Message.InteractiveMessage.Body.create({
                                    text: promptText
                                }),
                                footer: baileysProto.Message.InteractiveMessage.Footer.create({
                                    text: `${global.botname || 'Haimiya AI'} • ${toSmallCaps(`sesi ${token}`)}`
                                }),
                                nativeFlowMessage: baileysProto.Message.InteractiveMessage.NativeFlowMessage.create({
                                    buttons,
                                    messageParamsJson: '{}'
                                }),
                                contextInfo: {
                                    mentionedJid: m.sender ? [m.sender] : []
                                }
                            })
                        },
                        {
                            userJid: sock?.user?.id || m.sender,
                            quoted: m?.fakeObj || m
                        }
                    );
                    await sock.relayMessage(m.chat, interactiveMsg.message, {
                        messageId: interactiveMsg.key.id,
                        additionalNodes: [
                            {
                                tag: 'biz',
                                attrs: {},
                                content: [
                                    {
                                        tag: 'interactive',
                                        attrs: { type: 'native_flow', v: '1' },
                                        content: [
                                            {
                                                tag: 'native_flow',
                                                attrs: { v: '9', name: 'mixed' }
                                            }
                                        ]
                                    }
                                ]
                            }
                        ]
                    });
                    return;
                } catch (btnErr) {
                    console.error('[TOLIRIK BUTTON ERROR]', btnErr);
                }
            }
            return m.reply(promptText);
        }

        const { styleNum, cleanText } = parseStyleAndText(rawInput, savedStyle);
        return await processTolirikRender({
            m,
            sock,
            mediaBuf,
            styleNum,
            cleanText,
            usedPrefix: p,
            command
        });
    }

    handler.before = async (m, extra = {}) => {
        if (!m || m.fromMe || m.isBaileys) return false;
        const body = String(m.text || m.body || '').trim();
        const themeReplyMatch = body.match(/^(?:tema|style)?\s*([123])$/i);
        if (!themeReplyMatch) return false;

        cleanupTolirikStores();
        const senderBare = String(m.sender || '').split('@')[0].split(':')[0];
        const pendingRef = globalThis.__tolirikUserPending.get(`${m.chat}|${senderBare}`);
        if (!pendingRef) return false;

        const job = globalThis.__tolirikPending.get(pendingRef.token);
        if (!job) {
            globalThis.__tolirikUserPending.delete(`${m.chat}|${senderBare}`);
            return false;
        }

        globalThis.__tolirikPending.delete(pendingRef.token);
        globalThis.__tolirikUserPending.delete(`${m.chat}|${senderBare}`);

        const sock = extra?.sock || extra?.conn || global.mainSock;
        await processTolirikRender({
            m,
            sock,
            mediaBuf: job.buffer,
            styleNum: Number(themeReplyMatch[1]),
            cleanText: job.cleanText,
            usedPrefix: job.prefix || '.',
            command: job.command || 'tolirik'
        });
        return true;
    };

    handler.help = ['liriklagu (reply audio)', 'tolirik (reply audio)'];
    handler.tags = ['tools'];
    handler.command = ['liriklagu', 'tolirik'];
    handler.limit = true;

    const __plugin = wrapClassic(handler);
    __plugin.before = handler.before;
    return __plugin;
})();

_liriklagu.tags = ['tools'];
export default oneCommand(_liriklagu, 'liriklagu');

// hook balasan tema (1/2/3) — dipanggil handler.js lewat plugins/maker/canvas.js
export const before = _liriklagu.before
