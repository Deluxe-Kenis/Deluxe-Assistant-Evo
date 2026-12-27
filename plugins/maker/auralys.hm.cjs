// cr: haimiya md saca
// maker/auralys — kartu 4 lagu Spotify + foto (API izzxd /api/maker/auralys). Kunci: global.izzxdkey di settings.js.
// Logika ada di lib/auralys.js.
//
// Pakai:  kirim foto + caption  .auralys dewa 19            (4 lagu teratas otomatis)
//         .auralys lagu1 | lagu2 | lagu3 | lagu4            (judul atau link Spotify)
//         tanpa foto → otomatis pakai foto profil / cover lagu pertama
const S = require("../../haimiya/lib/adapter/core.js")
const A = require("../../haimiya/lib/auralys.js")
const izzxd = require("../../haimiya/lib/izzxd.js")
const { uploadBuffer } = require("../../haimiya/lib/upload.js")

const isImg = (x) => !!x && (
  x.mtype === 'imageMessage' || x.mtype === 'stickerMessage' ||
  !!x.message?.imageMessage || !!x.message?.stickerMessage ||
  /^image\//i.test(x.mimetype || '')
)
const pickImage = (m) => (isImg(m) ? m : isImg(m.quoted) ? m.quoted : null)

async function profileImageUrl(sock, m) {
  try {
    const u = await sock.profilePictureUrl(m.sender, 'image')
    if (!u) return ''
    const res = await fetch(u, { signal: AbortSignal.timeout(20000) })
    if (!res.ok) return ''
    return (await uploadBuffer(Buffer.from(await res.arrayBuffer()), `auralys-pp-${Date.now()}.jpg`)) || ''
  } catch { return '' }
}

const handler = async (m, { sock, text, usedPrefix, command, reply }) => {
  const p = usedPrefix || '.'
  const parsed = A.parseInput(text)
  if (!parsed.items.length) return reply(A.guide(p, command || 'auralys'))

  const jid = m.chat || m.key?.remoteJid
  try { await m.react('🕒') } catch {}

  try {
    const { tracks, firstThumb } = await A.resolveTracks(parsed.items)

    // foto: dikirim/di-reply → link di perintah → foto profil → cover lagu pertama
    let image = parsed.imageUrl
    const photo = pickImage(m)
    if (!image && photo) {
      const buf = await photo.download()
      if (!buf || !buf.length) throw new Error('Gagal mengunduh foto.')
      image = await uploadBuffer(buf, `auralys-${Date.now()}.jpg`)
      if (!image) throw new Error('Gagal mengunggah foto ke hosting sementara. Coba lagi sebentar lagi.')
    }
    if (!image) image = await profileImageUrl(sock, m)
    if (!image) image = firstThumb
    if (!image) throw new Error('Foto tidak ada. Kirim/reply foto dengan perintah ini, atau tempel link gambar.')

    const out = await A.generate(izzxd, { image, tracks, version: parsed.version, ratio: parsed.ratio })
    const cap = A.caption({ tracks, version: parsed.version, ratio: parsed.ratio })
    await sock.sendMessage(jid, out.kind === 'video' ? { video: out.buffer, caption: cap } : { image: out.buffer, caption: cap }, { quoted: m })
    try { await m.react('✅') } catch {}
  } catch (err) {
    try { await m.react('❌') } catch {}
    return reply('Gagal membuat Auralys:\n' + izzxd.errMessage(err))
  }
}

handler.command = ["auralys", "auralyscard"]

module.exports = S.wrap(handler, { category: "maker", name: "auralys", desc: "Kartu 4 lagu Spotify + fotomu (cukup ketik judul/artis)", usage: ".auralys <judul/artis> atau .auralys lagu1 | lagu2 | lagu3 | lagu4" })
