const module = { exports: {} }
const exports = module.exports
exports.toJidSync = v => String(v||'').includes('@') ? String(v) : String(v||'')+'@s.whatsapp.net'

const _exports = module.exports
export default _exports
export { _exports as 'module.exports' }
