/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : 𝘾𝙍𝙀𝘼𝙏𝙊𝙍 : @rnzdzy_
 * © : 𝙒𝙃𝘼𝙏𝙎𝘼𝙋𝙋 : wa.me/6283165835004
 * © : 𝘾𝙃𝘼𝙉𝙉𝙀𝙇 : https://whatsapp.com/channel/0029Vb91zWW2UPBL81ZqwJ39
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

// Renderer .toplayvid — diport dari Haimiya AI MD (plugins/rzx-media/toplayvid.js)
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname

import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import _m68 from 'child_process'
const { spawn, execFile } = _m68
import _m69 from './hm/ffm.js'
const { resolveBin } = _m69
// modul native dimuat saat dipakai, supaya error install terbaca jelas di chat
let createCanvas, loadImage, GlobalFonts, sharp
function loadDeps() {
  if (!createCanvas) ({ createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas'))
  if (!sharp) sharp = require('sharp')
}

const WIDTH = 720;
const HEIGHT = 1280;
const FPS = 30;
const DEFAULT_DURATION = 15;
const MIN_DURATION = 3;
const MAX_DURATION = 120;
const SESSION_TTL_MS = 5 * 60 * 1000;

const CARD_X = 81;
const CARD_Y = 144;
const CARD_W = 558;
const CARD_H = 998;
const CARD_R = 68;

const COVER_X = 123;
const COVER_Y = 186;
const COVER_SIZE = 474;
const COVER_R = 24;

const TEXT_X = 123;
const TEXT_VIEW_W = 408;
const TITLE_Y = 716;
const ARTIST_Y = 751;

const EQ_X = 554;
const EQ_CENTER_Y = 726;
const EQ_BARS = 6;
const EQ_BAR_W = 4;
const EQ_BAR_GAP = 4;

const PROG_X = 123;
const PROG_Y = 795;
const PROG_W = 474;
const PROG_H = 10;

let fontsLoaded = false;

function ensureFonts() {
    if (fontsLoaded) return;
    const fontRoot = path.join(__dirname, '..', 'assets', 'fonts');
    const regList = [
        ['SFPRODISPLAYSEMIBOLD.ttf', 'ToPlaySemibold'],
        ['SFPRODISPLAYREGULAR.OTF', 'ToPlayRegular'],
        ['Inter-Bold.ttf', 'ToPlayBold'],
        ['Inter-SemiBold.ttf', 'ToPlaySemiboldAlt'],
        ['Inter-Medium.ttf', 'ToPlayMedium'],
        ['Inter-Regular.ttf', 'ToPlayRegularAlt']
    ];
    for (const [file, family] of regList) {
        const full = path.join(fontRoot, file);
        if (fs.existsSync(full)) {
            try {
                GlobalFonts.registerFromPath(full, family);
            } catch (_) {}
        }
    }
    fontsLoaded = true;
}

function probeDurationSec(filePath) {
    return new Promise((resolve, reject) => {
        const ffprobeBin = resolveBin('ffprobe');
        execFile(
            ffprobeBin,
            [
                '-v', 'error',
                '-show_entries', 'format=duration:stream=duration,codec_type',
                '-of', 'json',
                filePath
            ],
            { timeout: 20000, maxBuffer: 2 * 1024 * 1024 },
            (err, stdout) => {
                if (err) return reject(new Error(`Gagal membaca durasi audio: ${err.message}`));
                try {
                    const parsed = JSON.parse(stdout || '{}');
                    const audioStream = (parsed.streams || []).find((s) => s.codec_type === 'audio');
                    const rawDur = Number(audioStream?.duration || parsed.format?.duration || 0);
                    if (!Number.isFinite(rawDur) || rawDur <= 0) {
                        return reject(new Error('Audio tidak memiliki durasi yang valid'));
                    }
                    resolve(rawDur);
                } catch (e) {
                    reject(new Error(`Gagal parse metadata audio: ${e.message}`));
                }
            }
        );
    });
}

function extractAudioEnvelope(audioPath, totalFrames) {
    return new Promise((resolve) => {
        const ffmpegBin = resolveBin('ffmpeg');
        const sampleRate = 8000;
        const ff = spawn(
            ffmpegBin,
            [
                '-v', 'error',
                '-i', audioPath,
                '-vn',
                '-ac', '1',
                '-ar', String(sampleRate),
                '-f', 's16le',
                'pipe:1'
            ],
            { stdio: ['ignore', 'pipe', 'ignore'] }
        );
        const chunks = [];
        ff.stdout.on('data', (c) => chunks.push(c));
        ff.on('error', () => resolve(null));
        ff.on('close', (code) => {
            if (code !== 0 || !chunks.length) return resolve(null);
            try {
                const pcm = Buffer.concat(chunks);
                const totalSamples = Math.floor(pcm.length / 2);
                const samplesPerFrame = Math.max(1, Math.floor(sampleRate / FPS));
                const levels = new Float32Array(totalFrames);
                let maxRms = 1e-6;
                for (let f = 0; f < totalFrames; f++) {
                    const start = f * samplesPerFrame;
                    if (start >= totalSamples) {
                        levels[f] = 0;
                        continue;
                    }
                    const end = Math.min(totalSamples, start + samplesPerFrame);
                    let sumSq = 0;
                    const count = end - start;
                    for (let i = start; i < end; i++) {
                        const v = pcm.readInt16LE(i * 2) / 32768;
                        sumSq += v * v;
                    }
                    const rms = Math.sqrt(sumSq / Math.max(1, count));
                    levels[f] = rms;
                    if (rms > maxRms) maxRms = rms;
                }
                for (let f = 0; f < totalFrames; f++) {
                    levels[f] = Math.min(1, Math.pow(levels[f] / maxRms, 0.72));
                }
                resolve(levels);
            } catch (_) {
                resolve(null);
            }
        });
    });
}

function roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
}

function drawRoundedTriangle(ctx, x1, y1, x2, y2, x3, y3, radius) {
    const pts = [
        { x: x1, y: y1 },
        { x: x2, y: y2 },
        { x: x3, y: y3 }
    ];
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
        const prev = pts[(i + 2) % 3];
        const curr = pts[i];
        const next = pts[(i + 1) % 3];
        const v1x = prev.x - curr.x;
        const v1y = prev.y - curr.y;
        const v2x = next.x - curr.x;
        const v2y = next.y - curr.y;
        const len1 = Math.hypot(v1x, v1y) || 1;
        const len2 = Math.hypot(v2x, v2y) || 1;
        const r = Math.min(radius, len1 / 3, len2 / 3);
        const sx = curr.x + (v1x / len1) * r;
        const sy = curr.y + (v1y / len1) * r;
        const ex = curr.x + (v2x / len2) * r;
        const ey = curr.y + (v2y / len2) * r;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
        ctx.quadraticCurveTo(curr.x, curr.y, ex, ey);
    }
    ctx.closePath();
    ctx.fill();
}

