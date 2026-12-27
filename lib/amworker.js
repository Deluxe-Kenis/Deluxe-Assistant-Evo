// Proses terpisah untuk render AM, supaya koneksi WhatsApp tidak ikut macet.
process.once('message', async (opts) => {
  let reply
  try {
    const { default: core } = await import('./amrender.js')
    const result = await core.renderLocal({ ...opts, onProgress: (p) => process.connected && process.send({ progress: p }) })
    reply = { result }
  } catch (e) {
    reply = { error: e.message }
  }
  process.send(reply, () => process.exit(0))
})
