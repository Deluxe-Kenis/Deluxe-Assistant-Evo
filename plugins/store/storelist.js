// STORE (grup): list pesan/produk + proses/done transaksi.
//   .addlist <nama> | <isi>  (atau balas pesan/foto/video/dokumen)   .updatelist   .deletelist   .renamelist <lama> | <baru>
//   .list [nama]   .resetlist ya   .proses [catatan]   .done [pesanan|catatan]
//   .setlist / .setproses / .setdone  (template; "reset" & "preview" tersedia)
// Ketik nama list tanpa prefix di grup -> bot mengirim isinya (lib/storelist.js passive).
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import S from '../../lib/storelist.js'
import access from '../../lib/access.js'

const cat = { category: 'store', platform: 'whatsapp', group: true, needsInfo: true }
const denied = (ctx) => ctx.reply(global.mess?.admin || 'Fitur ini khusus admin grup.')
const canManage = (ctx) => ctx.isOwner || ctx.isAdmin
const rawArgs = (ctx) => String(ctx.m.text || '').replace(/^\S+\s*/, '') // teks setelah perintah, newline dipertahankan
const split2 = (raw) => { // "nama | isi" atau "nama\nisi"
  const i = raw.search(/\||\n/)
  if (i < 0) return [raw.trim(), '']
  return [raw.slice(0, i).trim(), raw.slice(i + 1).trim()]
}
const MEDIA = new Set(['imageMessage', 'videoMessage', 'audioMessage', 'stickerMessage', 'documentMessage'])

// ambil isi list: dari pesan yang dibalas, media di pesan perintah, atau teks setelah "nama |"
async function content(ctx, inlineText) {
  const { m } = ctx
  const src = m.quoted && (MEDIA.has(m.quoted.type) || m.quoted.text) ? m.quoted : MEDIA.has(m.type) ? m : null
  if (src && MEDIA.has(src.type)) {
    const msg = src.message || {}
    const inner = Object.values(require('@whiskeysockets/baileys').normalizeMessageContent(msg) || {})[0] || {}
    const buf = await src.download()
    const mime = inner.mimetype || 'application/octet-stream'
    return { file: S.saveMedia(buf, mime), mime, fileName: inner.fileName, text: src === m ? inlineText : (inlineText || src.text || inner.caption || '') }
  }
  if (m.quoted?.text && !inlineText) return { text: m.quoted.text }
  return inlineText ? { text: inlineText } : null
}

async function buyerOf(ctx) {
  const t = await access.resolveTarget(ctx.sock, ctx.m, ctx.args)
  if (!t) return null
  const jid = ctx.m.quoted?.sender || ctx.m.contextInfo?.mentionedJid?.[0] || `${t.num}@s.whatsapp.net`
  return { jid, num: t.num, rest: t.rest }
}

const templateCmd = (kind, label) => ({
  ...cat,
  name: `set${kind}`,
  desc: `Atur template ${label} (set${kind} <teks> | reset | preview)`,
  async run(ctx) {
    if (!canManage(ctx)) return denied(ctx)
    const { m, reply, prefix } = ctx
    let raw = rawArgs(ctx).trim()
    if (/^template\b/i.test(raw)) raw = raw.replace(/^template\s*/i, '')
    const sub = raw.toLowerCase()
    if (!raw) {
      return reply(`◈ *SET ${kind.toUpperCase()}*\nTemplate: ${S.hasCustom(m.chat, kind) ? '✓ Custom' : '✗ Default'}\n\n*Cara:*\n${prefix}set${kind} <teks template>\n${prefix}set${kind} reset\n${prefix}set${kind} preview\n\n*Placeholder:*\n${S.PLACEHOLDERS[kind]}`)
    }
    if (sub === 'reset') { S.setTpl(m.chat, kind, null); return reply(`✓ Template ${label} direset ke default.`) }
    if (sub === 'preview') return previewOf(ctx, kind)
    S.setTpl(m.chat, kind, raw)
    return reply(`✓ Template ${label} disimpan.\nCek dengan ${prefix}set${kind} preview`)
  }
})

async function previewOf(ctx, kind) {
  const { sock, m } = ctx
  let meta = null
  try { meta = await sock.groupMetadata(m.chat) } catch {}
  const list = '┣⌬ contoh list 1\n┣⌬ contoh list 2'
  const text = S.fill(S.getTpl(m.chat, kind), { group: meta?.subject || 'Grup', list, jumlah: 2, buyer: 'Buyer', buyer_number: '628123456789', pesanan: 'Contoh pesanan', note: 'Contoh catatan', durasi: '5 menit' })
  return ctx.reply(`▤ *PREVIEW TEMPLATE*\n\n${text}`)
}

