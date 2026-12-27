// Kuis tebak-tebakan & duel 1vs1. Satu permainan per chat.
// Jawaban diketik biasa (tanpa prefix) -> ditangkap handler.js lewat onText().
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import _m53 from '../games/store.js'
const { addCoin, save, idOf } = _m53
import _m54 from '../util.js'
const { digits } = _m54

const DATA = path.join(__dirname, 'data')
const cache = {}
const data = (name) => cache[name] || (cache[name] = JSON.parse(fs.readFileSync(path.join(DATA, name + '.json'), 'utf8')))

const GAMES = {
  caklontong: { title: '🤔 CAK LONTONG', desc: 'Teka-teki receh cak lontong' },
  asahotak: { title: '🧠 ASAH OTAK', desc: 'Pertanyaan asah otak' },
  siapakahaku: { title: '🕵️ SIAPAKAH AKU', desc: 'Tebak benda/sosok dari ciri-cirinya' },
  susunkata: { title: '🔤 SUSUN KATA', desc: 'Susun huruf acak jadi kata' },
  tebakkata: { title: '💬 TEBAK KATA', desc: 'Tebak kata dari petunjuk' },
  tekateki: { title: '❓ TEKA-TEKI', desc: 'Teka-teki lucu', alias: ['tebaktebakan'] },
  tebakkalimat: { title: '📜 LENGKAPI KALIMAT', desc: 'Lengkapi peribahasa/kalimat', alias: ['lengkapikalimat'] },
  tebakemoji: { title: '😄 TEBAK EMOJI', desc: 'Tebak dari rangkaian emoji' },
  tebakfilm: { title: '🎬 TEBAK FILM', desc: 'Tebak judul film' },
  tebakhewan: { title: '🐾 TEBAK HEWAN', desc: 'Tebak nama hewan' },
  tebaknegara: { title: '🌍 TEBAK NEGARA', desc: 'Tebak nama negara' },
  tebakprofesi: { title: '👷 TEBAK PROFESI', desc: 'Tebak nama profesi' },
  tebakgd: { title: '🔺 TEBAK GEOMETRY DASH', desc: 'Kuis Geometry Dash' },
  riddle: { title: '🧩 RIDDLE', desc: 'Riddle singkat' },
  kataacak: { title: '🔀 KATA ACAK', desc: 'Tebak kata yang hurufnya diacak' },
  tebakkimia: { title: '⚗️ TEBAK KIMIA', desc: 'Tebak lambang unsur' },
  tebakbenda: { title: '📦 TEBAK BENDA', desc: 'Tebak nama benda' },
  asmaulhusna: { title: '🕌 ASMAUL HUSNA', desc: 'Tebak Asmaul Husna dari artinya' },
  tebakml: { title: '⚔️ TEBAK HERO ML', desc: 'Tebak hero Mobile Legends', alias: ['tebakheroml'] },
  tebakgambar: { title: '🖼️ TEBAK GAMBAR', desc: 'Tebak gambar berkata', reward: 25 },
  tebakbendera: { title: '🚩 TEBAK BENDERA', desc: 'Tebak negara dari benderanya' },
  tebaklogo: { title: '🏷️ TEBAK LOGO', desc: 'Tebak merek dari logonya' },
  tebakgame: { title: '🎮 TEBAK GAME', desc: 'Tebak judul game dari gambar' },
  tebakmakanan: { title: '🍜 TEBAK MAKANAN', desc: 'Tebak makanan khas dari gambar' },
  math: { title: '➗ MATEMATIKA', desc: 'Hitung cepat: .math mudah|sedang|sulit', alias: ['matematika'] },
}

const rooms = new Map() // chat -> sesi
const rnd = (n) => Math.floor(Math.random() * n)
const pick = (arr) => arr[rnd(arr.length)]
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9\s-]/g, '').replace(/[-\s]+/g, ' ').trim()
const tag = (jid) => '@' + idOf(jid)
const idsOf = (m) => [m.sender, ...(m.altIds || [])].map((x) => digits(idOf(x))).filter(Boolean)
const isPlayer = (player, m) => idsOf(m).some((x) => player.ids.has(x))
const player = (jid, ids, name) => ({ jid, name, ids: new Set([jid, ...ids].map((x) => digits(idOf(x))).filter(Boolean)) })

