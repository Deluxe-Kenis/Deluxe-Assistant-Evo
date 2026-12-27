// #daftarcepat — registro en 1 clic usando el nombre de WhatsApp, edad automática 18
import register from '../../lib/register.js'

export default {
  name: 'daftarcepat',
  alias: ['quickreg'],
  category: 'main',
  desc: 'Registro en 1 clic con tu nombre de WhatsApp',

  async run(ctx) {
    if (register.already(ctx)) return
    const name = ctx.m.pushName.trim().slice(0, 40) || `Usuario_${ctx.m.sender.split('@')[0].slice(-4)}`
    return register.complete(ctx, name, 18)
  }
}
