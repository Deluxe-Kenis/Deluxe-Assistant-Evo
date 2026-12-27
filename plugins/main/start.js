// .start (Telegram: /start) dan .myid — menampilkan ID kamu (dipakai untuk mengisi owner Telegram)
export default {
  name: 'start',
  alias: ['myid', 'id'],
  category: 'main',
  desc: 'Mulai bot / lihat ID kamu',

  async run({ m, command, prefix, reply, config, sock, platform }) {
    const id = m.sender.split('@')[0]
    if (command === 'start') {
      return reply(`Halo ${m.pushName || ''}! Aku *${config.get('botName')}* 👋\nKetik *${prefix}menu* untuk melihat semua fitur.`)
    }
    const lines = [`*ID KAMU*`, `Platform : ${platform}`, `User ID : ${id}`, `Chat ID : ${m.chat.split('@')[0]}`]
    if (platform === 'telegram') lines.push('', `Untuk jadi owner: isi *global.ownerTelegram = ['${id}']* di settings.js, atau owner yang sudah ada kirim ${prefix}addowner ${id}`)
    await reply(lines.join('\n'))
  }
}
