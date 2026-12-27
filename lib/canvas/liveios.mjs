/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : 𝘾𝙍𝙀𝘼𝙏𝙊𝙍 : @rnzdzy_
 * © : 𝙒𝙃𝘼𝙏𝙎𝘼𝙋𝙋 : wa.me/6283165835004
 * © : 𝘾𝙃𝘼𝙉𝙉𝙀𝙇 : https://whatsapp.com/channel/0029Vb91zWW2UPBL81ZqwJ39
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { execFile, spawn } from 'child_process';
import { createRequire } from 'module';
import axios from 'axios';
import {
    prepareWAMessageMedia,
    generateWAMessageFromContent,
    downloadContentFromMessage
} from '@whiskeysockets/baileys';

const require = createRequire(import.meta.url);
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');

let sharpMod = null;
function getSharp() {
    if (sharpMod !== null) return sharpMod;
    try {
        const s = require('sharp');
        sharpMod = s?.default || s;
    } catch {
        sharpMod = false;
    }
    return sharpMod;
}

let ytsMod = null;
function getYts() {
    if (ytsMod !== null) return ytsMod;
    try {
        const y = require('yt-search');
        ytsMod = y?.default || y;
    } catch {
        ytsMod = false;
    }
    return ytsMod;
}

function resolveBin(name, npmPkg) {
    for (const candidate of [`/usr/bin/${name}`, `/usr/local/bin/${name}`]) {
        if (fs.existsSync(candidate)) return candidate;
    }
    if (npmPkg) {
        try {
            const p = require(npmPkg)?.path;
            if (p && fs.existsSync(p)) return p;
        } catch {}
    }
    return name;
}

const FFMPEG_BIN = resolveBin('ffmpeg', '@ffmpeg-installer/ffmpeg');
const FFPROBE_BIN = resolveBin('ffprobe', '@ffprobe-installer/ffprobe');
const YTDLP_BIN = resolveBin('yt-dlp');

const FONT_DIR = path.join(process.cwd(), 'assets', 'fonts');
let fontsReady = false;
let PRIMARY_FONT = 'sans-serif';
let BOLD_FONT = 'sans-serif';

function ensureFonts() {
    if (fontsReady) return;
    fontsReady = true;
    const candidates = [
        { file: 'SFPRODISPLAYSEMIBOLD.ttf', name: 'LiveIOS-SFPro' },
        { file: 'Inter-Bold.ttf', name: 'LiveIOS-InterBold' },
        { file: 'Inter-SemiBold.ttf', name: 'LiveIOS-InterSemi' },
        { file: 'Poppins-Bold.ttf', name: 'LiveIOS-PoppinsBold' }
    ];
    for (const item of candidates) {
        const full = path.join(FONT_DIR, item.file);
        if (fs.existsSync(full)) {
            try {
                GlobalFonts.registerFromPath(full, item.name);
            } catch {}
        }
    }
    if (GlobalFonts.has('LiveIOS-SFPro')) {
        PRIMARY_FONT = 'LiveIOS-SFPro';
    } else if (GlobalFonts.has('LiveIOS-InterSemi')) {
        PRIMARY_FONT = 'LiveIOS-InterSemi';
    }
    if (GlobalFonts.has('LiveIOS-InterBold')) {
        BOLD_FONT = 'LiveIOS-InterBold';
    } else {
        BOLD_FONT = PRIMARY_FONT;
    }
}

const sessions = new Map();
const activeUsers = new Set();
const SESSION_TTL = 10 * 60 * 1000;

function cleanupSessions() {
    const now = Date.now();
    for (const [k, v] of sessions.entries()) {
        if (now - v.updatedAt > SESSION_TTL) sessions.delete(k);
    }
}

function getSession(sender) {
    cleanupSessions();
    let s = sessions.get(sender);
    if (!s) {
        s = {
            audio: null,
            audioLabel: null,
            media: null,
            mediaType: null,
            videoDuration: 0,
            quoteText: '',
            opts: null,
            updatedAt: Date.now()
        };
        sessions.set(sender, s);
    }
    s.updatedAt = Date.now();
    return s;
}

function execFileAsync(bin, args, timeout = 120000) {
    return new Promise((resolve, reject) => {
        execFile(bin, args, { timeout, maxBuffer: 20 * 1024 * 1024 }, (err, stdout, stderr) => {
            if (err) {
                const detail = String(stderr || err.message || 'process failed').trim().slice(-400);
                return reject(new Error(`${path.basename(bin)} error: ${detail}`));
            }
            resolve({ stdout: stdout || '', stderr: stderr || '' });
        });
    });
}

function makeEven(n, min = 240) {
    const v = Math.max(min, Math.round(n));
    return v % 2 === 0 ? v : v + 1;
}

function parseTimestamp(val) {
    if (val == null || val === '') return 0;
    const str = String(val).trim();
    if (/^\d+(?:\.\d+)?$/.test(str)) return Math.max(0, parseFloat(str));
    const parts = str.split(':').map((x) => parseFloat(x));
    if (parts.some((x) => !Number.isFinite(x) || x < 0)) return 0;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return 0;
}

