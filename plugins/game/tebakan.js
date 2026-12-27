// Kuis tebak-tebakan (bank soal dari Haimiya MD). Mesin: lib/quiz/engine.js
import quiz from '../../lib/quiz/engine.js'

const names = Object.keys(quiz.GAMES)
const byName = {}
for (const [k, g] of Object.entries(quiz.GAMES)) for (const n of [k, ...(g.alias || [])]) byName[n] = k
const hidden = Object.values(quiz.GAMES).flatMap((g) => g.alias || [])
const descs = Object.fromEntries(names.map((k) => [k, quiz.GAMES[k].desc]))

export default {
  platform: 'whatsapp',
  name: 'tebakan',
  command: [...names, ...hidden, 'family100', 'hint', 'nyerah'],
  multi: true,
  hidden,
  category: 'game',
  desc: 'Kuis tebak-tebakan',
  descs: { ...descs, family100: 'Survei Family 100', hint: 'Bantuan untuk soal kuis', nyerah: 'Menyerah dari kuis / duel' },

  async run({ sock, m, command, args }) {
    if (command === 'hint') return quiz.hint(sock, m)
    if (command === 'nyerah') return quiz.surrender(sock, m)
    if (command === 'family100') return quiz.startFamily(sock, m)
    return quiz.startQuiz(sock, m, byName[command], String(args[0] || '').toLowerCase())
  }
}
