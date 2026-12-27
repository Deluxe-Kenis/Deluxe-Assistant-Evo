// cr: haimiya md saca
// .pinz <kata kunci> [jumlah 1-30] — galeri Pinterest dalam satu kartu Rich HTML (masonry + layar penuh).
// Tombol di kartu hanya menyalin perintah (.pinz / .pinsave) karena kartu tidak bisa memanggil bot.
// Pakai pengirim kartu sendiri (format sama dengan lib/kernel htmlcard), tidak mengubah file lain.
'use strict'
const crypto = require('crypto')
const { buildPinzHtml } = require('../../haimiya/lib/pinzcard')

const UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36'
const API = 'https://theresapis.vercel.app/search/pinterest?q='
const MAX_IMG = 40960        // batas per gambar setelah dikecilkan (byte)
const MAX_TOTAL = 300000     // batas total gambar di dalam kartu (byte)
const busy = new Set()

const isPin = (u) => /^https?:\/\/[^/]*pinimg\.com\//i.test(u)
const sized = (u, s) => String(u).replace(/\/(?:originals|\d+x)\//, '/' + s + '/').replace(/\.(?:png|webp)$/i, '.jpg')
let sharp
try { sharp = require('sharp') } catch { sharp = null }

async function getImg(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Referer: 'https://www.pinterest.com/' }, signal: AbortSignal.timeout(15000) })
  if (!r.ok) return null
  const mime = String(r.headers.get('content-type') || '').split(';')[0]
  if (!mime.startsWith('image/')) return null
  const buf = Buffer.from(await r.arrayBuffer())
  return !buf.length || buf.length > 3145728 ? null : { buf, mime }
}

async function prep(url) {
  try {
    let got = (await getImg(sized(url, '474x'))) || (await getImg(sized(url, '236x'))) || (await getImg(url))
    if (!got) return null
    let { buf, mime } = got
    if (sharp) {
      try { buf = await sharp(buf).resize({ width: 380, withoutEnlargement: true }).jpeg({ quality: 70, mozjpeg: true }).toBuffer(); mime = 'image/jpeg' } catch {}
    }
    if (buf.length > MAX_IMG) {
      const small = await getImg(sized(url, '236x'))
      if (!(small && small.buf.length <= MAX_IMG)) return null
      buf = small.buf; mime = small.mime
    }
    return { url, mime, b64: buf.toString('base64') }
  } catch { return null }
}

async function search(q) {
  const r = await fetch(API + encodeURIComponent(q), { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) })
  if (!r.ok) throw new Error('HTTP ' + r.status)
  const j = await r.json()
  const out = []
  for (const it of (j && Array.isArray(j.result) ? j.result : [])) {
    const u = it && (it.directLink || it.link)
    if (typeof u === 'string' && isPin(u) && !out.includes(u)) out.push(u)
  }
  return out
}

async function pool(list, n, fn) {
  const res = new Array(list.length)
  let i = 0
  await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => {
    while (i < list.length) { const k = i++; res[k] = await fn(list[k]) }
  }))
  return res
}

function richPayload(html, title, msg, from) {
  const q = msg && msg.key && msg.message
    ? { stanzaId: msg.key.id, participant: msg.key.participant || msg.key.remoteJid, remoteJid: from, quotedMessage: msg.message }
    : {}
  const data = JSON.stringify({
    response_id: crypto.randomUUID(),
    sections: [{ view_model: { primitive: { __typename: 'GenAIaeacdsnwHtmlPrimitive', payload: html, trusted_sources: [] }, __typename: 'GenAISingleLayoutViewModel' } }]
  })
  return {
    messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2, botMetadata: { capabilityMetadata: { capabilities: [34, 58, 29, 1, 67, 60, 55, 8] } } },
    botForwardedMessage: { message: { richResponseMessage: {
      messageType: 1,
      submessages: [{ messageType: 2, messageText: title }],
      unifiedResponse: { data: Buffer.from(data).toString('base64') },
      contextInfo: { forwardingScore: 1, isForwarded: true, forwardedAiBotMessageInfo: { botJid: '867051314767696@bot' }, forwardOrigin: 4, ...q }
    } } }
  }
}

