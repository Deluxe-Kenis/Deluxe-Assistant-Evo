import { createRequire } from 'module'
const require = createRequire(import.meta.url)

async function handler(m, { sock, text }) {
  const q = String(text || '').trim()
  if (!q) return m.reply(`Contoh: *${m.prefix}${m.command} https://open.spotify.com/track/xxx*`)
  if (!q.includes('open.spotify.com/')) return m.reply('Link Spotify tidak valid.')
  await m.react('⏳')
  try {
    const { resolveSpotifyDownload, fetchSpotifyLyrics } = require('../../lib/spotifyHelper.cjs')
    const opt = { rzxUrl: global.rzxApiUrl || global.api?.rzx?.url, rzxKey: global.rzxApiKey || global.api?.rzx?.key }
    const { buffer, download, title, artist } = await resolveSpotifyDownload(q, opt)
    if (buffer && buffer.length > 50 * 1024 * 1024) return m.reply('File terlalu besar (di atas 50MB).')
    await sock.sendMessage(m.chat, { audio: buffer || { url: download }, mimetype: 'audio/mpeg', ptt: false }, { quoted: m })
    try {
      const l = await fetchSpotifyLyrics(title, artist, opt)
      if (l?.lyrics) await sock.sendMessage(m.chat, { text: `🎶 *Lyrics: ${l.trackName} - ${l.artistName}*\n\n${l.lyrics}` }, { quoted: m })
    } catch (_) {}
    await m.react('✅')
  } catch (e) {
    console.error('[spdown]', e.message)
    await m.react('❌')
    m.reply('Gagal mengunduh lagu Spotify. Coba link lain.')
  }
}
handler.command = ['spdown', 'spotifydl']
export default handler
