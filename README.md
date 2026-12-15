# db-apk — Proyek Mod Rebuild DragonBall H5 (Super Fighter Idle)

> **Peran dokumen ini**: rencana kerja AI developer + knowledge base teknis proyek.
> **Status**: v2.4 (15 Des 2026) — **AUDIT KEDUA**: seluruh bukti diuji ulang independen (APK 104 MB dari LFS + arsip CDN + probe live) — 12 cek ✅ + 4 koreksi faktual (**Bagian 2.11**). Insiden hari ini: 3 folder terhapus di GitHub → telah dipulihkan utuh (SHA-256 objek LFS tervalidasi).
> Semua temuan di bawah **diverifikasi langsung** dari APK terdekompilasi, aset terdekripsi, dan probe ke server live (bukan tebakan) — diuji 2× pada 15 Des 2026 (pagi & malam WIB).

---

## 0. Ringkasan 60 Detik

1. Game = **DragonBall H5** (publikasi barat: *Super Fighter Idle*), engine **Egret (HTML5/JS)** — semua logika game ada di JavaScript, tidak ada native game yang perlu dibedah.
2. **Seluruh kripto game sudah dipecahkan DAN terbukti**: handshake `verify` XXTEA buatan kita **diterima game server live** (`ret: 0`), format bundel onepiece bisa didekrip total, setting bootstrap tinggal XOR `"DragonBall"`.
3. **Server asli masih hidup semua** (per 15 Des 2026): bootstrap, CDN, login server, dan **2115 game server online** (server terbaru #2115 dibuka 11 Des 2026). Jendela pengarsipan masih terbuka.
4. Protokol terpetakan penuh: **socket.io (EIO=3)**, RPC tunggal `handler.process` berformat `{type, action, ...param, version:"1.0"}`, respons `{ret, data(string JSON), compress}`, push via `Notify`. **522 endpoint dari 63 modul** sudah diekstraksi dari `main.min.js` (v11391; berkas identik di v11390 — lihat 2.10).
5. Desain mod (**v2.4**, Bagian 3): APK = **MESIN** saja (Egret asli + `libnode.so` + Service — boleh tersembunyi). **OTAK** di `Android/data/com.db.local/server/` bersebelahan folder client `files/`. **Enam komponen dinamai persis seperti `main.min.js` memanggilnya** (grep tervalidasi): `debug-server` :4000 (panel monitor), `cdn-server` :9000, `login-server` :9001, `main-server` :9002, `chat-server` :9003, `dungeon-server` :9004. Alur lengkap dari APK dibuka: **Bagian 3.7**.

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

| File di CDN | Fungsi |
|---|---|
| `upgrade/base.version` | Versi paket dasar (live: 110) |
| `upgrade/resource.version` | Versi resource (live: 11391) |
| `upgrade/upgrade.json` | Peta `{versiLokal: "versiLokal_versiBaru.zip"}` + `"all": "all.zip"` |
| `upgrade/size.json` | Ukuran tiap paket (`base`, `all`, per-versi) |
| `upgrade/all.zip` | Paket penuh **v11390** (19.385.105 B, 652 file: seluruh js/ + resource json — `resource.version` di dalamnya = 11390) |
| `upgrade/base.zip` | Paket dasar (31.015.076 B, 2616 file: 1764 gambar **nama asli** + js inti 2019) |
| `upgrade/NNNN_MMMM.zip` | Patch antar versi (mis. `11390_11391.zip` = 252.569 B, hanya resource json) |

Jalur klien bundle 11220 → tanpa entri patch di `upgrade.json` → unduh `all.zip` (v11390) → patch `11390_11391.zip` → v11391; `main.min_777039fc.js` tidak berubah di v11391 (patch tak memuat js).

Mekanisme inilah yang dipakai untuk update konten mod **tanpa rebuild APK** (unduhan berasal dari `cdn-server` :9000 = localhost).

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
| all.zip (arsip) | resource **11390** | Seluruh js/ + resource json (nama ber-hash); v11391 = patch resource saja → `main.min` tetap `777039fc` |
| base.zip (live) | base 110 | Aset gambar nama asli (tidak teracak) |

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

**Koreksi atas v2.3:**
1. **§3.9 poin 2 dibatalkan** — patch `networkSecurityConfig` tidak perlu: APK asli sudah membawa `res/xml/network_security_config.xml` berisi `<base-config cleartextTrafficPermitted="true"/>` → HTTP `127.0.0.1` langsung sah tanpa patch.
2. **§2.5/§2.10** — `all.zip` arsip = **v11390** (bukan 11391); v11391 hanya patch resource, `main.min` tidak berubah.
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

| | MESIN (dalam APK — tertutup, jarang berubah, ganti = rebuild) | OTAK (di `Android/data/com.db.local/server/` — terbuka, berubah kapan pun, TANPA rebuild) |
|---|---|---|
| Isi | `libnode.so`, Egret asli (`libegret.so`, `runtime-dex.jar`), `ModServerService` | `config.json`, `code/**`, `cdn/**`, `db/**`, `logs/**` |
| Aturan | Service **dilarang** mengandung logika (port/URL/versi/fitur) — tugasnya: siapkan folder → ekstrak seed bila perlu → baca `config.json` → jalankan `main.js` | SEMUA tingkah laku ditentukan di sini; ganti/edit = push file + restart app |

Lokasi otak (keputusan owner): **bersebelahan dengan folder client** — client di `Android/data/com.db.local/files/` (wilayah launcher asli, tidak disentuh), otak di `Android/data/com.db.local/server/` (wilayah kita). **Owner tidak punya PC** — semua pengelolaan otak lewat browser HP di panel :4000 (editor config + editor file + restart); build APK dikerjakan AI di sandbox ini (hasil = file APK untuk di-install di HP).

### 3.3 Anatomi: SATU proses Node, ENAM komponen — dinamai PERSIS seperti main.min.js

| Port | Komponen (folder di `code/`) | Nama di main.min.js / digantikan | Isi |
|---|---|---|---|
| **:4000** | `debug-server/` | — (milik kita; naik PERTAMA, terakhir mati) | Panel web: log live, status, counter endpoint, akun, config aktif, editor, restart (3.6) |
| **:9000** | `cdn-server/` | pengganti **configus.sjmobilegame.com** (bootstrap setting) + **dragonh5cdn.popoh5.com** (CDN) | `setting_BS_Android.bin`, `index-native.html`, `js/` (**termasuk `main.min.js`**), `resource/properties/*`, `upgrade/*` |
| **:9001** | `login-server/` | `TSSocketClient("login-server",!1)` ← login.popoh5.com:610 | `User.loginGame`, `User.GetServerList` — **tanpa verify** |
| **:9002** | `main-server/` | `TSSocketClient("main-server",!0)` ← s{ID}-bs.popoh5.com:8xxx | verify XXTEA + `user.enterGame` + `user.registChat` + seluruh modul (modules/) |
| **:9003** | `chat-server/` | `TSSocketClient("chat-server",!0)` ← `chaturl` dari respons `registChat` | verify + `chat.*` |
| **:9004** | `dungeon-server/` | `TSSocketClient("dungeon-server",!0)` ← `dungeonurl` dari `myTeamServerSocketUrl` (enterGame) | verify + `teamDungeonTeam.*` / `teamDungeonGame.*` |

- Empat nama socket diambil **persis dari main.min.js** (bukan karangan — lihat 2.7). `cdn-server` mengikuti peran dragonh5cdn (klien tidak punya nama socket untuk CDN karena bukan socket). `debug-server` milik kita.
- Port berurut 9000–9004 untuk jalur game; 4000 blok sendiri untuk memantau. Semua nomor dari `config.json` — ganti port = edit config + restart.
- Bind: jalur game default `127.0.0.1`; `debug-server` default `0.0.0.0` supaya HP lain di hotspot yang sama bisa membuka panel (tanpa PC).
- **Semua URL yang disodorkan ke klien diturunkan dari config yang sama**: setting → `loginServer/loginPort`; `serversetting.json` → `loginserver`; `GetServerList` → `url`; `registChat` → `_chatServerUrl`; enterGame → `myTeamServerSocketUrl`.
- `verify` = middleware main/chat/dungeon-server; login-server tanpa verify (fakta kode + probe). XXTEA = `code/shared/crypto/xxtea.js` — kode sama dengan `tools/probe_verify.js` yang diterima server asli.

### 3.4 Struktur folder lengkap

**A. Dalam APK — MESIN (hanya berubah via rebuild):**
```
APK (com.db.local)
├── lib/arm64-v8a/
│   ├── libegret.so                    ← asli, TIDAK disentuh
│   ├── libgavesec.so                  ← asli, TIDAK disentuh
│   └── libnode.so                     ← [BARU] runtime Node (nodejs-mobile)
├── assets/
│   ├── config_BS.properties           ← [PATCH] EntryPoint1 & EntryPoint1_debug = http://127.0.0.1:9000/bs/db/android/ (EntryPoint2 dibiarkan = failover CDN asli)
│   ├── modseed.zip                    ← [BARU] OTAK versi awal — sekali ekstrak ke Android/data/.../server/
│   └── (game bundle, runtime-dex.jar, dll — asli, TIDAK disentuh)
└── ModServerService (proses :modserver) ← [BARU] murni penggerak, tanpa logika
```

**B. Di storage — CLIENT + OTAK bersebelahan (keputusan owner):**
```
/storage/emulated/0/Android/data/com.db.local/
├── files/                    ← CLIENT — wilayah launcher asli, TIDAK disentuh
│   └── (konten game hasil ekstrak/hot-update launcher asli)
└── server/                   ← SERVER/OTAK — wilayah kita, bebas diakses & diubah
    ├── config.json           ← pusat kendali ("nginx.conf"-nya proyek)
    ├── code/                 ← kode server JS — hot-swappable
    │   ├── main.js           ← entry: baca config → naikkan 6 komponen (debug-server duluan)
    │   ├── shared/           ← dipakai lintas komponen: crypto/xxtea.js, db.js, log.js, boot.js
    │   ├── cdn-server/       ← :9000  server.js + handlers/ (setting, index, js, resource, upgrade)
    │   ├── login-server/     ← :9001  server.js + handlers/ (loginGame, GetServerList)
    │   ├── main-server/      ← :9002  server.js + handlers/ + modules/ (63 modul API)
    │   ├── chat-server/      ← :9003  server.js + handlers/ (chat.*)
    │   ├── dungeon-server/   ← :9004  server.js + handlers/ (teamDungeon*)
    │   └── debug-server/     ← :4000  server.js + public/ (UI panel: index.html, monitor.js, editor.js)
    ├── cdn/                  ← konten v11391: index-native.html, js/ (main.min.js dll), resource/, upgrade/
    ├── db/                   ← akun + state (accounts/{userId}.json)
    └── logs/                 ← log rolling harian (tampil juga di panel :4000)
```

Tiap komponen **self-contained** (punya `server.js` = entry + `handlers/` sendiri) — luasnya login-server atau main-server nanti tidak merusak kerapian yang lain. `modules/` (522 endpoint) hidup di `main-server/` karena hanya dipanggil lewat soket utama.

Akses otak (tanpa PC): **panel :4000 = alat utama** (editor config, editor file, restart, backup); file manager HP di varian Android yang mengizinkan; adb bila suatu saat tersedia.

**Fallback lokasi** (bila varian Android memblokir folder di sebelahan `files/`): otak otomatis ke `Android/data/com.db.local/files/server/` — tetap sebelahan konten klien, diuji di M2.

**C. Di repo (sumber kerja → menghasilkan A dan B):**
```
rebuild-mod/
├── engine/              ← patch APK: AndroidManifest, ModServerService, networkSecurityConfig, config_BS.properties
├── brain/               ← isi otak: config.json, code/, cdn/ → di-zip jadi assets/modseed.zip
├── build.sh            ← rebuild APK + zipalign + sign → out/ (dijalankan AI di sandbox)
└── out/                ← APK jadi (di-install ke HP)
```

### 3.5 config.json — pusat kendali (contoh nyata)

```json
{
  "version": "2026-12-15.3",
  "bind": "127.0.0.1",
  "ports": {
    "debug": 4000,
    "cdn": 9000, "login": 9001, "main": 9002, "chat": 9003, "dungeon": 9004
  },
  "debug": { "enabled": true, "bind": "0.0.0.0", "token": "" },
  "contentVersion": "11391",
  "serverList": [
    { "serverId": "1", "name": "Server Lokal", "new": true, "hot": true, "online": true }
  ],
  "ops": { "enabled": false, "url": "wss://ops.kita.example/mod", "token": "" },
  "update": { "checkRemote": false, "remoteManifest": "" }
}
```

Kunci port memakai nama komponen persis (`cdn`/`login`/`main`/`chat`/`dungeon`/`debug`) = nama soket di main.min.js. Yang dikendalikan file ini: semua nomor port, bind jalur game vs bind panel, daftar server di layar pilih server, versi konten, on/off remote.

### 3.6 Panel debug-server :4000 — "apa yang terjadi di APK"

Dibuka dari browser HP (`http://127.0.0.1:4000`) atau HP lain di hotspot yang sama (`http://<IP-HP>:4000`). Isi:

1. **Log live** — setiap HTTP request (path, status, durasi), koneksi socket per komponen, setiap RPC `handler.process` (`{type}.{action}` → ret, durasi), verify handshake, error + stack.
2. **Status 6 komponen** — hidup/mati, uptime, memori, versi otak.
3. **Counter endpoint** — panggilan per `{type}.{action}`; endpoint yang diminta klien tapi masih stub langsung terlihat = **peta kerja M6**.
4. **Akun** — terdaftar + online (dari `db/`).
5. **Config aktif** — render `config.json` yang berjalan.
6. **Editor + perintah** — editor `config.json`, editor file seluruh `server/code/**`, tombol restart per komponen / reload config / backup zip — semua dari browser, tanpa PC.

Log yang sama juga ditulis ke `server/logs/` (rolling harian). Opsional `debug.token` untuk password.

### 3.7 RANTAI EKSEKUSI 1:1 — terurut dari APK dibuka sampai masuk dunia (tanpa celah)

Setiap langkah: **klien melakukan apa → server asli (yang digantikan) → server mod (komponen:port) → arsip 1:1 yang kita pegang**.

**FASE 0 — APK dibuka (Java launcher; komponen mod menyala duluan)**

| # | Klien melakukan | Asli | Mod | Arsip 1:1 |
|---|---|---|---|---|
| 0 | `Application.onCreate` | — | `ModServerService` `:modserver` → Node → baca `config.json` → **debug-server :4000 naik duluan**, lalu cdn/login/main/chat/dungeon (9000–9004) | desain (Bagian 3) |
| 1 | `LaunchActivity`: `sdkName="BS"` → baca `assets/config_BS.properties` → EntryPoint base64 | `https://configus.sjmobilegame.com/bs/db/android/` | dipatch → `http://127.0.0.1:9000/bs/db/android/` (**satu-satunya patch alamat**) | — |
| 2 | GET `{EntryPoint}/setting_BS_Android.bin?rnd=` → XOR `"DragonBall"` → key `Android1` | configus (711 B) | cdn-server :9000 — file **dikonstruksi dari config.json** (loginServer→127.0.0.1:9001, url/update→:9000) | `referensi/setting_BS_Android.json` |
| 3 | GET `{EntryPoint}/com_db_local.bin` (channel) | 404 kini → klien lanjut mirror | 404 1:1 (tidak kritis) | perilaku live dicatat |
| 4 | `IsFilterIP`? | mati di setting live | dilewati 1:1 | `referensi/setting_BS_Android.json` |
| 5 | cek `base.version`/`resource.version` (lokal 110/11220) vs `{update}/` | dragonh5cdn → 110/11391 | cdn-server serve `110/11391` dari `server/cdn/bs/upgrade/` | `arsip-cdn/` + `referensi/` |
| 6 | unduh zip → ekstrak ke `files/` → rename via peta `vvcc` | all.zip 19,4 MB dari CDN internet | **dari :9000 (localhost)** — offline, sekali saja | `arsip-cdn/all.zip` (652 file) |
| 7 | `MainActivity` → Egret init `index-native.html` (URL dari setting.url) | dragonh5cdn | :9000 `/bs/index-native.html` | `referensi/index-native.html` |

**FASE 1 — main.min.js hidup (semua muatan dari cdn-server :9000)**

| # | Klien melakukan | Asli | Mod | Arsip 1:1 |
|---|---|---|---|---|
| 8 | Egret muat js: egret.min, eui, socket.io, lz-string, md5, game.min, **main.min**, battlelogic.min (+ ThinkingAnalytics) | dragonh5cdn `/bs/js/` | :9000 `/bs/js/` dari `server/cdn/` | `arsip-cdn/all.zip` |
| 9 | `RES.getResByUrl("resource/properties/serversetting.json?v="+random)` → `n.loginserver` → `loginClient.connectToServer(n.loginserver)` (grep 2.8) | serversetting → `https://login.popoh5.com:610` | :9000 serve `serversetting.json` **dari config**: `loginserver: "http://127.0.0.1:9001"` | `referensi/serversetting.json` |
| 10 | GET `clientversion.json` | dragonh5cdn | :9000 | `referensi/clientversion.json` |
| 11 | ThinkingAnalytics kirim ke internet | berhasil online | offline → gagal diam (tidak fatal); P2: di-stub | — |

**FASE 2 — login-server :9001 — `TSSocketClient("login-server",!1)` TANPA verify**

| # | Klien melakukan | Asli | Mod | Arsip 1:1 |
|---|---|---|---|---|
| 12 | socket.io EIO=3 connect ke `loginserver` | login.popoh5.com:610 | login-server :9001 | probe live sukses |
| 13 | `handler.process {type:"User", action:"loginGame", ...}` | `{loginToken, userId, nickName, isCreated, channelCode, securityCode, todayLoginCount, errorCode}` | login-server + `db/accounts/` (akun baru otomatis; **tanpa** pembatasan channel) | `referensi/probe_login.json` + kode klien |
| 14 | `{type:"User", action:"GetServerList"}` | 2115 entri `{serverId, url, urlInner, chatInner, name, online, openDate, ...}` | dari `config.json` serverList → `url = http://127.0.0.1:9002` | `referensi/serverlist_live.json` (2115 server) |
| 15 | layar pilih server muncul | — | semua data dari :9001 | — |

**FASE 3 — main-server :9002 — `TSSocketClient("main-server",!0)` DENGAN verify**

| # | Klien melakukan | Asli | Mod | Arsip 1:1 |
|---|---|---|---|---|
| 16 | connect → server emit `"verify"` (challenge UUID v4) → klien TEA(challenge,`"verification"`) → `{ret:0}` | s{ID}-bs:8xxx | middleware verify main-server — kode sama, **sudah diterima server asli** | `referensi/probe_verify.json` |
| 17 | `{type:"user", action:"enterGame", ...}` | data = seluruh state user (LZString) + `myTeamServerSocketUrl` → `serverItem.dungeonurl` (grep 2.8) | main-server `modules/user` — state dari `db/` atau buat baru | `referensi/api_endpoints.json` + main.min |
| 18 | `{type:"user", action:"registChat"}` | `{_success, _chatServerUrl, _worldRoomId, _guildRoomId, _teamDungeonChatRoom, _teamChatRoom}` → `chaturl` | `_chatServerUrl = http://127.0.0.1:9003` dari config | main.min (grep 2.8) |
| 19 | loop `handler.process` semua modul: hero.*, equip.*, summon.*, hangup.*, activity.*, guild.*, ... (522 endpoint) | server game | main-server — belum diimplement = respons sah kosong (`ret:0`) | `referensi/api_endpoints.json` |

**FASE 4 — chat-server :9003 + dungeon-server :9004 (keduanya verify)**

| # | Klien melakukan | Asli | Mod | Arsip 1:1 |
|---|---|---|---|---|
| 20 | chat: `chat.login` → `chat.joinRoom {roomId}` (world/guild/team) → `chat.sendMsg` → push `Notify` | chaturl asli | chat-server :9003 | `api_endpoints.json` (chat 5) |
| 21 | dungeon: connect via `dungeonurl` (dari `myTeamServerSocketUrl`) → `teamDungeonTeam.*` / `teamDungeonGame.*` sinkronisasi tim | dungeonurl asli | dungeon-server :9004 | `api_endpoints.json` (teamDungeon 19+) |

**FASE 5 — sepanjang waktu**: setiap baris #0–21 di atas tercatat di **debug-server :4000** (log live, counter endpoint, status) dan di `server/logs/`.

### 3.8 Storage
- Akun & state: `server/db/accounts/{userId}.json` (atomic write + rolling backup, schema berversi)
- Konten game: `server/cdn/` — Log: `server/logs/`
- Tanpa native DB di v0 (kode server tetap JS murni, hot-updatable). SQLite opsional belakangan.

### 3.9 Patch APK (rebuild) — hanya untuk MESIN, file per file
1. `assets/config_BS.properties`: EntryPoint1 **dan EntryPoint1_debug** → `http://127.0.0.1:9000/bs/db/android/` — EntryPoint2/2_debug dibiarkan menunjuk CDN asli (failover alami bila modserver mati: klien otomatis jatuh ke EntryPoint berikutnya)
2. `AndroidManifest.xml`: + `<service android:name="com.zhuhuan.game.mod.ModServerService" android:process=":modserver"/>` — **tanpa patch networkSecurityConfig**: APK asli sudah cleartext global (audit 2.11, koreksi #1)
3. + `lib/arm64-v8a/libnode.so` (±40–60 MB, angka final dikunci di M1)
4. + `assets/modseed.zip` = otak versi awal (config.json + code/ + cdn v11391 ≈ 51 MB) — hanya sumber ekstrak pertama
5. **TIDAK disentuh**: `libegret.so`, `libgavesec.so`, `runtime-dex.jar`, mekanisme Egret/launcher, bundle game, folder `files/` — klien 100% asli
6. zipalign + sign keystore sendiri — **dikerjakan AI di sandbox** (owner hanya install APK hasilnya; tidak butuh PC)

### 3.10 Update tanpa rebuild + akses

| Yang berubah | Caranya | Rebuild? |
|---|---|---|
| Konten game (js/resource) | ganti `server/cdn/` + naikkan `resource.version` → launcher asli sendiri yang unduh & pasang | **TIDAK** |
| Kode server (`code/**`) | editor di panel :4000 → Apply → restart komponen | **TIDAK** |
| Port / serverList / bind | edit `config.json` (panel :4000) → restart | **TIDAK** |
| Akun & data | `server/db/` (backup dari panel) | **TIDAK** |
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
| Folder sebelahan `server/` diblokir varian Android | Fallback otomatis `files/server/`; diuji M2 |
| Ukuran APK ±200 MB | Sideload, bukan Play Store; opsi split-ABI |
| Cold start Node ±1–2 dtk | Retry EntryPoint bawaan launcher |
| Node crash | Proses `:modserver` terpisah + watchdog |
| Panel :4000 terbuka di jaringan | Default jaringan lokal saja; opsional token; bisa dimatikan dari config |
| Seed di APK basi | Seed hanya otak awal; versi berjalan selalu di `server/` |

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

### M1 — MESIN: runtime Node hidup di dalam APK
- Kerja: build `libnode.so` arm64 (nodejs-mobile) + `ModServerService` (`:modserver`, watchdog, log ke file)
- Artefak: APK uji M1 (belum ada game, cuma mesin)
- Uji lulus bila: log "modserver ready" muncul; service restart otomatis setelah sengaja di-crash

### M2 — OTAK: folder server/ + config + cdn-server :9000 + debug-server :4000
- Kerja: susun `brain/` (config.json + code/ + cdn v11391) → `modseed.zip`; Service: buat folder `Android/data/.../server/` (uji fallback) + ekstrak seed; `main.js` baca config → bind 6 port (debug-server duluan); panel :4000 (log live + status + editor config)
- Artefak: modseed v0.1 + APK uji M2
- Uji lulus bila: (1) folder `server/` terisi bersebelahan `files/` (atau fallback teruji); (2) browser HP membuka `http://127.0.0.1:9000/bs/index-native.html` — konten termuat; (3) **ubah port di `config.json` → restart → port baru aktif**; (4) browser HP membuka `http://127.0.0.1:4000` — log live terlihat; (5) HP lain di hotspot sama bisa membuka `http://<IP-HP>:4000`

### M3 — UJI KOMPATIBILITAS PALING KERAS: APK asli menyala
- Kerja: APK uji M3 = APK **asli** + SATU file diubah (`config_BS.properties` → EntryPoint 127.0.0.1:9000) + sign ulang
- Uji lulus bila: APK asli menampilkan layar login & server list dari server kita (langkah #2–#15 Bagian 3.7 seluruhnya dari :9000/:9001)

### M4 — MASUK DUNIA: protokol penuh (langkah #16–#21)
- Kerja: login-server (`loginGame` + `GetServerList`); main-server (verify + `enterGame` + `registChat` + stub 63 modul); chat-server minimal; dungeon-server minimal
- Uji lulus bila: APK uji M3 → login → pilih server → masuk dunia → UI jalan → chat lokal nyala

### M5 — APK MOD FINAL: mandiri offline
- Kerja: gabung M1+M2 (seed lengkap) + patch penuh (3.9) + zipalign + sign (dikerjakan AI di sandbox)
- Uji lulus bila: airplane mode → install → masuk dunia **tanpa internet sedetik pun**

### M6 — ISI FITUR + AKSES REMOTE (berulang, tanpa rebuild)
- Kerja: modul gameplay bertahap — urutan dari **counter endpoint di panel :4000**; admin bridge opsional
- Uji lulus bila: setiap fitur jalan di APK final via push otak — **TANPA rebuild APK**

---

## 5. STRUKTUR REPO & ARTEFAK

```
db-apk/
├── README.md                        ← dokumen ini
├── .gitattributes                   ← LFS: *.apk, *.zip
├── db-local(Original-DO NOT DELETE!).apk   ← APK asli (LFS)
├── arsip-cdn/                       ← snapshot konten live 15 Des 2026 (LFS; pulih utuh setelah insiden hapus)
│   ├── all.zip          (19,4 MB — paket penuh v11390: seluruh js + resource json)
│   ├── base.zip         (31 MB, 2616 file — paket dasar: aset gambar nama asli)
│   └── 11390_11391.zip  (252 KB — patch terakhir, hanya resource)
├── referensi/                       ← file kecil hasil analisis
│   ├── api_endpoints.json      (522 endpoint / 63 modul)
│   ├── setting_BS_Android.json  (setting bootstrap live, terdekrip)
│   ├── serversetting.json       (alamat login yang dibaca main.min.js)
│   ├── clientversion.json
│   ├── index-native.html        (entry HTML live)
│   ├── probe_login.json         (rekaman probe login + GetServerList 2115 server)
│   ├── probe_verify.json        (bukti handshake verify diterima server live)
│   └── serverlist_live.json     (daftar 2115 server terformat)
├── tools/                           ← script kerja (Python + Node)
│   ├── onepiece_decrypt.py / extract_api.py / probe_login.js / probe_verify.js
└── rebuild-mod/                    ← kerja mod (engine/ brain/ build.sh out/ — lihat 3.4-C)
```

Workspace AI (di luar repo, dapat didaur ulang): APK terekstrak, jadx, bundle terdekripsi, ekstraksi all.zip. Semua diregenerasi dengan `tools/` + arsip repo — **repo = sumber kebenaran permanen.**

Regenerasi:
```bash
git lfs pull && python3 tools/onepiece_decrypt.py && node tools/extract_api.py && node tools/probe_verify.js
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
- Token akses repo TIDAK disimpan di repo/workspace; hanya dipakai clone/push. Saran: rotasi setelah proyek stabil.
