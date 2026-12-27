// cr: haimiya md saca
// premium/jjam — render preset Alight Motion (AM Zervida) jadi video MP4 lewat Playwright/Chromium.
// Dipindah dari Haimiya AI (case "jjam") ke format plugin Haimiya MD.
const fs = require('fs')
const os = require('os')
const path = require('path')

const AM_PLAYER = 'https://am.zervida.my.id/runtime/preset.html'
const LIMIT_COST = 1
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const slice = (s, n = 50) => (s.length > n ? s.slice(0, n) + '...' : s)

const LAUNCH_ARGS = ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--mute-audio']

let busy = false

const isPremium = (sender) => {
  try { return !!require('../../haimiya/lib/adapter/owner.js').isPremium(sender) } catch { return false }
}

function helpText(prefix) {
  return `🎬 *JJAM — Auto AM Preset*
Engine : AM Zervida (window.AM)
Player : ${AM_PLAYER.replace(/^https?:\/\//, '')}

*Pemakaian*
➥ ${prefix}jjam check <preset>
➥ ${prefix}jjam <preset>|<project>|<media>|<audio>|<res>|<fps>|<quality>

*Parameter*
➥ preset  : link alight.link / Drive / .xml
➥ project : nama project (kosong atau "-" = default)
➥ media   : URL gambar/video, pisah koma (atau reply media)
➥ audio   : TikTok / Drive / mp3 / base64
➥ res     : 360 / 540 / 720 / 1080
➥ fps     : 30 / 60
➥ quality : low / medium / high`
}

async function launch(engine) {
  return engine.chromium.launch({ headless: true, args: LAUNCH_ARGS })
}

