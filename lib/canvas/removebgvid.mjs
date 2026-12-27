/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : 𝘾𝙍𝙀𝘼𝙏𝙊𝙍 : @rnzdzy_
 * © : 𝙒𝙃𝘼𝙏𝙎𝘼𝙋𝙋 : wa.me/6283165835004
 * © : 𝘾𝙃𝘼𝙉𝙉𝙀𝙇 : https://whatsapp.com/channel/0029Vb91zWW2UPBL81ZqwJ39
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import dns from 'dns/promises'
import net from 'net'
import axios from 'axios'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { createRequire } from 'module'
import { createCanvas, loadImage } from '@napi-rs/canvas'

const require = createRequire(import.meta.url)
const execFileAsync = promisify(execFile)

let AIRich = null
try {
    const mb = require('../../library/baileys-mbuilder/index')
    AIRich = mb?.AIRich || null
} catch (_) {}

let addExifToWebpFn = null
try {
    const eng = await import('../plugins.js')
    if (typeof eng?.addExifToWebp === 'function') {
        addExifToWebpFn = eng.addExifToWebp
    }
} catch (_) {}

const activeUserJobs = new Set()
let activeAiRenders = 0
const MAX_CONCURRENT_AI_RENDERS = 2

const MAX_SIZE_CHROMA_MB = 40
const MAX_SIZE_AI_MB = 25
const MAX_DUR_CHROMA_SEC = 60
const MAX_DUR_AI_SEC = 15
const MAX_DUR_STICKER_SEC = 8
const MAX_AI_FRAMES = 225
const AI_CONCURRENCY = 8

const PIXELCUT_MATTE_URL = 'https://api2.pixelcut.app/image/matte/v1'
const PIXELCUT_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    'x-client-version': 'web:pixa.com:4a5b0af2'
}

const COLOR_MAP = {
    green: '00ff00',
    hijau: '00ff00',
    greenscreen: '00ff00',
    gsout: '00ff00',
    bggreen: '00ff00',
    blue: '0000ff',
    biru: '0000ff',
    bluescreen: '0000ff',
    bsout: '0000ff',
    bgblue: '0000ff',
    black: '000000',
    hitam: '000000',
    gelap: '000000',
    white: 'ffffff',
    putih: 'ffffff',
    terang: 'ffffff',
    red: 'ff0000',
    merah: 'ff0000',
    yellow: 'ffff00',
    kuning: 'ffff00',
    cyan: '00ffff',
    magenta: 'ff00ff',
    pink: 'ff69b4',
    purple: '800080',
    ungu: '800080',
    orange: 'ff8800',
    oranye: 'ff8800',
    gray: '808080',
    grey: '808080',
    abu: '808080'
}

const pluginConfig = {
    name: 'removebgvid',
    alias: ['rmbgvid', 'nobgvid', 'hapusbgvid', 'greenscreen', 'rmgreenscreen', 'chromakey'],
    category: 'tools',
    description: 'Hapus latar belakang video (AI) atau hapus greenscreen/bluescreen/warna latar (Chroma Key) ke video transparan, stiker gerak, atau ganti background',
    usage: '.removebgvid [ai|gs|bs|key=#HEX] [webm|mov|sticker|green|black|white|#HEX|bg=URL]',
    example: '.removebgvid gs black',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
}

