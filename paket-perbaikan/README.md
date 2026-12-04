# PAKET PERBAIKAN — respons komplain uji device 1.0.0

Sumber kebenaran: studi biner `docs/MAIN-SERVER-STUDY.md` (§3-§7 + §10)
+ `docs/BAGIAN-93-…md` (93.5) + jurnal readme ## 93/## 94.

## 0. PEMASANGAN — DOKTRIN NO-ADB (arahan owner, dikunci Bagian 93)

Instruksi adb DICABUT SELURUHNYA (owner: "log natural dari main.min.js
sudah jelas cukuplah ini reverse engineering!! buka urusan adb !"). Dua
jalur sah:

1. **TANPA REBUILD** — semua isi paket hidup di android/data (file disk).
   Penempatan file di device adalah domain owner (file manager / cara
   owner sendiri). Repo hanya menyediakan ISI file + penjelasannya —
   tidak ada perintah transfer dari sini, sekarang dan selamanya.
2. **DENGAN BUILD** (rebuild sudah berjalan — nuansa natural, TANPA label
   versi, readme ## 95) — SEMUA otomatis TANPA sentuh device:
   - monitor v2 ikut `assets/server_root/monitor/` → ekstraksi disk-first
     otomatis ke `Android/data/com.db.local/server/monitor/` (pola
     Bagian 37 — file lama di device ditimpa oleh ekstraksi? TIDAK —
     disk-first: file yang SUDAH ADA tidak ditimpa; hapus lama → terekstrak baru),
   - userState 47 kunci sudah di-seed DI DEX (MainServerSeeds — Bagian 94
     sinkron) — `main-server/data/userState.json` disk-first: file lama
     (10 kunci) tidak ditimpa otomatis; hapus file lama di device → boot
     berikutnya menanam 47 kunci,
   - capture v6 (onack/onconnect/ondisconnect + watcher 5 fakta) ikut dex.

## 1. MONITOR v2 (dashboard 4000) — jawaban "log tidak membantu"

Isi: `monitor-site/` (index.html + monitor.css + monitor.js). Semua
berjalan di browser dari /logs + /wire — dex tidak berubah:
- STREAM — kontrak owner utuh (HH:MM [ BAGIAN ] icon pesan · verbatim ·
  tanpa klik-detail · tanpa ×N · salin = persis render) + ARSIP semua
  baris sesi.
- KAWAT — konsep port SATU rantai + nilai live: 9527 = LOKER BIN di APK
  (config_BS.properties, terkunci), 5050 = ALAMAT DI DALAM ISI BIN
  (url+update, edit live) — dua lapisan, bukan duplikat. Untuk RE
  main.min.js: cukup satu istilah — CONFIG 5050 (9527 hanya disebut bila
  membahas lapisan native).
- KAMUS — kosakata main.min.js ↔ baris log (TSSocketClient,
  handler.process, serverItem, registChat, myTeamServerSocketUrl,
  SaveUserEnterInfo, 跳转 = runScene "OverScene", dst).
- ACTION — peta maju-mundur: setiap handler.process {type,action} + ACK
  ret + ukuran data; DIAM = file ACK kosong/hilang + path file-nya.
- DUNIA — kunci `UserDataParser.saveUserData` (94 kunci) × status
  ADA/KOSONG/TIDAK ADA dari ACK enterGame terakhir + WAJIB 9.
- SEHAT — pipa capture (console wrap, io trap v6, jembatan, Log_Clean,
  CrashHook, watcher) + aliran console game + daftar 404 aset hilang.

## 2. KONTRAK DUNIA (userState.json) — jawaban "跳转 tidak terjadi"

Rantai kematian (terverifikasi biner §3.2): ACK enterGame ret 0 →
`loginSuccessCallBack(e)` = `saveUserData(e)` → exception di parser →
`runScene("OverScene")` (= 跳转) tidak pernah jalan →
`reportToLoginEnterInfo()` tidak pernah terkirim → socket login/main
"berakhir" tanpa aktivitas. PEMBUKTIAN tambahan: `registChat` tiap 3 dtk
(`ts.chatInterval=setInterval(registChat,3000)`) di-set SETELAH onOk —
pada log device TIDAK ADA registChat = onOk gugur sebelum baris itu.

Perbaikan: `main-server/data/userState.json` diperluas 10 → 47 kunci
(kunci rantai parser tanpa-guard diisi `[]`; bentuk terdokumentasi studi
diisi persis; skalar falsy aman; kunci guarded ber-bentuk tak diketahui
sengaja dikosongkan — absen = aman, terlihat TIDAK ADA di panel DUNIA).
Seed di dex sudah disinkronkan (MainServerSeeds — wajib 9 utuh).

File-ACK dibaca ulang TIAP event — file baru di device = cukup login
ulang. UJI YANG DITONTON: (1) registChat mulai muncul tiap ~3 dtk = onOk
LOLOS; (2) panel DUNIA menghitung kontrak; (3) 跳转 berjalan = layar game
muncul. Bila masih gugur: capture v6 (readme ## 93 — Socket.onack/
onconnect/ondisconnect) akan MENAMAI mata rantai yang gugur — kode sudah
di repo, menunggu oke build.

## 3. DEDUP server/bs — jawaban "duplikat main.min_243021c9 dst"

Lihat `bs-dedup/README-DEDUP.md` — 9 file superseded (4.0 MB, termasuk
`main.min_243021c9.js`) + `dedup.sh` pindah-ke-trash; 1117 file lain
dilaporkan tanpa dihapus (konservatif). Status: `main.min_777039fc.js` =
AKTIF (diload index-native, hash sama CDN live); `main.min_243021c9.js`
= versi lama BAWAAN assets APK asli — bukan duplikat tambahan mod.

## 4. Yang TIDAK bisa lewat file (butuh rebuild — keputusan owner)

- Teks baris STREAM (dex) — verbatim, label "SISTEM"/frasa di dalamnya.
- Pipa capture di dalam WebView (ClientCapture.inject — string dex) —
  KODE capture v6 SUDAH SIAP di repo (readme ## 93), menunggu oke build.
- 9527 CONFIG-BIN + 9530 SDK-SERVER (config_BS.properties/QHinfo di APK).
- Ekstraksi boot yang menyalin semua varian (MainServerConfig/extract).
