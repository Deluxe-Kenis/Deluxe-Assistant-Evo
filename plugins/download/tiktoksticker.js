/*
 * Plugin : tiktoksticker — ambil stiker dari komentar video TikTok (port dari Lulli Bot / JoooTzyh)
 * Pakai  : .tiktoksticker <link tiktok>   (alias: .ttstiker .ttsticker .tiktokstiker)
 * Kirim  : 1 sticker pack kalau Baileys-nya mendukung `stickerPack`; kalau tidak, stiker dikirim satu-satu.
 * Env    : TIKTOK_STICKER_API (opsional) — default https://apiii-xrina.my.id/search/sticker-tiktok
 * Butuh  : ffmpeg dengan libwebp (ffmpeg-static / @ffmpeg-installer/ffmpeg / ffmpeg di PATH)
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import axios from 'axios'
import fs from 'fs/promises'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import _m97 from 'child_process'
const { execFile } = _m97
import _m98 from 'util'
const { promisify } = _m98
const run = promisify(execFile)

const MAX_BYTES = 20 * 1024 * 1024
const API = process.env.TIKTOK_STICKER_API || 'https://apiii-xrina.my.id/search/sticker-tiktok'
const busy = new Set()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const UAS = [
  'Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
]

function ffmpegPath() {
  for (const mod of ['ffmpeg-static', '@ffmpeg-installer/ffmpeg']) {
    try { const v = require(mod); const p = typeof v === 'string' ? v : v.path; if (p) return p } catch {}
  }
  return 'ffmpeg'
}

function sniff(b) {
  if (!b || b.length < 16) return null
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp'
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png'
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpeg'
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'gif'
  const head = b.subarray(0, 64).toString('utf8').trim().toLowerCase()
  return /^[{\[<]/.test(head) ? 'text' : null
}
const isWebp = (b) => b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP'
const isAnimWebp = (b) => isWebp(b) && b.includes(Buffer.from('ANIM')) && b.includes(Buffer.from('ANMF'))

async function apiGet(url, params, n = 0) {
  try {
    const r = await axios.get(url, { params, timeout: 60000, validateStatus: (s) => s >= 200 && s < 500 })
    if (r.status !== 200 || !r.data) throw new Error(`API status ${r.status}.`)
    return r.data
  } catch (e) {
    if (n < 2) { await sleep(1000 * (n + 1)); return apiGet(url, params, n + 1) }
    throw e
  }
}

async function fetchImage(url, n = 0) {
  try {
    const r = await axios.get(url, {
      responseType: 'arraybuffer', timeout: 30000, maxContentLength: MAX_BYTES, maxBodyLength: MAX_BYTES,
      validateStatus: (s) => s >= 200 && s < 500,
      headers: { 'User-Agent': UAS[n % UAS.length], Accept: 'image/webp,image/apng,image/*,*/*;q=0.8', 'Accept-Language': 'en-US,en;q=0.9,id;q=0.8', Referer: 'https://www.tiktok.com/', Origin: 'https://www.tiktok.com' }
    })
    if (r.status !== 200) throw new Error(`HTTP ${r.status} dari CDN TikTok.`)
    const buf = Buffer.from(r.data || [])
    const kind = sniff(buf)
    if (!kind || kind === 'text') throw new Error(`CDN tidak mengembalikan gambar (${r.headers?.['content-type'] || 'unknown'}, ${buf.length} byte). Kemungkinan rate-limit.`)
    return buf
  } catch (e) {
    if (n < 5) { await sleep(Math.min(8000, 700 * 2 ** n) + Math.floor(500 * Math.random())); return fetchImage(url, n + 1) }
    throw e
  }
}

let animChecked = false
async function toWebp(buf) {
  const ff = ffmpegPath()
  if (!animChecked) {
    const { stdout, stderr } = await run(ff, ['-hide_banner', '-encoders'], { timeout: 15000, maxBuffer: 15 * 1024 * 1024 })
    if (!/\blibwebp_anim\b/i.test(String(stdout || '') + String(stderr || ''))) throw new Error('FFmpeg tidak punya libwebp_anim. Gunakan ffmpeg-static@5.3.0.')
    animChecked = true
  }
  const kind = sniff(buf)
  if (!kind || kind === 'text') throw new Error(`Bukan gambar valid (${buf.length} byte).`)
  const anim = kind === 'webp' && isAnimWebp(buf)
  const ext = kind === 'jpeg' ? 'jpg' : kind
  const dir = path.join(os.tmpdir(), `tt-sticker-${crypto.randomBytes(8).toString('hex')}`)
  await fs.mkdir(dir, { recursive: true })
  const inp = path.join(dir, `in.${ext}`)
  const out = path.join(dir, 'out.webp')
  try {
    await fs.writeFile(inp, buf)
    await run(ff, [
      '-y', '-nostdin', '-hide_banner', '-loglevel', 'error', '-i', inp, ...(anim ? ['-t', '3'] : []),
      '-vf', 'scale=512:512:force_original_aspect_ratio=decrease:flags=lanczos,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,format=rgba',
      '-an', '-c:v', anim ? 'libwebp_anim' : 'libwebp', ...(anim ? ['-loop', '0'] : []),
      '-lossless', '0', '-q:v', '68', '-compression_level', '5', '-preset', 'picture', out
    ], { timeout: 90000, maxBuffer: 30 * 1024 * 1024 })
    const res = await fs.readFile(out)
    if (!res.length || !isWebp(res)) throw new Error('Output bukan WebP valid.')
    if (anim && !isAnimWebp(res)) throw new Error('Output bukan WebP animasi.')
    return { buffer: res, animated: anim }
  } finally {
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {})
  }
}

