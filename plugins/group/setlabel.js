/*
 * Plugin : setlabel — poner/quitar etiqueta de miembro (member tag) a la cuenta del bot en el grupo
 * Uso    : .setlabel <texto>          -> poner etiqueta
 *          .setlabel <texto> --admin  -> poner etiqueta + forzar insignia de Admin
 *          .setlabel --admin          -> solo poner la insignia de Admin (etiqueta vacía)
 *          .setlabel hapus           -> quitar etiqueta (alias: delete/del/off/reset/--clear)
 * Requisito: en grupo, admin del grupo / owner.
 * Mecanismo: relayMessage protocolMessage type 30 (memberLabel). La insignia de admin se
 *            acompaña automáticamente del estado de admin del bot en el grupo, salvo que se fuerce con --admin.
 */
const num = (jid) => String(jid || '').split('@')[0].split(':')[0]
const isAdminRole = (p) => p?.admin === 'admin' || p?.admin === 'superadmin'
const matches = (p, ids) => [p.id, p.lid, p.jid, p.phoneNumber].some((x) => x && ids.has(num(x)))

const MAX_LABEL = 30
const INVALID_CHARS = /[^\p{L}\p{N} ]/gu
const ADMIN_FLAG = /(^|\s)--admin(?=\s|$)/gi
const CLEAR_FLAG = /(^|\s)--clear(?=\s|$)/gi

const cleanLabel = (s) => String(s || '')
  .replace(/https?:\/\/\S+/gi, '')
  .replace(INVALID_CHARS, '')
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, MAX_LABEL)
  .trim()

export default {
  platform: 'whatsapp',
  name: 'setlabel',
  alias: ['labeladmin', 'memberlabel'],
  category: 'group',
  group: true,
  desc: 'Poner/quitar la etiqueta de miembro del bot en el grupo (#setlabel <texto> [--admin] | #setlabel hapus)',

  async run(ctx) {
    const { sock, m, text = '', reply, isOwner, prefix = '.' } = ctx
    const raw = String(text).trim()

    if (!raw) {
      return reply(
        `Formato: ${prefix}setlabel <texto>\n` +
        `${prefix}setlabel <texto> --admin  -> poner etiqueta + insignia de Admin\n` +
        `${prefix}setlabel --admin          -> solo insignia de Admin (etiqueta vacía)\n` +
        `${prefix}setlabel hapus            -> quitar etiqueta\n\n` +
        `Ejemplo: ${prefix}setlabel XvnSynC --admin\n` +
        `Máximo ${MAX_LABEL} caracteres, solo letras/números (sin enlaces ni símbolos).`
      )
    }

    const wantAdminFlag = ADMIN_FLAG.test(raw)
    const wantClear = CLEAR_FLAG.test(raw)
    ADMIN_FLAG.lastIndex = 0
    CLEAR_FLAG.lastIndex = 0
    const rest = raw.replace(ADMIN_FLAG, ' ').replace(CLEAR_FLAG, ' ').trim()
    const isDelete = !wantAdminFlag && (wantClear || /^(hapus|delete|del|off|reset)$/i.test(rest))
    const label = isDelete ? '' : cleanLabel(rest)

    if (!isDelete && !label && !wantAdminFlag) {
      return reply('Etiqueta no válida. Usa solo letras/números (máx. 30 caracteres), sin enlaces ni símbolos.')
    }

    const meta = await sock.groupMetadata(m.chat).catch(() => null)
    if (!meta) return reply('No se pudieron obtener los datos del grupo.')

    const senderIds = new Set([num(m.sender), ...(m.altIds || []).map(num)].filter(Boolean))
    const senderIsAdmin = meta.participants?.some((p) => matches(p, senderIds) && isAdminRole(p))
    if (!senderIsAdmin && !isOwner) return reply('Solo para admins del grupo / owner.')

    const botIds = new Set([num(sock.user?.id), num(sock.user?.lid)].filter(Boolean))
    const botIsAdminActual = !!meta.participants?.some((p) => matches(p, botIds) && isAdminRole(p))
    // --admin fuerza la insignia en el payload; WA todavía puede ocultarla si el bot no es admin de verdad.
    const showAdminBadge = wantAdminFlag ? true : botIsAdminActual

    try {
      await sock.relayMessage(m.chat, {
        protocolMessage: {
          type: 30,
          memberLabel: {
            label,
            labelTimestamp: Math.floor(Date.now() / 1000),
            ...(showAdminBadge ? { showAdminBadge: true } : {})
          }
        }
      }, {})

      if (isDelete) return reply('La etiqueta del bot en este grupo ha sido eliminada.')

      let out = label
        ? `La etiqueta del bot en este grupo se ha puesto en *${label}*${showAdminBadge ? ' (con insignia de admin)' : ''}.`
        : `Insignia de admin ${showAdminBadge ? 'puesta' : 'quitada'} sin texto de etiqueta.`
      if (wantAdminFlag && !botIsAdminActual) {
        out += '\n\nNota: el bot aún no es admin en este grupo, puede que la insignia de Admin no se muestre.'
      }
      return reply(out)
    } catch (e) {
      console.error('[setlabel]', e?.stack || e)
      return reply(`No se pudo poner la etiqueta: ${e.message}`)
    }
  }
}
