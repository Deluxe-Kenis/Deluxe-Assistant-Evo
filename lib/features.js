const module = { exports: {} }
const exports = module.exports
exports.fiturFmt = v => Number(v||0).toLocaleString('id-ID')

const _exports = module.exports
export default _exports
export { _exports as 'module.exports' }
