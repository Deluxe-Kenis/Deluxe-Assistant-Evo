// cr: haimiya md saca
// Kartu welcome/goodbye dari API canvas siputzx (welcomev2 / goodbyev2):
//   avatar = foto profil member, background = gambar kustom grup (.setwelcome / .setgoodbye + gambar).
// Gagal di titik mana pun -> return null (pemanggil kirim gambar + caption biasa).
'use strict'
const fs = require('fs')
const path = require('path')
const wimg = require('./welcomeimg.js')

const API = 'https://api.siputzx.my.id/api/canvas'
const DEFAULT_AVATAR = 'https://i.ibb.co/1s8T3sY/48f7ce63c7aa.jpg'
const URLS = path.join(path.dirname(wimg.file('x')), 'urls.json')

// gambar kustom perlu link publik untuk API; unggah sekali lalu simpan (kunci = grup+jenis+waktu ubah file)
async function publicUrl(jid, kind) {
  const f = wimg.get(jid, kind)
  if (!f) return ''
  const key = `${jid}|${kind}|${fs.statSync(f).mtimeMs}`
  let cache = {}
  try { cache = JSON.parse(fs.readFileSync(URLS, 'utf8')) } catch {}
  if (cache[key]) return cache[key]
  const url = await require('./upload.js').uploadBuffer(fs.readFileSync(f), `welcome-${Date.now()}.jpg`)
  if (!url) return ''
  for (const k of Object.keys(cache)) if (k.startsWith(`${jid}|${kind}|`)) delete cache[k]
  cache[key] = url
  try { fs.writeFileSync(URLS, JSON.stringify(cache)) } catch {}
  return url
}

async function build(kind, sock, { groupJid, participant, username, groupName, memberCount }) {
  try {
    const background = await publicUrl(groupJid, kind)
    if (!background) return null
    let avatar = DEFAULT_AVATAR
    try { avatar = (await sock.profilePictureUrl(participant, 'image')) || DEFAULT_AVATAR } catch {}
    const qs = new URLSearchParams({
      username: String(username || 'Member').slice(0, 40),
      guildName: String(groupName || 'Grup').slice(0, 60),
      memberCount: String(memberCount || 0),
      avatar,
      background,
    })
    const res = await fetch(`${API}/${kind === 'goodbye' ? 'goodbyev2' : 'welcomev2'}?${qs}`, { signal: AbortSignal.timeout(25000) })
    if (!res.ok || !/^image\//.test(res.headers.get('content-type') || '')) return null
    const buf = Buffer.from(await res.arrayBuffer())
    return buf.length > 2000 ? buf : null
  } catch (e) {
    console.log(`[${kind}canvas] gagal, pakai gambar biasa:`, e.message)
    return null
  }
}

module.exports = { build }
