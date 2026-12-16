# db-apk — Proyek Mod Rebuild DragonBall H5 (Super Fighter Idle)

> **Peran dokumen ini**: rencana kerja AI developer + knowledge base teknis proyek.
> **Status**: v2.9 (16 Des 2026) — **KOREKSI STRUKTUR OWNER KE-6 + REBUILD APK v1.0.0 (pengganti file)**: **di sebelah `files/` hanya ada SATU folder `server/` — SEMUA komponen (debug, login-server, main-server, chat-server, dungeon-server, log-server, sdk) DAN boot/config/modul/sistem/data/log DI DALAM `server/`** (dulu tersebar di sebelah `files/` — melenceng dari kesepakatan, kini dibetulkan); **mesin `modserver/` (deps+shim+pointer) pindah ke penyimpanan INTERNAL app (`/data/data/…/files/modserver`) — TERSEMBUNYI, tidak pernah muncul di Android/data**; `pointer.js` ditulis Service saat runtime (path otak absolut). APK pengganti `DB-Mod-v1.0.0.apk` SHA-256 `af1817eb…2446f4` (versi TETAP 1.0.0): **install baru otomatis MEMBERSIHKAN sisa folder lama** (chat-server/, debug/, modserver/, dll. yang tersebar). Bug `:4000` mati ditembak dua akar: (1) `pasangDeps` memakai `require.resolve` yang tidak lewat hook shim → crash-loop; (2) ekstraksi seed tanpa validasi CRC + penanda versi di dalam otak. Uji simulasi Service eksak + uji end-to-end sandbox SEMUA HIJAU (setting XOR ✅, loginGame ✅, GetServerList ✅, verify ret=0 ✅, enterGame hero 1205/gold 10000 ✅, registChat ✅, chat verify+login ✅, log-server ✅, panel :4000 ✅). Klien 100% asli (byte-identik APK asli). Rincian: Bagian 3.4 + changelog v2.9.
> Semua temuan di bawah **diverifikasi langsung** dari APK terdekompilasi, aset terdekripsi, dan probe ke server live (bukan tebakan) — diuji 2× pada 15 Des 2026 (pagi & malam WIB).

---

## 0. Ringkasan 60 Detik

