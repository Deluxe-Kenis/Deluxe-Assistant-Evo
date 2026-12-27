// Port dari Haimiya MD (group/joinreq) lewat lib/hmshim.js
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
export default require('../../lib/hmshim').wrap(require('../../lib/hm-src/group/joinreq.js'), { category: "group", group: true })
