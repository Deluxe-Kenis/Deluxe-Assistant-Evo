// cr: haimiya md saca — fitur play2 htmlairich dari Haimiya AI MD
// =====================================================================
//  .play2airich <judul lagu | link youtube>   (alias: .play2html, .play2h)
//  Kartu HTML pemutar musik (audio ditanam di kartu) + lirik live sinkron (lrclib), lalu audio biasa dikirim juga.
//  Pengaturan opsional di settings.js:
//    global.play2html = { maxKB: 750, sendAudio: true }
//      maxKB     = batas ukuran audio di kartu (KB mentah). Default 750 seperti Haimiya; turunkan (mis. 200) kalau kartu tidak muncul.
//      sendAudio = kirim juga audio MP3 biasa setelah kartu (default true, sama seperti Haimiya)
// =====================================================================
'use strict'

const lazy = (p) => { try { return require(p) } catch { return null } }
const richui = lazy('../../lib/richui')
const lm = require('../../haimiya/lib/livemedia')
const { buildPlay2HtmlPlayer } = require('../../haimiya/lib/play2html')
const { splitTitle, findVideo, getAudio, makeClip, getCover, getLyrics, toSec } = lm

const cfg = () => Object.assign({ maxKB: 750, sendAudio: true }, global.play2html || {})

module.exports = {
  name: 'play2airich',
  command: ['play2airich', 'play2html', 'play2h'],
  category: 'downloader',
  desc: 'Pemutar musik kartu HTML (airich) dengan lirik live, dari Haimiya',
  usage: '<judul lagu | link youtube>',
  run: async ({ sock, msg, from, args, prefix, react, reply }) => {
    const query = args.join(' ').trim()
    if (!query) return reply(`Masukkan judul lagu.\nContoh: ${prefix}play2airich Ransom Lil Tecca`)
    const c = cfg()
    react && react('⏳')
    try {
      const video = await findVideo(query)
      const { artist, track } = splitTitle(video.title, video.channel)
      const fullSec = toSec(video.duration)
      const maxKB = Number(c.maxKB) > 0 ? Number(c.maxKB) : 750
      const richOk = !!(richui && richui.sendHtml)

      const [got, cover, lyrics] = await Promise.all([
        getAudio(video, richOk ? (b) => makeClip(b, 0, 0, maxKB) : null),
        getCover(video.id).catch(() => ''),
        getLyrics(video).catch(() => ({ mode: 'none', lines: [] }))
      ])

      const name = lyrics.title || track || video.title
      let htmlSent = false
      const clip = got.out
      if (richOk && clip && clip.data.length <= maxKB * 1024) {
        try {
          const html = buildPlay2HtmlPlayer({
            title: name,
            artist: lyrics.artist || artist || video.channel || 'YouTube Music',
            duration: fullSec || 180,
            durationText: video.duration || '',
            thumbnail: cover,
            audio: clip.data,
            mime: clip.mime,
            lyrics
          })
          await richui.sendHtml(sock, from, html, 'HAIMIYA MUSIC PLAYER')
          htmlSent = true
        } catch (e) {
          console.log('[PLAY2AIRICH] kartu gagal terkirim:', e.message)
        }
      }

      if (c.sendAudio !== false || !htmlSent) {
        await sock.sendMessage(from, {
          audio: got.buf,
          mimetype: 'audio/mpeg',
          fileName: `${name.slice(0, 80)}.mp3`,
          ptt: false,
          contextInfo: {
            externalAdReply: {
              title: name,
              body: `${artist || video.channel || 'YouTube'}${video.duration ? ' • ' + video.duration : ''}${htmlSent ? ' • HTML Player Ready' : ''}`,
              thumbnailUrl: `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`,
              mediaType: 2,
              renderLargerThumbnail: true,
              sourceUrl: video.url
            }
          }
        }, { quoted: msg })
      }
      react && react('✅')
    } catch (err) {
      console.log('[PLAY2AIRICH]', err)
      react && react('❌')
      reply(`Gagal memutar lagu: ${err.message || err}`)
    }
  }
}
