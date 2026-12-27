// Port dari Haimiya MD (game/blockblast) lewat lib/hmshim.js
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
export default require('../../lib/hmshim').wrap(require('../../lib/hm-src/game/blockblast.js'), { category: "game" })
