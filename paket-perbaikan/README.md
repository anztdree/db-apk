# PAKET PERBAIKAN — respons komplain uji device 1.0.0

Semua isi paket ini TANPA REBUILD — hidup di android/data. Sumber kebenaran:
studi biner `docs/MAIN-SERVER-STUDY.md` (§3-§7) + `docs/BAGIAN-93-…md` (93.5).

## 1. MONITOR v2 (dashboard 4000) — jawaban "log tidak membantu"

Salin 3 file dari `monitor-site/` ke device:

```
adb push monitor-site/index.html   /storage/emulated/0/Android/data/com.db.local/server/monitor/index.html
adb push monitor-site/monitor.css  /storage/emulated/0/Android/data/com.db.local/server/monitor/monitor.css
adb push monitor-site/monitor.js   /storage/emulated/0/Android/data/com.db.local/server/monitor/monitor.js
```

Yang baru (semua berjalan di browser dari /logs + /wire — dex tidak berubah):
- STREAM — kontrak owner utuh (HH:MM [ BAGIAN ] icon pesan · verbatim · tanpa
  klik-detail · tanpa ×N · salin = persis render) + ARSIP semua baris sesi.
- KAWAT — konsep port SATU rantai + nilai live: 9527 = LOKER BIN di APK
  (config_BS.properties, terkunci), 5050 = ALAMAT DI DALAM ISI BIN
  (url+update, edit live) — dua lapisan, bukan duplikat.
- KAMUS — kosakata main.min.js ↔ baris log (TSSocketClient, handler.process,
  serverItem, registChat, myTeamServerSocketUrl, SaveUserEnterInfo, 跳转 = runScene
  "OverScene", dst).
- ACTION — peta maju-mundur: setiap handler.process {type,action} + ACK ret
  + ukuran data; DIAM = file ACK kosong/hilang + path file-nya.
- DUNIA — kunci `UserDataParser.saveUserData` (94 kunci) × status
  ADA/KOSONG/TIDAK ADA dari ACK enterGame terakhir + WAJIB 9.
- SEHAT — pipa capture v5 (console wrap, io trap, jembatan, Log_Clean,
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

```
adb push paket-perbaikan/main-server/data/userState.json \
  /storage/emulated/0/Android/data/com.db.local/server/main-server/data/userState.json
```

File-ACK dibaca ulang TIAP event — cukup login ulang. UJI YANG DITONTON:
(1) registChat mulai muncul tiap ~3 dtk = onOk LOLOS; (2) panel DUNIA
menghitung kontrak; (3) 跳转 berjalan = layar game muncul.
Bila masih gugur: pipa capture (dex) perlu rebuild untuk menamai baris
JS-nya — batas jujur paket ini.

## 3. DEDUP server/bs — jawaban "duplikat main.min_243021c9 dst"

Lihat `bs-dedup/README-DEDUP.md` — 9 file superseded (4.0 MB, termasuk
`main.min_243021c9.js`) + `dedup.sh` pindah-ke-trash; 1117 file lain
dilaporkan tanpa dihapus (konservatif).

## 4. Yang TIDAK bisa lewat file (butuh rebuild — keputusan owner)

- Teks baris STREAM (dex) — verbatim, label "SISTEM"/frasa di dalamnya.
- Pipa capture v5 di dalam WebView (ClientCapture.inject — string dex).
- 9527 CONFIG-BIN + 9530 SDK-SERVER (config_BS.properties/QHinfo di APK).
- Ekstraksi boot yang menyalin semua varian (MainServerConfig/extract).
