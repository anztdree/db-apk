# db-apk — Proyek Mod Rebuild DragonBall H5 (Super Fighter Idle)

> **Peran dokumen ini**: rencana kerja AI developer + knowledge base teknis proyek.
> **Status**: v2.2 (15 Des 2026) — otak pindah ke **`Android/data/<pkg>/server/` bersebelahan dengan folder client `files/`** + **port 4000: panel monitor/debug web** + port game 9000–9004.
> Semua temuan di bawah sudah **diverifikasi langsung** dari APK terdekompilasi, aset terdekripsi, dan probe ke server live (bukan tebakan).

---

## 0. Ringkasan 60 Detik

1. Game = **DragonBall H5** (publikasi barat: *Super Fighter Idle*), engine **Egret (HTML5/JS)** — semua logika game ada di JavaScript, tidak ada native game yang perlu dibedah.
2. **Seluruh kripto game sudah dipecahkan DAN terbukti**: handshake `verify` XXTEA buatan kita **diterima game server live** (`ret: 0`), format bundel onepiece bisa didekrip total, setting bootstrap tinggal XOR `"DragonBall"`.
3. **Server asli masih hidup semua** (per 15 Des 2026): bootstrap, CDN, login server, dan **2115 game server online** (server terbaru #2115 dibuka 11 Des 2026 — game masih buka server baru tiap pekan). Jendela pengarsipan masih terbuka.
4. Protokol terpetakan penuh: **socket.io (EIO=3)**, RPC tunggal `handler.process` berformat `{type, action, ...param, version:"1.0"}`, respons `{ret, data(string JSON), compress}`, push via `Notify`. **522 endpoint dari 63 modul** sudah diekstraksi.
5. Desain mod (**v2.2**, Bagian 3): APK = **MESIN** saja (Egret asli + `libnode.so` + Service — boleh tersembunyi, hanya berubah via rebuild). **OTAK** (config, kode server, konten, DB) ada di **`Android/data/com.db.local/server/` — bersebelahan dengan folder client `files/`**, bebas diakses/diedit/di-push **TANPA rebuild**. Enam port dari config: **4000** panel monitor/debug web; **9000** http, **9001** login, **9002** game, **9003** chat, **9004** dungeon.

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
| Aktivitas utama | `com.zhuhuan.game.LaunchActivity` → `MainActivity` |
| Engine | Egret HTML5: `libegret.so` (arm64 + v7a) + `assets/runtime-dex.jar` (DexClassLoader) |
| SDK di dex | QuickGame (t4game.com), Google Play Billing, Facebook, Adjust/AppsFlyer |
| Dibangun | 16 Des 2021 (bundle APK), konten live terakhir 8 Des 2026 |
| Kanal | **BS** — `LaunchActivity` hard-code `sdkName="BS"` → file config `assets/config_BS.properties` |

### 2.2 Status infrastruktur asli (uji langsung 15 Des 2026)

| Komponen | Endpoint | Status |
|---|---|---|
| Bootstrap setting | `https://configus.sjmobilegame.com/bs/db/android/setting_BS_Android.bin` (+ mirror `configus-1257066086.cos.na-siliconvalley.myqcloud.com`) | **HIDUP** (711 B, identik di dua tempat) |
| CDN konten | `https://dragonh5cdn.popoh5.com/bs/` (index-native.html, js, upgrade) | **HIDUP** |
| Versi klien | `bs/resource/properties/clientversion.json` = `20261208_184404-EN` | Di-update 8 Des 2026 |
| Login server | `https://login.popoh5.com:610` (socket.io EIO=3) | **HIDUP** — tanpa handshake verify |
| Game server | `https://s{1..2115}-bs.popoh5.com:8xxx` | **HIDUP** — 2115/2115 online, server #2115 dibuka 11 Des 2026, dengan handshake verify |
| Battle log | `http://log.sjflaregame.com:10000/error/battle/client` | (dipakai klien untuk laporan) |
| QH SDK | `http://qsdk.t4game.com` | Hidup |

Fakta penting: game asli masih membuka **server baru setiap pekan** (openDate beruntun tiap 7 hari). "Segera mati" = kabar dari pihak komunitas; infrastrukturnya belum mati. → **Manfaatkan jendela ini untuk arsip + capture.**

### 2.3 Peta domain & endpoint

```
APK asli
 ├─ assets/config_BS.properties        → EntryPoint1/2 (base64)
 │    ├─ https://configus.sjmobilegame.com/bs/db/android           (bootstrap utama)
 │    └─ https://configus-1257066086.cos.na-siliconvalley.myqcloud.com/bs/db/android (mirror)
 │         ├─ setting_BS_Android.bin   (XOR "DragonBall") ← pengaturan utama
 │         └─ com_db_local.bin         (channel khusus; kini 404 → jatuh ke mirror)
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
2. GET `{EntryPoint}/setting_BS_Android.bin?rnd=<random>` → dekrip **XOR berulang kunci `"DragonBall"`** → JSON. Cari key `"Android{versionCode}"` (APK ini: `Android1`).
3. GET `{EntryPoint}/{paket-dengan-titik→garis-bawah}.bin` (`com_db_local.bin`) → info channel (kini 404; klien lanjut ke EntryPoint berikutnya).
4. Filter IP per negara bila diaktifkan (`IsFilterIP` + daftar blokir + layanan pantulan IP di setting).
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
| `upgrade/all.zip` | Paket penuh (19,4 MB, 652 file: seluruh js/ + resource json) |
| `upgrade/base.zip` | Paket dasar (31 MB, 2616 file: aset gambar **nama asli** tidak teracak) |
| `upgrade/NNNN_MMMM.zip` | Patch antar versi (mis. `11390_11391.zip`, 252 KB) |

Mekanisme inilah yang akan kita pakai untuk update mod **tanpa rebuild APK**.

### 2.6 Kriptografi — 4 skema, semuanya sudah bisa direproduksi

**(a) Bundel onepiece (XXTEA varian Egret)** — untuk `vvcc.bin`, `vvcc_tc.bin`, `pschent_full_tired.bin` (bundle JS 9,4 MB), `voyage_fancy_radius.bin` (preload 1,2 MB):
```
[0:16]   header bebas
[16:32]  magic ASCII "onepieceencrypts"
[32:48]  kunci 16-byte XOR "onepiecedecryptk"
[48:]    XXTEA varian Egret (MX di bawah), little-endian, padding = byte terakhir
MX(sum,z,y,p,e,k) = ((z^sum) + (y ^ k[(p&3)^e])) ^ ((y>>>5 ^ z<<2) + (y<<4 ^ z>>>3))
```
Dekriptor siap pakai: `tools/onepiece_decrypt.py` (sudah teruji: menghasilkan peta aset JSON + ZIP kode JS).

**(b) Setting bootstrap** = JSON XOR `"DragonBall"` berulang. (c) **Handshake verify** = XXTEA gaya JS klasik + Base64, kunci `"verification"` (12 byte → `k[3]` kosong, berperilaku 0 — detail penting!):
```
MX = ((z>>>5 ^ y<<2) + (y>>>3 ^ z<<4)) ^ ((sum^y) + (key[(p&3)^e] ^ z))
delta=0x9E3779B9, rounds=6+floor(52/n)
```
**TERBUKTI**: probe ke `s2115-bs.popoh5.com:8261` — server kirim challenge UUID v4 → jawaban enkripsi kita diterima `{ret:0}`. (`tools/probe_verify.js`)

**(d) Kompresi respons** = LZString `compressToUTF16` / `decompressFromUTF16` (ada `lz-string.min_*.js` di bundle).

### 2.7 Protokol socket.io 1:1

- **Transport**: socket.io **EIO=3** (= socket.io 1.x/2.x; server mod: `socket.io@2.5.x` di Node.js).
- **Heartbeat**: `pingInterval: 25000`, `pingTimeout: 5000`.
- **RPC tunggal**: `socket.emit("handler.process", pesan, callbackAck)`.
- **Format permintaan**: `{ type, action, ...parameter, version: "1.0" }`.
- **Format respons**: `{ ret: 0, data: "<string JSON>", compress: <bool> }` — `ret` = hasil level socket; **kode bisnis ada di dalam `data`** (mis. `errorCode: 103` dengan `ret: 0`).
- **Push server**: event `"Notify"` → `{ret:"SUCCESS", data, compress}` — di dalamnya ada `action` (contoh terverifikasi di kode: `"Kickout"`).
- **Handshake verify** (hanya game/chat/dungeon server; login server **tanpa** verify): server emit `"verify"` (challenge UUID) → klien emit `"verify", TEA(challenge,"verification")` + ack → `{ret:0}`.
- **Reconnect**: `reconnectionAttempts: 10`; > 600 detik gagal total → balik ke layar login.

### 2.8 Alur penuh start → masuk dunia → chat → dungeon

```
1. [login socket, tanpa verify]  User.loginGame {userId, password, fromChannel, subChannel, ...}
   → data: {loginToken, userId, nickName, isCreated, channelCode, securityCode, todayLoginCount, errorCode}
   (Catatan: server asli menolak channel "game_origin" → errorCode 103 "只允许特定的渠道来源";
    server MOD tidak akan memasang pembatasan ini.)
2. [login] User.GetServerList {userId, subChannel, channel}
   → data: {serverList: [{serverId, url, urlInner, chatInner, name, online, openDate, merge, mergeTo, hot, new, offlineReason}]}
   (TERCAPTUR LIVE: 2115 server; urlInner="http://127.0.0.1:PORT" — pola localhost sudah ada di desain asli)
3. [main socket, DENGAN verify] user.enterGame {loginToken, userId, serverId, version, language, gameVersion}
   → data: seluruh state pengguna (terkompresi LZString); memuat juga myTeamServerSocketUrl → dungeonurl
4. [main] user.registChat {userId, version}
   → data: {_success, _chatServerUrl, _worldRoomId, _guildRoomId, _teamDungeonChatRoom, _teamChatRoom}
5. [chat socket] chat.login / chat.joinRoom {roomId, ...} — chat.sendMsg dst.
6. [dungeon socket] sinkronisasi tim (teamDungeonTeam.* / teamDungeonGame.*)
```

### 2.9 Permukaan API

**522 endpoint / 63 modul** diekstraksi dari `main.min` live v11391 → `referensi/api_endpoints.json`. Modul terbesar: `activity` (103), `guild` (34), `teamDungeonGame` (19), `hero` (20), `topBattle` (18), `war` (12), `expedition` (12), `friend` (16), `user` (13), `chat` (5), dst. Prioritas implementasi: modul `User`/`user` (login, enterGame, registChat) → `hero`/`equip`/`summon`/`hangup`/`mail`/`checkin` → sisanya bertahap (endpoint yang belum diimplementasi boleh dibalas respons sah kosong, jangan error).

### 2.10 Versi konten

| Sumber | Versi | Isi |
|---|---|---|
| Bundle dalam APK | base 110 / resource 11220 | JS + aset teracak nama (peta vvcc) |
| all.zip (live) | resource **11391** | Seluruh js/ + resource json (nama file ber-hash) |
| base.zip (live) | base 110 | Aset gambar nama asli (tidak teracak) |

File inti identik 2021↔2026 (egret.min, eui, socket.io, lz-string, md5, game.min); yang berubah: `main.min` + `battlelogic.min` + tambahan `ThinkingAnalyticsSDK`.

---

## 3. DESAIN SERVER FINAL — PONDASI

### 3.1 Keputusan inti
Runtime server = **Node.js tertanam dalam APK** (`libnode.so` via nodejs-mobile), berjalan sebagai **proses Android terpisah** `:modserver` — crash Node tidak membunuh UI game, dan sebaliknya.

Alasan (alternatif kalah di ketiganya):
1. Klien = socket.io **EIO=3**. Satu-satunya jaminan kompatibilitas 100% = server pakai **socket.io versi yang sama** → Node.js.
2. **Kode server = JavaScript** = konten hot-updatable seperti konten game; bug server diperbaiki tanpa rebuild APK.
3. Semua kripto (XXTEA verify — implementasi kita SUDAH diterima server live, XOR setting, LZString) = modul JS murni, tanpa native module tambahan.

### 3.2 Prinsip MESIN vs OTAK (aturan owner — analogi nginx)

> *"Mesin boleh tersembunyi; config yang menggerakkan mesin tidak boleh disembunyikan."*

| | MESIN (dalam APK — tertutup, jarang berubah, ganti = rebuild) | OTAK (di `Android/data/com.db.local/server/` — terbuka, berubah kapan pun, TANPA rebuild) |
|---|---|---|
| Isi | `libnode.so`, Egret asli (`libegret.so`, `runtime-dex.jar`), `ModServerService` | `config.json`, `code/*.js`, `cdn/*`, `db/*`, `logs/*` |
| Aturan | Service **dilarang** mengandung logika apa pun (port/URL/versi/fitur) — tugasnya hanya: siapkan folder server → ekstrak seed bila perlu → baca `config.json` → jalankan `main.js` | SEMUA tingkah laku ditentukan di sini; mengganti/mengedit = cukup push file + restart app |

Lokasi otak (keputusan owner): **bersebelahan dengan folder client**. Client (hasil ekstrak launcher asli) ada di `Android/data/com.db.local/files/` → otak di `Android/data/com.db.local/server/`. Dua folder itu tetangga, wilayah jelas: `files/` milik launcher asli (tidak disentuh), `server/` milik kita (bebas diubah).

### 3.3 Anatomi: SATU proses Node, ENAM komponen, port dari config

| Port | Komponen | Pengganti asli | Isi |
|---|---|---|---|
| **:4000** | HTTP **DEBUG/MONITOR** (web) | — (milik kita, tidak ada padanan asli) | Panel web: log live semua yang terjadi di APK, status komponen, counter endpoint, akun, config aktif (detail 3.6) |
| **:9000** | HTTP bootstrap+CDN | configus.sjmobilegame.com + dragonh5cdn.popoh5.com | `setting_BS_Android.bin` (XOR "DragonBall"), `index-native.html`, `js/`, `resource/`, `upgrade/*` |
| **:9001** | socket.io **LOGIN** | login.popoh5.com:610 | `User.loginGame`, `User.GetServerList` — **tanpa verify** (1:1 dengan asli) |
| **:9002** | socket.io **GAME** | s{ID}-bs.popoh5.com:8xxx | verify XXTEA + `user.enterGame` + `user.registChat` + seluruh modul game |
| **:9003** | socket.io **CHAT** | chaturl (diberikan lewat respons `registChat`) | verify + `chat.*` |
| **:9004** | socket.io **DUNGEON** | dungeonurl (diberikan lewat `myTeamServerSocketUrl` di data enterGame) | verify + `teamDungeon*` |

- Rationale port: **4000 = satu blok sendiri untuk memantau** (bukan jalur game); jalur game berurut **9000–9004**. Semua nomor dibaca dari `config.json` — ganti port = edit config + restart, bukan rebuild.
- Bind: port game default `127.0.0.1` (config `bind`); panel :4000 default `0.0.0.0` (config `debug.bind`) supaya bisa dibuka dari PC di WiFi yang sama.
- **Semua URL yang disodorkan ke klien diturunkan dari config yang sama** (satu sumber kebenaran): `setting_BS_Android.bin` → `loginServer: 127.0.0.1`, `loginPort: 9001`; `serversetting.json` → `loginserver: http://127.0.0.1:9001`; `GetServerList` → `url: http://127.0.0.1:9002`; `registChat` → `_chatServerUrl: http://127.0.0.1:9003`; data enterGame → `myTeamServerSocketUrl: http://127.0.0.1:9004`.
- Penempatan kripto: `verify` = middleware pada komponen GAME/CHAT/DUNGEON; LOGIN tanpa verify (fakta kode klien `new TSSocketClient("login-server",!1)` + probe live). Implementasi XXTEA = `code/crypto/xxtea.js` — kode yang sama dengan `tools/probe_verify.js` yang diterima server asli.
- Pola URL localhost = preseden resmi: server asli memang mengirim `urlInner: "http://127.0.0.1:PORT"` di server list live.

### 3.4 Struktur folder lengkap

**A. Dalam APK — MESIN (hanya berubah via rebuild):**
```
APK (com.db.local)
├── lib/arm64-v8a/
│   ├── libegret.so                    ← asli, TIDAK disentuh
│   └── libnode.so                     ← [BARU] runtime Node (nodejs-mobile)
├── assets/
│   ├── config_BS.properties           ← [PATCH] EntryPoint = http://127.0.0.1:9000/bs/db/android/
│   ├── modseed.zip                    ← [BARU] OTAK versi awal — HANYA sumber ekstrak pertama ke Android/data/.../server/
│   └── (game bundle, runtime-dex.jar, dll — asli, TIDAK disentuh)
└── ModServerService (proses :modserver) ← [BARU] murni penggerak, tanpa logika
```

**B. Di storage — CLIENT + OTAK bersebelahan (keputusan owner):**
```
/storage/emulated/0/Android/data/com.db.local/
├── files/                    ← CLIENT — wilayah launcher asli, TIDAK disentuh
│   └── (konten game hasil ekstrak/hot-update launcher asli)
└── server/                   ← SERVER/OTAK — wilayah kita, bebas diakses & diubah [BARU]
    ├── config.json           ← "nginx.conf"-nya proyek: port, bind, serverList, flag, ops — PUSAT KENDALI
    ├── code/                 ← kode server JS — hot-swappable
    │   ├── main.js           ← entry: baca config → naikkan 6 komponen
    │   ├── crypto/xxtea.js   ← verify (sama dgn tools/probe_verify.js)
    │   ├── http/             ← :9000 bootstrap+CDN (setting, index, js, resource, upgrade)
    │   ├── login/            ← :9001 loginGame, GetServerList
    │   ├── game/             ← :9002 verify, enterGame, registChat, router 63 modul
    │   ├── chat/             ← :9003 chat.*
    │   ├── dungeon/          ← :9004 teamDungeon*
    │   ├── debug/            ← :4000 panel monitor (halaman web + stream log)
    │   └── modules/          ← implementasi endpoint per modul (mengikuti referensi/api_endpoints.json)
    ├── cdn/                  ← konten game v11391 (index-native.html, js/, resource/, upgrade/)
    ├── db/                   ← akun + state (accounts/{userId}.json)
    └── logs/                 ← log rolling harian (tampil juga di panel :4000)
```

Akses ke folder otak: file manager langsung di HP (Android ≤ 9); `adb pull/push` dari PC (semua versi Android); atau lewat panel :4000 (lihat 3.6). Semua perubahan otak = edit/push file + restart app, **APK tidak disentuh**.

**Fallback lokasi** (bila varian Android tertentu memblokir pembuatan folder di sebelahan `files/`): otak pindah otomatis ke `Android/data/com.db.local/files/server/` (tetap satu pohon yang sama, tetap di samping konten klien). Resolusi dilakukan sekali oleh Service, hasilnya ditulis ke marker; jalur fallback ini diuji di M2.

**C. Di repo (sumber kerja → menghasilkan A dan B):**
```
rebuild-mod/
├── engine/              ← patch APK: AndroidManifest, ModServerService, networkSecurityConfig, config_BS.properties
├── brain/               ← isi otak: config.json, code/, cdn/ → di-zip jadi assets/modseed.zip
├── build.sh            ← rebuild APK + zipalign + sign → out/
└── out/                ← APK jadi
```

### 3.5 config.json — pusat kendali (contoh nyata)

```json
{
  "version": "2026-12-15.2",
  "bind": "127.0.0.1",
  "ports": {
    "debug": 4000,
    "http": 9000, "login": 9001, "game": 9002, "chat": 9003, "dungeon": 9004
  },
  "debug": { "enabled": true, "bind": "0.0.0.0", "token": "" },
  "contentVersion": "11391",
  "serverList": [
    { "serverId": "1", "name": "Server Lokal", "new": true, "hot": true, "online": true }
  ],
  "ops": { "enabled": false, "url": "wss://ops.kita.example/mod", "token": "" },
  "update": { "checkRemote": false, "remoteManifest": "" },
  "features": { "adminBridge": false }
}
```

Yang dikendalikan file ini: nomor semua port, bind port game vs bind panel debug, daftar "server" (slot akun) yang tampil di layar pilih server, versi konten, on/off akses remote. Semua URL yang diberikan ke klien diturunkan dari sini (lihat 3.3) — jadi mengubah config otomatis mengubah seluruh rantai.

### 3.6 Panel monitor :4000 — "apa yang terjadi di APK" (keputusan owner)

Website dibuka dari browser HP (`http://127.0.0.1:4000`) atau dari PC di WiFi yang sama (`http://<IP-HP>:4000`). Isinya:

1. **Log live** — stream semua kejadian via socket.io ke browser: setiap HTTP request (path, status, durasi), koneksi socket.io per komponen (connect/disconnect), setiap RPC `handler.process` (`{type}.{action}` → ret, durasi), handshake verify, error + stack trace.
2. **Status komponen** — 6 komponen hidup/mati, uptime, pemakaian memori, versi otak (`version` di config).
3. **Counter endpoint** — jumlah panggilan per `{type}.{action}`; endpoint yang diminta klien tetapi masih stub langsung kelihatan = **peta kerja prioritas untuk M6** (apa yang klien butuhkan berikutnya).
4. **Akun** — daftar akun terdaftar + yang sedang online (dari `db/`).
5. **Config aktif** — render `config.json` yang sedang berjalan.
6. **Perintah** — restart proses Node, reload config, bersihkan log (dari halaman web, tanpa adb).

Log yang sama juga ditulis ke `server/logs/` (rolling harian). Panel bisa dipassword via `debug.token` (opsional; default terbuka di jaringan lokal).

### 3.7 Lifecycle boot (dari tombol power sampai masuk dunia)
1. Android `Application.onCreate` → start `ModServerService` (proses `:modserver`)
2. Service (mesin, tanpa logika): pastikan folder otak ada (`Android/data/com.db.local/server/`; fallback `files/server/` bila diblokir) → bila kosong/corrupt → ekstrak `assets/modseed.zip` ke sana
3. Service → JNI → `libnode.so` jalankan `<otak>/code/main.js`
4. `main.js` (otak): baca `config.json` → bind 6 port SESUAI CONFIG → load `cdn/` → load `db/` → tulis flag ready
5. `MainActivity` jalan → launcher baca `config_BS.properties` → EntryPoint = `http://127.0.0.1:9000/bs/db/android/`
6. Launcher ASLI (tanpa modifikasi) ambil setting → Egret init `index-native.html` dari :9000
7. JS game ambil `serversetting.json` (dibuat server dengan port dari config) → `loginserver = http://127.0.0.1:9001`
8. `loginGame` → `GetServerList` (entri dari config) → verify → `enterGame` → `registChat` → masuk dunia
9. Seluruh proses di atas terlihat live di panel :4000; cold start Node ±1–2 detik — tertutup oleh retry EntryPoint bawaan launcher asli

### 3.8 Storage
- Akun & state per-modul: `server/db/accounts/{userId}.json` (atomic write + rolling backup, schema berversi + migrasi)
- Konten game: `server/cdn/`
- Log: `server/logs/` (rolling harian, tampil di :4000)
- Tanpa native module DB di v0 — demi build sederhana dan kode server tetap JS murni (hot-updatable). SQLite belakangan bila perlu — opsional.

### 3.9 Patch APK (rebuild) — hanya untuk MESIN, file per file
1. `assets/config_BS.properties`: EntryPoint1 → `http://127.0.0.1:9000/bs/db/android/`
2. `AndroidManifest.xml`: + `<service android:name="com.zhuhuan.game.mod.ModServerService" android:process=":modserver">`; + `networkSecurityConfig` cleartext **khusus** `127.0.0.1` (wajib — targetSdk ≥ 28 memblokir HTTP polos)
3. + `lib/arm64-v8a/libnode.so` (±40–60 MB, angka final dikunci di M1; armeabi-v7a via split-ABI bila perlu)
4. + `assets/modseed.zip` = otak versi awal (config.json + code/ + cdn v11391 ≈ 51 MB) — **hanya sumber ekstrak pertama**; setelah boot pertama, semua perubahan lewat `Android/data/.../server/`, bukan lewat APK
5. **TIDAK disentuh**: `libegret.so`, `runtime-dex.jar`, seluruh mekanisme Egret/launcher, bundle game, folder `files/` (client) — klien tetap 100% asli
6. zipalign + sign keystore sendiri (apksigner)

### 3.10 Dua jalur update tanpa rebuild + akses untuk kita

| Yang berubah | Caranya | Rebuild APK? |
|---|---|---|
| Konten game (js/resource) | ganti `server/cdn/` + naikkan `resource.version` → launcher asli sendiri yang unduh & pasang (mekanisme upgrade asli) | **TIDAK** |
| Kode server (code/*.js) | push file baru ke `server/code/` + restart | **TIDAK** |
| Port / serverList / bind / flag | edit `server/config.json` + restart | **TIDAK** |
| Akun & data | `server/db/` | **TIDAK** |
| Runtime Node / Service / manifest / keystore | rebuild APK | YA |

Akses untuk kita: panel :4000 dari PC di WiFi yang sama (log, status, perintah); `adb pull/push` ke folder server; opsional admin bridge WebSocket **keluar** ke ops-endpoint untuk pantauan lewat internet (tidak ada port inbound yang terbuka).

### 3.11 Kenapa bukan alternatif ini
| Alternatif | Kenapa ditolak |
|---|---|
| Python + python-socketio | Dukungan EIO=3 rapuh; embed di Android jauh lebih sulit; tidak 1:1 dengan klien |
| Server di Java dalam APK | socket.io EIO=3 harus ditulis manual dari nol = sumber risiko kompatibilitas terbesar proyek |
| VPS remote tanpa embed | Melanggar syarat owner (server harus embed dalam APK); mati total tanpa internet |
| Logika di dalam Service (Java) | Melanggar prinsip mesin/otak — tiap perubahan = rebuild APK |

### 3.12 Risiko fondasi & mitigasi
| Risiko | Mitigasi |
|---|---|
| Build chain nodejs-mobile | Dijadikan **milestone pertama (M1)** — kalau gagal, tahu di hari pertama, bukan setelah bangun semuanya |
| Folder sebelahan `Android/data/<pkg>/server/` diblokir varian Android tertentu | Fallback otomatis ke `Android/data/<pkg>/files/server/` (tetap sebelahan konten klien); diuji di M2 |
| Ukuran APK ±200 MB | Mod sideload, bukan Play Store — acceptable; opsi split-ABI |
| Cold start Node ±1–2 dtk | Retry EntryPoint bawaan launcher asli |
| Node crash | Proses `:modserver` terpisah + watchdog restart otomatis |
| Panel :4000 terbuka di jaringan | Default bind hanya jaringan lokal; opsi `debug.token` untuk password; bisa dimatikan dari config |
| Seed di APK basi | Seed hanya otak AWAL; versi berjalan selalu di `server/` (bisa di-update kapan pun) |

---

## 4. RENCANA KERJA — MILESTONE (satu milestone = satu hasil teruji, tidak ada langkah kabur)

### M0 — DARURAT (paralel, sebelum server asli mati) — sebagian selesai ✅
- [x] Arsip all.zip + base.zip + 11390_11391.zip (di `arsip-cdn/`, sudah dipush)
- [x] Arsip setting/serversetting/clientversion/index-native.html (`referensi/`)
- [x] Probe login live + GetServerList (2115 server) + verify BERHASIL
- [ ] **P1: Capture login sungguhan dari perangkat pemain** (butuh owner — akun channel BS). Sambil menunggu: format direkonstruksi dari kode klien (terpetakan di Bagian 2.8)
- [ ] Ulang arsip berkala sampai hari-H (script siap: `tools/`)

### M1 — MESIN: runtime Node hidup di dalam APK
- Kerja: build `libnode.so` arm64 (nodejs-mobile) + `ModServerService` (proses `:modserver`, watchdog, log ke file)
- Artefak: APK uji M1 (belum ada game, cuma mesin)
- Uji lulus bila: log "modserver ready" muncul; service restart otomatis setelah sengaja di-crash
- Mengapa pertama: semua langkah berikut bergantung runtime ini

### M2 — OTAK: folder server/ bersebelahan + config + HTTP :9000 + panel :4000
- Kerja: susun `brain/` (config.json + code/ + cdn v11391) → `modseed.zip`; Service: buat folder `Android/data/.../server/` (uji fallback) + ekstrak seed; `main.js` baca config → bind 6 port; panel :4000 (halaman log live + status)
- Artefak: modseed v0.1 + APK uji M2
- Uji lulus bila: (1) folder `server/` terisi di sebelahan `files/` (atau fallback teruji & tercatat); (2) browser HP membuka `http://127.0.0.1:9000/bs/index-native.html` — konten termuat; (3) **ubah port di `config.json` → restart app → port baru aktif** — bukti config di luar APK bekerja; (4) dari PC di WiFi sama buka `http://<IP-HP>:4000` → log live terlihat

### M3 — UJI KOMPATIBILITAS PALING KERAS: APK asli menyala
- Kerja: APK uji M3 = APK **asli** + SATU file diubah (`config_BS.properties` → EntryPoint 127.0.0.1:9000) + sign ulang
- Uji lulus bila: APK asli menampilkan layar login & server list dari server kita (setting → index → js → resource → serversetting seluruhnya dari :9000)

### M4 — MASUK DUNIA: protokol penuh
- Kerja: :9001 login (`loginGame` akun lokal + `GetServerList`); :9002 game (verify XXTEA + `enterGame` + `registChat` + stub semua 63 modul); :9003 chat minimal; :9004 dungeon minimal
- Uji lulus bila: APK uji M3 → login → pilih server → masuk dunia → UI jalan → chat lokal nyala

### M5 — APK MOD FINAL: mandiri offline
- Kerja: gabung M1+M2 (seed lengkap) + patch penuh (Bagian 3.9) + zipalign + sign
- Uji lulus bila: airplane mode → install → masuk dunia **tanpa internet sedetik pun**

### M6 — ISI FITUR + AKSES REMOTE (berulang, selalu tanpa rebuild)
- Kerja: implementasi modul gameplay bertahap (hero/equip/summon/hangup/mail/checkin → guild/arena/tower/expedition/teamDungeon); urutan implementasi ditentukan dari **counter endpoint di panel :4000** (apa yang diminta klien, itu yang dikerjakan); admin bridge WebSocket keluar + ops panel
- Uji lulus bila: setiap fitur jalan di APK final via push otak — **TANPA rebuild APK**

---

## 5. STRUKTUR REPO & ARTEFAK

```
db-apk/
├── README.md                        ← dokumen ini
├── .gitattributes                   ← LFS: *.apk, *.zip (diperbaiki dari kondisi rusak)
├── db-local(Original-DO NOT DELETE!).apk   ← APK asli (LFS)
├── arsip-cdn/                       ← snapshot konten live 15 Des 2026 (LFS)
│   ├── all.zip          (19,4 MB — paket penuh v11391: seluruh js + resource json)
│   ├── base.zip         (31 MB — paket dasar: aset gambar nama asli)
│   └── 11390_11391.zip  (252 KB — patch terakhir)
├── referensi/                       ← file kecil hasil analisis
│   ├── api_endpoints.json      (522 endpoint / 63 modul)
│   ├── setting_BS_Android.json  (setting bootstrap live, terdekrip)
│   ├── serversetting.json       (alamat login yang dibaca JS game)
│   ├── clientversion.json
│   ├── index-native.html        (entry HTML live)
│   ├── probe_login.json         (rekaman probe login + GetServerList 2115 server)
│   ├── probe_verify.json        (bukti handshake verify diterima server live)
│   └── serverlist_live.json     (daftar 2115 server terformat)
├── tools/                           ← script kerja (Python + Node)
│   ├── onepiece_decrypt.py      (dekriptor bundel onepiece+XXTEA)
│   ├── extract_api.py           (ekstraksi endpoint dari main.min)
│   ├── probe_login.js           (probe login server; replika klien)
│   └── probe_verify.js          (probe handshake verify — TERBUKTI diterima)
└── rebuild-mod/                    ← kerja mod (lihat Bagian 3.4-C: engine/ brain/ build.sh out/)
```

Workspace AI (di luar repo, dapat didaur ulang!): APK terekstrak, hasil jadx, bundle terdekripsi, ekstraksi all.zip/base.zip. Semua bisa diregenerasi dengan `tools/` + arsip di repo ini — **repo ini adalah sumber kebenaran yang permanen.**

Cara regenerasi artefak (di mesin mana pun):
```bash
git lfs pull                         # tarik APK + arsip zip
python3 tools/onepiece_decrypt.py    # dekrip vvcc + bundle JS dari APK
node tools/extract_api.py            # regenerasi api_endpoints.json
node tools/probe_verify.js          # uji verify ke server live (selama masih hidup)
```

---

## 6. CATATAN & LOG

- 15 Des 2026 — v1 draft: analisis penuh selesai, kripto tervalidasi ke server live, arsip dipush. Perbaikan `.gitattributes` (LFS repo sebelumnya rusak — clone biasa hanya dapat pointer 134 byte; tanpa perbaikan, `git add -A` akan menyeret blob 105 MB ke riwayat).
- 15 Des 2026 — v2: desain server ditetapkan (Node.js embed via nodejs-mobile, proses `:modserver`, 5 komponen, lifecycle, storage, patch APK, 2 jalur update).
- 15 Des 2026 — v2.1 (koreksi owner): port berurut 9000–9004 dari config; prinsip MESIN vs OTAK; struktur folder 3 sisi; config.json pusat kendali; milestone M1–M6.
- 15 Des 2026 — **v2.2 (koreksi owner ke-2)**: (1) **otak pindah ke `Android/data/com.db.local/server/` — bersebelahan dengan folder client `files/`** (client = wilayah launcher asli tak disentuh; server = wilayah kita; fallback `files/server/` bila OS blokir folder sebelahan, diuji M2); (2) **port 4000 = panel monitor/debug web** — log live semua yang terjadi di APK, status 6 komponen, counter endpoint per `{type}.{action}` (jadi peta kerja M6), akun, config aktif, tombol restart/reload; bind 0.0.0.0 default supaya bisa dipantau dari PC di WiFi sama; (3) komponen jadi 6 (debug + 5 jalur game), kode server pindah ke `server/code/`, log ke `server/logs/`.
- Token akses repo TIDAK disimpan di repo/workspace mana pun; hanya dipakai untuk clone/push. Saran: rotasi token setelah proyek stabil.
