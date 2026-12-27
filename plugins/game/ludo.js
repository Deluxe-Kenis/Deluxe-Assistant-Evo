// .ludo [taruhan] | .ludo-join | .ludo-start | .ludo-roll | .ludo-move <1-4> | .ludo-board | .ludo-stop | .ludo-help
// Port dari van. Satu command = satu plugin; sub-perintah dibaca dari ctx.command.
import _m108 from '../../lib/games/ludo.js'
const { ludoRun } = _m108
import _m109 from '../../lib/games/common.js'
const { makeA, save } = _m109

const SUB = { ludo: 'create', 'ludo-join': 'join', 'ludo-start': 'start', 'ludo-roll': 'roll', 'ludo-move': 'move', 'ludo-board': 'board', 'ludo-stop': 'stop', 'ludo-help': 'help' }

export default {
  platform: 'whatsapp',
  name: 'ludo',
  alias: ['ludo-join', 'ludo-start', 'ludo-roll', 'ludo-move', 'ludo-board', 'ludo-stop', 'ludo-help'],
  category: 'game',
  desc: 'Main Ludo 2-4 pemain (taruhan koin opsional)',
  group: true,

  async run(ctx) {
    const sub = SUB[ctx.command] || 'help'
    const A = await makeA(ctx, { admin: sub === 'start' || sub === 'stop' })
    try { await ludoRun(A, sub) } finally { save() }
  }
}
