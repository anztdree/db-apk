# MONITOR SITE v2 — STUDI ERUDA + RANCANGAN (Bagian 92, draf untuk oke owner)

Tanggal: 3 Des 2026 · Status: **DRAF — menunggu oke owner sebelum masuk dex**
Atasan: arahan owner 3 Des 2026 — "logging di website tidak bisa mencetak
dengan sempurna · pelajari bagaimana eruda console bekerja · tiru bukan
menjiplak · logging kita lebih canggih dari eruda · menangkap log jelas dari
segala sisi · dashboard monitoring tetap port 4000 · index dan kawan-kawan
monitor site WAJIB ada di android/data".

---

## 92.1 — STUDI CARA KERJA ERUDA (sumber: arsitektur publik eruda 3.x,
dibaca ulang penuh; BUKAN kode disalin — CARA KERJanya yang diambil)

Eruda = console developer untuk mobile browser. Satu entry point
(`eruda.init()`) memasang:

1. **PENANGKAPAN (konsol)** — membungkus `console` (log/info/warn/error/
   debug/dir/table/trace/clear/count/time/timeEnd/group) + `window.onerror`
   + `unhandledrejection`. Setiap kejadian jadi objek LogEntry {type, args,
   stack, id}. Titik penting: pembungkus TIDAK PERNAH melempar; kalau
   format gagal, asli tetap jalan.
2. **PENANGKAPAN (jaringan)** — membungkus `XMLHttpRequest` + `fetch`:
   method, URL, status, header, body req/resp, durasi. Satu panel Network
   terpisah.
3. **TOKO (store)** — semua entri masuk satu store ber-urutan (Observable);
   UI hanya langganan. Sumber kebenaran SATU untuk semua panel.
4. **RENDER** — **virtual list**: hanya baris yang terlihat di viewport
   yang jadi DOM → 10 ribu entri tetap mulus di HP tua. Ini kunci yang
   belum kita punya (dashboard kita append semua kartu, cap 3000 DOM).
5. **FORMAT OBJEK** — argumen object/JSON dirender pohon bisa buka-tutup,
   bukan string mentah dipotong 800 char (kita: JSON.stringify substring).
6. **×N** — baris identik berurutan dilipat jadi satu + badge jumlah
   (catatan: arahan owner v30 MELARANG penggabungan di stream — DICABUT,
   tidak kita pakai; eruda-tiru di sini dihentikan oleh kontrol owner).
7. **FILTER** — level (log/warn/error), teks, regex; pencarian panel.
8. **PANEL** — Console / Elements / Network / Resources / Sources / Info /
   Settings. Bukan satu alur saja; fungsional terpisah, waktu tetap satu.

### Yang KITA AMBIL dari eruda (tiru cara kerja)
- pembungkus console/error/jaringan anti-lempar (sudah ada di capture v5);
- virtual list / render hemat DOM (BARU di v2 — akar "cetak tidak sempurna"
  saat ribuan baris);
- pohon objek untuk preview JSON (BARU di v2 — dulu string dipotong);
- panel fungsional terpisah tapi SATU toko entri NDJSON (BARU di v2);
- filter level + teks (ada, ditingkatkan: + filter bagian + kind).

### Yang KITA TIDAK ambil / BEDA (bukan menjiplak)
- eruda hidup DI DALAM halaman game dan MATI bersama halaman — capture kita
  mengalir ke NDJSON server (hidup lintas sesi, bisa diunduh, bisa dibaca
  dari PC): kita LEBIH JAUH karena log tidak mati saat game mati;
- eruda buta terhadap server: frame wire socket.io, ACK, bind, seed, disk
  tidak pernah dia lihat — milik kita ada semua di satu garis waktu;
- eruda tidak punya konsep "sampai mana prosesnya" — kita punya FASE nyata
  (boot → loading → login → verify → enterGame → game) + watcher 🎯 +
  watchdog ⏳/🛑 + self-check: dashboard v2 punya panel SEHAT yang menilai
  status tiap PIPA tangkapan dari baris status aslinya;
- ×N/lipat identik: dicabut arahan owner (v30) — TETAP tidak dipakai;
- eruda REPL eval JS — TIDAK kita pakai (jalur natural, tanpa mengeksekusi
  kode ke game).

## 92.2 — AKAR "CETAK TIDAK SEMPURNA" DI WEBSITE (audit dashboard 4000 v19)

Audit jujur LoggerHandler.dashboardHtml() (dex v36):
1. **Semua kartu jadi DOM** (cap 3000) + `applyFilter()` loop SEMUA anak
   setiap append → berat di HP saat stream padat → jank/macet → kesannya
   "log tidak tercetak sempurna". (eruda pakai virtual list; kita belum.)
2. **Detail lama = klik** (baris legacy) — kontrak v30 TANPA KLIK hanya
   berlaku di baris baru; baris arsip lama masih buta detail.
3. **Preview JSON dipotong 800–1200 char** tanpa pohon — isi ACK besar
   (enterGame 687 B) tidak bisa dibaca nyaman.
