// JPM (jasa pesan massal) ke semua grup yang bot ikuti. Khusus owner.
//   .jpm <teks>        teks / kirim-reply foto, video, dokumen, audio (+ caption)
//   .jpmht <teks>      sama, tapi me-mention semua member (hidetag)
//   .stopjpm           hentikan proses yang sedang jalan (jpm / pushkontak / autojpm)
//   .setjeda jpm|tag|push <ms>     jeda antar kirim (min 1000, maks 60000)
//   .blacklistjpm list|add|del [jid,...]    grup yang tidak menerima JPM (tanpa jid = grup ini)
// Jeda dipakai agar tidak terlalu cepat; kirim massal tetap berisiko ban dari WhatsApp.
import jpm from '../../lib/group/jpm.js'

export default {
  platform: 'whatsapp',
  name: 'jpm',
  alias: ['jpmbasic', 'jpmb', 'jaser2', 'jpmht', 'stopjpm', 'setjeda', 'blacklistjpm', 'listblacklistjpm'],
  category: 'jpm',
  owner: true,
  desc: 'Pesan massal ke grup (.jpm, .jpmht, .stopjpm, .setjeda, .blacklistjpm)',

  async run({ sock, m, command, args, text, reply, prefix }) {
    if (command === 'stopjpm') {
      const name = jpm.state.running
      return reply(jpm.requestStop() ? `🛑 Menghentikan *${name}*… (selesai setelah kiriman yang berjalan)` : '❌ Tidak ada proses massal yang sedang berjalan.')
    }

    if (command === 'setjeda') {
      const c = jpm.cfg()
      const [t, raw] = text.trim().split(/\s+/)
      const key = { jpm: 'delayJpm', tag: 'delayJpmTag', push: 'delayPush' }[(t || '').toLowerCase()]
      if (!key || !raw) return reply(`*SET JEDA*\n• jpm  : ${c.delayJpm} ms\n• tag  : ${c.delayJpmTag} ms\n• push : ${c.delayPush} ms\n\nContoh: ${prefix}setjeda jpm 5000\n(1 detik = 1000 ms)`)
      const ms = parseInt(raw, 10)
      if (!(ms >= jpm.MIN_DELAY)) return reply(`❌ Minimal ${jpm.MIN_DELAY} ms (1 detik).`)
      if (ms > 60000) return reply('❌ Maksimal 60000 ms (1 menit).')
      jpm.setCfg(key, ms)
      return reply(`✅ Jeda ${t.toLowerCase()} = ${ms} ms (${ms / 1000} detik).`)
    }

    if (command === 'blacklistjpm' || command === 'listblacklistjpm') {
      const [act = '', ...rest] = text.trim().split(/\s+/)
      const list = jpm.cfg().blacklist
      const jids = rest.join('').split(',').map((v) => v.trim()).filter((v) => v.endsWith('@g.us'))
      const targets = jids.length ? jids : (m.isGroup ? [m.chat] : [])
      const a = command === 'listblacklistjpm' ? 'list' : act.toLowerCase()
      if (a === 'add') {
        if (!targets.length) return reply('❌ Tulis JID grup (berakhiran @g.us) atau pakai perintah ini di dalam grup.')
        const baru = targets.filter((j) => !list.includes(j))
        jpm.setCfg('blacklist', [...list, ...baru])
        return reply(`✅ Blacklist JPM: +${baru.length} grup (total ${list.length + baru.length}).`)
      }
      if (['del', 'remove', 'hapus'].includes(a)) {
        if (!targets.length) return reply('❌ Tulis JID grup (berakhiran @g.us) atau pakai perintah ini di dalam grup.')
        const sisa = list.filter((j) => !targets.includes(j))
        jpm.setCfg('blacklist', sisa)
        return reply(`✅ Blacklist JPM: -${list.length - sisa.length} grup (sisa ${sisa.length}).`)
      }
      if (a === 'list') {
        if (!list.length) return reply('Blacklist JPM kosong.')
        const rows = []
        for (const [i, id] of list.entries()) { const meta = await sock.groupMetadata(id).catch(() => null); rows.push(`${i + 1}. ${meta?.subject || 'Grup tidak dikenal'}\n   ${id}`) }
        return reply(`*BLACKLIST JPM* (${list.length})\n\n${rows.join('\n')}`)
      }
      return reply(`*BLACKLIST JPM*\nGrup di blacklist tidak menerima JPM.\n\n${prefix}blacklistjpm list\n${prefix}blacklistjpm add <jid1>,<jid2>\n${prefix}blacklistjpm del <jid1>,<jid2>\n\nTanpa jid = grup tempat perintah dipakai. Total: ${list.length}`)
    }

    // jpm / jpmht
    const tag = command === 'jpmht'
    const media = await jpm.getMedia(m)
    const body = text.trim() || media?.caption || m.quoted?.text || ''
    if (!body && !media) return reply(`Tulis pesan, atau kirim/reply media + caption.\nContoh: ${prefix}${command} Promo hari ini!`)
    if (!jpm.begin(command)) return reply(`❌ Proses *${jpm.state.running}* masih berjalan. Ketik *${prefix}stopjpm* untuk menghentikan.`)
    try {
      const targets = await jpm.groups(sock)
      if (!targets.length) return reply('❌ Tidak ada grup yang bisa dituju.')
      const delay = tag ? jpm.cfg().delayJpmTag : jpm.cfg().delayJpm
      await reply(`*${tag ? 'JPM HIDETAG' : 'JPM'}*\n• Target : ${targets.length} grup\n• Tipe   : ${media ? media.kind + (body ? ' + teks' : '') : 'teks'}\n• Jeda   : ${delay} ms\n• Estimasi : ${jpm.fmtMs(targets.length * Math.max(delay, jpm.MIN_DELAY))}\n\nHentikan dengan *${prefix}stopjpm*`)
      const res = await jpm.loop(targets, delay, async (g) => {
        let mentions
        if (tag) {
          let parts = g.participants
          if (!parts?.length) parts = (await sock.groupMetadata(g.id).catch(() => null))?.participants || []
          mentions = parts.map((p) => p.id)
        }
        return sock.sendMessage(g.id, media ? jpm.mediaContent(media, body, mentions) : { text: body, ...(mentions ? { mentions } : {}) })
      })
      return reply(`*${tag ? 'JPM HIDETAG' : 'JPM'} ${res.stopped ? 'DIHENTIKAN' : 'SELESAI'}*\n• Berhasil : ${res.ok} grup\n• Gagal    : ${res.fail} grup\n• Dilewati : ${res.total - res.done} grup`)
    } finally { jpm.end() }
  }
}
