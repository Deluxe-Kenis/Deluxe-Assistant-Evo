import loader from '../../lib/loader.js'

export default {
  name: 'reload',
  category: 'owner',
  owner: true,
  desc: 'Recargar plugins y case.js',

  async run({ reply }) {
    await loader.reloadAll()
    await reply(`Recarga completada. ${loader.getEntries().length} comandos registrados.`)
  }
}
