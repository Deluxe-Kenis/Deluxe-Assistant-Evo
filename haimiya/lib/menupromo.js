// cr: haimiya md saca
// Teks promo di bawah menu (global.menuPromo — settings.js atau .custom promo). Format WhatsApp: *tebal*, _miring_, > kutipan, link.
// Dipakai menu teks (plugins/info/menu.js), menu modern (lib/modernmenu.js), dan kartu rich (lib/richmenu.js, blok HTML di bawah kartu).
'use strict'

const get = () => String(global.menuPromo || '').replace(/\r/g, '').trim()
const text = () => { const p = get(); return p ? '\n\n' + p : '' }

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const inline = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/(^|[\s(])_([^_\n]+)_(?=$|[\s).,!?])/g, '$1<i>$2</i>')
const isUrl = (s) => /^https?:\/\/\S+$/i.test(s.trim())

function html() {
  const p = get()
  if (!p) return ''
  const out = []
  for (const raw of p.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    const q = line.match(/^>\s?(.*)$/)
    const b = line.match(/^\*([^*]+)\*$/)
    if (q) out.push(`<div class="mp-q">${inline(q[1])}</div>`)
    else if (isUrl(line)) out.push(`<a class="mp-u" href="${esc(line)}">${esc(line.replace(/^https?:\/\//i, '').replace(/\/$/, ''))}</a>`)
    else if (b) {
      const kv = b[1].match(/^([^:]{2,24}):\s*(.+)$/)
      out.push(kv
        ? `<div class="mp-kv"><span>${esc(kv[1])}</span><b>${esc(kv[2])}</b></div>`
        : `<div class="mp-h">${esc(b[1])}</div>`)
    } else out.push(`<div class="mp-p">${inline(line)}</div>`)
  }
  return out.length ? `<div class="mp">${out.join('')}</div>` : ''
}

const css = `
.mp{margin:12px 2px 6px;padding:13px 14px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);display:flex;flex-direction:column;gap:8px;text-align:left}
.mp-h{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--a,#5b8def)}
.mp-u{display:block;font:600 14px/1.3 ui-monospace,'SF Mono',Menlo,Consolas,monospace;color:#e9ebef;text-decoration:none;word-break:break-all;padding:9px 11px;border-radius:9px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)}
.mp-kv{display:flex;align-items:center;justify-content:space-between;gap:10px}
.mp-kv span{font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#8a909c}
.mp-kv b{font:700 13px ui-monospace,'SF Mono',Menlo,Consolas,monospace;letter-spacing:.04em;color:#fff;padding:5px 10px;border-radius:8px;background:rgba(91,141,239,.16);border:1px solid rgba(91,141,239,.4)}
.mp-q{font-size:11.5px;font-weight:600;letter-spacing:.04em;line-height:1.45;color:#aab0bb;padding-left:10px;border-left:3px solid var(--a,#5b8def)}
.mp-p{font-size:12.5px;line-height:1.5;color:#c8ccd4}
`.replace(/\s*\n\s*/g, '')

// sisipkan blok promo + CSS-nya ke HTML kartu menu, tepat di atas footer
function inject(cardHtml) {
  const block = html()
  if (!block) return cardHtml
  const withCss = cardHtml + '<style>' + css + '</style>'
  return withCss.includes('<div class="foot"') ? withCss.replace('<div class="foot"', block + '<div class="foot"') : withCss.replace(/<\/div>\s*$/, block + '</div>')
}

module.exports = { get, text, html, css, inject }
