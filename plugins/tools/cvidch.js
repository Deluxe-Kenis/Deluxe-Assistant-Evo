// .cvidch <xxxx@newsletter> | alias .cidch — ID channel -> nama, pengikut, link (port dari van: convert_idch)
import _m186 from '../../lib/channel.js'
const { getChannel, pageName } = _m186

export default {
  platform: 'whatsapp',
  name: 'cvidch',
  alias: ['cidch'],
  category: 'channel',
  desc: 'Ubah ID channel jadi info + link channel',

  async run({ sock, m, text, reply, prefix, command }) {
    const source = text || m.quoted?.text || m.quoted?.caption || ''
    const idch = String(source).match(/\d+@newsletter/)?.[0]
    if (!idch) {
      return reply(`Contoh: ${prefix}${command} 120363xxxxxxxxxx@newsletter\nAtau reply pesan yang mengandung newsletter id`)
    }
    if (typeof sock.newsletterMetadata !== 'function') {
      return reply('Fitur ini belum didukung oleh versi Baileys yang sedang terpasang.')
    }
    try {
      const meta = await getChannel(sock, 'jid', idch)
      const tm = meta.thread_metadata || {}
      const name = [meta.name, tm.name, meta.name?.text, tm.name?.text].find((v) => typeof v === 'string' && v.trim()) || (await pageName(meta.invite || tm.invite)) || 'Unknown'
      const subs = meta.subscribers ?? tm.subscribers_count ?? '-'
      const invite = tm.invite || meta.invite
      const link = invite ? `https://whatsapp.com/channel/${invite}` : '-'
      await reply(`*Channel Info*\n\n- Nama: ${name}\n- Pengikut: ${subs}\n- ID: ${idch}\n- Link: ${link}`)
    } catch (e) {
      console.error('[cvidch]', e?.stack || e)
      await reply(`*ERROR!*\n\n${e?.message || 'gagal mengambil metadata channel'}`)
    }
  }
}
