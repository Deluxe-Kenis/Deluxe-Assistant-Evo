// plugin by unocabuel — diport dari Haimiya AI MD
// .bratlirik <judul lagu> | <tema> | <mulai detik/menit:detik>  -> stiker bersuara, lirik sinkron dengan lagu
import axios from 'axios'
import config from '../../lib/config.js'
import _m125 from '../../lib/bratlirik-sticker.js'
const { sendBratAudioSticker } = _m125
import _m126 from '../../lib/bratlirik-local.js'
const { makeBratLirikVideo } = _m126
const active = new Set()

export default {
  name: 'bratlirik',
  alias: ['bratlyrics'],
  category: 'lirik',
  platform: 'whatsapp',
  limit: true,
  desc: 'Stiker brat lirik lagu + suara',

  async run({ sock, m, text, reply, prefix }) {
    const [song, theme, mulai] = String(text || '').split('|').map((v) => v.trim())
    if (!song) return reply(`Contoh: ${prefix}bratlirik mangu | white\nBisa tentukan bagian lagu: ${prefix}bratlirik mangu | green | 0:45`)
    const jobKey = `${m.sender}_${m.chat}`
    if (active.has(jobKey)) return reply('⏳ Proses bratlirik sebelumnya masih berjalan, tunggu sebentar ya.')
    active.add(jobKey)
    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})
    try {
      await react('⏳')
      const packname = global.botName || 'Haimiya MD'
      const author = m.pushName || global.ownerName || packname
      // 1) lokal: lirik LRC berwaktu + audio asli -> lirik sinkron dengan lagu
      try {
        const r = await makeBratLirikVideo(song, { theme, start: mulai })
        await sendBratAudioSticker(sock, m, r.video, { packname, author })
        await react('✅')
        return
      } catch (e) {
        console.warn('[bratlirik] lokal gagal, pakai API cadangan:', e.message)
      }
      // 2) cadangan: API Rzx (lirik belum tentu sinkron)
      const base = String(config.get('rzxApiUrl') || 'https://api-diezy.clutch.ai.id').replace(/\/$/, '')
      const apikey = String(config.get('rzxApiKey') || 'rzxaiapikeybaru')
      let res = await axios.get(`${base}/api/maker/brat-lyrics`, {
        params: { apikey, raw: 1, song, theme: (theme || 'white').toLowerCase(), duration: 'auto', audio: true },
        responseType: 'arraybuffer', timeout: 180000, validateStatus: () => true
      })
      // kalau bukan video berarti API membalas JSON
      if (res.status !== 200 || String(res.headers['content-type'] || '').includes('json')) {
        const raw = Buffer.from(res.data || '').toString()
        let j = {}
        try { j = JSON.parse(raw) } catch {}
        const link = j.url || j.result || j.data?.url
        if (res.status !== 200 || typeof link !== 'string') throw new Error(j.message || j.error || `API HTTP ${res.status}`)
        res = await axios.get(link, { responseType: 'arraybuffer', timeout: 180000 })
      }
      if (!res.data || res.data.byteLength <= 1000) throw new Error('API mengembalikan video kosong.')
      await sendBratAudioSticker(sock, m, Buffer.from(res.data), { packname, author: m.pushName || global.ownerName || packname })
      await react('✅')
    } catch (e) {
      console.error('[bratlirik]', e.message)
      await react('❌')
      throw e // handler mengembalikan limit & mengirim pesan error
    } finally {
      active.delete(jobKey)
    }
  }
}
