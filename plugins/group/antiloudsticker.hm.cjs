// cr: haimiya md saca
/*
 * antiloudsticker.js — Anti stiker audio keras per grup (pasangan: antiloudsticker-hook.js, WAJIB bareng)
 *
 * Paling gampang:
 *   .antiloud on            → aktifkan (tingkat "sedang")
 *   .antiloud on ketat      → aktifkan, hapus stiker audio yang agak nyaring pun
 *   .antiloud off           → matikan
 *   .antiloud cek           → (reply stiker audio) lihat seberapa keras & apakah akan dihapus
 *
 * Tingkat:  longgar (-10 dB) · sedang (-16 dB, default) · ketat (-22 dB)
 * Mau angka sendiri? .antiloud on -14  (negatif = level absolut)  |  .antiloud on 16 (16 dB di atas normal -23)
 */

const path = require('node:path')

const PRESETS = { longgar: -10, sedang: -16, ketat: -22 }
const PRESET_ALIAS = { santai: 'longgar', rendah: 'longgar', normal: 'sedang', biasa: 'sedang', default: 'sedang', tinggi: 'ketat', ketat: 'ketat' }

// Dimuat saat dipakai (bukan saat plugin dimuat), dan dicoba beberapa lokasi, jadi aman dipasang lewat .addfitur
let _hook = null
function getHook() {
  if (_hook) return _hook
  const tries = [
    './antiloudsticker-hook.js',
    path.join(global.HM_PLUGINS, 'group', 'antiloudsticker-hook.js')
  ]
  for (const t of tries) {
    try { return (_hook = require(t)) } catch {}
  }
  throw new Error('antiloudsticker-hook.js belum terpasang di plugins/group/')
}

const nameOf = (abs) => Object.keys(PRESETS).find((k) => PRESETS[k] === abs) || 'kustom'
const label = (abs) => `${nameOf(abs)} (${abs} dB)`

