// Tambah Meta AI ke grup (owner, khusus grup, bot harus admin).
//   .addmeta  |  .addai
// Disesuaikan dari plugin ESM (run(a, e)) ke format reze-md (run(ctx)).
import mod from '../../lib/group/moderation.js'

const META_AI_JID = '867051314767696@bot'

export default {
  platform: 'whatsapp',
  name: 'addmeta',
  alias: ['addai'],
  category: 'group',
  owner: true,
  group: true,
  desc: 'Tambah Meta AI ke grup (owner, bot harus admin)',

  async run({ sock, m, reply }) {
    if (typeof sock?.groupParticipantsUpdate !== 'function') {
      return reply('✗ Fungsi penambahan anggota tidak tersedia pada socket bot.')
    }

    // Owner sudah lolos gate di handler; di sini hanya cek bot admin.
    const check = await mod.requireAdmin(sock, m, true)
    if (check.error) return reply(`✗ ${check.error}`)
    if (!check.botAdmin) return reply('✗ Bot harus jadi admin grup dulu.')

    try {
      await reply('⏳ Sedang mencoba menambahkan Meta AI ke grup...')
      const res = await sock.groupParticipantsUpdate(m.chat, [META_AI_JID], 'add')
      const ok = (Array.isArray(res) ? res : [res]).some((r) => Number(r?.status) === 200)
      const detail = JSON.stringify(res, null, 2)

      const text = ok
        ? `✓ *Permintaan penambahan Meta AI berhasil.*\n\nJID: \`${META_AI_JID}\`\n\nResult:\n${detail}`
        : `✗ *Meta AI belum berhasil ditambahkan.*\n\nResult:\n${detail || 'Tidak ada detail dari WhatsApp.'}`
      return sock.sendMessage(m.chat, { text }, { quoted: m.msg })
    } catch (e) {
      console.error('[ADDMETA ERROR]', e)
      return reply(`✗ Gagal menambahkan Meta AI.\n\nPenyebab: ${String(e?.message || e)}`)
    }
  }
}
