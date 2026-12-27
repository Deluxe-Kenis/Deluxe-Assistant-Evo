// Sesi berjalan & media tanpa perintah. true = pesan sudah ditangani
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import loader from '../lib/loader.js'

export async function sessions({ sock, msg, m, config }) {
  const platform = sock.platform || 'whatsapp'
  // Stiker-perintah (.setcmd): stiker yang terdaftar dijalankan sebagai perintah milik pengirimnya (lib/stickercmd.js)
  if (platform === 'whatsapp' && m.type === 'stickerMessage' && !m.text) {
    try {
      const sc = require('../lib/stickercmd')
      const hit = sc.get(sc.hashOf(msg.message))
      if (hit && hit.text) m.text = ([].concat(config.get('prefix') || ['.'])[0] || '.') + hit.text
    } catch (e) { console.error('[stickercmd]', e) }
  }

  // Autosticker (.autosticker on): foto/video tanpa perintah di grup → stiker (lib/group/autosticker.js)
  if (platform === 'whatsapp' && m.isGroup && !m.fromMe && (m.type === 'imageMessage' || m.type === 'videoMessage') &&
      ![].concat(config.get('prefix') || ['.']).some((p) => p && String(m.text || '').startsWith(p))) {
    require('../lib/group/autosticker').handle(sock, m, config).catch(() => {})
  }

  // Input tertunda (.isi dari tombol menu): pesan berikutnya dari user yang sama dijalankan sebagai perintah yang tadi dipilih
  if (platform === 'whatsapp') {
    try { require('../lib/pending').intercept(m, [].concat(config.get('prefix') || ['.'])) } catch (e) { console.error('[pending]', e) }
  }

  // Sesi JJAM: foto/video/audio dan ketikan tanpa prefix (gas, batal, 720, dst) diteruskan ke sesi
  if (platform === 'whatsapp' && ![].concat(config.get('prefix') || ['.']).some((p) => String(m.text || '').startsWith(p))) {
    const jj = loader.findPlugin('jjam')
    if (jj?.hasSession?.(m)) {
      try { if (await jj.intercept({ sock, m, config })) return true } catch (e) { console.error('[jjam:sesi]', e) }
    }
  }

  // Sesi .toplayvid: foto susulan (dengan/tanpa caption) atau "batal" tanpa prefix
  if (platform === 'whatsapp' && !m.fromMe && ![].concat(config.get('prefix') || ['.']).some((p) => String(m.text || '').startsWith(p))) {
    const tp = loader.findPlugin('toplayvid')
    if (tp?.hasSession?.(m)) {
      const tpReply = (t) => sock.sendMessage(m.chat, { text: String(t) }, { quoted: msg })
      try { if (await tp.intercept({ sock, m, reply: tpReply })) return true }
      catch (e) { console.error('[toplayvid:sesi]', e); await tpReply(`Gagal membuat video: ${e.message}`).catch(() => {}); return true }
    }
  }

  // Balasan tema .liriklagu: angka 1/2/3 tanpa prefix
  if (platform === 'whatsapp' && !m.fromMe && /^\s*(?:tema|style)?\s*[123]\s*$/i.test(String(m.text || ''))) {
    const ll = loader.findPlugin('liriklagu')
    if (ll?.hasSession?.(m)) {
      try { if (await ll.intercept({ sock, m })) return true } catch (e) { console.error('[liriklagu:tema]', e) }
    }
  }

  // Foto tanpa caption tetap diteruskan ke sesi AMRender yang sedang menunggu gambar.
  // Handler lama langsung return untuk pesan tanpa teks, sehingga foto sesi tidak pernah diproses.
  if (!m.text) {
    // Blacklist stiker: hapus stiker terlarang di grup (plugins/group/blacksticker.js)
    if (platform === 'whatsapp' && m.isGroup && m.type === 'stickerMessage') {
      try { await loader.findPlugin('blstik')?.enforce?.(sock, m) } catch (e) { console.error('[blstik:enforce]', e) }
      return true
    }
    if (platform === 'whatsapp' && (m.isImage || m.type === 'videoMessage')) {
      // amrender: gambar saja (jjam sudah ditangani di atas).
      for (const name of ['amrender']) {
        if (!m.isImage) continue
        const mediaPlugin = loader.findPlugin(name)
        if (!mediaPlugin?.hasSession?.(m)) continue
        const prefixesForMedia = [].concat(config.get('prefix') || ['.'])
        const mediaReply = (text) => sock.sendMessage(m.chat, { text: String(text) }, { quoted: msg })
        try {
          await mediaPlugin.run({
            sock, m, text: '', prefix: prefixesForMedia[0] || '.',
            command: name, reply: mediaReply, config,
            platform, isGroup: m.isGroup
          })
        } catch (e) {
          console.error(`[cmd:${name}:media]`, e)
          mediaReply(`Gagal memproses media ${name}: ${e.message}`).catch(() => {})
        }
        break
      }
    }
    return true
  }

  return false
}