function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${bytes} B`;
}

/**
 * Synthesizes authentic iOS Camera / Live Photo PCM WAV (44.1kHz stereo 16-bit).
 * Profiles:
 *  - 'ios'     : Authentic iOS Live Photo capture chime + ultra-subtle camera presence
 *  - 'shutter' : Classic iPhone mechanical-piezo dual-click camera shutter ("chk-tk")
 *  - 'none'    : Pure digital silence (for silent video stream compatibility)
 */
function generateIosCameraWav(durationSec, profile = 'ios') {
    const sampleRate = 44100;
    const channels = 2;
    const totalSamples = Math.max(sampleRate, Math.floor(sampleRate * durationSec));
    const left = new Float32Array(totalSamples);
    const right = new Float32Array(totalSamples);

    // Deterministic LCG PRNG for clean repeatable transient noise
    let seed = 0x13579bdf;
    const rand = () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return (seed / 0xffffffff) * 2 - 1;
    };

    if (profile !== 'none') {
        // Ultra-subtle natural camera mic air floor (-56dB) with smooth fade in/out
        let pink0 = 0, pink1 = 0, pink2 = 0;
        const fadeLen = Math.min(Math.floor(sampleRate * 0.12), Math.floor(totalSamples * 0.2));
        for (let i = 0; i < totalSamples; i++) {
            const w = rand();
            pink0 = 0.997 * pink0 + w * 0.029;
            pink1 = 0.985 * pink1 + w * 0.032;
            pink2 = 0.950 * pink2 + w * 0.048;
            let env = 1.0;
            if (i < fadeLen) env = i / fadeLen;
            else if (i > totalSamples - fadeLen) env = (totalSamples - i) / fadeLen;
            const air = (pink0 + pink1 + pink2) * 0.0014 * env;
            left[i] += air;
            right[i] += air * 0.96;
        }
    }

    // Helper: add damped sine harmonic burst
    const addTone = (startSec, freq, amp, attackMs, decayMs, pan = 0) => {
        const startIdx = Math.floor(startSec * sampleRate);
        const attackSamp = Math.max(1, Math.floor((attackMs / 1000) * sampleRate));
        const lenSamp = Math.floor(((attackMs + decayMs * 6) / 1000) * sampleRate);
        const tau = (decayMs / 1000) * sampleRate;
        const lGain = Math.cos(((pan + 1) * Math.PI) / 4);
        const rGain = Math.sin(((pan + 1) * Math.PI) / 4);
        for (let k = 0; k < lenSamp; k++) {
            const idx = startIdx + k;
            if (idx < 0 || idx >= totalSamples) continue;
            const env = k < attackSamp ? k / attackSamp : Math.exp(-(k - attackSamp) / tau);
            const val = Math.sin((2 * Math.PI * freq * k) / sampleRate) * amp * env;
            left[idx] += val * lGain;
            right[idx] += val * rGain;
        }
    };

    // Helper: add filtered crisp mechanical shutter click
    const addClick = (startSec, centerHz, q, amp, decayMs, pan = 0) => {
        const startIdx = Math.floor(startSec * sampleRate);
        const lenSamp = Math.floor(((decayMs * 7) / 1000) * sampleRate);
        const tau = (decayMs / 1000) * sampleRate;
        // 2-pole resonator bandpass filter coefficients
        const w0 = (2 * Math.PI * centerHz) / sampleRate;
        const alpha = Math.sin(w0) / (2 * q);
        const b0 = alpha;
        const b1 = 0;
        const b2 = -alpha;
        const a0 = 1 + alpha;
        const a1 = -2 * Math.cos(w0);
        const a2 = 1 - alpha;
        let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
        const lGain = Math.cos(((pan + 1) * Math.PI) / 4);
        const rGain = Math.sin(((pan + 1) * Math.PI) / 4);

        for (let k = 0; k < lenSamp; k++) {
            const idx = startIdx + k;
            if (idx < 0 || idx >= totalSamples) continue;
            const env = Math.exp(-k / tau);
            const x0 = rand() * env;
            const y0 = (b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
            x2 = x1; x1 = x0; y2 = y1; y1 = y0;
            const val = y0 * amp;
            left[idx] += val * lGain;
            right[idx] += val * rGain;
        }
    };

    if (profile === 'shutter' || profile === 'ios' || profile === 'live') {
        // Authentic iPhone Camera dual-blade mechanical-piezo shutter ("chk-tk")
        const isSoft = profile === 'live';
        const gain = isSoft ? 0.72 : 1.0;
        const t0 = Math.min(0.20, durationSec * 0.10);
        // Blade 1 (shutter open)
        addClick(t0, 3200, 1.4, 0.95 * gain, 5.5, -0.05);
        addClick(t0, 6100, 2.2, 0.65 * gain, 3.8, 0.05);
        addTone(t0, 310, 0.18 * gain, 0.6, 8.0, 0);
        // Blade 2 (shutter close, ~44ms later — crisp higher click)
        const t1 = t0 + 0.044;
        addClick(t1, 4400, 1.8, 1.05 * gain, 6.2, 0.06);
        addClick(t1, 7400, 2.6, 0.55 * gain, 4.0, -0.04);
        addTone(t1, 420, 0.14 * gain, 0.5, 9.5, 0);
    } else if (profile === 'chime') {
        // Soft iOS Live Photo glassy harmonic chime + micro-tick
        const t0 = Math.min(0.24, durationSec * 0.12);
        addClick(t0, 3800, 2.0, 0.36, 4.0, -0.03);
        addTone(t0, 290, 0.09, 0.8, 7.0, 0);
        addTone(t0 + 0.012, 1318.5, 0.19, 2.2, 34, -0.06);
        addTone(t0 + 0.012, 2637.0, 0.055, 1.5, 18, 0.06);
        addTone(t0 + 0.052, 1760.0, 0.15, 2.5, 42, 0.05);
        addTone(t0 + 0.052, 3520.0, 0.035, 1.5, 20, -0.05);
    }

    // Encode 16-bit stereo WAV buffer with soft tanh limiter
    const dataBytes = totalSamples * channels * 2;
    const buf = Buffer.alloc(44 + dataBytes);
    buf.write('RIFF', 0);
    buf.writeUInt32LE(36 + dataBytes, 4);
    buf.write('WAVE', 8);
    buf.write('fmt ', 12);
    buf.writeUInt32LE(16, 16);
    buf.writeUInt16LE(1, 20); // PCM
    buf.writeUInt16LE(channels, 22);
    buf.writeUInt32LE(sampleRate, 24);
    buf.writeUInt32LE(sampleRate * channels * 2, 28);
    buf.writeUInt16LE(channels * 2, 32);
    buf.writeUInt16LE(16, 34);
    buf.write('data', 36);
    buf.writeUInt32LE(dataBytes, 40);

    let offset = 44;
    for (let i = 0; i < totalSamples; i++) {
        const l = Math.max(-1, Math.min(1, Math.tanh(left[i])));
        const r = Math.max(-1, Math.min(1, Math.tanh(right[i])));
        buf.writeInt16LE(Math.round(l * 32767), offset);
        buf.writeInt16LE(Math.round(r * 32767), offset + 2);
        offset += 4;
    }
    return buf;
}

/**
 * Smart multi-line text wrapper supporting explicit newlines (\n / //),
 * punctuation breaks (e.g. "aja,hp"), and dynamic auto-sizing.
 */
function wrapTextLines(ctx, rawText, maxWidth) {
    const normalized = String(rawText || '')
        .replace(/\r\n/g, '\n')
        .replace(/\s*\/\/\s*/g, '\n')
        .trim();

    if (!normalized) return [];

    const paragraphs = normalized.split('\n');
    const finalLines = [];

    for (const para of paragraphs) {
        const trimmed = para.trim();
        if (!trimmed) {
            finalLines.push('');
            continue;
        }
        const words = trimmed.split(/\s+/);
        let current = '';

        for (const word of words) {
            const candidate = current ? `${current} ${word}` : word;
            if (ctx.measureText(candidate).width <= maxWidth) {
                current = candidate;
                continue;
            }

            if (current) {
                finalLines.push(current);
                current = '';
            }

            if (ctx.measureText(word).width <= maxWidth) {
                current = word;
                continue;
            }

            // Long token (e.g. "aja,hp,uang"): split cleanly after commas or hard-wrap
            const subTokens = word.split(/(?<=[,;:.!?])/).filter(Boolean);
            for (const sub of subTokens) {
                const subCand = current ? `${current}${sub}` : sub;
                if (ctx.measureText(subCand).width <= maxWidth) {
                    current = subCand;
                } else {
                    if (current) finalLines.push(current);
                    if (ctx.measureText(sub).width <= maxWidth) {
                        current = sub;
                    } else {
                        // Character fallback for extreme unspaced tokens
                        let chunk = '';
                        for (const ch of Array.from(sub)) {
                            if (ctx.measureText(chunk + ch).width <= maxWidth) {
                                chunk += ch;
                            } else {
                                if (chunk) finalLines.push(chunk);
                                chunk = ch;
                            }
                        }
                        current = chunk;
                    }
                }
            }
        }
        if (current) finalLines.push(current);
    }

    return finalLines;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
}

/**
 * Draws an authentic translucent iOS "◉ LIVE" badge at top-left (only when badge=on).
 */
function drawIosLiveBadge(ctx, width, height) {
    const scale = Math.min(width, height) / 720;
    const padX = Math.round(28 * scale);
    const padY = Math.round(34 * scale);
    const pillH = Math.round(40 * scale);
    const pillW = Math.round(118 * scale);
    const r = pillH / 2;

    ctx.save();
    // Frosted glass pill
    ctx.fillStyle = 'rgba(20, 20, 24, 0.36)';
    drawRoundedRect(ctx, padX, padY, pillW, pillH, r);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = Math.max(1, 1.4 * scale);
    ctx.stroke();

    // Concentric iOS Live Photo icon
    const cx = padX + Math.round(22 * scale);
    const cy = padY + pillH / 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.lineWidth = Math.max(1.5, 2.0 * scale);

    // Outer dashed ring
    ctx.save();
    ctx.setLineDash([2.4 * scale, 2.4 * scale]);
    ctx.beginPath();
    ctx.arc(cx, cy, 10.2 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Middle ring
    ctx.beginPath();
    ctx.arc(cx, cy, 6.2 * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Center dot
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2 * scale, 0, Math.PI * 2);
    ctx.fill();

    // "LIVE" label
    ctx.font = `600 ${Math.round(18 * scale)}px "${PRIMARY_FONT}", sans-serif`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIVE', cx + Math.round(18 * scale), cy + Math.round(0.5 * scale));
    ctx.restore();
}

/**
 * Renders the crisp transparent PNG overlay (kata-kata + optional LIVE badge).
 * Default style ('tiktok' / 'ios') faithfully replicates the TikTok iOS Live Photo aesthetic:
 * pure crisp white SF Pro Display SemiBold, tight black rounded outline, soft drop shadow,
 * balanced center wrapping.
 */
function renderOverlayPng(width, height, quoteText, opts = {}) {
    ensureFonts();
    const { style = 'ios', pos = 'mid', badge = false } = opts;

    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, width, height);

    if (badge) {
        drawIosLiveBadge(ctx, width, height);
    }

    const cleanText = String(quoteText || '').trim();
    if (!cleanText) {
        return canvas.toBuffer('image/png');
    }

    const shortSide = Math.min(width, height);
    const maxWidth = Math.round(width * 0.84);
    const maxBlockHeight = Math.round(height * 0.68);

    // Choose ideal starting font size matching TikTok iOS quote scale
    const charLen = cleanText.length;
    let baseRatio = 0.064;
    if (charLen > 160) baseRatio = 0.048;
    else if (charLen > 90) baseRatio = 0.056;
    else if (charLen > 40) baseRatio = 0.060;

    let fontSize = Math.max(22, Math.round(shortSide * baseRatio));
    let lines = [];
    let lineHeight = 0;

    // Auto-fit font size so multi-line text never clips vertically
    for (let attempt = 0; attempt < 10; attempt++) {
        const fontFamily = style === 'ios' || style === 'tiktok' ? PRIMARY_FONT : BOLD_FONT;
        ctx.font = `600 ${fontSize}px "${fontFamily}", "Noto Sans", sans-serif`;
        lines = wrapTextLines(ctx, cleanText, maxWidth);
        lineHeight = Math.round(fontSize * 1.24);
        const totalH = lines.length * lineHeight;
        if (totalH <= maxBlockHeight || fontSize <= 20) break;
        fontSize = Math.max(20, Math.round(fontSize * 0.9));
    }

    const totalBlockH = lines.length * lineHeight;
    let centerY = height * 0.50;
    if (pos === 'top') centerY = Math.max(height * 0.16 + totalBlockH / 2, height * 0.24);
    else if (pos === 'bot' || pos === 'bottom') centerY = Math.min(height * 0.84 - totalBlockH / 2, height * 0.78);

    const startY = centerY - totalBlockH / 2 + lineHeight / 2;
    const centerX = width / 2;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;

    if (style === 'glass') {
        // Frosted iOS glass card behind text
        let maxLineW = 0;
        for (const line of lines) {
            const w = ctx.measureText(line).width;
            if (w > maxLineW) maxLineW = w;
        }
        const padX = Math.round(fontSize * 0.72);
        const padY = Math.round(fontSize * 0.52);
        const boxW = Math.min(width * 0.90, maxLineW + padX * 2);
        const boxH = totalBlockH + padY * 2;
        const boxX = (width - boxW) / 2;
        const boxY = centerY - boxH / 2;
        const radius = Math.round(fontSize * 0.55);

        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
        ctx.shadowBlur = Math.round(fontSize * 0.6);
        ctx.shadowOffsetY = Math.round(fontSize * 0.12);
        ctx.fillStyle = 'rgba(18, 18, 22, 0.48)';
        drawRoundedRect(ctx, boxX, boxY, boxW, boxH, radius);
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.lineWidth = Math.max(1.2, fontSize * 0.04);
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        lines.forEach((line, i) => {
            if (!line) return;
            ctx.fillText(line, centerX, startY + i * lineHeight);
        });
        ctx.restore();
    } else if (style === 'box') {
        // TikTok white highlight pill per line
        const padX = Math.round(fontSize * 0.36);
        const padY = Math.round(fontSize * 0.16);
        const pillH = Math.round(fontSize * 1.18);
        const radius = Math.round(fontSize * 0.24);

        lines.forEach((line, i) => {
            if (!line) return;
            const y = startY + i * lineHeight;
            const w = ctx.measureText(line).width;
            const bw = Math.min(width * 0.90, w + padX * 2);
            ctx.save();
            ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
            ctx.shadowBlur = Math.round(fontSize * 0.25);
            ctx.shadowOffsetY = Math.round(fontSize * 0.06);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
            drawRoundedRect(ctx, centerX - bw / 2, y - pillH / 2 - padY * 0.15, bw, pillH, radius);
            ctx.fill();
            ctx.shadowColor = 'transparent';
            ctx.fillStyle = '#111114';
            ctx.fillText(line, centerX, y);
            ctx.restore();
        });
    } else if (style === 'classic') {
        // Clean white iOS typography with soft cinematic drop shadow (no heavy outline)
        lines.forEach((line, i) => {
            if (!line) return;
            const y = startY + i * lineHeight;
            ctx.save();
            ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
            ctx.shadowBlur = Math.round(fontSize * 0.26);
            ctx.shadowOffsetY = Math.round(fontSize * 0.06);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(line, centerX, y);
            ctx.restore();
        });
    } else {
        // Default: 'ios' / 'tiktok' — exact TikTok iOS Live Photo look!
        // Crisp tight black outline + subtle ambient drop shadow + pure white fill
        const strokeW = Math.max(4, Math.round(fontSize * 0.165));
        lines.forEach((line, i) => {
            if (!line) return;
            const y = startY + i * lineHeight;

            // Pass 1: Dark outline + soft readability shadow
            ctx.save();
            ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
            ctx.shadowBlur = Math.round(fontSize * 0.16);
            ctx.shadowOffsetY = Math.round(fontSize * 0.04);
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.94)';
            ctx.lineWidth = strokeW;
            ctx.strokeText(line, centerX, y);
            ctx.restore();

            // Pass 2: Razor-sharp pure white fill on top
            ctx.save();
            ctx.shadowColor = 'transparent';
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(line, centerX, y);
            ctx.restore();
        });
    }

    return canvas.toBuffer('image/png');
}

/**
 * Returns FFmpeg color & optical filter string simulating iPhone camera Photographic Styles.
 */
function buildToneFilter(tone = 'ios') {
    switch (String(tone || 'ios').toLowerCase()) {
        case 'raw':
        case 'none':
        case 'off':
        case 'ori':
            return 'null';
        case 'vivid':
            return 'eq=contrast=1.08:saturation=1.18:brightness=0.015,unsharp=5:5:0.5:5:5:0.0,noise=alls=3:allf=t+u';
        case 'warm':
            return 'eq=contrast=1.05:saturation=1.08:brightness=0.01,colorbalance=rs=0.025:gs=0.008:bs=-0.02:rh=0.035:gh=0.012:bh=-0.025,unsharp=5:5:0.45:5:5:0.0,noise=alls=4:allf=t+u';
        case 'cool':
            return 'eq=contrast=1.05:saturation=1.04:brightness=0.01,colorbalance=rs=-0.02:gs=0.005:bs=0.03:rh=-0.015:gh=0.005:bh=0.025,unsharp=5:5:0.45:5:5:0.0,noise=alls=4:allf=t+u';
        case 'bw':
        case 'mono':
            return 'hue=s=0,eq=contrast=1.12:brightness=0.01,unsharp=5:5:0.5:5:5:0.0,noise=alls=5:allf=t+u';
        case 'ios':
        default:
            // Authentic iPhone Smart-HDR Photographic Style: subtle natural warmth, crisp clarity, fine sensor grain
            return 'eq=contrast=1.04:saturation=1.06:brightness=0.01,colorbalance=rs=0.012:gs=0.004:bs=-0.01:rh=0.022:gh=0.008:bh=-0.014,unsharp=5:5:0.42:5:5:0.0,noise=alls=4:allf=t+u';
    }
}

function computeTargetDimensions(srcW, srcH, ratioOpt = 'auto') {
    const r = String(ratioOpt || 'auto').toLowerCase();
    if (r === '9:16' || r === '9/16' || r === 'tiktok' || r === 'story' || r === 'vertical') {
        return { width: 720, height: 1280 };
    }
    if (r === '3:4' || r === '3/4' || r === 'ios' || r === 'cam') {
        return { width: 720, height: 960 };
    }
    if (r === '4:5' || r === '4/5' || r === 'ig') {
        return { width: 720, height: 900 };
    }
    if (r === '1:1' || r === 'square') {
        return { width: 720, height: 720 };
    }
    if (r === '16:9' || r === 'landscape') {
        return { width: 1080, height: 608 };
    }

    // Auto: preserve natural aspect ratio like real iPhone Camera Live Photo,
    // fitting cleanly within HD bounds (max width 720 for portrait, max long edge 1280)
    const w = Math.max(1, Number(srcW) || 720);
    const h = Math.max(1, Number(srcH) || 1280);
    const aspect = w / h;

    if (aspect < 0.85) {
        // Portrait (e.g. 9:16, 3:4, 4:5)
        const targetW = 720;
        const targetH = Math.min(1280, Math.round(targetW / aspect));
        return { width: makeEven(targetW), height: makeEven(targetH) };
    } else if (aspect <= 1.15) {
        // Near square
        const targetW = 720;
        const targetH = Math.round(targetW / aspect);
        return { width: makeEven(targetW), height: makeEven(targetH) };
    } else {
        // Landscape
        const targetW = 960;
        const targetH = Math.max(400, Math.round(targetW / aspect));
        return { width: makeEven(targetW), height: makeEven(targetH) };
    }
}

async function probeMedia(filePath) {
    const { stdout } = await execFileAsync(FFPROBE_BIN, [
        '-v', 'quiet',
        '-print_format', 'json',
        '-show_format',
        '-show_streams',
        filePath
    ], 30000);
    const data = JSON.parse(stdout || '{}');
    const streams = Array.isArray(data.streams) ? data.streams : [];
    const vStream = streams.find((s) => s.codec_type === 'video');
    const aStream = streams.find((s) => s.codec_type === 'audio');

    // Account for rotation metadata on phone videos
    let width = Number(vStream?.width) || 720;
    let height = Number(vStream?.height) || 1280;
    let rotation = 0;
    if (vStream?.tags?.rotate) rotation = Number(vStream.tags.rotate) || 0;
    else if (Array.isArray(vStream?.side_data_list)) {
        const sd = vStream.side_data_list.find((d) => typeof d.rotation === 'number');
        if (sd) rotation = sd.rotation;
    }
    if (Math.abs(rotation) === 90 || Math.abs(rotation) === 270) {
        [width, height] = [height, width];
    }

    const duration = Number(data.format?.duration) || Number(vStream?.duration) || Number(aStream?.duration) || 0;
    return {
        width,
        height,
        duration: Number.isFinite(duration) ? duration : 0,
        hasVideo: Boolean(vStream),
        hasAudio: Boolean(aStream)
    };
}

/**
 * Fetches audio buffer from a TikTok URL, YouTube URL, direct audio URL, or song title search.
 */
async function resolveExternalAudio({ audioUrl, songQuery, workDir }) {
    // 1. Direct TikTok link -> TikWM audio extraction
    if (audioUrl && /(?:tiktok\.com|vt\.tiktok\.com|vm\.tiktok\.com)/i.test(audioUrl)) {
        const res = await axios.get(`https://www.tikwm.com/api/?url=${encodeURIComponent(audioUrl)}`, { timeout: 25000 });
        const d = res.data?.data;
        const musicUrl = d?.music || d?.music_info?.play || d?.play;
        if (!musicUrl) throw new Error('Audio TikTok tidak ditemukan dari link tersebut.');
        const audioRes = await axios.get(musicUrl, { responseType: 'arraybuffer', timeout: 45000, maxContentLength: 30 * 1024 * 1024 });
        const outFile = path.join(workDir, 'ext_audio.mp3');
        fs.writeFileSync(outFile, Buffer.from(audioRes.data));
        const label = d?.music_info?.title ? `TikTok: ${d.music_info.title}` : 'TikTok Audio';
        return { filePath: outFile, label };
    }

    // 2. YouTube link or Song title query -> yt-search + yt-dlp
    let ytTargetUrl = null;
    let ytLabel = null;
    if (audioUrl && /(?:youtube\.com|youtu\.be)/i.test(audioUrl)) {
        ytTargetUrl = audioUrl;
        ytLabel = 'YouTube Audio';
    } else if (songQuery) {
        const yts = getYts();
        if (yts) {
            const search = await yts(songQuery);
            const vid = search?.videos?.[0];
            if (!vid?.url) throw new Error(`Lagu "${songQuery}" tidak ditemukan.`);
            ytTargetUrl = vid.url;
            ytLabel = vid.title || songQuery;
        } else {
            ytTargetUrl = `ytsearch1:${songQuery}`;
            ytLabel = songQuery;
        }
    }

    if (ytTargetUrl) {
        const outTmpl = path.join(workDir, 'yt_audio.%(ext)s');
        await execFileAsync(YTDLP_BIN, [
            '-f', 'bestaudio[ext=m4a]/bestaudio/best',
            '--no-playlist',
            '--no-warnings',
            '--max-filesize', '25M',
            '-o', outTmpl,
            ytTargetUrl
        ], 60000);
        const downloaded = fs.readdirSync(workDir).find((f) => f.startsWith('yt_audio.'));
        if (!downloaded) throw new Error('Gagal mengunduh audio dari YouTube.');
        return { filePath: path.join(workDir, downloaded), label: ytLabel || 'YouTube Audio' };
    }

    // 3. Direct HTTP(S) audio URL
    if (audioUrl && /^https?:\/\//i.test(audioUrl)) {
        const res = await axios.get(audioUrl, { responseType: 'arraybuffer', timeout: 45000, maxContentLength: 30 * 1024 * 1024 });
        const outFile = path.join(workDir, 'direct_audio.bin');
        fs.writeFileSync(outFile, Buffer.from(res.data));
        return { filePath: outFile, label: 'Audio URL' };
    }

    return null;
}

