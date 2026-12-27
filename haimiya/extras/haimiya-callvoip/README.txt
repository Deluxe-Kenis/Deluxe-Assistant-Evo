CALLVOIP DARI HAIMIYAAI (BELUM AKTIF)
===================================
Folder ini hanya salinan fitur .callvoip dari haimiyaai. TIDAK dimuat otomatis oleh Haimiya MD
karena butuh komponen yang tidak ada di Haimiya:

  - paket npm: @roamhq/wrtc, @zapo-js/voip, yt-search
  - baileys fork "haimiyasync-baileys" (Haimiya memakai @itsliaaa/baileys) untuk fungsi panggilan grup
  - penulisan ulang ke format plugin Haimiya (file ini masih gaya ESM haimiyaai)

Haimiya sudah punya .playcall (panggilan 1-on-1 lewat lib/voip.js) yang tetap jalan seperti biasa.
Kalau mau .callvoip benar-benar aktif, perlu diuji langsung di bot yang tersambung ke WhatsApp.

CATATAN PLAYCALL
----------------
Perintah joincall / ringcall (panggilan GRUP) dari haimiyaai ikut butuh fork di atas (sock.offerCall) dan tidak dipindahkan.
Yang dipindahkan ke Haimiya (jalan di atas .playcall Haimiya, panggilan privat): antrean (.queuecall), .skipcall, .stopcall, .statuscall/.npcall, .listcall.


UPDATE: .callvoip sudah dipindahkan ke plugins/group/callvoip.js (lib/voip/*, library/groupCall.js). Perintah yang sama dengan .playcall tidak dipakai. Butuh: npm i @zapo-js/voip @roamhq/wrtc yt-search zapo-js @ffmpeg-installer/ffmpeg. Belum diuji langsung di WhatsApp.