function formatBytes(bytes, decimals = 2) {
    if (!bytes || bytes <= 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)))
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(Math.max(0, decimals)))} ${sizes[i]}`
}

function formatDuration(sec) {
    const s = Math.max(0, Number(sec) || 0)
    if (s < 60) return `${s.toFixed(1)} dtk`
    const m = Math.floor(s / 60)
    const r = (s % 60).toFixed(0).padStart(2, '0')
    return `${m}:${r} mnt`
}

function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val))
}

function normalizeHex(raw) {
    if (!raw) return null
    const lower = String(raw).trim().toLowerCase()
    if (COLOR_MAP[lower]) return COLOR_MAP[lower]
    const clean = lower.replace(/^(#|0x)/, '')
    if (/^[0-9a-f]{6}$/.test(clean)) return clean
    if (/^[0-9a-f]{3}$/.test(clean)) {
        return clean.split('').map((c) => c + c).join('')
    }
    return null
}

function hexToRgb(hex) {
    const n = parseInt(hex, 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToHex(r, g, b) {
    const to2 = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')
    return `${to2(r)}${to2(g)}${to2(b)}`
}

function rgbToHsv(r, g, b) {
    const rn = r / 255
    const gn = g / 255
    const bn = b / 255
    const max = Math.max(rn, gn, bn)
    const min = Math.min(rn, gn, bn)
    const d = max - min
    let h = 0
    if (d !== 0) {
        if (max === rn) h = ((gn - bn) / d) % 6
        else if (max === gn) h = (bn - rn) / d + 2
        else h = (rn - gn) / d + 4
        h *= 60
        if (h < 0) h += 360
    }
    const s = max === 0 ? 0 : d / max
    return { h, s, v: max }
}

function isLowSaturationHex(hex) {
    const [r, g, b] = hexToRgb(hex)
    return Math.max(r, g, b) - Math.min(r, g, b) < 28
}

function isGreenHueHex(hex) {
    const [r, g, b] = hexToRgb(hex)
    const { h, s } = rgbToHsv(r, g, b)
    return s >= 0.25 && h >= 70 && h <= 170
}

function isBlueHueHex(hex) {
    const [r, g, b] = hexToRgb(hex)
    const { h, s } = rgbToHsv(r, g, b)
    return s >= 0.25 && h >= 190 && h <= 265
}

function isPrivateIp(ip) {
    if (!ip) return true
    if (net.isIPv4(ip)) {
        const parts = ip.split('.').map(Number)
        if (parts[0] === 10) return true
        if (parts[0] === 127) return true
        if (parts[0] === 0) return true
        if (parts[0] === 169 && parts[1] === 254) return true
        if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true
        if (parts[0] === 192 && parts[1] === 168) return true
        if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true
        return false
    }
    if (net.isIPv6(ip)) {
        const lower = ip.toLowerCase()
        if (lower === '::1' || lower === '::') return true
        if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) return true
        if (lower.startsWith('::ffff:')) return isPrivateIp(lower.slice(7))
        return false
    }
    return true
}

async function downloadSafeBgImage(urlStr, outPath) {
    let parsed
    try {
        parsed = new URL(urlStr)
    } catch {
        throw new Error('URL background gambar tidak valid.')
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) {
        throw new Error('URL background harus menggunakan http:// atau https://')
    }
    const host = parsed.hostname
    if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
        throw new Error('URL background tidak diizinkan.')
    }
    if (net.isIP(host)) {
        if (isPrivateIp(host)) throw new Error('URL background menuju alamat jaringan lokal tidak diizinkan.')
    } else {
        const addrs = await dns.lookup(host, { all: true }).catch(() => [])
        if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) {
            throw new Error('Host URL background tidak valid atau mengarah ke jaringan lokal.')
        }
    }

    const res = await axios.get(urlStr, {
        responseType: 'arraybuffer',
        timeout: 25000,
        maxContentLength: 12 * 1024 * 1024,
        maxRedirects: 3,
        headers: {
            'User-Agent': PIXELCUT_HEADERS['User-Agent']
        }
    })
    const ct = String(res.headers?.['content-type'] || '').toLowerCase()
    const buf = Buffer.from(res.data || [])
    if (!buf.length) throw new Error('Gambar background kosong.')
    if (ct && !ct.includes('image/') && !ct.includes('octet-stream')) {
        throw new Error('URL background bukan file gambar yang valid.')
    }
    const img = await loadImage(buf)
    const c = createCanvas(img.width, img.height)
    c.getContext('2d').drawImage(img, 0, 0)
    fs.writeFileSync(outPath, c.toBuffer('image/png'))
    return outPath
}

export function parseOptions(rawText = '', command = 'removebgvid') {
    const cmdLower = String(command || '').toLowerCase()
    const isGsAlias = ['greenscreen', 'rmgreenscreen', 'chromakey'].includes(cmdLower)

    const opts = {
        mode: isGsAlias ? 'greenscreen' : 'auto',
        modeExplicit: isGsAlias,
        keyColor: null,
        output: 'webm',
        bgColor: null,
        bgUrl: null,
        similarity: null,
        blend: null,
        despill: true,
        fps: null,
        trim: false
    }

    const tokens = String(rawText || '').trim().split(/\s+/).filter(Boolean)
    for (const rawTok of tokens) {
        const tok = rawTok.trim()
        const lower = tok.toLowerCase()

        if (lower.includes('=')) {
            const eqIdx = tok.indexOf('=')
            const k = tok.slice(0, eqIdx).toLowerCase()
            const v = tok.slice(eqIdx + 1).trim()
            const vLower = v.toLowerCase()

            if (['key', 'warna', 'color', 'hapus', 'chroma'].includes(k)) {
                const hex = normalizeHex(vLower)
                if (hex) {
                    opts.keyColor = hex
                    opts.mode = isGreenHueHex(hex) ? 'greenscreen' : isBlueHueHex(hex) ? 'bluescreen' : 'colorkey'
                    opts.modeExplicit = true
                }
                continue
            }
            if (['bg', 'background', 'latar', 'out', 'output', 'format'].includes(k)) {
                if (/^https?:\/\//i.test(v)) {
                    opts.output = 'mp4'
                    opts.bgUrl = v
                    opts.bgColor = null
                } else if (['webm', 'transparan', 'transparent', 'alpha', 'nobg', 'none'].includes(vLower)) {
                    opts.output = 'webm'
                    opts.bgColor = null
                    opts.bgUrl = null
                } else if (['mov', 'quicktime', 'prores', 'qtrle'].includes(vLower)) {
                    opts.output = 'mov'
                    opts.bgColor = null
                    opts.bgUrl = null
                } else if (['sticker', 'stiker', 'webp', 's'].includes(vLower)) {
                    opts.output = 'sticker'
                    opts.bgColor = null
                    opts.bgUrl = null
                } else {
                    const hex = normalizeHex(vLower)
                    if (hex) {
                        opts.output = 'mp4'
                        opts.bgColor = hex
                        opts.bgUrl = null
                    }
                }
                continue
            }
            if (['sim', 'sens', 'similarity', 'tol', 'toleransi'].includes(k)) {
                const n = parseFloat(v.replace(',', '.'))
                if (Number.isFinite(n)) {
                    opts.similarity = clamp(n > 1 ? n / 100 : n, 0.03, 0.75)
                }
                continue
            }
            if (['blend', 'soft', 'feather', 'halus'].includes(k)) {
                const n = parseFloat(v.replace(',', '.'))
                if (Number.isFinite(n)) {
                    opts.blend = clamp(n > 1 ? n / 100 : n, 0.0, 0.5)
                }
                continue
            }
            if (['despill', 'spill'].includes(k)) {
                opts.despill = !['0', 'off', 'false', 'no', 'mati'].includes(vLower)
                continue
            }
            if (k === 'fps') {
                const n = parseInt(v, 10)
                if (Number.isFinite(n)) opts.fps = clamp(n, 8, 24)
                continue
            }
            continue
        }

        if (/^https?:\/\//i.test(tok)) {
            opts.output = 'mp4'
            opts.bgUrl = tok
            opts.bgColor = null
            continue
        }

        if (['auto'].includes(lower)) {
            opts.mode = 'auto'
            opts.modeExplicit = true
            continue
        }
        if (['ai', 'autoai', 'matte', 'vid', 'video'].includes(lower)) {
            opts.mode = 'ai'
            opts.modeExplicit = true
            continue
        }
        if (['gs', 'greenscreen', 'chroma', 'chromakey', 'hapusgs'].includes(lower)) {
            opts.mode = 'greenscreen'
            opts.modeExplicit = true
            continue
        }
        if (['bs', 'bluescreen', 'hapusbs'].includes(lower)) {
            opts.mode = 'bluescreen'
            opts.modeExplicit = true
            continue
        }

        if (['trim', 'potong', 'cut'].includes(lower)) {
            opts.trim = true
            continue
        }
        if (['nodespill', 'nospill'].includes(lower)) {
            opts.despill = false
            continue
        }

        if (['webm', 'transparan', 'transparent', 'alpha', 'nobg'].includes(lower)) {
            opts.output = 'webm'
            opts.bgColor = null
            opts.bgUrl = null
            continue
        }
        if (['mov', 'quicktime', 'prores', 'qtrle'].includes(lower)) {
            opts.output = 'mov'
            opts.bgColor = null
            opts.bgUrl = null
            continue
        }
        if (['sticker', 'stiker', 'webp', 's'].includes(lower)) {
            opts.output = 'sticker'
            opts.bgColor = null
            opts.bgUrl = null
            continue
        }

        const bgHex = normalizeHex(lower)
        if (bgHex) {
            opts.output = 'mp4'
            opts.bgColor = bgHex
            opts.bgUrl = null
            continue
        }
    }

    return opts
}

export async function probeVideo(filePath) {
    const { stdout } = await execFileAsync('ffprobe', [
        '-v', 'error',
        '-show_entries', 'format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,avg_frame_rate,pix_fmt',
        '-of', 'json',
        filePath
    ], { timeout: 25000, maxBuffer: 5 * 1024 * 1024 })

    const parsed = JSON.parse(stdout || '{}')
    const streams = Array.isArray(parsed.streams) ? parsed.streams : []
    const vStream = streams.find((s) => s.codec_type === 'video')
    const aStream = streams.find((s) => s.codec_type === 'audio')
    if (!vStream) throw new Error('File tidak memiliki stream video yang valid.')

    const parseFps = (rate) => {
        if (!rate || rate === '0/0') return 0
        const [num, den] = String(rate).split('/').map(Number)
        if (!num || !den) return 0
        return num / den
    }
    const fps = parseFps(vStream.avg_frame_rate) || parseFps(vStream.r_frame_rate) || 24
    const duration = Number(parsed.format?.duration || 0)
    const size = Number(parsed.format?.size || 0)

    return {
        width: Number(vStream.width || 0),
        height: Number(vStream.height || 0),
        fps: clamp(fps, 5, 60),
        duration,
        size,
        hasAudio: Boolean(aStream),
        codec: vStream.codec_name || ''
    }
}

function medianOf(arr) {
    if (!arr.length) return 0
    const sorted = arr.slice().sort((a, b) => a - b)
    return sorted[Math.floor(sorted.length / 2)]
}

export async function detectChromaScreen(inputPath, durationSec, workDir) {
    const dur = Math.max(0.5, Number(durationSec) || 1)
    const timestamps = dur <= 1.2
        ? [0]
        : [dur * 0.15, dur * 0.5, Math.min(dur - 0.1, dur * 0.85)]

    let totalBorder = 0
    const greenR = [], greenG = [], greenB = []
    const blueR = [], blueG = [], blueB = []

    for (let idx = 0; idx < timestamps.length; idx++) {
        const samplePath = path.join(workDir, `probe_${idx}.png`)
        try {
            await execFileAsync('ffmpeg', [
                '-y',
                '-ss', timestamps[idx].toFixed(2),
                '-i', inputPath,
                '-vframes', '1',
                '-vf', "scale='min(240,iw)':-2",
                samplePath
            ], { timeout: 20000, maxBuffer: 5 * 1024 * 1024 })
        } catch {
            continue
        }
        if (!fs.existsSync(samplePath)) continue

        try {
            const img = await loadImage(samplePath)
            const w = img.width
            const h = img.height
            const canvas = createCanvas(w, h)
            const ctx = canvas.getContext('2d')
            ctx.drawImage(img, 0, 0)
            const data = ctx.getImageData(0, 0, w, h).data

            const bx = Math.max(2, Math.floor(w * 0.1))
            const by = Math.max(2, Math.floor(h * 0.1))

            for (let y = 0; y < h; y += 2) {
                for (let x = 0; x < w; x += 2) {
                    const onBorder = x < bx || x >= w - bx || y < by || y >= h - by
                    if (!onBorder) continue

                    totalBorder++
                    const off = (y * w + x) * 4
                    const r = data[off]
                    const g = data[off + 1]
                    const b = data[off + 2]
                    const { h: hue, s, v } = rgbToHsv(r, g, b)

                    if (hue >= 80 && hue <= 160 && s >= 0.42 && v >= 0.26 && g > r + 32 && g > b + 32) {
                        greenR.push(r)
                        greenG.push(g)
                        greenB.push(b)
                    } else if (hue >= 205 && hue <= 255 && s >= 0.62 && v >= 0.30 && b > r + 55 && b > g + 40) {
                        blueR.push(r)
                        blueG.push(g)
                        blueB.push(b)
                    }
                }
            }
        } catch {
        }
    }

    const greenRatio = totalBorder > 0 ? greenR.length / totalBorder : 0
    const blueRatio = totalBorder > 0 ? blueR.length / totalBorder : 0

    return {
        greenRatio,
        blueRatio,
        detectedType:
            greenRatio >= 0.42 && greenRatio >= blueRatio
                ? 'greenscreen'
                : blueRatio >= 0.50
                  ? 'bluescreen'
                  : 'none',
        greenHex: greenR.length ? rgbToHex(medianOf(greenR), medianOf(greenG), medianOf(greenB)) : '00ff00',
        blueHex: blueR.length ? rgbToHex(medianOf(blueR), medianOf(blueG), medianOf(blueB)) : '0000ff'
    }
}

async function removeBgFrame(frameBuf, attempt = 1) {
    const blob = new Blob([frameBuf], { type: 'image/jpeg' })
    const form = new FormData()
    form.append('image', blob, 'frame.jpg')
    form.append('format', 'png')
    form.append('model', 'v1')

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 35000)

    try {
        const res = await fetch(PIXELCUT_MATTE_URL, {
            method: 'POST',
            headers: PIXELCUT_HEADERS,
            body: form,
            signal: controller.signal
        })
        clearTimeout(timer)

        if (!res.ok) {
            if ((res.status === 429 || res.status >= 500) && attempt < 4) {
                await new Promise((r) => setTimeout(r, 700 * attempt + Math.random() * 400))
                return removeBgFrame(frameBuf, attempt + 1)
            }
            throw new Error(`AI Matte HTTP ${res.status}`)
        }

        const outBuf = Buffer.from(await res.arrayBuffer())
        const isPng = outBuf.length > 64 &&
            outBuf[0] === 0x89 && outBuf[1] === 0x50 && outBuf[2] === 0x4e && outBuf[3] === 0x47
        if (!isPng) {
            if (attempt < 3) {
                await new Promise((r) => setTimeout(r, 600 * attempt))
                return removeBgFrame(frameBuf, attempt + 1)
            }
            throw new Error('Respons AI bukan PNG transparan yang valid.')
        }
        return outBuf
    } catch (err) {
        clearTimeout(timer)
        if (attempt < 4) {
            await new Promise((r) => setTimeout(r, 700 * attempt))
            return removeBgFrame(frameBuf, attempt + 1)
        }
        throw err
    }
}

function buildKeyFilterChain({ keyHex, useColorKey, similarity, blend, despillType }) {
    const sim = similarity.toFixed(2)
    const bld = blend.toFixed(2)
    const parts = ['format=rgba']
    if (useColorKey) {
        parts.push(`colorkey=0x${keyHex}:${sim}:${bld}`)
    } else {
        parts.push(`chromakey=0x${keyHex}:${sim}:${bld}`)
        if (despillType === 'green' || despillType === 'blue') {
            parts.push(`despill=type=${despillType}:mix=0.55:expand=0`)
        }
    }
    return parts.join(',')
}

function computeTargetDimensions(origW, origH, maxDim) {
    let w = Math.max(2, Number(origW) || 720)
    let h = Math.max(2, Number(origH) || 720)
    const longest = Math.max(w, h)
    if (longest > maxDim) {
        const scale = maxDim / longest
        w = Math.round(w * scale)
        h = Math.round(h * scale)
    }
    w = Math.max(2, Math.floor(w / 2) * 2)
    h = Math.max(2, Math.floor(h / 2) * 2)
    return { w, h }
}

async function encodeChromaVideo({
    inputPath,
    workDir,
    probe,
    keyChain,
    output,
    bgColor,
    bgImagePath,
    maxDurSec
}) {
    const effectiveDur = maxDurSec && probe.duration > maxDurSec ? maxDurSec : null
    const trimArgs = effectiveDur ? ['-t', effectiveDur.toFixed(3)] : []
    const outWMax = output === 'mov' ? 1080 : 1280
    const { w, h } = computeTargetDimensions(probe.width, probe.height, outWMax)
    const targetFps = clamp(Math.round(probe.fps), 10, 30)

    if (output === 'webm') {
        const outPath = path.join(workDir, 'output.webm')
        const vf = `${keyChain},scale=${w}:${h}:flags=lanczos,format=yuva420p`
        const args = [
            '-y',
            '-i', inputPath,
            ...trimArgs,
            '-vf', vf,
            '-r', String(targetFps),
            '-c:v', 'libvpx-vp9',
            '-pix_fmt', 'yuva420p',
            '-auto-alt-ref', '0',
            '-deadline', 'realtime',
            '-cpu-used', '4',
            '-crf', '30',
            '-b:v', '0',
            ...(probe.hasAudio ? ['-c:a', 'libopus', '-b:a', '128k'] : ['-an']),
            outPath
        ]
        await execFileAsync('ffmpeg', args, { timeout: 240000, maxBuffer: 20 * 1024 * 1024 })
        return { outPath, width: w, height: h, fps: targetFps }
    }

    if (output === 'mov') {
        const outPath = path.join(workDir, 'output.mov')
        const vf = `${keyChain},scale=${w}:${h}:flags=lanczos`
        const args = [
            '-y',
            '-i', inputPath,
            ...trimArgs,
            '-vf', vf,
            '-r', String(targetFps),
            '-c:v', 'qtrle',
            '-pix_fmt', 'argb',
            ...(probe.hasAudio ? ['-c:a', 'aac', '-b:a', '128k'] : ['-an']),
            outPath
        ]
        await execFileAsync('ffmpeg', args, { timeout: 240000, maxBuffer: 20 * 1024 * 1024 })
        return { outPath, width: w, height: h, fps: targetFps }
    }

    if (output === 'sticker') {
        const outPath = path.join(workDir, 'output.webp')
        const stickerDur = Math.min(probe.duration || MAX_DUR_STICKER_SEC, MAX_DUR_STICKER_SEC)
        const encodeSticker = async (fpsVal, qVal) => {
            const vf = `fps=${fpsVal},${keyChain},scale=512:512:force_original_aspect_ratio=decrease:flags=lanczos,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000`
            await execFileAsync('ffmpeg', [
                '-y',
                '-i', inputPath,
                '-t', stickerDur.toFixed(3),
                '-vf', vf,
                '-c:v', 'libwebp_anim',
                '-lossless', '0',
                '-compression_level', '4',
                '-q:v', String(qVal),
                '-loop', '0',
                '-an',
                '-vsync', '0',
                outPath
            ], { timeout: 120000, maxBuffer: 20 * 1024 * 1024 })
        }
        await encodeSticker(12, 62)
        if (fs.existsSync(outPath) && fs.statSync(outPath).size > 950 * 1024) {
            await encodeSticker(10, 42)
        }
        if (fs.existsSync(outPath) && fs.statSync(outPath).size > 950 * 1024) {
            await encodeSticker(8, 28)
        }
        return { outPath, width: 512, height: 512, fps: 12 }
    }

    const outPath = path.join(workDir, 'output.mp4')
    if (bgImagePath) {
        const filterComplex =
            `[0:v]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1[bg];` +
            `[1:v]${keyChain},scale=${w}:${h}:flags=lanczos[fg];` +
            `[bg][fg]overlay=shortest=1:format=auto,format=yuv420p[out]`
        const args = [
            '-y',
            '-loop', '1',
            '-i', bgImagePath,
            '-i', inputPath,
            ...trimArgs,
            '-filter_complex', filterComplex,
            '-map', '[out]',
            ...(probe.hasAudio ? ['-map', '1:a?', '-c:a', 'aac', '-b:a', '128k'] : ['-an']),
            '-r', String(targetFps),
            '-c:v', 'libx264',
            '-preset', 'veryfast',
            '-crf', '21',
            '-pix_fmt', 'yuv420p',
            '-movflags', '+faststart',
            outPath
        ]
        await execFileAsync('ffmpeg', args, { timeout: 240000, maxBuffer: 20 * 1024 * 1024 })
    } else {
        const hex = bgColor || '00ff00'
        const filterComplex =
            `[1:v]${keyChain},scale=${w}:${h}:flags=lanczos[fg];` +
            `[0:v][fg]overlay=shortest=1:format=auto,format=yuv420p[out]`
        const args = [
            '-y',
            '-f', 'lavfi',
            '-i', `color=c=0x${hex}:s=${w}x${h}:r=${targetFps}`,
            '-i', inputPath,
            ...trimArgs,
            '-filter_complex', filterComplex,
            '-map', '[out]',
            ...(probe.hasAudio ? ['-map', '1:a?', '-c:a', 'aac', '-b:a', '128k'] : ['-an']),
            '-r', String(targetFps),
            '-c:v', 'libx264',
            '-preset', 'veryfast',
            '-crf', '21',
            '-pix_fmt', 'yuv420p',
            '-movflags', '+faststart',
            outPath
        ]
        await execFileAsync('ffmpeg', args, { timeout: 240000, maxBuffer: 20 * 1024 * 1024 })
    }

    return { outPath, width: w, height: h, fps: targetFps }
}

async function encodeAiMatteFrames({
    mattePattern,
    inputPath,
    workDir,
    probe,
    width,
    height,
    fps,
    effectiveDur,
    output,
    bgColor,
    bgImagePath
}) {
    const audioTrim = effectiveDur ? ['-t', effectiveDur.toFixed(3)] : []

    if (output === 'webm') {
        const outPath = path.join(workDir, 'output.webm')
        const args = [
            '-y',
            '-framerate', String(fps),
            '-i', mattePattern,
            ...(probe.hasAudio ? [...audioTrim, '-i', inputPath] : []),
            '-map', '0:v:0',
            ...(probe.hasAudio ? ['-map', '1:a:0?', '-shortest', '-c:a', 'libopus', '-b:a', '128k'] : ['-an']),
            '-vf', `scale=${width}:${height}:flags=lanczos,format=yuva420p`,
            '-c:v', 'libvpx-vp9',
            '-pix_fmt', 'yuva420p',
            '-auto-alt-ref', '0',
            '-deadline', 'realtime',
            '-cpu-used', '4',
            '-crf', '30',
            '-b:v', '0',
            outPath
        ]
        await execFileAsync('ffmpeg', args, { timeout: 240000, maxBuffer: 20 * 1024 * 1024 })
        return { outPath, width, height, fps }
    }

    if (output === 'mov') {
        const outPath = path.join(workDir, 'output.mov')
        const args = [
            '-y',
            '-framerate', String(fps),
            '-i', mattePattern,
            ...(probe.hasAudio ? [...audioTrim, '-i', inputPath] : []),
            '-map', '0:v:0',
            ...(probe.hasAudio ? ['-map', '1:a:0?', '-shortest', '-c:a', 'aac', '-b:a', '128k'] : ['-an']),
            '-vf', `scale=${width}:${height}:flags=lanczos`,
            '-c:v', 'qtrle',
            '-pix_fmt', 'argb',
            outPath
        ]
        await execFileAsync('ffmpeg', args, { timeout: 240000, maxBuffer: 20 * 1024 * 1024 })
        return { outPath, width, height, fps }
    }

    if (output === 'sticker') {
        const outPath = path.join(workDir, 'output.webp')
        const encodeSticker = async (qVal) => {
            await execFileAsync('ffmpeg', [
                '-y',
                '-framerate', String(fps),
                '-i', mattePattern,
                '-vf', 'format=rgba,scale=512:512:force_original_aspect_ratio=decrease:flags=lanczos,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
                '-c:v', 'libwebp_anim',
                '-lossless', '0',
                '-compression_level', '4',
                '-q:v', String(qVal),
                '-loop', '0',
                '-an',
                '-vsync', '0',
                outPath
            ], { timeout: 120000, maxBuffer: 20 * 1024 * 1024 })
        }
        await encodeSticker(62)
        if (fs.existsSync(outPath) && fs.statSync(outPath).size > 950 * 1024) {
            await encodeSticker(38)
        }
        return { outPath, width: 512, height: 512, fps }
    }

    const outPath = path.join(workDir, 'output.mp4')
    if (bgImagePath) {
        const filterComplex =
            `[0:v]scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},setsar=1[bg];` +
            `[1:v]scale=${width}:${height}:flags=lanczos,format=rgba[fg];` +
            `[bg][fg]overlay=shortest=1:format=auto,format=yuv420p[out]`
        const args = [
            '-y',
            '-loop', '1',
            '-i', bgImagePath,
            '-framerate', String(fps),
            '-i', mattePattern,
            ...(probe.hasAudio ? [...audioTrim, '-i', inputPath] : []),
            '-filter_complex', filterComplex,
            '-map', '[out]',
            ...(probe.hasAudio ? ['-map', '2:a:0?', '-shortest', '-c:a', 'aac', '-b:a', '128k'] : ['-an']),
            '-c:v', 'libx264',
            '-preset', 'veryfast',
            '-crf', '21',
            '-pix_fmt', 'yuv420p',
            '-movflags', '+faststart',
            outPath
        ]
        await execFileAsync('ffmpeg', args, { timeout: 240000, maxBuffer: 20 * 1024 * 1024 })
    } else {
        const hex = bgColor || '00ff00'
        const filterComplex =
            `[1:v]scale=${width}:${height}:flags=lanczos,format=rgba[fg];` +
            `[0:v][fg]overlay=shortest=1:format=auto,format=yuv420p[out]`
        const args = [
            '-y',
            '-f', 'lavfi',
            '-i', `color=c=0x${hex}:s=${width}x${height}:r=${fps}`,
            '-framerate', String(fps),
            '-i', mattePattern,
            ...(probe.hasAudio ? [...audioTrim, '-i', inputPath] : []),
            '-filter_complex', filterComplex,
            '-map', '[out]',
            ...(probe.hasAudio ? ['-map', '2:a:0?', '-shortest', '-c:a', 'aac', '-b:a', '128k'] : ['-an']),
            '-c:v', 'libx264',
            '-preset', 'veryfast',
            '-crf', '21',
            '-pix_fmt', 'yuv420p',
            '-movflags', '+faststart',
            outPath
        ]
        await execFileAsync('ffmpeg', args, { timeout: 240000, maxBuffer: 20 * 1024 * 1024 })
    }

    return { outPath, width, height, fps }
}

export async function processRemoveBgVideo({ inputPath, workDir, options, onProgress }) {
    const report = (stage, pct, detail = '') => {
        if (typeof onProgress === 'function') {
            try { onProgress({ stage, pct, detail }) } catch (_) {}
        }
    }

    report('probe', 5, 'Menganalisis video & audio...')
    const probe = await probeVideo(inputPath)

    let bgImagePath = null
    if (options.bgUrl) {
        report('bg_download', 8, 'Mengunduh gambar background custom...')
        bgImagePath = path.join(workDir, 'custom_bg.png')
        await downloadSafeBgImage(options.bgUrl, bgImagePath)
    }

    let resolvedMode = options.mode
    let sampledHex = options.keyColor
    let autoDetected = false

    if (resolvedMode === 'auto' || (!sampledHex && (resolvedMode === 'greenscreen' || resolvedMode === 'bluescreen'))) {
        report('detect', 10, 'Mendeteksi latar belakang (greenscreen / bluescreen / AI)...')
        const det = await detectChromaScreen(inputPath, probe.duration, workDir)

        if (resolvedMode === 'auto') {
            if (det.detectedType === 'greenscreen') {
                resolvedMode = 'greenscreen'
                sampledHex = det.greenHex
                autoDetected = true
            } else if (det.detectedType === 'bluescreen') {
                resolvedMode = 'bluescreen'
                sampledHex = det.blueHex
                autoDetected = true
            } else {
                resolvedMode = 'ai'
                autoDetected = true
            }
        } else if (resolvedMode === 'greenscreen' && !sampledHex) {
            sampledHex = det.greenRatio >= 0.15 ? det.greenHex : '00ff00'
        } else if (resolvedMode === 'bluescreen' && !sampledHex) {
            sampledHex = det.blueRatio >= 0.15 ? det.blueHex : '0000ff'
        }
    }

    if (resolvedMode !== 'ai') {
        const sizeMb = fs.statSync(inputPath).size / (1024 * 1024)
        if (sizeMb > MAX_SIZE_CHROMA_MB) {
            throw new Error(`Ukuran video terlalu besar (${sizeMb.toFixed(1)} MB). Maksimal mode Greenscreen/Chroma Key adalah ${MAX_SIZE_CHROMA_MB} MB.`)
        }
        const effectiveLimit = options.output === 'sticker' ? MAX_DUR_STICKER_SEC : MAX_DUR_CHROMA_SEC
        if (probe.duration > MAX_DUR_CHROMA_SEC && !options.trim) {
            throw new Error(`Durasi video terlalu panjang (${formatDuration(probe.duration)}). Maksimal mode Greenscreen/Chroma Key adalah ${MAX_DUR_CHROMA_SEC} detik (atau tambahkan opsi *trim*).`)
        }

        const keyHex = sampledHex || (resolvedMode === 'bluescreen' ? '0000ff' : '00ff00')
        const useColorKey = resolvedMode === 'colorkey' && isLowSaturationHex(keyHex)
        const similarity = options.similarity ?? (useColorKey ? 0.16 : 0.24)
        const blend = options.blend ?? (useColorKey ? 0.08 : 0.10)
        const despillType = !options.despill || useColorKey
            ? null
            : resolvedMode === 'bluescreen' || isBlueHueHex(keyHex)
              ? 'blue'
              : resolvedMode === 'greenscreen' || isGreenHueHex(keyHex)
                ? 'green'
                : null

        const keyChain = buildKeyFilterChain({ keyHex, useColorKey, similarity, blend, despillType })
        const modeLabel =
            resolvedMode === 'greenscreen'
                ? 'Greenscreen (Chroma Key)'
                : resolvedMode === 'bluescreen'
                  ? 'Bluescreen (Chroma Key)'
                  : 'Color Key'

        report('encode', 35, `Menghapus ${modeLabel} (#${keyHex.toUpperCase()}) & merender output...`)

        const enc = await encodeChromaVideo({
            inputPath,
            workDir,
            probe,
            keyChain,
            output: options.output,
            bgColor: options.bgColor,
            bgImagePath,
            maxDurSec: options.trim ? effectiveLimit : (options.output === 'sticker' ? MAX_DUR_STICKER_SEC : null)
        })

        report('done', 100, 'Render selesai!')
        return {
            outPath: enc.outPath,
            output: options.output,
            mode: resolvedMode,
            modeLabel,
            autoDetected,
            keyHex,
            similarity,
            blend,
            despill: Boolean(despillType),
            width: enc.width,
            height: enc.height,
            fps: enc.fps,
            duration: Math.min(probe.duration, options.output === 'sticker' ? MAX_DUR_STICKER_SEC : (options.trim ? effectiveLimit : probe.duration)),
            hasAudio: probe.hasAudio && options.output !== 'sticker',
            bgColor: options.bgColor,
            hasBgImage: Boolean(bgImagePath),
            framesProcessed: null
        }
    }

    if (activeAiRenders >= MAX_CONCURRENT_AI_RENDERS) {
        throw new Error('Server AI video sedang sibuk memproses permintaan lain. Coba lagi beberapa detik lagi ya!')
    }

    const sizeMb = fs.statSync(inputPath).size / (1024 * 1024)
    if (sizeMb > MAX_SIZE_AI_MB) {
        throw new Error(`Ukuran video terlalu besar (${sizeMb.toFixed(1)} MB). Maksimal mode AI RemoveBG Video adalah ${MAX_SIZE_AI_MB} MB.`)
    }

    const aiMaxDur = options.output === 'sticker' ? MAX_DUR_STICKER_SEC : MAX_DUR_AI_SEC
    if (probe.duration > aiMaxDur && !options.trim && options.output !== 'sticker') {
        throw new Error(
            `Durasi video terlalu panjang untuk mode AI (${formatDuration(probe.duration)}).\n` +
            `• Maksimal mode AI: *${MAX_DUR_AI_SEC} detik*.\n` +
            `• Tambahkan opsi *trim* (contoh: \`.removebgvid ai trim\`) untuk otomatis memproses ${MAX_DUR_AI_SEC} detik pertama.\n` +
            `• Jika video kamu memakai greenscreen, gunakan mode cepat \`.removebgvid gs\` (mendukung hingga ${MAX_DUR_CHROMA_SEC} detik).`
        )
    }

    activeAiRenders++
    try {
        const effectiveDur = Math.min(probe.duration || aiMaxDur, aiMaxDur)
        const maxDim = options.output === 'sticker' ? 512 : 720
        const { w, h } = computeTargetDimensions(probe.width, probe.height, maxDim)

        let targetFps = options.fps || (options.output === 'sticker' ? 12 : 15)
        targetFps = Math.min(targetFps, Math.max(8, Math.round(probe.fps)))
        if (effectiveDur * targetFps > MAX_AI_FRAMES) {
            targetFps = Math.max(8, Math.floor(MAX_AI_FRAMES / Math.max(1, effectiveDur)))
        }

        const framesDir = path.join(workDir, 'frames')
        const matteDir = path.join(workDir, 'matte')
        fs.mkdirSync(framesDir, { recursive: true })
        fs.mkdirSync(matteDir, { recursive: true })

        report('extract', 14, `Mengekstrak frame (${w}x${h} @ ${targetFps} FPS)...`)
        await execFileAsync('ffmpeg', [
            '-y',
            '-i', inputPath,
            '-t', effectiveDur.toFixed(3),
            '-vf', `fps=${targetFps},scale=${w}:${h}:flags=lanczos`,
            '-q:v', '2',
            path.join(framesDir, 'frame_%05d.jpg')
        ], { timeout: 120000, maxBuffer: 20 * 1024 * 1024 })

        const frameFiles = fs.readdirSync(framesDir).filter((f) => f.endsWith('.jpg')).sort()
        if (!frameFiles.length) throw new Error('Gagal mengekstrak frame dari video.')
        const totalFrames = frameFiles.length

        report('ai_matte', 18, `Menghapus background dengan AI: 0/${totalFrames} frame (0%)`)

        let nextIdx = 0
        let doneCount = 0
        let lastReportTime = Date.now()
        let failedErr = null

        async function aiWorker() {
            while (!failedErr && nextIdx < totalFrames) {
                const idx = nextIdx++
                const fileName = frameFiles[idx]
                const inFramePath = path.join(framesDir, fileName)
                const outFramePath = path.join(matteDir, fileName.replace(/\.jpg$/, '.png'))
                try {
                    const jpgBuf = fs.readFileSync(inFramePath)
                    const pngBuf = await removeBgFrame(jpgBuf)
                    fs.writeFileSync(outFramePath, pngBuf)
                    doneCount++

                    const now = Date.now()
                    if (doneCount === totalFrames || now - lastReportTime >= 1600) {
                        lastReportTime = now
                        const ratio = doneCount / totalFrames
                        const pct = Math.min(86, 18 + Math.round(ratio * 68))
                        report('ai_matte', pct, `Menghapus background AI: ${doneCount}/${totalFrames} frame (${Math.round(ratio * 100)}%)`)
                    }
                } catch (err) {
                    failedErr = err
                    return
                }
            }
        }

        await Promise.all(Array.from({ length: Math.min(AI_CONCURRENCY, totalFrames) }, () => aiWorker()))
        if (failedErr) throw failedErr

        report('encode', 90, `Menggabungkan ${totalFrames} frame transparan ke format ${options.output.toUpperCase()}...`)
        const enc = await encodeAiMatteFrames({
            mattePattern: path.join(matteDir, 'frame_%05d.png'),
            inputPath,
            workDir,
            probe,
            width: w,
            height: h,
            fps: targetFps,
            effectiveDur,
            output: options.output,
            bgColor: options.bgColor,
            bgImagePath
        })

        report('done', 100, 'Render video selesai!')
        return {
            outPath: enc.outPath,
            output: options.output,
            mode: 'ai',
            modeLabel: 'AI RemoveBG Video',
            autoDetected,
            keyHex: null,
            similarity: null,
            blend: null,
            despill: false,
            width: enc.width,
            height: enc.height,
            fps: enc.fps,
            duration: effectiveDur,
            hasAudio: probe.hasAudio && options.output !== 'sticker',
            bgColor: options.bgColor,
            hasBgImage: Boolean(bgImagePath),
            framesProcessed: totalFrames
        }
    } finally {
        activeAiRenders = Math.max(0, activeAiRenders - 1)
    }
}

