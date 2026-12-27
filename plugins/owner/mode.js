// #self = solo el owner puede usar el bot  |  #public = todos pueden

export default {
  name: 'self',
  alias: ['public'],
  category: 'owner',
  owner: true,
  desc: 'Cambiar el modo self / public',

  async run({ command, reply, config }) {
    config.set('mode', command)
    await reply(command === 'self'
      ? 'Modo *self* activo. El bot solo responde al owner.'
      : 'Modo *public* activo. Todos pueden usar el bot.')
  }
}
