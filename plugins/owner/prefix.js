// .addprefix <simbol>   .delprefix <simbol>   .listprefix — kelola prefix perintah (config 'prefix').
import config from '../../lib/config.js'

const now = () => [].concat(config.get('prefix') || ['.']).map(String).filter(Boolean)

export default {
  name: 'addprefix',
  alias: ['delprefix', 'listprefix'],
  category: 'owner',
  owner: true,
  desc: 'Tambah / hapus / lihat prefix perintah',

  async run({ command, text, prefix, reply }) {
    const cur = now()
    const arg = String(text || '').trim()

    if (command === 'listprefix') {
      return reply(`📋 *DAFTAR PREFIX*\n\nPrefix aktif: *${cur.join('  ')}*\nTotal: *${cur.length}*`)
    }

    if (command === 'addprefix') {
      if (!arg) return reply(`📝 *TAMBAH PREFIX*\n\nGunakan: ${prefix}addprefix [simbol]\nContoh: ${prefix}addprefix ~\n\nPrefix 1-2 karakter, bukan huruf/angka.\nAktif sekarang: ${cur.join(' ')}`)
      if (arg.length > 2 || /\s/.test(arg)) return reply('❌ Prefix maksimal 2 karakter dan tanpa spasi!')
      if (/[a-z0-9]/i.test(arg)) return reply('❌ Prefix tidak boleh huruf/angka (bisa memicu perintah dari obrolan biasa).')
      if (cur.includes(arg)) return reply(`❌ Prefix *${arg}* sudah ada!`)
      config.set('prefix', [...cur, arg])
      return reply(`✅ Prefix *${arg}* ditambahkan!\n\nPrefix aktif: ${[...cur, arg].join(' ')}`)
    }

    // delprefix
    if (!arg) return reply(`📝 *HAPUS PREFIX*\n\nPrefix aktif: ${cur.join(' ')}\n\nGunakan: ${prefix}delprefix [simbol]`)
    if (!cur.includes(arg)) return reply(`❌ Prefix *${arg}* tidak ditemukan!`)
    if (cur.length <= 1) return reply('❌ Tidak bisa menghapus prefix terakhir (bot jadi tidak bisa dipanggil).')
    const next = cur.filter((p) => p !== arg)
    config.set('prefix', next)
    return reply(`✅ Prefix *${arg}* dihapus.\n\nPrefix aktif: ${next.join(' ')}`)
  }
}