function createProgressReporter(sock, m, cardTitle = 'REMOVEBG VIDEO') {
    const responseId = `rmbgvid_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`
    const stepEntries = []
    let aiInstance = null
    let sentMsgId = null
    let fallbackMsgKey = null
    let usePlainFallback = false
    let sendChain = Promise.resolve()

    const buildEmbeddedScreens = () => [
        {
            __typename: 'GenAIScreen',
            id: `rmbgvid_steps_${responseId}`,
            sections: [
                {
                    __typename: 'GenAIUnifiedResponseSection',
                    view_model: {
                        __typename: 'GenAISingleLayoutViewModel',
                        primitive: {
                            __typename: 'GenAIMarkdownTextUXPrimitive',
                            text: 'Proses penghapusan latar belakang video sedang berjalan.'
                        }
                    }
                },
                {
                    __typename: 'GenAIUnifiedResponseSection',
                    view_model: {
                        __typename: 'GenAIEmbeddedTabsViewModel',
                        tabs: [
                            {
                                __typename: 'GenAIStepTab',
                                id: 'steps',
                                tab_header: 'Steps',
                                sections: [],
                                step_entries: stepEntries
                            }
                        ]
                    }
                }
            ]
        }
    ]

    const upsertStep = (header, body) => {
        if (!header) return
        const entry = {
            __typename: 'GenAIStepThoughtEntry',
            header: String(header),
            ...(body ? { body: String(body) } : {})
        }
        const last = stepEntries[stepEntries.length - 1]
        if (last && last.header === entry.header) {
            stepEntries[stepEntries.length - 1] = entry
        } else {
            stepEntries.push(entry)
        }
    }

    const sync = async ({ progressTitle, stepHeader, stepBody, inProgress = true, finished = false }) => {
        if (stepHeader) upsertStep(stepHeader, stepBody)

        const pushPlain = async () => {
            const plainText =
                `\`⌜ ${cardTitle} ⌟\`\n` +
                `> ◦  ${progressTitle}` +
                (stepBody ? `\n> ◦  ${stepBody}` : '')
            if (!fallbackMsgKey) {
                const sent = await sock.sendMessage(m.chat, { text: plainText }, { quoted: m })
                fallbackMsgKey = sent?.key || null
            } else {
                await sock.sendMessage(m.chat, { text: plainText, edit: fallbackMsgKey })
            }
        }

        if (usePlainFallback || typeof AIRich !== 'function' || typeof sock?.relayMessage !== 'function') {
            await pushPlain().catch(() => {})
            return
        }

        try {
            if (!aiInstance) {
                aiInstance = new AIRich(sock, { dynamic: false, unsupportedTypeAlert: false })
                aiInstance.setTitle(String(cardTitle))
                aiInstance.setResponseId(responseId)
            }

            const sections = finished
                ? [
                      {
                          __typename: 'GenAIUnifiedResponseSection',
                          view_model: {
                              __typename: 'GenAISingleLayoutViewModel',
                              primitive: {
                                  __typename: 'GenAIMarkdownTextUXPrimitive',
                                  text: String(progressTitle || 'Selesai')
                              }
                          }
                      }
                  ]
                : [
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
                                  title: String(progressTitle || 'Memproses video...'),
                                  is_in_progress: Boolean(inProgress),
                                  icon: 'THINKING'
                              }
                          }
                      }
                  ]

            aiInstance._nodes.length = 0
            aiInstance._idIndex.clear()
            for (const sec of sections) aiInstance.addSection(sec)
            aiInstance._embeddedScreens = buildEmbeddedScreens()

            if (!sentMsgId) {
                const sent = await aiInstance.send(m.chat, { quoted: m, bypassDownload: false })
                sentMsgId = sent?.key?.id || null
            } else {
                await aiInstance.sendEdit(m.chat, sentMsgId)
            }
        } catch (err) {
            if (!sentMsgId) {
                usePlainFallback = true
                await pushPlain().catch(() => {})
            }
        }
    }

    const enqueue = (opts) => {
        sendChain = sendChain.then(() => sync(opts)).catch(() => {})
        return sendChain
    }

    return {
        update: (progressTitle, stepHeader = null, stepBody = null) =>
            enqueue({ progressTitle, stepHeader, stepBody, inProgress: true, finished: false }),
        finish: (finalTitle, stepHeader = null, stepBody = null) =>
            enqueue({ progressTitle: finalTitle, stepHeader, stepBody, inProgress: false, finished: true })
    }
}

