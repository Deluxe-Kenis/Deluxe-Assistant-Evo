// Código de vinculación: visualización, backoff y solicitud de código
import readline from 'readline'
import banner from '../lib/banner.js'
import { pairCode } from './pairlock.js'

// ── Ayudantes ANSI (inline, sin dependencias extra) — portados de Reze MD ─────
const pc = {
  pink:   (t) => `\u001b[1;38;2;255;110;199m${t}\u001b[0m`,
  purple: (t) => `\u001b[1;38;2;192;132;252m${t}\u001b[0m`,
  blue:   (t) => `\u001b[1;38;2;96;165;250m${t}\u001b[0m`,
  teal:   (t) => `\u001b[1;38;2;127;255;212m${t}\u001b[0m`,
  yellow: (t) => `\u001b[1;38;2;251;191;36m${t}\u001b[0m`,
  red:    (t) => `\u001b[1;38;2;248;113;113m${t}\u001b[0m`,
  dim:    (t) => `\u001b[38;2;156;163;175m${t}\u001b[0m`
}

/** Caja de código de vinculación con degradado — portada de Reze MD */
function pairingBox(code) {
  const pretty = String(code).match(/.{1,4}/g)?.join('-') || String(code)
  const palette = [[255,110,199],[192,132,252],[96,165,250],[127,255,212]]
  const grad = [...pretty].map((ch, i) => {
    if (ch === '-') return pc.dim(ch)
    const t = i / Math.max(1, pretty.length - 1)
    const seg = Math.min(palette.length - 2, Math.floor(t * (palette.length - 1)))
    const f = t * (palette.length - 1) - seg
    const a = palette[seg], b = palette[seg + 1]
    const c = a.map((v, k) => Math.round(v + (b[k] - v) * f))
    return `\u001b[1;38;2;${c[0]};${c[1]};${c[2]}m${ch}\u001b[0m`
  }).join('')
  const title = 'CÓDIGO DE VINCULACIÓN'
  const inner = Math.max(title.length, pretty.length) + 4
  const padTo = (plain) => ' '.repeat(Math.max(0, inner - plain.length))
  const line = (c) => pc.teal('│') + c + pc.teal('│')
  return [
    '',
    pc.teal('╭' + '─'.repeat(inner) + '╮'),
    line(pc.pink('  ' + title + padTo('  ' + title))),
    line('  ' + grad + ' '.repeat(Math.max(0, inner - 2 - pretty.length))),
    pc.teal('╰' + '─'.repeat(inner) + '╯')
  ].join('\n')
}

// ── Ayudante readline — compatible con panel Pterodactyl (sin terminal) ─────
const ask = (q) => new Promise((res) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: false })
  rl.question(q, (a) => { rl.close(); res(a) })
})

// ── Estado de backoff del pairing ─────────────────────────────────────────────
const PAIR_MAX_ATTEMPTS = 5     // rendirse tras ese número de fallos seguidos; 0 = sin límite
const PAIR_BASE_MS      = 4000  // retraso inicial (ms)
const PAIR_MAX_MS       = 60000 // tope 60 s
let pairAttempts  = 0
let pairDelay     = PAIR_BASE_MS
let pairNumber    = ''          // se recuerda al reconectar para no volver a preguntar

function nextPairDelay() {
  const jitter = 1 + (Math.random() * 0.4 - 0.2) // 0.8 – 1.2
  pairDelay = Math.min(PAIR_MAX_MS, pairDelay * 2 * jitter)
  return Math.round(pairDelay)
}

function resetPair() {
  pairAttempts = 0
  pairDelay    = PAIR_BASE_MS
}
// ─────────────────────────────────────────────────────────────────────────────

export { resetPair }
export function clearPairNumber() { pairNumber = '' }

export async function getPairingNumber() {
  if (!pairNumber) {
    pairNumber = banner.cleanNumber(process.env.PAIRING_NUMBER || global.pairingNumber || '') ||
      banner.cleanNumber(global.botNumber) || await banner.askNumber(ask)
  }
  return pairNumber
}

export async function requestPairing(sock) {
    // El número puede ponerse en settings.js (global.pairingNumber o global.botNumber)
    // o en la variable PAIRING_NUMBER — no hace falta escribirlo en consola en cada reinicio
    let input = process.env.PAIRING_NUMBER || global.pairingNumber || ''
    if (!pairNumber) {
      pairNumber = banner.cleanNumber(input) || banner.cleanNumber(global.botNumber) || ''
    }
    if (!pairNumber) {
      pairNumber = await banner.askNumber(ask)
    }

    const tryPairing = async () => {
      pairAttempts++

      if (PAIR_MAX_ATTEMPTS > 0 && pairAttempts > PAIR_MAX_ATTEMPTS) {
        console.error(
          pc.red(`[pairing] falló ${PAIR_MAX_ATTEMPTS} veces seguidas — reinicia manualmente para intentar de nuevo.`)
        )
        return
      }

      try {
        const custom = String(global.customPairing || pairCode()).toUpperCase()
        const code = await sock.requestPairingCode(
          pairNumber,
          /^[A-Z0-9]{8}$/.test(custom) ? custom : undefined
        )
        // Usar pairingBox estilo Rzplus aquí, con respaldo al banner.pairing original
        console.log(pairingBox(code))
        console.log(
          pc.blue('📲 Abre ') +
          pc.purple('WhatsApp > Dispositivos vinculados > Vincular con número de teléfono') +
          pc.blue(', ingresa el código de arriba.')
        )
        console.log(pc.yellow('⏳ El código vence pronto, ingrésalo de inmediato.\n'))
        resetPair() // éxito → reiniciar backoff
      } catch (e) {
        const msg = String(e.message || '').toLowerCase()
        const isRateLimit = msg.includes('rate') || msg.includes('overlimit') || msg.includes('429')

        if (isRateLimit) {
          const wait = nextPairDelay()
          console.error(
            pc.yellow(
              `[pairing] límite de intentos — intento ${pairAttempts}` +
              (PAIR_MAX_ATTEMPTS ? `/${PAIR_MAX_ATTEMPTS}` : '') +
              `, reintentando en ${(wait / 1000).toFixed(1)} s…`
            )
          )
          setTimeout(tryPairing, wait)
        } else {
          console.error(pc.red('[pairing] ' + e.message))
          // otro error — reintentar tras el retraso inicial
          setTimeout(tryPairing, PAIR_BASE_MS)
        }
      }
    }

    // Esperar a que termine el handshake antes de pedir el código
    setTimeout(tryPairing, PAIR_BASE_MS)
}
