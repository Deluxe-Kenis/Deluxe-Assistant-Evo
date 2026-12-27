// .qrcode <teks|link>  (alias .txt2qr)    .barcode <angka/teks>
const ENC = encodeURIComponent

export default {
  platform: 'whatsapp',
  name: 'qrcode',
  alias: ['txt2qr', 'barcode'],
  category: 'tools',
  desc: 'Buat QR code (.qrcode) atau barcode (.barcode) dari teks',

  async run({ sock, m, command, text, prefix, reply }) {
    const input = String(text || m.quoted?.text || '').trim()
    if (!input) return reply(command === 'barcode' ? `Contoh: ${prefix}barcode 8991234567890` : `Contoh: ${prefix}qrcode https://google.com`)
    if (input.length > 900) return reply('❌ Teks terlalu panjang (maks 900 karakter).')

    const isBar = command === 'barcode'
    const url = isBar ? `https://barcodeapi.org/api/128/${ENC(input)}` : `https://quickchart.io/qr?size=500&margin=2&text=${ENC(input)}`
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) })
      if (!res.ok) throw new Error(`layanan membalas ${res.status}`)
      const image = Buffer.from(await res.arrayBuffer())
      await sock.sendMessage(m.chat, { image, caption: isBar ? `📦 Barcode:\n${input}` : `🔳 QR: ${input.length > 80 ? input.slice(0, 80) + '…' : input}` }, { quoted: m.msg })
    } catch (e) {
      await reply(`❌ Gagal membuat ${isBar ? 'barcode' : 'QR code'}: ${e.message}`)
    }
  }
}
