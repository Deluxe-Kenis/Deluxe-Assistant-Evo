// Pushkontak: kirim pesan pribadi ke semua member sebuah grup (owner).
//   .pushkontak <teks>               di dalam grup  -> ke member grup ini
//   .pushkontak <jid grup>|<teks>    dari mana saja -> ke member grup itu   (cari JID: .listgrup)
//   .savekontak [nama]               di dalam grup  -> kirim file .vcf berisi semua member
//   .listgrup                        daftar grup bot + JID
//   .stoppush                        hentikan pushkontak yang berjalan
// Pesan diawali kartu kontak owner. Member yang nomornya tidak terbaca (LID) dilewati.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import jpm from '../../lib/group/jpm.js'

export default {
  platform: 'whatsapp',
  name: 'pushkontak',
  alias: ['push', 'savekontak', 'listgrup', 'listgc', 'stoppush'],
  category: 'jpm',
  owner: true,
  desc: 'Pesan pribadi ke member grup (.pushkontak, .savekontak, .listgrup, .stoppush)',

  input: 'text',
  usage: '<pesan>',

  async run(ctx) {
    const { sock, m, command, text, reply, prefix, config } = ctx
    const ownerNum = String([].concat(config.get('owner') || global.owner || [])[0] || '').replace(/\D/g, '')
    const ownerName = config.get('ownerName') || 'Owner'
    const botNum = jpm.num(sock.user?.id)
    const owners = [].concat(config.get('owner') || global.owner || []).map((x) => String(x).replace(/\D/g, ''))

    if (command === 'stoppush') {
      if (jpm.state.running !== 'pushkontak') return reply('❌ Pushkontak tidak sedang berjalan.')
      jpm.requestStop()
      return reply('🛑 Pushkontak dihentikan setelah kiriman yang berjalan.')
    }

    if (command === 'listgrup' || command === 'listgc') {
      const all = Object.values(await sock.groupFetchAllParticipating())
      if (!all.length) return reply('Bot belum masuk grup manapun.')
      return reply(`*DAFTAR GRUP* (${all.length})\n\n` + all.map((g, i) => `${i + 1}. ${g.subject}\n   ${g.id} • ${g.participants.length} member`).join('\n'))
    }

    if (command === 'savekontak') {
      if (!m.isGroup) return reply('Perintah ini dipakai di dalam grup.')
      const meta = await sock.groupMetadata(m.chat)
      const { jids, skipped } = jpm.memberJids(meta, [botNum])
      if (!jids.length) return reply('❌ Tidak ada nomor member yang terbaca.')
      const base = text.trim() || meta.subject || 'Member'
      const vcf = jids.map((j, i) => `BEGIN:VCARD\nVERSION:3.0\nFN:${base} ${i + 1}\nTEL;type=CELL;type=VOICE;waid=${jpm.num(j)}:+${jpm.num(j)}\nEND:VCARD`).join('\n')
      await sock.sendMessage(m.chat, { document: Buffer.from(vcf), mimetype: 'text/vcard', fileName: `${base.replace(/[^\w\- ]/g, '')}.vcf`, caption: `📇 ${jids.length} kontak member${skipped ? ` (${skipped} dilewati, nomor tidak terbaca)` : ''}` }, { quoted: m.msg })
      return
    }

    // pushkontak
    let gid = m.isGroup ? m.chat : null
    let body = text.trim()
    const bar = body.indexOf('|')
    if (bar > 0 && body.slice(0, bar).trim().endsWith('@g.us')) { gid = body.slice(0, bar).trim(); body = body.slice(bar + 1).trim() }
    if (!body) {
      const o = jpm.pushOpts()
      return require('../../lib/flowpanel').send(ctx, {
        text: `*PUSHKONTAK*\nKirim pesan pribadi ke semua member grup.\n\n• ${prefix}pushkontak <pesan>\n• ${prefix}pushkontak2 <pesan>|<nama kontak>\n• ${prefix}stoppush — hentikan\n• ${prefix}kelolapush — pengaturan\n\nAuto VCF: ${o.autoVcf ? 'ON' : 'OFF'} • Skip admin: ${o.skipAdmin ? 'ON' : 'OFF'} • Jeda: ${o.delay} ms\n\n_Tombol bisa dimatikan: ${prefix}setmode button off_`,
        footer: 'Pushkontak • owner only',
        list: { title: 'Pilih Aksi', sections: [
          { title: 'Aksi', rows: [{ title: 'Mulai Push (input pesan)', id: `${prefix}isi pushkontak`, description: 'Bot minta pesan, lalu push ke member' }, { title: 'Stop Push', id: `${prefix}stoppush`, description: 'Hentikan push yang berjalan' }] },
          { title: 'Kelola', rows: [{ title: 'Kelola Push Kontak', id: `${prefix}kelolapush`, description: 'Auto VCF, skip admin, jeda' }, { title: 'Set Jeda Push', id: `${prefix}setjedapush`, description: `Saat ini ${o.delay} ms` }] }
        ] },
        quick: [{ label: 'Kelola', id: `${prefix}kelolapush` }, { label: 'Mulai Push', id: `${prefix}isi pushkontak` }]
      })
    }
    if (!gid) return reply(`Pakai di dalam grup, atau:\n${prefix}pushkontak <jid grup>|<pesan>\nCari JID dengan ${prefix}listgrup`)
    if (!jpm.begin('pushkontak')) return reply(`❌ Proses *${jpm.state.running}* masih berjalan. Ketik *${prefix}stopjpm* untuk menghentikan.`)
    try {
      const meta = await sock.groupMetadata(gid).catch(() => null)
      if (!meta) return reply('❌ Gagal mengambil data grup. Pastikan JID benar dan bot ada di grup itu.')
      const opt = jpm.pushOpts()
      const { jids, skipped } = jpm.memberJids(meta, [botNum, ...owners], { skipAdmin: opt.skipAdmin })
      if (!jids.length) return reply('❌ Tidak ada member yang bisa dituju.')
      const delay = jpm.cfg().delayPush
      await reply(`*PUSHKONTAK*\n• Grup : ${meta.subject}\n• Target : ${jids.length} member${skipped ? ` (${skipped} dilewati, nomor tidak terbaca)` : ''}\n• Jeda : ${delay} ms\n• Auto VCF : ${opt.autoVcf ? 'ON' : 'OFF'}${opt.skipAdmin ? ' • Skip admin' : ''}\n• Estimasi : ${jpm.fmtMs(jids.length * Math.max(delay, jpm.MIN_DELAY))}\n\nHentikan dengan *${prefix}stoppush*`)
      const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:${ownerName}\nORG:Developer;\nTEL;type=CELL;type=VOICE;waid=${ownerNum}:${ownerNum}\nEND:VCARD`
      const reached = []
      const res = await jpm.loop(jids, delay, async (jid) => {
        const sent = await sock.sendMessage(jid, { contacts: { displayName: ownerName, contacts: [{ vcard }] } })
        await sock.sendMessage(jid, { text: body }, { quoted: sent })
        reached.push(jid)
      })
      if (opt.autoVcf && reached.length) await jpm.sendVcf(sock, opt.vcfTarget === 'group' && m.isGroup ? m.chat : m.sender, reached, meta.subject).catch((e) => console.error('[pushkontak:vcf]', e.message))
      return reply(`*PUSHKONTAK ${res.stopped ? 'DIHENTIKAN' : 'SELESAI'}*\n• Berhasil : ${res.ok}\n• Gagal    : ${res.fail}\n• Dilewati : ${res.total - res.done}`)
    } finally { jpm.end() }
  }
}
