// Daftar semua kartu rich/live (game & alat interaktif). Otomatis mengikuti plugin kategori "rich" yang terpasang.
import loader from '../../lib/loader.js'

export default {
  name: 'livemenu',
  alias: ['cardmenu', 'richmenu2'],
  category: 'rich',
  desc: 'Daftar semua kartu rich/live (game & alat interaktif)',
  async run({ reply, prefix }) {
    const items = loader.getEntries().filter((e) => e.category === 'rich' && e.cmd !== 'livemenu' && !e.hidden).sort((a, b) => a.cmd.localeCompare(b.cmd))
    const lines = items.map((e) => `• *${prefix}${e.cmd}*${e.alias.length ? ` (${e.alias.map((a) => prefix + a).join(', ')})` : ''}\n   ${e.desc || ''}`)
    await reply(`*KARTU LIVE / RICH*\n${items.length} kartu interaktif — ketuk dan main langsung di chat.\n\n${lines.join('\n')}`)
  }
}
