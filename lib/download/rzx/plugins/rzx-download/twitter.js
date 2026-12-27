import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const API = () => ({
  url: (global.rzxApiUrl || global.api?.rzx?.url || '').trim(),
  key: (global.rzxApiKey || global.api?.rzx?.key || '').trim()
})
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
import axios from 'axios'
import FormData from 'form-data'
import * as cheerio from 'cheerio'

async function handler(m, { sock, text }) {
  const q = String(text || '').trim()
  if (!q) return m.reply(`Link Twitter/X-nya mana?\n\nContoh: *${m.prefix}${m.command} https://x.com/user/status/123*`)
  if (!/x\.com|twitter\.com/i.test(q)) return m.reply('Link tidak valid!')
  await m.react('⏳')
  try {
    const result = []
    try {
      const form = new FormData()
      form.append('q', q); form.append('lang', 'en'); form.append('cftoken', '')
      const { data } = await axios.post('https://savetwitter.net/api/ajaxSearch', form, { headers: form.getHeaders(), timeout: 15000 })
      if (data?.data) {
        const $ = cheerio.load(data.data)
        $('.dl-action a').each((_, el) => {
          const link = $(el).attr('href'); const label = $(el).text().trim()
          if (link && label.includes('Download MP4')) result.push({ quality: label.replace('Download MP4', '').replace(/[()]/g, '').trim(), url: link })
        })
      }
    } catch (_) {}
    const api = API()
    if (!result.length && api.url) {
      try {
        const r = await axios.get(`${api.url}/download/aio`, { params: { apikey: api.key, url: q }, timeout: 25000 })
        if (r.data?.status && r.data?.result?.medias) {
          for (const v of r.data.result.medias.filter((x) => x.type === 'video')) result.push({ quality: v.quality || 'HD', url: v.url })
        }
      } catch (_) {}
    }
    if (!result.length) { await m.react('❌'); return m.reply('Video tidak ditemukan.') }
    const best = result.find((v) => v.quality.includes('1280')) || result.find((v) => v.quality.includes('720')) || result[0]
    let buf = null
    try {
      const r = await axios.get(best.url, { responseType: 'arraybuffer', headers: { 'User-Agent': UA }, timeout: 45000 })
      if (r.data) buf = Buffer.from(r.data)
    } catch (_) {}
    await sock.sendMessage(m.chat, { video: buf || { url: best.url }, caption: `*Twitter/X*\nKualitas: *${best.quality}*` + (result.length > 1 ? `\n\nKualitas lain:\n` + result.filter((v) => v !== best).map((v) => `• ${v.quality}: ${v.url}`).join('\n') : '') }, { quoted: m })
    await m.react('✅')
  } catch (e) {
    console.error('[twitter]', e.message)
    await m.react('❌')
    m.reply('Terjadi kesalahan saat memproses permintaan.')
  }
}
handler.command = ['twitter']
export default handler
