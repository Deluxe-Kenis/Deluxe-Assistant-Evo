// Tantangan 1vs1: duel kuis, tic tac toe, connect 4, suit. Mesin: lib/quiz/engine.js
import quiz from '../../lib/quiz/engine.js'
import _m105 from '../../lib/group/moderation.js'
const { targetsOf } = _m105
import _m106 from '../../lib/util.js'
const { digits } = _m106
import _m107 from '../../lib/games/store.js'
const { idOf } = _m107

const KIND = { duel: 'duel', ttt1v1: 'ttt', connect4: 'c4', suit: 'suit' }

export default {
  platform: 'whatsapp',
  name: 'duel',
  command: ['duel', 'ttt1v1', 'connect4', 'suit', 'terima', 'tolak'],
  multi: true,
  category: 'game',
  desc: 'Tantangan 1vs1',
  descs: {
    duel: 'Duel kuis 5 ronde: .duel @lawan [caklontong|math|...]',
    ttt1v1: 'Tic tac toe 1vs1: .ttt1v1 @lawan',
    connect4: 'Connect 4 1vs1: .connect4 @lawan',
    suit: 'Suit 1vs1: .suit @lawan',
    terima: 'Terima tantangan', tolak: 'Tolak tantangan'
  },

  async run({ sock, m, command, args, reply, prefix }) {
    if (command === 'terima') return quiz.respond(sock, m, true)
    if (command === 'tolak') return quiz.respond(sock, m, false)
    if (!m.isGroup) return reply('Tantangan 1vs1 hanya bisa di grup.')

    const game = args.map((a) => a.toLowerCase()).find((a) => quiz.GAMES[a]) || 'caklontong'
    const target = targetsOf(m, args)[0]
    if (!target) return reply(`Tag atau reply lawanmu.\nContoh: *${prefix}${command} @lawan${command === 'duel' ? ' caklontong' : ''}*`)

    // cocokkan semua bentuk id (nomor & LID) supaya pilihan di chat pribadi tetap dikenali
    const meta = await sock.groupMetadata(m.chat).catch(() => null)
    const idsFor = (jids) => {
      const set = new Set(jids.map((x) => digits(idOf(x))))
      const p = (meta?.participants || []).find((x) => [x.id, x.lid, x.phoneNumber].filter(Boolean).some((v) => set.has(digits(idOf(v)))))
      return p ? [p.id, p.lid, p.phoneNumber].filter(Boolean) : []
    }
    const mine = [m.sender, ...m.altIds]
    const p1 = quiz.player(m.sender, [...mine, ...idsFor(mine)], m.pushName)
    const p2 = quiz.player(target, idsFor([target]))
    if ([...p2.ids].some((x) => p1.ids.has(x))) return reply('Tidak bisa menantang diri sendiri.')
    const bot = [sock.user?.id, sock.user?.lid].filter(Boolean).map((x) => digits(idOf(x)))
    if (bot.some((x) => p2.ids.has(x))) return reply('Bot tidak ikut bertanding. Tag member lain.')

    return quiz.challenge(sock, m, KIND[command], p1, p2, { game })
  }
}
