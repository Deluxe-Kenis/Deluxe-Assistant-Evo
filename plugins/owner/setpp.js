// .setpp   — ganti foto profil bot (kirim/reply foto), tampil penuh tanpa dipotong
// .setppch [link|id saluran] — ganti foto profil saluran (bot harus admin/pemilik saluran)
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
  desc: 'Ganti foto profil bot (.setpp) / saluran (.setppch)',

  async run({ sock, m, command, text, prefix, reply }) {
    const src = imageSource(m)
    if (!src) return reply(`Kirim atau balas (reply) foto dengan command:\n${prefix}${command}${command === 'setppch' ? ' <link/id saluran>' : ''}`)

    let buffer
    try { buffer = await src.download() } catch (e) { return reply(`Gagal mengunduh gambar: ${e.message || e}`) }
    if (!Buffer.isBuffer(buffer) || !buffer.length) return reply('Buffer gambar tidak valid.')

    if (command === 'setppch') {
      const target = String(text || '').trim() || String(config.get('linkChannel') || '').trim()
      if (!target) return reply(`Masukkan link atau ID saluran.\nContoh: ${prefix}setppch https://whatsapp.com/channel/xxxx`)
      try {
        const jid = await channelJid(sock, target)
        if (!jid) return reply('Link atau ID saluran tidak valid.')
        await sock.newsletterUpdatePicture(jid, buffer)
        return reply(`✓ Sukses memperbarui Foto Profil Saluran:\n\`${jid}\``)
      } catch (e) {
        return reply(`Gagal memperbarui Foto Profil Saluran:\n${e.message || e}\n\n_Pastikan akun bot adalah Admin/Pemilik dari saluran tersebut._`)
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
      return reply('✓ Sukses memperbarui Foto Profil Bot (ukuran penuh)!')
    } catch {
      try {
        await sock.updateProfilePicture(jid, buffer)
        return reply('✓ Sukses memperbarui Foto Profil Bot!')
      } catch (err) {
        return reply(`Gagal memperbarui Foto Profil Bot:\n${err.message || err}`)
      }
    }
  }
}
