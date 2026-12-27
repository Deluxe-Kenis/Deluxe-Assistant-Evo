// Kode klaim owner: dicetak di konsol saat bot tersambung, dipakai lewat chat pribadi: .claimowner <kode>
// Kode sekali pakai, berlaku 30 menit, maksimal 5 percobaan salah per 10 menit per akun.
import crypto from 'crypto'
import access from './access.js'
import _m15 from './util.js'
const { digits } = _m15

const claim = { code: null, expires: 0, tries: new Map() }

function newCode(ttlMs = 30 * 60 * 1000) {
  claim.code = crypto.randomBytes(4).toString('hex').toUpperCase()
  claim.expires = Date.now() + ttlMs
  claim.tries.clear()
  return claim.code
}

// ids = [m.sender, ...m.altIds]
function tryClaim(ids, input) {
  const who = digits(String(ids[0]).split('@')[0])
  const t = (claim.tries.get(who) || []).filter((x) => Date.now() - x < 10 * 60 * 1000)
  if (t.length >= 5) return { error: 'Terlalu banyak percobaan. Tunggu 10 menit.' }
  if (!claim.code || Date.now() > claim.expires) return { error: 'Tidak ada kode klaim aktif. Restart bot untuk membuat kode baru (lihat konsol).' }
  const a = Buffer.from(String(input || '').trim().toUpperCase())
  const b = Buffer.from(claim.code)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    t.push(Date.now()); claim.tries.set(who, t)
    return { error: 'Kode salah.' }
  }
  claim.code = null // sekali pakai
  // daftarkan semua ID pengirim (nomor + @lid) supaya tetap dikenali sebagai owner
  for (const id of ids) { const n = digits(String(id).split('@')[0].split(':')[0]); if (n) access.addOwner(n) }
  return { ok: true, id: who }
}

const _exports = { newCode, tryClaim }

export default _exports
export { _exports as 'module.exports' }
