# BAGIAN 37 — PETA PORT BARU + MONITOR SITE KE ANDROID/DATA (oke owner, TERPASANG)

Tanggal: 3 Des 2026 · Status: kode ditulis + smoke desktop 35/35 PASS + dashboard
dicek di browser (banner, tag per baris, panel KAWAT). BUKAN rencana — ini
catatan fakta implementasi.

## 37.1 — PETA PORT BARU (arahan owner, kamus main.min.js terverifikasi biner)

Sumber kamus = `main.min_777039fc.js` (diambil langsung dari APK mod v36 via
Range request LFS, TIDAK dari dokumen):

| PORT | NAMA | KAWAT (kamus main.min.js / native) | BUKTI |
|------|------|------------------------------------|-------|
| 4000 | LOGGER (+fallback 4001) | dashboard debug (owner: tetap) | — |
| 9527 | CONFIG-BIN | `config_BS.properties` (APK) → `setting_BS_Android.bin` | 93.1 #1 |
| 5050 | CONFIG-SERVER | config bin `url`+`update` (dibaca native) → index-native.html + bs/upgrade | 93.3 config bin |
| 5051 | LOGIN-SERVER | `loginClient` = TSSocketClient `"login-server"` → native `getLoginServer()` = `loginServer`+`loginPort`; `/loginchecknative` native = `loginServer`+`loginWebPort` | main.min.js 8x |
| 5052 | MAIN-SERVER | `mainClient` = TSSocketClient `"main-server"` → `serverItem.url` | main.min.js connectToServer |
| 5053 | CHAT-SERVER | `chatClient` = TSSocketClient `"chat-server"` → `serverItem.chaturl` = ACK `registChat` `_chatServerUrl` | main.min.js 2x |
| 5054 | DUNGEON-SERVER | `dungeonClient` = TSSocketClient `"dungeon-server"` → `serverItem.dungeonurl` (ditimpa ACK enterGame `myTeamServerSocketUrl`) | main.min.js 5x |
| 9530 | SDK-SERVER | `QHinfo` (APK) — owner tidak menyebut, tetap | 93.1 #2 |

9528 (CDN lama) MATI — semua kawat yang menunjuknya diganti:
- config bin `url`+`update`+`loginPort` 9528 → **5050/5050/5051**
- `loginWebPort` 5050 lama → **5051** (SAMA dengan loginPort — kebingungan
  dua nama hilang: keduanya kunci NATIVE, tidak dibaca main.min.js)
- `serversetting.json` `loginserver` 9528 → **5051** (fallback loginClient)
- serverList ACK `serverItem.url` 9528 lama → **5052**, + `chaturl` 5053 +
  `dungeonurl` 5054 (kunci yang DIBACA client; `urlInner`/`chatInner` DIHAPUS —
  kunci tanpa konsumen di main.min.js, aturan kunci-konsumen Bagian 65)

## 37.2 — NORMALISASI EDIT-LIVE (anti stuck, tanpa rebuild)

Satu sumber kebenaran port = konstanta `LoggerCore` (dex). File live di
android/data ditata ulang otomatis:
- `setting_BS_Android.bin` (9527): saat menyaji — `url`/`update` (host
  127.0.0.1 saja; URL non-lokal DIHORMATI) → 5050, `loginPort`+`loginWebPort`
  → 5051; hasil DITULIS KEMBALI ke disk (XOR "DragonBall", atomik). Log 🧾
  NORMALIZE sekali saat ada perubahan.
- `serversetting.json`: saat BOOT → `loginserver` → 5051 (pola sama).
- `GetServerList.json` seed baru menunjuk port baru — file existing owner
  TIDAK ditimpa (aturan folder); owner hapus file → seed baru.
- `registChat` seed → `_success:true` + `_chatServerUrl` 5053 (chatClient
  hidup; roomId "" = falsy → skip joinRoom — owner isi nilai asli live).

## 37.3 — SOCKET.IO LOGIN: DUA JALUR, TIDAK ADA YANG STUCK

- Chain `/socket.io/` di **5050** (origin halaman — pola v3 FIX STUCK terbukti
  6 log device) memakai handler LOGIN-SERVER yang sama.
