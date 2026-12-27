// .wabutton [quick|list|url|copy|carousel] | .startchat
import * as ui from '../../lib/wabutton-reze.js'

export default {
  name: 'wabutton',
  alias: ['startchat'],
  category: 'tools',
  desc: 'Contoh tombol interaktif WhatsApp',

  async run(ctx) {
    const { sock, m, msg, command, args, prefix, platform, reply } = ctx
    if (platform !== 'whatsapp') return reply('Fitur ini hanya tersedia di WhatsApp.')

    const jid = m.chat
    const quoted = msg
    const menu = { type: 'quick_reply', text: 'Lihat Menu', id: `${prefix}menu` }
    const ping = { type: 'quick_reply', text: 'Cek Ping', id: `${prefix}ping` }
    const type = command === 'startchat' ? 'start' : (args[0] || 'start').toLowerCase()

    try {
      if (type === 'quick') {
        return await ui.sendQuickReply(sock, jid, { body: 'Pilih tombol di bawah:', buttons: [menu, ping], quoted })
      }
      if (type === 'list') {
        return await ui.sendListMenu(sock, jid, {
          body: 'Pilih fitur:', buttonText: 'Buka Menu', quoted,
          sections: [{ title: 'Utama', rows: [
            { title: 'Menu', id: `${prefix}menu` },
            { title: 'Ping', id: `${prefix}ping` }
          ] }]
        })
      }
      if (type === 'url') {
        return await ui.sendCtaUrl(sock, jid, { body: 'Saluran pembuat toolkit:', buttonText: 'Buka Saluran', url: 'https://whatsapp.com/channel/0029Vb9noMi1dAwBYFjvAx26', quoted })
      }
      if (type === 'copy') {
        const code = args.slice(1).join(' ') || 'HAIMIYA-MD'
        return await ui.sendCtaCopy(sock, jid, { body: code, buttonText: 'Salin', copyCode: code, quoted })
      }
      if (type === 'carousel') {
        const image = { url: 'https://picsum.photos/600/600' }
        return await ui.sendCarousel(sock, jid, {
          body: 'Geser untuk melihat kartu', quoted,
          cards: [
            { image, body: 'Kartu 1', buttons: [menu] },
            { image, body: 'Kartu 2', buttons: [ping] }
          ]
        })
      }
      return await ui.sendStartChatting(sock, jid, {
        title: 'Kureza', body: 'Tekan tombol di bawah untuk mulai.',
        buttonId: `${prefix}menu`, quoted
      })
    } catch (e) {
      console.log('[wabutton]', e.message)
      return reply('Tombol gagal dikirim: ' + e.message)
    }
  }
}
