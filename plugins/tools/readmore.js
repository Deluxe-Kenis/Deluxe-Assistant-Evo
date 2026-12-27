// Teks "baca selengkapnya" (port Haimiya MD). .readmore teks awal|teks tersembunyi
export default {
  name: 'readmore',
  alias: ['bacaselengkapnya'],
  category: 'tools',
  desc: 'Buat teks dengan "baca selengkapnya" (.readmore awal|tersembunyi)',
  async run({ text, reply, prefix }) {
    const i = String(text || '').indexOf('|')
    const left = i < 0 ? '' : text.slice(0, i).trim()
    const right = i < 0 ? '' : text.slice(i + 1).trim()
    if (!left || !right) return reply(`Format: ${prefix}readmore teks awal|teks selengkapnya\nContoh: ${prefix}readmore Halo|Ini teks tersembunyi`)
    return reply(`${left}${'‎'.repeat(4001)}\n${right}`)
  }
}
