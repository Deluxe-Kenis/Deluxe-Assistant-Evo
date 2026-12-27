// #upsw <texto>  | envía/responde foto/video con caption #upsw <texto> | responde audio/VN con #upsw
// Sube un estado de WhatsApp del bot. En grupos: audiencia = miembros de ese grupo. En PC: todos los contactos de los grupos donde está el bot.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { jidNormalizedUser } = require('@whiskeysockets/baileys')

const COLORS = ['#128C7E', '#1E88E5', '#8E24AA', '#E53935', '#FF9800', '#25D366', '#00BCD4', '#6D4C41']
const isJid = (j) => typeof j === 'string' && /@(s\.whatsapp\.net|lid)$/.test(j)
const react = (sock, m, text) => sock.sendMessage(m.chat, { react: { text, key: m.key } }).catch(() => null)

function addMembers(set, participants = []) {
  for (const p of participants) {
    const jid = [p.phoneNumber, p.jid, p.id, p.lid].find(isJid)
    if (jid) set.add(jidNormalizedUser(jid))
  }
}

function pickMedia(m) {
  const t = m.quoted?.type && /^(image|video|audio)Message$/.test(m.quoted.type) ? m.quoted : /^(image|video|audio)Message$/.test(m.type || '') ? m : null
  if (!t) return null
  return { kind: t.type.replace('Message', ''), download: t.download }
}

export default {
  platform: 'whatsapp',
  name: 'upsw',
  category: 'owner',
  owner: true,
  desc: 'Subir estado de WhatsApp del bot (texto / foto / video / audio)',

  async run({ sock, m, text, reply, prefix, command }) {
    const media = pickMedia(m)
    const caption = String(text || '').trim()
    if (!media && !caption) {
      return reply(`*SUBIR ESTADO DEL BOT*\n\n• ${prefix}${command} <texto> — estado de texto\n• Responde/envía foto o video con el caption ${prefix}${command} <texto> — estado multimedia\n• Responde audio/VN con ${prefix}${command} — estado de voz`)
    }

    await react(sock, m, '⏳')
    try {
      const audience = new Set()
      if (sock.user?.id) audience.add(jidNormalizedUser(sock.user.id))
      if (m.isGroup) addMembers(audience, (await sock.groupMetadata(m.chat)).participants)
      else for (const g of Object.values(await sock.groupFetchAllParticipating())) addMembers(audience, g.participants)
      const statusJidList = [...audience]

      let content
      if (media?.kind === 'audio') {
        content = { audio: await media.download(), mimetype: 'audio/ogg; codecs=opus', ptt: true }
      } else if (media) {
        const buffer = await media.download()
        if (!Buffer.isBuffer(buffer) || !buffer.length) throw new Error('No se pudo descargar el media')
        content = { [media.kind]: buffer, ...(caption ? { caption } : {}) }
      } else {
        content = { text: caption, backgroundColor: COLORS[Math.floor(Math.random() * COLORS.length)], font: Math.floor(Math.random() * 5) }
      }

      await sock.sendMessage('status@broadcast', content, { statusJidList, broadcast: true })
      await react(sock, m, '✅')
      await reply(`✅ Estado enviado a ${statusJidList.length} contactos.`)
    } catch (e) {
      console.error('[upsw]', e)
      await react(sock, m, '❌')
      await reply(`❌ No se pudo subir el estado: ${e?.message || e}`)
    }
  }
}