const send = (sock, chat, text, mentions = [], quoted) =>
  sock.sendMessage(chat, { text, mentions }, quoted ? { quoted } : undefined)

function open(chat, room) { rooms.set(chat, room); return room }
function close(chat) {
  const r = rooms.get(chat)
  if (r) clearTimeout(r.timer)
  rooms.delete(chat)
  return r
}
function arm(room, chat, ms, fn) {
  clearTimeout(room.timer)
  room.timer = setTimeout(() => {
    if (rooms.get(chat) !== room) return
    Promise.resolve(fn()).catch((e) => console.error('[quiz:timer]', e.message))
  }, ms)
  room.timer.unref?.()
}

// ===== soal =====
function mathItem(level) {
  const L = { mudah: 0, sedang: 1, sulit: 2 }[level] ?? 0
  const r = (a, b) => a + rnd(b - a + 1)
  let q, a
  if (L === 0) { const x = r(5, 50), y = r(5, 50); q = `${x} + ${y}`; a = x + y }
  else if (L === 1) { const x = r(3, 15), y = r(3, 15), z = r(10, 99); q = `${x} × ${y} - ${z}`; a = x * y - z }
  else { const x = r(12, 40), y = r(12, 40), z = r(3, 12), k = r(3, 20); q = `${x} × ${y} + ${z * k} ÷ ${z}`; a = x * y + k }
  return { q: `Berapa *${q}* ?`, a: String(a), reward: [10, 20, 35][L] }
}
function question(game, level) {
  return game === 'math' ? mathItem(level) : pick(data(game))
}
const answers = (item) => [].concat(item.a)
function isCorrect(game, item, text) {
  if (game === 'math') return text.trim() === item.a
  const t = norm(text)
  if (!t) return false
  return answers(item).some((a) => {
    const n = norm(a)
    return n === t || (n.length > 4 && n.replace(/ /g, '') === t.replace(/ /g, ''))
  })
}
// mirip: hanya beda 1-2 huruf
function isClose(item, text) {
  const t = norm(text)
  return answers(item).some((a) => {
    const n = norm(a)
    if (n.length < 4 || Math.abs(n.length - t.length) > 2) return false
    let prev = Array.from({ length: t.length + 1 }, (_, i) => i)
    for (let i = 1; i <= n.length; i++) {
      const cur = [i]
      for (let j = 1; j <= t.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (n[i - 1] === t[j - 1] ? 0 : 1))
      prev = cur
    }
    return prev[t.length] <= (n.length > 8 ? 2 : 1)
  })
}
const mask = (answer, open) => String(answer).split('').map((c, i) => (c === ' ' || i < open || !/[a-z0-9]/i.test(c) ? c : '_')).join(' ')

async function postQuestion(sock, chat, room, header, quoted) {
  const { item } = room
  const body = `${header}\n\n${item.q || 'Gambar apa ini?'}\n\n⏱️ ${room.seconds} detik · ${room.footer}`
  if (!item.img) return send(sock, chat, body, room.mentions || [], quoted)
  return sock.sendMessage(chat, { image: { url: item.img }, caption: body, mentions: room.mentions || [] }, quoted ? { quoted } : undefined)
}

// ===== kuis biasa =====
async function startQuiz(sock, m, game, level) {
  if (rooms.has(m.chat)) return send(sock, m.chat, 'Masih ada permainan di chat ini. Jawab dulu atau ketik .nyerah', [], m.msg)
  const item = question(game, level)
  const reward = item.reward || GAMES[game].reward || 15
  const room = open(m.chat, { type: 'quiz', game, item, reward, hints: 0, seconds: 60, footer: `hadiah ${reward} koin · .hint · .nyerah` })
  try {
    await postQuestion(sock, m.chat, room, `*${GAMES[game].title}*`, m.msg)
  } catch (e) {
    close(m.chat)
    throw new Error('Soal gagal dikirim (gambar mungkin sudah tidak tersedia), coba lagi.')
  }
  arm(room, m.chat, room.seconds * 1000, () => {
    close(m.chat)
    return send(sock, m.chat, `⏰ Waktu habis!\nJawaban: *${answers(item)[0]}*${item.d ? '\n' + item.d : ''}`)
  })
}

