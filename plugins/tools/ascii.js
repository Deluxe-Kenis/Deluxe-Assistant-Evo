// cr: JoooTzyh (ascii, ide dari Leenz) — diport ke format plugin Haimiya MD (CommonJS)
// .ascii [1:1 | 68x46] [color] [inv] [blocks|min]   (kirim gambar dengan caption / reply gambar atau stiker)
import sharp from 'sharp'
import _m168 from '../../lib/richcard.js'
const { sendHtmlCard } = _m168

// Tanpa karakter kutip (' " `) dan slash agar aman ditempel di editor kode
const CHAR_SETS = {
  detailed: '$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft|()1{}[]?-_+~<>!lI;:,^. ',
  blocks: '█▓▒░ ',
  minimal: '@%#*+=-:. '
}
const ASPECT_PRESETS = { '1:1': 1, '16:9': 16 / 9, '9:16': 9 / 16, '4:5': 4 / 5, '5:4': 5 / 4, '4:3': 4 / 3, '3:4': 3 / 4, '3:2': 3 / 2, '2:3': 2 / 3, '21:9': 21 / 9 }
const MAX_BYTES = 15 * 1024 * 1024

const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function parseOptions(rawText) {
  const tokens = String(rawText || '').replace(/[—–−]/g, '--').trim().split(/[\s,;|]+/).filter(Boolean)
  const opts = { customDim: null, aspectRatioOverride: null, aspectLabelOverride: null, invert: false, colored: false, style: 'detailed' }
  for (const token of tokens) {
    const clean = token.toLowerCase().replace(/^[-+/]+/, '').trim()
    if (!clean) continue
    if (/^(invert|inv|i)$/.test(clean)) { opts.invert = true; continue }
    if (/^(color|colored|warna|rgb|c)$/.test(clean)) { opts.colored = true; continue }
    if (/^(blocks|block|blok|b)$/.test(clean)) { opts.style = 'blocks'; continue }
    if (/^(minimal|min|simple|m)$/.test(clean)) { opts.style = 'minimal'; continue }
    if (/^(detailed|detail|d)$/.test(clean)) { opts.style = 'detailed'; continue }
    const dim = clean.match(/^(\d{2,3})\s*[x*]\s*(\d{2,3})$/)
    if (dim) { opts.customDim = { width: Math.min(96, Math.max(24, +dim[1])), height: Math.min(96, Math.max(14, +dim[2])) }; continue }
    const ratio = clean.match(/^(\d{1,2}):(\d{1,2})$/)
    if (ratio) {
      const rw = +ratio[1], rh = +ratio[2]
      if (rw > 0 && rh > 0) { const k = `${rw}:${rh}`; opts.aspectRatioOverride = ASPECT_PRESETS[k] || rw / rh; opts.aspectLabelOverride = k }
    }
  }
  return opts
}

function detectAspectLabel(width, height) {
  if (!width || !height) return '1:1'
  const ratio = width / height
  for (const [label, val] of Object.entries(ASPECT_PRESETS)) if (Math.abs(ratio - val) <= 0.035) return label
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b))
  const d = gcd(Math.round(width), Math.round(height))
  const rw = Math.round(width / d), rh = Math.round(height / d)
  if (rw <= 24 && rh <= 24) return `${rw}:${rh}`
  return ratio >= 1 ? `${ratio.toFixed(2)}:1` : `1:${(1 / ratio).toFixed(2)}`
}

function computeAspectGrid(origWidth, origHeight, customDim, aspectRatioOverride) {
  if (customDim) return { width: customDim.width, height: customDim.height, effectiveRatio: customDim.width / Math.max(1, customDim.height * 1.48) }
  const w = Math.max(1, Number(origWidth) || 1), h = Math.max(1, Number(origHeight) || 1)
  const imgRatio = aspectRatioOverride || w / h
  const charAspect = 0.68 // rasio sel karakter
  const cols = 68
  let rows = Math.round(cols / (imgRatio / charAspect))
  if (imgRatio <= 0.72) rows = Math.min(88, Math.max(48, rows))
  else if (imgRatio >= 1.45) rows = Math.min(44, Math.max(22, rows))
  else rows = Math.min(52, Math.max(38, rows))
  return { width: cols, height: rows, effectiveRatio: imgRatio }
}

