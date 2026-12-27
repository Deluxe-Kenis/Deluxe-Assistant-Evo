// .upsw <teks>  | kirim/reply foto/video dengan caption .upsw <teks> | reply audio/VN dengan .upsw
// Upload status WhatsApp bot. Di grup: audiens = member grup itu. Di PC: semua kontak dari grup yang bot ikuti.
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
  desc: 'Upload status WhatsApp bot (teks / foto / video / audio)',

  async run({ sock, m, text, reply, prefix, command }) {
    const media = pickMedia(m)
    const caption = String(text || '').trim()
    if (!media && !caption) {
      return reply(`*UPLOAD STATUS BOT*\n\n• ${prefix}${command} <teks> — status teks\n• Reply/kirim foto atau video dengan caption ${prefix}${command} <teks> — status media\n• Reply audio/VN dengan ${prefix}${command} — status suara`)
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
        if (!Buffer.isBuffer(buffer) || !buffer.length) throw new Error('Gagal mengunduh media')
        content = { [media.kind]: buffer, ...(caption ? { caption } : {}) }
      } else {
        content = { text: caption, backgroundColor: COLORS[Math.floor(Math.random() * COLORS.length)], font: Math.floor(Math.random() * 5) }
      }

      await sock.sendMessage('status@broadcast', content, { statusJidList, broadcast: true })
      await react(sock, m, '✅')
      await reply(`✅ Status terkirim ke ${statusJidList.length} kontak.`)
    } catch (e) {
      console.error('[upsw]', e)
      await react(sock, m, '❌')
      await reply(`❌ Gagal upload status: ${e?.message || e}`)
    }
  }
}