// ===== family 100 =====
function boardText(room) {
  return room.item.a.map((a, i) => `${i + 1}. ${room.found[i] ? `${a} ✅ ${tag(room.found[i])}` : '.....'}`).join('\n')
}
async function startFamily(sock, m) {
  if (rooms.has(m.chat)) return send(sock, m.chat, 'Masih ada permainan di chat ini. Jawab dulu atau ketik .nyerah', [], m.msg)
  const item = pick(data('family100'))
  const room = open(m.chat, { type: 'family', item, found: {} })
  await send(sock, m.chat, `👨‍👩‍👧 *FAMILY 100*\n\n${item.q}\n\n${boardText(room)}\n\n⏱️ 3 menit · 10 koin per jawaban · .nyerah`, [], m.msg)
  arm(room, m.chat, 180000, () => {
    close(m.chat)
    return send(sock, m.chat, `⏰ Waktu habis!\n\n${item.q}\n${item.a.map((a, i) => `${i + 1}. ${a}`).join('\n')}`)
  })
}

// ===== tantangan 1vs1 =====
const KINDS = { duel: '⚔️ DUEL KUIS', ttt: '❌⭕ TIC TAC TOE', c4: '🔴🟡 CONNECT 4', suit: '✊✌️✋ SUIT' }

async function challenge(sock, m, kind, p1, p2, opts = {}) {
  if (rooms.has(m.chat)) return send(sock, m.chat, 'Masih ada permainan di chat ini. Selesaikan dulu atau ketik .nyerah', [], m.msg)
  const room = open(m.chat, { type: 'wait', kind, p1, p2, opts })
  const extra = kind === 'duel' ? ` (${GAMES[opts.game].title}, 5 ronde)` : ''
  await send(sock, m.chat, `*${KINDS[kind]}*${extra}\n\n${tag(p1.jid)} menantang ${tag(p2.jid)}!\n\n${tag(p2.jid)} ketik *.terima* atau *.tolak* (60 detik)`, [p1.jid, p2.jid], m.msg)
  arm(room, m.chat, 60000, () => { close(m.chat); return send(sock, m.chat, 'Tantangan kedaluwarsa.') })
}

async function respond(sock, m, yes) {
  const room = rooms.get(m.chat)
  if (!room || room.type !== 'wait') return send(sock, m.chat, 'Tidak ada tantangan yang menunggu.', [], m.msg)
  if (!isPlayer(room.p2, m)) return send(sock, m.chat, 'Tantangan ini bukan buat kamu.', [], m.msg)
  if (!yes) { close(m.chat); return send(sock, m.chat, 'Tantangan ditolak.', [], m.msg) }
  const { kind, p1, p2, opts } = room
  if (kind === 'duel') {
    Object.assign(room, { type: 'duel', game: opts.game, score: [0, 0], round: 0, total: 5, seconds: 45, mentions: [p1.jid, p2.jid] })
    return nextRound(sock, m.chat, room, '')
  }
  if (kind === 'suit') {
    Object.assign(room, { type: 'suit', choice: [null, null] })
    await send(sock, m.chat, `Suit dimulai! ${tag(p1.jid)} dan ${tag(p2.jid)}, kirim *batu*, *gunting*, atau *kertas* lewat *chat pribadi* ke bot ini (90 detik).`, [p1.jid, p2.jid], m.msg)
    return arm(room, m.chat, 90000, () => { close(m.chat); return send(sock, m.chat, '⏰ Suit batal, pilihan tidak lengkap.') })
  }
  const cells = kind === 'ttt' ? 9 : 42
  Object.assign(room, { type: kind, board: Array(cells).fill(0), turn: 0 })
  return sendBoard(sock, m.chat, room, '')
}

async function nextRound(sock, chat, room, note) {
  if (room.round >= room.total) {
    close(chat)
    const [a, b] = room.score
    const win = a === b ? null : a > b ? room.p1 : room.p2
    let end = `${note}🏁 *DUEL SELESAI*\n${tag(room.p1.jid)}: ${a}\n${tag(room.p2.jid)}: ${b}\n\n`
    if (win) { addCoin(win.jid, 100, win.name); save(); end += `🏆 Pemenang: ${tag(win.jid)} (+100 koin)` } else end += '🤝 Seri!'
    return send(sock, chat, end, room.mentions)
  }
  room.round++
  room.item = question(room.game, pick(['mudah', 'sedang']))
  room.footer = 'siapa cepat dia dapat · .nyerah'
  try {
    await postQuestion(sock, chat, room, `${note}*Ronde ${room.round}/${room.total}* · ${tag(room.p1.jid)} ${room.score[0]} - ${room.score[1]} ${tag(room.p2.jid)}`)
  } catch (e) {
    close(chat)
    return send(sock, chat, 'Duel dihentikan: soal gagal dikirim.')
  }
  arm(room, chat, room.seconds * 1000, () => nextRound(sock, chat, room, `⏰ Waktu habis! Jawaban: *${answers(room.item)[0]}*\n\n`))
}

