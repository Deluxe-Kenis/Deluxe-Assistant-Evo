// Varian JPM dari Haimiya MD (khusus owner). Berhenti: .stopjpm  |  jeda: .setjeda jpm|tag <ms>
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import crypto from 'crypto'
const baileys = require('@whiskeysockets/baileys')
const jpm = require('../../lib/group/jpm')
const wm = require('../../lib/watermark')

const album = []          // antrean media .jpmalbum
let pilihan = []          // daftar grup terakhir dari .jpmpilih
const MAX_ALBUM = 10

const membersOf = async (sock, g) => {
  const parts = g.participants?.length ? g.participants : (await sock.groupMetadata(g.id).catch(() => null))?.participants || []
  return parts.map((p) => p.id)
}

async function subscribedChannels(sock) {
  const res = await sock.query({
    tag: 'iq', attrs: { id: sock.generateMessageTag(), type: 'get', xmlns: 'w:mex', to: '@s.whatsapp.net' },
    content: [{ tag: 'query', attrs: { query_id: '6388546374527196' }, content: Buffer.from(JSON.stringify({ variables: {} })) }]
  })
  const child = baileys.getBinaryNodeChild(res, 'result')
  const data = child?.content ? JSON.parse(child.content.toString()).data || {} : {}
  return (data.xwa2_newsletter_subscribed || data.newsletter_subscribed || data.subscribed || []).filter((c) => c.id)
}

async function sendAlbum(sock, gid, list, caption) {
  const userJid = baileys.jidNormalizedUser(sock.user.id)
  const opener = baileys.generateWAMessageFromContent(gid, {
    messageContextInfo: { messageSecret: crypto.randomBytes(32) },
    albumMessage: {
      expectedImageCount: list.filter((v) => v.kind === 'image').length,
      expectedVideoCount: list.filter((v) => v.kind === 'video').length
    }
  }, { userJid })
  await sock.relayMessage(gid, opener.message, { messageId: opener.key.id })
  for (const [i, md] of list.entries()) {
    const msg = await baileys.generateWAMessage(gid, { [md.kind]: md.buffer, caption: i === 0 ? caption : '' }, { userJid, upload: sock.waUploadToServer })
    msg.message.messageContextInfo = { messageSecret: crypto.randomBytes(32), messageAssociation: { associationType: 1, parentMessageKey: opener.key } }
    await sock.relayMessage(gid, msg.message, { messageId: msg.key.id })
  }
}

// jalankan satu proses massal + laporan
async function blast({ reply, prefix }, label, targets, delay, send) {
  if (!targets.length) return reply('❌ Tidak ada tujuan.')
  if (!jpm.begin('jpm')) return reply(`❌ Proses *${jpm.state.running}* masih berjalan. Ketik *${prefix}stopjpm*.`)
  try {
    await reply(`*▢ ${label}*\n• Target : ${targets.length}\n• Jeda : ${delay} ms\n\nHentikan dengan *${prefix}stopjpm*`)
    const r = await jpm.loop(targets, delay, send)
    await reply(`*▢ ${label} ${r.stopped ? 'DIHENTIKAN' : 'SELESAI'}*\n• Berhasil : ${r.ok}\n• Gagal : ${r.fail}`)
  } finally { jpm.end() }
}

