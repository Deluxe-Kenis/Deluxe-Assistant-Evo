// Cek operator seluler Indonesia dari prefix nomor (port Haimiya MD). .cekoperator 08123456789
const PREFIX = {
  Telkomsel: { '0811': 'Halo', '0812': 'simPATI', '0813': 'simPATI', '0821': 'simPATI', '0822': 'simPATI', '0823': 'Kartu AS', '0851': 'by.U', '0852': 'Kartu AS', '0853': 'Kartu AS' },
  'Indosat Ooredoo': { '0814': 'Matrix / Mentari', '0815': 'Mentari', '0816': 'Mentari', '0855': 'IM3', '0856': 'IM3', '0857': 'IM3', '0858': 'Mentari' },
  XL: { '0817': 'XL', '0818': 'XL', '0819': 'XL', '0859': 'XL', '0877': 'XL', '0878': 'XL' },
  Axis: { '0831': 'Axis', '0832': 'Axis', '0833': 'Axis', '0838': 'Axis' },
  Tri: { '0895': '3 (Tri)', '0896': '3 (Tri)', '0897': '3 (Tri)', '0898': '3 (Tri)', '0899': '3 (Tri)' },
  Smartfren: Object.fromEntries(['0881', '0882', '0883', '0884', '0885', '0886', '0887', '0888', '0889'].map((p) => [p, 'Smartfren']))
}
function normalize(input) {
  let n = String(input).replace(/[^\d+]/g, '')
  if (n.startsWith('+')) n = n.slice(1)
  if (n.startsWith('62')) n = '0' + n.slice(2)
  else if (n.startsWith('8')) n = '0' + n
  return n
}
export default {
  name: 'cekoperator',
  alias: ['operator'],
  category: 'tools',
  desc: 'Cek operator seluler dari nomor HP (.cekoperator 08123456789)',
  async run({ text, reply, prefix }) {
    if (!String(text || '').trim()) return reply(`Contoh: ${prefix}cekoperator 08123456789`)
    const n = normalize(text)
    if (!/^08\d{8,12}$/.test(n)) return reply('Nomor tidak valid. Masukkan nomor HP Indonesia, mis. 08123456789 atau 628123456789')
    const p = n.slice(0, 4)
    for (const [name, list] of Object.entries(PREFIX)) {
      if (list[p]) return reply(`📱 *CEK OPERATOR*\n\nNomor    : ${n}\nFormat   : +62${n.slice(1)}\nPrefix   : ${p}\nOperator : *${name}*\nKartu    : ${list[p]}\n\n_Berdasarkan prefix awal. Nomor yang pindah operator (MNP) bisa berbeda._`)
    }
    return reply(`Prefix *${p}* belum ada di data operator (bisa operator kecil atau prefix baru).`)
  }
}
