// .self = cuma owner yang bisa pakai bot  |  .public = semua orang

export default {
  name: 'self',
  alias: ['public'],
  category: 'owner',
  owner: true,
  desc: 'Ganti mode self / public',

  async run({ command, reply, config }) {
    config.set('mode', command)
    await reply(command === 'self'
      ? 'Mode *self* aktif. Bot hanya merespons owner.'
      : 'Mode *public* aktif. Semua orang bisa pakai bot.')
  }
}
