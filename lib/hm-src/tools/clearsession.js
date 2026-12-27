// cr: rzplus md saca
/**
 * © Kureza MD — Haimiya MD V1
 * Created by Kureza
 */

import fs from 'fs'

let handler = async (m, { isCreator, Reply }) => {
if (!isCreator) return Reply(global.mess.owner)
const dirsesi = fs.readdirSync("./session").filter(e => e !== "creds.json")
const dirsampah = fs.readdirSync("./library/database/sampah").filter(e => e !== "A")
for (const i of dirsesi) {
await fs.unlinkSync("./session/" + i)
}
for (const u of dirsampah) {
await fs.unlinkSync("./library/database/sampah/" + u)
}
m.reply(`*Berhasil membersihkan sampah ✅*
*${dirsesi.length}* sampah session\n*${dirsampah.length}* sampah file`)
}

handler.command = ["boost", "clearsession", "clsesi", "clearsesi"]

const _exports = handler
export default _exports
export { _exports as 'module.exports' }
