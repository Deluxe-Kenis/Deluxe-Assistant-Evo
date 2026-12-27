// cr: rzplus md saca
export default {
  name: 'donasi', command: ['donasi', 'support', 'dukung'], category: 'info', emoji: '💝', desc: 'Dukung pengembangan bot', usage: '',
  run: async ({ config, reply }) => {
    const L = { wa: global.ownerContact ? 'wa.me/' + global.ownerContact : '-' }
    await reply(['💝 *DUKUNG HAIMIYA MD*', '', 'Terima kasih sudah memakai bot ini! Dukunganmu membuat server tetap menyala dan fitur terus bertambah.', '', `▬ *Kontak owner:* ${L.wa || '-'}`, `▬ *Telegram:* ${L.tg || '-'}`, `▬ *Instagram:* ${L.ig || '-'}`, '', '_Bisa juga dengan membagikan bot ke teman-temanmu 🙌_'].join('\n'))
  }
}
