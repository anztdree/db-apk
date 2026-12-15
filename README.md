# db-apk — Proyek Mod Rebuild DragonBall H5 (Super Fighter Idle)

> **Peran dokumen ini**: rencana kerja AI developer + knowledge base teknis proyek.
> **Status**: DRAFT v1 (15 Des 2026) — menunggu koreksi owner di Bagian 1.
> Semua temuan di bawah sudah **diverifikasi langsung** dari APK terdekompilasi, aset terdekripsi, dan probe ke server live (bukan tebakan).

---

## 0. Ringkasan 60 Detik

1. Game = **DragonBall H5** (publikasi barat: *Super Fighter Idle*), engine **Egret (HTML5/JS)** — semua logika game ada di JavaScript, tidak ada native game yang perlu dibedah.
2. **Seluruh kripto game sudah dipecahkan DAN terbukti**: handshake `verify` XXTEA buatan kita **diterima game server live** (`ret: 0`), format bundel onepiece bisa didekrip total, setting bootstrap tinggal XOR `"DragonBall"`.
3. **Server asli masih hidup semua** (per 15 Des 2026): bootstrap, CDN, login server, dan **2115 game server online** (server terbaru #2115 dibuka 11 Des 2026 — game masih buka server baru tiap pekan). Jendela pengarsipan masih terbuka.
4. Protokol terpetakan penuh: **socket.io (EIO=3)**, RPC tunggal `handler.process` berformat `{type, action, ...param, version:"1.0"}`, respons `{ret, data(string JSON), compress}`, push via `Notify`. **522 endpoint dari 63 modul** sudah diekstraksi.
5. Rencana mod: APK shell (Egret runtime) + **server embed di dalam APK** (HTTP bootstrap/CDN + socket.io game server di `127.0.0.1` — pola URL localhost ini ternyata sudah ada di desain asli via field `urlInner`) + **jalur update remote** agar bug bisa diperbaiki tanpa rebuild. Detail di Bagian 3–4.

---

## 1. KEPUTUSAN YANG MENUNGGU KOREKSI OWNER

Silakan jawab per nomor (contoh: "D1 ok, D2 ganti jadi X").

| # | Keputusan | Rekomendasi saya | Alternatif |
|---|-----------|------------------|------------|
| D1 | **Arsitektur mod** | Hybrid: server embed di APK (fallback offline) + sumber utama dari server remote milik kita (lihat Bagian 3) | Full embed saja (tanpa remote), atau full remote saja (tanpa embed) |
| D2 | **Basis konten** | Pakai versi live **v11391** (all.zip, terbaru, sudah diarsipkan) | Pakai v11220 dari APK (lebih tua 171 rilis) |
| D3 | **Bahasa server mod** | **Node.js + socket.io v2.5** (library sama persis dengan klien, protokol EIO=3 dijamin cocok; server code juga JS = bisa di-hot-update lewat CDN) | Python (python-socketio, perlu hati-hati versi protokol) |
| D4 | **Sistem login mod** | Login lokal bebas (userId + password apa pun, tanpa pembatasan channel seperti server asli errorCode 103) | Tiru alur channel BS penuh |
| D5 | **SDK pihak ketiga** (Google Play Billing, Facebook, QuickGame/t4game) | Stub / dinonaktifkan di APK rebuild (tidak relevan untuk mod) | Dipertahankan sebagian |
| D6 | **Server list mod** | 1 server lokal (`127.0.0.1`) + bisa multi-slot save (server list dipalsukan jadi banyak "server" = banyak slot akun, seperti aslinya) | 1 server 1 akun |
| D7 | **Arsip ke repo ini** | Ya: 3 zip CDN (~51 MB, via LFS) + hasil dekripsi + script sudah saya push ke repo ini sebagai backup permanen (sandbox saya bisa didaur ulang) | Repo dipakai APK saja |
| D8 | **Penangkapan trafik asli** | Owner lakukan capture login sungguhan dari perangkat pemain **sebelum server mati** (satu-satunya data yang tidak bisa saya dapatkan sendiri — akun channel BS ditolak untuk probe saya) | Tanpa capture, tebak format dari kode klien saja (risiko naik) |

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

**522 endpoint / 63 modul** diekstraksi dari `main.min` live v11391 → `referensi/api_endpoints.json`. Modul terbesar: `activity` (103), `guild` (34), `teamDungeonGame` (19), `hero` (20), `topBattle` (18), `war` (12), `expedition` (12), `friend` (16), `user` (13), `chat` (5), dst. Prioritas implementasi: modul `User`/`user` (login, enterGame, registChat) → `hero`/`equip`/`summon`/`hangup`/`mail`/`checkin` → sisanya bertahap (endpoint yang belum diimplementasi boleh dibalas respons kosah yang sah, jangan error).

### 2.10 Versi konten

| Sumber | Versi | Isi |
|---|---|---|
| Bundle dalam APK | base 110 / resource 11220 | JS + aset teracak nama (peta vvcc) |
| all.zip (live) | resource **11391** | Seluruh js/ + resource json (nama file ber-hash) |
| base.zip (live) | base 110 | Aset gambar nama asli (tidak teracak) |

File inti identik 2021↔2026 (egret.min, eui, socket.io, lz-string, md5, game.min); yang berubah: `main.min` + `battlelogic.min` + tambahan `ThinkingAnalyticsSDK`.

---

## 3. ARSITEKTUR MOD YANG DIREKOMENDASIKAN (menunggu D1)

### 3.1 Prinsip
1. **Jangan menciptakan mekanisme baru** — rantai bootstrap/hot update/socket asli sudah menyediakan semua yang dibutuhkan; kita hanya mengganti sumber datanya.
2. APK = shell (Egret runtime + server embed). Semua yang bisa berubah (JS game, konfigurasi, bahkan **kode server** yang juga JS) = konten yang bisa di-hot-update.
3. Server mod wajib menjawab **1:1** (format pesan Bagian 2.7–2.8) supaya klien asli tanpa modifikasi pun bisa dipakai untuk uji.

### 3.2 Komponen

```
┌── APK MOD (rebuild dari APK asli) ─────────────────────────────┐
│ com.db.local + Egret runtime (utuh dari APK asli)              │
│ + [BARU] Service embed: Node.js kecil (mis. libnode /          │
│   alternatif: implement ringan di Java) yang menyediakan:      │
│   (a) HTTP bootstrap+CDN di 127.0.0.1:PORT-A                   │
│       - setting_BS_Android.bin (XOR DragonBall, arahkan        │
│         "update" & "loginServer" ke 127.0.0.1 / server mod)    │
│       - index-native.html + js/ + resource/ + upgrade/*        │
│   (b) socket.io server (EIO=3) di 127.0.0.1:PORT-B:            │
│       login + game + chat + dungeon (verify + handler.process) │
│ + konfigurasi tertanam: alamat server remote mod (fallback     │
│   utama bila embed bermasalah, sekaligus sumber update)        │
└────────────────────────────────────────────────────────────────┘
          │ saat boot: cek server remote mod
          ▼
┌── SERVER REMOTE MOD (milik kita) ──────────────────────────────┐
│ - Repo konten versi terbaru (js + aset + kode server JS)       │
│ - Endpoint update (upgrade.json/version) = pola CDN asli      │
│ - Panel admin sederhana + log + uji protokol                    │
└────────────────────────────────────────────────────────────────┘
```

### 3.3 Update tanpa rebuild (poin utama owner)
- Ubah JS game → naikkan `resource.version` di server remote → klien otomatis unduh. (Kanal resmi game asli, 1:1.)
- Bug di server embed → perbaiki kode server JS → dorong ke remote → APK menarik versi baru saat boot.
- APK baru hanya perlu dibangun ulang bila: bug di wrapper Java/native, atau ganti sertifikat/alamat inti.

### 3.4 Akses oleh kita (opsi, untuk D1)
- Embedded server membaca konfigurasi remote saat boot (JSON kecil: versi + URL + flag).
- Koneksi admin keluar dari APK (mis. WebSocket ke panel kita) untuk log & perintah — hati-hati jangan jadi pintu masuk pihak lain; autentikasi wajib.

---

## 4. RENCANA KERJA (checklist per fase)

### Fase 0 — DARURAT (sebelum server asli mati) — sebagian selesai ✅
- [x] Arsip all.zip + base.zip + 11390_11391.zip (di `arsip-cdn/`, sudah dipush)
- [x] Arsip setting/serversetting/clientversion/index-native.html (`referensi/`)
- [x] Probe login live + GetServerList (2115 server) + verify BERHASIL
- [ ] **Capture login sungguhan dari perangkat pemain** (butuh owner — akun channel BS) → simpan rekaman `handler.process` masuk-dunia + `enterGame` response penuh sebagai acuan format
- [ ] Ulang arsip berkala sampai hari-H (script siap: `tools/`)

### Fase 1 — Fondasi (server HTTP statis 1:1)
- [ ] Server Node kecil yang menyajikan `bs/` (bootstrap + CDN) persis seperti asli (statik dari `arsip-cdn/`)
- [ ] Uji: APK **asli tanpa modifikasi** + hosts/redirect ke server ini → harus sampai layar login game
- Kriteria selesai: APK asli menampilkan layar server list dari server kita.

### Fase 2 — Server game minimal
- [ ] socket.io@2 server: `verify` (XXTEA "verification") + `handler.process` router `{type}/{action}`
- [ ] Implementasi: `User.loginGame` (buat akun lokal), `User.GetServerList` (1 server lokal), `user.enterGame` (profil baru + state dasar), `user.registChat`, `chat.login/joinRoom/sendMsg/getRecord`
- [ ] Stub semua modul lain dengan respons sah kosong (tanpa error parse di klien)
- Kriteria selesai: APK asli masuk dunia, bisa jalan-jalan UI, chat lokal nyala.

### Fase 3 — Embed ke APK + tanda tangan
- [ ] Bangun service embed (lihat Bagian 3.2) → arahkan `config_BS.properties`/setting ke 127.0.0.1
- [ ] rebuild + zipalign + sign (apksigner) + uji di perangkat nyata
- [ ] Uji fallback: mode offline penuh & mode remote-first
- Kriteria selesai: APK mod mandiri terpasang, bisa masuk dunia tanpa server remote.

### Fase 4 — Pengisian fitur (bertahap, sesuai prioritas gameplay)
- [ ] hero / equip / summon / hangup (idle) / mail / checkin / shop
- [ ] guild / arena / tower / expedition / teamDungeon
- [ ] Balance & data drop dari `resource/json/*` (sudah ada semua di arsip)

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
└── rebuild-mod/                    ← (folder owner) hasil kerja mod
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
- Token akses repo TIDAK disimpan di repo/workspace mana pun; hanya dipakai untuk clone/push. Saran: rotasi token setelah proyek stabil.