4. **Tidak ada panel jaringan/error/sesi** — semua campur di satu alur;
   cari XHR gagal di ratusan baris = menyiksa diri.
5. **Tidak ada deteksi GAP per panel** — gap dicatat tapi tersembunyi di
   notice; owner bisa kelewat "ada entri yang tidak muat buffer".
6. **Tidak ada SEHAT (self-check)** — status pipa (console wrap ok/gagal,
   io trap, jembatan, worker takeover, watchdog beku) hidup DI DALAM teks
   baris; tidak ada tempat yang MENJELASKAN status tiap pipa sekali pandang.
7. **Dashboard terbenam di DEX** — mengubah CSS/JS dashboard = rebuild APK.
   Ini bertentangan dengan arsitektur v32 (config satu tempat di
   android/data, edit live tanpa rebuild). KINI DIBALIK: monitor site jadi
   FILE di android/data — dapat diedit/diganti owner TANPA rebuild.

## 92.3 — RANCANGAN MONITOR SITE v2 (file di android/data)

### Letak file (SATU tempat, pola v32)
```
android/data/com.db.local/server/
├── main-server/  dungeon-server/  chat-server/  logs/   (sudah ada, v32)
└── monitor/                                   ← BARU (monitor site v2)
    ├── index.html      (shell + banner + tabs)
    ├── monitor.css
    ├── monitor.js      (mesin render + API client)
    └── README-COPY.txt (petunjuk owner)
```
- LoggerHandler 4000 menyajikan `/` dari `<serverRoot>/monitor/index.html`
  BILA file ada; BILA tidak ada → dashboard lama (terbenam dex) tetap
  dipakai (fallback jujur, tanpa risiko).
- File monitor TIDAK masuk APK (bukan assets, bukan dex) — murni file
  android/data. Kalau folder kosong/hilang = dashboard dex lama jalan.
  Owner bebas edit `monitor.css`/`monitor.js` live, tanpa rebuild.
- API TIDAK berubah: `/logs` `/stats` `/health` `/crash` `/download`
  tetap bentuk yang sama → monitor site v2 kompatibel dex v36 TANPA patch
  (tinggal salin folder + buka 127.0.0.1:4000). Patch dex hanya menambah
  penyajian file (92.5).

### Panel (tab atas, seperti panel eruda — tapi milik kita)
| TAB     | ISI |
|---------|-----|
| STREAM  | garis waktu lengkap HH:MM [ BAGIAN ] icon pesan — format owner v29/30 dipertahankan PERSIS (HH:MM tetap, tanpa klik untuk detail, garis batas per baris, font kecil). Virtual list. |
| NETWORK | tabel baris kind HTTP/WS: jam · port · method · path (nama file, host 127.0.0.1 + query acak dibuang — normQ lawas) · status berwarna · durasi · ukuran; baris dibuka = header/req/resp/extra PENUH + pohon JSON. |
| ERROR   | semua level=ERROR + kind CRASH + CLIENT error + WATCH ⛔: stack penuh, preview, TOMBOL LOMPAT → stream melompat ke seq itu. |
| SESSI   | per sid (socket + client capture): kartu sesi — umur, jumlah per jenis (console N · xhr N · jserror N), event terakhir, status watch (⏳/🛑). |
| SEHAT   | BARU — panel "SAMPAI MANA DAN APA YANG KURANG": tiap PIPA tangkapan dinilai dari baris status asli: console wrap (📲 ok / GAGAL self-test) · io trap (💥) · jembatan (ok/SEBAGIAN/BELUM 10 dtk) · worker (aktif/takeover) · watchdog (beku N dtk/pulih) · watcher 🎯 (跳转/SaveUserEnterInfo) · disk NDJSON (bytes/lines) · bind 6 server. Tiap pipa = status + KUTIPAN baris bukti + seq. |
| INFO    | bind tabel · counter per port (+ laju req/s delta poll) · disk · uptime · crash terbaru · PETA PORT lengkap (92.4). |
| ARSIP   | unduh + baca server.ndjson LANGSUNG di browser (parse NDJSON client-side, filter offline, cari) — log mati pun tetap bisa dibaca. |

### Kontrak owner yang dijaga PERSIS (tidak boleh dilanggar v2)
- HH:MM tetap (tanpa detik) — "ini gk boleh ganti";
- format baris `HH:MM [ BAGIAN ] icon pesan` + enam tag warna v29;
- banner kecil per server `#<SERVER> <PORT> : AKTIF` (v35/36);
- NOL klik untuk detail di STREAM (sub-baris inline; mode "ringkas" hanya
  opsional, default PENUH);
- NOL penggabungan ×N/chatter (dicabut v30 — tetap dicabut);
- NOL narasi karangan — teks = field NDJSON apa adanya (kata server/game);
- salin = PERSIS teks render (fungsi textLines satu mesin);
- font kecil + garis batas per baris kartu.

### Yang membuat v2 LEBIH CANGGIH dari eruda (klaim + bukti)
1. log TIDAK MATI saat game/halaman mati (NDJSON server + ARSIP panel);
2. satu garis waktu lintas sisi: wire socket.io verbatim + console game +
   resource timing + lifecycle + watchdog + bind/seed/disk — eruda hanya
   sisi halaman;
