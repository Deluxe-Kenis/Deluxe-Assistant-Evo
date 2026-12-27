// #cleartmp — borra archivos basura de database/tmp
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'

export default {
  name: 'cleartmp',
  category: 'owner',
  owner: true,
  desc: 'Limpiar la carpeta database/tmp',

  async run({ reply }) {
    const dir = path.join(__dirname, '..', '..', 'database', 'tmp')
    let deleted = 0
    if (fs.existsSync(dir)) {
      for (const f of fs.readdirSync(dir)) {
        try { fs.rmSync(path.join(dir, f), { recursive: true, force: true }); deleted++ } catch {}
      }
    }
    await reply(`✓ Se limpiaron ${deleted} archivos basura de la carpeta tmp.`)
  }
}
