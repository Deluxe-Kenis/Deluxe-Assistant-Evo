// Port dari Haimiya AI v16: cari video TikTok lalu kirim sebagai video bulat (PTV).
//   .ptv <kata kunci>         -> video bulat (video note)
//   .playtiktok <kata kunci>  -> video biasa + info (judul, views, like, dst)
//   .ptvch <kata kunci>       -> (owner) kirim video bulat ke saluran (global.idSaluran)
// Sumber: API Rzx (global.rzxApiUrl/rzxApiKey), cadangan: tikwm bawaan Haimiya.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import axios from 'axios'
import dl from '../../lib/download/core.js'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
const MAX_BYTES = 60 * 1024 * 1024

async function viaRzx(query) {
  const base = String(global.rzxApiUrl || global.api?.rzx?.url || '').replace(/\/+$/, '')
  const key = global.rzxApiKey || global.api?.rzx?.key || ''
  if (!base || !key) throw new Error('API Rzx belum diisi')
  const s = (await axios.get(`${base}/search/tiktok`, { params: { apikey: key, q: query }, timeout: 30000 })).data
  const list = s?.status && Array.isArray(s.result) ? s.result : []
  const item = list.find((v) => v.url && v.url.includes('/video/')) || list[0]
  if (!item) throw new Error('Video TikTok tidak ditemukan')
  let url = ''
  let info = { title: item.title, author: item.author?.nickname, stats: item.stats || {} }
  try {
    const d = (await axios.get(`${base}/download/tiktok`, { params: { apikey: key, url: item.url }, timeout: 30000 })).data
    if (d?.status && d.result) {
      const v = (d.result.data || []).find((e) => e.type === 'nowatermark_hd' || e.type === 'nowatermark')
      if (v?.url) {
        url = v.url
        info = { title: d.result.title || info.title, author: d.result.author?.nickname || d.result.author?.fullname || info.author, stats: d.result.stats || info.stats }
      }
    }
  } catch {}
  if (!url) url = item.play
  if (!url) throw new Error('Link video tidak tersedia')
  return { url, link: item.url, title: info.title, author: info.author, stats: info.stats }
}

async function viaTikwm(query) {
  const r = await dl.tiktok(query, true)
  if (r.isSlide || !r.video) throw new Error('Hasil pencarian bukan video')
  return { url: r.video, link: '', title: r.title, author: r.author, stats: { views: r.stats.views, likes: r.stats.likes, comment: r.stats.comments, share: r.stats.shares } }
}

async function cariVideo(query) {
  let hasil
  try { hasil = await viaRzx(query) } catch (e) {
    console.warn('[ptv] API Rzx gagal, pakai tikwm:', e.message)
    hasil = await viaTikwm(query)
  }
  const res = await axios.get(hasil.url, { responseType: 'arraybuffer', timeout: 90000, maxContentLength: MAX_BYTES, headers: { 'User-Agent': UA, Referer: 'https://www.tikwm.com/' } })
  const buffer = Buffer.from(res.data)
  if (buffer.length < 5000) throw new Error('File video tidak valid')
  return { ...hasil, buffer }
}

// PTV; kalau ditolak library, kirim sebagai video biasa
async function kirimPtv(sock, jid, buffer, quoted, extra = {}) {
  try { return await sock.sendMessage(jid, { video: buffer, ptv: true, mimetype: 'video/mp4', ...extra }, quoted ? { quoted } : {}) } catch (e) {
    console.warn('[ptv] ptv ditolak, kirim video biasa:', e.message)
    return sock.sendMessage(jid, { video: buffer, mimetype: 'video/mp4', ...extra }, quoted ? { quoted } : {})
  }
}

const n = (v) => Number(v || 0).toLocaleString('id-ID')

