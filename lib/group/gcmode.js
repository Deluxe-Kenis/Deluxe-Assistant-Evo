// Mode bot per grup (override mode global .self/.public): .selfthisgc & .publicthisgc
//   self   -> di grup ini bot hanya melayani owner
//   public -> di grup ini bot melayani semua orang walau mode global = self
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
const FILE = path.join(__dirname, '..', '..', 'database', 'gcmode.json')
const read = () => { try { const o = JSON.parse(fs.readFileSync(FILE, 'utf8')); return o && typeof o === 'object' ? o : {} } catch { return {} } }
function set(chat, mode) {
  const o = read()
  if (mode === 'self' || mode === 'public') o[chat] = mode; else delete o[chat]
  fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(o, null, 2))
}
const get = (chat) => read()[chat] || null
const _exports = { get, set, isSelf: (c) => get(c) === 'self', isPublic: (c) => get(c) === 'public' }

export default _exports
export { _exports as 'module.exports' }
