// .isi <perintah> — dipakai tombol di .menu untuk fitur yang butuh teks / media.
// Bot minta input, lalu pesan berikutnya dari user yang sama otomatis dijalankan sebagai perintah itu.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import loader from '../../lib/loader.js'
import pending from '../../lib/pending.js'

const btn = (label, id) => ({ buttonId: id, buttonText: { displayText: label }, type: 1,
  nativeFlowInfo: { name: 'quick_reply', paramsJson: JSON.stringify({ display_text: label, id }) } })

const ASK = {
  text: (c, u) => `✍️ Kirim *teksnya* untuk *${c}* sekarang.${u ? `\n\nFormat: ${c} ${u}` : ''}`,
  media: (c) => `🖼️ Kirim atau reply *gambar / video / stiker*-nya untuk *${c}* sekarang.`,
  any: (c, u) => `✍️ Kirim *teks* atau 🖼️ *media*-nya (kirim / reply) untuk *${c}* sekarang.${u ? `\n\nFormat: ${c} ${u}` : ''}`
}

export default {
  platform: 'whatsapp',
  name: 'isi',
  alias: ['isiinput'],
  category: 'main',
  hidden: true,
  desc: 'Internal: minta input untuk sebuah fitur (dipakai tombol menu)',

  async run(ctx) {
    const { m, args, prefix, reply, isOwner, mess, sock } = ctx
    const cmd = String(args[0] || '').toLowerCase()
    const plugin = cmd && cmd !== 'isi' ? loader.findPlugin(cmd) : null
    if (!plugin) return reply(`Fitur tidak ditemukan.`)
    if (plugin.owner && !isOwner) return reply(mess.owner)
    if (plugin.group && !m.isGroup) return reply(mess.group)
    const kind = pending.kindOf(plugin)
    if (!kind) return reply(`${prefix}${cmd} tidak butuh input, langsung ketik ${prefix}${cmd}.`)

    pending.set(m, { cmd, kind, prefix })
    const label = `${prefix}${cmd}`
    const usage = typeof plugin.usage === 'string' ? plugin.usage.replace(/^\.\S+\s*/, '').trim() : ''
    const text = `${ASK[kind](label, usage)}\n\n_Berlaku ${Math.round(pending.TTL / 60000)} menit. Ketik perintah lain atau tekan Batal untuk membatalkan._`
    try {
      await require('../../lib/menustyle').relay(ctx, {
        buttonsMessage: {
          headerType: 1, contentText: text,
          footerText: `© ${ctx.config.get('botName') || 'Bot'} • ${ctx.config.get('credit') || 'Haimiya MD'}`,
          buttons: [btn('✖ Batal', `${prefix}batal`)],
          contextInfo: { mentionedJid: [m.sender] }
        }
      })
    } catch (e) {
      console.error('[isi]', e.message)
      await sock.sendMessage(m.chat, { text }, { quoted: m.msg })
    }
  }
}
