// Port dari Haimiya MD (owner/unblock) lewat lib/hmshim.js
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
export default require('../../lib/hmshim').wrap(require('../../lib/hm-src/owner/unblock.js'), { category: "owner", owner: true })
