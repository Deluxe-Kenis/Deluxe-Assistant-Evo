// SWGC = status grup (story di dalam grup). Khusus owner. Butuh baileys fork bawaan Haimiya (groupStatus).
//   .swgc <teks> | kirim/reply foto, video, audio   -> pasang status di grup ini (di chat pribadi = semua grup)
//   .swgcall <teks/media>                           -> pasang di SEMUA grup
//   .autoswgc [all] <teks/media>                    -> ulang otomatis tiap interval (default 60 detik, atur: .setdelayswgc <ms>)
//   .stopswgc                                       -> hentikan auto SWGC
//   .setdelayswgc <ms>                              -> interval auto SWGC (min 10000)
//   .blacklistswgc list|add|del [jid,...]           -> grup yang dilewati (tanpa jid = grup ini)
// Auto SWGC teks tersimpan & lanjut setelah restart; auto SWGC bermedia berhenti kalau bot restart.
import jpm from '../../lib/group/jpm.js'
import { sendListMenu } from '../../lib/wabutton-reze.js'

const pending = new Map() // chat -> { media, text, at } konten yang menunggu dipilih grupnya
const PENDING_TTL = 10 * 60 * 1000

async function showPicker(sock, m, msg, prefix) {
  const groups = (await targetsAll(sock)).slice(0, 100)
  const row = (title, id) => ({ title, id: `${prefix}swgcpick ${id}` })
  await sendListMenu(sock, m.chat, {
    body: `Pilih grup tujuan status (${groups.length} grup).\nBisa pilih beberapa satu per satu selama 10 menit.`,
    buttonText: 'Pilih Grup',
    quoted: msg,
    sections: [
      { title: 'Sekaligus', rows: [row('Semua grup', 'all')] },
      { title: 'Grup', rows: groups.map((g) => row(g.subject || g.id, g.id)) }
    ]
  })
}

const MIN_INTERVAL = 10000
const GAP = 1500 // jeda antar grup saat kirim ke banyak grup
let tickBusy = false

async function postStatus(sock, gid, { media, text }) {
  if (media) {
    if (media.kind === 'image') return sock.sendMessage(gid, { image: media.buffer, caption: text || '', groupStatus: true })
    if (media.kind === 'video') return sock.sendMessage(gid, { video: media.buffer, caption: text || '', mimetype: media.mime || 'video/mp4', groupStatus: true })
    if (media.kind === 'audio') return sock.sendMessage(gid, { audio: media.buffer, mimetype: media.mime || 'audio/mp4', ptt: true, groupStatus: true }, { backgroundColor: '#1E293B' })
    throw new Error('Jenis media tidak didukung untuk status grup')
  }
  if (!text) throw new Error('Konten SWGC kosong')
  return sock.sendMessage(gid, { text, groupStatus: true }, { backgroundColor: '#1E293B', textColor: '#FFFFFF', font: 0 })
}

const blacklist = () => jpm.cfg().blSwgc || []
async function targetsAll(sock) {
  const skip = new Set(blacklist())
  return Object.values(await sock.groupFetchAllParticipating()).filter((g) => !skip.has(g.id))
}

async function autoTick(sock, job) {
  if (tickBusy || jpm.isBusy()) return
  tickBusy = true
  jpm.begin('autoswgc')
  try {
    const targets = job.all ? await targetsAll(sock) : [{ id: job.target }]
    await jpm.loop(targets, GAP, (g) => postStatus(sock, g.id, { media: jpm.state.swgcMedia, text: job.text }))
  } catch (e) { console.error('[autoswgc]', e?.message || e) } finally { jpm.end(); tickBusy = false }
}
function startAuto(sock, job) {
  stopAuto()
  jpm.state.swgcTimer = setInterval(() => autoTick(sock, job), job.interval)
  if (jpm.state.swgcTimer.unref) jpm.state.swgcTimer.unref()
  autoTick(sock, job) // langsung jalan pertama kali
}
function stopAuto() { if (jpm.state.swgcTimer) clearInterval(jpm.state.swgcTimer); jpm.state.swgcTimer = null }