function extractVideoTarget(m) {
    const candidates = [m.quoted, m].filter(Boolean)
    for (const q of candidates) {
        const msg = q.msg || q.message || q
        const mime = String(msg?.mimetype || q.mimetype || '').toLowerCase()
        const mtype = String(q.mtype || '').toLowerCase()
        const fileName = String(msg?.fileName || '').toLowerCase()

        const isVideoMime = /^video\/|^image\/gif$/.test(mime)
        const isVideoMtype = /video|ptv/.test(mtype)
        const isVideoDoc = /document/.test(mtype) && (
            isVideoMime || /\.(mp4|mov|webm|mkv|avi|m4v|gif)$/.test(fileName)
        )
        if (isVideoMime || isVideoMtype || isVideoDoc) {
            return { target: q, mime: mime || 'video/mp4', fileName }
        }
    }
    return null
}

function buildUsageText(prefix, command) {
    const cmd = `${prefix}${command}`
    return (
        `🎬 *REMOVEBG VIDEO & GREENSCREEN*\n` +
        `Hapus latar belakang video secara otomatis (AI) maupun hapus *greenscreen / bluescreen / warna latar* dengan hasil rapi & cepat.\n\n` +
        `📌 *Cara Pakai:*\n` +
        `Kirim atau reply *video / GIF* dengan caption:\n` +
        `• \`${cmd}\` _(auto-deteksi greenscreen / AI → WebM transparan)_\n\n` +
        `⚙️ *Mode Penghapusan:*\n` +
        `• \`auto\` — Otomatis deteksi greenscreen/bluescreen atau AI *(default)*\n` +
        `• \`ai\` — Hapus background video biasa dengan AI *(maks ${MAX_DUR_AI_SEC} detik)*\n` +
        `• \`gs\` / \`greenscreen\` — Hapus greenscreen cepat + anti-halo *(maks ${MAX_DUR_CHROMA_SEC} detik)*\n` +
        `• \`bs\` / \`bluescreen\` — Hapus bluescreen *(maks ${MAX_DUR_CHROMA_SEC} detik)*\n` +
        `• \`key=#HEX\` / \`key=black\` / \`key=white\` — Hapus warna latar tertentu\n\n` +
        `🎨 *Format Output / Background Pengganti:*\n` +
        `• \`webm\` / \`transparan\` — Video transparan WebM alpha *(default, dikirim dokumen)*\n` +
        `• \`mov\` — Video transparan QuickTime \`.mov\` untuk editor *(CapCut/AM/Premiere)*\n` +
        `• \`sticker\` / \`stiker\` — Stiker gerak transparan WhatsApp *(maks ${MAX_DUR_STICKER_SEC} dtk)*\n` +
        `• \`green\` / \`black\` / \`white\` / \`blue\` / \`#HEX\` — Ganti latar warna solid *(MP4)*\n` +
        `• \`bg=https://...\` — Ganti latar dengan gambar dari URL *(MP4)*\n\n` +
        `🎛️ *Pengaturan Opsional:*\n` +
        `• \`sim=0.25\` — Sensitivitas chroma key *(0.03–0.75)*\n` +
        `• \`blend=0.10\` — Kehalusan pinggiran *(0.00–0.50)*\n` +
        `• \`fps=15\` — FPS mode AI *(8–24)*\n` +
        `• \`trim\` — Otomatis potong durasi sesuai batas mode\n\n` +
        `💡 *Contoh Penggunaan:*\n` +
        `• \`${cmd}\` _(otomatis → transparan WebM)_\n` +
        `• \`${cmd} gs\` _(hapus greenscreen → transparan WebM)_\n` +
        `• \`${cmd} gs black\` _(hapus greenscreen → latar hitam MP4)_\n` +
        `• \`${cmd} ai green\` _(hapus latar video biasa → jadi greenscreen MP4)_\n` +
        `• \`${cmd} sticker\` _(hapus latar → stiker gerak transparan)_\n` +
        `• \`${cmd} gs sim=0.30 blend=0.12\` _(atur sensitivitas greenscreen)_`
    )
}

