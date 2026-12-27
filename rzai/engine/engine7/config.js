// Jembatan config: plugin hasil port Haimiya memakai bentuk config yang sama dengan Haimiya,
// jadi cukup pakai ulang Haimiya/config.js (identitas bot, APIkey proxy, isOwner/isPremium, dll).
import config, { isOwner, isPremium, isPartner, isBanned, isSelf, getOwnerName, getConfig } from '../engine3/config.js'
export default config
export { config, isOwner, isPremium, isPartner, isBanned, isSelf, getOwnerName, getConfig }
// nama lama yang dipakai beberapa fitur Haimiya (sebelumnya tidak diekspor -> fitur gagal dimuat)
export const REZE_CORE_CONFIG = config
export const REZE_DEVELOPER = (config && config.bot && (config.bot.developer || config.bot.author)) || 'Haimiya'
