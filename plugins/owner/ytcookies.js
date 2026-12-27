// Instala cookies.txt (formato Netscape) para que YouTube/Instagram no pidan inicio de sesión.
//   envía el archivo cookies.txt con el caption #ytcookies (o responde a ese archivo)   |   #ytcookies status   |   #ytcookies hapus
import fs from 'fs'
import _m159 from '../../lib/ytdlp.js'
const { paths } = _m159

export default {
  platform: 'whatsapp',
  name: 'ytcookies',
  alias: ['setcookies'],
  category: 'owner',
  owner: true,
  desc: 'Instalar cookies.txt para yt-dlp (envía/responde el archivo) | status | hapus',

  async run({ m, args, prefix, reply }) {
    const sub = (args[0] || '').toLowerCase()
    if (sub === 'hapus') { fs.rmSync(paths.COOKIES_FILE, { force: true }); return reply('◈ Cookies eliminadas.') }
    if (sub === 'status') {
      if (!fs.existsSync(paths.COOKIES_FILE)) return reply('Todavía no hay cookies instaladas.')
      const st = fs.statSync(paths.COOKIES_FILE)
      return reply(`✓ Cookies instaladas (${(st.size / 1024).toFixed(1)} KB, modificadas ${new Date(st.mtime).toLocaleString('es-ES', { timeZone: 'Asia/Jakarta' })} WIB).`)
    }

    const src = m.type === 'documentMessage' ? m : m.quoted?.type === 'documentMessage' ? m.quoted : null
    const buffer = src ? await src.download().catch(() => null) : null
    if (!buffer) {
      return reply(
        `Envía el archivo *cookies.txt* (formato Netscape) con el caption ${prefix}ytcookies, o responde a ese archivo con ${prefix}ytcookies.\n\n` +
        'Cómo crearlo: inicia sesión en YouTube en el navegador (se recomienda una cuenta secundaria), exporta las cookies con la extensión "Get cookies.txt LOCALLY".\n' +
        '△ No uses tu cuenta principal. Las cookies pueden caducar antes si se usan desde una IP de servidor.'
      )
    }
    const text = buffer.toString('utf8')
    const valid = /youtube\.com|google\.com|instagram\.com/.test(text) && text.split('\n').some((l) => l.split('\t').length >= 7)
    if (!valid || text.length > 2_000_000) return reply('El archivo no es un cookies.txt válido en formato Netscape (debe tener líneas con tabuladores para youtube.com / instagram.com).')

    fs.mkdirSync(paths.BIN_DIR, { recursive: true })
    fs.writeFileSync(paths.COOKIES_FILE, text.startsWith('# Netscape') ? text : `# Netscape HTTP Cookie File\n${text}`, { mode: 0o600 })
    const n = text.split('\n').filter((l) => l && !l.startsWith('#') && l.split('\t').length >= 7).length
    await reply(`✓ Cookies instaladas (${n} entradas).\nConviene borrar del chat el mensaje con el archivo de cookies.`)
  }
}
