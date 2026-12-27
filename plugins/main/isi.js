// #isi <comando> — usado por los botones de #menu para funciones que necesitan texto / media.
// El bot pide la entrada y el siguiente mensaje del mismo usuario se ejecuta automáticamente como ese comando.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import loader from '../../lib/loader.js'
import pending from '../../lib/pending.js'

const btn = (label, id) => ({ buttonId: id, buttonText: { displayText: label }, type: 1,
  nativeFlowInfo: { name: 'quick_reply', paramsJson: JSON.stringify({ display_text: label, id }) } })

const ASK = {
  text: (c, u) => `✍️ Envía el *texto* para *${c}* ahora.${u ? `\n\nFormato: ${c} ${u}` : ''}`,
  media: (c) => `🖼️ Envía o responde con la *imagen / video / sticker* para *${c}* ahora.`,
  any: (c, u) => `✍️ Envía el *texto* o 🖼️ el *media* (envía / responde) para *${c}* ahora.${u ? `\n\nFormato: ${c} ${u}` : ''}`
}

export default {
  platform: 'whatsapp',
  name: 'isi',
  alias: ['isiinput'],
  category: 'main',
  hidden: true,
  desc: 'Interno: pide una entrada para una función (usado por los botones del menú)',

  async run(ctx) {
    const { m, args, prefix, reply, isOwner, mess, sock } = ctx
    const cmd = String(args[0] || '').toLowerCase()
    const plugin = cmd && cmd !== 'isi' ? loader.findPlugin(cmd) : null
    if (!plugin) return reply(`Función no encontrada.`)
    if (plugin.owner && !isOwner) return reply(mess.owner)
    if (plugin.group && !m.isGroup) return reply(mess.group)
    const kind = pending.kindOf(plugin)
    if (!kind) return reply(`${prefix}${cmd} no necesita entrada, escribe directamente ${prefix}${cmd}.`)

    pending.set(m, { cmd, kind, prefix })
    const label = `${prefix}${cmd}`
    const usage = typeof plugin.usage === 'string' ? plugin.usage.replace(/^\.\S+\s*/, '').trim() : ''
    const text = `${ASK[kind](label, usage)}\n\n_Válido por ${Math.round(pending.TTL / 60000)} minutos. Escribe otro comando o pulsa Cancelar para cancelar._`
    try {
      await require('../../lib/menustyle').relay(ctx, {
        buttonsMessage: {
          headerType: 1, contentText: text,
          footerText: `© ${ctx.config.get('botName') || 'Bot'} • ${ctx.config.get('credit') || 'Haimiya MD'}`,
          buttons: [btn('✖ Cancelar', `${prefix}batal`)],
          contextInfo: { mentionedJid: [m.sender] }
        }
      })
    } catch (e) {
      console.error('[isi]', e.message)
      await sock.sendMessage(m.chat, { text }, { quoted: m.msg })
    }
  }
}