1. Game = **DragonBall H5** (publikasi barat: *Super Fighter Idle*), engine **Egret (HTML5/JS)** — semua logika game ada di JavaScript, tidak ada native game yang perlu dibedah.
2. **Seluruh kripto game sudah dipecahkan DAN terbukti**: handshake `verify` XXTEA buatan kita **diterima game server live** (`ret: 0`), format bundel onepiece bisa didekrip total, setting bootstrap tinggal XOR `"DragonBall"`.
3. **Server asli masih hidup semua** (per 15 Des 2026): bootstrap, CDN, login server, dan **2115 game server online** (server terbaru #2115 dibuka 11 Des 2026). Jendela pengarsipan masih terbuka.
4. Protokol terpetakan penuh: **socket.io (EIO=3)**, RPC tunggal `handler.process` berformat `{type, action, ...param, version:"1.0"}`, respons `{ret, data(string JSON), compress}`, push via `Notify`. **522 endpoint dari 63 modul** sudah diekstraksi dari `main.min.js` (v11391; berkas identik di v11390 — lihat 2.10).
5. Desain mod (**v2.6**, Bagian 3): APK = **MESIN** saja (Egret asli + `libnode.so` + Service + bundel `modserver/` — boleh tersembunyi). **OTAK** di `Android/data/com.db.local/` bersebelahan folder client `files/`. **Komponen dinamai persis seperti aplikasi asli memanggilnya** (grep tervalidasi): `debug/` :4000 (panel monitor), `server/` :9000 (boot `index-native.js` menyajikan root URL `/bs/` dari folder `server/sistem/`), `login-server/` :9001, `main-server/` :9002, `chat-server/` :9003, `dungeon-server/` :9004, `log-server/` :9005, `sdk/` (pintu menyusul). Entry semua komponen = `index.js`; salinan klien (`serversetting.json`, `clientversion.json`, `index-native.html`) pakai nama asli di tempat aslinya di `server/sistem/`. Alur lengkap dari APK dibuka: **Bagian 3.7**.

---

## 1. YANG MASIH DIBUTUHKAN DARI OWNER (hanya 2 — sisanya terjawab oleh desain)

| # | Kebutuhan | Default bila tidak dijawab |
|---|-----------|----------------------------|
| P1 | **Capture login sungguhan dari perangkat pemain, sebelum server asli mati** (akun channel BS — probe saya ditolak `errorCode 103`). Rekaman `handler.process` login→enterGame = acuan format respons penuh. Tanpa ini proyek tetap jalan (format direkonstruksi dari kode klien), risiko hanya naik sedikit | Lanjut dari pembacaan kode klien |
| P2 | SDK pihak ketiga (Google Billing/Facebook/QuickGame) dinonaktifkan di APK rebuild | Dinonaktifkan (stub) |

---

## 2. PETA TEKNIS LENGKAP (KNOWLEDGE BASE)

### 2.1 Identitas

| Atribut | Nilai |
|---|---|
| File | `db-local(Original-DO NOT DELETE!).apk` (di repo ini, via Git LFS) |
| SHA-256 | `b308c44de6ec082a70c39e388a2cef4e9cdc1cee30b38c14a30bef86a7bc2218` |
| Paket | `com.db.local`, versi 1.0.1 (versionCode 1), nama tampil "DB - Local" |
| Manifest | minSdk 21, targetSdk 30; Application `com.zhuhuan.game.Application`; `usesCleartextTraffic=true` + `networkSecurityConfig` → `res/xml/network_security_config.xml` berisi **`cleartextTrafficPermitted="true"` global**; `requestLegacyExternalStorage=true`; 12 permission (INTERNET, BILLING, storage, wifi/system, dsb.) |
| Aktivitas utama | `com.zhuhuan.game.LaunchActivity` → `MainActivity` |
| Engine | Egret HTML5: `libegret.so` (arm64 + v7a) + `assets/runtime-dex.jar` dimuat `DexClassLoader` (string `runtime-dex.jar` & `runtime-dex.jar_temp` di classes.dex) |
| Proteksi | `libgavesec.so` (arm64 + v7a) — tidak disentuh saat rebuild |
| SDK di dex/manifest | QuickGame (t4game.com — `assets/QHinfo` = `http://qsdk.t4game.com`), Google Play Billing, Facebook, Huawei Pay (HW*), Adjust/AppsFlyer |
| Dibangun | 16 Des 2021 17:41 (timestamp entry APK), konten live terakhir 8 Des 2026 |
| Kanal | **BS** — `LaunchActivity` memilih `config_%s.properties` via `sdkName` (string `"BS"` di dex) → `assets/config_BS.properties` |
| Config bootstrap | `EntryPoint1` **+ pasangan `EntryPoint1_debug`**, `EntryPoint2` **+ `EntryPoint2_debug`** (base64 — terdekrip = URL di 2.2); `assets/config.properties` = channel default lain (tidak dipakai) |

### 2.2 Status infrastruktur asli (uji langsung 15 Des 2026)

| Komponen | Endpoint | Status |
|---|---|---|
| Bootstrap setting | `https://configus.sjmobilegame.com/bs/db/android/setting_BS_Android.bin` (+ mirror `configus-1257066086.cos.na-siliconvalley.myqcloud.com`) | **HIDUP** (711 B, identik di dua tempat) |
| CDN konten | `https://dragonh5cdn.popoh5.com/bs/` (index-native.html, js, upgrade) | **HIDUP** |
| Versi klien | `bs/resource/properties/clientversion.json` = `20261208_184404-EN` | Di-update 8 Des 2026 |
| Login server | `https://login.popoh5.com:610` (socket.io EIO=3) | **HIDUP** — tanpa handshake verify |
| Game server | `https://s{1..2115}-bs.popoh5.com:8xxx` | **HIDUP** — 2115/2115 online, server #2115 dibuka 11 Des 2026, dengan handshake verify |
| Battle log | `http://log.sjflaregame.com:10000/error/battle/client` | dipakai klien utk laporan (sumber: script di `index-native.html`) |
| QH SDK | `http://qsdk.t4game.com` | sumber: file `assets/QHinfo` di APK |

Fakta penting: game asli masih membuka **server baru setiap pekan**. "Segera mati" = kabar komunitas; infrastruktur belum mati. → **Manfaatkan jendela ini untuk arsip + capture.**

Semua baris status di atas diuji ulang 15 Des 2026 (malam WIB): bootstrap 200/711 B di kedua EntryPoint, CDN 200, login & **2115 game server online**, verify `ret:0` — tabel lengkap di **2.11**.

### 2.3 Peta domain & endpoint

```
APK asli
 ├─ assets/config_BS.properties        → EntryPoint1/2 (+ pasangan *_debug) (base64)
 │    ├─ https://configus.sjmobilegame.com/bs/db/android           (bootstrap utama)
 │    └─ https://configus-1257066086.cos.na-siliconvalley.myqcloud.com/bs/db/android (mirror)
 │         ├─ setting_BS_Android.bin   (XOR "DragonBall") ← pengaturan utama
 │         └─ com_db_local.bin         (channel khusus; 404 dicek ulang 15 Des → klien lanjut EntryPoint berikutnya)
 ├─ CDN dragonh5cdn.popoh5.com/bs/
 │    ├─ index-native.html?v=...        (entry game)
 │    ├─ upgrade/{base.version, resource.version, all.zip, base.zip, upgrade.json, size.json, NNNN_MMMM.zip}
 │    └─ resource/properties/{serversetting.json, clientversion.json}
 ├─ Login https://login.popoh5.com:610  (socket.io, TANPA verify)
 └─ Game  https://s{ID}-bs.popoh5.com:{PORT}  (socket.io, DENGAN verify)
```

Isi `setting_BS_Android.bin` hasil dekrip (lihat `referensi/setting_BS_Android.json`):
```json
{
  "testMode": 1,
  "url": "https://dragonh5cdn.popoh5.com/bs/index-native.html?v=202109150935",
  "update": "https://dragonh5cdn.popoh5.com/bs/upgrade",
  "loginServer": "https://login.popoh5.com",
  "loginPort": 610, "loginWebPort": 510,
  "clientParams": { "supportLang": ["en","fr","kr"], ... }
}
```

Isi `serversetting.json` (yang dibaca JS game):
```json
{ "loginserver": "https://login.popoh5.com:610", "requireSDK": false }
```

### 2.4 Rantai bootstrap 1:1 (dari LaunchActivity)

1. `sdkName = "BS"` → baca `assets/config_BS.properties` → decode Base64 EntryPoint1/2.
2. GET `{EntryPoint}/setting_BS_Android.bin?rnd=<random>` → dekrip **XOR berulang kunci `"DragonBall"`** → JSON. Kunci `"Android{versionCode}"` dicari (`Android1` ada di dex) — tidak ada di setting live → nilai dibaca dari root JSON. (Uji ulang v2.4: unduh live → XOR → **byte-identik** `referensi/setting_BS_Android.json`.)
3. GET `{EntryPoint}/{paket-dengan-titik→garis-bawah}.bin` (`com_db_local.bin`) → info channel (kini 404; klien lanjut ke EntryPoint berikutnya).
4. Filter IP per negara bila diaktifkan (`IsFilterIP` — kunci tidak ada di setting live: mati).
5. Bandingkan versi: `assets/game/base.version` (110) dan `resource.version` (11220) vs versi di `{update}/base.version` dan `{update}/resource.version` (live: 110 / 11391).
6. Unduh zip sesuai kondisi → ekstrak ke storage app → rename aset via peta `vvcc.bin` / `vvcc_tc.bin`.
7. `MainActivity` → `EgretNativeAndroid.initialize(index-native.html)` → `runtime-dex.jar` dimuat via `DexClassLoader` → game JS jalan.

### 2.5 Sistem hot update 1:1

| File di CDN | Fungsi | Status arsip (dicek ulang 16 Des 2026) |
|---|---|---|
| `manifest.json` (root `/bs/`) | Daftar 15 script yang di-xhr shell (`initial` 7 + `game` 8) | ✅ `arsip-cdn/manifest.json` (533 B) |
| `upgrade/base.version` | Versi paket dasar | ✅ `arsip-cdn/base.version` (live: `110`) |
| `upgrade/resource.version` | Versi resource | ✅ `arsip-cdn/resource.version` (live: `11391`) |
| `upgrade/upgrade.json` | Peta `{versiLokal: "versiLokal_versiBaru.zip"}` + `"all": "all.zip"` — live hanya entri 11387–11390 | ✅ `arsip-cdn/upgrade.json` (130 B) |
| `upgrade/size.json` | Ukuran paket: `base` 31.015.076 / `all` 19.385.105 / patch 252.569 | ✅ `arsip-cdn/size.json` (105 B) |
| `upgrade/all.zip` | Paket penuh: **19.385.105 B = persis size.json**, 591 file + 61 folder-entry; `js/` 11 file versi baru + `resource/` 579 json; `resource.version` di dalamnya = **11391** (SHA-256 `222d2e18…5816e2`) | ✅ `arsip-cdn/all.zip` — **DIGANTI 16 Des** (arsip lama ≠ live) |
| `upgrade/base.zip` | Paket dasar: 31.015.076 B, 2367 file + 249 folder-entry; 1764 gambar **nama asli** + js inti 2019 (15 file versi lama) | ✅ `arsip-cdn/base.zip` (identik live) |
| `upgrade/NNNN_MMMM.zip` | Patch antar versi (mis. `11390_11391.zip` = 252.569 B, hanya resource) | ✅ `arsip-cdn/11390_11391.zip` (identik live) |

Jalur klien bundle 11220 (diperiksa ulang 16 Des): tidak ada entri `11220` di `upgrade.json` → unduh `all.zip` → isi internalnya kini **11391 langsung** (CDN re-zip antara 15–16 Des; nama 591 file & SHA-1 `main.min_777039fc` identik dengan arsip lama) → **selesai — TANPA patch tambahan**. Komposisi js klien = 11 dari all.zip (versi baru, termasuk `main.min_777039fc`) + 4 yang hanya ada di base.zip (`tween.min_6c5a88f9`, `assetsmanager.min_2ef412b7`, `dragonBones.min_6252b9c4`, `default.thm_4d02a3c6`) = 15 file sesuai `manifest.json`. **`resource/properties/` TIDAK ada di all.zip** — `serversetting.json`/`clientversion.json` = file CDN terpisah (salinan mod: `server/sistem/resource/properties/`).

Mekanisme inilah yang dipakai untuk update konten mod **tanpa rebuild APK** (unduhan berasal dari root URL `/bs/` :9000 = localhost — URL 1:1 CDN asli; folder disk `server/sistem/`).

### 2.6 Kriptografi — 4 skema, semuanya sudah bisa direproduksi

**(a) Bundel onepiece (XXTEA varian Egret)** — untuk `vvcc.bin` (183 KB → peta rename aset), `vvcc_tc.bin` (11 KB → peta tekstur), `pschent_full_tired.bin` (9,4 MB → **ZIP 741 file** js/*, teruji ulang v2.4), `voyage_fancy_radius.bin` (preload 1,2 MB):
```
[0:16]   header bebas
[16:32]  magic ASCII "onepieceencrypts"
[32:48]  kunci 16-byte XOR "onepiecedecryptk"
[48:]    XXTEA varian Egret (MX di bawah), little-endian, padding = byte terakhir
MX(sum,z,y,p,e,k) = ((z^sum) + (y ^ k[(p&3)^e])) ^ ((y>>>5 ^ z<<2) + (y<<4 ^ z>>>3))
```
Dekriptor siap pakai: `tools/onepiece_decrypt.py` (sudah teruji: menghasilkan peta aset JSON + ZIP kode JS).

**(b) Setting bootstrap** = JSON XOR `"DragonBall"` berulang (uji ulang v2.4: byte-identik `referensi/setting_BS_Android.json`). (c) **Handshake verify** = XXTEA gaya JS klasik + Base64, kunci `"verification"` (12 byte → `k[3]` kosong, berperilaku 0 — detail penting; persis implementasi `TEA.encrypt` di main.min):
```
MX = ((z>>>5 ^ y<<2) + (y>>>3 ^ z<<4)) ^ ((sum^y) + (key[(p&3)^e] ^ z))
delta=0x9E3779B9, rounds=6+floor(52/n)
```
**TERBUKTI**: probe ke `s2115-bs.popoh5.com:8261` — server kirim challenge UUID v4 → jawaban enkripsi kita diterima `{ret:0}`. (`tools/probe_verify.js`)

**(d) Kompresi respons** = LZString `compressToUTF16` / `decompressFromUTF16` (ada `lz-string.min_*.js` di bundle).

### 2.7 Protokol socket.io 1:1

- **Transport**: socket.io **EIO=3** — klien di bundle `socket.io.min_57ea9db7.js` = **v2.1.2**; server mod: `socket.io@2.5.x` di Node.js (sama-sama EIO=3).
- **Nama soket PERSIS di main.min.js** (grep 15 Des 2026, file `main.min_777039fc.js` live v11391):
  ```
  new TSSocketClient("login-server",!1)   ← login, TANPA verify
  new TSSocketClient("main-server",!0)   ← utama, DENGAN verify
  new TSSocketClient("chat-server",!0)   ← chat, DENGAN verify
  new TSSocketClient("dungeon-server",!0)← dungeon, DENGAN verify
  ```
  → Komponen mod dinamai persis begitu (Bagian 3.3).
- **Heartbeat**: `pingInterval 25000` / `pingTimeout 5000` = **default engine.io socket.io@2.x sisi server** — klien menerima nilainya dari handshake; server mod memakai default yang sama → identik tanpa konfigurasi.
- **RPC tunggal**: `socket.emit("handler.process", pesan, callbackAck)`.
- **Format permintaan**: `{ type, action, ...parameter, version: "1.0" }`.
- **Format respons**: `{ ret: 0, data: "<string JSON>", compress: <bool> }` — `ret` = hasil level socket; **kode bisnis ada di dalam `data`** (mis. `errorCode: 103` dengan `ret: 0`).
- **Push server**: event `"Notify"` → `{ret:"SUCCESS", data, compress}` — di dalamnya ada `action` (contoh terverifikasi: `"Kickout"`).
- **Reconnect**: `reconnectionAttempts: 10` + batas total `maxReconnectWaitTime = 6e5` ms = 600 dtk (grep TSSocketClient) → habis = balik ke layar login.
- **Argumen ke-2 `TSSocketClient` = `verifyEnable`** (grep: `this.verifyEnable=t`) — itulah arti `!1`/`!0` di atas; alur verify persis: `socket.on("verify", n => emit("verify", (new TEA).encrypt(n, "verification"), ack => 0 == ack.ret ? lanjut : error))` (grep).

### 2.8 Alur penuh start → masuk dunia → chat → dungeon (dengan bukti grep)

```
1. [login-server, tanpa verify]  User.loginGame {userId, password, fromChannel, subChannel, ...}
   → data: {loginToken, userId, nickName, isCreated, channelCode, securityCode, todayLoginCount, errorCode}
   (Server asli menolak channel "game_origin" → errorCode 103; server MOD tanpa pembatasan.)
2. [login-server] User.GetServerList {userId, subChannel, channel}
   → data: {serverList: [{serverId, url, urlInner, chatInner, name, online, openDate, merge, mergeTo, hot, new, offlineReason}]}
   (TERCAPTUR LIVE: 2115 server; urlInner="http://127.0.0.1:PORT" — pola localhost memang ada di desain asli; port inner = port publik + 10 pada 2115/2115 server, mis. 8261→8271)
3. [main-server, verify] user.enterGame {loginToken, userId, serverId, version, language, gameVersion}
   → data: seluruh state user (LZString) + myTeamServerSocketUrl
   GREP main.min: e.myTeamServerSocketUrl && (ts.loginInfo.serverItem.dungeonurl = e.myTeamServerSocketUrl)
4. [main-server] user.registChat {userId, version}
   → data: {_success, _chatServerUrl, _worldRoomId, _guildRoomId, _teamDungeonChatRoom, _teamChatRoom}
   GREP main.min: n._success && (ts.loginInfo.serverItem.chaturl = n._chatServerUrl, ...)
5. [chat-server] chat.login / chat.joinRoom {roomId, ...} — chat.sendMsg dst.
6. [dungeon-server] sinkronisasi tim (teamDungeonTeam.* / teamDungeonGame.*)
```

Sumber URL login (grep): `RES.getResByUrl(o+"resource/properties/serversetting.json?v="+Math.random(), function(n){ console.log("setting.loginserver:"+n.loginserver), t.loginClient.connectToServer(n.loginserver, e) })` — alamat login-server dibaca dari `serversetting.json`.

### 2.9 Permukaan API

**522 endpoint / 63 modul** diekstraksi dari `main.min.js` v11391 (identik v11390) → `referensi/api_endpoints.json` (ekstraksi ulang v2.4: hasil identik). Modul terbesar: `activity` (103), `guild` (34), `teamDungeonGame` (19), `hero` (20), `topBattle` (18), `war` (12), `expedition` (12), `friend` (16), `user` (13), `chat` (5), dst. Prioritas: `User`/`user` (login, enterGame, registChat) → `hero`/`equip`/`summon`/`hangup`/`mail`/`checkin` → sisanya bertahap (endpoint belum diimplementasi dibalas respons sah kosong, jangan error).

### 2.10 Versi konten

| Sumber | Versi | Isi |
|---|---|---|
| Bundle dalam APK | base 110 / resource 11220 | JS + aset teracak nama (peta vvcc) |
| all.zip (arsip 16 Des) | resource **11391** (internal) | 11 js versi baru + 579 resource json; 15–16 Des CDN re-zip (11390→11391) tanpa ubah isi: nama file & `main.min 777039fc` identik |
| base.zip (live) | base 110 | Aset gambar nama asli (tidak teracak) + js inti 2019 |

File inti identik 2021↔2026 (egret.min, eui, socket.io, lz-string, md5, game.min); yang berubah: `main.min.js` + `battlelogic.min.js` + tambahan `ThinkingAnalyticsSDK`.

### 2.11 AUDIT KEDUA (15 Des 2026) — verifikasi ulang independen + 4 koreksi

Semua cek dijalankan ulang dari nol (tanpa memakai hasil AI sebelumnya): unduh ulang APK & arsip dari Git LFS, parse AXML, jalankan script di `tools/`, probe live, grep `main.min_777039fc.js`.

| # | Cek | Metode | Hasil |
|---|---|---|---|
| 1 | SHA-256 APK vs pointer LFS | unduh ulang + `sha256sum` | identik `b308c44d…2218` |
| 2 | Manifest (paket, versi, aktivitas, SDK target, permission, cleartext) | parse AXML | ✅ + **temuan: `network_security_config.xml` bawaan sudah `cleartextTrafficPermitted="true"` global** |
| 3 | `config_BS.properties` | decode base64 | ✅ URL persis 2.2 (+ ternyata ada pasangan `*_debug`) |
| 4 | Bundle APK: `base.version` 110 / `resource.version` 11220; tanggal 2021-12-16 17:41 | baca file + timestamp zip | ✅ |
| 5 | Kripto onepiece | jalankan `tools/onepiece_decrypt.py` | ✅ `vvcc.bin`+`vvcc_tc.bin` = JSON peta aset; `pschent_full_tired.bin` = ZIP 741 file js |
| 6 | Setting bootstrap live | unduh + XOR `"DragonBall"` | ✅ byte-identik `referensi/setting_BS_Android.json` |
| 7 | Login server live + GetServerList | `tools/probe_login.js` | ✅ hidup, tanpa verify, ditolak `errorCode 103`, **2115 server** |
| 8 | Handshake verify ke #2115 | `tools/probe_verify.js` | ✅ `ret: 0` |
| 9 | 522 endpoint / 63 modul | `tools/extract_api.py` ulang | ✅ hasil identik |
| 10 | Nama soket + alur URL di `main.min.js` | grep ulang | ✅ TSSocketClient ×4, serversetting→loginserver, myTeamServerSocketUrl→dungeonurl, _chatServerUrl→chaturl, Kickout, 6e5 |
| 11 | HTTP bootstrap/CDN | curl ulang | ✅ 200; `com_db_local.bin` tetap 404; live `resource.version`=11391, `base.version`=110 |
| 12 | Pola port `urlInner` | hitung 2115 entri | ✅ inner = publik + 10 (2115/2115) |
| 13 | **Verifikasi ulang alur depan #0–#15** (16 Des): EntryPoint decode, setting XOR live (711 B, byte-identik), `com_db_local.bin` 404, `Android1`/`IsFilterIP` absen, versi lokal 110/11220 vs live 110/11391, `index-native.html` live identik referensi, grep main.min (4 socket + verify + reconnect 10/6e5), payload loginGame/GetServerList/enterGame/registChat, probe login (ret:0, errorCode 103), kamus endpoint **522 = 499 main + 6 login + 5 chat + 12 dungeon** (0 nama karangan) | ulang SEMUA langsung dari APK + CDN live | ✅ SEMUA COCOK + **1 celah**: arsip `all.zip` (19.385.098 B, internal 11390) ≠ live (19.385.105 B, internal 11391, = size.json) → arsip diganti; `manifest.json`/`upgrade.json`/`size.json`/`base.version`/`resource.version` belum diarsip → **diarsipkan** |

**Koreksi atas v2.3:**
1. **§3.9 poin 2 dibatalkan** — patch `networkSecurityConfig` tidak perlu: APK asli sudah membawa `res/xml/network_security_config.xml` berisi `<base-config cleartextTrafficPermitted="true"/>` → HTTP `127.0.0.1` langsung sah tanpa patch.
2. **§2.5/§2.10** — `all.zip` arsip = **v11390** (bukan 11391); v11391 hanya patch resource, `main.min` tidak berubah. *(Catatan v2.7: per 16 Des CDN re-zip — all.zip live kini internal 11391, ukuran = persis size.json; arsip ikut diganti — kondisi terkini lihat 2.5)*
3. **§2.7** — heartbeat 25000/5000 adalah default engine.io sisi server (bukan nilai tertulis di klien).
4. **§3.9 poin 1** — patch `config_BS.properties` wajib menyertakan **`EntryPoint1_debug`** (ada 2 varian per EntryPoint).

**Insiden & pemulihan 15 Des 2026**: `arsip-cdn/`, `referensi/`, `tools/` terhapus di GitHub (commit 887fc57..42cae1d, saat sesi berjalan) → dikonfirmasi owner → dipulihkan utuh dari clone lokal; pointer LFS identik, `base.zip` = SHA-256 `31dedf27…c6259a` tervalidasi (2616 file).

---

## 3. DESAIN SERVER FINAL — PONDASI

### 3.1 Keputusan inti
Runtime server = **Node.js tertanam dalam APK** (`libnode.so` via nodejs-mobile), berjalan sebagai **proses Android terpisah** `:modserver` — crash Node tidak membunuh UI game, dan sebaliknya.

Alasan (alternatif kalah di ketiganya):
1. Klien = socket.io **EIO=3**. Satu-satunya jaminan kompatibilitas 100% = server pakai **socket.io versi yang sama** → Node.js.
2. **Kode server = JavaScript** = hot-updatable seperti konten game; bug diperbaiki tanpa rebuild APK.
3. Semua kripto (XXTEA verify — diterima server live, XOR setting, LZString) = modul JS murni.

### 3.2 Prinsip MESIN vs OTAK (aturan owner — analogi nginx)

> *"Mesin boleh tersembunyi; config yang menggerakkan mesin tidak boleh disembunyikan."*

| | MESIN (dalam APK — tertutup, jarang berubah, ganti = rebuild) | OTAK (di `Android/data/com.db.local/` — terbuka, berubah kapan pun, TANPA rebuild) |
|---|---|---|
| Isi | `libnode.so`, Egret asli (`libegret.so`, `runtime-dex.jar`), `ModServerService`, bundel `modserver/` (deps+shim+pointer) | `server/**` (boot, config, modul socket TSSocketClient — **bukan config utama**, sistem/ = root konten klien, data/, log/), folder `login-server/ main-server/ chat-server/ dungeon-server/ log-server/ debug/ sdk/` |
| Aturan | Service **dilarang** mengandung logika (port/URL/versi/fitur) — tugasnya: siapkan folder → ekstrak seed bila perlu → baca `server/config.json` → jalankan pointer `require("<otak>/server/index-native.js")` | SEMUA tingkah laku ditentukan di sini; ganti/edit = push file + restart app |

Lokasi otak (keputusan owner): **bersebelahan dengan folder client** — client di `Android/data/com.db.local/files/` (wilayah launcher asli, tidak disentuh), otak di `Android/data/com.db.local/` (server/ + folder server + sdk — wilayah kita). **Owner tidak punya PC** — semua pengelolaan otak lewat browser HP di panel :4000 (editor config + editor file + restart); build APK dikerjakan AI di sandbox ini (hasil = file APK untuk di-install di HP).

### 3.3 Anatomi: SATU proses Node — TUJUH layanan + sdk — dinamai PERSIS seperti aplikasi asli

| Port | Komponen (folder di otak) | Entry | Nama di main.min.js / digantikan | Isi |
|---|---|---|---|---|
| **:4000** | `debug/` | `index.js` | — (milik kita; varian `"debug"` @151142, `EntryPoint1_debug` config_BS) | Panel web: log live, status, counter endpoint, akun, config aktif, editor, restart (3.6) |
| **:9000** | `server/` — **boot `index-native.js` sendiri yang menyajikan root** | `index-native.js` | pengganti **configus.sjmobilegame.com** (setting bootstrap) + **dragonh5cdn.popoh5.com** (CDN) | folder `server/sistem/` (URL `/bs/`): `index-native.html`, `manifest.json`, `js/` (**termasuk `main.min.js` + `js/sdk/`**), `resource/properties/*`, `db/android/setting_BS_Android.bin`, `upgrade/*` |
| **:9001** | `login-server/` | `index.js` | `TSSocketClient("login-server",!1)` ← login.popoh5.com:610 | `User` 6 action — **tanpa verify** |
| **:9002** | `main-server/` | `index.js` | `TSSocketClient("main-server",!0)` ← s{ID}-bs.popoh5.com:8xxx | verify XXTEA + `user.enterGame` + `user.registChat` + 59 folder type lainnya (499 action) |
| **:9003** | `chat-server/` | `index.js` | `TSSocketClient("chat-server",!0)` ← `chaturl` dari respons `registChat` | verify + `chat` 5 action |
| **:9004** | `dungeon-server/` | `index.js` | `TSSocketClient("dungeon-server",!0)` ← `dungeonurl` dari `myTeamServerSocketUrl` (enterGame) | verify + `teamDungeonTeam` 12 action |
| **:9005** | `log-server/` | `index.js` | pengganti **log.sjflaregame.com:10000** (varian `reportBattlleLog` di index-native.html) | terima POST laporan log klien → `server/log/` |
| **(pintu menyusul)** | `sdk/` | `index.js` | pengganti SDK asli popoh5/QuickGame (`assets/QHinfo` = qsdk.t4game.com); `initSDKDe` @150711, `getSdkLoginInfo` @1457414 | thirdParams/clientParams, accountLoginCallback, lapor login/CreateRole — **bersebelahan 4 server utama** (owner 16 Des) |

- Empat nama socket diambil **persis dari main.min.js** (bukan karangan — lihat 2.7). Root :9000 disajikan oleh boot sendiri (padanan nginx: satu proses, root statis = tugas inti) — **peta: URL `/bs/*` → folder disk `server/sistem/*`** (URL tetap 1:1 CDN asli; nama folder = keputusan owner 16 Des). `debug/`, `log-server/`, `sdk/` = peran dari varian & domain asli.
- **Entry semua komponen = `index.js`** (owner 16 Des 2026): folder membawa nama kamus (`login-server` dst. — persis string socket klien), file entry seragam `index.js` — konvensi Node, mudah dicari.
- Port berurut 9000–9005; 4000 blok sendiri untuk memantau. Semua nomor dari `server/config.json` — ganti port = edit config + restart.
- Bind: jalur game default `127.0.0.1`; `debug/` default `0.0.0.0` supaya HP lain di hotspot yang sama bisa membuka panel (tanpa PC).
- **Semua URL yang disodorkan ke klien diturunkan dari config yang sama**: `setting_BS_Android.bin` → `loginServer/loginPort`/`url`/`update`; salinan `serversetting.json` → `loginserver`; `GetServerList` → `url`; `registChat` → `_chatServerUrl`; enterGame → `myTeamServerSocketUrl`.
- `verify` = middleware main/chat/dungeon-server; login-server tanpa verify (fakta kode + probe). XXTEA = di `server/TSSocketClient.js` (**modul bersama — BUKAN config utama; socket ditangani masing-masing server**; kelas klien `TSSocketClient` @30514) — kode sama dengan `tools/probe_verify.js` yang diterima server asli.

### 3.4 Struktur folder lengkap

**A. Dalam APK — MESIN (hanya berubah via rebuild; NOL logika game):**
```
APK (com.db.local)
├── lib/arm64-v8a/
│   ├── libegret.so                    ← asli, TIDAK disentuh
│   ├── libgavesec.so                  ← asli, TIDAK disentuh
│   └── libnode.so                     ← [BARU] runtime Node — "nodejs" yang dimaksud owner (nodejs-mobile)
├── assets/
│   ├── config_BS.properties           ← [PATCH] EntryPoint1 & EntryPoint1_debug = http://127.0.0.1:9000/bs/db/android/ (EntryPoint2 dibiarkan = failover CDN asli)
│   ├── modserver/                     ← [BARU] bundel MESIN di APK; salinan runtime ke penyimpanan INTERNAL app (TERSEMBUNYI, hukum #6):
│   │   ├── deps.js                    ←     socket.io 2.x + lz-string dilebur esbuild (node_modules tidak ada di otak)
│   │   ├── shim.js                    ←     hook Module._load: require('socket.io'/'lz-string') → deps.js
│   │   └── pointer.template           ←     template: require("__OTAK__/server/index-native.js") — Service menulis
│   │                                        pointer.js (mengganti __OTAK__ = path absolut) ke penyimpanan INTERNAL,
│   │                                        BUKAN ke Android/data (folder modserver TIDAK muncul di sebelah files/)
│   ├── modseed.zip                    ← [BARU] OTAK versi awal — akar zip SATU folder server/ (semua komponen
│   │                                        DI DALAM server/); ekstrak ke Android/data/com.db.local/
│   └── (game bundle, runtime-dex.jar, dll — asli, TIDAK disentuh)
└── ModServerService (proses :modserver) ← [BARU] murni penggerak libnode, tanpa logika —
        ekstrak mesin → INTERNAL files/modserver/; tulis pointer.js; VALIDASI CRC seed penuh
        sebelum ekstrak; bersihkan sisa folder lama (nama kenalian saja); cwd node = files/
        (console.log → files/modserver/console.log — tersembunyi); status → <otak>/server/log/modserver.txt
```

**B. Di storage — CLIENT + OTAK bersebelahan (keputusan owner):**
```
/storage/emulated/0/Android/data/com.db.local/
├── files/                    ← CLIENT — wilayah launcher asli, TIDAK disentuh
│   └── (konten game hasil ekstrak/hot-update launcher asli)
├── server/                   ← OTAK — inti: boot + config + modul + root konten + data + log
│   ├── index-native.js       ← BOOT ("nginx.conf") — pointer mesin 1 baris ke sini
│   │                            padanan 1:1 entry klien: setting_BS_Android "url"
│   │                            → index-native.html → data-entry-class="Main"
│   │                            MENYAJIKAN root URL /bs/* dari folder sistem/ di bawah
│   ├── config.json           ← port + saklar 7 layanan + sdk (pusat kendali — CONFIG UTAMA)
│   ├── TSSocketClient.js     ← MODUL BERSAMA 4 server — BUKAN config utama (owner 16 Des:
│   │                            socket DITANGANI DI MASING-MASING SERVER; tiap
│   │                            server/index.js membuat server socket.io sendiri di
│   │                            port sendiri lalu me-require modul ini — kelas klien
│   │                            @30514): verify XXTEA / RPC handler.process /
│   │                            Notify / LZString
│   ├── sistem/               ← ROOT KONTEN KLIEN (dilayani boot :9000 di URL /bs/) —
│   │                            nama folder lama: bs/ (owner 16 Des: bs → sistem);
│   │                            salinan CDN asli PAKAI NAMA ASLI file kliennya:
│   │   ├── index-native.html ←   shell klien asli + varian kita: debug=true,
│   │   │                        Log_Clean=false, reportBattlleLog→127.0.0.1:9005
│   │   │                        (SATU-SATUNYA tempat varian — dibaca klien via
│   │   │                        TSBrowser.getVariantValue @7991 = window[e])
│   │   ├── manifest.json     ←   daftar script (xhr './manifest.json' di shell)
│   │   ├── js/               ←   egret.min, eui, socket.io, lz-string, md5,
│   │   │                        game.min, main.min_777039fc.js, battlelogic,
│   │   │                        blockmessage, ThinkingAnalytics + js/sdk/ (22
│   │   │                        fungsi jembatan SDK: initSDKDe, checkSDK, ...)
│   │   ├── resource/properties/{serversetting.json, clientversion.json}
│   │   │                     ←   file klien ASLI (serversetting: loginserver
│   │   │                        → http://127.0.0.1:9001 — fallback getLoginServer
│   │   │                        @801817; clientversion → "20261208_184404-EN" @73014)
│   │   ├── db/android/       ←   setting_BS_Android.bin (XOR "DragonBall"):
│   │   │                        url/update/loginServer/loginPort → lokal
│   │   └── upgrade/          ←   base.version (110), resource.version (11391),
│   │                            upgrade.json, size.json, all.zip, base.zip,
│   │                            11390_11391.zip (semua = arsip-cdn/)
│   ├── data/                 ← akun + state (userData/{userId}.json)
│   ├── log/                  ← log rolling (Log_Clean=false — tidak pernah dibersihkan)
│   │                            + modserver.txt (status mesin — bisa dibaca tanpa PC)
│   ├── debug/                ← :4000 index.js + debug.html (alat utama)
│   ├── login-server/         ← :9001 index.js + User/ 6 action + serverItem.js + history.js
│   ├── main-server/          ← :9002 index.js + 59 folder type (499 action 1:1 kamus)
│   ├── chat-server/          ← :9003 index.js + chat/ 5 action
│   ├── dungeon-server/       ← :9004 index.js + teamDungeonTeam/ 12 action
│   ├── log-server/           ← :9005 index.js
│   └── sdk/                  ← index.js — SDK server, satu level dengan 4 server utama
│                                (owner 16 Des): tanpa SDK tidak ada login/Register
└── (TIDAK ADA folder lain di level ini — kesepakatan owner koreksi ke-6 v2.9:
    di sebelah files/ hanya server/; folder modserver TIDAK muncul di sini —
    mesin hidup di penyimpanan INTERNAL app, tersembunyi)
```

**Koreksi struktur (owner 16 Des, v2.9 — koreksi ke-6)**: dulu `debug/`, `login-server/`, `main-server/`, `chat-server/`, `dungeon-server/`, `log-server/`, `sdk/` ditumpuk SEBELAH `files/` (sejajar `server/`) dan mesin membuat folder `modserver/` di sana juga — **melenceng dari kesepakatan awal owner** ("bersebelahan files/, lalu server/, baru isi struktur di dalamnya"). Kini SEMUA komponen DI DALAM `server/` dan mesin pindah ke penyimpanan internal. APK v1.0.0 pengganti otomatis membersihkan sisa folder lama saat pertama jalan (nama kenalian saja: chat-server, debug, dungeon-server, log-server, login-server, main-server, modserver, sdk — `files/` dan `server/` tidak disentuh).

Tiap komponen **self-contained** (folder = nama kamus + `index.js` = entry + folder type berisi file action) — luasnya login-server atau main-server nanti tidak merusak kerapian yang lain. 522 endpoint hidup sebagai file action di folder server masing-masing.

Catatan nama (owner 16 Des 2026 — koreksi ke-5): folder otak `sistem/` dulu → kini **`server/`**; folder konten klien `bs/` dulu → kini **`server/sistem/`**. Yang TIDAK berubah: URL yang dilihat klien tetap `/bs/...` persis CDN asli (protokol 1:1) — nama folder disk adalah organisasi kita, boot yang memetakan URL → folder.

Akses otak (tanpa PC): **panel :4000 = alat utama** (editor config, editor file, restart, backup); file manager HP di varian Android yang mengizinkan; adb bila suatu saat tersedia.

**Fallback lokasi** (bila varian Android memblokir folder di sebelahan `files/`): otak otomatis ke penyimpanan internal `files/server/` (tersembunyi — tetap TANPA folder terlihat di sebelah klien); diuji di M2.

**C. Di workspace sandbox (sumber kerja → menghasilkan A dan B) — folder `rebuild-apk/` (owner 16 Des: "taruh di folder rebuild-apk/") — diperbarui v2.9:**
```
rebuild-apk/
├── DB-Mod-v1.0.0.apk    ← APK MOD FINAL v1.0.0 (±210 MB, SHA-256 af1817eb…2446f4, sign v1+v2+v3)
│                            VERSI DIKUNCI — revisi = ganti file, tanpa naik versi
├── out/                 ← salinan APK jadi (hasil build.sh)
├── brain/
│   └── server/          ← SATU POHON = persis pohon B di atas (semua komponen DI DALAM
│                           server/) → scripts/rakit_seed.py → modseed.zip (akar zip: server/ saja)
├── engine/
│   ├── modserver/       ← deps.js + shim.js + pointer.template (mesin; pointer.js DITULIS
│   │                        Service saat runtime ke penyimpanan internal — path otak absolut)
│   ├── java/            ← ModServerService (struktur baru v2.9: mesin internal, validasi CRC
│   │                        seed, bersih-sisa, status → server/log/modserver.txt) + NodeRunner
│   ├── lib/{arm64-v8a,armeabi-v7a}/ ← libnode.so (nodejs-mobile v18.20.4) + libmodserver.so (JNI)
│   ├── modbridge.c      ← dlsym node::Start (_ZN4node5StartEiPPc, readelf tervalidasi)
│   ├── classes2.dex     ← hasil ecj→d8 (multidex native API 21+)
│   └── modseed.zip      ← hasil rakit_seed.py (ikut APK)
├── tools/               ← apktool 2.9.3, ecj, build-tools r34 (apksigner/zipalign/d8)
├── build.sh             ← build SURGICAL (zip-presisi): ganti HANYA modseed.zip + modserver/*
│                           + classes2.dex dari work/base-v2.8.apk — semua byte klien lain 1:1;
│                           zipalign + apksigner v1+v2+v3 → out/ (versi TETAP 1.0.0)
└── work/               ← base-v2.8.apk (APK mod pertama lengkap = dasar surgical)
                           + keystore mod.keystore (pass di NOTES lokal)
```
Catatan teknis rebuild v1.0.0 (diperbarui v2.9): Node dinyalakan via `libmodserver.so` → dlsym `_ZN4node5StartEiPPc` (node::Start — simbol GLOBAL terverifikasi readelf libnode.so nodejs-mobile v18.20.4). Service + NodeRunner = Java → ecj → d8 → **classes2.dex**; classes.dex asli hanya +2 baris suntikan `ensureStarted` di `Application.onCreate` (smali). Manifest: + service `:modserver` — tanpa patch networkSecurityConfig (asli sudah cleartext global). `config_BS.properties`: EntryPoint1 + EntryPoint1_debug → `http://127.0.0.1:9000/bs/db/android/` (EP2/2_debug tetap CDN asli = failover alami). versionName 1.0.0 / versionCode 1. **Metode build kini SURGICAL** (zip-presisi dari APK pertama yang lengkap — pohon apktool ternyata kehilangan berkas kecil saat daur ulang sandbox; metode zip menjaga byte klien 1:1 tanpa apktool).

### 3.5 server/config.json — pusat kendali (isi nyata saat ini)

```json
{
        "debug":         { "aktif": true, "port": 4000 },
        "server":        { "aktif": true, "port": 9000 },
        "login-server":  { "aktif": true, "port": 9001 },
        "main-server":   { "aktif": true, "port": 9002 },
        "chat-server":   { "aktif": true, "port": 9003 },
        "dungeon-server":{ "aktif": true, "port": 9004 },
        "log-server":    { "aktif": true, "port": 9005 },
        "sdk":           { "aktif": true, "port": null, "catatan": "pintu SDK menyusul — bukti port asli (qsdk.t4game.com/popoh5) belum diekstrak, jangan mengarang" }
}
```

Kunci = nama folder komponen persis (`login-server` dst. = string socket klien; `server` = boot+root :9000 — folder otak; `debug` = varian klien). Yang dikendalikan file ini: semua nomor port + saklar on/off per layanan.

**Varian BUKAN di sini** (owner 16 Des): `debug=true`, `Log_Clean=false`, `reportBattlleLog` = window global yang dibaca klien lewat `TSBrowser.getVariantValue` (@7991 → `window[e]`) — satu-satunya tempat sah = salinan `server/sistem/index-native.html` (aslinya `window["Log_Clean"]=true; window["debug"]=false`; salinan kita dibalik — bukti bacaan `Log_Clean` → `egret.Logger.OFF` @149565). File klien `serversetting.json`/`clientversion.json` juga bukan di sini — tempatnya `server/sistem/resource/properties/` (persis jalur yang diminta klien: `RES.getResByUrl("resource/properties/...json")` @73014/@802018).

### 3.6 Panel debug/ :4000 — "apa yang terjadi di APK"

Dibuka dari browser HP (`http://127.0.0.1:4000`) atau HP lain di hotspot yang sama (`http://<IP-HP>:4000`). Isi:

1. **Log live** — setiap HTTP request (path, status, durasi), koneksi socket per komponen, setiap RPC `handler.process` (`{type}.{action}` → ret, durasi), verify handshake, error + stack.
2. **Status 7 layanan + sdk** — hidup/mati, uptime, memori, versi otak.
3. **Counter endpoint** — panggilan per `{type}.{action}`; endpoint yang diminta klien tapi masih stub langsung terlihat = **peta kerja M6**.
4. **Akun** — terdaftar + online (dari `server/data/`).
5. **Config aktif** — render `server/config.json` yang berjalan.
6. **Editor + perintah** — editor `server/config.json`, editor file seluruh otak (`server/**`, folder server, sdk), tombol restart per komponen / reload config / backup zip — semua dari browser, tanpa PC.

Log yang sama juga ditulis ke `server/log/` (rolling harian). Opsional `debug.token` untuk password.

### 3.7 RANTAI EKSEKUSI 1:1 — terurut dari APK dibuka sampai masuk dunia (tanpa celah)

Setiap langkah: **klien melakukan apa → server asli (yang digantikan) → server mod (komponen:port) → arsip 1:1 yang kita pegang**.

**FASE 0 — APK dibuka (Java launcher; komponen mod menyala duluan)**

| # | Klien melakukan | Asli | Mod | Arsip 1:1 |
|---|---|---|---|---|
| 0 | `Application.onCreate` | — | `ModServerService` `:modserver` → Node → pointer 1 baris `require("<otak>/server/index-native.js")` → baca `server/config.json` → **debug :4000 naik duluan**, lalu :9000–:9005 + sdk | desain (Bagian 3) |
| 1 | `LaunchActivity`: `sdkName="BS"` → baca `assets/config_BS.properties` → EntryPoint base64 | `https://configus.sjmobilegame.com/bs/db/android/` | dipatch → `http://127.0.0.1:9000/bs/db/android/` (**satu-satunya patch alamat**) | — |
| 2 | GET `{EntryPoint}/setting_BS_Android.bin?rnd=` → XOR `"DragonBall"` → key `Android1` | configus (711 B) | sistem :9000 — file **dikonstruksi dari config** (loginServer→127.0.0.1:9001, url/update→:9000) | `referensi/setting_BS_Android.json` |
| 3 | GET `{EntryPoint}/com_db_local.bin` (channel) | 404 kini → klien lanjut mirror | 404 1:1 (tidak kritis) | perilaku live dicatat |
| 4 | `IsFilterIP`? | mati di setting live | dilewati 1:1 | `referensi/setting_BS_Android.json` |
| 5 | cek `base.version`/`resource.version` (lokal 110/11220) vs `{update}/` | dragonh5cdn → 110/11391 | boot :9000 serve `110/11391` dari `server/sistem/upgrade/` | `arsip-cdn/` + `referensi/` |
| 6 | unduh zip → ekstrak ke `files/` → rename via peta `vvcc` | all.zip 19,4 MB dari CDN internet | **dari :9000 (localhost)** — offline, sekali saja | `arsip-cdn/all.zip` (652 file) |
| 7 | `MainActivity` → Egret init `index-native.html` (URL dari setting.url) | dragonh5cdn | :9000 `/bs/index-native.html` | `referensi/index-native.html` |

**FASE 1 — main.min.js hidup (semua muatan dari root URL /bs/ :9000, folder `server/sistem/`)**

| # | Klien melakukan | Asli | Mod | Arsip 1:1 |
|---|---|---|---|---|
| 8 | Egret muat js: egret.min, eui, socket.io, lz-string, md5, game.min, **main.min**, battlelogic.min (+ ThinkingAnalytics) | dragonh5cdn `/bs/js/` | :9000 `/bs/js/` dari `server/sistem/js/` | `arsip-cdn/all.zip` |
| 9 | `RES.getResByUrl("resource/properties/serversetting.json?v="+random)` → `n.loginserver` → `loginClient.connectToServer(n.loginserver)` (grep 2.8) | serversetting → `https://login.popoh5.com:610` | :9000 serve salinan `server/sistem/resource/properties/serversetting.json`: `loginserver: "http://127.0.0.1:9001"` | `referensi/serversetting.json` |
| 10 | GET `clientversion.json` | dragonh5cdn | :9000 | `referensi/clientversion.json` |
| 11 | ThinkingAnalytics kirim ke internet | berhasil online | offline → gagal diam (tidak fatal); P2: di-stub | — |

**FASE 2 — login-server :9001 — `TSSocketClient("login-server",!1)` TANPA verify**

| # | Klien melakukan | Asli | Mod | Arsip 1:1 |
|---|---|---|---|---|
| 12 | socket.io EIO=3 connect ke `loginserver` | login.popoh5.com:610 | login-server :9001 | probe live sukses |
| 13 | `handler.process {type:"User", action:"loginGame", ...}` | `{loginToken, userId, nickName, isCreated, channelCode, securityCode, todayLoginCount, errorCode}` | login-server + `server/data/userData/` (akun baru otomatis; **tanpa** pembatasan channel) | `referensi/probe_login.json` + kode klien |
| 14 | `{type:"User", action:"GetServerList"}` | 2115 entri `{serverId, url, urlInner, chatInner, name, online, openDate, ...}` | dari data lokal login-server (`serverItem.js` + `history.js` — isi M4) → `url = http://127.0.0.1:9002` | `referensi/serverlist_live.json` (2115 server) |
| 15 | layar pilih server muncul | — | semua data dari :9001 | — |

**FASE 3 — main-server :9002 — `TSSocketClient("main-server",!0)` DENGAN verify**

| # | Klien melakukan | Asli | Mod | Arsip 1:1 |
|---|---|---|---|---|
| 16 | connect → server emit `"verify"` (challenge UUID v4) → klien TEA(challenge,`"verification"`) → `{ret:0}` | s{ID}-bs:8xxx | middleware verify main-server — kode sama, **sudah diterima server asli** | `referensi/probe_verify.json` |
| 17 | `{type:"user", action:"enterGame", ...}` | data = seluruh state user (LZString) + `myTeamServerSocketUrl` → `serverItem.dungeonurl` (grep 2.8) | main-server `user/enterGame.js` — state dari `server/data/` atau buat baru | `referensi/api_endpoints.json` + main.min |
| 18 | `{type:"user", action:"registChat"}` | `{_success, _chatServerUrl, _worldRoomId, _guildRoomId, _teamDungeonChatRoom, _teamChatRoom}` → `chaturl` | `_chatServerUrl = http://127.0.0.1:9003` dari config | main.min (grep 2.8) |
| 19 | loop `handler.process` semua modul: hero.*, equip.*, summon.*, hangup.*, activity.*, guild.*, ... (522 endpoint) | server game | main-server — belum diimplement = respons sah kosong (`ret:0`) | `referensi/api_endpoints.json` |

**FASE 4 — chat-server :9003 + dungeon-server :9004 (keduanya verify)**

| # | Klien melakukan | Asli | Mod | Arsip 1:1 |
|---|---|---|---|---|
| 20 | chat: `chat.login` → `chat.joinRoom {roomId}` (world/guild/team) → `chat.sendMsg` → push `Notify` | chaturl asli | chat-server :9003 | `api_endpoints.json` (chat 5) |
| 21 | dungeon: connect via `dungeonurl` (dari `myTeamServerSocketUrl`) → `teamDungeonTeam.*` / `teamDungeonGame.*` sinkronisasi tim | dungeonurl asli | dungeon-server :9004 | `api_endpoints.json` (teamDungeon 19+) |

**FASE 5 — sepanjang waktu**: setiap baris #0–21 di atas tercatat di **debug :4000** (log live, counter endpoint, status) dan di `server/log/`.

### 3.8 Storage
- Akun & state: `server/data/userData/{userId}.json` (atomic write + rolling backup, schema berversi)
- Konten game: `server/sistem/` — Log: `server/log/`
- Tanpa native DB di v0 (kode server tetap JS murni, hot-updatable). SQLite opsional belakangan.

### 3.9 Patch APK (rebuild) — hanya untuk MESIN, file per file
1. `assets/config_BS.properties`: EntryPoint1 **dan EntryPoint1_debug** → `http://127.0.0.1:9000/bs/db/android/` — EntryPoint2/2_debug dibiarkan menunjuk CDN asli (failover alami bila modserver mati: klien otomatis jatuh ke EntryPoint berikutnya)
2. `AndroidManifest.xml`: + `<service android:name="com.zhuhuan.game.mod.ModServerService" android:process=":modserver"/>` — **tanpa patch networkSecurityConfig**: APK asli sudah cleartext global (audit 2.11, koreksi #1)
3. + `lib/arm64-v8a/libnode.so` (±40–60 MB, angka final dikunci di M1)
4. + `assets/modserver/` = bundel MESIN: `deps.js` (socket.io 2.x + lz-string hasil esbuild) + `shim.js` (hook `Module._load`) + `pointer` (1 baris `require("<otak>/server/index-native.js")`)
5. + `assets/modseed.zip` = otak versi awal (persis pohon 3.4-B: server/ + folder server + sdk + server/sistem/ v11391 ≈ 51 MB) — hanya sumber ekstrak pertama
6. **TIDAK disentuh**: `libegret.so`, `libgavesec.so`, `runtime-dex.jar`, mekanisme Egret/launcher, bundle game, folder `files/` — klien 100% asli
7. zipalign + sign keystore sendiri — **dikerjakan AI di sandbox** (owner hanya install APK hasilnya; tidak butuh PC)

### 3.10 Update tanpa rebuild + akses

| Yang berubah | Caranya | Rebuild? |
|---|---|---|
| Konten game (js/resource) | ganti `server/sistem/` + naikkan `resource.version` → launcher asli sendiri yang unduh & pasang | **TIDAK** |
| Kode server (folder server + server/**) | editor di panel :4000 → Apply → restart komponen | **TIDAK** |
| Port / saklar layanan | edit `server/config.json` (panel :4000) → restart | **TIDAK** |
| Varian (debug/Log_Clean/reportBattlleLog) | edit `server/sistem/index-native.html` → reload game | **TIDAK** |
| Akun & data | `server/data/` (backup dari panel) | **TIDAK** |
| Runtime Node / Service / manifest / keystore | rebuild APK (dikerjakan AI) | YA |

### 3.11 Kenapa bukan alternatif ini
| Alternatif | Kenapa ditolak |
|---|---|
| Python + python-socketio | Dukungan EIO=3 rapuh; embed di Android jauh lebih sulit |
| Server di Java dalam APK | socket.io EIO=3 ditulis manual dari nol = risiko kompatibilitas terbesar |
| VPS remote tanpa embed | Melanggar syarat owner (server harus embed dalam APK); mati tanpa internet |
| Logika di dalam Service (Java) | Melanggar prinsip mesin/otak — tiap perubahan = rebuild |

### 3.12 Risiko fondasi & mitigasi
| Risiko | Mitigasi |
|---|---|
| Build chain nodejs-mobile | Milestone pertama (M1) — gagal = tahu di hari pertama |
| Folder otak diblokir varian Android | Fallback otomatis penyimpanan internal `files/server/` (tersembunyi); diuji M2 |
| Ukuran APK ±200 MB | Sideload, bukan Play Store; opsi split-ABI |
| Cold start Node ±1–2 dtk | Retry EntryPoint bawaan launcher |
| Node crash | Proses `:modserver` terpisah + watchdog |
| Panel :4000 terbuka di jaringan | Default jaringan lokal saja; opsional token; bisa dimatikan dari config |
| Seed di APK basi | Seed hanya otak awal; versi berjalan selalu di folder otak |

---

## 4. RENCANA KERJA — MILESTONE (satu milestone = satu hasil teruji)

### M0 — DARURAT (paralel, sebelum server asli mati) — sebagian selesai ✅
- [x] Arsip all.zip + base.zip + 11390_11391.zip (`arsip-cdn/`, dipush)
- [x] Arsip setting/serversetting/clientversion/index-native.html (`referensi/`)
- [x] Probe login live + GetServerList (2115 server) + verify BERHASIL
- [x] Verifikasi nama soket + aliran URL di main.min.js (grep — lihat 2.7, 2.8)
- [x] **Audit penuh kedua (v2.4)** — 12 cek ✅ + 4 koreksi + pemulihan folder terhapus (Bagian 2.11)
- [ ] **P1: Capture login sungguhan dari perangkat pemain** (butuh owner). Sambil menunggu: format direkonstruksi dari kode klien
- [ ] Ulang arsip berkala sampai hari-H (script siap: `tools/`)

### M1 — MESIN: runtime Node hidup di dalam APK — ✅ SELESAI (sandbox)
- Kerja (terlaksana): libnode.so nodejs-mobile v18.20.4 (arm64+v7a) + jembatan JNI `libmodserver.so` (NDK r27c, dlsym `node::Start`) + `ModServerService` classes2.dex (proses `:modserver`, watchdog Thread 2 dtk, ekstrak modserver/ + modseed.zip dengan penanda `server/.seed_version`)
- Uji di HP menyusul (owner install APK v1.0.0)

### M2 — OTAK: server/ + config + root URL /bs/ :9000 (folder server/sistem/) + debug :4000 — ✅ SELESAI (sandbox)
- Kerja (terlaksana): boot `index-native.js` (deps fallback + 7 layanan + sdk; debug duluan) + `rootserver.js` :9000 (URL /bs/* → server/sistem/*, com_db_local 404 1:1) + `TSSocketClient.js` modul bersama (verify XXTEA per-socket + handler.process + Notify + bungkus jawaban) + `logger.js` (ring 600 + file harian) + `state.js` (state pemain dari constant.json/thingsID.json) + panel :4000 (log live, counter endpoint = peta M6, editor config, restart) + modseed.zip v1.0.0 (1169 file, 66,4 MB)
- Uji sandbox: panel 200 ✅, konten :9000 200 ✅, config dibaca ✅, log berkas ✅

### M3 — UJI KOMPATIBILITAS PALING KERAS: APK asli menyala
- Kerja: APK uji M3 = APK **asli** + SATU file diubah (`config_BS.properties` → EntryPoint 127.0.0.1:9000) + sign ulang
- Catatan v2.8: APK v1.0.0 sudah memuat patch yang sama + mesin; M3 tetap berguna sebagai isolasi variabel bila ada masalah di HP

### M4 — MASUK DUNIA: protokol penuh (langkah #16–#21) — ✅ SELESAI (uji sandbox, protokol HIJAU)
- Kerja (terlaksana): login-server 6 User action (loginGame auto-Register tanpa pembatasan channel, GetServerList 1 server 12 kunci); main-server verify + enterGame (state lengkap + newUser sekali + myTeamServerSocketUrl) + registChat + dispatcher 499 stub sah; chat-server 5 action + Notify; dungeon-server 12 action
- Uji sandbox (scripts/uji_otak.js): loginGame ret:0 errorCode:0 ✅; GetServerList url=127.0.0.1:9002 ✅; LoginAnnounce {data:[],errorCode:0} ✅; verify ret=0 ✅; enterGame newUser+hero 1205+gold 10000 (config asli) ✅; registChat chaturl=127.0.0.1:9003 ✅; stub hero.levelUp {errorCode:0} ✅
- Uji penuh di HP (masuk dunia lewat UI) menunggu owner install

### M5 — APK MOD FINAL: mandiri offline — ✅ DIRAKIT (uji HP menyusul)
- Kerja (terlaksana, diperbarui v2.9): M1+M2 digabung (seed lengkap) + patch penuh (3.9) + zipalign + sign v1+v2+v3 — hasil `rebuild-apk/DB-Mod-v1.0.0.apk` (SHA-256 `af1817eb…2446f4`, ±210 MB, versionName 1.0.0 DIKUNCI; struktur 3.4-B baru + mesin internal + bersih-sisa otomatis)
- Uji lulus (menunggu owner): airplane mode → install → masuk dunia **tanpa internet sedetik pun**

### M6 — ISI FITUR + AKSES REMOTE (berulang, tanpa rebuild)
- Kerja: modul gameplay bertahap — urutan dari **counter endpoint di panel :4000**; admin bridge opsional
- Uji lulus bila: setiap fitur jalan di APK final via push otak — **TANPA rebuild APK**

---

## 5. STRUKTUR REPO & ARTEFAK

**Aturan owner (commit 371cc97, 15 Des 2026): repo GitHub hanya `README.md` + `rebuild-mod/` (kini kerja mod berpindah ke folder sandbox `rebuild-apk/` — owner 16 Des).** Arsip, referensi, tools, dan master APK disimpan di **workspace sandbox lokal** — byte asli tervalidasi SHA-256 (APK `b308c44d…2218`, base.zip `31dedf27…c6259a`). Selama CDN asli hidup, seluruh konten arsip bisa diunduh ulang dari live (jalur dicek 16 Des — lihat 2.5).

```
db-apk/  — REPO GITHUB (yang di-push)
├── README.md                        ← dokumen ini
└── rebuild-mod/                     ← (nama lama; kerja mod kini di sandbox `rebuild-apk/` — 3.4-C)

db-apk/  — WORKSPACE SANDBOX LOKAL (cermin struktur, TIDAK di-push)
├── db-local(Original-DO NOT DELETE!).apk   ← APK asli (SHA-256 b308c44d…)
├── apk-orig.apk                     ← unduhan ulang (SHA-256 identik)
├── .gitattributes                   ← LFS: *.apk, *.zip (siap bila suatu saat arsip kembali dipush)
├── arsip-cdn/                       ← snapshot konten live (all.zip diganti 16 Des; file kecil ditambah 16 Des; sisanya 15 Des)
│   ├── all.zip          (19.385.105 B — paket penuh, internal 11391, = size.json; SHA-256 222d2e18…)
│   ├── base.zip         (31.015.076 B — paket dasar, identik live: gambar nama asli + js inti 2019)
│   ├── 11390_11391.zip  (252.569 B — patch terakhir, identik live)
│   ├── manifest.json    (533 B — daftar 15 script shell) + upgrade.json (130 B) + size.json (105 B)
│   └── base.version (110) + resource.version (11391)
├── referensi/                       ← file kecil hasil analisis
│   ├── api_endpoints.json      (522 endpoint / 63 modul)
│   ├── setting_BS_Android.json  (setting bootstrap live, terdekrip)
│   ├── serversetting.json       (alamat login yang dibaca main.min.js)
│   ├── clientversion.json
│   ├── index-native.html        (entry HTML live)
│   ├── probe_login.json         (rekaman probe login + GetServerList 2115 server)
│   ├── probe_verify.json        (bukti handshake verify diterima server live)
│   └── serverlist_live.json     (daftar 2115 server terformat)
└── tools/                           ← script kerja (Python + Node)
    └── onepiece_decrypt.py / extract_api.py / probe_login.js / probe_verify.js
```

Workspace lain (di luar `db-apk/`, dapat didaur ulang): APK terekstrak, jadx, bundle terdekripsi, ekstraksi all.zip. Regenerasi dari workspace + CDN live (selama hidup).

Regenerasi (dari workspace lokal):
```bash
python3 tools/onepiece_decrypt.py && node tools/extract_api.py && node tools/probe_verify.js
# arsip: curl ulang dari dragonh5cdn.popoh5.com/bs/ per tabel 2.5, validasi SHA-256
```

---

## 6. CATATAN & LOG

- 15 Des 2026 — v1: analisis penuh, kripto tervalidasi ke server live, arsip dipush; perbaikan `.gitattributes` LFS.
- 15 Des 2026 — v2: desain server (Node embed nodejs-mobile, `:modserver`, komponen, lifecycle, patch, update).
- 15 Des 2026 — v2.1 (koreksi owner): port berurut 9000–9004 dari config; prinsip MESIN vs OTAK; config.json pusat kendali; milestone M1–M6.
- 15 Des 2026 — v2.2 (koreksi owner): otak ke `Android/data/<pkg>/server/` bersebelahan client; port 4000 panel monitor; komponen jadi 6.
- 15 Des 2026 — **v2.3 (koreksi owner ke-3)**: (1) **penamaan komponen diganti persis mengikuti main.min.js** — grep tervalidasi: `login-server`, `main-server`, `chat-server`, `dungeon-server` (empat `TSSocketClient`) + `cdn-server` (pengganti configus+dragonh5cdn) + `debug-server`; folder komponen self-contained (`server.js` + `handlers/`); (2) **aliran URL di main.min.js terverifikasi** (serversetting→loginserver→connectToServer; enterGame→myTeamServerSocketUrl→dungeonurl; registChat→_chatServerUrl→chaturl); (3) **Bagian 3.7 baru: rantai eksekusi 1:1 TERURUT dari APK dibuka** — 22 langkah tanpa celah, tiap langkah: klien → asli → mod → arsip 1:1; laporan owner kini memakai urutan ini; (4) desain tanpa-PC: semua pengelolaan via browser HP di panel :4000, build APK dikerjakan AI di sandbox.
- 15 Des 2026 — **v2.4 (audit kedua)**: 12 cek verifikasi ulang independen ✅ (tabel 2.11) — APK & arsip diunduh ulang dari LFS, script tools dijalankan ulang, probe live diulang, AXML diparse, grep diulang. **4 koreksi**: networkSecurityConfig ternyata sudah cleartext global di APK asli (patch 3.9-2 dibatalkan); all.zip = v11390 (main.min tak berubah di 11391); heartbeat = default engine.io server; patch config_BS wajib sertakan EntryPoint1_debug. **Temuan baru**: pola `urlInner = port publik + 10` (2115/2115), `libgavesec.so`, pasangan `EntryPoint*_debug`, `config_%s.properties`, `runtime-dex.jar_temp`, pschent = ZIP 741 file js (uji dekripsi ulang), size.json eksak (base 31.015.076 / all 19.385.105 / patch 252.569).
- 15 Des 2026 — (insiden) `arsip-cdn/` + `referensi/` + `tools/` terhapus dari GitHub saat sesi berjalan (commit 887fc57..42cae1d) → dikonfirmasi owner → **dipulihkan utuh**; SHA-256 LFS tervalidasi (APK `b308c44d…`, base.zip `31dedf27…`).
- 15 Des 2026 — (ops) repo lokal terhapus daur ulang sandbox → clone ulang dari GitHub + `git lfs pull`; semua artefak utuh (APK 105 MB + 3 zip + referensi + tools).
- 16 Des 2026 — **v2.5 (koreksi owner ke-4 — struktur otak)**: (1) **salinan file klien pakai nama asli di tempat aslinya** — `serversetting.json` + `clientversion.json` pindah ke `sistem/bs/resource/properties/` (jalur persis yang diminta klien `resource/properties/...json` @73014/@802018); config port otak berhenti memakai nama itu → **`sistem/config.json`**; (2) **entry semua komponen jadi `index.js`** (owner: "login-server.js dan lainnya mending jadi nama index.js") — folder tetap membawa nama kamus; 529 file header diperbarui; (3) **`sdk/` dibuat bersebelahan 4 server utama** (owner: "sdk itu jelas-jelas bersebelahan") — bukti: `initSDKDe` @150711, `getSdkLoginInfo` @1457414, QHinfo qsdk.t4game.com; pintu/port = TODO (jangan mengarang); (4) **`sistem/VersionController.js` DIHAPUS** — VersionController adalah kelas klien (@153302) untuk versi resource; tugas menyajikan root bs/ = tugas inti boot `index-native.js` (padanan nginx); (5) **varian dipindah ke tempat sahnya** — `window["debug"]=true`, `window["Log_Clean"]=false`, `reportBattlleLog`→127.0.0.1:9005 di salinan `sistem/bs/index-native.html` (mekanisme asli: window global dibaca `TSBrowser.getVariantValue` @7991); (6) `log-server` :9005 resmi masuk config (pengganti log.sjflaregame.com:10000).
- 16 Des 2026 — **v2.6 (koreksi owner ke-5 — ganti nama folder)**: (1) **folder otak `sistem/` → `server/`** — boot, config, modul, data, log kini semuanya di `server/` (`server/index-native.js`, `server/config.json`, `server/TSSocketClient.js`, `server/data/`, `server/log/`); (2) **folder konten klien `bs/` → `server/sistem/`** — shell klien + js/sdk + resource/properties + db/android + upgrade pindah nama; **URL yang dilihat klien TETAP `/bs/...` persis CDN asli (protokol 1:1, klien tidak disentuh)** — nama folder disk hanya organisasi otak; boot :9000 yang memetakan URL `/bs/*` → folder `server/sistem/*`; EntryPoint patch tetap `http://127.0.0.1:9000/bs/db/android/`; (3) **TSSocketClient.js diposisikan ulang sebagai MODUL BERSAMA — BUKAN config utama** (owner: "socket ditangani di masing-masing server"): config utama = `server/config.json` + boot `server/index-native.js`; tiap `server/index.js` (login/main/chat/dungeon) membuat server socket.io-nya SENDIRI di port sendiri dan me-require modul bersama ini supaya wire 1:1 dengan kelas klien `TSSocketClient` @30514; (4) **kunci config boot `"sistem"` → `"server"`** (kunci = nama folder komponen); (5) 553 file header di pohon otak diperbarui ke path baru (sistem/… → server/…, sistem/bs/… → server/sistem/…).
- 16 Des 2026 — **v2.9 (KOREKSI STRUKTUR OWNER KE-6 + rebuild pengganti — owner: "struktur folder di luar rencana… folder server/ malah tidak ada… semua ditumpuk bersebelahan dengan folder client… ada folder modserver siapa yang suruh… local web port 4000 tidak bisa diakses")**: (1) **STRUKTUR DIKEMBALIKAN KE KESEPAKATAN** — di sebelah `files/` hanya `server/`; `debug/ login-server/ main-server/ chat-server/ dungeon-server/ log-server/ sdk/` pindah KE DALAM `server/` (pohon 3.4-B ditulis ulang); **`modserver/` (mesin) tidak pernah muncul lagi di Android/data** — bundel di APK assets + salinan runtime di penyimpanan internal `files/modserver/` (tersembunyi), `pointer.js` ditulis Service saat runtime dari `pointer.template` (`__OTAK__` = path absolut; ditembakkan bug ganda `/server/server/` saat simulasi); (2) **AKAR `:4000` MATI DITEMBAK DUA** — (a) `pasangDeps` pakai `require.resolve` (tidak lewat hook `Module._load` shim) → throw → crash-loop; kini `require('socket.io')` langsung + env `MOD_DEPS` fallback; (b) ekstraksi seed dulu tanpa validasi & penanda `.seed_version` di dalam otak; kini CRC seluruh entri divalidasi dulu, penanda pindah ke internal, zip-slip guard, ekstraksi hanya buat `server/`; (3) **BERSIH-SISA OTOMATIS** — APK baru menghapus folder lama tersebar (chat-server, debug, dungeon-server, log-server, login-server, main-server, modserver, sdk) sekali saat pasang seed; `files/` & `server/` tak disentuh; (4) **diagnostik tanpa PC** — status mesin ditulis ke `server/log/modserver.txt` (pemilik bisa baca lewat file manager); console.log node → `files/modserver/console.log` (internal); (5) **REBUILD** — `DB-Mod-v1.0.0.apk` SHA-256 `af1817ebff7ba52f1a99a35fcbbe34aa23478e40d729d425d7a5ecc49d2446f4` (±210 MB, 3677 entri, sign v1+v2+v3, versionName TETAP 1.0.0) via **build surgical** (zip-presisi dari `work/base-v2.8.apk` = APK pertama yang lengkap — pohon apktool lama ternyata kehilangan berkas kecil saat daur ulang sandbox; klien 100% byte-identik terjaga); keystore & alias sama; (6) **UJI** — simulasi Service eksak (ekstraksi + bersih-sisa + pointer + boot, struktur hasil `files/ + server/` SAJA) + uji end-to-end: setting XOR ✅ serversetting ✅ com_db_local 404 ✅ loginGame ✅ GetServerList ✅ LoginAnnounce ✅ verify ret=0 ✅ enterGame (newUser, hero 1205, gold 10000) ✅ registChat ✅ stub sah ✅ chat verify+login ✅ log-server POST ✅ panel :4000 ✅; (7) tools build dipasang ulang (apktool 2.9.3, build-tools r34) — NDK tidak perlu (libmodserver.so dipakai ulang).
- 16 Des 2026 — **v2.8 (REBUILD APK MOD v1.0.0 — owner: "kerjakan rebuild apk mod taruh di folder rebuild-apk/"; "versi 1.0.0, tidak akan naik versi, apk kita cuma akan 1")**: (1) **MESIN**: libnode.so nodejs-mobile v18.20.4 arm64+v7a (readelf: `node::Start` = `_ZN4node5StartEiPPc` GLOBAL) + jembatan JNI `libmodserver.so` (NDK r27c, ±7 KB, dlsym + dup2 console.log) + `ModServerService`/`NodeRunner` via ecj→d8→**classes2.dex** (multidex native; classes.dex asli hanya +2 baris `ensureStarted` di Application.onCreate smali) + manifest + service `:modserver`; (2) **OTAK**: boot `index-native.js` (deps fallback idempoten + 7 layanan + sdk), `rootserver.js` :9000 (URL /bs/* → server/sistem/*), `TSSocketClient.js` MODUL BERSAMA (factory buatServer: verify XXTEA per-socket + handler.process + Notify + bungkus {ret,data,compress} — ambang kompres 500 B), `logger.js` (ring 600 + berkas harian), `state.js` (state pemain baru dari constant.json: startHero "1205" lvl 3; thingsID: 101 diamond / 102 gold startNum 10000 / 104 player-level), login-server (6 User action; loginGame auto-Register TANPA pembatasan channel — asli errorCode 103), main-server (enterGame state lengkap + newUser sekali + myTeamServerSocketUrl; registChat kunci _success/_chatServerUrl/_worldRoomId/_guildRoomId/_teamDungeonChatRoom/_teamChatRoom; dispatcher 499 action — belum diimplementasi = respons sah kosong {errorCode:0}), chat-server (5 action + Notify lokal), dungeon-server (12 action), log-server :9005, debug :4000 (panel HTML status+counter+log+restart+editor config), sdk pintu menyusul, **22 jembatan SDK js/sdk/** (checkSDK/checkFromNative/getSdkLoginInfo {userId,sign,sdk:"BS"} dsb — alur klien grep: getSdkLoginInfo → GetServerList → enterGame; loginGame = jalur origin password "game_origin") + 22 script sdk disisipkan di salinan index-native.html sebelum blok <script> pertama; (3) **SEED**: modseed.zip 1169 file 66,4 MB (js 11 all.zip + 4 base.zip, resource 579, upgrade 7 file, manifest.json, setting.bin XOR lokal url/update/loginServer/loginPort → :9000/:9001, serversetting → 127.0.0.1:9001); (4) **UJI END-TO-END sandbox HIJAU** (scripts/uji_otak.js, akun baru): setting XOR ✅, serversetting ✅, com_db_local 404 ✅, index-native 200 ✅, loginGame ✅, GetServerList ✅, LoginAnnounce ✅, **verify ret=0 ✅**, enterGame newUser+hero 1205+gold 10000 ✅, registChat ✅, stub hero.levelUp ✅; (5) **PATCH APK**: config_BS EntryPoint1(+_debug) → 127.0.0.1:9000; versionName 1.0.0 (apktool.yml) DIKUNCI; klien byte-identik (libegret/libgavesec/runtime-dex.jar/resources.arsc dicek SHA-256 ✅); (6) **APK FINAL**: `rebuild-apk/DB-Mod-v1.0.0.apk` ±210 MB, SHA-256 `0af44a6952062440c28e3bd5fff6d6e6714a5027cd24c89f1deda1a55eacb59d`, zipalign + apksigner v1+v2+v3 (keystore work/mod.keystore alias dbmod), 3677 entri, `build.sh` reproduksibel; folder kerja kini **`rebuild-apk/`** (owner 16 Des) — Bagian 3.4-C ditulis ulang; milestone M1/M2/M4 ✅ sandbox, M5 dirakit, uji HP menunggu owner install (uninstall APK asli dulu — signature berbeda).
- 16 Des 2026 — **v2.7 (verifikasi ulang alur depan #0–#15 + tembak celah arsip)**: seluruh rantai APK-dibuka→login-server diulang langsung dari artefak + CDN live — EntryPoint config_BS decode ✅, setting XOR `"DragonBall"` 711 B byte-identik ✅, `com_db_local.bin` 404 ✅, `Android1`/`IsFilterIP` absen ✅, versi lokal 110/11220 vs live 110/11391 ✅, `index-native.html` live identik referensi ✅, grep main.min (4 TSSocketClient, serversetting→loginserver, verify TEA `"verification"`, reconnect 10/6e5, payload loginGame/GetServerList/enterGame/registChat) ✅, probe login live (ret:0, errorCode 103, 2115 server, urlInner = port+10 2115/2115) ✅, kamus endpoint di disk vs referensi: **522 = 499 main-server + 6 login-server + 5 chat-server + 12 dungeon-server, 0 nama karangan** ✅, salinan klien otak (serversetting→9001, clientversion utuh, varian index-native.html) ✅. **1 celah ditemukan**: arsip all.zip ≠ live (CDN re-zip antara 15–16 Des — internal 11390→11391, ukuran 19.385.098→19.385.105 B = persis size.json; nama file & main.min identik) → arsip diganti (SHA-256 `222d2e18…`); 5 file kecil CDN belum diarsip → kini ada. **Koreksi teks**: jalur hot-update klien 11220 = all.zip langsung 11391 TANPA patch; komposisi js = 11 all.zip + 4 base.zip (tween/assetsmanager/dragonBones/default.thm); `resource/properties/` bukan bagian all.zip; **Bagian 5 ditulis ulang** sesuai keadaan repo sesungguhnya (GitHub hanya README + rebuild-mod per aturan owner commit 371cc97; arsip/referensi/tools = workspace sandbox lokal).
- Token akses repo TIDAK disimpan di repo/workspace; hanya dipakai clone/push. Saran: rotasi setelah proyek stabil.
