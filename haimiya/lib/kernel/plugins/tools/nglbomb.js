// cr: haimiya md kureza
// plugin: nglbomb — kirim pesan anonim massal ke NGL seseorang
// command: .ngl <username> <jumlah> <pesan>
// enc mode: .nglenc <username> <jumlah> <pesan> → pesan di-encode base64 sebelum dikirim

const BASE_URL = process.env.RCHV2_URL?.replace(/\/tools\/reactch$/, '') || 'https://vamxapi.my.id/api/v1'
const API_KEY  = process.env.RCHV2_API_KEY || ''

const DEFAULT_DELAY = 400   // ms antar kirim
const MAX_COUNT     = 50    // batas atas
const MAX_COUNT_ENC = 50

/**
 * Encode pesan ke base64 URL-safe — biar tidak keliatan plain di NGL inbox.
 * Receiver bisa decode manual kalau mau, bukan enkripsi kuat, cukup untuk obfuscate.
 */
function encodeMsg(text) {
  return Buffer.from(text, 'utf8').toString('base64url')
}

async function sendNgl(username, message, count, delay, encoded) {
  const key = API_KEY
  if (!key) throw new Error('RCHV2_API_KEY belum diset di .env')

  const finalMsg = encoded ? encodeMsg(message) : message
  const results  = []

  for (let i = 0; i < count; i++) {
    try {
      const res  = await fetch(`${BASE_URL}/tools/ngl`, {
        method:  'POST',
        headers: { 'x-api-key': key, 'Content-Type': 'application/json' },
        body:    JSON.stringify({ username, message: finalMsg, count: '1', delay: String(delay) }),
        signal:  AbortSignal.timeout(30_000)
      })
      const json = await res.json().catch(() => ({}))
      const ok   = json.success !== false && json.status !== false && json.status !== 'error' && res.ok
      results.push({ i: i + 1, ok, msg: json.message || json.msg || (ok ? 'ok' : 'gagal') })
    } catch (e) {
      results.push({ i: i + 1, ok: false, msg: e.message })
    }

    if (i < count - 1) await new Promise(r => setTimeout(r, delay))
  }

  const berhasil = results.filter(r => r.ok).length
  const gagal    = results.length - berhasil
  return { berhasil, gagal, total: count, encoded, finalMsg }
}

let handler = async (m, { text, prefix, command, reply }) => {
  const p   = prefix || '.'
  const cmd = command || 'ngl'
  const enc = cmd === 'nglenc'

  if (!text) {
    return reply(
      `❌ *Format Salah!*\n\n` +
      `Contoh:\n` +
      `> ${p}ngl username 10 pesan kamu\n` +
      `> ${p}nglenc username 10 pesan kamu _(pesan di-encode)_\n\n` +
      `📌 Maks ${MAX_COUNT}x kirim. Delay default ${DEFAULT_DELAY}ms.`
    )
  }

  const parts    = text.trim().split(/\s+/)
  const username = parts[0]
  const rawCount = parseInt(parts[1], 10)
  const message  = parts.slice(2).join(' ')

  if (!username) return reply('❌ Username NGL target wajib diisi.')
  if (!message)  return reply('❌ Pesan wajib diisi.')
  if (isNaN(rawCount) || rawCount < 1) return reply('❌ Jumlah kirim harus angka minimal 1.')

  const count = Math.min(enc ? MAX_COUNT_ENC : MAX_COUNT, rawCount)

  reply(
    `⏳ *Mengirim ${count}x ke @${username}...*\n` +
    `${enc ? '🔒 Mode enc: pesan di-encode base64url sebelum dikirim.\n' : ''}` +
    `💬 Pesan: _${message.slice(0, 60)}${message.length > 60 ? '…' : ''}_`
  )

  try {
    const result = await sendNgl(username, message, count, DEFAULT_DELAY, enc)
    return reply(
      `${result.berhasil === result.total ? '✅' : result.berhasil > 0 ? '⚠️' : '❌'} *NGL Bomb Selesai*\n\n` +
      `👤 Target   : @${username}\n` +
      `📨 Berhasil : ${result.berhasil}/${result.total}\n` +
      `❌ Gagal    : ${result.gagal}/${result.total}\n` +
      `${enc ? `🔒 Enc Msg  : \`${result.finalMsg.slice(0, 40)}…\`\n` : ''}` +
      `📝 Pesan    : _${message.slice(0, 60)}${message.length > 60 ? '…' : ''}_`
    )
  } catch (e) {
    return reply('❌ *Error:* ' + e.message)
  }
}

handler.command = ['ngl', 'nglbomb', 'nglenc', 'nglencbomb']
handler.help    = ['ngl <username> <jumlah> <pesan>', 'nglenc <username> <jumlah> <pesan>']
handler.tags    = ['tools']

export default handler
