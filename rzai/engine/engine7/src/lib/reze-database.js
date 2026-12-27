// getDatabase() -> instance database Haimiya yang SUDAH di-init (dipakai bersama engine 3, satu sumber data: database/reze/*.json).
// Sebelumnya file ini berisi class asli yang tidak pernah di-init -> error "Database belum diinisialisasi".
export { getDatabase, initDatabase, Database } from '../../../engine3/src/lib/reze-database.js'
export { default } from '../../../engine3/src/lib/reze-database.js'
