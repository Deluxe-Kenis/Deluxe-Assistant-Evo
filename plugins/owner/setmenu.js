import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname

import fs from 'fs'
import path from 'path'
import menustyle from '../../lib/menustyle.js'
import _m155 from '../../lib/thumb.js'
const { getThumb } = _m155

export default {
  platform: 'whatsapp', // khusus WhatsApp (disembunyikan & ditolak di Telegram)
  name: 'setmenu',
  alias: ['setrich', 'setmenurich'], // .setrich v1 / v2 = .setmenu rich v1 / v2
  category: 'owner',
  owner: true,
  desc: 'Pilih tampilan menu: rich v1 - v6, atau gaya v1 - v11',

  async run(ctx) {
    if (!['false', '0', 'off'].includes(String(require('../../lib/config').get('lockMenu')).toLowerCase())) return ctx.reply('Tampilan menu dikunci, tidak bisa diganti.')
    const { m, text, reply, config, prefix } = ctx
    let id = text.trim().toLowerCase()
    if (['setrich', 'setmenurich'].includes(String(ctx.command || '').toLowerCase())) id = ('rich ' + id).trim() // .setrich v1 -> rich v1
    // ---- mode tampilan: .setmenu rich v1 - v5 (sama seperti .uimode, tanpa restart) ----
    //   rich v1 = kartu HTML neon (tema warna: .menutema)   rich v2 = kartu HTML polos
    //   rich v3 = kartu HTML gelap-merah + welcome (lib/richmenu-v3.js, template lib/rich-rvo/richv3.html)
    const MODE_ALIAS = { rich: 'rich', html: 'rich', kartu: 'rich', card: 'rich' }
    const SKIN_ALIAS = { polos: 'v2', bersih: 'v2', flat: 'v2', clean: 'v2', glass: 'glass', blueglass: 'glass' } // jalan pintas lama
    const parts = id.replace(/[-_]/g, ' ').replace(/^(rich|html|kartu|card)(v?[123456])$/, '$1 $2').split(/\s+/).filter(Boolean)
    const richVer = parts.length > 1 ? parts[1].replace(/^v?/, 'v') : ''
    const mode = SKIN_ALIAS[parts[0]] ? 'rich' : MODE_ALIAS[parts[0]]
    const ver = SKIN_ALIAS[parts[0]] || richVer
    if (mode === 'rich') {
      const curCard = String(config.get('menuCard') || 'neon').toLowerCase()
      const cur = curCard === 'classic' ? 'v2' : ['v3', 'v4', 'v5', 'v6'].includes(curCard) ? curCard : 'v1'
      const rows = `• ${prefix}setmenu rich v6 — Kartu biru muda + grid kategori\n• ${prefix}setmenu rich v1 — Kartu menu HTML neon\n• ${prefix}setmenu rich v2 — Kartu menu HTML datar & bersih\n• ${prefix}setmenu rich v3 — Kartu menu HTML gelap-merah + welcome\n• ${prefix}setmenu rich v4 — Kartu menu HTML interaktif (cari & halaman)\n• ${prefix}setmenu rich v5 — Kartu menu HTML biru + banner anime`
      if (!ver) {
        try { return await menustyle.pickerRich(ctx, await getThumb(), cur) }
        catch (e) { console.error('[setmenu rich]', e.message); return reply(`Menu rich saat ini: ${cur}\n${rows}`) }
      }
      if (!['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'glass'].includes(ver)) return reply(`Versi rich tidak valid. Pilih v1 sampai v6.\n${rows}`)
      require('../../lib/uimode').set('rich')
      config.set('richMenu', true)
      if (ver === 'v2' || ver === 'glass') { config.set('menuCard', 'classic'); config.set('rzplusSkin', ver === 'glass' ? 'rzplus' : 'polos') }
      else { config.set('menuCard', ver === 'v1' ? 'neon' : ver); config.unset('rzplusSkin') }
      const label = `RICH ${ver === 'glass' ? 'V2 (glass)' : ver.toUpperCase()}`
      return reply(`✅ Menu diubah ke *${label}*.\nKetik ${prefix}menu untuk mencoba. Kembali ke bawaan: ${prefix}setmenu default`)
    }
    const manual = [
      `• ${prefix}setmenu default — tampilan bawaan`,
      `• ${prefix}setmenu rich v1 — Kartu menu HTML neon`,
      `• ${prefix}setmenu rich v2 — Kartu menu HTML datar & bersih`,
      `• ${prefix}setmenu rich v3 — Kartu menu HTML gelap-merah + welcome`,
      `• ${prefix}setmenu rich v4 — Kartu menu HTML interaktif (cari & halaman)`,
      `• ${prefix}setmenu rich v5 — Kartu menu HTML biru + banner anime`,
      `• ${prefix}setmenu rich v6 — Kartu menu biru muda + grid kategori`,
      ...menustyle.STYLES.map((s) => `• ${prefix}setmenu ${s.id} — ${s.desc}`)
    ].join('\n')
    if (!id) {
      try { return await menustyle.picker(ctx, await getThumb()) }
      catch (e) { console.error('[setmenu]', e.message); return reply(`Gaya saat ini: ${menustyle.current()}\n${manual}`) }
    }
    if (['default', 'bawaan', 'asli'].includes(id)) {
      require('../../lib/uimode').set('default')
      config.set('menuStyle', 'default')
      return reply(`Menu style dikembalikan ke *default* (tampilan bawaan). Ketik ${prefix}menu`)
    }
    if (!menustyle.STYLES.some((s) => s.id === id)) return reply(`Pilihan tidak valid.\n${manual}`)
    require('../../lib/uimode').set('default') // gaya v1-v11 hanya tampil di menu bawaan
    config.set('menuStyle', id)
    // seperti Haimiya MD: .setmenu v1 sambil kirim/reply gambar = sekalian ganti foto menu
    const img = m.isImage ? m : m.quoted?.type === 'imageMessage' ? m.quoted : null
    if (img) {
      const file = path.join(__dirname, '..', '..', 'assets', 'thumbnail.jpg')
      fs.writeFileSync(file, await img.download())
      config.set('thumbnail', './assets/thumbnail.jpg')
    }
    const note = ['v2', 'v10'].includes(id) && !menustyle.hasGif() ? `\nGIF belum ada, sementara pakai gambar. Pasang dengan ${prefix}setgif` : ''
    await reply(`Menu style diganti ke ${id}. Ketik ${prefix}menu${img ? '\nFoto menu ikut diganti.' : ''}${note}`)
  }
}
