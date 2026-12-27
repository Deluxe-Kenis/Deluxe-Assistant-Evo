// #setpp   — cambia la foto de perfil del bot (envía/responde foto), se muestra completa sin recortes
// #setppch [enlace|id del canal] — cambia la foto de perfil del canal (el bot debe ser admin/propietario del canal)
import sharp from 'sharp'
import config from '../../lib/config.js'

async function fullPicture(buf) {
  const meta = await sharp(buf).metadata()
  const max = Math.max(meta.width || 720, meta.height || 720)
  return sharp(buf).resize(max, max, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).jpeg({ quality: 90 }).toBuffer()
}

function imageSource(m) {
  if (m.quoted?.type === 'imageMessage') return m.quoted
  if (m.type === 'imageMessage') return m
  return null
}

const botJid = (sock) => String(sock.user?.id || '').split(':')[0].split('@')[0] + '@s.whatsapp.net'

async function channelJid(sock, target) {
  if (/^\d{10,25}@newsletter$/i.test(target)) return target.toLowerCase()
  if (/^\d{10,25}$/.test(target)) return `${target}@newsletter`
  const code = target.match(/(?:whatsapp\.com\/channel\/)?([0-9A-Za-z_-]{20,32})/)?.[1]
  if (!code) return null
  return (await sock.newsletterMetadata('invite', code))?.id || null
}

export default {
  platform: 'whatsapp',
  name: 'setpp',
  alias: ['setppch'],
  category: 'owner',
  owner: true,
  desc: 'Cambiar la foto de perfil del bot (#setpp) / del canal (#setppch)',

  async run({ sock, m, command, text, prefix, reply }) {
    const src = imageSource(m)
    if (!src) return reply(`Envía o responde a una foto con el comando:\n${prefix}${command}${command === 'setppch' ? ' <enlace/id del canal>' : ''}`)

    let buffer
    try { buffer = await src.download() } catch (e) { return reply(`No se pudo descargar la imagen: ${e.message || e}`) }
    if (!Buffer.isBuffer(buffer) || !buffer.length) return reply('El buffer de la imagen no es válido.')

    if (command === 'setppch') {
      const target = String(text || '').trim() || String(config.get('linkChannel') || '').trim()
      if (!target) return reply(`Escribe el enlace o ID del canal.\nEjemplo: ${prefix}setppch https://whatsapp.com/channel/xxxx`)
      try {
        const jid = await channelJid(sock, target)
        if (!jid) return reply('Enlace o ID de canal no válido.')
        await sock.newsletterUpdatePicture(jid, buffer)
        return reply(`✓ Foto de perfil del canal actualizada:\n\`${jid}\``)
      } catch (e) {
        return reply(`No se pudo actualizar la foto de perfil del canal:\n${e.message || e}\n\n_Asegúrate de que la cuenta del bot sea Admin/Propietaria de ese canal._`)
      }
    }

    const jid = botJid(sock)
    try {
      const img = await fullPicture(buffer)
      await sock.query({
        tag: 'iq',
        attrs: { target: jid, to: '@s.whatsapp.net', type: 'set', xmlns: 'w:profile:picture' },
        content: [{ tag: 'picture', attrs: { type: 'image' }, content: img }]
      })
      return reply('✓ ¡Foto de perfil del bot actualizada (tamaño completo)!')
    } catch {
      try {
        await sock.updateProfilePicture(jid, buffer)
        return reply('✓ ¡Foto de perfil del bot actualizada!')
      } catch (err) {
        return reply(`No se pudo actualizar la foto de perfil del bot:\n${err.message || err}`)
      }
    }
  }
}
