import _m156 from '../../lib/replystyle.js'
const { STYLES, getStyle } = _m156

export default {
  name: 'setreply',
  alias: ['setreplystyle'],
  category: 'owner',
  owner: true,
  desc: 'Cambiar el estilo de respuesta (v1|v2|v3|off)',

  async run({ text, reply, config, prefix }) {
    const v = text.trim().toLowerCase()
    if (!STYLES.includes(v)) {
      return reply(`Estilo actual: *${getStyle()}*\n\n${prefix}setreply v1 — tarjeta de documento con imagen\n${prefix}setreply v2 — native flow (sin imagen)\n${prefix}setreply v3 — vista previa de enlace con imagen\n${prefix}setreply off — texto normal`)
    }
    config.set('replyStyle', v)
    await reply(`Estilo de respuesta cambiado a *${v}*`)
  }
}
