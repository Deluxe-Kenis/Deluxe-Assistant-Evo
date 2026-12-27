// Kutipan pesan untuk kartu rich (dipakai lib/htmlcard.js).
// kutipan untuk kartu HTML: pakai pesan user apa adanya (header palsu bisnis tidak dipakai)
const quoteOf = (q) => { try { return q && q.key && q.message && q.chat ? q : null } catch { return null } }
const _exports = { quoteOf, apply: (o) => o, enabled: () => false }

export default _exports
export { _exports as 'module.exports' }
