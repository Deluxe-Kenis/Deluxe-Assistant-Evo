// Alight Motion native renderer — KUREZA BOT
// Setup: npm install https://am.zervida.my.id/downloads/am-render.tgz --allow-remote=root
// Then: npx am-render setup && npx am-render doctor
import fs from 'fs'
import core from '../../lib/amrender.js'
import { renderWeb, validShareUrl } from '../../lib/amweb.js'

const SESSION_TIMEOUT = 10 * 60 * 1000
global.amRenderSessions = global.amRenderSessions || new Map()

function senderKey(m) {
  return `${m.chat || ''}_${m.sender || m.key?.participant || ''}`
}
function clearSession(key) {
  const s = global.amRenderSessions.get(key)
  if (s?.timeout) clearTimeout(s.timeout)
  global.amRenderSessions.delete(key)
}
function refreshTimeout(key) {
  const s = global.amRenderSessions.get(key)
  if (!s) return
  if (s.timeout) clearTimeout(s.timeout)
  s.timeout = setTimeout(() => clearSession(key), SESSION_TIMEOUT)
}
async function getImage(m, sock) {
  if (m.quoted?.type === 'imageMessage' && typeof m.quoted.download === 'function') {
    const b = await m.quoted.download()
    return b ? Buffer.from(b) : null
  }
  if (m.isImage && typeof m.download === 'function') {
    const b = await m.download()
    return b ? Buffer.from(b) : null
  }
  return null
}
async function sendVideo(sock, m, buffer, caption) {
  return sock.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4', caption }, { quoted: m.msg })
}
function formatCaption(title, duration, resolution, url) {
  return [
    '╭┈┈⬡「 VIDEO ALIGHT MOTION 」',
    `┃ ✧ Preset   : ${title || 'Preset 5Mb'}`,
    `┃ ✧ Durasi   : ${Math.round(duration || 0)} detik`,
    `┃ ✧ Resolusi : ${resolution}`,
    url ? `┃ ✧ Link     : ${url}` : null,
    '╰┈┈┈┈┈┈┈┈⬡'
  ].filter(Boolean).join('\n')
}
async function finishRender(ctx, session, key) {
  const { sock, m, reply } = ctx
  await reply('⏳ Semua gambar sudah diterima. Preset sedang dirender di server, mohon tunggu...')
  try {
    const media = []
    for (const group of session.groups) {
      const data = `data:${core.mimeOf(group.imageBuffer)};base64,${group.imageBuffer.toString('base64')}`
      for (const slot of group.slots) media.push({ slotId: slot.id, data })
    }
    const result = await core.renderVideo({
      url: session.presetUrl, projectIndex: session.projectIndex,
      targetHeight: session.targetHeight, media
    })
    if (!result?.videoBuffer?.length) throw new Error('Hasil render kosong.')
    const link = await core.uploadTmp(result.videoBuffer)
    const caption = formatCaption(session.title, result.durationSec, session.displayRes, link)
    try {
      await sendVideo(sock, m, result.videoBuffer, caption)
    } catch (e) {
      if (!link) throw e
      await reply(`${caption}\n\nVideo gagal dikirim langsung. Silakan unduh melalui tautan di atas.`)
    }
  } finally {
    clearSession(key)
  }
}

