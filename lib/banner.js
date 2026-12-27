// Tampilan terminal Haimiya MD: banner ANSI, prompt nomor, kotak pairing code.
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import config from './config.js'

const GLYPH = {
  K: ['██╗  ██╗', '██║ ██╔╝', '█████╔╝ ', '██╔═██╗ ', '██║  ██╗', '╚═╝  ╚═╝'],
  U: ['██╗   ██╗', '██║   ██║', '██║   ██║', '██║   ██║', '╚██████╔╝', ' ╚═════╝ '],
  R: ['██████╗ ', '██╔══██╗', '██████╔╝', '██╔══██╗', '██║  ██║', '╚═╝  ╚═╝'],
  E: ['███████╗', '██╔════╝', '█████╗  ', '██╔══╝  ', '███████╗', '╚══════╝'],
  C: [' ██████╗', '██╔════╝', '██║     ', '██║     ', '╚██████╗', ' ╚═════╝'],
  H: ['██╗  ██╗', '██║  ██║', '███████║', '██╔══██║', '██║  ██║', '╚═╝  ╚═╝'],
  A: [' █████╗ ', '██╔══██╗', '███████║', '██╔══██║', '██║  ██║', '╚═╝  ╚═╝'],
  Z: ['███████╗', '╚══███╔╝', '  ███╔╝ ', ' ███╔╝  ', '███████╗', '╚══════╝'],
  M: ['███╗   ███╗', '████╗ ████║', '██╔████╔██║', '██║╚██╔╝██║', '██║ ╚═╝ ██║', '╚═╝     ╚═╝'],
  D: ['██████╗ ', '██╔══██╗', '██║  ██║', '██║  ██║', '██████╔╝', '╚═════╝ '],
  N: ['███╗   ██╗', '████╗  ██║', '██╔██╗ ██║', '██║╚██╗██║', '██║ ╚████║', '╚═╝  ╚═══╝']
}

const W = 40 // lebar tampilan, muat di console HP
const PALETTE = [[255, 110, 199], [192, 132, 252], [96, 165, 250], [127, 255, 212]]
const color = process.env.NO_COLOR ? (r, g, b, s) => s : (r, g, b, s) => `\x1b[1;38;2;${r};${g};${b}m${s}\x1b[0m`
const pink = (s) => color(255, 110, 199, s)
const teal = (s) => color(127, 255, 212, s)
const dim = (s) => color(150, 150, 170, s)
const red = (s) => color(248, 113, 113, s)

function at(t) {
  const x = Math.min(0.999, Math.max(0, t)) * (PALETTE.length - 1)
  const i = Math.floor(x)
  return PALETTE[i].map((v, k) => Math.round(v + (PALETTE[i + 1][k] - v) * (x - i)))
}
const grad = (s, shift = 0) => [...s].map((ch, i) => ch === ' ' ? ch : color(...at(i / (s.length - 1 || 1) * 0.85 + shift), ch)).join('')
const center = (s) => ' '.repeat(Math.max(0, Math.floor((W - [...s].length) / 2))) + s

function word(text) {
  return Array.from({ length: 6 }, (_, r) => [...text].map((c) => GLYPH[c][r]).join(''))
    .map((row, r) => grad(center(row), r * 0.03))
}

let shown = false
function print() {
  if (shown || process.env.NO_BANNER) return
  shown = true
  // Opsional: taruh seni ANSI sendiri di assets/banner.ansi, tampil di atas tulisan
  let art = ''
  try { art = fs.readFileSync(path.join(__dirname, '..', 'assets', 'banner.ansi'), 'utf8') } catch {}
  const info = (k, v) => '  ' + pink('◆ ') + dim(k.padEnd(8)) + teal(String(v))
  console.log([
    '', art,
    grad(center('✦ ･ﾟ: *✧･ﾟ:*  (=^･ω･^=)  *:･ﾟ✧*:･ﾟ✦')),
    ...word('KURE'),
    ...word('ZA'),
    grad('━'.repeat(W)),
    info('Bot', config.get('botName') || 'Haimiya MD'),
    info('Owner', config.get('ownerName') || '-'),
    info('Credit', config.get('credit') || 'Haimiya MD'),
    info('Node', process.version),
    grad('━'.repeat(W))
  ].join('\n'))
}

function box(title, lines) {
  const inner = W - 2
  const row = (plain, painted) => {
    const left = Math.floor((inner - plain.length) / 2)
    return teal('┃') + ' '.repeat(left) + painted + ' '.repeat(inner - left - plain.length) + teal('┃')
  }
  return [
    '',
    teal('┏' + '━'.repeat(inner) + '┓'),
    row(title, pink(title)),
    teal('┣' + '━'.repeat(inner) + '┫'),
    ...lines.map(([plain, paint = dim]) => row(plain, paint(plain))),
    teal('┗' + '━'.repeat(inner) + '┛')
  ].join('\n')
}

// 0812... / +62 812-... -> 62812...  ; return '' kalau tidak valid
function cleanNumber(input) {
  let n = String(input || '').replace(/\D/g, '')
  if (n.startsWith('0')) n = '62' + n.slice(1)
  return n.length >= 10 && n.length <= 15 && !n.startsWith('0') ? n : ''
}

async function askNumber(ask) {
  console.log(box('MASUKKAN NOMOR WHATSAPP BOT', [['Contoh: 628123456789'], ['Awalan 08 otomatis jadi 628']]))
  for (;;) {
    // newline setelah prompt: console panel (Pterodactyl) hanya menampilkan baris utuh
    const num = cleanNumber(await ask(pink('╰┈➤ ') + teal('Nomor kamu:') + '\n'))
    if (num) { console.log(teal('  ✔ Nomor diterima: +' + num)); return num }
    console.log(red('  ✖ Nomor tidak valid, coba lagi.'))
  }
}

function pairing(code) {
  const pretty = (String(code).match(/.{1,4}/g) || [String(code)]).join(' - ')
  console.log(box('PAIRING CODE', [[''], [pretty, grad], ['']]))
  console.log([
    dim('  1. Buka WhatsApp > Perangkat tertaut'),
    dim('  2. Tautkan dengan nomor telepon'),
    dim('  3. Masukkan kode di atas'), ''
  ].join('\n'))
}

const _exports = { print, askNumber, pairing, cleanNumber }

export default _exports
export { _exports as 'module.exports' }
