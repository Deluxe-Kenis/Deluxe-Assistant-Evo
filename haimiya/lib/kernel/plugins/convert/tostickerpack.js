// cr: JoooTzyh — Modified for Lulli Bot
// konversi ke format haimiya md ESM handler: haimiya md kureza
// plugin: tostickerpack — kumpulkan stiker → ekspor jadi .wastickers pack
// command: .tostickerpack | .tosp | .buatstickerpack

import { createRequire } from 'module'
const require = createRequire(import.meta.url)

// session store — persistent selama runtime bot, isolasi per chat:sender
globalThis.__tostickerpackSessions ||= new Map()
const sessions = globalThis.__tostickerpackSessions

const MAX_STICKERS = 60
const SESSION_TTL  = 10 * 60 * 1000  // 10 menit — sesi stale dihapus otomatis

// --- helper ---

function sessionKey(m) { return `${m.chat}:${m.sender}` }

function cleanStale() {
  const now = Date.now()
  for (const [k, s] of sessions) {
    if (now - s.startedAt > SESSION_TTL) sessions.delete(k)
  }
}

// Download buffer dari message stiker
async function downloadSticker(m) {
  if (m.mtype === 'stickerMessage' && m.download) return m.download()
  if (m.quoted?.mtype === 'stickerMessage' && m.quoted.download) return m.quoted.download()
  return null
}

// Build .wastickers zip: satu file meta.json + stiker-*.webp
// Format yang bisa diimport WhatsApp Sticker Maker / WAStickersApp
async function buildPack(stickers, packname, publisher) {
  const JSZip = (await import('jszip')).default
  const zip   = new JSZip()

  zip.file('meta.json', JSON.stringify({
    name:          packname  || 'Sticker Pack',
    identifier:    `kure_${Date.now()}`,
    publisher:     publisher || 'haimiya md kureza',
    publisher_url: '',
    license_url:   '',
    privacy_policy_url: '',
    files:         stickers.map((_, i) => `stiker-${String(i + 1).padStart(3, '0')}.webp`)
  }, null, 2))

  for (let i = 0; i < stickers.length; i++) {
    zip.file(`stiker-${String(i + 1).padStart(3, '0')}.webp`, stickers[i])
  }

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } })
}

// --- main command handler ---

let handler = async (m, { sock, prefix, command, reply }) => {
  cleanStale()
  const key = sessionKey(m)

  if (sessions.has(key)) {
    return reply(
      `✗ Kamu masih punya sesi tostickerpack yang aktif.\n` +
      `Kirim stiker, ketik *done* untuk selesai, atau *cancel* untuk membatalkan.`
    )
  }

  sessions.set(key, {
    chat:       m.chat,
    sender:     m.sender,
    stickers:   [],
    quoted:     m,
    packname:   'Sticker Pack',
    publisher:  'haimiya md kureza',
    startedAt:  Date.now(),
    processing: false
  })

  return reply(
    `✦ *MODE TOSTICKERPACK AKTIF*\n\n` +
    `Silakan kirim stiker satu per satu.\n` +
    `✓ Setiap stiker langsung disimpan.\n` +
    `✓ Minimal: 1 stiker\n` +
    `✓ Maksimal: ${MAX_STICKERS} stiker\n\n` +
    `Ketik *done* untuk membuat sticker pack.\n` +
    `Ketik *cancel* untuk membatalkan sesi.`
  )
}

// --- before hook: intercept stiker + done/cancel di sesi aktif ---

handler.before = async (m, { sock }) => {
  cleanStale()
  const key = sessionKey(m)
  const ses = sessions.get(key)
  if (!ses) return false

  const body = String(m.text || m.body || '').trim().toLowerCase()

  // cancel
  if (body === 'cancel') {
    sessions.delete(key)
    await m.reply(`✗ Sesi tostickerpack dibatalkan. ${ses.stickers.length} stiker dibuang.`)
    return true
  }

  // done
  if (body === 'done') {
    if (ses.processing) {
      await m.reply('⏳ Sedang memproses, tunggu sebentar...')
      return true
    }
    if (!ses.stickers.length) {
      await m.reply('✗ Belum ada stiker. Kirim minimal 1 stiker dulu.')
      return true
    }

    ses.processing = true
    await m.reply(`⏳ Membuat pack dari ${ses.stickers.length} stiker...`)

    try {
      const zipBuf = await buildPack(ses.stickers, ses.packname, ses.publisher)
      sessions.delete(key)

      await sock.sendMessage(m.chat, {
        document: zipBuf,
        mimetype: 'application/zip',
        fileName: `stickerpack-${Date.now()}.wastickers`,
        caption:
          `✅ *Sticker Pack Selesai!*\n\n` +
          `📦 ${ses.stickers.length} stiker\n` +
          `📌 Buka file .wastickers dengan aplikasi WAStickersApp / Sticker Maker untuk import ke WhatsApp.`
      }, { quoted: ses.quoted })
    } catch (e) {
      ses.processing = false
      console.error('[TOSTICKERPACK]', e)
      await m.reply(`❌ Gagal membuat pack: ${e.message}`)
    }
    return true
  }

  // stiker masuk
  const buf = await downloadSticker(m)
  if (!buf) return false   // bukan stiker, biarkan command lain proses

  if (ses.stickers.length >= MAX_STICKERS) {
    await m.reply(`⚠️ Sudah ${MAX_STICKERS} stiker (batas maksimal). Ketik *done* untuk membuat pack.`)
    return true
  }

  ses.stickers.push(buf)
  await m.react('✅')
  // kirim hitungan hanya setiap 5 stiker supaya tidak spam
  if (ses.stickers.length % 5 === 0) {
    await m.reply(`📦 ${ses.stickers.length}/${MAX_STICKERS} stiker tersimpan. Lanjut kirim atau ketik *done*.`)
  }
  return true
}

handler.command = ['tostickerpack', 'tosp', 'buatstickerpack']
handler.help    = ['tostickerpack']
handler.tags    = ['convert']
handler.exp     = 0

export default handler
