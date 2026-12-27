// Sesiones activas y medios sin comando. true = mensaje ya atendido
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import loader from '../lib/loader.js'

export async function sessions({ sock, msg, m, config }) {
  const platform = sock.platform || 'whatsapp'
  // Sticker-comando (.setcmd): sticker registrado se ejecuta como comando de su remitente (lib/stickercmd.js)
  if (platform === 'whatsapp' && m.type === 'stickerMessage' && !m.text) {
    try {
      const sc = require('../lib/stickercmd')
      const hit = sc.get(sc.hashOf(msg.message))
      if (hit && hit.text) m.text = ([].concat(config.get('prefix') || ['.'])[0] || '.') + hit.text
    } catch (e) { console.error('[stickercmd]', e) }
  }

  // Autosticker (.autosticker on): foto/video sin comando en grupo → sticker (lib/group/autosticker.js)
  if (platform === 'whatsapp' && m.isGroup && !m.fromMe && (m.type === 'imageMessage' || m.type === 'videoMessage') &&
      ![].concat(config.get('prefix') || ['.']).some((p) => p && String(m.text || '').startsWith(p))) {
    require('../lib/group/autosticker').handle(sock, m, config).catch(() => {})
  }

  // Entrada pendiente (.isi desde botón de menú): el siguiente mensaje del mismo usuario se ejecuta como el comando elegido
  if (platform === 'whatsapp') {
    try { require('../lib/pending').intercept(m, [].concat(config.get('prefix') || ['.'])) } catch (e) { console.error('[pending]', e) }
  }

  // Sesión JJAM: foto/video/audio y texto sin prefijo (gas, batal, 720, etc.) se pasan a la sesión
  if (platform === 'whatsapp' && ![].concat(config.get('prefix') || ['.']).some((p) => String(m.text || '').startsWith(p))) {
    const jj = loader.findPlugin('jjam')
    if (jj?.hasSession?.(m)) {
      try { if (await jj.intercept({ sock, m, config })) return true } catch (e) { console.error('[jjam:sesi]', e) }
    }
  }

  // Sesión .toplayvid: foto posterior (con/sin caption) o "batal" sin prefijo
  if (platform === 'whatsapp' && !m.fromMe && ![].concat(config.get('prefix') || ['.']).some((p) => String(m.text || '').startsWith(p))) {
    const tp = loader.findPlugin('toplayvid')
    if (tp?.hasSession?.(m)) {
      const tpReply = (t) => sock.sendMessage(m.chat, { text: String(t) }, { quoted: msg })
      try { if (await tp.intercept({ sock, m, reply: tpReply })) return true }
      catch (e) { console.error('[toplayvid:sesi]', e); await tpReply(`Error al crear el video: ${e.message}`).catch(() => {}); return true }
    }
  }

  // Respuesta de tema .liriklagu: número 1/2/3 sin prefijo
  if (platform === 'whatsapp' && !m.fromMe && /^\s*(?:tema|style)?\s*[123]\s*$/i.test(String(m.text || ''))) {
    const ll = loader.findPlugin('liriklagu')
    if (ll?.hasSession?.(m)) {
      try { if (await ll.intercept({ sock, m })) return true } catch (e) { console.error('[liriklagu:tema]', e) }
    }
  }

  // Una foto sin caption sigue pasando a la sesión de AMRender que espera una imagen.
  // El handler antiguo retornaba directo para mensajes sin texto, así la foto de la sesión nunca se procesaba.
  if (!m.text) {
    // Lista negra de stickers: eliminar stickers prohibidos en el grupo (plugins/group/blacksticker.js)
    if (platform === 'whatsapp' && m.isGroup && m.type === 'stickerMessage') {
      try { await loader.findPlugin('blstik')?.enforce?.(sock, m) } catch (e) { console.error('[blstik:enforce]', e) }
      return true
    }
    if (platform === 'whatsapp' && (m.isImage || m.type === 'videoMessage')) {
      // amrender: solo imágenes (jjam ya se atendió arriba).
      for (const name of ['amrender']) {
        if (!m.isImage) continue
        const mediaPlugin = loader.findPlugin(name)
        if (!mediaPlugin?.hasSession?.(m)) continue
        const prefixesForMedia = [].concat(config.get('prefix') || ['.'])
        const mediaReply = (text) => sock.sendMessage(m.chat, { text: String(text) }, { quoted: msg })
        try {
          await mediaPlugin.run({
            sock, m, text: '', prefix: prefixesForMedia[0] || '.',
            command: name, reply: mediaReply, config,
            platform, isGroup: m.isGroup
          })
        } catch (e) {
          console.error(`[cmd:${name}:media]`, e)
          mediaReply(`Error al procesar el medio ${name}: ${e.message}`).catch(() => {})
        }
        break
      }
    }
    return true
  }

  return false
}
