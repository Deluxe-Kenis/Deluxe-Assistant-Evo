// .uimode — pilih tampilan bot (port Haimiya MD): rich (kartu HTML) atau text (teks biasa)
import uimode from '../../lib/uimode.js'
import config from '../../lib/config.js'

export default {
  platform: 'whatsapp',
  name: 'uimode',
  alias: ['modetampilan', 'tampilanbot'],
  category: 'main',
  desc: 'Lihat / ganti tampilan bot: default (menu bawaan Haimiya), rich (kartu HTML), button (tombol interaktif) atau text',
  usage: 'uimode default | rich | button | text',

  async run({ args, reply, prefix, isOwner }) {
    const now = uimode.isDefault() ? 'default' : uimode.get()
    const sub = (args[0] || '').toLowerCase()

    if (!sub) {
      return reply([
        '🎛️ *MODE TAMPILAN*',
        `Saat ini: *${now.toUpperCase()}*`,
        `Tema kartu menu: *${config.get('menuTheme') || 'reze'}*`,
        '',
        `• ${prefix}uimode default — menu bawaan Haimiya (bersih, kartu header + tombol)`,
        `• ${prefix}uimode rich — menu & semua balasan jadi kartu HTML`,
        `• ${prefix}uimode button — menu & semua balasan jadi pesan bertombol interaktif`,
        `• ${prefix}uimode text — menu & balasan teks biasa`,
        `• ${prefix}menutema — ganti warna kartu (owner)`,
        '',
        `Paksa sekali: ${prefix}menu rich  /  ${prefix}menu text`
      ].join('\n'))
    }

    if (!isOwner) return reply('Hanya owner yang boleh mengganti mode tampilan.')
    const m = uimode.set(sub)
    if (!m) return reply(`Pilihan "${sub}" tidak dikenal. Pakai: ${prefix}uimode default | rich | button | text`)
    // .uimode rich harus benar-benar mengaktifkan menu kartu: buang saklar richMenu=false (settings.js / .set richMenu false)
    if (m === 'rich') config.set('richMenu', true)
    return reply(`✅ Tampilan: *${m.toUpperCase()}* — ${m === 'default' ? 'menu bawaan Haimiya (balasan perintah tetap sesuai mode sebelumnya)' : m === 'rich' ? 'menu & balasan jadi kartu HTML' : m === 'button' ? 'menu & balasan jadi pesan bertombol interaktif' : 'balasan teks biasa'}.\nKetik ${prefix}menu untuk melihat hasilnya. Berlaku langsung, tanpa restart.`)
  }
}
