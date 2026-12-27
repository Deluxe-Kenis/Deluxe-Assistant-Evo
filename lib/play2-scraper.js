// lib/play2-scraper.js — penghubung .idelyric/.idelyric2: cari lagu (yt-search) + unduh audio (yt-dlp -> SaveTube -> API)

import fs from 'fs'
import yts from 'yt-search'
import ytdlp from './ytdlp.js'
import _m47 from './download/core.js'
const { savetube, ytApi } = _m47
// sumber tambahan dari Dino MD (situs konverter, tidak butuh cookie YouTube)
import _m48 from './ytdino/ytdl2-legacy.js'
const { ytdlLegacy } = _m48
import _m49 from './ytdino/ytmp3.js'
const { getMp3 } = _m49
import _m50 from './ytdino/mediadl.js'
const mediaDownloader = _m50.default

const MAX_BYTES = 40 * 1024 * 1024

const toTrack = (v) => ({
  youtubeId: v.videoId,
  url: v.url,
  title: v.title || '',
  artist: v.author?.name || '',
  thumbnailUrl: v.thumbnail || '',
  platformLabel: 'YouTube'
})

async function searchByPlatform(platform, query, limit = 2) {
  if (platform !== 'yt') return []
  const r = await yts(String(query || ''))
  return (r.videos || []).slice(0, Math.max(1, limit)).map(toTrack)
}

async function searchAllPlatforms(query, { perPlatform = 2 } = {}) {
  const yt = await searchByPlatform('yt', query, perPlatform).catch(() => [])
  return { yt, sc: [], sp: [], am: [] }
}

async function fromUrl(url, headers) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(90000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return Buffer.from(await res.arrayBuffer())
}

async function downloadTrackAudio(track) {
  const url = track?.url || (track?.youtubeId ? `https://www.youtube.com/watch?v=${track.youtubeId}` : '')
  if (!url) throw new Error('track tidak punya URL')
  const id = url.match(/(?:v=|youtu\.be\/|shorts\/|live\/|embed\/)([\w-]{11})/)?.[1] || track.youtubeId
  const attempts = [
    ['Dino', async () => {
      const r = await ytdlLegacy(url, 'mp3')
      if (!r.status) throw new Error(r.mess)
      return { buffer: await fromUrl(r.download, r.headers), ext: 'mp3' }
    }],
    ['Dino ytmp3', async () => {
      const r = await getMp3(id)
      return { buffer: await fromUrl(r.download, r.headers), ext: 'mp3' }
    }],
    ['MediaDownloader', async () => {
      const r = await mediaDownloader(url)
      const a = r.downloads.find((d) => d.type.includes('audio'))
      if (!a) throw new Error('tidak ada link audio')
      return { buffer: await fromUrl(a.url, { Referer: 'https://mediadownloader.web.id/' }), ext: /m4a/i.test(a.label + a.url) ? 'm4a' : 'mp3' }
    }],
    ['yt-dlp', async () => {
      const r = await ytdlp.download(url, { audio: true })
      try { return { buffer: fs.readFileSync(r.files[0].file), ext: r.files[0].ext } } finally { r.cleanup() }
    }],
    ['SaveTube', async () => ({ buffer: await fromUrl((await savetube(url, { audio: true })).url), ext: 'mp3' })],
    ['API', async () => ({ buffer: await fromUrl(await ytApi(url, true)), ext: 'mp3' })]
  ]
  const errors = []
  for (const [name, run] of attempts) {
    try {
      const got = await run()
      if (got.buffer.length < 40000) throw new Error('file audio kosong/rusak')
      if (got.buffer.length > MAX_BYTES) throw new Error('audio terlalu besar')
      return { ...got, audioSource: `YouTube (${name})` }
    } catch (e) {
      errors.push(`${name}: ${String(e.message || e).slice(0, 120)}`)
    }
  }
  throw new Error(errors.join(' | '))
}

const _exports = { searchByPlatform, searchAllPlatforms, downloadTrackAudio }

export default _exports
export { _exports as 'module.exports' }
