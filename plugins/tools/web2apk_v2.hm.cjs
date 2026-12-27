// cr: haimiya md saca
// .web2apk_v2 — ubah website jadi APK lewat API izzxd (GET /api/tools/web2apk-v2).
// Kunci: global.izzxdkey di settings.js.
'use strict'
const izz = require('../../haimiya/lib/izzxd')

const slug = (s) => String(s || 'app').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 20) || 'app'

module.exports = {
  name: 'web2apk_v2',
  command: ['web2apk_v2', 'web2apkv2', 'fastapk'],
  category: 'tools',
  desc: 'Ubah website jadi APK (API izzxd)',
  usage: '<url>|<nama app>|<package (opsional)>',
  run: async ({ sock, msg, from, text, prefix, command, react, reply }) => {
    const p = prefix || '.'
    const [rawUrl, rawName, rawPkg] = String(text || '').split('|').map((s) => s.trim())
    if (!rawUrl || !rawName) {
      return reply(`📱 *WEB TO APK (v2)*\n\nFormat:\n${p}${command} <url>|<nama app>|<package>\n\nContoh:\n${p}${command} https://google.com|GoogleApp\n${p}${command} https://google.com|GoogleApp|com.google.app\n\n_Package opsional, kalau kosong dibuat otomatis._`)
    }
    const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : 'https://' + rawUrl
    const pkg = rawPkg || `com.web2apk.${slug(rawName)}`
    if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/i.test(pkg)) {
      return reply('Format package tidak valid. Contoh: *com.nama.app* (huruf/angka, dipisah titik).')
    }
    try {
      react?.('⏳')
      await reply('⏳ Sedang membangun APK, tunggu sebentar (bisa 1–3 menit)...')
      const r = await izz.call('/api/tools/web2apk-v2', { appname: rawName, package: pkg, url })
      let buffer = null
      if (!r.json && r.buffer.length > 1000) buffer = r.buffer          // API langsung mengirim file
      else if (r.url) buffer = await izz.download(r.url)                // API mengirim link
      if (!buffer) throw new Error(izz.toText(r.json) || 'API tidak mengembalikan file APK.')
      const mb = (buffer.length / 1048576).toFixed(2)
      await sock.sendMessage(from, {
        document: buffer,
        mimetype: 'application/vnd.android.package-archive',
        fileName: `${rawName.replace(/[^\w.-]+/g, '_')}.apk`,
        caption: `📱 *APK SIAP*\n\n📛 Nama: ${rawName}\n📦 Package: ${pkg}\n🌐 URL: ${url}\n💾 Ukuran: ${mb} MB`
      }, { quoted: msg })
      react?.('✅')
    } catch (e) {
      console.error('[WEB2APK_V2]', izz.errMessage(e))
      react?.('❌')
      return reply(`❌ Web2APK gagal: ${izz.errMessage(e)}`)
    }
  }
}
