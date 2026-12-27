// Diport dari reze (premium/cekswgc) — premium
import vx from '../../lib/vxcompat.js'

export default vx.plugin('premium/cekswgc', function () {

  const __vxExports = {};
  let handler = async (m) => {
    console.log(
      JSON.stringify(m.message, null, 2)
    )
  
    m.reply('Pesan berhasil dilog ke console.')
  }
  
  handler.command = /^cekswgc$/i
  
  const __vxDefault = handler
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