/**
 * Prepares the final audio track (WAV/AAC source) for the Live Photo.
 */
async function buildFinalAudio({ workDir, duration, customAudioPath, videoHasAudio, videoInputPath, startSec, sfxProfile }) {
    const finalAudioPath = path.join(workDir, 'final_audio.m4a');
    const fadeIn = Math.min(0.08, duration * 0.12).toFixed(3);
    const fadeOutStart = Math.max(0, duration - 0.14).toFixed(3);
    const fadeOutDur = Math.min(0.14, duration * 0.2).toFixed(3);

    const hasSfx = sfxProfile && sfxProfile !== 'none';
    let sfxWavPath = null;
    if (hasSfx) {
        sfxWavPath = path.join(workDir, 'ios_sfx.wav');
        fs.writeFileSync(sfxWavPath, generateIosCameraWav(duration, sfxProfile));
    }

    // Case 1: Custom audio (from user audio reply / TikTok / YouTube / URL)
    const padTrim = `aresample=44100,aformat=channel_layouts=stereo,apad=whole_dur=${duration.toFixed(3)},atrim=0:${duration.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=${fadeIn},afade=t=out:st=${fadeOutStart}:d=${fadeOutDur}`;

    if (customAudioPath && fs.existsSync(customAudioPath)) {
        if (sfxWavPath) {
            // Mix custom audio + subtle iOS shutter/chime SFX
            await execFileAsync(FFMPEG_BIN, [
                '-y',
                '-ss', String(startSec || 0),
                '-i', customAudioPath,
                '-i', sfxWavPath,
                '-filter_complex',
                `[0:a]${padTrim},volume=0.95[m];` +
                `[1:a]atrim=0:${duration.toFixed(3)},asetpts=PTS-STARTPTS,volume=0.72[s];` +
                `[m][s]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.96[aout]`,
                '-map', '[aout]',
                '-t', duration.toFixed(3),
                '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2',
                finalAudioPath
            ], 60000);
        } else {
            await execFileAsync(FFMPEG_BIN, [
                '-y',
                '-ss', String(startSec || 0),
                '-i', customAudioPath,
                '-af', padTrim,
                '-t', duration.toFixed(3),
                '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2',
                finalAudioPath
            ], 60000);
        }
        return finalAudioPath;
    }

    // Case 2: Source video already has audio
    if (videoHasAudio && videoInputPath) {
        if (sfxWavPath) {
            await execFileAsync(FFMPEG_BIN, [
                '-y',
                '-ss', String(startSec || 0),
                '-i', videoInputPath,
                '-i', sfxWavPath,
                '-filter_complex',
                `[0:a]${padTrim}[m];` +
                `[1:a]atrim=0:${duration.toFixed(3)},asetpts=PTS-STARTPTS,volume=0.68[s];` +
                `[m][s]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.96[aout]`,
                '-map', '[aout]',
                '-t', duration.toFixed(3),
                '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2',
                finalAudioPath
            ], 60000);
        } else {
            await execFileAsync(FFMPEG_BIN, [
                '-y',
                '-ss', String(startSec || 0),
                '-i', videoInputPath,
                '-vn',
                '-af', padTrim,
                '-t', duration.toFixed(3),
                '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2',
                finalAudioPath
            ], 60000);
        }
        return finalAudioPath;
    }

    // Case 3: Photo or silent video -> synthesized iOS Camera Live Photo audio (or clean silent track)
    const wavPath = sfxWavPath || path.join(workDir, 'ios_default.wav');
    if (!sfxWavPath) {
        fs.writeFileSync(wavPath, generateIosCameraWav(duration, sfxProfile || 'none'));
    }
    await execFileAsync(FFMPEG_BIN, [
        '-y',
        '-i', wavPath,
        '-t', duration.toFixed(3),
        '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2',
        finalAudioPath
    ], 45000);
    return finalAudioPath;
}

