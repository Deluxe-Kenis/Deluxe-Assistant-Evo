import loader from '../../lib/loader.js'

export default {
  name: 'reload',
  category: 'owner',
  owner: true,
  desc: 'Muat ulang plugin & case.js',

  async run({ reply }) {
    await loader.reloadAll()
    await reply(`Reload selesai. ${loader.getEntries().length} perintah terdaftar.`)
  }
}
