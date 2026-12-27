// #start (Telegram: /start) y #myid — muestra tu ID (se usa para llenar el owner de Telegram)
export default {
  name: 'start',
  alias: ['myid', 'id'],
  category: 'main',
  desc: 'Iniciar el bot / ver tu ID',

  async run({ m, command, prefix, reply, config, sock, platform }) {
    const id = m.sender.split('@')[0]
    if (command === 'start') {
      return reply(`¡Hola ${m.pushName || ''}! Soy *${config.get('botName')}* 👋\nEscribe *${prefix}menu* para ver todas las funciones.`)
    }
    const lines = [`*TU ID*`, `Plataforma : ${platform}`, `ID de usuario : ${id}`, `ID de chat : ${m.chat.split('@')[0]}`]
    if (platform === 'telegram') lines.push('', `Para ser owner: rellena *global.ownerTelegram = ['${id}']* en settings.js, o un owner existente te envía ${prefix}addowner ${id}`)
    await reply(lines.join('\n'))
  }
}