// ===== papan TTT & Connect 4 =====
const NUM = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣']
function drawBoard(room) {
  if (room.type === 'ttt') {
    const c = room.board.map((v, i) => (v === 1 ? '❌' : v === 2 ? '⭕' : NUM[i]))
    return [0, 3, 6].map((i) => c.slice(i, i + 3).join('')).join('\n')
  }
  const c = room.board.map((v) => (v === 1 ? '🔴' : v === 2 ? '🟡' : '⚪'))
  return [0, 1, 2, 3, 4, 5].map((r) => c.slice(r * 7, r * 7 + 7).join('')).join('\n') + '\n' + NUM.slice(0, 7).join('')
}
function hasLine(board, w, h, need, v) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      let k = 0
      while (k < need) {
        const cx = x + dx * k, cy = y + dy * k
        if (cx < 0 || cy < 0 || cx >= w || cy >= h || board[cy * w + cx] !== v) break
        k++
      }
      if (k === need) return true
    }
  }
  return false
}
async function sendBoard(sock, chat, room, note) {
  const p = [room.p1, room.p2][room.turn]
  const marks = room.type === 'ttt' ? ['❌', '⭕'] : ['🔴', '🟡']
  await send(sock, chat, `${note}${drawBoard(room)}\n\nGiliran ${marks[room.turn]} ${tag(p.jid)}\nKetik angka *1-${room.type === 'ttt' ? 9 : 7}* · .nyerah`, [p.jid])
  arm(room, chat, 120000, () => {
    const winner = [room.p1, room.p2][1 - room.turn]
    return finish(sock, chat, winner, `⏰ ${tag(p.jid)} kelamaan.`, [p.jid])
  })
}
async function finish(sock, chat, winner, note, mentions = []) {
  close(chat)
  if (!winner) return send(sock, chat, `${note}\n🤝 Seri!`, mentions)
  addCoin(winner.jid, 50, winner.name); save()
  return send(sock, chat, `${note}\n🏆 Pemenang: ${tag(winner.jid)} (+50 koin)`, [...mentions, winner.jid])
}
async function move(sock, m, room, n) {
  const p = [room.p1, room.p2][room.turn]
  if (!isPlayer(p, m)) return false
  const mark = room.turn + 1
  const w = room.type === 'ttt' ? 3 : 7
  if (room.type === 'ttt') {
    if (n < 1 || n > 9 || room.board[n - 1]) return false
    room.board[n - 1] = mark
  } else {
    if (n < 1 || n > 7) return false
    let row = 5
    while (row >= 0 && room.board[row * 7 + n - 1]) row--
    if (row < 0) { await send(sock, m.chat, 'Kolom itu sudah penuh.', [], m.msg); return true }
    room.board[row * 7 + n - 1] = mark
  }
  if (hasLine(room.board, w, room.type === 'ttt' ? 3 : 6, room.type === 'ttt' ? 3 : 4, mark)) await finish(sock, m.chat, p, drawBoard(room))
  else if (room.board.every(Boolean)) await finish(sock, m.chat, null, drawBoard(room))
  else { room.turn = 1 - room.turn; await sendBoard(sock, m.chat, room, '') }
  return true
}

// ===== suit =====
const SUIT = { batu: '✊', gunting: '✌️', kertas: '✋' }
const beats = { batu: 'gunting', gunting: 'kertas', kertas: 'batu' }
async function suitChoice(sock, m, text) {
  for (const [chat, room] of rooms) {
    if (room.type !== 'suit') continue
    const i = [room.p1, room.p2].findIndex((p) => isPlayer(p, m))
    if (i < 0 || room.choice[i]) continue
    room.choice[i] = text
    await send(sock, m.chat, `Pilihan ${SUIT[text]} diterima.`, [], m.msg)
    const [a, b] = room.choice
    if (a && b) {
      const winner = a === b ? null : beats[a] === b ? room.p1 : room.p2
      await finish(sock, chat, winner, `${tag(room.p1.jid)} ${SUIT[a]}  vs  ${SUIT[b]} ${tag(room.p2.jid)}`, [room.p1.jid, room.p2.jid])
    }
    return true
  }
  return false
}

