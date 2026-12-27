// .bj <taruhan> | .bj-join | .bj-start | .bj-hit | .bj-stand | .bj-double | .bj-hand | .bj-stop | .bj-top | .bj-help
// Port dari van (blackjack meja multi-pemain lawan dealer bot).
import _m102 from '../../lib/games/blackjack.js'
const { blackjackRun } = _m102
import _m103 from '../../lib/games/common.js'
const { isGroupAdmin } = _m103

const SUB = {
  bj: 'create', blackjack: 'create', 'bj-join': 'join', 'bj-start': 'start', 'bj-hit': 'hit', 'bj-stand': 'stand',
  'bj-double': 'double', 'bj-hand': 'hand', 'bj-stop': 'stop', 'bj-top': 'top', 'bj-help': 'help'
}

export default {
  platform: 'whatsapp',
  name: 'bj',
  alias: ['blackjack', ...Object.keys(SUB).filter((k) => k.startsWith('bj-'))],
  category: 'game',
  desc: 'Blackjack lawan dealer, bisa 6 pemain (taruhan koin)',
  group: true,

  async run({ sock, m, text, reply, command, isOwner }) {
    const sub = SUB[command] || 'create'
    const isAdmin = sub === 'start' || sub === 'stop' ? await isGroupAdmin(sock, m) : false
    await blackjackRun(m, { sock, text, jid: m.chat, reply, isAdmin, isOwner }, sub)
  }
}
