// Sticker pack (port dari kategori sticker Haimiya MD, ditulis ulang mandiri untuk Haimiya MD)
//   .stickerly <kata kunci>   cari pack di Sticker.ly -> daftar; lalu .stickerly <nomor 1-10> untuk kirim (alias .stly)
//   .telestick <link t.me/addstickers/...>   pindahkan pack Telegram ke WhatsApp (butuh global.telegramToken / env TELEGRAM_BOT_TOKEN)
//   .pinpack <kata kunci>     gambar Pinterest -> sticker pack
// Pengiriman: 1 sticker pack native (`stickerPack`); kalau Baileys tidak mendukung, stiker dikirim satu-satu.
import axios from 'axios'
import sharp from 'sharp'
import crypto from 'crypto'
import st from '../../lib/basic/sticker.js'

const MAX_PACK = 20
const STLY = 'https://api.sticker.ly/v4'
const STLY_HEAD = { 'user-agent': 'androidapp.stickerly/3.17.0', 'content-type': 'application/json' }
const UA = { 'User-Agent': 'Mozilla/5.0' }
const sessions = new Map() // sender -> { packs, at }
const busy = new Set()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const dl = async (url, headers = UA) => Buffer.from((await axios.get(url, { responseType: 'arraybuffer', timeout: 30000, headers })).data)
const toWebp = (buf) => sharp(buf, { animated: true }).resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 80 }).toBuffer()
const isWebp = (b) => b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP'

async function sendPack(sock, m, stickers, meta) {
  const opts = { quoted: m.msg }
  try {
    await sock.sendMessage(m.chat, {
      stickerPack: {
        packId: crypto.randomUUID(), name: meta.name, publisher: meta.author, description: meta.description,
        cover: stickers[0], stickers: stickers.map((data) => ({ data, emojis: ['😀'] }))
      }
    }, opts)
    return 'sticker pack'
  } catch (e) {
    console.warn('[stickerpack] stickerPack tidak didukung, kirim satu-satu:', e.message)
  }
  for (const data of stickers) {
    await sock.sendMessage(m.chat, { sticker: await st.setExif(data, meta.name, meta.author) }, opts)
    await sleep(700)
  }
  return `${stickers.length} stiker terpisah`
}

const authorOf = (config) => (config?.get && config.get('author')) || global.ownerName || 'Haimiya MD'