- Listener LOGIN-SERVER **5051** penuh (kawat `loginPort`/`loginWebPort`).
- Routing event tetap BY EVENT (verify / 6 atlas → LoginAck; lainnya →
  ACK-GATE per dirFor) — listener mana pun menerima, jawaban sama.
- Peran sesi = peran LISTENER (bukan lagi urutan sesi).

## 37.4 — MONITOR SITE PINDAH KE ANDROID/DATA (arahan owner)

- File hidup: `android/data/com.db.local/server/monitor/` — `index.html` +
  `monitor.css` + `monitor.js` (sumber: folder `monitor-site/` repo, sisipkan
  ke `assets/server_root/monitor/` saat build APK mod → ekstraksi otomatis).
- Logger 4000 menyaji disk-first (edit live TANPA rebuild dex); folder belum
  ada → dashboard embedded fallback (dex tetap jalan di device lama).
- `/monitor.css` & `/monitor.js` dari disk (embedded tak butuh file terpisah).

## 37.5 — DASHBOARD v37 SESUAI KAMUS (instrumen RE)

- Banner 8 baris: `#CONFIG-BIN 9527 : AKTIF … #LOGGER 4000 : AKTIF` — satu
  baris per server + penjelas kawat singkat.
- **Panel KAWAT** (`GET /wire`): kamus kawat RE per server — kunci kamus
  main.min.js + nilai LIVE dari file android/data vs konstanta dex; "PORT
  HIDUP: …" di bawahnya. loginPort=5051 · loginWebPort=5051 tampil satu
  baris — kebingungan nama selesai.
- Tag baris per port: 5051 LOGIN-SERVER 📡 · 5052 MAIN-SERVER 🕹️ · 5053
  CHAT-SERVER 💬 · 5054 DUNGEON-SERVER ⚔️ · 9530 SDK-SERVER · sisanya SISTEM
  (kata owner: index-native/manifest/startgame/upgrade/setting-bs = SISTEM).
- FIX: baris seed dulu salah tag `[SDK-SERVER]` (Db.log memakai PORT_SDK) →
  kini SISTEM (LOGGER 4000).

## 37.6 — VERIFIKASI (desktop, bukan device)

`rebuild-src/verify_peta37.py` — boot HarnessMain (layout merged = device:
serverRoot == docroot) → **35/35 PASS**:
1. 8 port bind (9527/5050/5051/5052/5053/5054/9530/4000)
2. chain socket.io login di 5050 (origin halaman) + frame 40
3. GetServerList ACK di 5051 → `serverItem.url` 5052 · `chaturl` 5053 ·
   `dungeonurl` 5054 · TANPA port lama
4. registChat ACK di 5052 → `_chatServerUrl` 5053
5. config bin 9528/5050 → 5050/5051 (respons HTTP + file disk ikut berubah,
   path+query utuh)
6. `/wire` semua nilai live cocok + serversetting 5051
7. monitor site disk-first + fallback embedded + restore
Plus dashboard dibuka di browser: banner 8 server, panel KAWAT, tag per baris,
format `HH:MM [ BAGIAN ] icon pesan` — sesuai kontrak owner (v30).

## 37.7 — BATAS JUJUR

- Semua uji = desktop JVM + browser headless. APK mod v37 sudah DIBANGUN di
  sandbox (javac 21 + D8 8.3.37 + uber-apk-signer — rantai REBUILD-PATTERN.md):
  `release-mod/db-local(MOD-LOCALSERVER-v37).apk` (LFS, sha 7542869f…, sign
  v1/v2/v3 keystore SAMA). Bukti: verify-artifacts/build_v37_20261203.txt.
  Uji DEVICE (install + login + masuk game) = owner.
- `client.mjs` harness v32 masih menunjuk port lama (9528) — sejarah; uji
  peta baru = `verify_peta37.py`.
- Panel KONTRAK DUNIA saveUserData (93.5) belum jadi panel — kawat dulu;
  owner selanjutnya bila minta.

— AKHIR BAGIAN 37.