// Video biasa -> kotak 1:1 (maks 60 dtk) supaya pas jadi video bulat. Gagal -> pakai video asli.
async function keKotak(buffer) {
  const fs = require('fs'); const os = require('os'); const path = require('path')
  const { execFile } = require('child_process')
  const { resolveBin } = require('../../lib/hm/ffm')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ptv_'))
  const inp = path.join(dir, 'in.mp4'); const out = path.join(dir, 'out.mp4')
  try {
    fs.writeFileSync(inp, buffer)
    await new Promise((res, rej) => execFile(resolveBin('ffmpeg'), [
      '-y', '-i', inp, '-t', '60',
      '-vf', "crop='min(iw,ih)':'min(iw,ih)',scale=480:480,format=yuv420p",
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26',
      '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', out
    ], { timeout: 120000 }, (e) => (e ? rej(e) : res())))
    const b = fs.readFileSync(out)
    return b.length > 1000 ? b : buffer
  } catch (e) {
    console.warn('[ptv] konversi kotak gagal, pakai video asli:', e.message)
    return buffer
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
}

export default [
  {
    name: 'ptv',
    alias: ['playtiktok'],
    category: 'download',
    desc: 'Video bulat: reply video / cari TikTok (.ptv), atau video TikTok biasa (.playtiktok)',
    async run(ctx) {
      const { sock, m, reply, prefix, command, text } = ctx
      const q = String(text || '').trim()
      // reply video (atau kirim video dengan caption .ptv) -> ubah jadi video bulat
      const src = [m, m.quoted].find((x) => x && x.type === 'videoMessage')
      if (src && command === 'ptv') {
        await dl.react(sock, m, '⏳')
        try {
          const raw = await src.download()
          if (!raw || !Buffer.isBuffer(raw) || !raw.length) throw new Error('Gagal mengunduh video')
          await kirimPtv(sock, m.chat, await keKotak(raw), m.msg)
          await dl.react(sock, m, '✅')
        } catch (e) {
          console.error('[ptv]', e.message)
          await dl.react(sock, m, '❌')
          reply(`Gagal: ${e.message}`)
        }
        return
      }
      if (!q) return reply(`Cara pakai:\n*${prefix}ptv* (reply video) -> ubah video jadi video bulat\n*${prefix}ptv* <kata kunci> -> cari video TikTok, kirim sebagai video bulat\n*${prefix}playtiktok* <kata kunci> -> video biasa + info\nContoh: ${prefix}ptv jj luser`)
      await dl.react(sock, m, '⏳')
      try {
        const r = await cariVideo(q)
        if (command === 'playtiktok') {
          const caption = `🎵 *TIKTOK PLAY*\n\n📌 *Judul:* ${r.title || 'TikTok Video'}\n👤 *Author:* ${r.author || 'Unknown'}\n👀 *Views:* ${n(r.stats.views)}\n❤️ *Likes:* ${n(r.stats.likes)}\n💬 *Comments:* ${n(r.stats.comment)}\n🔁 *Shares:* ${n(r.stats.share)}\n\n_© ${global.botName || 'Haimiya MD'}_`
          await sock.sendMessage(m.chat, { video: r.buffer, mimetype: 'video/mp4', caption }, { quoted: m.msg })
        } else {
          await kirimPtv(sock, m.chat, r.buffer, m.msg)
        }
        await dl.react(sock, m, '✅')
      } catch (e) {
        console.error('[ptv]', e.message)
        await dl.react(sock, m, '❌')
        reply(`Gagal: ${e.message}`)
      }
    }
  },
  {
    name: 'ptvch',
    alias: [],
    category: 'download',
    owner: true,
    desc: 'Owner: cari video TikTok lalu kirim sebagai video bulat ke saluran',
    async run(ctx) {
      const { sock, m, reply, prefix, text, isOwner } = ctx
      if (!isOwner) return reply('Fitur ini khusus owner.')
      const q = String(text || '').trim()
      if (!q) return reply(`Cara pakai:\n*${prefix}ptvch* <kata kunci>\nContoh: ${prefix}ptvch dj tiktok`)
      const ch = global.idSaluran
      if (!ch) return reply('ID saluran belum diisi. Isi `global.idSaluran` di settings.js (format 120363xxx@newsletter).')
      await dl.react(sock, m, '🔎')
      try {
        const r = await cariVideo(q)
        await kirimPtv(sock, ch, r.buffer, null, { caption: `🎵 *TIKTOK PLAY*\n\n🔍 Pencarian: ${q}\n📅 ${new Date().toLocaleDateString('id-ID')}` })
        await dl.react(sock, m, '✅')
        reply(`✅ Video dikirim ke saluran.\n🎵 Pencarian: ${q}`)
      } catch (e) {
        console.error('[ptvch]', e.message)
        await dl.react(sock, m, '❌')
        reply(`Gagal: ${e.message}`)
      }
    }
  }
]