async function convertCandidate(item) {
  const errs = []
  for (const url of [...new Set(item.urls)]) {
    try { return await toWebp(await fetchImage(url)) } catch (e) { errs.push(e.message || String(e)) }
  }
  throw new Error(errs.length ? `Semua URL kandidat gagal. ${errs.join(' | ')}` : 'Semua URL stiker gagal diunduh.')
}

function collectStickers(list) {
  const seen = new Set()
  const out = []
  for (const c of list) {
    const s = c?.sticker
    if (!s || !s.sticker_id || seen.has(s.sticker_id)) continue
    const urls = [s.animated_url, s.sticker_url, s.static_url].filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u))
    if (urls.length) { seen.add(s.sticker_id); out.push({ id: s.sticker_id, urls }) }
  }
  return out
}

// Coba kirim sebagai sticker pack; kalau Baileys tidak mendukung, kirim satu-satu.
async function sendPack(sock, m, stickers, meta) {
  const opts = { quoted: m.msg }
  try {
    await sock.sendMessage(m.chat, {
      stickerPack: {
        name: meta.packname, publisher: meta.author, description: meta.description,
        cover: meta.cover, stickers: stickers.map((data) => ({ data, emojis: ['😀'] }))
      }
    }, opts)
    return 'sticker pack'
  } catch (e) {
    console.warn('[tiktoksticker] stickerPack tidak didukung, kirim satu-satu:', e.message)
  }
  for (const data of stickers) {
    await sock.sendMessage(m.chat, { sticker: data }, opts)
    await sleep(700)
  }
  return `${stickers.length} stiker terpisah`
}

export default {
  platform: 'whatsapp',
  name: 'tiktoksticker',
  alias: ['ttstiker', 'ttsticker', 'tiktokstiker'],
  category: 'download',
  desc: 'Ambil stiker dari komentar video TikTok (.tiktoksticker <link>)',

  async run(ctx) {
    const { sock, m, text, prefix, command, reply } = ctx
    const input = String(text || m.quoted?.text || '').trim()
    if (!input) return reply(`Cara pakai:\n*${prefix}${command}* <link tiktok>\nContoh: ${prefix}${command} https://vt.tiktok.com/ZSpwPuaHx/`)
    const link = input.match(/https?:\/\/(?:www\.|vt\.|vm\.|m\.)?tiktok\.com\/[^\s]+/i)?.[0]
    if (!link) return reply('✗ Link TikTok tidak valid.\nContoh: https://vt.tiktok.com/ZSpwPuaHx/')

    const lock = `${m.chat}:${m.sender}`
    if (busy.has(lock)) return reply('✗ Proses TikTok sticker sebelumnya masih berjalan.')
    busy.add(lock)
    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})
    await react('🕒')
    let status = null
    const edit = async (t) => {
      if (!status?.key) return false
      return sock.sendMessage(m.chat, { text: t, edit: status.key }).then(() => true).catch(() => false)
    }
    try {
      status = await sock.sendMessage(m.chat, { text: '🔍 Mengambil stiker dari komentar TikTok...' }, { quoted: m.msg })
      const res = await apiGet(API, { url: link, limit: 60, pages: 100 })
      if (!res?.status || !res?.data?.stickers?.length) throw new Error(res?.message || 'Tidak ada stiker di video TikTok ini.')
      const d = res.data
      const items = collectStickers(d.stickers)
      if (!items.length) throw new Error('Stiker ditemukan tetapi URL kosong.')
      const total = d.statistics?.total_stickers_found ?? items.length
      const packname = d.video?.author ? `TikTok @${d.video.author}` : 'TikTok Sticker'
      await edit(`✦ Ditemukan ${total} stiker komentar.\n\n• Unik: ${items.length}\n• Sumber: ${packname}\n• Status: menyiapkan isi pack...`)

      const files = []
      const fails = []
      let ok = 0, anim = 0, still = 0
      for (let i = 0; i < items.length; i++) {
        try {
          const { buffer, animated } = await convertCandidate(items[i])
          files.push(buffer); animated ? anim++ : still++; ok++
        } catch (e) {
          fails.push(`#${i + 1}: ${e.message}`)
          console.error(`[tiktoksticker] #${i + 1}:`, e.message)
        }
        const n = i + 1
        if (n % 3 === 0 || n === items.length) await edit(`⏳ Menyiapkan sticker pack...\n\n• Progres: ${n}/${items.length}\n• Berhasil: ${ok}\n• Gagal: ${fails.length}\n• Animasi: ${anim}\n• Statis: ${still}`)
        if (n < items.length) await sleep(500 + Math.floor(700 * Math.random()))
      }
      if (!files.length) throw new Error('Tidak ada stiker yang berhasil disiapkan.')
      await edit(`📦 Semua stiker selesai diproses.\n\n• Isi pack: ${files.length}\n• Status: mengunggah...`)

      const mode = await sendPack(sock, m, files, {
        packname, author: 'TikTok', cover: files[0], description: d.video?.video_url || link
      })
      const done = `✓ Proses TikTok sticker selesai.\n\n• Paket: ${packname}\n• Berhasil: ${ok}\n• Gagal: ${fails.length}\n• Animasi: ${anim}\n• Statis: ${still}\n• Dikirim sebagai: ${mode}` +
        (fails.length ? `\n\nContoh kegagalan:\n${fails.slice(0, 5).map((x) => `• ${x}`).join('\n')}` : '')
      if (!(await edit(done))) await reply(done)
      await react('✅')
    } catch (e) {
      console.error('[tiktoksticker]', e)
      const msg = `✗ Gagal mengambil stiker TikTok:\n${e.message}`
      if (!(await edit(msg))) await reply(msg)
      await react('❌')
    } finally {
      busy.delete(lock)
    }
  }
}
