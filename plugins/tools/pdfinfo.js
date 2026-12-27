// .pdfinfo — kirim / reply file PDF: jumlah halaman, ukuran kertas, metadata (judul, penulis, dibuat, diubah), enkripsi.
// Tanpa dependensi tambahan: pembaca struktur PDF bawaan (termasuk object stream terkompresi). PDF terenkripsi hanya dilaporkan statusnya.
import zlib from 'zlib'

const PAPER = [['A4', 210, 297], ['A3', 297, 420], ['A5', 148, 210], ['Letter', 216, 279], ['Legal', 216, 356]]
const kb = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`)

// teks PDF (latin1) + isi semua ObjStm yang bisa di-inflate
function expand(buf) {
  let text = buf.toString('latin1')
  const extra = []
  const re = /stream\r?\n/g
  let mt
  while ((mt = re.exec(text))) {
    const head = text.slice(Math.max(0, mt.index - 400), mt.index)
    const dict = head.slice(head.lastIndexOf('<<'))
    if (!/\/Type\s*\/ObjStm/.test(dict) || !/FlateDecode/.test(dict)) continue
    const start = mt.index + mt[0].length
    const end = text.indexOf('endstream', start)
    if (end < 0) continue
    try { extra.push(zlib.inflateSync(buf.subarray(start, end)).toString('latin1')) } catch {
      try { extra.push(zlib.inflateSync(buf.subarray(start, Math.max(start, end - 2))).toString('latin1')) } catch {}
    }
  }
  return extra.length ? text + '\n' + extra.join('\n') : text
}

function pdfString(raw) {
  raw = raw.trim()
  let bytes
  if (raw.startsWith('<')) {
    let hex = raw.slice(1, -1).replace(/[^0-9a-fA-F]/g, '')
    if (hex.length % 2) hex += '0'
    bytes = Buffer.from(hex, 'hex')
  } else {
    const s = raw.slice(1, -1)
    const out = []
    for (let i = 0; i < s.length; i++) {
      const c = s[i]
      if (c !== '\\') { out.push(s.charCodeAt(i) & 255); continue }
      const n = s[++i]
      if (n === 'n') out.push(10); else if (n === 'r') out.push(13); else if (n === 't') out.push(9)
      else if (n === 'b') out.push(8); else if (n === 'f') out.push(12)
      else if (n >= '0' && n <= '7') { let o = n; while (o.length < 3 && s[i + 1] >= '0' && s[i + 1] <= '7') o += s[++i]; out.push(parseInt(o, 8) & 255) }
      else if (n === '\n' || n === '\r') { if (n === '\r' && s[i + 1] === '\n') i++ }
      else if (n !== undefined) out.push(n.charCodeAt(0) & 255)
    }
    bytes = Buffer.from(out)
  }
  if (bytes[0] === 0xfe && bytes[1] === 0xff) { const b = Buffer.from(bytes.subarray(2)); b.swap16(); return b.toString('utf16le').trim() }
  return bytes.toString('latin1').trim()
}

function readKey(dict, key) {
  const m = dict.match(new RegExp(`/${key}\\s*(\\((?:\\\\.|[^\\\\)])*\\)|<[0-9a-fA-F\\s]*>)`))
  return m ? pdfString(m[1]) : null
}
function pdfDate(s) {
  const m = String(s || '').match(/D:(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?(Z|[+-]\d{2}'?\d{2}'?)?/)
  if (!m) return s || '-'
  const [, y, mo = '01', d = '01', h = '00', mi = '00', se = '00', tz] = m
  const base = Date.UTC(+y, +mo - 1, +d, +h, +mi, +se)
  if (!tz) { // tanpa zona waktu: tampilkan apa adanya
    return `${d}/${mo}/${y} ${h}.${mi}.${se}`
  }
  let off = 0
  if (tz !== 'Z') { const t = tz.match(/([+-])(\d{2})'?(\d{2})/); off = (t[1] === '-' ? -1 : 1) * (+t[2] * 60 + +t[3]) }
  return new Date(base - off * 60000).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB'
}

function analyse(buf) {
  const text = expand(buf)
  const version = (buf.subarray(0, 20).toString('latin1').match(/%PDF-(\d\.\d)/) || [])[1] || '-'
  const encrypted = /\/Encrypt\s*(\d+\s+\d+\s+R|<<)/.test(buf.toString('latin1'))

  // jumlah halaman: node /Pages tanpa /Parent = akar; cadangan: Count terbesar, lalu hitung objek /Page
  let pages = 0, rootFound = false
  const reP = /\/Type\s*\/Pages\b/g
  let mt
  while ((mt = reP.exec(text))) {
    const from = text.lastIndexOf('<<', mt.index)
    const to = text.indexOf('>>', mt.index)
    const d = text.slice(from < 0 ? 0 : from, to < 0 ? undefined : to + 2)
    const c = d.match(/\/Count\s+(\d+)/)
    if (!c) continue
    if (!/\/Parent\b/.test(d)) { pages = +c[1]; rootFound = true; break }
    pages = Math.max(pages, +c[1])
  }
  if (!pages) pages = (text.match(/\/Type\s*\/Page\b(?!s)/g) || []).length

  const mb = text.match(/\/MediaBox\s*\[\s*(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s*\]/)
  let size = null
  if (mb) {
    const w = Math.abs(+mb[3] - +mb[1]), h = Math.abs(+mb[4] - +mb[2])
    const mm = (v) => Math.round((v / 72) * 25.4)
    const W = mm(w), H = mm(h)
    const paper = PAPER.find(([, pw, ph]) => (Math.abs(W - pw) < 4 && Math.abs(H - ph) < 4) || (Math.abs(W - ph) < 4 && Math.abs(H - pw) < 4))
    size = { label: paper ? paper[0] : 'Khusus', w: W, h: H }
  }

  // dictionary /Info: cari yang memuat Producer/Creator/CreationDate (hindari /Title milik outline)
  let info = {}
  const anchor = encrypted ? -1 : text.search(/\/(Producer|CreationDate|Creator)\s*[(<D]/)
  if (anchor >= 0) {
    const from = text.lastIndexOf('<<', anchor)
    const to = text.indexOf('>>', anchor)
    const d = text.slice(from < 0 ? 0 : from, to < 0 ? anchor + 1500 : to + 2)
    info = { title: readKey(d, 'Title'), author: readKey(d, 'Author'), creator: readKey(d, 'Creator'), producer: readKey(d, 'Producer'), created: readKey(d, 'CreationDate'), modified: readKey(d, 'ModDate') }
  }
  return { version, encrypted, pages, rootFound, size, info }
}

export default {
  platform: 'whatsapp',
  name: 'pdfinfo',
  alias: ['infopdf'],
  category: 'dokumen',
  desc: 'Info PDF: halaman, ukuran kertas, metadata (kirim / reply file PDF)',

  async run({ m, prefix, reply }) {
    const src = [m, m.quoted].find((x) => x && x.type === 'documentMessage')
    if (!src || typeof src.download !== 'function') return reply(`Kirim atau reply file *PDF* dengan caption *${prefix}pdfinfo*.`)
    let buf
    try { buf = await src.download() } catch { return reply('❌ Gagal mengunduh file. Coba kirim ulang.') }
    if (!Buffer.isBuffer(buf) || !buf.length) return reply('❌ File kosong / gagal diunduh.')
    if (buf.subarray(0, 1024).toString('latin1').indexOf('%PDF-') < 0) return reply('❌ File ini bukan PDF.')

    let a
    try { a = analyse(buf) } catch (e) { console.error('[pdfinfo]', e.message); return reply('❌ Struktur PDF tidak bisa dibaca.') }
    const i = a.info
    const lines = [
      `📄 *INFO PDF*`, '',
      `📄 *DOKUMEN*`,
      `Halaman : ${a.pages || '-'}${a.encrypted && !a.pages ? ' (terenkripsi)' : ''}`,
      `Ukuran file : ${kb(buf.length)}`,
      `Versi PDF : ${a.version}`,
      `Kertas : ${a.size ? `${a.size.label} (${a.size.w}×${a.size.h} mm)` : '-'}`,
      `Terenkripsi : ${a.encrypted ? 'ya' : 'tidak'}`, '',
      `🧬 *METADATA*`,
      `Judul : ${i.title || '-'}`,
      `Penulis : ${i.author || '-'}`,
      `Pembuat : ${i.creator || '-'}`,
      `Produser : ${i.producer || '-'}`,
      `Dibuat : ${i.created ? pdfDate(i.created) : '-'}`,
      `Diubah : ${i.modified ? pdfDate(i.modified) : '-'}`
    ]
    if (a.encrypted) lines.push('', '_PDF terenkripsi: sebagian metadata tidak bisa dibaca._')
    return reply(lines.join('\n'))
  }
}