/**
 * Renders a static photo into an ultra-smooth 30fps iOS Live Photo video
 * with realistic handheld iPhone camera micro-motion + iOS Photographic Style + crisp text overlay.
 */
async function renderPhotoToLiveVideo({
    imageBuffer,
    workDir,
    quoteText,
    duration = 3.0,
    fps = 30,
    tone = 'ios',
    style = 'ios',
    pos = 'mid',
    ratio = 'auto',
    badge = false,
    finalAudioPath
}) {
    const sharp = getSharp();
    let preparedBuf = imageBuffer;
    let srcW = 720;
    let srcH = 1280;

    if (sharp) {
        // Auto-orient EXIF rotation from phone cameras (crucial for iPhone/Android vertical photos!)
        const meta = await sharp(imageBuffer).rotate().metadata();
        srcW = meta.width || 720;
        srcH = meta.height || 1280;
    }

    const { width, height } = computeTargetDimensions(srcW, srcH, ratio);
    // Pre-resize source image cleanly to 1.14x oversized cover for sub-pixel smooth motion without blur
    const overW = makeEven(Math.round(width * 1.14));
    const overH = makeEven(Math.round(height * 1.14));

    if (sharp) {
        preparedBuf = await sharp(imageBuffer)
            .rotate()
            .resize(overW, overH, { fit: 'cover', position: 'centre', kernel: sharp.kernel.lanczos3 })
            .png()
            .toBuffer();
    }

    const img = await loadImage(preparedBuf);
    const overlayPng = renderOverlayPng(width, height, quoteText, { style, pos, badge });
    const overlayPath = path.join(workDir, 'overlay.png');
    fs.writeFileSync(overlayPath, overlayPng);

    const outMp4 = path.join(workDir, 'live_ios.mp4');
    const toneFilter = buildToneFilter(tone);
    const filterComplex =
        toneFilter === 'null'
            ? `[0:v]format=rgba[base];[base][1:v]overlay=0:0:format=auto,format=yuv420p[vout]`
            : `[0:v]${toneFilter}[cam];[cam][1:v]overlay=0:0:format=auto,format=yuv420p[vout]`;

    const ffmpegArgs = [
        '-y',
        '-f', 'rawvideo',
        '-pix_fmt', 'rgba',
        '-s', `${width}x${height}`,
        '-r', String(fps),
        '-i', 'pipe:0',
        '-i', overlayPath,
        '-i', finalAudioPath,
        '-filter_complex', filterComplex,
        '-map', '[vout]',
        '-map', '2:a',
        '-c:v', 'libx264',
        '-profile:v', 'high',
        '-level', '4.0',
        '-preset', 'fast',
        '-crf', '20',
        '-pix_fmt', 'yuv420p',
        '-colorspace', 'bt709',
        '-color_primaries', 'bt709',
        '-color_trc', 'bt709',
        '-c:a', 'copy',
        '-t', duration.toFixed(3),
        '-movflags', '+faststart',
        outMp4
    ];

    const totalFrames = Math.max(fps, Math.round(duration * fps));
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Compute base cover dimensions of loaded image onto canvas
    const imgRatio = img.width / img.height;
    const canvasRatio = width / height;
    let baseDrawW, baseDrawH;
    if (imgRatio > canvasRatio) {
        baseDrawH = height;
        baseDrawW = baseDrawH * imgRatio;
    } else {
        baseDrawW = width;
        baseDrawH = baseDrawW / imgRatio;
    }

    await new Promise((resolve, reject) => {
        const ff = spawn(FFMPEG_BIN, ffmpegArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
        let stderr = '';
        ff.stderr.on('data', (chunk) => {
            stderr += chunk.toString();
            if (stderr.length > 4000) stderr = stderr.slice(-4000);
        });
        ff.on('error', reject);
        ff.on('close', (code) => {
            if (code !== 0 || !fs.existsSync(outMp4)) {
                return reject(new Error(`FFmpeg render gagal (code ${code}): ${stderr.slice(-300)}`));
            }
            resolve();
        });

        const writeFrame = (frameIdx) => {
            const u = frameIdx / Math.max(1, totalFrames - 1);
            // Organic iPhone handheld Live Photo motion:
            // Smooth gentle breathing zoom + natural micro-sway + subtle hand tilt
            const smoothZoom = 1.055 + 0.022 * Math.sin(Math.PI * u) + 0.006 * Math.sin(2.0 * Math.PI * u);
            const panX = width * 0.010 * (0.62 * Math.sin(1.35 * Math.PI * u + 0.35) + 0.24 * Math.cos(2.6 * Math.PI * u));
            const panY = height * 0.010 * (0.55 * Math.cos(1.15 * Math.PI * u + 0.7) + 0.22 * Math.sin(2.2 * Math.PI * u));
            const tiltRad = (0.30 * Math.PI / 180) * Math.sin(1.5 * Math.PI * u + 0.25);

            ctx.save();
            ctx.clearRect(0, 0, width, height);
            ctx.translate(width / 2 + panX, height / 2 + panY);
            ctx.rotate(tiltRad);
            ctx.scale(smoothZoom, smoothZoom);
            ctx.drawImage(img, -baseDrawW / 2, -baseDrawH / 2, baseDrawW, baseDrawH);
            ctx.restore();

            const raw = Buffer.from(ctx.getImageData(0, 0, width, height).data.buffer);
            return ff.stdin.write(raw);
        };

        let i = 0;
        const pump = () => {
            while (i < totalFrames) {
                const ok = writeFrame(i++);
                if (!ok) {
                    ff.stdin.once('drain', pump);
                    return;
                }
            }
            ff.stdin.end();
        };

        ff.stdin.on('error', () => {});
        pump();
    });

    return { outMp4, width, height, duration };
}

/**
 * Renders an existing video into a crisp iOS Live Photo video
 * with iOS Photographic Style + razor-sharp text overlay + audio processing.
 */
async function renderVideoToLiveVideo({
    videoInputPath,
    probeInfo,
    workDir,
    quoteText,
    duration,
    startSec = 0,
    tone = 'ios',
    style = 'ios',
    pos = 'mid',
    ratio = 'auto',
    badge = false,
    finalAudioPath
}) {
    const { width, height } = computeTargetDimensions(probeInfo.width, probeInfo.height, ratio);
    const overlayPng = renderOverlayPng(width, height, quoteText, { style, pos, badge });
    const overlayPath = path.join(workDir, 'overlay.png');
    fs.writeFileSync(overlayPath, overlayPng);

    const outMp4 = path.join(workDir, 'live_ios.mp4');
    const toneFilter = buildToneFilter(tone);
    const scaleCrop = `scale=${width}:${height}:force_original_aspect_ratio=increase:flags=lanczos,crop=${width}:${height},fps=30,setsar=1`;
    const videoChain = toneFilter === 'null' ? scaleCrop : `${scaleCrop},${toneFilter}`;
    const srcDur = Number(probeInfo?.duration) || 0;
    const needsLoop = srcDur > 0 && srcDur + 0.05 < duration;
    const crfVal = duration > 15 ? '23' : '21';

    const videoInputArgs = [];
    if (needsLoop) {
        videoInputArgs.push('-stream_loop', '-1');
    } else if (startSec > 0) {
        videoInputArgs.push('-ss', String(startSec));
    }
    videoInputArgs.push('-i', videoInputPath);

    await execFileAsync(FFMPEG_BIN, [
        '-y',
        ...videoInputArgs,
        '-i', overlayPath,
        '-i', finalAudioPath,
        '-filter_complex', `[0:v]${videoChain}[cam];[cam][1:v]overlay=0:0:format=auto,format=yuv420p[vout]`,
        '-map', '[vout]',
        '-map', '2:a',
        '-t', duration.toFixed(3),
        '-c:v', 'libx264',
        '-profile:v', 'high',
        '-level', '4.0',
        '-preset', 'fast',
        '-crf', crfVal,
        '-pix_fmt', 'yuv420p',
        '-colorspace', 'bt709',
        '-color_primaries', 'bt709',
        '-color_trc', 'bt709',
        '-c:a', 'copy',
        '-movflags', '+faststart',
        outMp4
    ], 180000);

    return { outMp4, width, height, duration };
}

async function extractKeyFrameJpg(videoPath, duration, workDir) {
    const outJpg = path.join(workDir, 'keyframe.jpg');
    // Authentic iOS Live Photo keyframe sits near the middle of the capture
    const keyTime = Math.max(0, Math.min(duration * 0.45, duration - 0.1));
    await execFileAsync(FFMPEG_BIN, [
        '-y',
        '-ss', keyTime.toFixed(3),
        '-i', videoPath,
        '-frames:v', '1',
        '-q:v', '2',
        outJpg
    ], 30000);
    if (!fs.existsSync(outJpg)) {
        // Fallback to first frame
        await execFileAsync(FFMPEG_BIN, ['-y', '-i', videoPath, '-frames:v', '1', '-q:v', '2', outJpg], 30000);
    }
    return fs.readFileSync(outJpg);
}

/**
 * Parses natural user text + optional key=value parameters cleanly.
 * Preserves multi-line Indonesian quotes without breaking on commas/punctuation.
 */
function parseCommandInput(rawText) {
    const opts = {
        tone: 'ios',
        style: 'ios',
        pos: 'mid',
        ratio: 'auto',
        dur: null,
        sfx: null,
        mode: 'live',
        badge: false,
        start: 0,
        audioUrl: null,
        songQuery: null
    };
    const explicit = new Set();

    let text = String(rawText || '').trim();
    if (!text) return { quoteText: '', opts, explicit };

    // Extract quoted key="value" options first (e.g., lagu="nina feast")
    const quotedOptRe = /(?:^|\s)(tone|filter|style|gaya|pos|posisi|ratio|rasio|dur|durasi|sfx|shutter|mode|badge|start|detik|audio|sound|lagu|musik)=["“']([^"”']+)["”']/gi;
    text = text.replace(quotedOptRe, (_, rawKey, rawVal) => {
        applyOption(opts, rawKey, rawVal, explicit);
        return ' ';
    });

    // Extract unquoted key=value options (no spaces inside value)
    const simpleOptRe = /(?:^|\s)(tone|filter|style|gaya|pos|posisi|ratio|rasio|dur|durasi|sfx|shutter|mode|badge|start|detik|audio|sound|lagu|musik)=(\S+)/gi;
    text = text.replace(simpleOptRe, (_, rawKey, rawVal) => {
        applyOption(opts, rawKey, rawVal.replace(/_/g, ' '), explicit);
        return ' ';
    });

    // Standalone shorthand flags (--video, --mp4, --badge, --shutter, --raw)
    const flagRe = /(?:^|\s)--(video|mp4|live|badge|shutter|raw|nosfx|mute)(?=\s|$)/gi;
    text = text.replace(flagRe, (_, flag) => {
        const f = flag.toLowerCase();
        if (f === 'video' || f === 'mp4') { opts.mode = 'video'; explicit.add('mode'); }
        else if (f === 'live') { opts.mode = 'live'; explicit.add('mode'); }
        else if (f === 'badge') { opts.badge = true; explicit.add('badge'); }
        else if (f === 'shutter') { opts.sfx = 'shutter'; explicit.add('sfx'); }
        else if (f === 'raw') { opts.tone = 'raw'; explicit.add('tone'); }
        else if (f === 'nosfx' || f === 'mute') { opts.sfx = 'none'; explicit.add('sfx'); }
        return ' ';
    });

    // Clean up extra spaces on each line while preserving explicit line breaks
    const quoteText = text
        .split('\n')
        .map((line) => line.replace(/[ \t]{2,}/g, ' ').trim())
        .join('\n')
        .replace(/^\n+|\n+$/g, '')
        .trim();

    return { quoteText, opts, explicit };
}

function applyOption(opts, rawKey, rawVal, explicit = null) {
    const k = String(rawKey || '').toLowerCase();
    const v = String(rawVal || '').trim();
    const vl = v.toLowerCase();

    if (k === 'tone' || k === 'filter') { opts.tone = vl; explicit?.add('tone'); }
    else if (k === 'style' || k === 'gaya') { opts.style = vl; explicit?.add('style'); }
    else if (k === 'pos' || k === 'posisi') { opts.pos = vl; explicit?.add('pos'); }
    else if (k === 'ratio' || k === 'rasio') { opts.ratio = vl; explicit?.add('ratio'); }
    else if (k === 'dur' || k === 'durasi') {
        const n = parseFloat(vl.replace(/s$/i, ''));
        if (Number.isFinite(n)) { opts.dur = Math.max(1, Math.min(90, n)); explicit?.add('dur'); }
    } else if (k === 'sfx') {
        opts.sfx = vl === 'off' || vl === 'no' || vl === 'mute' ? 'none' : vl;
        explicit?.add('sfx');
    } else if (k === 'shutter') {
        opts.sfx = vl === 'off' || vl === 'no' || vl === 'false' ? 'none' : 'shutter';
        explicit?.add('sfx');
    } else if (k === 'mode') {
        opts.mode = vl === 'video' || vl === 'mp4' || vl === 'vid' ? 'video' : 'live';
        explicit?.add('mode');
    } else if (k === 'badge') {
        opts.badge = vl === 'on' || vl === 'true' || vl === '1' || vl === 'yes';
        explicit?.add('badge');
    } else if (k === 'start' || k === 'detik') {
        opts.start = parseTimestamp(v);
        explicit?.add('start');
    } else if (k === 'audio' || k === 'sound') {
        if (/^https?:\/\//i.test(v)) { opts.audioUrl = v; explicit?.add('audioUrl'); }
        else { opts.songQuery = v; explicit?.add('songQuery'); }
    } else if (k === 'lagu' || k === 'musik') {
        if (/^https?:\/\//i.test(v)) { opts.audioUrl = v; explicit?.add('audioUrl'); }
        else { opts.songQuery = v; explicit?.add('songQuery'); }
    }
}

function unwrapMediaMessage(msgObj) {
    if (!msgObj || typeof msgObj !== 'object') return null;
    let cur = msgObj;
    for (let i = 0; i < 4; i++) {
        if (cur?.viewOnceMessage?.message) cur = cur.viewOnceMessage.message;
        else if (cur?.viewOnceMessageV2?.message) cur = cur.viewOnceMessageV2.message;
        else if (cur?.ephemeralMessage?.message) cur = cur.ephemeralMessage.message;
        else if (cur?.documentWithCaptionMessage?.message) cur = cur.documentWithCaptionMessage.message;
        else break;
    }
    return cur;
}

function inspectIncomingMedia(m) {
    // Prioritize replied message first so explicit reply always wins
    const candidates = [m.quoted, m].filter(Boolean);
    for (const target of candidates) {
        const rawMsg = unwrapMediaMessage(target.message || target.msg);
        const mtype = target.mtype || '';
        const isQuoted = target === m.quoted;

        if (mtype === 'imageMessage' || rawMsg?.imageMessage) {
            return { kind: 'image', streamType: 'image', target, isQuoted, mediaObj: rawMsg?.imageMessage || target.msg };
        }
        if (mtype === 'videoMessage' || rawMsg?.videoMessage) {
            return { kind: 'video', streamType: 'video', target, isQuoted, mediaObj: rawMsg?.videoMessage || target.msg };
        }
        if (mtype === 'audioMessage' || rawMsg?.audioMessage) {
            return { kind: 'audio', streamType: 'audio', target, isQuoted, mediaObj: rawMsg?.audioMessage || target.msg };
        }
        if (mtype === 'documentMessage' || rawMsg?.documentMessage) {
            const doc = rawMsg?.documentMessage || target.msg;
            const mime = String(doc?.mimetype || '').toLowerCase();
            if (mime.startsWith('image/')) return { kind: 'image', streamType: 'document', target, isQuoted, mediaObj: doc };
            if (mime.startsWith('video/')) return { kind: 'video', streamType: 'document', target, isQuoted, mediaObj: doc };
            if (mime.startsWith('audio/')) return { kind: 'audio', streamType: 'document', target, isQuoted, mediaObj: doc };
        }
    }
    return null;
}

async function downloadMediaInfo(info, client) {
    if (!info) return null;
    if (typeof info.target?.download === 'function') {
        try {
            const buf = await info.target.download();
            if (Buffer.isBuffer(buf) && buf.length) return buf;
        } catch {}
    }
    if (typeof client?.downloadMediaMessage === 'function') {
        try {
            const buf = await client.downloadMediaMessage(info.target);
            if (Buffer.isBuffer(buf) && buf.length) return buf;
        } catch {}
    }
    if (info.mediaObj) {
        const stream = await downloadContentFromMessage(info.mediaObj, info.streamType);
        const chunks = [];
        for await (const chunk of stream) chunks.push(chunk);
        const buf = Buffer.concat(chunks);
        if (buf.length) return buf;
    }
    throw new Error('Gagal mengunduh media dari WhatsApp.');
}

async function sendNativeLivePhoto(client, chat, imageBuffer, videoBuffer) {
    const [imageMedia, videoMedia] = await Promise.all([
        prepareWAMessageMedia({ image: imageBuffer }, { upload: client.waUploadToServer }),
        prepareWAMessageMedia({ video: videoBuffer }, { upload: client.waUploadToServer })
    ]);

    const imgMsg = generateWAMessageFromContent(
        chat,
        {
            imageMessage: {
                ...imageMedia.imageMessage,
                contextInfo: {
                    pairedMediaType: 5,
                    statusSourceType: 0
                }
            }
        },
        { userJid: client.user.id }
    );

    await client.relayMessage(chat, imgMsg.message, { messageId: imgMsg.key.id });

    await client.relayMessage(
        chat,
        {
            videoMessage: {
                ...videoMedia.videoMessage,
                contextInfo: {
                    pairedMediaType: 6,
                    statusSourceType: 0
                }
            },
            messageContextInfo: {
                messageAssociation: {
                    associationType: 12,
                    parentMessageKey: imgMsg.key
                }
            }
        },
        {}
    );
}

function buildUsageCard(p, cmd, session) {
    const lines = [
        '╭──〔 *ʟɪᴠᴇ ᴘʜᴏᴛᴏ ɪᴏs • ᴄᴀᴍᴇʀᴀ ᴇᴅɪᴛɪᴏɴ* 〕──╮',
        '│',
        '│ Buat *Live Photo ala Kamera iOS* dari *video*',
        '│ dengan kata-kata estetik & *audio reply*.',
        '│ _Durasi otomatis mengikuti durasi audio yang di-reply._',
        '│',
        '│ *Cara Pakai (Wajib 2 Langkah):*',
        `│ 1️⃣ *Reply Video* + masukkan kata-kata:`,
        `│    \`${p}${cmd} bersaing? // engga dulu ah...\``,
        `│    _(pakai Enter atau \`//\` untuk baris baru)_`,
        `│ 2️⃣ *Reply Audio / Voice Note* dengan:`,
        `│    \`${p}${cmd}\``,
        `│    _(otomatis render mengikuti durasi audio)_`,
        '│',
        '│ *Opsi Kustomisasi (Opsional):*',
        '│ ◦ `tone=ios|vivid|warm|cool|bw|raw` — warna kamera',
        '│ ◦ `style=ios|glass|classic|box` — gaya teks',
        '│ ◦ `pos=top|mid|bot` — posisi teks',
        '│ ◦ `ratio=auto|9:16|3:4|4:5|1:1` — rasio frame',
        '│ ◦ `sfx=ios|live|chime|none` — suara shutter iOS',
        '│ ◦ `start=0:15` — mulai audio dari detik ke-X',
        '│ ◦ `--video` — kirim sebagai video MP4 biasa',
        '│ ◦ `--badge` — tampilkan badge `◉ LIVE` iOS',
        `│ ◦ \`${p}${cmd} reset\` — hapus sesi tersimpan`
    ];
    if (session?.media) {
        lines.push('│');
        lines.push('│ *Sesi Tersimpan (Menunggu Reply Audio):*');
        const durLabel = session.videoDuration ? ` (${session.videoDuration.toFixed(1)}s)` : '';
        lines.push(`│ ◦ Video: ✅ Siap${durLabel}`);
        if (session.quoteText) {
            const preview = session.quoteText.replace(/\n+/g, ' / ').slice(0, 40);
            lines.push(`│ ◦ Teks: "${preview}${session.quoteText.length > 40 ? '...' : ''}"`);
        }
        lines.push(`│ ◦ Lanjut: *Reply audio/VN* dengan \`${p}${cmd}\``);
    }
    lines.push('╰────────────────────────────────────────╯');
    return lines.join('\n');
}

/**
 * Core exportable generator so tests or other modules can call it directly.
 */
export async function createIosLivePhoto({
    mediaBuffer,
    mediaType = 'image',
    quoteText = '',
    audioBuffer = null,
    audioUrl = null,
    songQuery = null,
    startSec = 0,
    dur = null,
    tone = 'ios',
    style = 'ios',
    pos = 'mid',
    ratio = 'auto',
    sfx = null,
    badge = false
}) {
    const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'liveios-'));
    try {
        let customAudioPath = null;
        let audioLabel = null;
        let customAudioDuration = 0;

        if (Buffer.isBuffer(audioBuffer) && audioBuffer.length > 0) {
            customAudioPath = path.join(workDir, 'user_audio.bin');
            fs.writeFileSync(customAudioPath, audioBuffer);
            audioLabel = 'Audio WhatsApp';
        } else if (audioUrl || songQuery) {
            const extAudio = await resolveExternalAudio({ audioUrl, songQuery, workDir });
            if (extAudio) {
                customAudioPath = extAudio.filePath;
                audioLabel = extAudio.label;
            }
        }

        if (customAudioPath && fs.existsSync(customAudioPath)) {
            try {
                const audioInfo = await probeMedia(customAudioPath);
                if (audioInfo?.duration > 0) {
                    customAudioDuration = audioInfo.duration;
                }
            } catch {}
        }

        let outMp4, width, height, finalDuration;
        let resolvedSfx = sfx;

        if (mediaType === 'video') {
            const videoInputPath = path.join(workDir, 'input_video.mp4');
            fs.writeFileSync(videoInputPath, mediaBuffer);
            const info = await probeMedia(videoInputPath);

            if (customAudioPath && customAudioDuration > 0) {
                // Duration strictly follows the replied audio duration (trimmed by startSec if any)
                const audioAvail = Math.max(1.0, customAudioDuration - (startSec || 0));
                finalDuration = dur ? Math.max(1.0, Math.min(90, dur)) : Math.max(1.0, Math.min(90, audioAvail));
            } else {
                const availDur = Math.max(1.5, (info.duration || 3.0) - (startSec || 0));
                const defaultDur = availDur <= 6.0 ? availDur : 3.5;
                finalDuration = dur ? Math.min(dur, availDur) : defaultDur;
                finalDuration = Math.max(1.5, Math.min(90, finalDuration));
            }

            if (!resolvedSfx) {
                // Keep original or custom audio pure unless neither exists
                resolvedSfx = !customAudioPath && !info.hasAudio ? 'ios' : 'none';
            }

            const finalAudioPath = await buildFinalAudio({
                workDir,
                duration: finalDuration,
                customAudioPath,
                videoHasAudio: info.hasAudio,
                videoInputPath,
                startSec: customAudioPath ? startSec : 0,
                sfxProfile: resolvedSfx
            });

            const rendered = await renderVideoToLiveVideo({
                videoInputPath,
                probeInfo: info,
                workDir,
                quoteText,
                duration: finalDuration,
                startSec: customAudioPath ? 0 : startSec,
                tone,
                style,
                pos,
                ratio,
                badge,
                finalAudioPath
            });
            ({ outMp4, width, height } = rendered);
        } else {
            // Static photo -> authentic 3s (or custom dur) iOS Live Photo
            finalDuration = dur ? Math.max(2, Math.min(12, dur)) : (customAudioPath ? 5.0 : 3.0);

            if (!resolvedSfx) {
                // Default iOS camera sound when creating from photo with no custom audio
                resolvedSfx = customAudioPath ? 'none' : 'ios';
            }

            const finalAudioPath = await buildFinalAudio({
                workDir,
                duration: finalDuration,
                customAudioPath,
                videoHasAudio: false,
                videoInputPath: null,
                startSec,
                sfxProfile: resolvedSfx
            });

            const rendered = await renderPhotoToLiveVideo({
                imageBuffer: mediaBuffer,
                workDir,
                quoteText,
                duration: finalDuration,
                fps: 30,
                tone,
                style,
                pos,
                ratio,
                badge,
                finalAudioPath
            });
            ({ outMp4, width, height } = rendered);
        }

        const videoBuffer = fs.readFileSync(outMp4);
        const keyframeBuffer = await extractKeyFrameJpg(outMp4, finalDuration, workDir);

        return {
            imageBuffer: keyframeBuffer,
            videoBuffer,
            width,
            height,
            duration: finalDuration,
            audioLabel: audioLabel || (resolvedSfx !== 'none' ? `Kamera iOS (${resolvedSfx})` : 'Original'),
            size: videoBuffer.length
        };
    } finally {
        fs.rmSync(workDir, { recursive: true, force: true });
    }
}

const handler = async (m, { conn, rzx, sock, text, prefix, command, reply, Reply }) => {
    const client = rzx || sock || conn;
    const sendReply = Reply || reply || ((msg) => client.sendMessage(m.chat, { text: String(msg) }, { quoted: m }));
    const p = prefix || '.';
    const cmd = command || 'liveios';
    const sender = m.sender || m.chat;

    const react = async (emoji) => {
        try {
            await client.sendMessage(m.chat, { react: { text: emoji, key: m.key } });
        } catch {}
    };

    cleanupSessions();
    const raw = String(text || '').trim();
    const exactLower = raw.toLowerCase();

    // Session reset command (exact subcommand only so quotes starting with these words still work)
    if (['reset', 'clear', 'hapus', 'batal'].includes(exactLower)) {
        sessions.delete(sender);
        return sendReply('✅ Sesi video & kata-kata *Live Photo iOS* berhasil dibersihkan.');
    }

    const incoming = inspectIncomingMedia(m);
    const existingSess = sessions.get(sender);

    // Reject image: Live Photo iOS requires replying to a video first
    if (incoming?.kind === 'image') {
        return sendReply(
            `⚠️ *Wajib Reply Video Terlebih Dahulu!*\n\n` +
            `Fitur \`${p}${cmd}\` hanya menerima *video* (bukan foto) sebagai media Live Photo.\n\n` +
            `*Langkah 1:* Reply *video* dengan \`${p}${cmd} <kata-kata>\`\n` +
            `*Langkah 2:* Reply *audio / VN* dengan \`${p}${cmd}\`\n` +
            `_(Durasi otomatis mengikuti durasi audio yang di-reply)_`
        );
    }

    // STEP 1: Reply video + input kata-kata (saves video & quote to session, then waits for audio reply)
    if (incoming?.kind === 'video') {
        if (!incoming.isQuoted) {
            return sendReply(
                `⚠️ *Wajib Reply Video Terlebih Dahulu!*\n\n` +
                `Silakan *reply* pesan video yang ingin dijadikan Live Photo dengan:\n` +
                `\`${p}${cmd} kata-kata kamu di sini\`\n\n` +
                `Setelah video & kata-kata tersimpan, lanjut *reply audio / VN* dengan \`${p}${cmd}\`.`
            );
        }

        const { quoteText, opts } = parseCommandInput(raw);
        if (!quoteText) {
            return sendReply(
                `⚠️ *Kata-kata Wajib Diisi!*\n\n` +
                `Reply video tersebut dengan menyertakan kata-kata:\n` +
                `\`${p}${cmd} bersaing? // engga dulu ah...\`\n` +
                `_(pakai Enter atau \`//\` untuk baris baru)_`
            );
        }

        await react('⏳');
        try {
            const videoBuf = await downloadMediaInfo(incoming, client);
            if (!Buffer.isBuffer(videoBuf) || !videoBuf.length) {
                throw new Error('Video tidak terbaca atau kosong.');
            }

            let videoDur = 0;
            const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'liveios-probe-'));
            try {
                const probePath = path.join(tmpDir, 'v.mp4');
                fs.writeFileSync(probePath, videoBuf);
                const vInfo = await probeMedia(probePath);
                videoDur = vInfo?.duration || 0;
            } catch {} finally {
                fs.rmSync(tmpDir, { recursive: true, force: true });
            }

            const sess = getSession(sender);
            sess.media = videoBuf;
            sess.mediaType = 'video';
            sess.videoDuration = videoDur;
            sess.quoteText = quoteText;
            sess.opts = opts;

            const previewText = quoteText.replace(/\n+/g, ' / ');
            await react('✅');
            return sendReply(
                `╭──〔 *ʟɪᴠᴇ ɪᴏs • ʟᴀɴɢᴋᴀʜ 1/2 sᴇʟᴇsᴀɪ* 〕──╮\n` +
                `│ ✅ *Video tersimpan:* ${formatBytes(videoBuf.length)}${videoDur ? ` (${videoDur.toFixed(1)}s)` : ''}\n` +
                `│ 📝 *Kata-kata:* ${previewText.slice(0, 70)}${previewText.length > 70 ? '...' : ''}\n` +
                `│\n` +
                `│ *Langkah 2 (Wajib):*\n` +
                `│ Reply *Audio / Voice Note* dengan:\n` +
                `│ \`${p}${cmd}\`\n` +
                `│ _(durasi Live Photo otomatis mengikuti durasi audio)_\n` +
                `│ _(sesi berlaku 10 menit, ketik \`${p}${cmd} reset\` untuk batal)_\n` +
                `╰──────────────────────────────────────╯`
            );
        } catch (err) {
            await react('❌');
            return sendReply(`❌ Gagal menyimpan video: ${err?.message || err}`);
        }
    }

    // STEP 2: Reply audio -> render Live Photo using saved video + quote, duration following replied audio
    if (incoming?.kind === 'audio') {
        if (!incoming.isQuoted) {
            return sendReply(
                `⚠️ *Wajib Reply Audio / Voice Note!*\n\n` +
                `Silakan *reply* pesan audio atau voice note dengan \`${p}${cmd}\`.`
            );
        }

        if (!existingSess?.media || existingSess.mediaType !== 'video') {
            return sendReply(
                `⚠️ *Wajib Reply Video Terlebih Dahulu!*\n\n` +
                `Kamu belum memilih video untuk dijadikan Live Photo.\n\n` +
                `*Langkah 1:* Reply *video* dengan \`${p}${cmd} <kata-kata>\`\n` +
                `*Langkah 2:* Baru reply *audio / VN* dengan \`${p}${cmd}\`\n` +
                `_(Durasi otomatis mengikuti durasi audio yang di-reply)_`
            );
        }

        const step2 = parseCommandInput(raw);
        const finalQuoteText = step2.quoteText || existingSess.quoteText || '';
        if (!finalQuoteText.trim()) {
            return sendReply(
                `⚠️ *Kata-kata Wajib Diisi!*\n\n` +
                `Reply audio tersebut dengan:\n` +
                `\`${p}${cmd} kata-kata kamu di sini\``
            );
        }

        // Merge saved step-1 options with any explicit overrides passed at step-2
        const mergedOpts = { ...(existingSess.opts || step2.opts) };
        for (const key of step2.explicit) {
            mergedOpts[key] = step2.opts[key];
        }

        if (activeUsers.has(sender)) {
            return sendReply('⏳ Proses *Live Photo iOS* kamu masih berjalan, tunggu sebentar ya...');
        }

        activeUsers.add(sender);
        await react('⏳');

        try {
            const audioBuffer = await downloadMediaInfo(incoming, client);
            if (!Buffer.isBuffer(audioBuffer) || !audioBuffer.length) {
                throw new Error('Audio tidak terbaca atau kosong.');
            }

            const result = await createIosLivePhoto({
                mediaBuffer: existingSess.media,
                mediaType: 'video',
                quoteText: finalQuoteText,
                audioBuffer,
                audioUrl: null,
                songQuery: null,
                startSec: mergedOpts.start || 0,
                dur: mergedOpts.dur || null,
                tone: mergedOpts.tone || 'ios',
                style: mergedOpts.style || 'ios',
                pos: mergedOpts.pos || 'mid',
                ratio: mergedOpts.ratio || 'auto',
                sfx: mergedOpts.sfx || null,
                badge: Boolean(mergedOpts.badge)
            });

            sessions.delete(sender);

            if (mergedOpts.mode === 'video') {
                const caption = [
                    '╭──〔 *ʟɪᴠᴇ ᴘʜᴏᴛᴏ ɪᴏs — ᴍᴘ4* 〕──╮',
                    `│ ◦ *Resolusi:* ${result.width}×${result.height} • 30fps`,
                    `│ ◦ *Durasi:* ${result.duration.toFixed(1)}s (${formatBytes(result.size)})`,
                    `│ ◦ *Audio:* ${result.audioLabel}`,
                    `│ ◦ *Kamera:* iOS ${(mergedOpts.tone || 'ios').toUpperCase()} Style`,
                    '╰────────────────────────────────╯'
                ].join('\n');

                await client.sendMessage(
                    m.chat,
                    {
                        video: result.videoBuffer,
                        mimetype: 'video/mp4',
                        width: result.width,
                        height: result.height,
                        seconds: Math.round(result.duration),
                        caption
                    },
                    { quoted: m }
                );
            } else {
                // Send authentic native WhatsApp iOS Live Photo (paired image + live video)
                await sendNativeLivePhoto(client, m.chat, result.imageBuffer, result.videoBuffer);
            }

            await react('✅');
        } catch (err) {
            console.error('[LIVEIOS ERROR]', err);
            await react('❌');
            return sendReply(`❌ *Gagal membuat Live Photo iOS*\n> ◦ ${err?.message || err}`);
        } finally {
            activeUsers.delete(sender);
        }
        return;
    }

    // No video/audio replied -> show clear usage card (and session reminder if video is already saved)
    return sendReply(buildUsageCard(p, cmd, existingSess));
};

handler.command = ['liveios', 'livephoto', 'fotolive', 'photoliveios', 'livequote'];
handler.help = ['liveios <kata-kata> (1. reply video + teks, 2. reply audio)'];
handler.tags = ['tools', 'convert'];
handler.limit = true;

export {
    generateIosCameraWav,
    renderOverlayPng,
    parseCommandInput
};

export default handler;
