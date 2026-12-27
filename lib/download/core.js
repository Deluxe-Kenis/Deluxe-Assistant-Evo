// Inti downloader Haimiya
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import axios from 'axios'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

const react = (sock, m, emoji) => sock.sendMessage(m.chat, { react: { text: emoji, key: m.key } }).catch(() => {})
const urlOf = (ctx) => (ctx.args.find((a) => /^https?:\/\//i.test(a)) || ctx.m.quoted?.text?.match(/https?:\/\/\S+/)?.[0] || '')
const fmt = (n) => Number(n || 0).toLocaleString('id-ID')
const mmss = (sec = 0) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`

// ---------- TikTok (tikwm) ----------
async function tiktok(url, search = false) {
  if (search) {
    const { data: s } = await axios.get('https://tikwm.com/api/feed/search', { params: { keywords: url, count: 1 }, timeout: 20000 })
    const v = s?.data?.videos?.[0]
    if (!v) throw new Error('Hasil tidak ditemukan')
    url = `https://www.tiktok.com/@${v.author.unique_id}/video/${v.video_id}`
  }
  const { data } = await axios.get('https://tikwm.com/api/', { params: { url, hd: 1 }, headers: { 'User-Agent': UA }, timeout: 20000 })
  if (!data || data.code !== 0 || !data.data) throw new Error('Gagal mengambil data TikTok (cek link / coba lagi)')
  const r = data.data
  const abs = (p) => (!p ? '' : /^https?:/.test(p) ? p : 'https://www.tikwm.com' + p)
  return {
    title: (r.title || '').replace(/\s+/g, ' ').trim(),
    author: r.author?.nickname || r.author?.unique_id || '-',
    duration: r.duration || 0,
    isSlide: Array.isArray(r.images) && r.images.length > 0,
    images: r.images || [],
    video: abs(r.hdplay || r.play),
    music: abs(r.music || r.music_info?.play),
    stats: { views: r.play_count, likes: r.digg_count, comments: r.comment_count, shares: r.share_count }
  }
}

// ---------- YouTube mp3/mp4 (youtubedl.siputzx.my.id) ----------
async function ytApi(url, audio) {
  const base = 'https://youtubedl.siputzx.my.id'
  const params = { url, type: audio ? 'audio' : 'merge', apikey: 'nbteam' }
  let d = (await axios.get(`${base}/download`, { params })).data
  for (let i = 0; i < 20 && d.status !== 'completed'; i++) {
    if (d.status === 'error') throw new Error(d.error || 'API error')
    await new Promise((r) => setTimeout(r, 3000))
    d = (await axios.get(`${base}/download`, { params })).data
  }
  if (d.status !== 'completed') throw new Error('Waktu tunggu habis, coba lagi nanti.')
  return `${base}${d.fileUrl}`
}

