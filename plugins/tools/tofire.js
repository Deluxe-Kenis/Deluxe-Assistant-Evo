/*
 * Plugin : tofire — efek foto "mobil terbakar" (ledakan + api).
 * Pakai  : .tofire  (reply/kirim foto)
 *          .tofire portrait / .tofire square   -> pilih rasio
 *          .tofire <url-foto>                  -> pakai link langsung
 * Sumber : diambil dari reze_ai_MD_V15_0_0.zip (plugins/tools/tofire.js),
 *          dilucuti boilerplate ESM-wrapper-nya dan dikembalikan ke
 *          CommonJS konvensi reze-md (module.exports, ctx { m, sock, text,
 *          reply, prefix }). Rantai upload (uguu.se → qu.ax → tmpfiles.org)
 *          dipertahankan karena itu publik & tidak butuh kunci apa pun.
 *
 * ⚠️ BAGIAN YANG CUMA SAM YANG PUNYA:
 *   Efek "tofire" itu sendiri dihasilkan oleh API privat milik Haimiya MD
 *   (http://127.0.0.1:4000/imagecreator/tofire dan cadangannya
 *   https://api-diezy.clutch.ai.id/...) yang butuh apikey dari global.api.reze.key.
 *   Itu bukan API publik — kalau Sam tidak punya akses/host API itu sendiri,
 *   baris API_ENDPOINTS di bawah perlu diganti ke endpoint efek foto lain
 *   yang Sam punya aksesnya (banyak bot sejenis pakai layanan seperti
 *   api.siputzx.my.id / api.ferdev.my.id untuk kategori "maker/effect" —
 *   tinggal cari endpoint yang punya efek serupa).
 *
 * Ketergantungan: axios, form-data
 */
import axios from 'axios'
import FormData from 'form-data'

// Ganti dua baris ini kalau sudah punya endpoint/apikey sendiri untuk efek tofire.
const API_KEY = () => (global.api?.reze?.key) || process.env.TOFIRE_API_KEY || 'rzxaiapikeybaru'
const API_ENDPOINTS = (imageUrl, ratioParam) => [
  `http://127.0.0.1:4000/imagecreator/tofire?apikey=${encodeURIComponent(API_KEY())}&url=${encodeURIComponent(imageUrl)}${ratioParam}`,
  `https://api-diezy.clutch.ai.id/imagecreator/tofire?apikey=${encodeURIComponent(API_KEY())}&url=${encodeURIComponent(imageUrl)}${ratioParam}`
]

async function uploadCDN(buffer, mimeType = 'image/jpeg') {
  const ext = mimeType.includes('png') ? 'png' : 'jpg'

  try {
    const form = new FormData()
    form.append('files[]', buffer, { filename: `tofire_${Date.now()}.${ext}` })
    const res = await axios.post('https://uguu.se/upload.php', form, {
      headers: { ...form.getHeaders(), 'User-Agent': 'Mozilla/5.0' }, timeout: 20000
    })
    if (res.data?.files?.[0]?.url) return res.data.files[0].url
  } catch (e) { console.warn('[tofire Uguu Error]', e.message) }

  try {
    const form = new FormData()
    form.append('files[]', buffer, { filename: `tofire_${Date.now()}.${ext}` })
    const res = await axios.post('https://qu.ax/upload.php', form, {
      headers: { ...form.getHeaders(), referrer: 'https://qu.ax/', 'User-Agent': 'Mozilla/5.0' }, timeout: 20000
    })
    if (res.data?.files?.[0]?.url) return res.data.files[0].url
  } catch (e) { console.warn('[tofire Quax Error]', e.message) }

  try {
    const form = new FormData()
    form.append('file', buffer, { filename: `tofire_${Date.now()}.${ext}` })
    const res = await axios.post('https://tmpfiles.org/api/v1/upload', form, { headers: form.getHeaders(), timeout: 20000 })
    if (res.data?.data?.url) return res.data.data.url.replace('tmpfiles.org/', 'tmpfiles.org/dl/')
  } catch (e) { console.warn('[tofire tmpfiles Error]', e.message) }

  return null
}

export default {
  name: 'tofire',
  alias: ['fire'],
  category: 'tools',
  desc: 'Efek foto mobil terbakar (ultra HD)',

  async run({ m, sock, text, reply, prefix }) {
    const q = m.quoted || m
    const mime = (q.msg || q.message || q)?.mimetype || ''
    const trimmedText = String(text || '').trim()
    const isDirectUrl = /^https?:\/\/.+/i.test(trimmedText)

    if (!/image/.test(mime) && !isDirectUrl) {
      return reply(
`╭─❏ *🔥 TO FIRE EXPLOSION*
│▣ Kirim atau reply foto dengan command:
│▣ • *${prefix}tofire*
│▣
│▣ *Opsi Tambahan:*
│▣ • *${prefix}tofire portrait* (Template 9:16)
│▣ • *${prefix}tofire square* (Template 1:1)
│▣ • Atau kirim link: *${prefix}tofire <url-foto>*
╰──────────❏`
      )
    }

    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})
    try {
      await react('⏱️')

      let imageUrl
      if (isDirectUrl) {
        imageUrl = trimmedText.split(' ')[0]
      } else {
        const mediaBuffer = await q.download?.().catch(() => null)
        if (!mediaBuffer || !mediaBuffer.length) return reply('❌ Gagal mengunduh gambar. Pastikan media dapat diakses.')
        const cdnUrl = await uploadCDN(mediaBuffer, mime || 'image/jpeg')
        if (!cdnUrl) return reply('❌ Gagal mengunggah foto ke cloud server. Coba kirim ulang foto.')
        imageUrl = cdnUrl
      }

      let ratioParam = ''
      if (/portrait|9:16|vertical/i.test(trimmedText)) ratioParam = '&ratio=portrait'
      else if (/square|1:1|landscape/i.test(trimmedText)) ratioParam = '&ratio=square'

      let apiRes, lastErr
      for (const apiUrl of API_ENDPOINTS(imageUrl, ratioParam)) {
        try {
          apiRes = await axios.get(apiUrl, { responseType: 'arraybuffer', timeout: 90000, headers: { 'User-Agent': 'Bot/1.0' } })
          const contentType = apiRes.headers['content-type'] || ''
          if (contentType.includes('application/json')) {
            const errJson = JSON.parse(Buffer.from(apiRes.data).toString('utf-8'))
            throw new Error(errJson.error || 'Gagal memproses gambar dari API')
          }
          if (apiRes.data && apiRes.data.length > 5000) break
        } catch (err) { lastErr = err }
      }

      if (!apiRes?.data || apiRes.data.length < 5000) throw new Error(lastErr?.message || 'Gagal memproses gambar dari API')

      await sock.sendMessage(m.chat, {
        image: Buffer.from(apiRes.data),
        caption:
`╭─❏ *🔥 TO FIRE MEME (ULTRA HD)*
│▣ *Efek* : Ledakan Mobil Terbakar
│▣ *Status* : Sukses ✅
╰──────────❏`
      }, { quoted: m.msg })

      await react('✅')
    } catch (e) {
      console.error('[tofire]', e)
      await react('❌')
      await reply(`❌ *Gagal membuat foto To Fire:*\n${e?.response?.data?.error || e?.message || e}`)
    }
  }
}
