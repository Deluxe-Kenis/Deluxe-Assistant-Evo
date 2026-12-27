// Ambil audio lagu dari YouTube dengan beberapa jalur cadangan (dipakai .lyricsdev, .lyricsdev2, .vscodelirik).
// Urutan: yt-dlp di server sendiri -> ytApi -> SaveTube. Satu gagal, lanjut ke berikutnya.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import fs from 'fs'
import axios from 'axios'
import dl from './download/core.js'

async function unduh(link) {
  const a = await axios.get(link, { responseType: 'arraybuffer', timeout: 90000, maxContentLength: 80 * 1024 * 1024, headers: { 'User-Agent': dl.UA } })
  const type = String(a.headers['content-type'] || '')
  const buf = Buffer.from(a.data)
  if (/text\/html|application\/json|^image\//i.test(type) || buf.length < 40000) throw new Error('balasan server bukan audio')
  return buf
}

// kumpulkan semua link http dari balasan API (bentuk JSON tiap penyedia berbeda)
function kumpulLink(v, key = '', out = []) {
  if (typeof v === 'string') {
    if (/^https?:\/\//i.test(v) && !/\.(jpe?g|png|webp|gif)(\?|$)|ytimg|thumb|youtube\.com|youtu\.be/i.test(v + key)) {
      out.push({ url: v, skor: (/mp3|audio/i.test(key + v) ? 2 : 0) + (/download|dl|url|link|result/i.test(key) ? 1 : 0) })
    }
  } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) kumpulLink(x, `${key}.${k}`, out)
  return out
}

const lewatApi = (tpl) => async (url) => {
  const { data } = await axios.get(tpl.replace('{url}', encodeURIComponent(url)), { timeout: 40000, headers: { 'User-Agent': dl.UA } })
  for (const c of kumpulLink(data).sort((a, b) => b.skor - a.skor).slice(0, 3)) {
    try { return await unduh(c.url) } catch {}
  }
  throw new Error('tidak ada link audio')
}

async function lewatPiped(url) {
  const id = String(url).match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/)?.[1]
  if (!id) throw new Error('id video tidak terbaca')
  for (const host of ['https://pipedapi.kavin.rocks', 'https://api.piped.private.coffee']) {
    try {
      const { data } = await axios.get(`${host}/streams/${id}`, { timeout: 15000 })
      const s = (data.audioStreams || []).find((x) => x.url)
      if (s) return await unduh(s.url)
    } catch {}
  }
  throw new Error('piped gagal')
}

const JALUR = [
  ['yt-dlp', async (url) => {
    const hasil = await require('./ytdlp').download(url, { audio: true })
    try { return fs.readFileSync(hasil.files[0].file) } finally { hasil.cleanup() }
  }],
  ['ytApi', async (url) => unduh(await dl.ytApi(url, true))],
  ['savetube', async (url) => unduh((await dl.savetube(url, { audio: true })).url)],
  ['siputzx', lewatApi('https://api.siputzx.my.id/api/d/ytmp3?url={url}')],
  ['ryzumi', lewatApi('https://api.ryzumi.vip/api/downloader/ytmp3?url={url}')],
  ['nekolabs', lewatApi('https://api.nekolabs.web.id/downloader/youtube/v1?url={url}&format=mp3')],
  ['vreden', lewatApi('https://api.vreden.my.id/api/v1/download/youtube/audio?url={url}&quality=128')],
  ['piped', lewatPiped]
]

async function audioDariYoutube(url) {
  const gagal = []
  for (const [nama, ambil] of JALUR) {
    try {
      const buf = await ambil(url)
      if (buf && buf.length >= 40000) return buf
      throw new Error('file kosong')
    } catch (e) {
      gagal.push(`${nama}: ${String(e.message || e).slice(0, 80)}`)
      console.log(`[lagu-audio] ${nama} gagal:`, e.message)
    }
  }
  throw new Error(gagal.join(' | '))
}

// coba beberapa video hasil pencarian; yang durasinya paling dekat didahulukan
async function audioDariVideos(videos, durasi = 0) {
  const urut = (videos || []).slice(0, 6)
  if (durasi) urut.sort((a, b) => Math.abs(a.seconds - durasi) - Math.abs(b.seconds - durasi))
  let akhir = new Error('video tidak ditemukan')
  for (const v of urut.slice(0, 3)) {
    try { return await audioDariYoutube(v.url) } catch (e) { akhir = e }
  }
  throw akhir
}

const _exports = { audioDariYoutube, audioDariVideos }

export default _exports
export { _exports as 'module.exports' }