// ---------- SaveTube (savetube.vip) ----------
const crypto = require('crypto')
const AES_KEY = Buffer.from('C5D58EF67A7584E4A29F6C35BBC4EB12', 'hex')
const HOSTS = { savetube: 'https://save-tube.com', ytshortdown: 'https://ytshortdown.com' }
const hdr = (host) => ({ 'Content-Type': 'application/json', 'User-Agent': UA, Origin: host, Referer: `${host}/` })
async function getJson(url, opt) {
  const res = await fetch(url, { ...opt, signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}
function decryptPayload(b64) {
  const raw = Buffer.from(String(b64).replace(/\s/g, ''), 'base64')
  if (raw.length < 17) throw new Error('Payload terenkripsi tidak valid.')
  const d = crypto.createDecipheriv('aes-128-cbc', AES_KEY, raw.subarray(0, 16))
  return JSON.parse(Buffer.concat([d.update(raw.subarray(16)), d.final()]).toString('utf8'))
}
async function savetube(mediaUrl, { host = 'savetube', audio = false, quality } = {}) {
  const h = HOSTS[host] || HOSTS.savetube
  const cdn = (await getJson('https://media.savetube.vip/api/random-cdn', { headers: hdr(h) }))?.cdn
  if (!cdn) throw new Error('CDN tidak tersedia.')
  const info = await getJson(`https://${cdn}/v2/info`, { method: 'POST', headers: hdr(h), body: JSON.stringify({ url: mediaUrl }) })
  if (!info.status || !info.data) throw new Error(info.message || 'Video tidak ditemukan atau tidak didukung.')
  const meta = decryptPayload(info.data)
  const q = String(quality || (audio ? '128' : '720'))
  const dl = await getJson(`https://${cdn}/download`, {
    method: 'POST', headers: hdr(h),
    body: JSON.stringify({ downloadType: audio ? 'audio' : 'video', quality: q, key: meta.key })
  })
  const url = dl?.data?.downloadUrl
  if (!dl.status || !url) throw new Error('Server sibuk / kualitas tidak tersedia. Coba lagi atau pilih kualitas lain.')
  const qualities = [...new Set((meta.video_formats || []).map((f) => f.quality || f.height).filter(Boolean))]
  return { title: meta.title, duration: meta.durationLabel, url, quality: q, audio, qualities }
}

// ---------- Facebook / Instagram (api.azbry.com) ----------
async function facebook(url) {
  const { data } = await axios.get('https://api.azbry.com/api/download/facebook', { params: { url }, timeout: 30000 })
  const medias = data?.result?.medias || []
  if (!data?.status || !medias.length) throw new Error('Gagal mengambil video. Pastikan postingan publik (foto belum didukung).')
  const v = medias.find((x) => x.quality === 'hd') || medias.find((x) => x.quality === 'sd') || medias[0]
  if (!v?.url) throw new Error('Video tidak ditemukan di link itu.')
  return { title: data.result.title || 'Video Facebook', quality: v.quality, size: v.formattedSize, url: v.url }
}

async function instagram(url) {
  const { data } = await axios.get('https://api.azbry.com/api/download/instagramv2', { params: { url }, headers: { 'User-Agent': UA }, timeout: 30000 })
  if (!data?.status || !Array.isArray(data.links) || !data.links.length) throw new Error('Gagal mengambil media Instagram (akun privat / link salah).')
  const media = data.links.map((i) => {
    const t = String(i.type || '').toLowerCase(), u = String(i.url || '').toLowerCase()
    return { type: t === 'video' || t === 'mp4' || u.includes('.mp4') ? 'video' : 'image', url: i.url }
  })
  const first = data.links[0] || {}
  const caption = first.text && first.text !== 'null' ? first.text.trim() : ''
  return { author: data.author && data.author !== 'Unknown' ? data.author : '-', caption, media }
}

// ---------- MediaFire ----------
const MIME = { zip: 'application/zip', rar: 'application/x-rar-compressed', '7z': 'application/x-7z-compressed', apk: 'application/vnd.android.package-archive', pdf: 'application/pdf', mp4: 'video/mp4', mp3: 'audio/mpeg', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', txt: 'text/plain', json: 'application/json', js: 'text/javascript' }
async function mediafire(url) {
  const cheerio = require('cheerio')
  const { data: html } = await axios.get(url, { timeout: 60000, headers: { 'User-Agent': 'Mozilla/5.0' } })
  const $ = cheerio.load(html)
  const link = $('#downloadButton').attr('href') || $('a[aria-label="Download file"]').attr('href') || ''
  if (!link) throw new Error('Link download MediaFire tidak ditemukan.')
  const title = $('meta[property="og:title"]').attr('content') || $('title').text().trim() || 'MediaFire File'
  const size = $('#downloadButton').text().trim().match(/\(([^)]+)\)/)?.[1] || ''
  const urlName = decodeURIComponent(link.split('/').pop()?.split('?')[0] || '')
  const ext = urlName.includes('.') ? urlName.split('.').pop().toLowerCase() : ''
  const fileName = title.includes('.') || !ext ? title : `${title}.${ext}`
  return { fileName, size, url: link, mimetype: MIME[ext] || 'application/octet-stream' }
}

// ---------- Pinterest (ilovepin.net) ----------
async function pinterest(pinUrl) {
  const H = { 'User-Agent': UA, Accept: '*/*', 'X-Requested-With': 'XMLHttpRequest', Origin: 'https://ilovepin.net', Referer: 'https://ilovepin.net/id' }
  const page = await axios.get('https://ilovepin.net/id', { headers: { 'User-Agent': UA } })
  const cookie = (page.headers['set-cookie'] || []).join('; ')
  const { data } = await axios.post('https://ilovepin.net/proxy.php', new URLSearchParams({ url: pinUrl }).toString(), {
    headers: { ...H, 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', Cookie: cookie }
  })
  if (!data.api || data.api.status !== 'OK') throw new Error('Gagal mengambil data atau link Pinterest tidak valid.')
  const items = data.api.mediaItems || []
  const size = (s) => parseFloat(s || 0) * (String(s).includes('MB') ? 1024 : 1)
  const videos = items.filter((i) => i.type === 'Video').sort((a, b) => size(b.mediaFileSize) - size(a.mediaFileSize))
  const images = items.filter((i) => i.type === 'Image')
  const pick = videos[0] || images[0]
  if (!pick) throw new Error('Media tidak ditemukan.')
  return { title: data.api.title || '', type: videos[0] ? 'video' : 'image', url: pick.mediaUrl }
}

const _exports = { UA, react, urlOf, fmt, mmss, tiktok, ytApi, savetube, facebook, instagram, mediafire, pinterest }

export default _exports
export { _exports as 'module.exports' }
