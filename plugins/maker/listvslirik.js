// .listvslirik — satu pintu untuk semua fitur lirik
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const LIST = [
  ['lirik', 'Teks lirik', 'judul - artis', 'Lirik dalam bentuk teks'],
  ['lyricsdev', 'Video 1 • otomatis', 'judul | 01:00 - 01:30', 'Lirik + audio dicari sendiri'],
  ['vscodelirik', 'Video 2 • manual / Spotify', 'help', 'Gaya kode sinematik, lirik bisa diketik sendiri'],
  ['vslirik2', 'Video 3 • API', 'judul | 00:56 - 01:16', 'Render lewat API, maks 1 menit'],
  ['vslirik3', 'Video 4 • API', 'judul | 00:56 - 01:16', 'Render lewat API, maks 1 menit'],
  ['vslirik4', 'Video 5 • editor kode', 'judul artis', '4 tema, lirik mudah dibaca'],
  ['lyricsdev2', 'Video 6 • animasi (premium)', 'judul', 'Animasi kode 9:16'],
  ['bratlirik', 'Stiker brat lirik', 'judul | white', 'Stiker + suara'],
  ['liriklagu', 'Audio jadi video lirik', '(reply audio)', 'Pilih tema 1/2/3'],
  ['idelyric', 'Video 7 • 7 scene sinematik', 'judul 0:20 0:50', 'Video lirik 16:9'],
  ['idelyric2', 'Video 8 • kode Rust', 'judul 0:20 0:50', 'Video lirik vertikal']
]

export default {
  name: 'listvslirik',
  alias: ['listlirik', 'menulirik'],
  category: 'lirik',
  platform: 'whatsapp',
  desc: 'Daftar semua fitur lirik',

  async run(ctx) {
    const { prefix, reply } = ctx
    const body = LIST.map(([c, t, arg, d]) => `*${t}*\n${prefix}${c} ${arg}\n_${d}_`).join('\n\n')
    const text = `🎤 *DAFTAR FITUR LIRIK*\n\n${body}`
    try {
      const { renderNavigation } = require('../../lib/menustyle')
      const { getThumb } = require('../../lib/thumb')
      // tap baris = buka petunjuk fitur itu
      const rows = LIST.map(([c, t, , d]) => ({ title: t, description: d, id: c === 'vscodelirik' ? `${prefix}${c} help` : `${prefix}${c}` }))
      return await renderNavigation(ctx, text, [{ title: 'Fitur lirik', rows }], [], await getThumb(), '☰ PILIH FITUR LIRIK')
    } catch (e) {
      console.log('[listvslirik] tombol gagal, kirim teks:', e.message)
      return reply(text)
    }
  }
}
