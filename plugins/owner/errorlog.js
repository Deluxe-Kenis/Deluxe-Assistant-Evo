// Ver / enviar / borrar el registro de errores de funciones (logs/error.js).
//   #error            mostrar (pasa a archivo automáticamente si es largo)
//   #error file       enviar como archivo error.js
//   #error clear      borrar el registro
import fs from 'fs'
import el from '../../lib/errorlog.js'

export default {
  platform: 'whatsapp',
  name: 'errorlog',
  alias: ['error', 'cekerrorlog', 'logerror'],
  category: 'owner',
  owner: true,
  desc: 'Ver el registro de errores de funciones para copiarlo a la IA (#error [file | clear])',

  async run({ sock, m, args, reply }) {
    const sub = (args[0] || '').toLowerCase()
    if (sub === 'clear' || sub === 'hapus') return reply(el.clear() ? '✓ Registro de errores borrado.' : '✗ No se pudo borrar el registro de errores.')
    const txt = el.read()
    if (!txt || txt.split('\n/*').length <= 2) return reply('✓ Aún no hay errores registrados.')
    if (sub === 'file' || txt.length > 3500) {
      return sock.sendMessage(m.chat, { document: fs.readFileSync(el.FILE), fileName: 'error.js', mimetype: 'text/javascript', caption: `Registro de errores (${(txt.length / 1024).toFixed(1)} KB). Cópialo y pregúntale a la IA.` }, { quoted: m.msg })
    }
    return reply(txt)
  }
}
