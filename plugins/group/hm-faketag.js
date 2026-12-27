// Port dari Haimiya MD (group/faketag) lewat lib/hmshim.js
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
export default require('../../lib/hmshim').wrap(require('../../lib/hm-src/group/faketag.js'), { category: "group", group: true })
