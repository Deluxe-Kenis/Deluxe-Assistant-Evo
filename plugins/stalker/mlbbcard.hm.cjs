// cr: haimiya md saca
// .mlcard — stalk akun Mobile Legends (protokol game Moonton, tanpa login) + Poster Card HD koleksi skin.
// Library: lib/mlbb-stalker.js (butuh Node 22.15+ untuk zlib.zstd dan @napi-rs/canvas).
'use strict'

let mlbb = null
const load = () => (mlbb ||= require('../../haimiya/lib/mlbb-stalker'))

const num = (v) => (v == null || v === '' ? '-' : Number(v).toLocaleString('id-ID'))

module.exports = {
  name: 'mlbbcard',
  command: ['mlstalk', 'stalkml', 'mlcard', 'mlbbcard', 'mlposter', 'mlbbstalk'],
  category: 'stalker',
  desc: 'Stalk akun Mobile Legends + poster card skin HD',
  usage: '<role id> <zone id>',
  cooldown: 30,
  run: async ({ sock, msg, from, text, prefix, command, react, reply }) => {
    const p = prefix || '.'
    const input = String(text || '').trim()
    if (!input) {
      return reply(`🎮 *MLBB STALKER + POSTER CARD*\n\nFormat:\n${p}${command} <role id> <zone id>\n${p}${command} 12345678 (1234)\n\nContoh:\n${p}${command} 12345678 1234\n\n_Hasilnya poster card HD berisi profil, rank, dan koleksi skin._`)
    }
    let m
    try { m = load() } catch (e) {
      return reply(`❌ Library MLBB gagal dimuat: ${e.message}\n\nPastikan Node.js 22.15+ dan paket @napi-rs/canvas terpasang.`)
    }
    let target
    try { target = m.parseTarget(input) } catch (e) { return reply(`Format salah. Contoh: ${p}${command} 12345678 1234`) }

    try {
      react?.('⏳')
      await reply('⏳ Mengambil data akun & merender poster, tunggu sebentar...')
      const data = await m.stalkWithCard(target.roleId, target.zoneId, { returnBuffer: true, save: false })
      if (data.found === false || !data.profile) {
        react?.('❌')
        return reply('❌ Akun tidak ditemukan. Periksa kembali Role ID dan Zone ID.')
      }
      const pr = data.profile
      const rank = pr.rank?.fullName || pr.rank?.name || '-'
      const caption =
        `🎮 *MOBILE LEGENDS PROFILE*\n\n` +
        `👤 Nama: ${pr.name || '-'}\n` +
        `🆔 ID: ${target.roleId} (${target.zoneId})\n` +
        `⭐ Level: ${num(pr.level)}\n` +
        `🏆 Rank: ${rank}\n` +
        (data.skins?.skins ? `🎭 Skin: ${num(data.skins.skins.length)}\n` : '')
      const buf = data.poster?.buffer
      if (buf) {
        await sock.sendMessage(from, { image: buf, caption }, { quoted: msg })
      } else {
        await reply(`${caption}\n_Poster gagal dibuat${data.errors?.poster ? ': ' + data.errors.poster : ''}._`)
      }
      react?.('✅')
    } catch (e) {
      console.error('[MLBBCARD]', e)
      react?.('❌')
      return reply(`❌ Gagal stalk MLBB: ${e.message}`)
    }
  }
}