export default {
  platform: 'whatsapp',
  name: 'jpmtag',
  alias: ['jpmpilih', 'jpmalbum', 'jpmch', 'jpmstatus', 'jpmupdate', 'jpmtesti'],
  category: 'jpm',
  owner: true,
  desc: 'JPM tambahan (.jpmtag, .jpmpilih, .jpmalbum, .jpmch, .jpmstatus, .jpmupdate, .jpmtesti)',

  async run(ctx) {
    const { sock, m, command, reply, prefix, config } = ctx
    const body = m.text.slice(prefix.length).trim().replace(/^\S+\s*/, '') // baris baru tetap utuh
    const c = jpm.cfg()

    if (command === 'jpmstatus') {
      const groups = await jpm.groups(sock)
      return reply(`*▢ STATUS JPM*\n• Proses : ${jpm.state.running || 'tidak ada'}\n• Auto JPM : ${c.auto?.on ? 'aktif' : 'nonaktif'}\n• Jeda JPM : ${c.delayJpm} ms\n• Jeda tag : ${c.delayJpmTag} ms\n• Jeda push : ${c.delayPush} ms\n• Grup tujuan : ${groups.length}\n• Blacklist : ${c.blacklist.length}`)
    }

    if (command === 'jpmalbum') {
      const act = body.trim().toLowerCase()
      if (act === 'reset') { album.length = 0; return reply('✅ Antrean album dikosongkan.') }
      if (act === 'list') return reply(`Antrean album: ${album.length}/${MAX_ALBUM}`)
      const media = await jpm.getMedia(m, ['image', 'video'])
      if (act === 'add') {
        if (!media) return reply(`Reply foto/video dengan *${prefix}jpmalbum add*.`)
        if (album.length >= MAX_ALBUM) return reply(`❌ Album penuh (maks ${MAX_ALBUM}).`)
        album.push(media)
        return reply(`✅ Masuk antrean: ${album.length}/${MAX_ALBUM}`)
      }
      if (album.length < 2) return reply(`Album butuh minimal 2 media.\nReply media lalu *${prefix}jpmalbum add*, ulangi, kemudian *${prefix}jpmalbum <caption>*.`)
      // album dikirim lewat relayMessage, jadi watermark dipasang di sini
      const list = []
      for (const md of album) {
        let buffer = md.buffer
        if (global.imageWatermark !== false) buffer = await (md.kind === 'image' ? wm.watermarkImage(buffer) : wm.watermarkVideo(buffer))
        list.push({ kind: md.kind, buffer })
      }
      const caption = global.autoCredit === false ? body : wm.withCredit(body)
      await blast(ctx, 'JPM ALBUM', await jpm.groups(sock), c.delayJpm, (g) => sendAlbum(sock, g.id, list, caption))
      album.length = 0
      return
    }

    if (command === 'jpmpilih') {
      const [, nums, pesan = ''] = body.match(/^(\d+(?:[.,]\d+)*)(?:\s+([\s\S]*))?$/) || []
      if (!nums) {
        pilihan = await jpm.groups(sock)
        return reply(`*▢ JPM PILIH GRUP*\n${pilihan.map((g, i) => `${i + 1}. ${g.subject || g.id}`).join('\n')}\n\nKirim: *${prefix}jpmpilih 1,2,3 isi pesan* (bisa sambil reply media)`)
      }
      if (!pilihan.length) return reply(`Lihat daftar dulu: *${prefix}jpmpilih*`)
      const targets = [...new Set(nums.split(/[.,]/).map(Number))].map((n) => pilihan[n - 1]).filter(Boolean)
      const media = await jpm.getMedia(m)
      const teks = pesan || media?.caption || m.quoted?.text || ''
      if (!teks && !media) return reply('Tulis pesannya atau reply media.')
      return blast(ctx, 'JPM PILIH', targets, c.delayJpm, (g) => sock.sendMessage(g.id, media ? jpm.mediaContent(media, teks) : { text: teks }))
    }

    if (command === 'jpmupdate') {
      if (!body) return reply(`Format: ${prefix}jpmupdate v1.0 | daftar perubahan`)
      const cut = body.indexOf('|')
      const versi = cut >= 0 ? body.slice(0, cut).trim() : 'Terbaru'
      const isi = (cut >= 0 ? body.slice(cut + 1) : body).trim().replace(/\\n/g, '\n')
      const tanggal = new Date().toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'long', year: 'numeric' })
      const pesan = `🚀 *UPDATE ${versi}*\n📅 ${tanggal}\n\n*CHANGELOG:*\n${isi}\n\n> Ketik *${prefix}menu* untuk melihat fitur.\n> _Terima kasih telah memakai ${config.get('botName')}_`
      return blast(ctx, 'JPM UPDATE', await jpm.groups(sock), c.delayJpm, (g) => sock.sendMessage(g.id, { text: pesan }))
    }

    const media = await jpm.getMedia(m)
    const teks = body || media?.caption || m.quoted?.text || ''

    if (command === 'jpmtesti') {
      if (media?.kind !== 'image' || !teks) return reply(`Kirim/reply foto dengan *${prefix}jpmtesti <teks>*.`)
      return blast(ctx, 'JPM TESTI', await jpm.groups(sock), c.delayJpm, (g) => sock.sendMessage(g.id, jpm.mediaContent(media, teks)))
    }
    if (!teks && !media) return reply(`Tulis pesan atau reply media.\nContoh: ${prefix}${command} Promo hari ini`)

    if (command === 'jpmch') {
      const channels = await subscribedChannels(sock)
      return blast(ctx, 'JPM CHANNEL', channels, c.delayJpm, (ch) => sock.sendMessage(ch.id, media ? jpm.mediaContent(media, teks) : { text: teks }))
    }

    // jpmtag: daftar @member terlihat di pesan
    return blast(ctx, 'JPM TAG', await jpm.groups(sock), c.delayJpmTag, async (g) => {
      const ids = await membersOf(sock, g)
      const full = `${teks}\n\n${ids.map((id) => '@' + id.split('@')[0]).join(' ')}`.trim()
      return sock.sendMessage(g.id, media ? jpm.mediaContent(media, full, ids) : { text: full, mentions: ids })
    })
  }
}
