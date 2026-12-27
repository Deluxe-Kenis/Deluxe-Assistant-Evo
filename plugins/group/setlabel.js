/*
 * Plugin : setlabel — pasang/hapus label anggota (member tag) untuk akun bot di grup
 * Pakai  : .setlabel <teks>          -> set label
 *          .setlabel <teks> --admin  -> set label + paksa lencana Admin
 *          .setlabel --admin         -> hanya pasang lencana Admin (label kosong)
 *          .setlabel hapus           -> hapus label (alias: delete/del/off/reset/--clear)
 * Syarat : di grup, admin grup / owner.
 * Mekanisme: relayMessage protocolMessage type 30 (memberLabel). Lencana admin otomatis
 *            ikut status admin bot di grup, kecuali dipaksa lewat --admin.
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
  desc: 'Pasang/hapus label anggota bot di grup (.setlabel <teks> [--admin] | .setlabel hapus)',

  async run(ctx) {
    const { sock, m, text = '', reply, isOwner, prefix = '.' } = ctx
    const raw = String(text).trim()

    if (!raw) {
      return reply(
        `Format: ${prefix}setlabel <teks>\n` +
        `${prefix}setlabel <teks> --admin  -> set label + tanda Admin\n` +
        `${prefix}setlabel --admin          -> hanya tanda Admin (label kosong)\n` +
        `${prefix}setlabel hapus            -> hapus label\n\n` +
        `Contoh: ${prefix}setlabel XvnSynC --admin\n` +
        `Maksimal ${MAX_LABEL} karakter, huruf/angka saja (tanpa link/simbol).`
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
      return reply('Label tidak valid. Pakai huruf/angka saja (maks 30 karakter), tanpa link atau simbol.')
    }

    const meta = await sock.groupMetadata(m.chat).catch(() => null)
    if (!meta) return reply('Gagal mengambil metadata grup.')

    const senderIds = new Set([num(m.sender), ...(m.altIds || []).map(num)].filter(Boolean))
    const senderIsAdmin = meta.participants?.some((p) => matches(p, senderIds) && isAdminRole(p))
    if (!senderIsAdmin && !isOwner) return reply('Khusus admin grup / owner.')

    const botIds = new Set([num(sock.user?.id), num(sock.user?.lid)].filter(Boolean))
    const botIsAdminActual = !!meta.participants?.some((p) => matches(p, botIds) && isAdminRole(p))
    // --admin memaksa badge tampil di payload; WA tetap bisa menyembunyikannya kalau bot bukan admin beneran.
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

      if (isDelete) return reply('Label bot di grup ini sudah dihapus.')

      let out = label
        ? `Label bot di grup ini diset ke *${label}*${showAdminBadge ? ' (dengan lencana admin)' : ''}.`
        : `Lencana admin ${showAdminBadge ? 'dipasang' : 'dilepas'} tanpa teks label.`
      if (wantAdminFlag && !botIsAdminActual) {
        out += '\n\nCatatan: bot belum jadi admin di grup ini, lencana Admin mungkin tidak tampil.'
      }
      return reply(out)
    } catch (e) {
      console.error('[setlabel]', e?.stack || e)
      return reply(`Gagal memasang label: ${e.message}`)
    }
  }
}
