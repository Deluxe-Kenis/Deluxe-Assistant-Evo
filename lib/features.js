const module = { exports: {} }
const exports = module.exports
exports.fiturFmt = v => Number(v||0).toLocaleString('es-ES')

const _exports = module.exports
export default _exports
export { _exports as 'module.exports' }
