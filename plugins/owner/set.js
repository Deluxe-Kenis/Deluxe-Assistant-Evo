// .set                -> lihat nilai sekarang
// .set botName Nama   -> ganti
// .setbotname Nama    -> pintasan untuk botName
// .set botName reset  -> balik ke settings.js
const KEYS = ['botName', 'ownerName', 'packname', 'author', 'menuBody', 'linkChannel', 'callAllowAll', 'limitHarian', 'rchApiKey', 'rezeMenu', 'rezeMenuDesc', 'lyricsKey', 'izzxdApiKey', 'mediafireEmail', 'mediafirePass']

export default {
  name: 'set',
  alias: ['setbotname', 'setnamabot', 'setnamaowner'],
  category: 'owner',
  owner: true,
  desc: 'Ganti nama bot & teks menu',

  async run({ command, args, text, reply, config, prefix }) {
    let key, value
    if (command === 'setbotname' || command === 'setnamabot') { key = 'botName'; value = text }
    else if (command === 'setnamaowner') { key = 'ownerName'; value = text }
    else { key = KEYS.find((k) => k.toLowerCase() === (args[0] || '').toLowerCase()); value = args.slice(1).join(' ') }

    if (!key) {
      const now = KEYS.map((k) => `• ${k}: ${config.get(k)}`).join('\n')
      return reply(`Pengaturan saat ini:\n${now}\n\nContoh: ${prefix}set botName Nama Baru`)
    }
    if (!value) return reply(`Isi nilainya. Contoh: ${prefix}set ${key} Nama Baru`)
    if (value.toLowerCase() === 'reset') { config.unset(key); return reply(`${key} dikembalikan ke settings.js`) }
    config.set(key, key === 'callAllowAll' ? value.toLowerCase() === 'true' : key === 'limitHarian' ? (parseInt(value, 10) >= 0 ? parseInt(value, 10) : 10) : value)
    await reply(`${key} diganti jadi: ${value}`)
  }
}
