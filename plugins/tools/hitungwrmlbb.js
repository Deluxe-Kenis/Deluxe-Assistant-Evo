// .hitungwrmlbb <total_match> <wr_sekarang> <wr_target> — berapa win beruntun untuk capai target WR.
export default {
  name: 'hitungwrmlbb',
  category: 'tools',
  desc: 'Hitung win beruntun untuk capai target win rate MLBB',

  async run({ args, prefix, reply }) {
    if (args.length < 3) return reply(`*MLBB WINRATE CALC*\n\nFormat: ${prefix}hitungwrmlbb <match> <wr_skrg> <wr_target>\nContoh: ${prefix}hitungwrmlbb 500 52 65`)
    const [t, c, w] = args.map((a) => Number(String(a).replace('%', '').replace(',', '.')))
    if (![t, c, w].every(Number.isFinite)) return reply(`❌ Angka tidak valid. Contoh: ${prefix}hitungwrmlbb 500 52 65`)
    if (!Number.isInteger(t) || t <= 0 || c < 0 || c > 100 || w <= 0 || w > 100) return reply('❌ Match harus bilangan bulat > 0 dan win rate di rentang 0 - 100%.')

    let hasil
    if (w <= c) hasil = `🎉 Target ${w}% sudah tercapai (WR kamu ${c}%).`
    else if (w >= 100) hasil = '⚠️ Target 100% mustahil dicapai kalau sudah pernah kalah.'
    else {
      const need = Math.ceil((t * (w - c)) / (100 - w))
      hasil = `✧ Butuh: *${need} win beruntun*\n✧ Estimasi total match: *${t + need}*`
    }
    return reply(`*MLBB WINRATE CALC*\n✧ Total match: *${t}*\n✧ WR sekarang: *${c}%*\n✧ WR target: *${w}%*\n\n${hasil}`)
  }
}
