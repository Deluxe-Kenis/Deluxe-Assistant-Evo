// .daftarcepat — daftar 1 klik memakai nama WhatsApp, umur otomatis 18
import register from '../../lib/register.js'

export default {
  name: 'daftarcepat',
  alias: ['quickreg'],
  category: 'main',
  desc: 'Daftar 1 klik pakai nama WhatsApp',

  async run(ctx) {
    if (register.already(ctx)) return
    const name = ctx.m.pushName.trim().slice(0, 40) || `User_${ctx.m.sender.split('@')[0].slice(-4)}`
    return register.complete(ctx, name, 18)
  }
}