export default {
  platform: 'whatsapp',
  name: 'swgc',
  alias: ['swgcpick', 'swgcall', 'autoswgc', 'stopswgc', 'setdelayswgc', 'blacklistswgc'],
  category: 'jpm',
  owner: true,
  desc: 'Status grup (.swgc, .swgcall, .autoswgc, .stopswgc, .setdelayswgc, .blacklistswgc)',

  init(sock) { // lanjutkan auto SWGC teks setelah restart
    const a = jpm.cfg().autoSwgc
    if (a?.on && !a.hasMedia && a.text) startAuto(sock, a)
  },

  async run({ sock, msg, m, command, args, text, reply, prefix }) {
    if (command === 'stopswgc') {
      if (!jpm.state.swgcTimer && !jpm.cfg().autoSwgc?.on) return reply('❌ Tidak ada Auto SWGC yang berjalan.')
      stopAuto(); jpm.state.swgcMedia = null
      jpm.setCfg('autoSwgc', { ...(jpm.cfg().autoSwgc || {}), on: false })
      return reply('✅ Auto SWGC dihentikan.')
    }

    if (command === 'setdelayswgc') {
      const ms = parseInt(args[0], 10)
      if (!(ms >= MIN_INTERVAL)) return reply(`Contoh: ${prefix}setdelayswgc 60000\n(minimal ${MIN_INTERVAL} ms, sekarang ${jpm.cfg().delaySwgc || 60000} ms)`)
      jpm.setCfg('delaySwgc', ms)
      return reply(`✅ Interval Auto SWGC = ${ms} ms (${ms / 1000} detik). Berlaku untuk .autoswgc berikutnya.`)
    }

    if (command === 'blacklistswgc') {
      const [act = '', ...rest] = text.trim().split(/\s+/)
      const list = blacklist()
      const jids = rest.join('').split(',').map((v) => v.trim()).filter((v) => v.endsWith('@g.us'))
      const targets = jids.length ? jids : (m.isGroup ? [m.chat] : [])
      const a = act.toLowerCase()
      if (a === 'add' && targets.length) { const n = [...new Set([...list, ...targets])]; jpm.setCfg('blSwgc', n); return reply(`✅ Blacklist SWGC: total ${n.length} grup.`) }
      if (['del', 'remove', 'hapus'].includes(a) && targets.length) { jpm.setCfg('blSwgc', list.filter((j) => !targets.includes(j))); return reply('✅ Dihapus dari blacklist SWGC.') }
      if (a === 'list') return reply(list.length ? `*BLACKLIST SWGC* (${list.length})\n\n${list.join('\n')}` : 'Blacklist SWGC kosong.')
      return reply(`${prefix}blacklistswgc list\n${prefix}blacklistswgc add <jid1>,<jid2>\n${prefix}blacklistswgc del <jid1>,<jid2>\n(tanpa jid = grup ini)`)
    }

    if (command === 'swgcpick') {
      const job = pending.get(m.chat)
      if (!job || Date.now() - job.at > PENDING_TTL) { pending.delete(m.chat); return reply(`Konten sudah kedaluwarsa. Kirim lagi ${prefix}swgc.`) }
      const id = args[0] || ''
      if (id !== 'all') {
        if (!id.endsWith('@g.us')) return reply(`Pakai tombol dari ${prefix}swgc.`)
        try { await postStatus(sock, id, job) } catch (e) { return reply(`❌ Gagal pasang status grup: ${e.message}`) }
        return reply('✅ Status grup terkirim.')
      }
      if (!jpm.begin('swgc')) return reply(`❌ Proses *${jpm.state.running}* masih berjalan.`)
      pending.delete(m.chat) // "semua" hanya sekali, cegah kirim dobel
      try {
        const res = await jpm.loop(await targetsAll(sock), GAP, (g) => postStatus(sock, g.id, job))
        return reply(`*SWGC ${res.stopped ? 'DIHENTIKAN' : 'SELESAI'}*\n• Berhasil : ${res.ok}\n• Gagal : ${res.fail}`)
      } finally { jpm.end() }
    }

    // swgc / swgcall / autoswgc
    const media = await jpm.getMedia(m, ['image', 'video', 'audio'])
    const wantsAll = command === 'swgcall' || !m.isGroup || (args[0] || '').toLowerCase() === 'all'
    const body = ((args[0] || '').toLowerCase() === 'all' ? args.slice(1).join(' ') : text).trim() || media?.caption || m.quoted?.text || ''
    if (!body && !media) return reply(`Tulis teks atau kirim/reply foto, video, audio.\nContoh: ${prefix}${command} Promo hari ini!`)

    // .swgc di chat pribadi (atau ".swgc pilih ..." di grup) -> tombol pilih grup
    const pick = (args[0] || '').toLowerCase() === 'pilih'
    if (command === 'swgc' && (pick || (!m.isGroup && (args[0] || '').toLowerCase() !== 'all'))) {
      const content = pick ? args.slice(1).join(' ').trim() || media?.caption || m.quoted?.text || '' : body
      if (!content && !media) return reply(`Contoh: ${prefix}swgc pilih Promo hari ini!`)
      pending.set(m.chat, { media, text: content, at: Date.now() })
      try { return await showPicker(sock, m, msg, prefix) } catch (e) { return reply(`❌ Gagal menampilkan daftar grup: ${e.message}`) }
    }

    if (command === 'autoswgc') {
      const interval = jpm.cfg().delaySwgc || 60000
      const job = { on: true, interval, text: body, all: wantsAll, target: m.chat, hasMedia: !!media }
      jpm.state.swgcMedia = media || null
      jpm.setCfg('autoSwgc', job)
      startAuto(sock, job)
      return reply(`*AUTO SWGC AKTIF*\n• Tipe : ${media ? media.kind + (body ? ' + teks' : '') : 'teks'}\n• Interval : ${interval / 1000} detik\n• Target : ${wantsAll ? 'semua grup' : 'grup ini'}\n${media ? '• Catatan : bermedia, berhenti jika bot restart\n' : ''}\nHentikan: ${prefix}stopswgc`)
    }

    // swgc sekali kirim
    if (!wantsAll) {
      try { await postStatus(sock, m.chat, { media, text: body }) } catch (e) { return reply(`❌ Gagal pasang status grup: ${e.message}`) }
      return reply('✅ Status grup terkirim.')
    }
    if (!jpm.begin('swgc')) return reply(`❌ Proses *${jpm.state.running}* masih berjalan. Ketik *${prefix}stopjpm* untuk menghentikan.`)
    try {
      const targets = await targetsAll(sock)
      if (!targets.length) return reply('❌ Tidak ada grup yang bisa dituju.')
      await reply(`*SWGC*\n• Target : ${targets.length} grup\n• Tipe : ${media ? media.kind + (body ? ' + teks' : '') : 'teks'}\n\nHentikan dengan *${prefix}stopjpm*`)
      const res = await jpm.loop(targets, GAP, (g) => postStatus(sock, g.id, { media, text: body }))
      return reply(`*SWGC ${res.stopped ? 'DIHENTIKAN' : 'SELESAI'}*\n• Berhasil : ${res.ok} grup\n• Gagal    : ${res.fail} grup\n• Dilewati : ${res.total - res.done} grup`)
    } finally { jpm.end() }
  }
}
