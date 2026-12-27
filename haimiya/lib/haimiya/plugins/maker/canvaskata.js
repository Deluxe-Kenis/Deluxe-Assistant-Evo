// cr: haimiya md kureza
// plugin: canvaskata — generate canvas kata Timothy (teks headline + deskripsi di atas template)
// canvas lib oleh Razeerh, channel: https://whatsapp.com/channel/0029VbCMK1N35fLocOdiz00T
// command: .canvaskata <judul>|<deskripsi>
//          .katatimothy <judul>|<deskripsi>

const path = require('path')

// canvas lib ada di lib/haimiya/lib/canvas-kataTimothy.js
const { generate } = require(path.join(__dirname, '../../lib/canvas-kataTimothy.js'))

let handler = async (m, { KUREZA, text, Reply, isCreator, isPremium, checkLimit, addLimit }) => {
  const react = (e) => KUREZA.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})

  if (typeof checkLimit === 'function' && checkLimit(m.sender, isPremium, isCreator)) {
    return Reply(global.mess?.limit || '❌ Limit harian kamu habis!')
  }

  const q = String(text || m.quoted?.text || '').trim()
  if (!q) {
    return Reply(
      `❌ *Format Salah!*\n\n` +
      `Contoh:\n` +
      `> .canvaskata lu gak capek hidup begitu?|Hidup Cuma Sekali, Jangan Jadi Pecundang\n\n` +
      `📌 Bagian sebelum \`|\` = judul (headline)\n` +
      `📌 Bagian sesudah \`|\` = deskripsi (opsional)`
    )
  }

  // parse: bagian sebelum | = headline, sesudah | = deskripsi
  const pipeIdx = q.indexOf('|')
  const headline    = pipeIdx !== -1 ? q.slice(0, pipeIdx).trim() : q
  const description = pipeIdx !== -1 ? q.slice(pipeIdx + 1).trim() : ''

  if (!headline) return Reply('❌ Judul (headline) tidak boleh kosong.')

  await react('⏳')

  try {
    const buffer = await generate(headline, description)

    await react('✅')
    if (typeof addLimit === 'function') addLimit(m.sender, isPremium, isCreator)

    return KUREZA.sendMessage(
      m.chat,
      { image: buffer, caption: `🖼️ *Canvas Kata*\n📌 ${headline}${description ? `\n📝 ${description}` : ''}` },
      { quoted: m }
    )
  } catch (err) {
    console.error('[CANVASKATA]', err.message)
    await react('❌')
    return Reply('❌ Gagal generate canvas: ' + err.message)
  }
}

handler.command = ['canvaskata', 'katatimothy', 'ckata']
handler.help    = ['canvaskata <judul>|<deskripsi>']
handler.tags    = ['maker']
handler.limit   = true

module.exports = handler
