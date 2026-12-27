// cr: haimiya md saca
// Hook Anti Sticker Ranjau (dari JoooTzyh / Lulli Bot): hapus stiker yang ada di blacklist (.blstik) di grup yang mengaktifkannya.
// Admin grup TIDAK dikecualikan (sama dengan aslinya); owner bot dan akun bot sendiri dikecualikan.
const R = require('../../haimiya/lib/stickerranjau.js')
const A = require('../../haimiya/lib/adapter/group.js')
const { userOf, getMedia } = require('../../haimiya/lib/utils.js')

const done = new Map() // cegah pemrosesan ganda: `${grup}:${id}` -> waktu
const claim = (gid, id) => {
  if (!id) return true
  const now = Date.now()
  for (const [k, t] of done) if (now - t > 30000) done.delete(k)
  const k = `${gid}:${id}`
  if (done.has(k)) return false
  done.set(k, now)
  return true
}

module.exports = {
  name: 'antistikerranjau-hook',
  hook: true,
  passive: async ({ sock, msg, from, sender, isGroup, isOwner }) => {
    if (!isGroup || !sender || msg.key.fromMe || isOwner || !R.isOn(from)) return false
    const node = R.findStickerNode(msg.message)
    if (!node) return false

    const hit = await R.matches(node, async () => (await getMedia(sock, msg, ['stickerMessage']))?.buffer)
    if (!hit) return false
    if (!claim(from, msg.key.id)) return true

    const info = await A.admins(sock, from).catch(() => null)
    if (!info?.botAdmin) { console.log(`[ANTISTIKERRANJAU] cocok (${hit}) tapi bot bukan admin di ${from}`); return false }
    console.log(`[ANTISTIKERRANJAU] cocok (${hit}) grup=${from} id=${msg.key.id}`)
    await A.del(sock, from, msg)
    await sock.sendMessage(from, { text: `⚠️ @${userOf(sender)}, stiker yang kamu kirim terdaftar sebagai *Anti Sticker Ranjau* dan dilarang di grup ini.`, mentions: [sender] }).catch(() => {})
    return true
  }
}
