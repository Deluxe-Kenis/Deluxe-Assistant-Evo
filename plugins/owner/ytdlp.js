// Estado / instalación / actualización de yt-dlp.   #ytdlp [status|install|update|proxy <url|off>]
import fs from 'fs'
import ytdlp from '../../lib/ytdlp.js'

export default {
  platform: 'whatsapp',
  name: 'ytdlp',
  alias: ['dlstatus'],
  category: 'owner',
  owner: true,
  desc: 'Estado / instalar / actualizar el descargador yt-dlp',

  async run({ args, prefix, reply }) {
    const sub = (args[0] || 'status').toLowerCase()

    if (sub === 'install' || sub === 'update') {
      await reply('◔ Descargando la última versión de yt-dlp desde GitHub (±35 MB)...')
      try {
        const f = await ytdlp.update()
        return reply(`✓ yt-dlp instalado, versión ${f.version}`)
      } catch (err) {
        return reply(`✗ ${err.message}`)
      }
    }

    if (sub === 'proxy') {
      const val = (args[1] || '').trim()
      if (!val) return reply(`Formato: ${prefix}ytdlp proxy http://usuario:clave@host:puerto\nDesactivar: ${prefix}ytdlp proxy off`)
      if (val === 'off') { fs.rmSync(ytdlp.paths.PROXY_FILE, { force: true }); return reply('Proxy desactivado.') }
      if (!/^(https?|socks5h?):\/\/\S+$/i.test(val)) return reply('Dirección de proxy no válida. Ejemplo: http://usuario:clave@1.2.3.4:8080')
      fs.mkdirSync(ytdlp.paths.BIN_DIR, { recursive: true })
      fs.writeFileSync(ytdlp.paths.PROXY_FILE, val, { mode: 0o600 })
      return reply('✓ Proxy guardado para yt-dlp. Borra este mensaje del chat porque contiene credenciales.')
    }

    const s = ytdlp.status()
    await reply([
      '*ESTADO DEL DESCARGADOR*',
      '',
      `▬ *yt-dlp:* ${s.installed ? `instalado (${s.version})` : s.canInstall ? `no instalado — instala con ${prefix}ytdlp install` : 'no instalado y no se puede instalar automáticamente'}`,
      `▬ *ffmpeg:* ${s.ffmpeg ? 'disponible (MP3 y video 720p+audio)' : 'no disponible (audio m4a, video 360p-720p progresivo)'}`,
      `▬ *JS runtime:* ${s.js}${s.js === 'tidak ada' ? ' (YouTube puede fallar; usa Node 22+ o instala deno)' : ''}`,
      `▬ *Cookies:* ${s.cookies ? 'instaladas' : 'no hay'} • *Proxy:* ${s.proxy ? 'activo' : 'no hay'}`,
      '',
      `${prefix}ytdlp install  → instalar / actualizar yt-dlp`,
      `${prefix}ytdlp proxy <url|off> • ${prefix}ytcookies`,
      'Si YouTube pide verificación de bot: instala cookies (#ytcookies) o un proxy residencial.'
    ].join('\n'))
  }
}
