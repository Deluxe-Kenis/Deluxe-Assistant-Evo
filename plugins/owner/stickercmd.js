/*
 * Plugin : stickercmd — convierte stickers en atajos de comandos (estilo reze).
 *   #setcmd <comando>   (responde al sticker)  ejemplo: #setcmd menu  /  #setcmd play dewa 19
 *   #delcmd              (responde al sticker)  borrar
 *   #listcmd                             lista de stickers-comando
 *   #lockcmd / #unlockcmd (responde al sticker) bloquear para que no se pueda cambiar/borrar
 * Cómo funciona: cuando alguien envía ese sticker, el bot ejecuta su comando
 * como si el remitente escribiera #<comando> (los permisos del remitente siguen aplicando).
 * El hook está en handler.js (lib/stickercmd).
 */
import sc from '../../lib/stickercmd.js'

export default {
  platform: 'whatsapp',
  name: 'setcmd',
  alias: ['addcmdsticker', 'setsticker', 'stickeradd', 'delcmd', 'delcmdsticker', 'listcmd', 'lockcmd', 'unlockcmd'],
  category: 'owner',
  owner: true,
  desc: 'Stickers como atajo de comandos (#setcmd, #delcmd, #listcmd, #lockcmd)',

  async run({ m, command, text, prefix, reply }) {
    if (command === 'listcmd') {
      const all = sc.list()
      if (!all.length) return reply(`Aún no hay stickers-comando.\nAñadir: responde a un sticker y envía ${prefix}setcmd <comando>`)
      return reply(`*LISTA DE STICKERS-COMANDO* (${all.length})\n\n` + all.map(([h, v], i) => `${i + 1}. ${v.locked ? '🔒 ' : ''}${prefix}${v.text}  _(${h.slice(0, 8)})_`).join('\n'))
    }

    const hash = m.quoted ? sc.hashOf(m.quoted.message) : null
    if (!hash) return reply(`Responde a un *sticker* con ${prefix}${command}${command === 'setcmd' || /^(addcmdsticker|setsticker|stickeradd)$/.test(command) ? ' <comando>' : ''}`)
    const cur = sc.get(hash)

    if (command === 'delcmd' || command === 'delcmdsticker') {
      if (!cur) return reply('❌ Este sticker no está registrado.')
      if (cur.locked) return reply('🔒 Este sticker está bloqueado. Desbloquéalo primero con ' + prefix + 'unlockcmd.')
      sc.del(hash)
      return reply('✅ Sticker-comando eliminado.')
    }

    if (command === 'lockcmd' || command === 'unlockcmd') {
      if (!cur) return reply('❌ Este sticker no está registrado.')
      sc.setLock(hash, command === 'lockcmd')
      return reply(command === 'lockcmd' ? '🔒 Sticker bloqueado.' : '🔓 Sticker desbloqueado.')
    }

    // setcmd y alias
    let cmd = String(text || '').trim()
    for (const p of [prefix, '.']) if (p && cmd.startsWith(p)) { cmd = cmd.slice(p.length).trim(); break }
    if (!cmd) return reply(`Ejemplo: responde a un sticker y escribe\n${prefix}${command} menu\n${prefix}${command} play dewa 19`)
    if (/^(setcmd|addcmdsticker|setsticker|stickeradd)\b/i.test(cmd)) return reply('❌ No puedes usar el propio comando de configuración de stickers.')
    if (cur?.locked) return reply('🔒 Este sticker está bloqueado, no se puede cambiar.')
    sc.set(hash, { text: cmd, creator: m.sender })
    return reply(`✅ Este sticker ahora ejecuta *${prefix}${cmd}*`)
  }
}
