// cr: rzplus md saca
export default {
  name: 'donasi', command: ['donasi', 'support', 'dukung'], category: 'info', emoji: '💝', desc: 'Apoya el desarrollo del bot', usage: '',
  run: async ({ config, reply }) => {
    const L = { wa: global.ownerContact ? 'wa.me/' + global.ownerContact : '-' }
    await reply(['💝 *APOYA A HAIMIYA MD*', '', '¡Gracias por usar este bot! Tu apoyo mantiene el servidor encendido y hace que las funciones sigan creciendo.', '', `▬ *Contacto del owner:* ${L.wa || '-'}`, `▬ *Telegram:* ${L.tg || '-'}`, `▬ *Instagram:* ${L.ig || '-'}`, '', '_También puedes compartir el bot con tus amigos 🙌_'].join('\n'))
  }
}
