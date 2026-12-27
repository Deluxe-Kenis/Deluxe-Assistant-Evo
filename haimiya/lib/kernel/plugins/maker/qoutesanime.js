// cr: PutraMods Officiall
// konversi ke format haimiya md ESM handler: haimiya md kureza
// plugin: qoutesanime — quote anime canvas dari apiii-xrina.my.id
// command: .qoutesanime <teks quote>

const API_BASE  = 'https://apiii-xrina.my.id/canvas/qoutes-anime'
const USERNAME  = 'PutraTzyy - Sang'
const BG_DEFAULT = 'elina'

let handler = async (m, { sock, text, prefix, command, reply }) => {
  const quote = String(text || '').trim()

  if (!quote) {
    return reply(
      `❌ *Format Salah!*\n\n` +
      `Contoh:\n> ${prefix}${command} debu di dalam belenggu, senja di tutupi kelabu`
    )
  }

  await m.react('⏳')

  try {
    const params = new URLSearchParams({
      text:       quote,
      username:   USERNAME,
      background: BG_DEFAULT
    })

    const res = await fetch(`${API_BASE}?${params}`, {
      signal: AbortSignal.timeout(30_000)
    })

    if (!res.ok) throw new Error(`API Error: HTTP ${res.status}`)

    const contentType = res.headers.get('content-type') || ''
    if (!contentType.startsWith('image/')) {
      const body = await res.text()
      throw new Error(`API tidak mengembalikan gambar: ${body.slice(0, 200)}`)
    }

    const buffer = Buffer.from(await res.arrayBuffer())
    if (!buffer.length) throw new Error('Gambar dari API kosong.')

    await sock.sendMessage(m.chat, {
      image:   buffer,
      caption: `✦ *Anime Quote*\n\n${quote}\n\n— ${USERNAME}`
    }, { quoted: m })

    await m.react('✅')
  } catch (err) {
    console.error('[QOUTESANIME]', err)
    await m.react('❌')
    reply(`❌ Gagal membuat quote anime.\n> ${err.message}`)
  }
}

handler.command = ['qoutesanime', 'quoteanime', 'qanime']
handler.help    = ['qoutesanime <teks quote>']
handler.tags    = ['maker']

export default handler