module.exports = {
  name: 'pinz',
  command: ['pinz'],
  category: 'search',
  emoji: '📌',
  desc: 'Galeri Pinterest dalam kartu Rich HTML (tambah -img untuk gambar biasa)',
  usage: 'pinz <kata kunci> [jumlah 1-30] [-img]  — contoh: pinz hutao | pinz wallpaper pc 30 | pinz hutao -img',
  selfReact: true,
  run: async (ctx) => {
    const { sock, msg, from, prefix } = ctx
    const reply = (t) => (typeof ctx.reply === 'function' ? ctx.reply(t) : sock.sendMessage(from, { text: t }, { quoted: msg }))
    const react = (e) => (typeof ctx.react === 'function' ? ctx.react(e) : sock.sendMessage(from, { react: { text: e, key: msg.key } }).catch(() => {}))
    let q = String(ctx.text || '').trim()
    // default = kartu Rich HTML (lewat lib/richsend); -img = kirim gambar biasa
    let cardMode = !/(^|\s)-img(\s|$)/i.test(q)
    q = q.replace(/(^|\s)-(img|card)(\s|$)/gi, ' ').trim()
    if (!q) return reply(`Contoh:\n${prefix || '.'}pinz hutao\n${prefix || '.'}pinz wallpaper pc 30\n${prefix || '.'}pinz hutao -img  (gambar biasa)`)
    let want = cardMode ? 12 : 6
    const m = q.match(/^(.*\S)\s+(\d{1,2})$/)
    if (m && parseInt(m[2], 10) > 1) { want = Math.min(parseInt(m[2], 10), cardMode ? 30 : 15); q = m[1] }
    q = q.slice(0, 100)
    if (busy.has(q)) return reply('✦ Masih ada pencarian pinz yang berjalan.')
    busy.add(q)
    try {
      await react('🕒')
      const links = await search(q)
      if (!links.length) return reply('✗ Tidak ada gambar ditemukan dari Pinterest.')
      if (!cardMode) {
        // mode biasa: unduh gambar lalu kirim satu per satu (caption hanya di gambar pertama)
        const picks = [...links].sort(() => Math.random() - 0.5).slice(0, want + 6)
        const imgs = []
        await pool(picks, 5, async (u) => {
          if (imgs.length >= want) return
          const g = (await getImg(sized(u, '736x')).catch(() => null)) || (await getImg(sized(u, '474x')).catch(() => null)) || (await getImg(u).catch(() => null))
          if (g && imgs.length < want) imgs.push({ ...g, u })
        })
        if (!imgs.length) return reply('✗ Gagal memuat gambar dari Pinterest.')
        for (const [i, g] of imgs.entries()) {
          await sock.sendMessage(from, { image: g.buf, ...(i === 0 ? { caption: `📌 *Pinterest:* ${q}\n${imgs.length} gambar` } : {}) }, { quoted: msg })
        }
        await react('📌')
        return
      }
      const pick = [...links].sort(() => Math.random() - 0.5).slice(0, want + 10)
      const got = await pool(pick, 6, prep)
      const items = []
      let total = 0
      for (const g of got) {
        if (!g || items.length >= want) continue
        const size = g.b64.length * 0.75
        if (total + size > MAX_TOTAL) break
        items.push(g); total += size
      }
      if (!items.length) return reply('✗ Gagal memuat gambar dari Pinterest.')
      const html = buildPinzHtml(q, items, prefix || '.')
      try {
        await require('../../haimiya/lib/richsend').sendHtmlAIRich(sock, from, html, { label: 'Pinterest: ' + q, quoted: msg })
      } catch (err) {
        console.error('[PINZ] kartu gagal, kirim gambar biasa:', err.message)
        for (const [i, g] of items.slice(0, 6).entries()) {
          await sock.sendMessage(from, { image: Buffer.from(g.b64, 'base64'), ...(i === 0 ? { caption: `📌 *Pinterest:* ${q}` } : {}) }, { quoted: msg })
        }
      }
      await react('📌')
    } catch (e) {
      console.error('[PINZ]', e)
      await reply('✗ Gagal: ' + e.message + (cardMode ? '\nKartu Rich butuh WhatsApp versi terbaru.' : ''))
    } finally { busy.delete(q) }
  }
}