async function imageToAscii(buffer, opts) {
  const baseImage = sharp(buffer, { failOn: 'none' }).rotate().flatten({ background: { r: 10, g: 14, b: 22 } }).toColorspace('srgb')
  const meta = await baseImage.metadata()
  const origWidth = meta.width || 1, origHeight = meta.height || 1
  const { width, height, effectiveRatio } = computeAspectGrid(origWidth, origHeight, opts.customDim, opts.aspectRatioOverride)
  const aspectLabel = opts.aspectLabelOverride || (opts.customDim ? `${width}x${height}` : detectAspectLabel(origWidth, origHeight))

  const sampleFactor = 2
  const sW = width * sampleFactor, sH = height * sampleFactor
  const resizeOpt = opts.aspectRatioOverride
    ? { fit: 'cover', position: 'centre', kernel: sharp.kernel.lanczos3 }
    : { fit: 'fill', kernel: sharp.kernel.lanczos3 }

  const { data: grayData } = await baseImage.clone().resize(sW, sH, resizeOpt).grayscale().normalize().raw().toBuffer({ resolveWithObject: true })

  let rgbData = null
  if (opts.colored) {
    const rgbRes = await baseImage.clone().resize(sW, sH, resizeOpt).removeAlpha().modulate({ saturation: 1.35, brightness: 1.08 }).raw().toBuffer({ resolveWithObject: true })
    rgbData = { data: rgbRes.data, w: rgbRes.info.width, h: rgbRes.info.height }
  }

  const cellLum = new Float32Array(width * height)
  let minLum = 255, maxLum = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0
      for (let dy = 0; dy < sampleFactor; dy++) for (let dx = 0; dx < sampleFactor; dx++) sum += grayData[(y * sampleFactor + dy) * sW + (x * sampleFactor + dx)]
      const avg = sum / (sampleFactor * sampleFactor)
      cellLum[y * width + x] = avg
      if (avg < minLum) minLum = avg
      if (avg > maxLum) maxLum = avg
    }
  }

  const palette = CHAR_SETS[opts.style] || CHAR_SETS.detailed
  const span = Math.max(1, maxLum - minLum)
  const plainLines = [], htmlLines = []
  for (let y = 0; y < height; y++) {
    let plainRow = '', htmlRow = ''
    for (let x = 0; x < width; x++) {
      const idx = y * width + x
      const norm = Math.min(1, Math.max(0, (cellLum[idx] - minLum) / span))
      const left = x > 0 ? cellLum[idx - 1] : cellLum[idx]
      const right = x < width - 1 ? cellLum[idx + 1] : cellLum[idx]
      const up = y > 0 ? cellLum[idx - width] : cellLum[idx]
      const down = y < height - 1 ? cellLum[idx + width] : cellLum[idx]
      const edge = Math.min(0.28, Math.hypot((right - left) / span, (down - up) / span) * 0.35)
      let brightness = Math.min(1, Math.max(0, Math.pow(norm, 0.88) - edge))
      if (opts.invert) brightness = 1 - brightness
      const ch = palette[Math.min(palette.length - 1, Math.max(0, Math.floor(brightness * (palette.length - 1))))]
      plainRow += ch
      if (opts.colored && rgbData) {
        let rS = 0, gS = 0, bS = 0, n = 0
        for (let dy = 0; dy < sampleFactor; dy++) for (let dx = 0; dx < sampleFactor; dx++) {
          const sx = Math.min(rgbData.w - 1, x * sampleFactor + dx), sy = Math.min(rgbData.h - 1, y * sampleFactor + dy)
          const p = (sy * rgbData.w + sx) * 3
          rS += rgbData.data[p]; gS += rgbData.data[p + 1]; bS += rgbData.data[p + 2]; n++
        }
        htmlRow += `<span style="color:rgb(${Math.round(rS / n)},${Math.round(gS / n)},${Math.round(bS / n)})">${ch === ' ' ? '&nbsp;' : escapeHtml(ch)}</span>`
      }
    }
    plainLines.push(plainRow)
    if (opts.colored) htmlLines.push(htmlRow)
  }
  const plainAscii = plainLines.join('\n')
  return { plainAscii, displayHtml: opts.colored ? htmlLines.join('\n') : escapeHtml(plainAscii), width, height, effectiveRatio, aspectLabel }
}