const handler = async (m, ctx = {}) => {
    const client = ctx.sock || ctx.rzx || ctx.conn
    const sendReply = ctx.reply || ctx.Reply || ((txt) => client.sendMessage(m.chat, { text: txt }, { quoted: m }))
    const prefix = ctx.usedPrefix || ctx.prefix || '.'
    const command = ctx.command || 'removebgvid'
    const text = ctx.text || ''

    const mediaInfo = extractVideoTarget(m)
    if (!mediaInfo) {
        return sendReply(buildUsageText(prefix, command))
    }

    const isCreator = Boolean(ctx.isCreator || ctx.isOwner)
    const isPrem = Boolean(ctx.isPremium || ctx.isPrem || (typeof global.isPrem === 'function' && global.isPrem(m.sender)))
    if (typeof ctx.checkLimit === 'function' && ctx.checkLimit(m.sender, isPrem, isCreator)) {
        return sendReply(global.mess?.limit || '❌ Limit kamu sudah habis.')
    }

    const userKey = m.sender || m.chat
    if (activeUserJobs.has(userKey)) {
        return sendReply('⏳ Proses *removebgvid* kamu sebelumnya masih berjalan. Mohon tunggu sampai selesai.')
    }

    const options = parseOptions(text, command)
    if (options.mode === 'ai' && activeAiRenders >= MAX_CONCURRENT_AI_RENDERS) {
        return sendReply('⏳ Server AI video sedang memproses permintaan lain. Coba lagi beberapa detik lagi ya!')
    }

    activeUserJobs.add(userKey)
    const jobId = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`
    const workDir = path.join(os.tmpdir(), `removebgvid_${jobId}`)
    fs.mkdirSync(workDir, { recursive: true })

    await client.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {})
    const progress = createProgressReporter(client, m, 'REMOVEBG VIDEO')

    try {
        await progress.update('Mengunduh media video...', 'Unduh Video', 'Mengambil file video dari WhatsApp')

        let mediaBuf = null
        if (typeof mediaInfo.target.download === 'function') {
            mediaBuf = await mediaInfo.target.download()
        } else if (typeof client?.downloadMediaMessage === 'function') {
            mediaBuf = await client.downloadMediaMessage(mediaInfo.target)
        }
        if (!Buffer.isBuffer(mediaBuf) || !mediaBuf.length) {
            throw new Error('Gagal mengunduh media video. Pastikan video valid dan masih bisa diputar.')
        }

        const extMatch = (mediaInfo.fileName || '').match(/\.(mp4|mov|webm|mkv|avi|gif)$/i)
        const inExt = extMatch ? extMatch[1].toLowerCase() : (/gif/.test(mediaInfo.mime) ? 'gif' : 'mp4')
        const inputPath = path.join(workDir, `input.${inExt}`)
        fs.writeFileSync(inputPath, mediaBuf)

        if (typeof ctx.addLimit === 'function') {
            ctx.addLimit(m.sender, isPrem, isCreator)
        }

        const startTime = Date.now()
        const result = await processRemoveBgVideo({
            inputPath,
            workDir,
            options,
            onProgress: ({ stage, pct, detail }) => {
                const headerMap = {
                    probe: 'Analisis Video',
                    bg_download: 'Background Custom',
                    detect: 'Deteksi Latar',
                    extract: 'Ekstraksi Frame',
                    ai_matte: 'AI Matting',
                    encode: 'Encoding Output',
                    done: 'Selesai'
                }
                progress.update(
                    `${detail} (${pct}%)`,
                    headerMap[stage] || 'Memproses',
                    detail
                )
            }
        })

        const outBuf = fs.readFileSync(result.outPath)
        const elapsedSec = ((Date.now() - startTime) / 1000).toFixed(1)

        const bgInfo =
            result.output === 'webm'
                ? 'Transparan (WebM VP9 Alpha)'
                : result.output === 'mov'
                  ? 'Transparan (MOV QuickTime Alpha)'
                  : result.output === 'sticker'
                    ? 'Transparan (Stiker Gerak WebP)'
                    : result.hasBgImage
                      ? 'Gambar Custom (MP4)'
                      : `Warna Solid #${(result.bgColor || '00ff00').toUpperCase()} (MP4)`

        const modeInfo = result.autoDetected
            ? `${result.modeLabel} _(Auto-Detect)_`
            : result.modeLabel

        const detailLines = [
            `✅ *REMOVEBG VIDEO SELESAI*`,
            ``,
            `• *Mode:* ${modeInfo}`,
            ...(result.keyHex ? [`• *Key Warna:* #${result.keyHex.toUpperCase()} (sim ${result.similarity.toFixed(2)}, blend ${result.blend.toFixed(2)}${result.despill ? ', despill ON' : ''})`] : []),
            ...(result.framesProcessed ? [`• *Frame AI:* ${result.framesProcessed} frame`] : []),
            `• *Output:* ${bgInfo}`,
            `• *Resolusi:* ${result.width}×${result.height} @ ${result.fps} FPS`,
            `• *Durasi:* ${formatDuration(result.duration)} | *Audio:* ${result.hasAudio ? 'Ada' : 'Tanpa audio'}`,
            `• *Ukuran:* ${formatBytes(outBuf.length)} | *Waktu:* ${elapsedSec} dtk`
        ]

        if (result.output === 'webm' || result.output === 'mov') {
            detailLines.push(
                ``,
                `_💡 Dikirim sebagai dokumen agar transparansi (alpha channel) tidak hilang oleh kompresi WhatsApp._`,
                `_Mau versi langsung putar MP4? Coba \`${prefix}${command} ${result.mode === 'ai' ? 'ai' : 'gs'} green\` atau \`${prefix}${command} sticker\`._`
            )
        }

        const caption = detailLines.join('\n')

        await progress.finish(`✅ Selesai dalam ${elapsedSec} detik! Mengirim hasil...`, 'Selesai', `${formatBytes(outBuf.length)} • ${bgInfo}`)

        if (result.output === 'sticker') {
            let stickerBuf = outBuf
            if (typeof addExifToWebpFn === 'function') {
                try {
                    stickerBuf = await addExifToWebpFn(outBuf, {
                        packname: global.packname || global.botname || 'Haimiya AI',
                        author: global.author || global.namaOwner || '@rnzdzy_'
                    })
                } catch (_) {}
            }
            await client.sendMessage(m.chat, { sticker: stickerBuf }, { quoted: m })
        } else if (result.output === 'webm') {
            await client.sendMessage(
                m.chat,
                {
                    document: outBuf,
                    mimetype: 'video/webm',
                    fileName: `removebgvid_transparent_${Date.now()}.webm`,
                    caption
                },
                { quoted: m }
            )
        } else if (result.output === 'mov') {
            await client.sendMessage(
                m.chat,
                {
                    document: outBuf,
                    mimetype: 'video/quicktime',
                    fileName: `removebgvid_transparent_${Date.now()}.mov`,
                    caption
                },
                { quoted: m }
            )
        } else {
            await client.sendMessage(
                m.chat,
                {
                    video: outBuf,
                    mimetype: 'video/mp4',
                    caption
                },
                { quoted: m }
            )
        }

        await client.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {})
    } catch (err) {
        console.error('[REMOVEBGVID ERROR]', err)
        await progress.finish(`❌ Gagal memproses video`, 'Error', err?.message || String(err))
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})
        await sendReply(`❌ *Gagal memproses video:*\n${err?.message || err}`)
    } finally {
        activeUserJobs.delete(userKey)
        try {
            fs.rmSync(workDir, { recursive: true, force: true })
        } catch (_) {}
    }
}

handler.command = ['removebgvid', 'rmbgvid', 'nobgvid', 'hapusbgvid', 'greenscreen', 'rmgreenscreen', 'chromakey']
handler.help = ['removebgvid [ai|gs|bs] [webm|mov|sticker|green|black|#HEX]']
handler.tags = ['tools']
handler.limit = true
handler.config = pluginConfig
handler.pluginConfig = pluginConfig

export default handler