// ===== hint & nyerah =====
async function hint(sock, m) {
  const room = rooms.get(m.chat)
  if (!room || room.type !== 'quiz') return send(sock, m.chat, 'Tidak ada soal yang bisa dibantu.', [], m.msg)
  const a = String(answers(room.item)[0])
  room.hints = Math.min(room.hints + 1, 3)
  const shown = Math.min(room.hints, Math.max(1, a.length - 2))
  return send(sock, m.chat, `💡 ${a.length > 2 ? mask(a, shown) : mask(a, 0)}`, [], m.msg)
}
async function surrender(sock, m) {
  const room = rooms.get(m.chat)
  if (!room) return send(sock, m.chat, 'Tidak ada permainan di chat ini.', [], m.msg)
  if (room.p1) {
    const i = [room.p1, room.p2].findIndex((p) => isPlayer(p, m))
    if (i < 0) return send(sock, m.chat, 'Hanya pemain yang bisa menyerah.', [], m.msg)
    if (room.type === 'wait') { close(m.chat); return send(sock, m.chat, 'Tantangan dibatalkan.', [], m.msg) }
    return finish(sock, m.chat, i ? room.p1 : room.p2, `🏳️ ${tag([room.p1, room.p2][i].jid)} menyerah.`, [[room.p1, room.p2][i].jid])
  }
  close(m.chat)
  const ans = room.type === 'family' ? room.item.a.map((a, i) => `${i + 1}. ${a}`).join('\n') : `*${answers(room.item)[0]}*${room.item.d ? '\n' + room.item.d : ''}`
  return send(sock, m.chat, `🏳️ Menyerah. Jawaban:\n${ans}`, [], m.msg)
}

// ===== teks tanpa prefix. true = sudah dipakai permainan =====
async function onText(sock, m) {
  if (!rooms.size) return false
  const raw = String(m.text || '').trim()
  if (!raw) return false
  const low = raw.toLowerCase()
  if (!m.isGroup && Object.hasOwn(SUIT, low) && await suitChoice(sock, m, low)) return true
  const room = rooms.get(m.chat)
  if (!room) return false
  if (room.type === 'ttt' || room.type === 'c4') return /^[1-9]$/.test(raw) ? move(sock, m, room, Number(raw)) : false

  if (room.type === 'family') {
    const i = room.item.a.findIndex((a, k) => !room.found[k] && norm(a) === norm(raw))
    if (i < 0) return false
    room.found[i] = m.sender
    addCoin(m.sender, 10, m.pushName); save()
    const done = Object.keys(room.found).length === room.item.a.length
    if (done) close(m.chat)
    await send(sock, m.chat, `👨‍👩‍👧 ${room.item.q}\n\n${boardText(room)}${done ? '\n\n🎉 Semua jawaban terbongkar!' : ''}`, Object.values(room.found), m.msg)
    return true
  }

  if (room.type !== 'quiz' && room.type !== 'duel') return false
  const idx = room.type === 'duel' ? [room.p1, room.p2].findIndex((p) => isPlayer(p, m)) : 0
  if (idx < 0) return false
  if (!isCorrect(room.game, room.item, raw)) {
    if (room.game !== 'math' && isClose(room.item, raw)) { await send(sock, m.chat, 'Dikit lagi! 🔥', [], m.msg); return true }
    return false
  }
  clearTimeout(room.timer)
  const item = room.item
  if (room.type === 'duel') {
    room.score[idx]++
    await nextRound(sock, m.chat, room, `✅ ${tag(m.sender)} benar: *${answers(item)[0]}*\n\n`)
    return true
  }
  close(m.chat)
  addCoin(m.sender, room.reward, m.pushName); save()
  await send(sock, m.chat, `✅ *Benar!* ${tag(m.sender)} +${room.reward} koin\nJawaban: *${answers(item)[0]}*${item.d ? '\n' + item.d : ''}`, [m.sender], m.msg)
  return true
}

const _exports = { GAMES, KINDS, rooms, data, startQuiz, startFamily, challenge, respond, hint, surrender, onText, player, close }

export default _exports
export { _exports as 'module.exports' }
