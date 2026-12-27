// Penjaga kode pairing: bot tidak menyala kalau file pairing diubah / hilang.
import fs from 'fs'
import crypto from 'crypto'
const EXPECTED = {
  '../core/pairlock.js': '33ee14c9840c0609c9f0b353950b229fe689163bdd657236a64e0577078bc2d6',
  '../core/pairing.js': '0acf01d5b637e6e583683bcdf2989cd003e8d21bdb6101e97dc2f7209481e302'
}
export function check() {
  for (const [file, want] of Object.entries(EXPECTED)) {
    let got = ''
    try { got = crypto.createHash('sha256').update(fs.readFileSync(new URL(file, import.meta.url), 'utf8').replace(/\r\n/g, '\n')).digest('hex') } catch {}
    if (got !== want) throw new Error(`[LOCK] ${file.slice(3)} diubah / hilang. Kode pairing dikunci.`)
  }
}