async function stickerly({ sock, m, args, prefix, reply, config }) {
  const first = (args[0] || '').trim()
  // pilih nomor dari hasil pencarian terakhir
  if (/^(10|[1-9])$/.test(first) && args.length === 1) {
    const s = sessions.get(m.sender)
    if (!s || Date.now() - s.at > 10 * 60 * 1000) return reply(`Cari dulu: ${prefix}stickerly <kata kunci>`)
    const pack = s.packs[Number(first) - 1]
    if (!pack) return reply('Nomor tidak valid.')
    if (busy.has(m.chat)) return reply('Masih ada proses pack di chat ini, tunggu dulu.')
    busy.add(m.chat)
    try {
      await reply(`Mengambil *${pack.name}*...`)
      const id = (pack.shareUrl || '').match(/\/s\/([^/?#]+)/)?.[1]
      if (!id) return reply('Link pack tidak valid.')
      const { data } = await axios.get(`${STLY}/stickerPack/${id}?needRelation=true`, { headers: STLY_HEAD, timeout: 20000 })
      const prefixUrl = data?.result?.resourceUrlPrefix
      const list = (data?.result?.stickers || []).slice(0, 30)
      if (!list.length) return reply('Pack kosong.')
      const bufs = []
      for (const it of list) {
        try { const b = await dl(prefixUrl + it.fileName); bufs.push(isWebp(b) ? b : await toWebp(b)); await sleep(300) } catch {}
      }
      if (!bufs.length) return reply('Gagal mengunduh stiker pack.')
      const how = await sendPack(sock, m, bufs, { name: pack.name, author: authorOf(config), description: `Sticker.ly: ${pack.name}` })
      if (how !== 'sticker pack') await reply(`Terkirim sebagai ${how}.`)
    } catch (e) { return reply(`Gagal mengambil pack: ${e.message}`) } finally { busy.delete(m.chat) }
    return
  }

  const q = args.join(' ').trim()
  if (!q) return reply(`Contoh: ${prefix}stickerly blue archive\nLalu pilih: ${prefix}stickerly 1`)
  try {
    const { data } = await axios.post(`${STLY}/stickerPack/smartSearch`, {
      keyword: q, enabledKeywordSearch: true,
      filter: { extendSearchResult: false, sortBy: 'RECOMMENDED', languages: ['ALL'], minStickerCount: 5, searchBy: 'ALL', stickerType: 'ALL' }
    }, { headers: STLY_HEAD, timeout: 20000 })
    const packs = (data?.result?.stickerPacks || []).slice(0, 10)
    if (!packs.length) return reply('Tidak ada pack ditemukan.')
    sessions.set(m.sender, { packs, at: Date.now() })
    const rows = packs.map((p, i) => `${i + 1}. ${p.name} (${p.resourceFiles?.length || '?'} stiker)`).join('\n')
    return reply(`*Sticker.ly: ${q}*\n\n${rows}\n\nKirim: ${prefix}stickerly <nomor 1-10>`)
  } catch (e) { return reply(`Gagal mencari pack: ${e.message}`) }
}

async function telestick({ sock, m, args, prefix, reply, config }) {
  const match = String(args[0] || '').match(/^https:\/\/t\.me\/addstickers\/([^/?#\s]+)/i)
  if (!match) return reply(`Contoh: ${prefix}telestick https://t.me/addstickers/AnimeSticker`)
  const token = String(global.telegramToken || process.env.TELEGRAM_BOT_TOKEN || '').trim()
  if (!token) return reply('Token bot Telegram belum diisi (global.telegramToken di settings.js atau env TELEGRAM_BOT_TOKEN).')
  if (busy.has(m.chat)) return reply('Masih ada proses pack di chat ini, tunggu dulu.')
  busy.add(m.chat)
  try {
    const base = `https://api.telegram.org/bot${token}`
    const { data } = await axios.get(`${base}/getStickerSet`, { params: { name: match[1] }, timeout: 20000 })
    const set = data?.result
    if (!set?.stickers?.length) return reply('Pack Telegram tidak ditemukan.')
    await reply(`Memindahkan *${set.title}* (${Math.min(set.stickers.length, MAX_PACK)} stiker)...`)
    const bufs = []
    for (const s of set.stickers.slice(0, MAX_PACK)) {
      try {
        if (s.is_video && !s.thumbnail) continue
        const { data: f } = await axios.get(`${base}/getFile`, { params: { file_id: s.file_id }, timeout: 15000 })
        const p = f?.result?.file_path
        if (!p) continue
        const buf = await dl(`https://api.telegram.org/file/bot${token}/${p}`)
        // .tgs (animasi Lottie) tidak bisa dikonversi -> pakai thumbnail statis kalau ada
        if (/\.tgs$/i.test(p)) {
          if (!s.thumbnail?.file_id) continue
          const { data: t } = await axios.get(`${base}/getFile`, { params: { file_id: s.thumbnail.file_id }, timeout: 15000 })
          if (!t?.result?.file_path) continue
          bufs.push(await toWebp(await dl(`https://api.telegram.org/file/bot${token}/${t.result.file_path}`)))
        } else bufs.push(isWebp(buf) ? buf : await toWebp(buf))
        await sleep(300)
      } catch {}
    }
    if (!bufs.length) return reply('Tidak ada stiker yang berhasil diunduh.')
    const how = await sendPack(sock, m, bufs, { name: set.title || 'Telegram Sticker', author: authorOf(config), description: `Telegram sticker pack: ${set.title}` })
    return reply(`Selesai: ${bufs.length} stiker (${how}).`)
  } catch (e) {
    const msg = e?.response?.data?.description || e.message
    return reply(`Gagal mengambil pack Telegram: ${msg}`)
  } finally { busy.delete(m.chat) }
}

async function pinpack({ sock, m, args, prefix, reply, config }) {
  const q = args.join(' ').trim()
  if (!q) return reply(`Contoh: ${prefix}pinpack anime cat`)
  if (busy.has(m.chat)) return reply('Masih ada proses pack di chat ini, tunggu dulu.')
  busy.add(m.chat)
  try {
    const { data } = await axios.get('https://api.siputzx.my.id/api/s/pinterest', { params: { query: q }, timeout: 30000 })
    const items = (data?.data || []).filter((x) => x?.image_url).slice(0, MAX_PACK)
    if (!items.length) return reply(`Tidak ada hasil untuk: ${q}`)
    await reply(`Mengunduh ${items.length} gambar Pinterest, lalu dijadikan sticker pack...`)
    const bufs = []
    for (const it of items) { try { bufs.push(await toWebp(await dl(it.image_url))); await sleep(500) } catch {} }
    if (!bufs.length) return reply('Gagal mengunduh gambar.')
    const how = await sendPack(sock, m, bufs, { name: `Pinterest: ${q}`.slice(0, 40), author: authorOf(config), description: `Sticker pack dari Pinterest: ${q}` })
    if (how !== 'sticker pack') await reply(`Terkirim sebagai ${how}.`)
  } catch (e) { return reply(`Gagal membuat pinpack: ${e.message}`) } finally { busy.delete(m.chat) }
}

export default {
  platform: 'whatsapp',
  name: 'stickerpack',
  command: ['stickerly', 'stly', 'telestick', 'tgsticker', 'pinpack'],
  multi: true,
  hidden: ['stly', 'tgsticker'],
  category: 'maker',
  desc: 'Sticker pack (Sticker.ly / Telegram / Pinterest)',
  descs: {
    stickerly: 'Cari & kirim pack Sticker.ly (.stickerly kata, lalu .stickerly 1)',
    telestick: 'Pindahkan pack Telegram ke WhatsApp (.telestick link t.me/addstickers/...)',
    pinpack: 'Gambar Pinterest jadi sticker pack (.pinpack kata)'
  },
  async run(ctx) {
    const c = String(ctx.command).toLowerCase()
    if (c === 'stickerly' || c === 'stly') return stickerly(ctx)
    if (c === 'telestick' || c === 'tgsticker') return telestick(ctx)
    return pinpack(ctx)
  }
}