function drawRewindIcon(ctx, cx, cy, color) {
    ctx.save();
    ctx.fillStyle = color;
    const w = 32;
    const h = 21;
    drawRoundedTriangle(ctx, cx - w, cy, cx - 2, cy - h, cx - 2, cy + h, 5);
    drawRoundedTriangle(ctx, cx - 4, cy, cx + w - 4, cy - h, cx + w - 4, cy + h, 5);
    ctx.restore();
}

function drawForwardIcon(ctx, cx, cy, color) {
    ctx.save();
    ctx.fillStyle = color;
    const w = 32;
    const h = 21;
    drawRoundedTriangle(ctx, cx + w, cy, cx + 2, cy - h, cx + 2, cy + h, 5);
    drawRoundedTriangle(ctx, cx + 4, cy, cx - w + 4, cy - h, cx - w + 4, cy + h, 5);
    ctx.restore();
}

function drawPauseIcon(ctx, cx, cy, color) {
    ctx.save();
    ctx.fillStyle = color;
    const barW = 18;
    const barH = 60;
    const gap = 14;
    roundRectPath(ctx, cx - gap / 2 - barW, cy - barH / 2, barW, barH, 5);
    ctx.fill();
    roundRectPath(ctx, cx + gap / 2, cy - barH / 2, barW, barH, 5);
    ctx.fill();
    ctx.restore();
}