module.exports = {
  name: 'antiloudsticker',
  command: ['antiloud', 'antiloudsticker', 'antistikerkeras'],
  category: 'group',
  group: true,
  desc: 'Hapus otomatis stiker audio yang terlalu keras',
  usage: '.antiloud on | off | cek (reply stiker audio) | on ketat',

  run: async ({ sock, msg, from, sender, isGroup, isOwner, args, prefix, reply }) => {
    if (!isGroup) return reply('❌ Fitur ini hanya untuk grup.')
    let hook
    try { hook = getHook() } catch (e) { return reply('❌ ' + e.message) }

    if (!isOwner) {
      try {
        const { getGroupInfo } = require('../../haimiya/lib/utils')
        const info = await getGroupInfo(sock, from, sender)
        if (!info.isAdmin) return reply(global.mess?.only?.admin || global.mess?.admin || '❌ Khusus admin grup.')
      } catch {
        return reply('❌ Gagal mengecek status admin.')
      }
    }

    const sub = String(args?.[0] || '').toLowerCase()

    // tingkat: kata (longgar/sedang/ketat) atau angka. Negatif = level absolut, positif = dB di atas normal (-23)
    const parseLevel = (v) => {
      const w = String(v || '').toLowerCase().trim()
      if (!w) return null
      if (PRESETS[w] !== undefined) return PRESETS[w]
      if (PRESETS[PRESET_ALIAS[w]] !== undefined) return PRESETS[PRESET_ALIAS[w]]
      const n = Number(w.replace(/db$/i, ''))
      if (!Number.isFinite(n) || n === 0) return null
      if (n > 0 && n <= 40) return hook.REF_LUFS + n
      if (n < 0 && n >= -40) return n
      return null
    }
    const bad = `Tingkat tidak dikenal. Pilih: *longgar*, *sedang*, atau *ketat*.\nContoh: *${prefix}antiloud on ketat*`

    // ── nyalakan ──
    if (sub === 'on' || sub === 'aktif' || sub === 'nyala' || sub === 'hidup') {
      const patch = { on: true }
      if (args[1] !== undefined) {
        const abs = parseLevel(args[1])
        if (abs === null) return reply(bad)
        patch.abs = abs
      }
      const cfg = hook.setCfg(from, patch)
      return reply(
        `✅ Anti stiker audio keras *aktif*\nTingkat: *${label(cfg.abs)}*\n\n` +
        `• Stiker audio yang lebih keras dari batas akan dihapus\n• Admin grup tidak kena\n• Bot harus jadi admin supaya bisa menghapus\n\n` +
        `Mau lebih ketat/longgar? ${prefix}antiloud on ketat · ${prefix}antiloud on longgar\n` +
        `Coba ukur stiker: reply stiker audio lalu ketik ${prefix}antiloud cek`
      )
    }

    // ── matikan ──
    if (sub === 'off' || sub === 'mati' || sub === 'nonaktif' || sub === 'matikan') {
      hook.setCfg(from, { on: false })
      return reply('✅ Anti stiker audio keras *dimatikan*.')
    }

    // ── ganti tingkat tanpa mengubah on/off ──
    if (sub === 'tingkat' || sub === 'batas' || sub === 'limit' || sub === 'level') {
      const abs = parseLevel(args[1])
      if (abs === null) return reply(bad)
      const cfg = hook.setCfg(from, { abs })
      return reply(`✅ Tingkat diubah ke *${label(cfg.abs)}*${cfg.on ? '' : `\n(Anti stiker audio keras masih mati — nyalakan: ${prefix}antiloud on)`}`)
    }

    // ── cek: reply stiker audio → ukur seberapa keras ──
    if (sub === 'cek' || sub === 'tes' || sub === 'test' || sub === 'ukur') {
      let audioMsg = null
      try {
        const { getContextInfo } = require('../../haimiya/lib/utils')
        const q = getContextInfo(msg)?.quotedMessage
        if (q) {
          const ast = hook.findKey(q, 'audioStickerMessage')
          audioMsg = ast ? (ast.message?.stickerMessage?.audioMessage || hook.findKey(ast, 'audioMessage')) : hook.findKey(q, 'audioMessage')
        }
      } catch {}
      if (!audioMsg) return reply(`Reply *stiker audio* (atau voice note) dulu, lalu ketik *${prefix}antiloud cek*.`)

      let m
      try {
        m = await hook.measure(await hook.downloadAudio(audioMsg))
      } catch (e) {
        return reply('❌ Gagal mengukur audio: ' + (e && e.message ? e.message : e))
      }
      if (m.level === null) return reply('❌ Audio tidak bisa diukur (terlalu pendek atau formatnya tidak dikenali).')

      const cfg = hook.getCfg(from)
      const lv = m.level.toFixed(1)
      const mark = (abs) => (m.level >= abs ? '🗑️ dihapus' : '✅ lolos')
      const verdict = cfg.on
        ? (m.level >= cfg.abs ? `🗑️ *Akan dihapus* (lebih keras dari ${cfg.abs} dB)` : `✅ *Aman* (di bawah ${cfg.abs} dB)`)
        : `ℹ️ Anti stiker audio keras sedang *mati* (nyalakan: ${prefix}antiloud on)`
      return reply(
        `🔊 *Hasil ukur:* ${lv} dB\n${verdict}\n\n` +
        `Kalau pakai tingkat:\n` +
        `• longgar (${PRESETS.longgar} dB): ${mark(PRESETS.longgar)}\n` +
        `• sedang (${PRESETS.sedang} dB): ${mark(PRESETS.sedang)}\n` +
        `• ketat (${PRESETS.ketat} dB): ${mark(PRESETS.ketat)}`
      )
    }

    // ── status (default) ──
    const cfg = hook.getCfg(from)
    return reply(
      `🔇 *Anti Stiker Audio Keras*\n\n` +
      `Status : ${cfg.on ? '✅ aktif' : '❌ mati'}\n` +
      `Tingkat: ${label(cfg.abs)}\n\n` +
      `*Cara pakai:*\n` +
      `• ${prefix}antiloud on — nyalakan\n` +
      `• ${prefix}antiloud off — matikan\n` +
      `• ${prefix}antiloud on ketat / longgar — atur tingkat\n` +
      `• ${prefix}antiloud cek — reply stiker audio untuk ukur\n\n` +
      `Longgar ${PRESETS.longgar} dB · Sedang ${PRESETS.sedang} dB · Ketat ${PRESETS.ketat} dB`
    )
  }
}