3. panel SEHAT: status tiap pipa tangkapan + bukti barisnya — eruda tidak
   punya konsep ini sama sekali;
4. virtual list + pohon JSON — dua kelemahan dashboard lama dibereskan;
5. SESSI per sid + ERROR lompat-seq — debugging alur login/game per sesi;
6. deteksi GAP eksplisit (seq bolong = entri tidak muat) — jujur kelihatan.

## 92.4 — PETA PORT (arahan owner: "port sekarang gak jelas")

KEBENARAN SAAT INI (semua bind 127.0.0.1, SATU proses, ServerCore.start):

| PORT | NAMA               | PERAN                                                                 | CERMIN ASLI              |
|------|--------------------|-----------------------------------------------------------------------|--------------------------|
| 4000 | LOGGER             | dashboard monitoring (monitor site v2 + API logs/stats/health/crash)  | —                        |
| 4001 | LOGGER-FALLBACK    | cadangan bila 4000 tertutup                                           | —                        |
| 9527 | CONFIG-SERVER      | config bin XOR "DragonBall" (+ log decode)                            | configus…:443            |
| 9528 | CDN-SERVER         | CDN game (all.zip, default.thm, script) + socket.io LOGIN (chain) + POST /log/client capture | dragonh5cdn…:443 |
| 5050 | LOGIN-SERVER       | socket.io login + loginchecknative (URL native Java)                  | login…:610               |
| 5051 | MAIN-SERVER        | socket.io game (serverItem.url) + verify XXTEA + enterGame            | serverItem.url           |
| 9530 | SDK-SERVER         | 33 path API SDK t4game                                                | qsdk.t4game.com:80       |

PERENCANAAN GANTI PORT (v38, HANYA bila owner oke — 6 titik satu pass):
1. `LoggerCore.PORT_*` (sumber tunggal konstanta);
2. `LoginServerConfig` + seed `serversetting.json` (loginserver/loginWebPort);
3. config bin loginPort (9527 decode) — seed `MainServerConfig`;
4. `MainServerConfig` rute serverItem.url → PORT_GAME + rute chat/dungeon;
5. `ServerCore.bindAndServe` daftar + banner `bannerOf()`;
6. `StaticHandler`/`SdkHandler` tidak pegang port (ikut parameter) — aman.
RISIKO GANTI PORT GAME-FACING: manifest/index-native dan capture memakai
ORIGIN halaman (9528) — kalau CDN pindah port, index-native.html baru HARUS
di-serve dari port baru itu. Saran owner: PORT 4000 TETAP (arahan owner);
port game-facing TIDAK DIUBAH di v37 (alur terbukti) — ganti hanya kalau
ada masalah nyata (bentrok port di device tertentu), dengan 6 titik di atas.

## 92.5 — PATCH DEX MINIMAL (v37 kandidat, TANPA menyentuh alur game)

1. `LoggerHandler`: `/` → baca `<serverRoot>/monitor/index.html` bila ada
   (mime text/html) → bila tidak ada: dashboardHtml() lama; tambah rute
   `/monitor/*` → baca file dari folder monitor/ (mime per ekstensi,
   batas ukuran, tervalidasi nama — pola StaticHandler).
2. `MainServerConfig.ensure()` TIDAK menyentuh monitor (folder = milik
   owner; ditulis manual / file manager — sesuai pola "edit live TANPA
   rebuild"). OPSI kemudian (bila owner minta): seed penulisan awal file
   monitor saat boot bila folder kosong — pola MainServerSeeds.
3. Kontrak patch_marker baru: `/monitor/index.html`, `monitor/` path,
   fallback dashboard tetap ada. LARANGAN tetap: tidak menyentuh
   SocketIoHandler/enterGame/eventRaw.
4. Uji wajib sebelum rilis (proses tetap): javac nol error → D8 → patch
   marker → smoke desktop (kasus baru: 200 `/` dari monitor file; 404
   folder hilang → dashboard lama; mime css/js; path traversal DITOLAK)
   → E2E Chromium monitor site 16/16 → sign v1/v2/v3 → LFS.

## 92.6 — LABU SANDBOX (bukti hidup sebelum dex)

Monitor site v2 dibangun di lab (sandbox) dengan SIMULATOR device:
API `/api/logger/*` bentuk PERSIS LoggerHandler (logs/stats/health/crash/
download) + `/api/sim/*` untuk memicu skenario nyata (boot, alur login,
beku main thread, console wrap GAGAL, io trap 💥, 404, crash Java, burst
500). Owner bisa MELIHAT dashboard v2 mencetak sempurna SEBELUM satu byte
dex disentuh. Bundle final = file statis yang sama yang disalin ke
android/data/com.db.local/server/monitor/.

— AKHIR RANCANGAN. Menunggu oke owner: (a) desain panel v2, (b) lokasi
folder monitor/, (c) peta port (tetap vs ganti).
