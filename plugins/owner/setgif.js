// reply/kirim GIF atau video dengan .setgif  |  .setgif reset
import fs from 'fs'
import _m154 from '../../lib/menustyle.js'
const { GIF } = _m154

export default {
  name: 'setgif',
  category: 'owner',
  owner: true,
  desc: 'Ganti GIF menu',

  async run({ m, text, reply, prefix }) {
    if (text.trim().toLowerCase() === 'reset') { fs.rmSync(GIF, { force: true }); return reply('GIF menu dihapus.') }
    const target = m.type === 'videoMessage' ? m : m.quoted?.type === 'videoMessage' ? m.quoted : null
    if (!target) return reply(`Kirim/reply GIF atau video pendek dengan ${prefix}setgif`)
    fs.writeFileSync(GIF, await target.download())
    await reply(`GIF menu disimpan. Pakai ${prefix}setmenu v10 atau v2`)
  }
}
