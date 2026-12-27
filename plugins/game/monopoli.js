// .monopoli [taruhan] | -join | -start | -roll | -beli | -lewat | -bangun <kota> | -jual <kota> | -bayar | -board | -stop | -help
// Port dari van (Monopoli Nusantara 2-6 pemain).
import _m110 from '../../lib/games/monopoli.js'
const { monopoliRun } = _m110
import _m111 from '../../lib/games/common.js'
const { makeA, save } = _m111

const SUB = {
  monopoli: 'create', 'monopoli-join': 'join', 'monopoli-start': 'start', 'monopoli-roll': 'roll', 'monopoli-beli': 'beli',
  'monopoli-lewat': 'lewat', 'monopoli-bangun': 'bangun', 'monopoli-jual': 'jual', 'monopoli-bayar': 'bayar',
  'monopoli-board': 'board', 'monopoli-stop': 'stop', 'monopoli-help': 'help'
}

export default {
  platform: 'whatsapp',
  name: 'monopoli',
  alias: Object.keys(SUB).filter((k) => k !== 'monopoli'),
  category: 'game',
  desc: 'Main Monopoli Nusantara 2-6 pemain (taruhan koin opsional)',
  group: true,

  async run(ctx) {
    const sub = SUB[ctx.command] || 'help'
    const A = await makeA(ctx, { admin: sub === 'start' || sub === 'stop' })
    try { await monopoliRun(A, sub) } finally { save() }
  }
}
