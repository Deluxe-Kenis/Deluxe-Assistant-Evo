// .play2 <judul/link> — player musik HTML + lirik (port dari Haimiya MD play2, lib/play2html.js)
import yts from 'yt-search'
import crypto from 'crypto'
import dl from '../../lib/download/core.js'
import player from '../../lib/play2html.js'
import _m96 from '../../lib/play2-scraper.js'
const { downloadTrackAudio } = _m96

const YT = /(?:youtu\.be\/|youtube\.com\/(?:watch\?.*v=|shorts\/|live\/))([\w-]{11})/i
const MAX_BYTES = 50 * 1024 * 1024

async function fetchBuf(url, timeout = 90000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(timeout), headers: { 'User-Agent': dl.UA } })
  if (!r.ok) throw new Error('HTTP ' + r.status)
  if (Number(r.headers.get('content-length') || 0) > MAX_BYTES) throw new Error('File terlalu besar')
  const buf = Buffer.from(await r.arrayBuffer())
  if (buf.length < 1000 || buf.length > MAX_BYTES) throw new Error('Audio tidak valid')
  return buf
}

async function getAudio(url) {
  return (await downloadTrackAudio({ url })).buffer
}

async function sendPlayer(sock, m, html, title) {
  const id = 'play2-' + Date.now() + '-' + crypto.randomBytes(4).toString('hex')
  const data = JSON.stringify({ response_id: id, sections: [{ view_model: { __typename: 'GenAISingleLayoutViewModel', primitive: { __typename: 'GenAIaeacdsnwHtmlPrimitive', trusted_sources: [], payload: html } } }] })
  await sock.relayMessage(m.chat, {
    messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2, botMetadata: { botResponseId: id, verificationMetadata: { proofs: [] } } },
    botForwardedMessage: { message: { richResponseMessage: {
      messageType: 1,
      submessages: [{ messageType: 2, messageText: title }],
      unifiedResponse: { data: Buffer.from(data).toString('base64') },
      contextInfo: { forwardingScore: 1, isForwarded: true, forwardedAiBotMessageInfo: { botJid: '867051314767696@bot' }, forwardOrigin: 4 }
    } } }
  }, { messageId: id })
}

export default {
  platform: 'whatsapp',
  name: 'play2',
  alias: ['ytplay', 'ytp'],
  category: 'download',
  limit: true,
  desc: 'Putar lagu dengan player HTML + lirik',

  async run({ sock, m, text, reply, config, prefix, command }) {
    const q = text.trim()
    if (!q) return reply(`Contoh: *${prefix}${command} Ransom Lil Tecca*`)
    await dl.react(sock, m, '⏳')
    try {
      const videoId = q.match(YT)?.[1]
      const video = videoId ? await yts({ videoId }) : (await yts(q)).videos?.[0]
      if (!video) throw new Error('Lagu tidak ditemukan.')

      const url = video.url || `https://www.youtube.com/watch?v=${video.videoId}`
      const title = video.title || q
      const artist = video.author?.name || 'YouTube Music'
      const seconds = Number(video.seconds || video.duration?.seconds) || 180
      const thumbUrl = video.thumbnail || video.image
      const audio = await getAudio(url)

      try {
        const [lyrics, comp, thumb] = await Promise.all([
          player.getLyrics(title, artist).catch(() => null),
          player.compressOpusForHtml(audio, seconds),
          thumbUrl ? fetchBuf(thumbUrl, 10000).catch(() => null) : null
        ])
        const bot = config.get('botName') || 'Music Player'
        const html = player.buildPlay2HtmlPlayer({
          title, artist, lyrics, brand: bot,
          totalSec: comp.trimSec || seconds,
          poster: thumb ? player.toDataUri(thumb) : '',
          audioDataUri: `data:${player.OPUS_MIME};base64,${comp.buf.toString('base64')}`,
          bitrate: comp.bitrate,
          isTrimmed: Boolean(comp.trimSec)
        })
        await sendPlayer(sock, m, html, `${bot} Music Player`)
      } catch (e) {
        // player gagal dibuat/dikirim -> kirim audio biasa
        console.warn('[play2] player HTML gagal:', e.message)
        await sock.sendMessage(m.chat, { audio, mimetype: audio.slice(4, 8).toString() === 'ftyp' ? 'audio/mp4' : 'audio/mpeg' }, { quoted: m.msg })
      }
      await dl.react(sock, m, '✅')
    } catch (e) {
      await dl.react(sock, m, '❌')
      throw e
    }
  }
}
