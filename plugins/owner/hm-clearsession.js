// Port dari Haimiya MD (tools/clearsession) lewat lib/hmshim.js
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
export default require('../../lib/hmshim').wrap(require('../../lib/hm-src/tools/clearsession.js'), { category: "owner", owner: true })
