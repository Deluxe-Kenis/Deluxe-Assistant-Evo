// cr: haimiya md saca
// owner/custom — ganti nama, teks, foto, GIF & audio bot langsung dari chat.
// Logika ada di lib/custom.js; nilai tersimpan di database/custom.json (foto/GIF/audio di folder media/)
// dan menimpa settings.js saat bot start.
const S = require("../../haimiya/lib/adapter/core.js")
const C = require("../../haimiya/lib/custom.js")

// cari media di pesan ini atau pesan yang di-reply, sesuai jenis yang dibutuhkan (image / video / audio)
function pickSource(m, kind) {
  const type = kind + 'Message'
  const q = m.quoted
  if (q && (q.mtype === type || q.message?.[type])) return q
  if (m.mtype === type || m.message?.[type]) return m
  return null
}

const handler = async (m, { text, usedPrefix, reply }) => {
  const p = usedPrefix || '.'
  try {
    const raw = String(text || '').trim()
    const head = (raw.split(/\s+/)[0] || '').toLowerCase()
    const rest = raw.slice(head.length).trim()
    const it = head && head !== 'reset' ? C.find(head) : null

    // item media tanpa link → ambil dari foto/video/audio yang dikirim atau di-reply
    if (it && it.media && !rest) {
      const src = pickSource(m, it.media)
      if (src) {
        const buf = await src.download()
        const mime = (src.msg || src).mimetype || src.mimetype || ''
        const r = C.setMedia(it, buf, mime)
        if (!r.ok) return reply('❌ ' + r.reason)
        return reply(`✅ *${it.label}* diganti dan langsung dipakai.\nKetik ${p}menu untuk cek.\nKembalikan: ${p}custom reset ${it.key}`)
      }
    }
    await reply(C.run(text, p))
  } catch (e) {
    console.error('[custom]', e)
    await reply('❌ Gagal: ' + (e && e.message ? e.message : e))
  }
}

handler.command = ["custom", "atur", "customize", "setnama"]
handler.owner = true
handler.noJadiBot = true

module.exports = S.wrap(handler, { category: "owner", name: "custom", desc: "Ganti nama, teks & gambar bot dari chat", usage: ".custom <nomor/nama> <isi baru>" })
