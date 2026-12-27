// .infonegara <nama negara> — info lengkap negara via API siputzx (port Haimiya MD).
// (Versi offline sederhana: .negara)
export default {
  name: 'infonegara',
  alias: ['countryinfo'],
  category: 'tools',
  limit: true,
  desc: 'Info negara lengkap: ibukota, bahasa, mata uang, tetangga (.infonegara Vietnam)',

  async run({ text, prefix, command, reply }) {
    const q = String(text || '').trim()
    if (!q) return reply(`Masukkan nama negara!\nContoh: ${prefix}${command} Vietnam`)
    try {
      const res = await fetch(`https://api.siputzx.my.id/api/tools/countryInfo?name=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(20000) })
      const json = await res.json()
      if (!json || !json.status || !json.data) return reply('Negara tidak ditemukan!')
      const d = json.data
      const tetangga = (d.neighbors || []).map((n) => `- ${n.name} (${n.flag})`).join('\n')
      return reply(
        `🌍 *Informasi Negara: ${d.name}*\n\n` +
        `🏛 *Ibukota:* ${d.capital}\n` +
        `📍 *Koordinat:* ${d.coordinates?.latitude}, ${d.coordinates?.longitude}\n` +
        `🏴 *Bendera:* ${d.flag}\n` +
        `📞 *Kode Telepon:* ${d.phoneCode}\n` +
        `🗺 *Peta:* ${d.googleMapsLink}\n` +
        `🌏 *Benua:* ${d.continent?.name} ${d.continent?.emoji || ''}\n` +
        `🗣 *Bahasa:* ${(d.languages?.native || []).join(', ') || '-'}\n` +
        `💰 *Mata Uang:* ${d.currency}\n` +
        `🚗 *Lajur Kendaraan:* ${d.drivingSide}\n` +
        `🌟 *Terkenal Sebagai:* ${d.famousFor}\n` +
        `🏛 *Bentuk Pemerintahan:* ${d.constitutionalForm}\n` +
        `🌐 *Domain Internet:* ${d.internetTLD}\n` +
        `🌍 *Negara Tetangga:*\n${tetangga || 'Tidak ada'}`
      )
    } catch (e) {
      console.error('[infonegara]', e.message)
      return reply(`❌ Gagal mengambil data negara. Coba lagi nanti, atau pakai ${prefix}negara ${q} (data offline).`)
    }
  }
}
