/*
 * Nombre del plugin: intro
 * Creador: JoooTzyh
 * Modificado para Lulli Bot, portado a Haimiya (CommonJS, store JSON propio)
 * Canal: https://whatsapp.com/channel/0029VbCMK1N35fLocOdiz00T
 *
 * Uso   : .setintro <texto>   -> cambia la tarjeta de presentación del grupo (admin del grupo / owner)
 *         .intro              -> muestra la tarjeta de presentación
 * La tarjeta rich (botón de copiar) se intenta con AIRich si la librería de baileys lo tiene; si no, cae a texto normal.
 */
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'

const FILE = path.join(__dirname, '..', '..', 'database', 'intro.json')
const DEFAULT_INTRO =
  '┌──── ✿ TARJETA DE PRESENTACIÓN ✿ ────┐\n│ Nombre :\n│ Edad   :\n│ Curso  :\n│ Origen :\n├──────────────────────────┤\n│  ¡Espero que te sientas a gusto! 🐣  │\n└──────────────────────────┘'

function read() {
  try { const o = JSON.parse(fs.readFileSync(FILE, 'utf8')); return o && typeof o === 'object' ? o : {} } catch { return {} }
}
function write(o) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.writeFileSync(FILE, JSON.stringify(o, null, 2))
}

const num = (jid) => String(jid || '').split('@')[0].split(':')[0]
const isAdminRole = (p) => p?.admin === 'admin' || p?.admin === 'superadmin'
const matches = (p, ids) => [p.id, p.lid, p.jid, p.phoneNumber].some((x) => x && ids.has(num(x)))

async function senderIsAdmin(sock, m) {
  const meta = await sock.groupMetadata(m.chat).catch(() => null)
  if (!meta) return false
  const ids = new Set([num(m.sender), ...(m.altIds || []).map(num)].filter(Boolean))
  return !!meta.participants?.some((p) => matches(p, ids) && isAdminRole(p))
}

async function sendRich(sock, m, body) {
  const mod = await import('@whiskeysockets/baileys')
  if (typeof mod.AIRich !== 'function') throw new Error('AIRich no está disponible en esta librería de baileys')
  const rich = new mod.AIRich(sock)
  rich.addSection({
    view_model: {
      __typename: 'GenAIAddonActionLayoutViewModel',
      addon_action_type: 'COPY_TO_CLIPBOARD',
      addon_action_alignment: 'END',
      primitives: [{
        __typename: 'GenAIMarkdownTextUXPrimitive',
        text: `\`\`\`\n${body}\n\`\`\``,
        inline_entities: []
      }]
    }
  })
  await rich.send(m.chat, { quoted: m.msg })
}

export default {
  platform: 'whatsapp',
  name: 'intro',
  alias: ['setintro'],
  category: 'group',
  group: true,
  desc: 'Tarjeta de presentación del grupo (#intro, #setintro <texto>)',

  async run(ctx) {
    const { sock, m, text = '', command, reply, isOwner, prefix = '.' } = ctx
    const data = read()
    const cur = data[m.chat] || {}

    if (command === 'setintro') {
      if (!isOwner && !(await senderIsAdmin(sock, m))) return reply('❌ Solo un admin del grupo o el owner del bot puede cambiar la presentación.')
      const body = String(text).trim()
      if (!body) {
        return reply(`¡Formato incorrecto!\n\nEscribe *${prefix}setintro <texto_intro>*\n\nEjemplo:\n*${prefix}setintro*\n¡Hola a todos, bienvenidos al grupo!\nNo olviden leer la descripción.`)
      }
      data[m.chat] = { ...cur, introText: body }
      write(data)
      return reply(`✅ *¡Presentación del grupo actualizada!*\n\nEscribe *${prefix}intro* para ver el resultado.`)
    }

    const body = cur.introText || DEFAULT_INTRO
    try {
      await sendRich(sock, m, body)
    } catch (e) {
      console.warn('[intro] AIRich falló, usando texto normal:', e.message)
      await reply(`📋 *TARJETA DE PRESENTACIÓN*\n\n${body}`)
    }
  }
}
