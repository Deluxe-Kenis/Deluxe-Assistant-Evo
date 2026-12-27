// cr: Haimiya MD — .ocr [bahasa] : baca teks dari gambar (OCR.space)
// Bahasa: eng (bawaan, cocok untuk teks Latin/Indonesia), jpn, kor, chs, ara, rus, dll. Kunci publik "helloworld" bisa dibatasi; isi global.ocrKey di settings.js untuk kunci sendiri.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import sharp from 'sharp'
import _m226 from '../../lib/basic/media.js'
const { mediaOf } = _m226

export default {
  platform: 'whatsapp',
  name: 'ocr',
  alias: ['totext', 'bacateks'],
  category: 'tools',
  limit: true,
  desc: 'Ambil teks dari gambar (.ocr, reply foto)',

  async run({ sock, m, args, reply, prefix, command, isOwner, isPremium }) {
    const cancel = (t) => { require('../../lib/limit').refund([m.sender, ...m.altIds], isOwner || isPremium); return reply(t) }
    const media = mediaOf(m)
    if (!media || media.kind !== 'image') return cancel(`Reply atau kirim foto dengan caption ${prefix}${command} [bahasa]`)
    await sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {})
    try {
      // batas file gratis OCR.space 1MB: kecilkan dulu
      const img = await sharp(await media.download()).rotate().resize(2200, 2200, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer()
      const f = new FormData()
      f.append('apikey', global.ocrKey || 'helloworld')
      f.append('language', (args[0] || 'eng').toLowerCase())
      f.append('OCREngine', '2')
      f.append('scale', 'true')
      f.append('base64Image', `data:image/jpeg;base64,${img.toString('base64')}`)
      const r = await fetch('https://api.ocr.space/parse/image', { method: 'POST', body: f, signal: AbortSignal.timeout(60000) })
      const j = await r.json()
      if (j.IsErroredOnProcessing) return cancel(`❌ ${[].concat(j.ErrorMessage || 'OCR gagal').join(' ')}`)
      const text = (j.ParsedResults || []).map((p) => p.ParsedText).join('\n').trim()
      if (!text) return cancel('❌ Tidak ada teks terdeteksi di gambar.')
      return reply(`📝 *Hasil OCR*\n\n${text}`)
    } catch (e) {
      console.error('[ocr]', e.message)
      return cancel('❌ OCR gagal, coba lagi nanti.')
    }
  }
}
