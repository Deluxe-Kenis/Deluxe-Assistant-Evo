// Portado de Haimiya MD (tools/clearsession) mediante lib/hmshim.js
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
export default require('../../lib/hmshim').wrap(require('../../lib/hm-src/tools/clearsession.js'), { category: "owner", owner: true })
