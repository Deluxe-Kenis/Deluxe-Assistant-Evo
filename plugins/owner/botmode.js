// .botmode <kategori> — selain owner, hanya command kategori itu yang bisa dipakai.
// .botmode all        — kembali normal. Dicek di handler.js lewat allowed(command).
import config from '../../lib/config.js'
import loader from '../../lib/loader.js'

const current = () => String(config.get('botMode') || 'all').toLowerCase()
const categories = () => [...new Set(loader.getEntries().map((e) => e.category))].filter(Boolean).sort()

export default {
  platform: 'whatsapp',
  name: 'botmode',
  category: 'owner',
  owner: true,
  desc: 'Batasi bot ke satu kategori saja (.botmode <kategori> / all)',

  // true = command boleh dipakai non-owner pada mode sekarang
  allowed(command) {
    const mode = current()
    if (mode === 'all') return true
    const c = String(command).toLowerCase()
    const e = loader.getEntries().find((x) => x.cmd === c || (x.alias || []).includes(c))
    return !!e && e.category === mode
  },

  async run({ text, prefix, command, reply }) {
    const arg = String(text || '').trim().toLowerCase()
    const now = current()
    const cats = categories()
    if (!arg) {
      return reply(
        `･ﾟ✦ *MODE BOT*\n\nMode saat ini: *${now}*\n` +
        (now !== 'all' ? `Selain owner, cuma kategori *${now}* yang bisa dipakai.\n\n` : 'Semua kategori aktif untuk semua orang.\n\n') +
        `${prefix}${command} <kategori>  — aktifkan mode khusus kategori itu\n${prefix}${command} all  — matikan mode, balik normal\n\n*Kategori tersedia:*\n${cats.map((c) => `• ${c}`).join('\n')}`
      )
    }
    if (['all', 'off', 'normal'].includes(arg)) { config.set('botMode', 'all'); return reply('･ﾟ✦ Mode bot dikembalikan ke *all* (semua kategori aktif untuk semua orang).') }
    if (!cats.includes(arg)) return reply(`Kategori *${arg}* tidak ditemukan.\n\nKategori tersedia:\n${cats.map((c) => `• ${c}`).join('\n')}`)
    config.set('botMode', arg)
    return reply(`･ﾟ✦ Mode bot diubah ke *${arg}*.\n\nSelain owner, sekarang cuma command kategori *${arg}* yang bisa dipakai.\nKetik ${prefix}${command} all buat balikin ke normal.`)
  }
}