async function openPlayer(browser) {
  const page = await browser.newPage()
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(AM_PLAYER, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForFunction(() => window.AM && typeof window.AM.loadPreset === 'function', null, { timeout: 30000 })
  await page.evaluate(() => { try { window.AM.stopDefaultLoad() } catch (e) {} })
  return page
}

async function check(ctx, engine, presetUrl) {
  const { sock, from, msg, reply, prefix } = ctx
  await sock.sendMessage(from, { react: { text: '🔎', key: msg.key } }).catch(() => {})
  const wait = await reply('🔎 Memuat preset...')
  const edit = async (text) => {
    try { await sock.sendMessage(from, { text, edit: wait.key }) } catch { await reply(text) }
  }

  let browser = null
  try {
    browser = await launch(engine)
    const page = await openPlayer(browser)
    await page.evaluate(async (url) => { await window.AM.loadPreset(url) }, presetUrl)
    await sleep(2500)

    const slots = await page.evaluate(() => window.AM.getMediaSlots() || [])
    const projects = await page.evaluate(() => {
      try { return (window.AM.getAvailableProjects && window.AM.getAvailableProjects()) || [] } catch (e) { return [] }
    })
    const active = (projects.find((p) => p.selected) || {}).name || (projects[0] && projects[0].name) || '-'

    let t = `🎬 *JJAM — Info Preset*\n➥ Status : ✅ preset dimuat\n➥ Total slot : ${slots.length}\n➥ Total project : ${projects.length || 1}\n➥ Project aktif : ${active}\n`
    if (projects.length > 1) {
      t += `\n*Daftar project*\n`
      projects.forEach((p) => { t += `➥ ${p.selected ? '✅' : '•'} ${p.name}${p.title ? ` (${p.title})` : ''}\n` })
    }
    if (slots.length) {
      t += `\n*Daftar slot media*\n`
      slots.forEach((s, i) => {
        const idx = s.index !== undefined && s.index !== null ? s.index : i
        t += `➥ [${idx}] ${s.name || s.id}\n     tipe : ${s.type} | bisa diganti : ${s.isReplaceable ? '✅' : '❌'}\n`
      })
    } else {
      t += `\n⚠️ Tidak ada slot media\n`
    }
    const hint = projects.length > 1 ? (projects[1] && projects[1].name) || '-' : '-'
    t += `\n*Cara render*\n➥ ${prefix}jjam ${presetUrl}|${hint}|url_gambar|url_audio|720`
    await edit(t)
    await sock.sendMessage(from, { react: { text: '✅', key: msg.key } }).catch(() => {})
  } catch (err) {
    console.log('[JJAM CHECK]', err.message)
    await sock.sendMessage(from, { react: { text: '❌', key: msg.key } }).catch(() => {})
    await edit(`❌ JJAM error: ${err.message}`)
  } finally {
    if (browser) try { await browser.close() } catch (e) {}
  }
}

async function render(ctx, engine, o) {
  const { sock, from, msg, reply, sender, isOwner } = ctx
  const { presetUrl, projectName, media, audioUrl, resolution, fps, quality } = o

  await sock.sendMessage(from, { react: { text: '🎬', key: msg.key } }).catch(() => {})
  const wait = await reply(`🎬 *JJAM — Proses*\n➥ Status : 🚀 menyiapkan engine...\n➥ Preset : ${slice(presetUrl)}\n➥ Media : ${media.length} input\n➥ Res : ${resolution}p @ ${fps}fps`)
  const status = async (text) => { try { await sock.sendMessage(from, { text, edit: wait.key }) } catch (e) {} }

  let browser = null
  let timer = null
  try {
    await status(`🎬 *JJAM — Proses*\n➥ Status : 🌐 membuka player AM...`)
    browser = await launch(engine)
    const page = await browser.newPage()
    await page.setViewportSize({ width: 1280, height: 720 })

    let lastProgress = 0
    await page.exposeFunction('__jjamProgress', (p) => {
      if (p && p.progressPct !== undefined && p.progressPct !== null) lastProgress = p.progressPct
    })
    await page.goto(AM_PLAYER, { waitUntil: 'domcontentloaded', timeout: 60000 })
    await page.waitForFunction(() => window.AM && typeof window.AM.loadPreset === 'function', null, { timeout: 30000 })
    await page.evaluate(() => {
      try { if (window.AM.onLog) window.AM.onLog((m) => console.log('[AM-LOG]', m)) } catch (e) {}
      try { window.AM.stopDefaultLoad() } catch (e) {}
    })

    await status(`🎬 *JJAM — Proses*\n➥ Status : 📥 memuat preset...\n➥ Project : ${projectName || 'default'}`)
    if (projectName) await page.evaluate(async (a) => { await window.AM.loadPreset(a.url, a.pn) }, { url: presetUrl, pn: projectName })
    else await page.evaluate(async (url) => { await window.AM.loadPreset(url) }, presetUrl)
    await sleep(2500)

    const slots = await page.evaluate(() => window.AM.getMediaSlots() || [])
    const maxApply = Math.min(media.length, slots.length)
    let applied = 0
    for (let i = 0; i < maxApply; i++) {
      try {
        const target = slots[i].id || slots[i].index || i
        await page.evaluate(async (a) => { await window.AM.applyMedia(a.slotId, a.m) }, { slotId: target, m: media[i] })
        applied++
        await sleep(700)
        await status(`🎬 *JJAM — Proses*\n➥ Status : 🎨 apply media...\n➥ Media : ${applied}/${maxApply}`)
      } catch (e) {
        console.log(`[JJAM] applyMedia slot ${i}:`, e.message)
      }
    }

    if (audioUrl) {
      await status(`🎬 *JJAM — Proses*\n➥ Status : 🎵 memasang audio...\n➥ Audio : ${slice(audioUrl)}`)
      try {
        await page.evaluate(async (url) => { await window.AM.setAudio(url) }, audioUrl)
        await sleep(1500)
      } catch (e) {
        console.log('[JJAM] setAudio:', e.message)
      }
    }

    await status(`🎬 *JJAM — Proses*\n➥ Status : 🎬 rendering video...\n➥ Res : ${resolution}p @ ${fps}fps\n➥ Progress : 0%`)
    let shown = -1
    timer = setInterval(() => {
      if (lastProgress > 0 && lastProgress !== shown) {
        shown = lastProgress
        status(`🎬 *JJAM — Proses*\n➥ Status : 🎬 rendering video...\n➥ Res : ${resolution}p @ ${fps}fps\n➥ Progress : ${lastProgress}%`)
      }
    }, 5000)

    const result = await page.evaluate(async (opts) => {
      return await window.AM.renderVideo({
        resolution: opts.resolution,
        fps: opts.fps,
        quality: opts.quality,
        onProgress: (p) => {
          if (window.__jjamProgress) window.__jjamProgress({ progressPct: p.progressPct, currentFrame: p.currentFrame, totalFrames: p.totalFrames })
        }
      })
    }, { resolution, fps, quality })
    clearInterval(timer)
    timer = null

    if (!result || !result.base64) throw new Error('Render gagal: hasil kosong')
    const b64 = result.base64.indexOf(',') !== -1 ? result.base64.split(',')[1] : result.base64
    const video = Buffer.from(b64, 'base64')
    if (video.length < 1000) throw new Error('Video terlalu kecil')

    try { require('../../haimiya/lib/limit.js').spend(sender, LIMIT_COST, isOwner) } catch (e) {}

    await sock.sendMessage(from, {
      video,
      mimetype: 'video/mp4',
      caption: `🎬 *JJAM — Selesai*
➥ Project : ${projectName || 'default'}
➥ Res : ${resolution}p @ ${fps}fps (${quality})
➥ Durasi : ${result.durationSec || '-'}s
➥ Ukuran : ${(video.length / 1024 / 1024).toFixed(2)} MB
➥ Slot terisi : ${applied}/${slots.length}
➥ Audio : ${audioUrl ? 'custom' : 'default preset'}`
    }, { quoted: msg })
    await sock.sendMessage(from, { react: { text: '✅', key: msg.key } }).catch(() => {})
  } catch (err) {
    console.log('[JJAM RENDER]', err.message)
    await sock.sendMessage(from, { react: { text: '❌', key: msg.key } }).catch(() => {})
    let e = err.message || 'unknown error'
    if (/timeout/i.test(e)) e = '⏱️ Timeout — preset terlalu besar'
    else if (/net::ERR|ENOTFOUND|ECONNREFUSED/i.test(e)) e = '🌐 Gagal konek ke server preset'
    else if (/Executable doesn't exist|browserType\.launch/i.test(e)) e = '⚙️ Jalankan: npx playwright install chromium'
    else if (/ENOSPC|no space/i.test(e)) e = '💾 Disk penuh — bersihkan dulu'
    await status(`❌ JJAM error\n➥ Pesan : ${e}`)
  } finally {
    if (timer) clearInterval(timer)
    if (browser) try { await browser.close() } catch (e) {}
  }
}

module.exports = {
  name: 'jjam',
  command: ['jjam'],
  category: 'premium',
  desc: 'Render preset Alight Motion jadi video (AM Zervida)',
  usage: '<preset>|<project>|<media>|<audio>|<res>|<fps>|<quality>',
  run: async (ctx) => {
    const { sock, msg, from, sender, isOwner, prefix, reply } = ctx
    const input = String(ctx.text || '').trim()

    if (!isOwner && !isPremium(sender)) return reply(`🔒 JJAM khusus user premium.\nUpgrade: ${prefix}buyprem`)

    let engine
    try {
      engine = require('playwright')
    } catch (e) {
      return reply('❌ Modul playwright belum terinstall.\nOwner: npm i playwright && npx playwright install chromium')
    }

    if (!input || /^(help|menu|\?)$/i.test(input)) return reply(helpText(prefix))

    const lack = require('../../haimiya/lib/limit.js').lack(sender, LIMIT_COST, isOwner)
    if (lack) return reply(lack)

    if (busy) return reply('⏳ Server sedang render video lain. Coba lagi sebentar~')

    if (/^check\s+/i.test(input)) {
      const url = input.replace(/^check\s+/i, '').trim()
      if (!/^https?:\/\//i.test(url)) return reply('❌ Preset URL tidak valid')
      busy = true
      try { await check(ctx, engine, url) } finally { busy = false }
      return
    }

    const parts = input.split('|').map((s) => s.trim())
    const presetUrl = parts[0]
    if (!/^https?:\/\//i.test(presetUrl || '')) return reply(`❌ Format salah.\nContoh: ${prefix}jjam <preset_url>`)

    const val = (i) => (parts[i] && parts[i] !== '-' ? parts[i] : null)
    const projectName = val(1)
    const mediaInputs = (val(2) || '').split(',').map((s) => s.trim()).filter((u) => u && u !== '(reply)')
    const audioUrl = val(3)
    const resolution = parseInt(parts[4]) || 720
    const fps = parseInt(parts[5]) || 30
    const quality = (parts[6] || 'high').toLowerCase()

    if (![360, 540, 720, 1080].includes(resolution)) return reply('❌ Resolusi: 360/540/720/1080')
    if (![30, 60].includes(fps)) return reply('❌ FPS: 30/60')
    if (!['low', 'medium', 'high'].includes(quality)) return reply('❌ Quality: low/medium/high')

    const media = []
    try {
      const q = await require('../../haimiya/lib/utils').getMedia(sock, msg, ['imageMessage', 'videoMessage'])
      if (q) media.push(`data:${q.info?.mimetype || 'application/octet-stream'};base64,${q.buffer.toString('base64')}`)
    } catch (e) {
      console.log('[JJAM] media reply:', e.message)
    }
    media.push(...mediaInputs)

    busy = true
    try {
      await render(ctx, engine, { presetUrl, projectName, media, audioUrl, resolution, fps, quality })
    } finally {
      busy = false
    }
  }
}
