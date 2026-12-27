import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const API = () => ({
  url: (global.rzxApiUrl || global.api?.rzx?.url || '').trim(),
  key: (global.rzxApiKey || global.api?.rzx?.key || '').trim()
})
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
import axios from 'axios'

async function handler(m, { sock, text }) {
  const q = String(text || '').trim()
  if (!q) return m.reply(`*CapCut Downloader*\nFormat: *${m.prefix}${m.command} <link capcut>*`)
  if (!q.includes('capcut.com')) return m.reply('Link CapCut tidak valid.')
  await m.react('⏳')
  try {
    const enc = encodeURIComponent(q)
    const api = API()
    let data = null
    if (api.url) {
      try { data = (await axios.get(`${api.url}/download/capcut?apikey=${api.key}&url=${enc}`, { timeout: 30000 })).data } catch (_) {}
    }
    if (!data?.status || !data?.result) {
      try {
        const base = (global.api?.theresav?.url || '').trim() || 'https://api.theresav.eu'
        const key = (global.api?.theresav?.key || '').trim() || 'rzxaikey'
        const r = await fetch(`${base}/api/download/capcut?url=${enc}`, { headers: { 'x-apikey': key }, signal: AbortSignal.timeout(15000) })
        if (r.ok) {
          const j = await r.json()
          if (j.status && j.download_url) data = { status: true, result: { videoUrl: j.download_url, title: j.metadata?.title || 'CapCut Video', author: { name: 'CapCut Creator' } } }
        }
      } catch (_) {}
    }
    if ((!data?.status || !data?.result) && api.url) {
      try {
        const r = await axios.get(`${api.url}/download/aio?apikey=${api.key}&url=${enc}`, { timeout: 30000 })
        if (r.data?.status && r.data?.result) {
          const rr = r.data.result
          const vid = rr.medias?.find((x) => x.type === 'video') || rr.medias?.[0]
          if (vid?.url) data = { status: true, result: { videoUrl: vid.url, title: rr.title, author: { name: rr.author } } }
        }
      } catch (_) {}
    }
    if (!data?.status || !data?.result) throw new Error('Gagal mengambil data video')
    const r = data.result
    const videoUrl = r.videoUrl || r.url
    let buf = null
    try {
      const v = await axios.get(videoUrl, { responseType: 'arraybuffer', headers: { 'User-Agent': UA }, timeout: 60000 })
      if (v.data) buf = Buffer.from(v.data)
    } catch (_) {}
    const caption = `*CapCut Downloader*\nJudul: ${r.title || 'CapCut Video'}\nTanggal: ${r.date || '-'}\nPengguna: ${r.pengguna || '-'}\nLikes: ${r.likes || '-'}\nAuthor: ${r.author?.name || 'Unknown'}\nUkuran: ${buf ? (buf.length / 1048576).toFixed(1) : '-'} MB`
    await sock.sendMessage(m.chat, { video: buf || { url: videoUrl }, mimetype: 'video/mp4', caption }, { quoted: m })
    await m.react('✅')
  } catch (e) {
    await m.react('❌')
    m.reply(`Error: ${e.message || 'Gagal download video CapCut'}`)
  }
}
handler.command = ['capcut']
export default handler
