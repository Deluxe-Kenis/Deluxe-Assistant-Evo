import _m156 from '../../lib/replystyle.js'
const { STYLES, getStyle } = _m156

export default {
  name: 'setreply',
  alias: ['setreplystyle'],
  category: 'owner',
  owner: true,
  desc: 'Ganti gaya send reply (v1|v2|v3|off)',

  async run({ text, reply, config, prefix }) {
    const v = text.trim().toLowerCase()
    if (!STYLES.includes(v)) {
      return reply(`Gaya sekarang: *${getStyle()}*\n\n${prefix}setreply v1 — kartu dokumen bergambar\n${prefix}setreply v2 — native flow (tanpa gambar)\n${prefix}setreply v3 — preview link bergambar\n${prefix}setreply off — teks biasa`)
    }
    config.set('replyStyle', v)
    await reply(`Reply style diganti ke *${v}*`)
  }
}
