// cr: haimiya md saca
// .terabox — unduh file TeraBox lewat API izzxd (GET /api/downloader/terabox).
// Kunci: global.izzxdkey di settings.js.
'use strict'
const izz = require('../../haimiya/lib/izzxd')

const LINK_RE = /^https?:\/\/(?:[\w-]+\.)?(?:terabox|1024terabox|teraboxapp|terabox\.app|4funbox|mirrobox|nephobox|freeterabox|momerybox|tibibox)\.[a-z.]+\/(?:s|wap\/share\/filelist)/i

const pick = (o, keys) => { for (const k of keys) if (o?.[k] != null && o[k] !== '') return o[k]; return '' }

// kumpulkan semua file (objek yang punya link unduhan) dari JSON apa pun bentuknya
function collectFiles(node, out = [], depth = 0) {
  if (!node || depth > 5) return out
  if (Array.isArray(node)) { node.forEach((n) => collectFiles(n, out, depth + 1)); return out }
  if (typeof node === 'string') return out
  if (typeof node !== 'object') return out
  const url = pick(node, ['download_url', 'downloadUrl', 'dlink', 'download', 'direct_link', 'url', 'link'])
  if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
    out.push({
      url,
      name: String(pick(node, ['filename', 'file_name', 'name', 'title', 'server_filename']) || ''),
      size: pick(node, ['size', 'filesize', 'file_size'])
    })
    return out
  }
  for (const k of Object.keys(node)) if (typeof node[k] === 'object') collectFiles(node[k], out, depth + 1)
  return out
}

const fmtSize = (s) => {
  const n = Number(s)
  if (!Number.isFinite(n) || n <= 0) return typeof s === 'string' ? s : '-'
  return n >= 1048576 ? (n / 1048576).toFixed(2) + ' MB' : (n / 1024).toFixed(1) + ' KB'
}

module.exports = {
  name: 'terabox-izzxd',
  command: ['terabox', 'tera', 'terabox2'],
  category: 'downloader',
  desc: 'Unduh file dari TeraBox (API izzxd)',
  usage: '<link terabox>',
  run: async ({ sock, msg, from, text, prefix, command, react, reply }) => {
    const p = prefix || '.'
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
    const qtext = quoted?.conversation || quoted?.extendedTextMessage?.text || ''
    const url = (String(text || qtext || '').match(/https?:\/\/\S+/) || [])[0]
    if (!url) return reply(`📦 *TERABOX DOWNLOADER*\n\nContoh:\n${p}${command} https://1024terabox.com/s/1uSqNR3yx8BdyScfbBT-1jA`)
    if (!LINK_RE.test(url)) return reply('Link harus berupa link *share TeraBox* (…/s/xxxx).')
    try {
      react?.('⏳')
      const r = await izz.call('/api/downloader/terabox', { url }, 90000)
      if (!r.json) throw new Error('Respon API tidak dikenali.')
      const files = collectFiles(r.json).slice(0, 3)
      if (!files.length) throw new Error(izz.toText(r.json) || 'File tidak ditemukan.')
      for (const f of files) {
        const name = (f.name || 'terabox_file').replace(/[\\/:*?"<>|]+/g, '_')
        const caption = `📦 *TERABOX*\n\n📄 Nama: ${name}\n💾 Ukuran: ${fmtSize(f.size)}`
        try {
          const buffer = await izz.download(f.url, 240000)
          await sock.sendMessage(from, { document: buffer, mimetype: 'application/octet-stream', fileName: name, caption }, { quoted: msg })
        } catch (e) {
          // file terlalu besar / gagal diunduh bot → kirim link langsung
          await reply(`${caption}\n\n🔗 ${f.url}\n\n_Gagal dikirim sebagai file (${izz.errMessage(e)}), pakai link di atas._`)
        }
      }
      react?.('✅')
    } catch (e) {
      console.error('[TERABOX]', izz.errMessage(e))
      react?.('❌')
      return reply(`❌ Gagal mengunduh TeraBox: ${izz.errMessage(e)}`)
    }
  }
}
