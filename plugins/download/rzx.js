// Plugin asal Rzx dijalankan lewat jembatan lib/download/rzxbridge.js (kode aslinya ada di lib/download/rzx/plugins).
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
export default require('../../lib/download/rzxbridge.js')
