/*
 * Plugin : Haimiya AI
 * API    : NexaDev GPT-4 (https://api.nexadev.my.id/ai/gpt4)
 * Pakai  : .rezeai <pertanyaan>  |  reply pesan + .rezeai <pertanyaan>  |  .rezeai reset
 */
import axios from 'axios'
import _m237 from '../../lib/hm/utils.js'
const { getQuotedText } = _m237
import config from '../../lib/config.js'

const API = 'https://api.nexadev.my.id/ai/gpt4'
const MAX_TURNS = 3          // jumlah tanya-jawab terakhir yang diingat per user
const MAX_Q = 3000           // batas panjang query (biar URL nggak kepanjangan)
const COOLDOWN_MS = 4000

const history = new Map()    // riwayat singkat per chat:user (hilang saat restart)
const cooldown = new Map()

const cut = (t, n) => (t.length > n ? t.slice(0, n) + '…' : t)

function buildQuery(botName, past, quoted, question) {
  const persona = [
    `Kamu adalah ${botName}, karakter cewek anime orisinal yang jadi asisten di WhatsApp.`,
    'Sifat: ceria, energik, sedikit tsundere tapi sebenarnya perhatian, suka menggoda pelan, gampang semangat kalau ditanya hal seru.',
    'Gaya bicara: santai dan imut, panggil user "senpai", sesekali selipkan kata Jepang ringan (ne, sugoi, yatta, ehehe, mou, baka~) dan kaomoji seperti (≧▽≦) (｡•̀ᴗ-)✧ (╥﹏╥) (￣ヘ￣) secukupnya, jangan berlebihan.',
    'Kadang pakai aksi singkat dalam bintang, misal *memiringkan kepala* atau *menepuk dada bangga*, maksimal satu per jawaban.',
    'Tetap menjawab pertanyaan dengan benar, jelas, dan berguna; kalau soal teknis/pelajaran, isi jawabannya tetap serius dan akurat, hanya pembuka & penutupnya yang bergaya anime.',
    'Jawab dalam bahasa yang sama dengan senpai, jangan terlalu panjang, dan jangan pernah mengaku sebagai ChatGPT/GPT.',
    'Jaga obrolan tetap sopan dan aman (tidak vulgar).'
  ].join(' ')
  const riwayat = past.map((h) => `User: ${cut(h.q, 400)}\n${botName}: ${cut(h.a, 600)}`).join('\n\n')
  return [
    persona,
    riwayat && `Percakapan sebelumnya:\n${riwayat}`,
    quoted && `Pesan yang di-reply user:\n${cut(quoted, 1200)}`,
    `Pertanyaan user sekarang:\n${question}`
  ].filter(Boolean).join('\n\n').slice(-MAX_Q)
}

export default {
  name: 'rezeai',
  alias: ['reze', 'rai'],
  category: 'tools',
  desc: 'Ngobrol / tanya apa saja ke Haimiya AI (gaya anime)',

  async run({ sock, m, msg, text, prefix, command, reply }) {
    const botName = config.get('botName') || 'Haimiya AI'
    const key = `${m.chat}:${m.sender}`
    const q = String(text || '').trim()

    if (/^(reset|clear|hapus)$/i.test(q)) {
      history.delete(key)
      return reply('🧹 Hmph, oke deh… obrolan kita kuhapus. Tapi jangan lupain aku ya, senpai! (￣ヘ￣)')
    }

    const quoted = getQuotedText(msg) || m.quoted?.text || ''
    if (!q && !quoted) {
      return reply(`🌸 *REZE AI* 🌸\n\nKonnichiwa, senpai~ (≧▽≦) Mau tanya apa hari ini?\n\nTanya apa aja:\n${prefix}${command} apa itu php\n\nBisa juga reply pesan lalu ketik:\n${prefix}${command} jelasin ini\n\nReset obrolan: ${prefix}${command} reset`)
    }

    const wait = COOLDOWN_MS - (Date.now() - (cooldown.get(key) || 0))
    if (wait > 0) return reply(`Mou~ pelan-pelan dong senpai, tunggu ${Math.ceil(wait / 1000)} detik lagi ya (｡•́︿•̀｡)`)
    cooldown.set(key, Date.now())

    const question = q || 'Jelaskan pesan ini.'
    const past = history.get(key) || []
    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})

    await react('🌸')
    try {
      const { data } = await axios.get(API, { params: { q: buildQuery(botName, past, quoted, question) }, timeout: 60000 })
      const answer = String(data?.data?.message || data?.result || '').trim()
      if (!data?.status || !answer) throw new Error('kosong')

      history.set(key, [...past, { q: question, a: answer }].slice(-MAX_TURNS))
      await sock.sendMessage(m.chat, { text: answer }, { quoted: m.msg })
      await react('')
    } catch (err) {
      console.log('[rezeai]', err.response?.status || err.message)
      await react('❌')
      const code = err.response?.status
      await reply(code === 429 ? 'Uwaa, lagi rame banget nih senpai… coba lagi sebentar ya (╥﹏╥)' : 'Gomen ne senpai, otakku lagi nge-lag… coba lagi nanti ya (╥﹏╥)')
    }
  }
}