export default [
  {
    ...cat,
    name: 'addlist',
    desc: 'Simpan list: addlist <nama> | <isi> (atau balas pesan/media)',
    async run(ctx) {
      if (!canManage(ctx)) return denied(ctx)
      const { m, reply, prefix } = ctx
      const [name, inline] = split2(rawArgs(ctx))
      const key = S.norm(name)
      if (!key) return reply(`Contoh:\n${prefix}addlist netflix | Rp25.000 sebulan\nAtau balas pesan/foto lalu ketik ${prefix}addlist netflix`)
      const g = S.group(m.chat)
      if (g.items[key]) return reply(`List *${key}* sudah ada. Pakai ${prefix}updatelist ${key} untuk mengubah isinya.`)
      const c = await content(ctx, inline)
      if (!c) return reply('Isi list kosong. Tulis isinya setelah "|" atau balas pesan yang mau disimpan.')
      g.items[key] = { ...c, by: m.sender, at: Date.now() }
      S.save()
      return reply(`✓ List *${key}* ditambahkan${c.file ? ' (dengan media)' : ''}.\nKetik *${key}* di grup untuk memanggilnya.`)
    }
  },
  {
    ...cat,
    name: 'updatelist',
    desc: 'Ubah isi list: updatelist <nama> | <isi> (atau balas pesan/media)',
    async run(ctx) {
      if (!canManage(ctx)) return denied(ctx)
      const { m, reply, prefix } = ctx
      const [name, inline] = split2(rawArgs(ctx))
      const key = S.norm(name)
      const g = S.group(m.chat)
      if (!key) return reply(`Contoh: ${prefix}updatelist netflix | Rp27.000 sebulan`)
      if (!g.items[key]) return reply(`List *${key}* tidak ditemukan. Lihat ${prefix}list`)
      const c = await content(ctx, inline)
      if (!c) return reply('Isi baru kosong. Tulis isinya setelah "|" atau balas pesan pengganti.')
      S.dropMedia(g.items[key])
      g.items[key] = { ...c, by: m.sender, at: Date.now() }
      S.save()
      return reply(`✓ List *${key}* diperbarui.`)
    }
  },
  {
    ...cat,
    name: 'deletelist',
    alias: ['dellist', 'hapuslist', 'removelist'],
    desc: 'Hapus satu list: deletelist <nama>',
    async run(ctx) {
      if (!canManage(ctx)) return denied(ctx)
      const { m, reply, prefix } = ctx
      const key = S.norm(rawArgs(ctx))
      const g = S.group(m.chat)
      if (!key) return reply(`Contoh: ${prefix}deletelist netflix`)
      if (!g.items[key]) return reply(`List *${key}* tidak ditemukan.`)
      S.dropMedia(g.items[key])
      delete g.items[key]
      S.save()
      return reply(`✓ List *${key}* dihapus.`)
    }
  },
  {
    ...cat,
    name: 'renamelist',
    desc: 'Ganti nama list: renamelist <lama> | <baru>',
    async run(ctx) {
      if (!canManage(ctx)) return denied(ctx)
      const { m, reply, prefix } = ctx
      const [a, b] = split2(rawArgs(ctx))
      const from = S.norm(a), to = S.norm(b)
      if (!from || !to) return reply(`Contoh: ${prefix}renamelist netflix | netflix premium`)
      const g = S.group(m.chat)
      if (!g.items[from]) return reply(`List *${from}* tidak ditemukan.`)
      if (g.items[to]) return reply(`Nama *${to}* sudah dipakai list lain.`)
      g.items[to] = g.items[from]
      delete g.items[from]
      S.save()
      return reply(`✓ List *${from}* diganti jadi *${to}*.`)
    }
  },
  {
    ...cat,
    name: 'resetlist',
    desc: 'Hapus SEMUA list di grup ini (resetlist ya)',
    async run(ctx) {
      if (!canManage(ctx)) return denied(ctx)
      const { m, reply, prefix, args } = ctx
      const g = S.group(m.chat)
      const n = Object.keys(g.items).length
      if (!n) return reply('List grup ini sudah kosong.')
      if ((args[0] || '').toLowerCase() !== 'ya') return reply(`△ Ini akan menghapus *${n} list* di grup ini.\nKetik *${prefix}resetlist ya* untuk melanjutkan.`)
      Object.values(g.items).forEach(S.dropMedia)
      g.items = {}
      S.save()
      return reply(`✓ ${n} list dihapus. Template & sesi transaksi tidak ikut terhapus.`)
    }
  },
  {
    ...cat,
    name: 'list',
    alias: ['liststore'],
    desc: 'Daftar list grup (list <nama> untuk membuka isinya)',
    async run(ctx) {
      const { sock, m, reply, prefix } = ctx
      const g = S.group(m.chat)
      const keys = Object.keys(g.items).sort()
      const want = S.norm(rawArgs(ctx))
      if (want && g.items[want]) return S.sendItem(sock, m.chat, g.items[want], m.msg)
      if (!keys.length) return reply(`List grup ini masih kosong.\nTambah dengan ${prefix}addlist <nama> | <isi>`)
      let subject = 'GRUP'
      try { subject = String((await sock.groupMetadata(m.chat)).subject).toUpperCase() } catch {}
      const text = S.fill(S.getTpl(m.chat, 'list'), { group: subject, list: keys.map((k) => `┣⌬ ${k}`).join('\n'), jumlah: keys.length })
      return reply(text)
    }
  },
  templateCmd('list', 'tampilan .list'),
  {
    ...cat,
    name: 'proses',
    alias: ['prs', 'process'],
    desc: 'Mulai proses transaksi: balas pesan buyer lalu .proses [catatan]',
    async run(ctx) {
      if (!canManage(ctx)) return denied(ctx)
      const { sock, m, reply, prefix } = ctx
      const b = await buyerOf(ctx)
      if (!b) return reply(`Balas pesan buyer lalu ketik ${prefix}proses [catatan]\nAlur: ${prefix}proses → kerjakan → ${prefix}done`)
      const g = S.group(m.chat)
      if (g.sessions[b.jid]) return reply(`△ Buyer @${b.num} masih punya transaksi aktif.\nSelesaikan dengan ${prefix}done atau batalkan dengan ${prefix}done batal.`)
      const note = b.rest.join(' ').trim()
      g.sessions[b.jid] = { jid: b.jid, num: b.num, note, by: m.sender, at: Date.now() }
      S.save()
      const text = S.fill(S.getTpl(m.chat, 'proses'), { buyer: '@' + b.num, buyer_number: b.num, pesanan: note })
      return sock.sendMessage(m.chat, { text, mentions: [b.jid] }, { quoted: m.msg })
    }
  },
  templateCmd('proses', 'proses'),
  {
    ...cat,
    name: 'done',
    alias: ['selesai'],
    desc: 'Selesaikan transaksi: balas pesan buyer lalu .done [pesanan|catatan] | .done batal',
    async run(ctx) {
      if (!canManage(ctx)) return denied(ctx)
      const { sock, m, reply, prefix } = ctx
      const g = S.group(m.chat)
      const b = await buyerOf(ctx)
      let ses = b && g.sessions[b.jid]
      if (!ses && !b) ses = Object.values(g.sessions).sort((x, y) => y.at - x.at)[0] // tanpa reply: sesi terbaru
      const jid = ses?.jid || b?.jid
      if (!jid) return reply(`Tidak ada transaksi aktif.\nBalas pesan buyer lalu ketik ${prefix}done, atau mulai dulu dengan ${prefix}proses.`)
      const num = ses?.num || b?.num
      const rest = (b ? b.rest : ctx.args).join(' ').trim()
      if (/^(batal|cancel)$/i.test(rest)) {
        if (!ses) return reply('Buyer itu tidak punya transaksi aktif.')
        delete g.sessions[jid]; S.save()
        return reply(`✓ Transaksi @${num} dibatalkan.`)
      }
      const [pesanan, note] = rest.split('|').map((x) => x.trim())
      const tpl = S.getTpl(m.chat, 'done')
      let text = S.fill(tpl, { buyer: '@' + num, buyer_number: num, pesanan: pesanan || ses?.note || '', note: note || '', durasi: ses ? S.durasi(Date.now() - ses.at) : '-' })
      if ((pesanan || ses?.note) && !/\{pesanan\}/i.test(tpl)) text += `\n\n◈ PESANAN : ${pesanan || ses.note}${note ? `\n◈ CATATAN : ${note}` : ''}`
      delete g.sessions[jid]
      g.stats.done = (g.stats.done || 0) + 1
      S.save()
      return sock.sendMessage(m.chat, { text: text.replace(/\n{3,}/g, '\n\n'), mentions: [jid] }, { quoted: m.msg })
    }
  },
  templateCmd('done', 'done')
]
