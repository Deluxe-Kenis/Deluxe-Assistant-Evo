// Daftar perintah paket tambahan (isinya di lib/vxk, daftarnya di lib/vxk-list.json)
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const list = require('../../lib/vxk-list.json')

export default list.map(([rel, cmds, category, desc, premium]) => ({
  name: cmds[0],
  alias: cmds.slice(1),
  category,
  desc,
  premium,
  platform: 'whatsapp',
  run: (ctx) => require('../../lib/vxpack').run(rel, ctx)
}))
