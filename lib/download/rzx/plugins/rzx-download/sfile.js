import { sfileSearch, sfileDownload } from '../../lib/services/scraper.js'

async function handler(m, { sock, text }) {
  const q = String(text || '').trim()
  if (!q) return m.reply(`*SFILE DOWNLOADER*\n\nContoh: ${m.prefix}${m.command} https://sfile.co/b6rjCObyfe7\natau pencarian: ${m.prefix}${m.command} minecraft`)
  if (/sfile\.(?:co|mobi)/i.test(q)) {
    await m.react('⏳')
    try {
      let data
      try { data = await sfileDownload(q, true) } catch (_) { data = await sfileDownload(q, false) }
      const caption = `*SFILE DOWNLOADER*\nNama: ${data.filename}\nUkuran: ${data.filesize}\nTipe: ${data.mimetype}\nUploader: ${data.author || 'Anonymous'}`
      await sock.sendMessage(m.chat, {
        document: Buffer.isBuffer(data.buffer) ? data.buffer : { url: data.directUrl },
        fileName: data.filename, mimetype: data.mimetype, caption
      }, { quoted: m })
      await m.react('✅')
    } catch (e) {
      console.error('[sfile]', e.message)
      await m.react('❌')
      m.reply(`Gagal mengunduh file Sfile: ${e.message || e}`)
    }
  } else {
    await m.react('🔍')
    try {
      const results = await sfileSearch(q)
      if (!results || !results.length) return m.reply('File tidak ditemukan di Sfile.')
      let msg = '*SFILE SEARCH*\n\n'
      results.slice(0, 10).forEach((v, i) => { msg += `*${i + 1}.* ${v.title}\n> Ukuran: ${v.size}\n> Link: ${v.link}\n\n` })
      msg += `Ketik: ${m.prefix}${m.command} <link> untuk mengunduh`
      await m.reply(msg)
      await m.react('✅')
    } catch (e) {
      await m.react('❌')
      m.reply(`Gagal mencari file Sfile: ${e.message || e}`)
    }
  }
}
handler.command = ['sfile']
export default handler
