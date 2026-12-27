// cr: haimiya md saca
// tools/ascii — gambar/stiker → ASCII art, tampil sebagai kartu RICH HTML (ada tombol "click to copy")
//
// Nama Plugins: ascii (ide dari Leenz) — Creator: JoooTzyh — no hapus sumber
// Channel: https://whatsapp.com/channel/0029VbCMK1N35fLocOdiz00T
// Diport ke Haimiya MD. Mesin ada di lib/asciiart.js. Butuh paket "sharp" (sudah ada di package.json).
//
// Pakai: kirim/reply gambar atau stiker + caption
//   .ascii [1:1 | 16:9 | 68x46] [color] [inv] [blocks|min]
const S = require("../../haimiya/lib/adapter/core.js")
const A = require("../../haimiya/lib/asciiart.js")

const lazy = (p) => { try { return require(p) } catch { return null } }

const isImg = (x) => !!x && (
  x.mtype === 'imageMessage' || x.mtype === 'stickerMessage' ||
  !!x.message?.imageMessage || !!x.message?.stickerMessage ||
  /^image\//i.test(x.mimetype || '') ||
  (x.mtype === 'documentMessage' && /^image\//i.test(x.mimetype || ''))
)
const pickImage = (m) => (isImg(m) ? m : isImg(m.quoted) ? m.quoted : null)

async function sendCard(sock, jid, m, html, label) {
  const richui = lazy('../../lib/richui')
  const richsend = lazy('../../lib/richsend')
  if (richsend && typeof richsend.sendHtml === 'function') return richsend.sendHtml(sock, jid, html, { label, quoted: m })
  if (richui && typeof richui.sendHtml === 'function') return richui.sendHtml(sock, jid, html, label)
  throw new Error('modul kartu rich tidak tersedia')
}

const handler = async (m, { sock, text, usedPrefix, command, reply }) => {
  const p = usedPrefix || '.'
  const src = pickImage(m)
  if (!src) {
    return reply(`*Kirim atau reply gambar/stiker dulu!*\n\nContoh:\n${p}${command || 'ascii'} [1:1 | 16:9 | 68x46] [color] [inv] [blocks|min]\n\n• color = berwarna\n• inv = warna dibalik\n• blocks / min = gaya karakter\n• 16:9, 9:16, 4:5, dst = paksa rasio`)
  }

  const opts = A.parseOptions(text)
  const jid = m.chat || m.key?.remoteJid
  try { await m.react('🕒') } catch {}

  try {
    const buf = await src.download()
    if (!buf || !buf.length) throw new Error('Gagal mengunduh gambar/stiker.')

    const r = await A.imageToAscii(buf, opts)
    // watermark kartu = global.credit (default 'KurezaMD'; ganti lewat .custom credit)
    const brandName = String(global.credit || 'KurezaMD').trim()
    const html = A.buildAsciiHtmlCard({
      plainAscii: r.plainAscii, displayHtml: r.displayHtml,
      width: r.width, height: r.height, totalChars: r.plainAscii.length,
      effectiveRatio: r.effectiveRatio, aspectLabel: r.aspectLabel, brandName
    })

    try {
      await sendCard(sock, jid, m, html, `ASCII Art ${r.aspectLabel}`)
    } catch (e) {
      // kartu rich gagal → kirim teks biasa supaya hasilnya tetap bisa disalin
      console.error('[ascii] kartu rich gagal, kirim teks:', e && e.message)
      await reply('```\n' + r.plainAscii + '\n```')
    }
    try { await m.react('✅') } catch {}
  } catch (err) {
    try { await m.react('❌') } catch {}
    return reply('Gagal mengonversi gambar ke ASCII:\n' + (err && err.message ? err.message : err))
  }
}

handler.command = ["ascii", "img2ascii", "toascii", "imagetoasci", "imgascii"]

module.exports = S.wrap(handler, { category: "tools", name: "ascii", desc: "Gambar/stiker jadi ASCII art (kartu rich + tombol copy)", usage: ".ascii [1:1|16:9|68x46] [color] [inv] [blocks|min]" })
