// cr: xDonzCode — https://whatsapp.com/channel/0029VbDT59vC1Fu4nO1w6t2d
// konversi + bugfix ke format haimiya md ESM handler: haimiya md kureza
// plugin: canvasquotes — quote aesthetic 1080×1920 dengan highlight kuning
// command: .canvasquotes <teks | "kata highlight">

import fs   from 'node:fs'
import path from 'node:path'
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'

// ---------- config ----------
const CFG = {
  width:  1080,
  height: 1920,
  bg:     'https://raw.githubusercontent.com/xDonzCodex/canvas/refs/heads/main/67cc159dcdda65f7419ecda340409104.jpg',
  font: {
    url:    'https://mirrors.ibiblio.org/CTAN/fonts/cormorantgaramond/truetype/CormorantGaramond-SemiBold.ttf',
    path:   path.join((global.HM_ROOT || process.cwd()), 'database', 'tmp', 'CormorantGaramond-SemiBold.ttf'),
    family: 'Cormorant Garamond'
  },
  overlay: { enabled: true, color: 'rgba(250, 246, 238, 0.22)' },
  typography: {
    size: 84, minSize: 48, lineHeight: 1.28,
    maxWidth: 880, maxHeight: 1120,
    color: '#1B1512',
    shadow: { color: 'rgba(255, 252, 245, 0.45)', blur: 6, offsetX: 0, offsetY: 1 }
  },
  highlight: {
    color: '#ffeb4c', opacity: 0.72, tilt: -0.012,
    underline: '#B33924', underlineOpacity: 0.9,
    underlineWidth: 4.5, underlineGap: 8
  },
  position: { x: 540, y: 960 }
}

// ---------- font ----------
let fontReady = null
async function ensureFont() {
  if (fontReady !== null) return fontReady
  const fp = CFG.font.path
  try {
    fs.mkdirSync(path.dirname(fp), { recursive: true })
    if (!fs.existsSync(fp)) {
      const res = await fetch(CFG.font.url, { signal: AbortSignal.timeout(30_000) })
      if (!res.ok) throw new Error(`Font HTTP ${res.status}`)
      const buf = Buffer.from(await res.arrayBuffer())    // FIX: arraybuffer() bukan arraybuff()
      if (buf.length < 1000) throw new Error('Font file tidak valid')
      const tmp = fp + '.tmp'
      fs.writeFileSync(tmp, buf)
      fs.renameSync(tmp, fp)
    }
    const ok = GlobalFonts.registerFromPath(fp, CFG.font.family)  // FIX: registerFromPath bukan registerFrompth
    fontReady = ok
  } catch (e) {
    console.warn('[CANVASQUOTES] font gagal, pakai sans-serif:', e.message)
    try { fs.unlinkSync(fp) } catch {}
    fontReady = false
  }
  return fontReady
}

// ---------- image loader ----------
async function getImage(source) {
  if (/^https?:\/\//i.test(source)) {
    const res = await fetch(source, { signal: AbortSignal.timeout(30_000) })
    if (!res.ok) throw new Error(`Image HTTP ${res.status}`)
    return loadImage(Buffer.from(await res.arrayBuffer()))  // FIX: arrayBuffer()
  }
  if (!fs.existsSync(source)) throw new Error(`Gambar tidak ditemukan: ${source}`)
  return loadImage(source)
}

// ---------- text parser: kata dalam "..." → highlight ----------
function parseText(text) {
  const tokens = []
  const regex  = /"([^"]+)"/g
  let lastIndex = 0, match
  while ((match = regex.exec(text)) !== null) {
    text.slice(lastIndex, match.index).split(/\s+/).filter(Boolean)
      .forEach(w => tokens.push({ text: w, highlight: false }))
    tokens.push({ text: `"${match[1]}"`, highlight: true })
    lastIndex = regex.lastIndex
  }
  text.slice(lastIndex).split(/\s+/).filter(Boolean)
    .forEach(w => tokens.push({ text: w, highlight: false }))
  return tokens
}

// ---------- word wrap ----------
function createLines(ctx, tokens, maxWidth) {
  const lines = []
  let cur = [], curW = 0
  const sp = ctx.measureText(' ').width
  for (const tok of tokens) {
    const ww = ctx.measureText(tok.text).width
    if (ww > maxWidth) {
      if (cur.length) { lines.push(cur); cur = []; curW = 0 }
      let rem = tok.text
      while (rem.length) {
        let part = ''
        for (const ch of rem) {
          if (ctx.measureText(part + ch).width > maxWidth && part) break
          part += ch
        }
        if (!part) break
        lines.push([{ text: part, highlight: tok.highlight }])
        rem = rem.slice(part.length)
      }
      continue
    }
    const nextW = cur.length ? curW + sp + ww : ww
    if (nextW > maxWidth && cur.length) { lines.push(cur); cur = []; curW = 0 }
    curW += cur.length ? sp + ww : ww
    cur.push(tok)
  }
  if (cur.length) lines.push(cur)
  return lines
}

// ---------- draw helpers ----------
function drawHighlight(ctx, x, y, width, size) {
  const h = size * 0.72
  ctx.save()
  ctx.translate(x + width / 2, y + size * 0.04)
  ctx.rotate(CFG.highlight.tilt)
  ctx.globalAlpha = CFG.highlight.opacity
  ctx.fillStyle   = CFG.highlight.color
  const [l, r, t, b] = [-width / 2 - 12, width / 2 + 12, -h / 2, h / 2]
  ctx.beginPath()                                 // FIX: beginPath() bukan beginpth()
  ctx.moveTo(l, t + 4)
  ctx.quadraticCurveTo(0, t - 3, r, t + 2)
  ctx.quadraticCurveTo(r + 5, (t + b) / 2, r - 1, b - 2)
  ctx.quadraticCurveTo(0, b + 3, l + 2, b - 3)
  ctx.quadraticCurveTo(l - 5, (t + b) / 2, l, t + 4)
  ctx.closePath()                                 // FIX: closePath() bukan closepth()
  ctx.fill()
  ctx.restore()
}