function drawSpeakerLow(ctx, cx, cy, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy - 5);
    ctx.lineTo(cx - 2, cy - 5);
    ctx.lineTo(cx + 5, cy - 11);
    ctx.lineTo(cx + 6, cy - 11);
    ctx.lineTo(cx + 6, cy + 11);
    ctx.lineTo(cx + 5, cy + 11);
    ctx.lineTo(cx - 2, cy + 5);
    ctx.lineTo(cx - 7, cy + 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawSpeakerHigh(ctx, cx, cy, color) {
    ctx.save();
    drawSpeakerLow(ctx, cx - 6, cy, color);
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx + 1, cy, 6.5, -0.65, 0.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 1, cy, 11.5, -0.75, 0.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 1, cy, 16.5, -0.82, 0.82);
    ctx.stroke();
    ctx.restore();
}

function drawHeadphoneIcon(ctx, cx, cy, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 12.5, Math.PI, 0, false);
    ctx.stroke();
    roundRectPath(ctx, cx - 15.5, cy + 1, 6, 12, 3);
    ctx.fill();
    roundRectPath(ctx, cx + 9.5, cy + 1, 6, 12, 3);
    ctx.fill();
    ctx.restore();
}

function formatDotTime(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}.${String(secs).padStart(2, '0')}`;
}

function createGrainPatternCanvas() {
    const size = 180;
    const c = createCanvas(size, size);
    const gctx = c.getContext('2d');
    const imgData = gctx.createImageData(size, size);
    const d = imgData.data;
    let seed = 0x51a7c3d9;
    for (let i = 0; i < d.length; i += 4) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const v = (seed >>> 24) & 0xff;
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = 15;
    }
    gctx.putImageData(imgData, 0, 0);
    return c;
}

async function buildBaseCanvas(imageBuffer, deviceLabel) {
    ensureFonts();

    const [bgBuf, cardGlowBuf, coverBuf] = await Promise.all([
        sharp(imageBuffer)
            .rotate()
            .resize(WIDTH, HEIGHT, { fit: 'cover', position: 'centre' })
            .blur(46)
            .modulate({ brightness: 0.44, saturation: 0.85 })
            .png()
            .toBuffer(),
        sharp(imageBuffer)
            .rotate()
            .resize(CARD_W, CARD_H, { fit: 'cover', position: 'centre' })
            .blur(55)
            .modulate({ brightness: 0.32, saturation: 0.95 })
            .png()
            .toBuffer(),
        sharp(imageBuffer)
            .rotate()
            .resize(COVER_SIZE, COVER_SIZE, { fit: 'cover', position: 'centre' })
            .png()
            .toBuffer()
    ]);

    const [bgImg, cardGlowImg, coverImg] = await Promise.all([
        loadImage(bgBuf),
        loadImage(cardGlowBuf),
        loadImage(coverBuf)
    ]);

    const base = createCanvas(WIDTH, HEIGHT);
    const ctx = base.getContext('2d');

    ctx.drawImage(bgImg, 0, 0, WIDTH, HEIGHT);

    const bgVignette = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    bgVignette.addColorStop(0, 'rgba(18, 19, 24, 0.32)');
    bgVignette.addColorStop(0.5, 'rgba(14, 15, 19, 0.40)');
    bgVignette.addColorStop(1, 'rgba(10, 11, 15, 0.46)');
    ctx.fillStyle = bgVignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.save();
    roundRectPath(ctx, CARD_X, CARD_Y, CARD_W, CARD_H, CARD_R);
    ctx.clip();

    ctx.drawImage(cardGlowImg, CARD_X, CARD_Y, CARD_W, CARD_H);

    const cardOverlay = ctx.createLinearGradient(0, CARD_Y, 0, CARD_Y + CARD_H);
    cardOverlay.addColorStop(0, 'rgba(12, 12, 16, 0.72)');
    cardOverlay.addColorStop(0.55, 'rgba(12, 12, 16, 0.70)');
    cardOverlay.addColorStop(0.75, 'rgba(10, 10, 14, 0.86)');
    cardOverlay.addColorStop(1, 'rgba(8, 8, 12, 0.92)');
    ctx.fillStyle = cardOverlay;
    ctx.fillRect(CARD_X, CARD_Y, CARD_W, CARD_H);
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, CARD_X, CARD_Y, CARD_W, CARD_H, CARD_R);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    roundRectPath(ctx, COVER_X, COVER_Y, COVER_SIZE, COVER_SIZE, COVER_R);
    ctx.fillStyle = '#111';
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, COVER_X, COVER_Y, COVER_SIZE, COVER_SIZE, COVER_R);
    ctx.clip();
    ctx.drawImage(coverImg, COVER_X, COVER_Y, COVER_SIZE, COVER_SIZE);
    ctx.restore();

    drawRewindIcon(ctx, 224, 905, 'rgba(255, 255, 255, 0.40)');
    drawPauseIcon(ctx, 360, 905, '#FFFFFF');
    drawForwardIcon(ctx, 496, 905, 'rgba(255, 255, 255, 0.40)');

    drawSpeakerLow(ctx, 134, 1004, 'rgba(255, 255, 255, 0.40)');
    roundRectPath(ctx, 170, 999, 366, 10, 5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fill();
    roundRectPath(ctx, 170, 999, 116, 10, 5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.fill();
    drawSpeakerHigh(ctx, 570, 1004, 'rgba(255, 255, 255, 0.40)');

    const labelText = String(deviceLabel || 'iPhone').trim().slice(0, 22) || 'iPhone';
    ctx.font = '600 20px ToPlaySemibold, ToPlayMedium, ToPlayRegular, sans-serif';
    const labelW = ctx.measureText(labelText).width;
    const pillW = Math.max(154, Math.min(340, Math.ceil(labelW + 84)));
    const pillH = 52;
    const pillX = Math.round((WIDTH - pillW) / 2);
    const pillY = 1048;

    roundRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
    ctx.fill();

    const contentTotalW = 30 + 10 + labelW;
    const contentStartX = pillX + (pillW - contentTotalW) / 2;
    drawHeadphoneIcon(ctx, contentStartX + 15, pillY + pillH / 2 - 2, '#FFFFFF');
    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(labelText, contentStartX + 40, pillY + pillH / 2 + 1);

    const grain = createGrainPatternCanvas();
    const pattern = ctx.createPattern(grain, 'repeat');
    if (pattern) {
        ctx.save();
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.restore();
    }

    return base;
}

function drawMarqueeLine(mainCtx, stripCanvas, text, fontStr, fillStyle, x, baselineY, viewW, tSec, speedPx = 54, pauseSec = 1.1) {
    const sctx = stripCanvas.getContext('2d');
    const stripH = stripCanvas.height;
    sctx.clearRect(0, 0, viewW, stripH);
    sctx.font = fontStr;
    sctx.fillStyle = fillStyle;
    sctx.textBaseline = 'alphabetic';
    sctx.textAlign = 'left';

    const textW = sctx.measureText(text).width;
    const textDrawY = Math.round(stripH * 0.72);

    if (textW <= viewW - 2) {
        sctx.fillText(text, 0, textDrawY);
        mainCtx.drawImage(stripCanvas, x, baselineY - textDrawY);
        return;
    }

    const gap = 64;
    const cycleW = textW + gap;
    const moveT = Math.max(0, tSec - pauseSec);
    const offset = (moveT * speedPx) % cycleW;

    sctx.fillText(text, -offset, textDrawY);
    sctx.fillText(text, cycleW - offset, textDrawY);

    sctx.save();
    sctx.globalCompositeOperation = 'destination-in';
    const mask = sctx.createLinearGradient(0, 0, viewW, 0);
    if (offset > 2) {
        mask.addColorStop(0, 'rgba(0,0,0,0)');
        mask.addColorStop(0.055, 'rgba(0,0,0,1)');
    } else {
        mask.addColorStop(0, 'rgba(0,0,0,1)');
    }
    mask.addColorStop(0.92, 'rgba(0,0,0,1)');
    mask.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = mask;
    sctx.fillRect(0, 0, viewW, stripH);
    sctx.restore();

    mainCtx.drawImage(stripCanvas, x, baselineY - textDrawY);
}

function drawEqualizer(ctx, tSec, audioEnergy = null) {
    const ramp = audioEnergy !== null ? 1 : Math.min(1, Math.max(0, (tSec - 0.35) / 0.65));
    const freqs = [4.1, 6.3, 5.2, 7.1, 4.8, 6.0];
    const phases = [0.2, 1.4, 2.7, 0.9, 3.6, 5.0];
    const weights = [0.58, 0.85, 1.0, 0.96, 0.82, 0.56];

    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    for (let i = 0; i < EQ_BARS; i++) {
        const wave =
            0.5 +
            0.32 * Math.sin(tSec * freqs[i] + phases[i]) +
            0.18 * Math.sin(tSec * (freqs[i] * 1.73) + phases[i] * 2.1);
        const mod = Math.max(0.15, Math.min(1, wave));
        const level = audioEnergy !== null ? Math.min(1, audioEnergy * (0.45 + 0.75 * mod)) : mod * ramp;
        const maxH = 34 * weights[i];
        const minH = 4;
        const barH = minH + (maxH - minH) * level;
        const bx = EQ_X + i * (EQ_BAR_W + EQ_BAR_GAP);
        const by = EQ_CENTER_Y - barH / 2;
        roundRectPath(ctx, bx, by, EQ_BAR_W, barH, EQ_BAR_W / 2);
        ctx.fill();
    }
    ctx.restore();
}

function drawProgressAndTimes(ctx, tSec, totalDuration) {
    const progress = Math.max(0, Math.min(1, tSec / totalDuration));

    roundRectPath(ctx, PROG_X, PROG_Y, PROG_W, PROG_H, PROG_H / 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fill();

    const fillW = Math.max(PROG_H, progress * PROG_W);
    roundRectPath(ctx, PROG_X, PROG_Y, fillW, PROG_H, PROG_H / 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.fill();

    const elapsedStr = formatDotTime(Math.min(totalDuration, tSec));
    const remainStr = `−${formatDotTime(Math.max(0, Math.ceil(totalDuration - tSec)))}`;

    ctx.save();
    ctx.font = '500 18px ToPlayMedium, ToPlayRegular, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillText(elapsedStr, PROG_X, PROG_Y + 38);
    ctx.textAlign = 'right';
    ctx.fillText(remainStr, PROG_X + PROG_W, PROG_Y + 38);
    ctx.restore();
}

async function renderToPlayVid({ imageBuffer, audioPath = null, title, artist, durationSec = DEFAULT_DURATION, deviceLabel = 'iPhone' }) {
    loadDeps();
    const startedAt = Date.now();
    let effectiveDuration = Number(durationSec) || DEFAULT_DURATION;
    if (audioPath && fs.existsSync(audioPath)) {
        try {
            const probed = await probeDurationSec(audioPath);
            if (probed > 0) effectiveDuration = probed;
        } catch (_) {}
    }
    effectiveDuration = Math.max(MIN_DURATION, Math.min(MAX_DURATION, effectiveDuration));
    const totalFrames = Math.max(FPS * MIN_DURATION, Math.round(effectiveDuration * FPS));

    const [baseCanvas, envelope] = await Promise.all([
        buildBaseCanvas(imageBuffer, deviceLabel),
        audioPath && fs.existsSync(audioPath) ? extractAudioEnvelope(audioPath, totalFrames) : Promise.resolve(null)
    ]);

    const frameCanvas = createCanvas(WIDTH, HEIGHT);
    const fctx = frameCanvas.getContext('2d');
    const titleStrip = createCanvas(TEXT_VIEW_W, 46);
    const artistStrip = createCanvas(TEXT_VIEW_W, 40);

    const rnd = crypto.randomBytes(6).toString('hex');
    const outPath = path.join(os.tmpdir(), `toplayvid_${rnd}.mp4`);
    const ffmpegBin = resolveBin('ffmpeg');

    const ffArgs = [
        '-y',
        '-v', 'error',
        '-f', 'rawvideo',
        '-pix_fmt', 'rgba',
        '-s', `${WIDTH}x${HEIGHT}`,
        '-r', String(FPS),
        '-i', 'pipe:0'
    ];

    if (audioPath && fs.existsSync(audioPath)) {
        ffArgs.push(
            '-t', effectiveDuration.toFixed(3),
            '-i', audioPath,
            '-map', '0:v:0',
            '-map', '1:a:0',
            '-c:a', 'aac',
            '-b:a', '128k',
            '-ar', '44100',
            '-ac', '2'
        );
    } else {
        ffArgs.push(
            '-f', 'lavfi',
            '-t', effectiveDuration.toFixed(3),
            '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',
            '-map', '0:v:0',
            '-map', '1:a:0',
            '-c:a', 'aac',
            '-b:a', '96k'
        );
    }

    ffArgs.push(
        '-shortest',
        '-c:v', 'libx264',
        '-preset', 'veryfast',
        '-profile:v', 'high',
        '-level', '4.0',
        '-pix_fmt', 'yuv420p',
        '-crf', '21',
        '-movflags', '+faststart',
        outPath
    );

    const ff = spawn(ffmpegBin, ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
    let stderrBuf = '';
    ff.stderr.on('data', (d) => {
        stderrBuf += d.toString();
    });

    const ffDone = new Promise((resolve, reject) => {
        ff.on('error', reject);
        ff.on('close', (code) => {
            if (code === 0) resolve();
            else reject(new Error(`ffmpeg exit ${code}: ${stderrBuf.trim() || 'encode failed'}`));
        });
    });

    const titleFont = '700 26px ToPlayBold, ToPlaySemibold, sans-serif';
    const artistFont = '400 22px ToPlayRegular, ToPlayRegularAlt, sans-serif';

    try {
        let smoothEnergy = 0;
        for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
            const tSec = frameIdx / FPS;

            let energy = null;
            if (envelope) {
                const rawE = envelope[frameIdx] || 0;
                smoothEnergy = smoothEnergy * 0.55 + rawE * 0.45;
                energy = smoothEnergy;
            }

            fctx.drawImage(baseCanvas, 0, 0);
            drawMarqueeLine(fctx, titleStrip, title, titleFont, '#FFFFFF', TEXT_X, TITLE_Y, TEXT_VIEW_W, tSec, 56, 1.0);
            drawMarqueeLine(fctx, artistStrip, artist, artistFont, 'rgba(255, 255, 255, 0.56)', TEXT_X, ARTIST_Y, TEXT_VIEW_W, tSec, 44, 1.3);
            drawEqualizer(fctx, tSec, energy);
            drawProgressAndTimes(fctx, tSec, effectiveDuration);

            const rgba = Buffer.from(fctx.getImageData(0, 0, WIDTH, HEIGHT).data.buffer);
            if (!ff.stdin.write(rgba)) {
                await new Promise((resolve) => ff.stdin.once('drain', resolve));
            }
        }
        ff.stdin.end();
        await ffDone;

        const outBuffer = await fs.promises.readFile(outPath);
        return {
            buffer: outBuffer,
            width: WIDTH,
            height: HEIGHT,
            duration: effectiveDuration,
            size: outBuffer.length,
            hasAudio: Boolean(audioPath && fs.existsSync(audioPath)),
            elapsedMs: Date.now() - startedAt
        };
    } finally {
        try {
            ff.kill('SIGKILL');
        } catch (_) {}
        await fs.promises.unlink(outPath).catch(() => {});
    }
}

const _exports = { renderToPlayVid, probeDurationSec, formatDotTime, MIN_DURATION, MAX_DURATION, DEFAULT_DURATION }

export default _exports
export { _exports as 'module.exports' }
