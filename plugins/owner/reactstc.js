// cr: noxXza.exe (concepto ReactSticker) — portado al formato de plugin de Haimiya MD
// Reacción con sticker pegada al chat (messageAssociation tipo 11).
//   #addstc            (owner) responde a un sticker -> guardar en la base de datos
//   #delstc <cantidad> (owner) elimina stickers desde el principio de la lista
//   #clearstc          (owner) elimina todos los stickers
//   #reactstc <cantidad> (owner) responde al chat objetivo -> envía reacciones con stickers en bucle
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'

const DB = path.join(__dirname, '..', '..', 'database', 'reactstc.json')
const MAX_REACT = 100
const DELAY = 500
const KEYS = ['url', 'fileSha256', 'fileEncSha256', 'mediaKey', 'mimetype', 'directPath', 'fileLength', 'mediaKeyTimestamp', 'isAnimated', 'isAvatar']

const load = () => {
  try {
    if (!fs.existsSync(DB)) { fs.mkdirSync(path.dirname(DB), { recursive: true }); fs.writeFileSync(DB, '[]') }
    const d = JSON.parse(fs.readFileSync(DB, 'utf8'))
    return Array.isArray(d) ? d : []
  } catch { return [] }
}
const save = (l) => fs.writeFileSync(DB, JSON.stringify(l, null, 2))
const idOf = (j) => String(j || '').split('@')[0].split(':')[0]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const running = new Set()

// Buffer/Uint8Array -> base64 para guardarlo de forma segura como JSON
const pack = (v) => (v && typeof v === 'object' && (v.type === 'Buffer' || v instanceof Uint8Array || Buffer.isBuffer(v)))
  ? (v.data ? Buffer.from(v.data) : Buffer.from(v)).toString('base64') : v
const unpack = (st) => {
  const o = { ...st }
  for (const k of ['fileSha256', 'fileEncSha256', 'mediaKey']) if (typeof o[k] === 'string') o[k] = Buffer.from(o[k], 'base64')
  return o
}

export default {
  name: 'reactstc',
  command: ['reactstc', 'addstc', 'delstc', 'clearstc'],
  multi: true,
  category: 'owner',
  owner: true,
  desc: 'Reacción con sticker pegada al chat (reactstc/addstc/delstc/clearstc)',
  descs: {
    reactstc: 'Responde al chat objetivo y envía #reactstc <cantidad> — envía reacciones con stickers',
    addstc: 'Responde a un sticker para guardarlo en la base de datos de reacciones',
    delstc: 'Elimina stickers desde el principio de la lista: #delstc <cantidad>',
    clearstc: 'Elimina todos los stickers de reacción'
  },
  run: async ({ sock, m, command, args, prefix, reply }) => {
    const cmd = String(command).toLowerCase()
    const p = prefix || '.'

    if (cmd === 'addstc') {
      if (!m.quoted) return reply('Responde al sticker que quieres añadir')
      const qm = m.quoted.message || {}
      const inner = qm.stickerMessage || qm.ephemeralMessage?.message?.stickerMessage || qm.viewOnceMessage?.message?.stickerMessage
      if (!inner) return reply('Lo que respondiste no es un sticker')
      const st = {}
      for (const k of KEYS) if (inner[k] !== undefined && inner[k] !== null) st[k] = pack(inner[k])
      if (!st.mediaKey || !st.directPath) return reply('Datos del sticker incompletos, prueba con otro sticker')
      if (st.fileLength && typeof st.fileLength === 'object') st.fileLength = Number(st.fileLength.low ?? st.fileLength)
      if (st.mediaKeyTimestamp && typeof st.mediaKeyTimestamp === 'object') st.mediaKeyTimestamp = Number(st.mediaKeyTimestamp.low ?? st.mediaKeyTimestamp)
      const list = load()
      if (list.some((s) => s.fileSha256 === st.fileSha256)) return reply('Este sticker ya está en la base de datos')
      list.push(st); save(list)
      return reply(`¡Sticker añadido correctamente! Total de stickers: ${list.length}`)
    }

    if (cmd === 'delstc') {
      const list = load()
      if (!list.length) return reply('La base de datos de stickers está vacía')
      const n = parseInt(args[0], 10)
      if (isNaN(n) || n < 1) return reply(`Ejemplo: ${p}delstc 1`)
      if (n > list.length) return reply(`Solo hay ${list.length} stickers en la base de datos`)
      list.splice(0, n); save(list)
      return reply(`Se eliminaron ${n} stickers. Quedan: ${list.length}`)
    }

    if (cmd === 'clearstc') {
      const total = load().length
      if (!total) return reply('La base de datos de stickers ya está vacía')
      save([])
      return reply(`Se eliminaron todos los stickers (${total} stickers)`)
    }

    // reactstc
    if (!m.quoted) return reply('Responde al chat de la persona a la que quieres reaccionar con stickers')
    const stickers = load()
    if (!stickers.length) return reply(`La base de datos de stickers está vacía, añade primero con ${p}addstc`)
    const asked = parseInt(args[0], 10)
    if (isNaN(asked) || asked < 1) return reply(`Ejemplo: ${p}reactstc 30`)
    const n = Math.min(asked, MAX_REACT)
    if (running.has(m.chat)) return reply('Las reacciones con stickers en este chat siguen en curso, espera a que terminen.')

    const stanzaId = m.quoted.id
    const quotedSender = m.quoted.sender || m.contextInfo?.participant
    if (!stanzaId) return reply('No se pudo leer el mensaje respondido, intenta responder de nuevo.')
    const mine = [sock.user?.id, sock.user?.lid].filter(Boolean).map(idOf)
    const isMine = mine.includes(idOf(quotedSender))
    const targetKey = { remoteJid: m.chat, fromMe: isMine, id: stanzaId, ...(m.isGroup && !isMine ? { participant: quotedSender } : {}) }

    running.add(m.chat)
    let sent = 0
    try {
      for (let i = 0; i < n; i++) {
        await sock.relayMessage(m.chat, {
          messageContextInfo: { messageAssociation: { associationType: 11, parentMessageKey: targetKey } },
          stickerMessage: unpack(stickers[i % stickers.length])
        }, {})
        sent++
        if (i < n - 1) await sleep(DELAY)
      }
    } catch (e) {
      console.error('[REACTSTC]', e.message)
      return reply(`❌ Se detuvo en ${sent}/${n} reacciones: ${e.message}`)
    } finally { running.delete(m.chat) }
    if (asked > MAX_REACT) return reply(`ℹ️ Limitado a un máximo de ${MAX_REACT} reacciones por comando. Enviadas: ${sent}.`)
  }
}