function drawUnderline(ctx, x, y, width) {
  ctx.save()
  ctx.globalAlpha  = CFG.highlight.underlineOpacity
  ctx.strokeStyle  = CFG.highlight.underline
  ctx.lineWidth    = CFG.highlight.underlineWidth
  ctx.lineCap      = 'round'
  const [sx, ex] = [x + 2, x + width - 2]
  const mx = (sx + ex) / 2
  const co = Math.min(3.5, width * 0.015)
  ctx.beginPath()                                 // FIX: beginPath()
  ctx.moveTo(sx, y)
  ctx.quadraticCurveTo(mx, y + co, ex, y - co * 0.5)
  ctx.stroke()
  ctx.restore()
}

// ---------- main draw ----------
function drawQuote(ctx, text) {
  const tokens = parseText(text)
  let fontSize = CFG.typography.size
  let lines
  while (fontSize >= CFG.typography.minSize) {
    ctx.font = `600 ${fontSize}px "${CFG.font.family}"`
    lines = createLines(ctx, tokens, CFG.typography.maxWidth)
    if (lines.length * fontSize * CFG.typography.lineHeight <= CFG.typography.maxHeight) break
    fontSize -= 2
  }
  ctx.font         = `600 ${fontSize}px "${CFG.font.family}"`
  ctx.textAlign    = 'left'
  ctx.textBaseline = 'middle'
  const lh      = fontSize * CFG.typography.lineHeight
  const totalH  = lines.length * lh
  let y = CFG.position.y - totalH / 2 + lh / 2
  const sp = ctx.measureText(' ').width

  for (const line of lines) {
    const widths    = line.map(it => ctx.measureText(it.text).width)
    const totalW    = widths.reduce((a, b) => a + b, 0) + sp * (line.length - 1)
    const startX    = CFG.position.x - totalW / 2
    const positions = []
    let cursor = startX
    line.forEach((it, i) => { positions.push(cursor); cursor += widths[i] + sp })

    // highlight + underline layer (di belakang teks)
    let i = 0
    while (i < line.length) {
      if (!line[i].highlight) { i++; continue }
      const start = i
      let gw = 0
      while (i < line.length && line[i].highlight) {
        gw += widths[i]
        if (i > start) gw += sp
        i++
      }
      drawHighlight(ctx, positions[start], y, gw, fontSize)
      drawUnderline(ctx, positions[start], y + fontSize * 0.38 + CFG.highlight.underlineGap, gw)
    }

    // teks layer
    line.forEach((it, idx) => {
      ctx.save()
      ctx.fillStyle       = CFG.typography.color
      ctx.shadowColor     = CFG.typography.shadow.color
      ctx.shadowBlur      = CFG.typography.shadow.blur
      ctx.shadowOffsetX   = CFG.typography.shadow.offsetX
      ctx.shadowOffsetY   = CFG.typography.shadow.offsetY
      ctx.fillText(it.text, positions[idx], y)
      ctx.restore()
    })

    y += lh
  }
}

// ---------- generate ----------
async function generate(text, customBg) {
  if (!text?.trim()) throw new Error('Quote tidak boleh kosong!')
  const hasFont = await ensureFont()
  const canvas  = createCanvas(CFG.width, CFG.height)
  const ctx     = canvas.getContext('2d')
  const bg      = await getImage(customBg || CFG.bg)
  const scale   = Math.max(CFG.width / bg.width, CFG.height / bg.height)
  const [w, h]  = [bg.width * scale, bg.height * scale]
  ctx.drawImage(bg, (CFG.width - w) / 2, (CFG.height - h) / 2, w, h)
  if (CFG.overlay?.enabled) {
    ctx.save(); ctx.fillStyle = CFG.overlay.color
    ctx.fillRect(0, 0, CFG.width, CFG.height); ctx.restore()
  }
  if (!hasFont) ctx.font = `600 ${CFG.typography.size}px sans-serif`
  drawQuote(ctx, text)
  return canvas.encode('png')
}

// ---------- handler ----------
let handler = async (m, { sock, text, prefix, command, reply }) => {
  const quote = String(text || '').trim()

  if (!quote) {
    return reply(
      `❌ *Format Salah!*\n\n` +
      `Contoh:\n` +
      `> ${prefix}${command} jangan jadikan "tatapan" sebagai "harapan"\n\n` +
      `📌 Kata dalam tanda kutip " " akan di-highlight kuning.`
    )
  }

  await m.react('⏳')

  try {
    const buf = await generate(quote)
    await sock.sendMessage(m.chat, {
      image:   buf,
      caption: `✦ *Canvas Quotes*\n\n${quote}\n\n— xDonzCode × haimiya md kureza`
    }, { quoted: m })
    await m.react('✅')
  } catch (err) {
    console.error('[CANVASQUOTES]', err)
    await m.react('❌')
    reply(`❌ Gagal generate quote: ${err.message}`)
  }
}

handler.command = ['canvasquotes', 'cquotes', 'quotescanvas']
handler.help    = ['canvasquotes <teks | "highlight">']
handler.tags    = ['maker']

export default handler