function buildAsciiHtmlCard({ plainAscii, displayHtml, width, height, totalChars, effectiveRatio, aspectLabel, brandName }) {
  const encodedForScript = JSON.stringify(plainAscii).replace(/</g, '\\u003c')
  const sizeText = `${aspectLabel} • ${width}x${height} | ${totalChars} chars`
  const creditText = `© Generate By ${brandName}`
  const cardMaxWidth = effectiveRatio <= 0.72 ? 420 : effectiveRatio >= 1.45 ? 560 : 380
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>ASCII Art</title>
<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;padding:6px;background:#090d14;color:#e6edf3;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.card{width:100%;max-width:${cardMaxWidth}px;margin:0 auto;background:#111722;border:1px solid rgba(255,255,255,.14);border-radius:14px;overflow:hidden;box-shadow:0 12px 28px rgba(0,0,0,.45)}
.hdr{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px;background:#172030;border-bottom:1px solid rgba(255,255,255,.1)}
.hdr-title{font-weight:700;font-size:13px;color:#fff;white-space:nowrap}
.hdr-meta{color:#9fb0c7;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.art-wrap{padding:10px;background:#070a10;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;touch-action:pan-x}
.art-wrap::-webkit-scrollbar{height:5px}
.art-wrap::-webkit-scrollbar-track{background:rgba(255,255,255,.03)}
.art-wrap::-webkit-scrollbar-thumb{background:rgba(255,255,255,.18);border-radius:999px}
pre{margin:0;width:max-content;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono","DejaVu Sans Mono","Noto Sans Mono",monospace;font-size:clamp(4.6px,1.35vw,7.6px);line-height:0.94;letter-spacing:0.03em;color:#eef4fb;white-space:pre;user-select:text}
.ftr{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;background:#151c2b;border-top:1px solid rgba(255,255,255,.1)}
.ftr-credit{font-size:11px;color:#9fb0c7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.copy-btn{flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;padding:7px 14px;border:1px solid rgba(255,255,255,.16);border-radius:8px;background:#1f6feb;color:#fff;font-size:12px;font-weight:600;cursor:pointer;transition:background .15s ease,transform .1s ease;white-space:nowrap}
.copy-btn:hover{background:#388bfd}
.copy-btn:active{transform:scale(.97)}
.copy-btn.copied{background:#238636;border-color:rgba(63,185,80,.4)}
</style>
</head>
<body>
<div class="card">
  <div class="hdr">
    <span class="hdr-title">🖼️ ASCII Art</span>
    <span class="hdr-meta">${escapeHtml(sizeText)}</span>
  </div>
  <div class="art-wrap">
    <pre id="asciiPre">${displayHtml}</pre>
  </div>
  <div class="ftr">
    <span class="ftr-credit" id="copyStatus">${escapeHtml(creditText)}</span>
    <button type="button" class="copy-btn" id="copyBtn" onclick="copyAscii()">click to copy</button>
  </div>
</div>
<script>
const RAW_ASCII = ${encodedForScript};
const DEFAULT_CREDIT = ${JSON.stringify(creditText)};

function copyAscii() {
  const btn = document.getElementById("copyBtn");
  const status = document.getElementById("copyStatus");
  const onSuccess = () => {
    btn.textContent = "copied!";
    btn.classList.add("copied");
    status.textContent = "Tersalin ke clipboard";
    setTimeout(() => {
      btn.textContent = "click to copy";
      btn.classList.remove("copied");
      status.textContent = DEFAULT_CREDIT;
    }, 2000);
  };
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(RAW_ASCII).then(onSuccess).catch(fallbackCopy);
  } else {
    fallbackCopy();
  }
  function fallbackCopy() {
    const ta = document.createElement("textarea");
    ta.value = RAW_ASCII;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); onSuccess(); } catch (e) {
      status.textContent = "Gagal menyalin";
    }
    document.body.removeChild(ta);
  }
}
</script>
</body>
</html>`
}

// cari sumber gambar: pesan ini sendiri (foto + caption) atau pesan yang di-reply (gambar / stiker / dokumen gambar)
function pickSource(m) {
  const imgDoc = (msg) => /^image\//i.test(msg?.documentMessage?.mimetype || msg?.documentWithCaptionMessage?.message?.documentMessage?.mimetype || '')
  if (m.type === 'imageMessage') return m
  if (m.quoted && (m.quoted.type === 'imageMessage' || m.quoted.type === 'stickerMessage' || imgDoc(m.quoted.message))) return m.quoted
  return null
}

export default {
  name: 'ascii',
  alias: ['img2ascii', 'toascii'],
  category: 'tools',
  platform: 'whatsapp',
  desc: 'Ubah gambar / stiker jadi ASCII art (kartu rich)',

  async run({ sock, m, text, reply, react, prefix }) {
    const src = pickSource(m)
    if (!src) return reply(`*Kirim atau reply gambar/stiker dulu!*\n\nContoh:\n${prefix}ascii [1:1 | 68x46] [color] [inv] [blocks|min]\n(kirim gambar dengan caption ${prefix}ascii, atau reply gambar/stiker)`)
    const opts = parseOptions(text)
    await react('🕒')
    try {
      const buf = await src.download()
      if (!buf?.length) throw new Error('Gagal mengunduh media gambar/stiker.')
      if (buf.length > MAX_BYTES) throw new Error('Gambar terlalu besar (maks 15 MB).')
      const r = await imageToAscii(buf, opts)
      const brandName = String(global.botName || 'Haimiya MD').trim()
      const html = buildAsciiHtmlCard({ ...r, totalChars: r.plainAscii.length, brandName })
      await sendHtmlCard(sock, m, html, 'ASCII Art')
      await react('✅')
    } catch (err) {
      await react('❌')
      return reply(`Gagal mengonversi gambar ke ASCII:\n${err.message || err}`)
    }
  }
}
