// .swgcopen / .swgctag / .swgcgrup — diadaptasi dari swgc.js by Rizky Muhammad Yusuf
// Beda dengan .swgc bawaan: grup "hanya admin" dilewati kecuali bot admin.
import _media from '../../lib/basic/media.js'
const { mediaOf } = _media

const num = (j) => String(j || '').split('@')[0].split(':')[0]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let last = 0

async function targets(sock) {
  const me = new Set([sock.user?.id, sock.user?.lid].filter(Boolean).map(num))
  const all = Object.values(await sock.groupFetchAllParticipating())
  const open = all.filter((g) => !g.announce || (g.participants || []).some((p) => p.admin && [p.id, p.lid, p.phoneNumber].some((x) => x && me.has(num(x)))))
  return { open, skipped: all.length - open.length }
}

export default {
  platform: 'whatsapp',
  name: 'swgcopen',
  alias: ['swgctag', 'swgcgrup'],
  category: 'owner',
  owner: true,
  desc: 'Status grup ke grup terbuka (.swgcopen, .swgctag, .swgcgrup)',

  async run({ sock, m, command, text, prefix, reply }) {
    const { open, skipped } = await targets(sock)
    if (command === 'swgcgrup') return reply(`Grup terbuka: ${open.length}\n${open.map((g, i) => `${i + 1}. ${g.subject}`).join('\n')}\nDilewati: ${skipped}`)

    const media = mediaOf(m)
    const caption = text || m.quoted?.text || ''
    let content
    if (media && /^(image|video)\//.test(media.mime)) {
      const buf = await media.download()
      content = media.mime.startsWith('image/') ? { image: buf, caption: text } : { video: buf, caption: text }
    } else if (caption) content = { text: caption }
    else return reply(`Pakai: ${prefix}${command} teks, atau reply foto/video/teks`)

    if (!open.length) return reply('Tidak ada grup terbuka.')
    if (Date.now() - last < 60000) return reply('Tunggu 1 menit dulu.')
    last = Date.now()

    const list = open.slice(0, 100)
    const step = command === 'swgctag' ? 5 : 1 // tag: maks 5 grup per status
    await reply(`Mengirim ke ${list.length} grup...`)
    let ok = 0
    const failed = []
    for (let i = 0; i < list.length; i += step) {
      const part = list.slice(i, i + step)
      try {
        const opt = content.text ? { backgroundColor: '#000000', font: 1 } : {}
        if (command === 'swgctag') await sock.sendMessage(part.map((g) => g.id), content, opt) // status + mention (cara fork Baileys bot)
        else await sock.sendMessage(part[0].id, { ...content, groupStatus: true }, opt)
        ok += part.length
      } catch (e) {
        failed.push(...part.map((g) => `${g.subject} (${e.message})`))
      }
      await sleep(1500)
    }
    return reply(`Selesai: ${ok}/${list.length} grup.\nDilewati (hanya admin): ${skipped}${failed.length ? `\nGagal:\n${failed.join('\n')}` : ''}`)
  }
}