export default {
  name: 'amrender',
  alias: ['renderam', 'amzervida', 'am5mb'],
  category: 'generator',
  desc: 'Render preset Alight Motion 5MB secara native (sesi gambar satu-satu). Sekali-jalan dengan audio/fps/quality: .jjam',
  platform: 'whatsapp',
  hasSession(m) {
    return global.amRenderSessions.has(senderKey(m))
  },
  async run(ctx) {
    const { sock, m, text = '', prefix = '.', command = 'amrender', reply } = ctx
    const key = senderKey(m)
    const argsText = String(text || '').trim()
    const session = global.amRenderSessions.get(key)
    if (/^(batal|cancel)$/i.test(argsText)) {
      if (!session) return reply('Tidak ada sesi render yang sedang berjalan.')
      clearSession(key)
      return reply('Sesi render Alight Motion berhasil dibatalkan.')
    }

    const hasImage = !!m.isImage || m.quoted?.type === 'imageMessage'
    if (session && hasImage) {
      refreshTimeout(key)
      let buffer
      try { buffer = await getImage(m, sock) } catch (e) {
        return reply(`Gagal mengunduh gambar: ${e.message}`)
      }
      if (!core.imageBuffer(buffer)) return reply('File tidak valid. Kirim gambar JPG, PNG, WEBP, atau GIF.')
      const group = session.groups[session.currentStep]
      if (!group) { clearSession(key); return reply('Sesi render tidak valid. Silakan mulai ulang.') }
      group.imageBuffer = buffer
      session.currentStep++
      if (session.currentStep < session.groups.length) {
        const next = session.groups[session.currentStep]
        return reply(
          `╭┈┈⬡「 SESI RENDER 」\n` +
          `┃ ✧ Gambar masuk : ${group.index} tersimpan\n` +
          `┃ ✧ Selanjutnya : ${next.index}/${session.groups.length}\n` +
          `┃ ✧ Target      : ${next.name}\n` +
          `┃ ✧ Total layer : ${next.slots.length}\n` +
          `╰┈┈┈┈┈┈┈┈⬡\n\nKirim gambar ${next.index}. Ketik ${prefix}amrender batal untuk membatalkan.`
        )
      }
      return finishRender(ctx, session, key)
    }

    const url = argsText.match(/https?:\/\/[^\s]+/i)?.[0]
    if (!url) {
      if (session) {
        const next = session.groups[session.currentStep]
        return reply(`Sesi render aktif. Menunggu gambar ${next.index}/${session.groups.length} untuk target "${next.name}".\nKirim gambar atau ketik ${prefix}amrender batal.`)
      }
      return reply(
        `╭┈┈⬡「 PANDUAN AMRENDER 」\n` +
        `┃ ✧ Perintah : ${prefix}${command} <link preset> [project] [resolusi]\n` +
        `┃ ✧ Batal    : ${prefix}${command} batal\n` +
        `┃ ✧ Contoh   : ${prefix}${command} https://alight.link/xxxx 1 320p\n` +
        `╰┈┈┈┈┈┈┈┈⬡\n\nResolusi: 270p, 320p, 360p, 480p, 540p, 720p. Default 320p. Bot akan meminta gambar satu per satu sesuai slot preset.\nMau satu baris langsung + audio/fps/quality? Pakai ${prefix}jjam.`
      )
    }

    const extra = argsText.replace(url, '').trim()
    const res = core.parseResolution(extra)
    const projectArg = extra.replace(/\b(270|320|360|480|540|720)p?\b/i, '').match(/\b\d+\b/)
    const projectIndex = projectArg ? Number(projectArg[0]) : 1
    if (projectIndex < 1 || !Number.isInteger(projectIndex)) return reply('Nomor project harus berupa angka mulai dari 1.')
    clearSession(key)
    await reply(`⏳ Memuat preset Alight Motion (${res.display}) dan memeriksa slot media...`)
    try {
      const info = await core.inspectPreset(url, projectIndex)
      const replaceable = info.slots.filter(s => s && s.isReplaceable !== false)
      const imageSlots = replaceable.filter(s => s.type === 'image' || /\.(jpe?g|png|webp)$/i.test(s.name || ''))
      const targets = imageSlots.length ? imageSlots : replaceable
      const projects = info.projects || []
      const activeProject = projects.find(p => p.selected) || projects[projectIndex - 1] || projects[0]
      const title = core.cleanTitle(activeProject?.title || info.state?.title)

      if (!targets.length) {
        await reply('Preset tidak memiliki slot gambar. Langsung merender video...')
        const result = await core.renderVideo({ url, projectIndex, targetHeight: res.targetHeight, media: [] })
        if (!result?.videoBuffer?.length) throw new Error('Hasil render kosong.')
        const link = await core.uploadTmp(result.videoBuffer)
        const caption = formatCaption(title, result.durationSec, res.display, link)
        try { return await sendVideo(sock, m, result.videoBuffer, caption) }
        catch (e) {
          if (!link) throw e
          return reply(`${caption}\n\nVideo gagal dikirim langsung. Silakan unduh melalui tautan di atas.`)
        }
      }

      const groups = core.groupSlots(targets)
      const nextSession = {
        presetUrl: url, projectIndex, title, displayRes: res.display,
        targetHeight: res.targetHeight, groups, currentStep: 0,
        timeout: setTimeout(() => clearSession(key), SESSION_TIMEOUT)
      }
      global.amRenderSessions.set(key, nextSession)
      const first = groups[0]
      return reply(
        `╭┈┈⬡「 SESI RENDER ALIGHT MOTION 」\n` +
        `┃ ✧ Preset      : ${title}\n` +
        `┃ ✧ Project     : ${projectIndex}${projects.length ? `/${projects.length}` : ''}\n` +
        `┃ ✧ Resolusi    : ${res.display}\n` +
        `┃ ✧ Total gambar: ${groups.length}\n` +
        `┃ ✧ Target      : ${first.name}\n` +
        `┃ ✧ Total layer : ${first.slots.length}\n` +
        `┃ ✧ Status      : menunggu gambar 1\n` +
        `╰┈┈┈┈┈┈┈┈⬡\n\nKirim gambar 1. Kirim sebagai foto (bukan dokumen). Ketik ${prefix}amrender batal untuk membatalkan.`
      )
    } catch (e) {
      clearSession(key)
      console.error('[amrender]', e?.stack || e)
      // libEGL/GLES tidak ada di server: otomatis pindah ke runtime web
      if (/libEGL|libGLES|libGLdispatch|OpenGL ES|Native GLES/i.test(e.message) && validShareUrl(url)) {
        await reply('⚠️ Renderer native tidak tersedia. Pindah ke runtime web (gambar bawaan preset, tanpa ganti foto)...')
        try {
          const video = await renderWeb(url, { resolution: res.targetHeight })
          return await sendVideo(sock, m, video, `✅ Render web selesai (${res.display})`)
        } catch (err) {
          return reply(`Render web juga gagal: ${err.message.slice(0, 500)}`)
        }
      }
      return reply(`Gagal memulai AMRender: ${e.message}`)
    }
  }
}
