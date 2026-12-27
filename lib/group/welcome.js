// cr: Haimiya MD
// Listener group-participants.update: kirim banner welcome/goodbye saat ada member masuk/keluar.
// Dipanggil dari plugin init(sock) -> aman dipasang berulang (idempotent).
//
// Perbaikan: Baileys versi baru mengirim `participants` sebagai OBJEK ({ id, phoneNumber, lid, admin })
// dan grup LID memakai JID @lid, bukan string nomor. Kode lama memanggil jid.split() -> error diam-diam
// di dalam event async, jadi welcome tidak pernah terkirim. Sekarang semua bentuk dinormalisasi dulu.
import store from './welcomeStore.js'
import _m28 from './banner.js'
const { buildBanner } = _m28

const DEFAULT_WELCOME = '¡Bienvenido/a @user a @group!\nEspero que te sientas a gusto 👋'
const DEFAULT_GOODBYE = '@user ha salido de @group.\n¡Hasta pronto 👋'

const num = (jid) => String(jid || '').split('@')[0].split(':')[0]
const isPn = (jid) => /@s\.whatsapp\.net$/.test(String(jid || ''))

function applyPlaceholders(text, { user, group, count }) {
  return String(text)
    .replace(/@user/g, user)
    .replace(/@group/g, group)
    .replace(/@count/g, String(count))
}

// participant bisa string ATAU objek -> { jid (untuk mention), pn (jid nomor asli kalau ada), number }
function normalize(p, metaParticipants = []) {
  const raw = typeof p === 'string' ? { id: p } : (p || {})
  const id = raw.id || raw.jid || raw.lid || raw.phoneNumber || ''
  const ids = [raw.id, raw.lid, raw.jid, raw.phoneNumber].filter(Boolean)
  let pn = ids.find(isPn) || null
  if (!pn) { // cari pasangan nomor aslinya di metadata grup
    const hit = metaParticipants.find((x) => [x.id, x.lid, x.jid, x.phoneNumber].filter(Boolean).some((y) => ids.includes(y)))
    if (hit) pn = [hit.phoneNumber, hit.jid, hit.id].find(isPn) || null
  }
  return { jid: id, pn, number: num(pn || id), isLid: !pn && /@lid$/.test(id) }
}

async function getAvatar(sock, who) {
  for (const j of [who.pn, who.jid].filter(Boolean)) {
    try {
      const url = await sock.profilePictureUrl(j, 'image')
      if (!url) continue
      const res = await fetch(url)
      if (res.ok) return Buffer.from(await res.arrayBuffer())
    } catch {} // foto privat / gagal unduh -> coba berikutnya, akhirnya avatar bawaan
  }
  return null
}

async function handle(sock, ev) {
  const { id: groupJid, participants, action } = ev || {}
  if (action !== 'add' && action !== 'remove') return
  const cfg = store.get(groupJid)
  if (!cfg.on) return
  if (!Array.isArray(participants) || !participants.length) return

  let groupName = groupJid
  let size = participants.length
  let metaParticipants = []
  try {
    const meta = await sock.groupMetadata(groupJid)
    groupName = meta.subject || groupName
    metaParticipants = meta.participants || []
    size = metaParticipants.length || size
  } catch (e) { console.error('[welcome:meta]', e.message) }

  const botNum = num(sock.user?.id || '')
  const isWelcome = action === 'add'

  for (const p of participants) {
    const who = normalize(p, metaParticipants)
    if (!who.jid) continue
    if (who.number === botNum) continue // jangan menyambut bot sendiri

    // teks yang tampil harus sama dengan JID yang di-mention supaya tag-nya muncul
    const tag = '@' + num(who.jid)
    const shownName = who.isLid ? 'Miembro nuevo' : who.number
    const template = isWelcome ? (cfg.welcome || DEFAULT_WELCOME) : (cfg.goodbye || DEFAULT_GOODBYE)
    const caption = applyPlaceholders(template, { user: tag, group: groupName, count: size })
    const avatarBuf = await getAvatar(sock, who)

    try {
      const banner = await buildBanner({
        type: isWelcome ? 'welcome' : 'goodbye',
        avatarBuf,
        title: isWelcome ? 'WELCOME' : 'GOODBYE',
        name: shownName,
        line1: isWelcome ? `Miembro n.º ${size}` : 'Ha salido del grupo',
        line2: groupName
      })
      await sock.sendMessage(groupJid, { image: banner, caption, mentions: [who.jid] })
    } catch (e) {
      console.error('[welcome:banner]', e.message)
      await sock.sendMessage(groupJid, { text: caption, mentions: [who.jid] })
        .catch((err) => console.error('[welcome:send]', err.message))
    }
  }
}

const bound = new WeakSet()

function attach(sock) {
  if (bound.has(sock)) return
  bound.add(sock)
  sock.ev.on('group-participants.update', (ev) => {
    handle(sock, ev).catch((e) => console.error('[welcome]', e && e.stack || e))
  })
  console.log('[welcome] listener terpasang')
}

const _exports = { attach, handle, normalize, DEFAULT_WELCOME, DEFAULT_GOODBYE }

export default _exports
export { _exports as 'module.exports' }
