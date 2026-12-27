// Port dari Haimiya MD (game/game2048) lewat lib/hmshim.js
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
export default require('../../lib/hmshim').wrap(require('../../lib/hm-src/game/game2048.js'), { category: "game" })
