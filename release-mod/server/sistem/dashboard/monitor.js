/*
  DB LOCAL SERVER — monitor.js (file device: Android/data/com.db.local/server/sistem/dashboard/monitor.js)

  1.0.0 r11 — RESTRUKTURISASI FOLDER SERVER (rebuild terakhir arahan
  owner): bs/ → sistem/ · monitor/ → sistem/dashboard/ · logs/ →
  sistem/logs/ (isi CUMA 1 jenis: json log) · sdk/ → sdk-server/.
    (1) Folder device file ini kini sistem/dashboard/ — boot-extract APK
        r11 memasangnya tiap start; URL kawat /bs/ TETAP jalan (rewrite
        di dex), game tidak disentuh.
    (2) Log disk kini log-<waktu-boot>.log.json + server.log.json — satu
        jenis saja; status crash pindah ke cache aplikasi (bukan folder
        log). /crash dashboard tetap baca — sumbernya ikut pindah.
    (3) Banner b1 "MONITOR 1.0.0 r11" + "SET FILE r11 OK" sebagai
        penanda; cache-bust ?v=r11.
    (4) SEMUA engine r10.7 tidak tersentuh — analisis ERROR/WARN,
        korelasi GetServerList, dedupe rincian, isi penuh tetap.

  1.0.0 r10.7 — ANALISIS DI SETIAP ERROR/WARN (koreksi owner: "itu error
  masih gk mau di analisis????"):
    (1) ANALYSIS ENGINE — SETIAP entri berlabel ERROR/WARN kini membawa
        blok ANALISIS di ujung rinciannya, TIGA baris tetap: PENYEBAB —
        DAMPAK — LANGKAH. Semua disusun dari FAKTA BARIS ITU SENDIRI
        (teks logger, field NDJSON, frame ter-decode) + kamus file UI
        bs/ yang dikenal (ikon sosial, logo 18+, latar login) — NOL
        karangan. Entri INFO tetap tanpa analisis (log tetap bersih).
        Kelas yang dijawab: EXITINFO sesi lama (CRASH/SIGNALED) · 404
        (file UI kosmetik vs file benar-benar hilang) · EVENT (no ack)
        dgn file json kosong (LoginAnnounce) · enterGame template kosong
        (ret 0, bukan data hilang) · console.error [ERR] (headline +
        stack) · WARN LAMBAT/KOSONG · fallback generik yang MENYEBUT
        pemicu ERROR-nya (level logger / status HTTP / CFGW / ret≠0 /
        field error / stack / kata gagal).
    (2) KORELASI GetServerList DIPERBAIKI — baris enterGame yang dulu
        salah bilang "GetServerList not seen" padahal GetServerList
        sudah terjawab di sesi yang sama: polling GET/POST socket.io
        yang sub-nya kosong kini di-decode JUGA dari request/response
        preview-nya (body len-prefixed apa adanya) → ack GetServerList
        selalu mengisi fakta sesi → baris serverId=0 kini menyebut
        'GetServerList had serverId=1 "DragonBall Local"' (fakta, bukan
        'not seen'). Entri polling jadi lebih lengkap: event + ack yang
        dulu cuma mentah kini ter-decode di barisnya.
    (3) RINCIAN KEMBAR DIBUANG — isi yang persis sama di satu entri
        (mis. 'EVENT (no ack): …' muncul 2-3× dgn/tanpa prefix 'raw: ')
        dicetak SEKALI saja; perbandingan membuang prefix 'raw: ' (hanya
        penanda byte kawat). Baris utama juga di-dedupe (loc+rest sama).
        frame noop engine.io '6' kini benar nama-nya ('recv noop …'),
        bukan salah label 'binary ack (socket.io 46)'.
    (4) ISI TIDAK ADA YANG DIKURANGI — data: JSON penuh, raw byte kawat
        utuh, request/response, sub, extra (DECODED-XOR), error, stack,
        per-field ERROR enterGame, serverList per server, no-ack, eruda
        stack, banner dua baris, STATUS LISTENER, salin = render — semua
        r10.6 tidak tersentuh.
    (5) r10.6 membawa monitor r10.6 tiap start aplikasi; b1 "MONITOR
        1.0.0 r10.6" + "SET FILE r10.6 OK" sebagai penanda. (r10.7
        dirilis via timpa file, tanpa APK.)

  1.0.0 r10.6 — RINCIAN BERSIH: FIELD META NDJSON DIBUANG DARI RINCIAN
  (koreksi owner: "nah gitu benerrr .. tapi masih banyak teks sampah
  seperti status, reqLen RespLen dan lainnya!!"):
    (1) BLOK FIELD PENUH r10.3 MATI — port/bagian/kind/seq/ts/sid/method/
        path/status/durMs/reqLen/respLen/headers TIDAK PERNAH dicetak lagi
        di rincian. SEMUA-nya meta logger: jam+ikon+LEVEL sudah di kepala
        baris, method/path/status/durasi sudah di isi baris (GET file →
        200 · 12 ms · system.http 404 GET file), sid sudah di baris open,
        seq = nomor internal logger, headers = panjang dan selalu sama
        (UA EgretNative) — dicetak ulang tiap baris = teks sampah.
    (2) RINCIAN = ISI SAJA: raw (byte kawat utuh) · request/response · sub
        · extra (DECODED-XOR) · error · stack. Loop generik DIPERTAHANKAN
        utk field BENAR-BENAR baru (tidak ada yang bisa lolos dari log) —
        yang difilter hanya meta di atas.
    (3) ISI TETAP PENUH: data: JSON penuh dari mesin decode (r8/r9/r10),
        enterGame per-field ERROR, serverList per server, no-ack, eruda
        stack, DECODED-XOR — SEMUA tidak tersentuh.
    (4) APK MEMBAWA RILIS INI (pola r10.5) — boot-extract memasang monitor
        r10.6 sendiri tiap start aplikasi; b1 "MONITOR 1.0.0 r10.6" +
        "SET FILE r10.6 OK" sebagai penanda.

  1.0.0 r10.5 — BANNER PENDek + BARIS PER-SERVER DIBUANG + APK MEMBAWA RILIS
  (koreksi owner: "itu lagi teks sampah di masukin!!! tab sistem, error,
  login, main, ituu juga sampah!!! dan kenapa masih ada klik lagi untuk
  detail!!!" + "gak ada perubahan"):
    (1) BANNER = DUA BARIS SAJA — b1 judul besar + SATU baris pendek hasil
        cek set file (#setok). TEMBOK TEKS fitur di b2 DIBUANG (dulu tampil
        tiap hari di atas log = "teks sampah").
    (2) ENAM BARIS "#SISTEM/#SDK-SERVER/…" + baris sid DIHAPUS (owner:
        "tab sampah") — paintBanner() + slot bl-, bc-, bsid tidak ada lagi;
        status server tetap hidup di STATUS LISTENER (/stats, selalu
        terbuka) + notis diam server (checkQuiet). CHIP_ORDER kini hanya
        untuk notis diam + pemetaan warna baris.
    (3) NOL KLIK — dilanjutkan r10.4: tidak ada keterangan di balik klik;
        klik baris tidak melakukan apa pun; rincian selalu tercetak di
        barisnya.
    (4) AKAR "gak ada perubahan" KETEMU — APK terpasang = build r10.2 yang
        boot-extract-nya memasang monitor r10.2 TIAP START aplikasi →
        timpaan manual selalu kembali jadi r10.2. APK baru berisi monitor
        r10.5 di assets/server_root/monitor → pasang APK sekali, selesai;
        b1 menyebut "MONITOR 1.0.0 r10.5" sebagai penanda.

  1.0.0 r10.4 — TANPA KLIK · TANPA TAB · SEMUA TULISAN LENGKAP DI LOG
  (koreksi owner: "udah di timpa sama aja .. di klik muncul keterangan..
  itu bikin mata sepet !!! apalagi banyak tab malah bikin gak jelss !!!"):
    (1) SEMUA "klik → baru muncul keterangan" DIHAPUS TOTAL — sisa dua
        interaksi sembunyi dari r10.3 sudah mati:
        - inspektur JSON per baris (klik baris / tombol {} → jsslot jopen)
          DIHAPUS — field NDJSON sudah tampil penuh di rincian tiap baris,
          tidak ada lagi yang tersimpan di balik klik;
        - drawer status (klik tombol activity → #stats hidden) DIHAPUS —
          /stats + /health + daftar arsip kini STATUS LISTENER SELALU
          TERBUKA (#live di bawah banner, auto-refresh 5 dtk, NOL klik).
        Sisa klik di halaman = TOMBOL AKSI SAJA.
    (2) SEMUA TAB-LIKE DIHAPUS — baris chip per server + chip ERROR (7
        tombol pil) DIHAPUS; hitungan tiap server dituliskan di baris
        banner-nya sendiri (slot bc-…). Satu halaman = SATU alur.
    (3) BUKTI SET FILE PER FILE — akar "udah di timpa sama aja" bisa tiga
        macam (boot-extract APK lama menimpa balik / cache WebView / set
        file tertukar) → banner MENULISKAN hasil cek versi tiap file:
        index.html (data-monitorver) · monitor.js (cek markup) ·
        monitor.css (probe .vprobe letter-spacing 9px). Set utuh = hijau
        "SET FILE r10.4 OK"; campuran = MERAH menyebut file yang bukan
        r10.4 + notis merah. Tidak bisa tertukar diam-diam lagi.
    (4) cache-bust: index.html memuat monitor.css/monitor.js dgn ?v=r10.4
        → WebView yang menyimpan JS/CSS lama dipaksa ambil ulang.

  1.0.0 r10.3 — RINCIAN PENUH TANPA KLIK + FONT KECIL + BANNER JUDUL JELAS
  (koreksi owner: "itu kenapa harus klik dlu bar muncul rinciannya. kan saya
  dah bilang tulis lengkap di log !!" + "font kecil biar tulisannya rapii !!
  enak dan mudah di baca" + "judul banner yg jelas !! ini kita ini buat untuk
  diri sendiri ngapain di bikin sederhana"):
    (1) AKAR KELUHAN KLIK: detailsOf() dulu cuma mengisi rincian untuk entri
        yang punya reqPreview/respPreview/sub/extra — entri HTTP biasa TIDAK
        dapat blok rincian sama sekali → tampil SATU BARIS saja dan field
        NDJSON-nya (port/kind/path penuh dgn query/status/durMs/byte/sid/seq)
        hanya terlihat setelah KLIK baris → inspektur JSON. Sekarang: blok
        FIELD PENUH dirender OTOMATIS di rincian SETIAP entri (selalu
        terbuka, tanpa klik) — field kenalan urut stabil + field tak-kenal
        lain menyusul apa adanya (generik — tidak ada field yang bisa lolos
        dari log). Inspektur JSON tetap ada untuk klik (nilai mentah penuh
        dgn token tak dimask).
    (2) FONT DEFAULT KECIL: S.fs default 1 → 0 (10px) — tulisan rapat,
        rapi, muat lebih banyak log di layar; tombol Aa tetap ada
        (kecil → sedang → besar), pilihan persist di localStorage.
    (3) BANNER JUDUL JELAS: .b1 jadi judul BESAR terang (16px hijau, garis
        pemisah) — #LOGGER 4000 : UP · MONITOR 1.0.0 r10.3 langsung
        terbaca sekali lirik; baris aturan r10 tetap di bawahnya.
    (4) cek satu-rilis data-monitorver ikut r10.3 (markup + JS wajib satu
        set — campuran = notis merah).

  1.0.0 r10.2 — NAMA FILE BALIK KE BUKTI DEX (akar "log sampah" berulang
  ditemukan dari classes2.dex APK 1.0.0 yang TERPASANG — string rute di dex:
  "/monitor.js" · "/monitor.css" · monitorFile · index.html; rute "/app.js"
  dan "/style.css" TIDAK ADA): sejak r7 file di-rename app.js/style.css dan
  klaim "rute = /app.js + /style.css" SALAH — dex tidak pernah mengenalinya,
  :4000 terus menyajikan monitor v4 bawaan APK → timpaan owner memang tidak
  pernah bisa jalan (CONFIG-SALAH, byte, setengah baris = output v4 yang
  sama terus). Kini nama file = monitor.js + monitor.css + index.html
  (persis rute dex) dan APK baru membawa monitor r10.2 di assets — boot
  extract memasangnya SENDIRI tiap start aplikasi, timpaan manual tidak
  diperlukan lagi. Tambahan r10.2: frame terpotong di preview ditampilkan
  ISINYA apa adanya (teks meta "bytes incomplete / decode needs raw"
  DIHAPUS — yang tampil = isi, bukan keluhan), penanda transport "(63 B)"
  tidak pernah tampil di baris WS pun (isi frame tetap utuh), dan banner
  b1 menyebut versi monitor yang sedang jalan + cek markup index.html
  satu-rilis (pembuktian file mana yang aktif — akhirnya tidak bisa
  tertukar lagi).

  1.0.0 r8 — MESIN DECODE KAWAT (keluhan owner: "kembali ke logger!! bukan
  minimalis tapi gimana log yg sempurna"): frame kawat engine.io v3 (EIO=3)
  + socket.io v2 TIDAK LAGI tampil mentah saja — setiap frame dijelaskan
  pakai kosakata PROTOKOLNYA SENDIRI + fakta dari isinya:
    recv 96:0{"sid":…}   → recv open — sid … · upgrade websocket · ping 25 s
    recv 2:40            → recv connect — namespace /
    send 122:420[…]     → send event #0 handler.process — User.GetServerList · userId …
    recv 617:430[…]     → recv ack #0 ← User.GetServerList · ret 0 · serverList 1 server
    2probe / 3probe      → ping/pong (probe upgrade)
    send (1 B) 5         → send upgrade — websocket UP
  ACK dikorelasikan dengan event yang menunggu balasan (← nama event).
  Isi data balasan dibedah: serverList (nama+url+chat+dungeon per server),
  todayLoginCount, enterGame TEMPLATE KOSONG (5 field dari ISI payload →
  tetap CONFIG-SALAH, aturan v4 utuh di atas teks mentah). Raw byte PENUH
  tidak hilang: baris 'raw:' di rincian + inspektur JSON + arsip disk.
  NOL tafsiran di luar isi frame — semua yang dicetak ada di byte-nya.
  Decode gagal → baris mentah apa adanya (NOL crash).

  1.0.0 r10.1 — VERIFIKASI ULANG SEGALA JENIS ERROR (paste owner 13:59
  di-feed utuh sebagai fixture + semua jenis error lain → 48/48 PASS):
    (1) [ERR] APAPUN = ERROR — sebelumnya [ERR] dgn headline di luar kamus
        ERRW lolos jadi INFO dan stack disembunyikan (melanggar "stack
        [ERR] → eruda penuh"); kini classify menangkap [ERR] di msg/extra.
    (2) msg = TERCETAK di baris HTTP — alasan CFGW ("SDK-CONFIG write
        failed — …", "dataFile missing/corrupt — …") ada di msg, sebelumnya
        baris ERROR muncul TANPA alasannya (log cacat lagi); kini msg
        ditambahkan ke baris (msg kosong = tidak ada tambahan).
    (3) ikon sesi LOGIN = 📡 (contoh final disetujui owner) — bukan 🔑.
  1.0.0 r10 — FORMAT BARIS FINAL (contoh disetujui owner di chat, lalu:
  "verifikasi ulang segala jenis error wajib tercetak jelas!! tulis kode
  yg sempurna!! jangan cuma beberapa baris!! saya gk mau minimalis"):

  SETIAP baris = HH:MM:SS.mmm · ikon sesi · LEVEL · locator — isi
    08:14:00.000 🕹 ERROR main.user.enterGame send event #1 handler.process · …
    ERROR main.user.enterGame._id — _id="" · _id empty · userId … · account not bound
  - LEVEL standar DI SETIAP baris: INFO / WARN / ERROR. Label 'CONFIG-SALAH'
    DIHAPUS (owner: "jangan pakai bahasa lu config salah!! pakai bahasa yg
    seharusnya!!") — yang salah config sekarang = ERROR + baris per field.
  - locator = kosakata game sendiri (owner: "game ini punya kata-kata
    bahasa Inggrisnya sendiri, jangan asal buat bahasa/teks error"):
    login.User.GetServerList · login.User.SaveHistory · login.User.LoginAnnounce ·
    main.user.enterGame · main.verify · main.socket · main.socket closed ·
    client.error · system.http · system.http 404
  - ISI = fakta baris apa adanya (owner: "muncul isinya biar jelas kosong ya
    kosong isi ya isi"): recv open/connect · send event #N + args · recv ack #N ·
    ret · serverList per server dengan SEMUA field-nya · todayLoginCount ·
    data: JSON penuh. NOL pemendekan di baris — wrap di layar.
  - SALAH CONFIG = ERROR MENYEBUT FIELDNYA (baris MERAH, satu baris per field):
      ERROR main.user.enterGame._id — _id="" · _id empty · userId <uid> in enterGame · account not bound
      ERROR main.user.enterGame.serverId — serverId=0 · GetServerList had serverId=1 "DragonBall Local" · serverId mismatch
      ERROR main.user.enterGame._nickName — _nickName="Player" · placeholder value · account nickname missing
      ERROR main.user.enterGame.heros._heros — heros={"_heros":{}} · heros empty · account state empty
      ERROR main.user.enterGame.backpack — backpack=[] · backpack empty · account state empty
      ERROR main.user.enterGame bug — empty template · account data not used in enterGame response
    partial = hanya field yang salah ditulis + baris bug 'enterGame response incomplete'.
  - KORELASI SESI (fakta, bukan karangan): serverId+nama dari ack GetServerList ·
    userId dari args event · template sama antar uid → '· response identical for different uid'.
  - LoginAnnounce.json kosong → ERROR … — LoginAnnounce.json = {} · empty announce file · no reply
  - BYTE SIZE TIDAK DICETAK di baris (owner: "ukuran byte penuh itu siapa yg
    suruh!!") — raw byte utuh tetap di rincian 'raw:' + inspektur JSON + arsip.
  - SEGALA JENIS ERROR WAJIB TERCETAK JELAS: 404 → ERROR · ret ≠ 0 → ERROR ·
    socket.io error frame → ERROR · WS closed sesudah template kosong → ERROR ·
    console.error → ERROR · file/config kosong/missing → ERROR · stack [ERR] →
    eruda penuh · request ≥ 5 s → WARN · respons 200 kosong → WARN · decode
    gagal → baris mentah apa adanya (NOL crash).
  Decode kawat r8 lanjut utuh di atasnya; label fakta v4 (## 98) tetap —
  bentuk baris baru, fakta yang sama.

  1.0.0 r7 — MESIN r6 DIPINDAH UTUH KE KENYATAAN APK 1.0.0 YANG SUDAH
  TERPASANG (NOL rebuild, NOL restart — file device, dibaca per request):

  - MESIN r2/r6 (sempurna, kata owner "work penuh sempurna, gk mau minimalis"):
    rincian SELALU TERBUKA tanpa klik (request/response/sub/extra/error/stack),
    mesin error gaya ERUDA (konteks → headline merah tebal → STACK PENUH per
    frame → lokasi file:baris(:kolom) disorot), inspektur JSON semua field,
    cari semua kolom + sorot <mark>, chip filter hitungan hidup, salin =
    persis render (rincian ikut), jam diam footer + banner hidup per server,
    titik koneksi, gap/dropped notis, backoff, jeda, ukuran huruf, wrap.
  - ATURAN KLASIFIKASI v3/v4 (## 98/## 99 — kata owner "kalau error ya katakan
    error !! kalau config salah ya katakan salah pada log !!"):
    ERROR / CONFIG-SALAH / WARN dari fakta baris itu sendiri + enterGame
    template kosong = CONFIG-SALAH + WS close sesudahnya = ERROR + entri
    boot di luar alur server disembunyikan dari stream (arsip disk utuh).
  - TAMBAHAN r7 — DIAM & LAMBAT & KOSONG JADI TERLIHAT (keluhan owner:
    "kalau loading lama sedangkan log cuma diam" = logger gagal tugas):
    * request selesai LAMBAT (durMs ≥ 5000, bukan long-poll socket.io yang
      memang menunggu) → WARN — dari field durMs baris itu sendiri.
    * respons 2xx KOSONG (respLen 0, bukan WS/socket.io/capture) → WARN —
      dari field status+respLen baris itu sendiri.
    * server yang tadi bicara lalu DIAM > 30 s sementara server lain masih
      bicara → notis sekali per kejadian (pulih → reset) — dari umur entri
      nyata per bagian. NOL baris sintetis di stream.
  - KENYATAAN DEVICE APK 1.0.0 (LoggerHandler 1.0.0 — sumber: paket
    rebuild-1.0.0, file yang di-build jadi APK terpasang):
    rute file = /monitor.js + /monitor.css (DIKOREKSI r10.2 dari string
    classes2.dex APK terpasang: rute monitor HANYA itu + index.html —
    klaim r7 "rute = /app.js + /style.css" TERNYATA SALAH) · endpoint
    /logs?mode=all|port&port=P&limit=N&since=SEQ + /stats + /health +
    /download (+?latest=1 / ?file=NAME) — TIDAK ada /wire · arsip =
    server/logs/*.json (satu JSON per baris)
    · port server 1.0.0: 5050 CDN+config+capture (+MAIN socket
      serverItem.url) · 5051 SDK-SERVER · 5052 LOGIN-SERVER (loginchecknative
      + socket login) · 5053 CHAT-SERVER · 5054 DUNGEON-SERVER ·
      4000 LOGGER (fallback 4001).

  R6/R7 (semantik owner — "YG ADA CUMA BUG DAN SALAH CONFIG"):
  - UI TANPA kosakata/banner di luar alur: tidak ada banner proses, tidak
    ada polling laporan — stream murni alur request/response server;
    proses berhenti = terlihat dari notis koneksi + jam diam (fakta ukur).
  - entri di luar alur server disembunyikan dari stream+salin (arsip disk
    tetap utuh): kind CRASH · method CRASHHOOK · teks boot device.

  ARAHAN YANG DIKUNCI (semua tetap hidup di file ini):
  - ## 96.1  baris = `HH:MM icon pesan` — TANPA tag [ BAGIAN ] (bagian tetap
    ada di NDJSON + inspektur + chip, hanya TIDAK dirender di baris).
  - ## 96.2  TANPA baris pemburu — dashboard tidak mengarang baris; semua
    yang tampil = entri server apa adanya.
  - ## 96.3  TANPA nomor port internal lama di banner — banner memakai nama
    bagian (kosakata socket client) TANPA nomor port.
  - ## 96.4  bahasa baris = kata server/main.min.js apa adanya (Inggris/
    Mandarin verbatim) — dashboard hanya menata, tidak memparafrase.
  - MESIN RENDER SATU: apa yang tampil = apa yang disalin — itemLines() dan
    itemHtml()+detailsOf() dari SATU sumber data (detail ikut disalin).
  - SATU GARIS WAKTU kronologis naik (lama → baru), satu stream, NOL tab.

  POLL (incremental, ketat):
  - /logs?mode=all&limit=1000&since=SEQ tiap 1,2 dtk — hanya entri baru.
  - /stats & /health & /download diambil saat drawer status dibuka —
    render GENERIK apa adanya (bentuk JSON listener tidak diasumsikan).
  - gap (buffer memori meluap) + dropped → notis; arsip disk tetap utuh.
  - koneksi putus → backoff 3→5→8 dtk + titik status merah; pulih → notis.
  - tab tidak terlihat (document.hidden) → poll ditahan, hemat baterai.

  FILTER (persist di localStorage 'dbmon1.0.0r8'):
  - cari SEMUA kolom teks (msg/bagian/kind/method/path/reqPreview/respPreview/
    extra/error/stack/sid/sub/icon) + hasil disorot <mark>.
  - chip per server (nilai bagian nyata) + chip ERROR (isBad = classify)
    dengan hitungan hidup.
  - ukuran huruf 3 langkah · wrap on/off · semua tersimpan antar buka.
*/
(function () {
'use strict';

/* ======================================================================
 * 0. UTIL DASAR
 * ==================================================================== */

function $(id) { return document.getElementById(id); }

function esc(x) {
  return (x == null ? '' : '' + x)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* sorot hasil pencarian pada teks yang SUDAH di-escape — kedua sisi lewat
 * esc() supaya posisinya konsisten (q yang mengandung & < > tetap aman). */
function hlEsc(escaped) {
  if (!S.q) return escaped;
  var q = esc(S.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!q) return escaped;
  try {
    return escaped.replace(new RegExp(q, 'gi'), function (m) { return '<mark>' + m + '</mark>'; });
  } catch (e) { return escaped; }
}

/* r10 — byte size TIDAK dicetak di baris (permintaan owner) — fmtB dihapus;
 * raw byte tetap utuh di rincian 'raw:', inspektur JSON, arsip disk. */

/* HH:MM dari field time bentuk ISO ("…THH:MM:SS…") — kamus terkunci v29.
 * fallback: kalau bentuknya bukan ISO, tampilkan apa adanya. */
function hhmm(e) {
  var t = '' + (e.time || '');
  return /^\d{4}-\d{2}-\d{2}T/.test(t) ? t.substring(11, 16) : t;
}

/* HH:MM:SS dari field time ISO — untuk fakta "terakhir bicara" di banner. */
function hhmmss(e) {
  var t = '' + (e.time || '');
  return /^\d{4}-\d{2}-\d{2}T/.test(t) ? t.substring(11, 19) : t;
}

/* HH:MM:SS.mmm dari field time ISO — format baris r10 (disetujui owner). */
function hhmmssms(e) {
  var t = '' + (e.time || '');
  return /^\d{4}-\d{2}-\d{2}T/.test(t) ? t.substring(11, 23) : t;
}

/* token 32-hex ditengah — hanya menata teks server, bukan mengarang isi.
 * nilai penuh tetap ada di inspektur JSON (apa adanya). */
function maskTok(v) {
  return ('' + v).replace(/\b[0-9a-f]{32}\b/g, function (m) {
    return m.slice(0, 6) + '…' + m.slice(-4);
  });
}

/* r10.2 — penanda transport "(63 B)" dari logger TIDAK PERNAH tampil di
 * baris utama: di jalur fallback verbatim pun dijinakkan (isi frame tetap
 * utuh — yang dibuang hanya penanda ukuran, bukan isi). Pemisah ' · ' yang
 * sah TIDAK disentuh. */
function stripByteMarks(s) {
  return ('' + s).replace(/\s*\(\d+ B\)\s*/g, ' ').replace(/^[ \u00B7]+/, '');
}

/* ======================================================================
 * 1. STATE + PERSIST localStorage
 * ==================================================================== */

var LSKEY = 'dbmon1.0.0r10';
var S = {
  since: 0,          // SEQ terakhir yang sudah ditarik (incremental)
  q: '',             // kata cari (lowercase)
  err: false,        // filter error/warn saja
  auto: true,        // poll jalan
  fs: 0,             // ukuran huruf 0/1/2 — DEFAULT KECIL (owner: "font
                     // kecil biar tulisannya rapii!! enak dan mudah
                     // di baca") — pilihan tetap persist di localStorage
  wrap: true         // wrap baris panjang
  /* r10.4: chips + statsOpen DIHAPUS — tidak ada tab, tidak ada drawer */
};

function saveS() {
  try {
    localStorage.setItem(LSKEY, JSON.stringify({
      q: S.q, err: S.err, fs: S.fs, wrap: S.wrap
    }));
  } catch (e) { /* storage bisa ditolak (mode privat) — lanjut tanpa persist */ }
}

function loadS() {
  try {
    var j = JSON.parse(localStorage.getItem(LSKEY) || '{}');
    if (typeof j.q === 'string') S.q = j.q.toLowerCase();
    if (j.err) S.err = true;
    if (j.fs === 0 || j.fs === 1 || j.fs === 2) S.fs = j.fs;
    if (j.wrap === false) S.wrap = false;
  } catch (e) { /* korup → pakai default */ }
}

/* ======================================================================
 * 2. IKON (SVG inline, stroke — gaya lucide; tanpa aset luar)
 * ==================================================================== */

function svg(p) {
  return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
}

var IC = {};
IC.flame   = svg("<path d='M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z'/>");
IC.octagon = svg("<polygon points='7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2'/><line x1='12' y1='8' x2='12' y2='12'/><line x1='12' y1='16' x2='12.01' y2='16'/>");
IC.search  = svg("<circle cx='11' cy='11' r='8'/><line x1='21' y1='21' x2='16.65' y2='16.65'/>");
IC.pause   = svg("<rect x='6' y='4' width='4' height='16' rx='1'/><rect x='14' y='4' width='4' height='16' rx='1'/>");
IC.play    = svg("<polygon points='5 3 19 12 5 21 5 3'/>");
IC.copy    = svg("<rect x='9' y='9' width='13' height='13' rx='2' ry='2'/><path d='M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'/>");
IC.trash   = svg("<polyline points='3 6 5 6 21 6'/><path d='M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'/><line x1='10' y1='11' x2='10' y2='17'/><line x1='14' y1='11' x2='14' y2='17'/>");
IC.download= svg("<path d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'/><polyline points='7 10 12 15 17 10'/><line x1='12' y1='15' x2='12' y2='3'/>");
IC.wrap    = svg("<line x1='3' y1='6' x2='21' y2='6'/><path d='M3 12h15a3 3 0 1 1 0 6h-4'/><polyline points='16 16 14 18 16 20'/><line x1='3' y1='18' x2='10' y2='18'/>");
IC.type    = svg("<polyline points='4 7 4 4 20 4 20 7'/><line x1='9' y1='20' x2='15' y2='20'/><line x1='12' y1='4' x2='12' y2='20'/>");
/* r10.4: ikon braces (inspektur klik) + activity (drawer klik) DIHAPUS —
 * tidak ada lagi keterangan yang disembunyikan di balik klik */

function ic(n) { return IC[n] || IC.octagon; }

function paintIcons() {
  var all = document.querySelectorAll('[data-ic]');
  for (var i = 0; i < all.length; i++) all[i].innerHTML = ic(all[i].getAttribute('data-ic'));
  $('pause').innerHTML = ic(S.auto ? 'pause' : 'play');
  $('errf').innerHTML = ic('octagon');
  $('copy').innerHTML = ic('copy');
  $('clearbtn').innerHTML = ic('trash');
  $('dlbtn').innerHTML = ic('download');
  $('wrapbtn').innerHTML = ic('wrap');
  $('fsbtn').innerHTML = ic('type');
}

/* ======================================================================
 * 3. WARNA PER BAGIAN — nama bagian = metadata NDJSON server (LoggerCore
 *    1.0.0). TANPA nomor port lama di UI (## 96.3).
 * ==================================================================== */

var BG = {
  'SISTEM':         '#8fa3b8',
  'SDK-SERVER':     '#e0b34d',
  'LOGIN-SERVER':   '#59d98c',
  'MAIN-SERVER':    '#4fc3dd',
  'CHAT-SERVER':    '#c792ea',
  'DUNGEON-SERVER': '#f2994a'
};

/* r10.4: chip/tab DIHAPUS; r10.5: baris banner per-server juga DIHAPUS —
 * CHIP_ORDER kini hanya untuk NOTIS DIAM SERVER + pemetaan warna baris */
var CHIP_ORDER = ['SISTEM', 'SDK-SERVER', 'LOGIN-SERVER',
                  'MAIN-SERVER', 'CHAT-SERVER', 'DUNGEON-SERVER'];

function bagOf(e) { return e.bagian ? e.bagian : bagianOf(e); }

/* fallback bila entri tak membawa bagian — SAMA PERSIS pemetaan server
 * LoggerCore 1.0.0: 5051=SDK · 5052=LOGIN · 5053=CHAT · 5054=DUNGEON ·
 * sisanya (5050 file/config/capture/CDN · 4000 logger) = SISTEM. Entri
 * socket MAIN dari server sudah membawa bagian=MAIN-SERVER sendiri. */
function bagianOf(e) {
  if (e.port == 5051) return 'SDK-SERVER';
  if (e.port == 5052) return 'LOGIN-SERVER';
  if (e.port == 5053) return 'CHAT-SERVER';
  if (e.port == 5054) return 'DUNGEON-SERVER';
  return 'SISTEM';
}

/* ======================================================================
 * 4. NORMALISASI TEKS (kamus terkunci v29/v30 — verbatim, hanya dirapikan)
 * ==================================================================== */

function normQ(raw) {
  var s = '' + (raw || ''), qi = s.indexOf('?'), base = s, q = '';
  if (qi >= 0) { base = s.slice(0, qi); q = s.slice(qi + 1); }
  base = base.replace(/^https?:\/\/127\.0\.0\.1(:\d+)?/, '').replace(/^https?:\/\//, '');
  if (base.charAt(0) === '/') base = base.slice(1);
  if (q) {
    var keep = [], ps = q.split('&');
    for (var i = 0; i < ps.length; i++) {
      var kv = ps[i]; if (!kv) continue;
      var k = kv.split('=')[0], v = kv.split('=').slice(1).join('=');
      if (k === 'rnd') continue;
      if (k === 'v' && /^0\./.test(v)) continue;
      if (k === 't') continue;
      keep.push(kv);
    }
    q = keep.join('&');
  }
  return q ? base + '?' + q : base;
}

function sidOf(e) {
  if (e.sid) return '' + e.sid;
  var m = ('' + (e.path || '')).match(/[?&]sid=([^&]+)/); if (m) return m[1];
  var x = '' + (e.extra || '');
  m = x.match(/(?:open|ws upgrade) sid=([A-Za-z0-9]+)/) || x.match(/\bsid=([A-Za-z0-9]+)/);
  return m ? m[1] : null;
}

function isSockio(e) { return ('' + (e.path || '')).indexOf('/socket.io/') >= 0; }

function loginchkOf(e) {
  var p = '' + (e.path || ''), i = p.indexOf('?');
  if (i < 0 || p.indexOf('/loginchecknative') < 0) return null;
  var ps = p.slice(i + 1).split('&'), km = [], rest = [];
  for (var j = 0; j < ps.length; j++) {
    var kv = ps[j], k = kv.split('=')[0];
    if (k === 'uid' || k === 'username') km.push(kv);
    else if (k === 'token') {
      var v = kv.split('=').slice(1).join('=');
      km.push('token=' + (v.length > 10 ? v.slice(0, 6) + '…' + v.slice(-4) : v));
    } else rest.push(kv);
  }
  return { file: 'loginchecknative?' + km.join('&'), rest: rest.join('&') };
}

function emojiOf(e) {
  var k = e.kind || '', m = e.method || '', p = '' + (e.path || ''), x = '' + (e.extra || '');
  if (k === 'WATCH') return m === 'N2' ? '\uD83D\uDED1' : '\u23F3';
  if (k === 'CLIENT') return '\uD83D\uDC1E';
  /* pemetaan bagian 1.0.0 (kosakata socket client — bukan nomor port):
   * LOGIN 📡 · MAIN 🕹 · CHAT 💬 · DUNGEON ⚔ · SDK 🔐 */
  var bag = bagOf(e);
  if (bag === 'LOGIN-SERVER') return '\uD83D\uDCE1'; /* 📡 — sesi login, contoh final disetujui owner */
  if (bag === 'MAIN-SERVER') return '\uD83D\uDD79\uFE0F';
  if (bag === 'CHAT-SERVER') return '\uD83D\uDCAC';
  if (bag === 'DUNGEON-SERVER') return '\u2694\uFE0F';
  if (bag === 'SDK-SERVER') return '\uD83D\uDD10';
  if (e.port == 4000) {
    if (k === 'EXTRACT') return '\uD83E\uDDE9';
    if (m === 'BIND') return '\uD83C\uDF10';
    return '\uD83D\uDE80';
  }
  if (x.indexOf('long-poll timeout') === 0) return '\u23F3';
  if (k === 'WS') return '\uD83C\uDF10';
  if (p.indexOf('socket.io') === 0) return '\uD83D\uDD11';
  if (p.indexOf('/socket.io/') >= 0) return '\uD83D\uDD11';
  if (/\.(zip|mp3|png|jpg|jpeg|gif|webp|mp4)(\?|$)/.test(p)) return '\uD83D\uDCE5';
  if (p.indexOf('/bs/upgrade/') >= 0) return '\uD83C\uDF10';
  if (/\.html?(\?|$)/.test(p) || p.indexOf('manifest.json') >= 0) return '\uD83D\uDCC4';
  if (p.indexOf('/bs/resource/properties/') >= 0) return '\uD83D\uDDBC\uFE0F';
  return '\uD83D\uDCE5';
}

/* ======================================================================
 * 4b. BARIS UTAMA r10 — locator + isi (format disetujui owner):
 *     HH:MM:SS.mmm · ikon · LEVEL · locator — isi
 *     Tiap baris = { loc, rest, err, level } — full = loc ? loc+rest : rest.
 *     locator = kosakata game sendiri; isi = fakta baris apa adanya.
 * ==================================================================== */

function flowPfx(e) {
  var bag = bagOf(e);
  if (bag === 'LOGIN-SERVER') return 'login';
  if (bag === 'MAIN-SERVER') return 'main';
  if (bag === 'CHAT-SERVER') return 'chat';
  if (bag === 'DUNGEON-SERVER') return 'dungeon';
  if (bag === 'SDK-SERVER') return 'sdk';
  return 'system';
}

function fullLine(o) { return o.loc ? o.loc + o.rest : o.rest; }

/* WS closed/ended dari logger: 'WS closed — …' → locator main.socket closed
 * + isi verbatim. Kata close/closed/ended = kata logger sendiri. */
var WSWORD = /^WS[ \u00B7]*(closed?|ended)\b[ \u00B7]*—?[ \u00B7]*([\s\S]*)$/;

/* noAckDesc — alasan no-ack logger ditata dari KATA LOGGER SENDIRI:
 * 'X.json empty {} — no reply' → 'X.json = {} · empty announce file · no reply'
 * (deterministik dari teks logger — bukan karangan). Selain itu → verbatim. */
function noAckDesc(reason) {
  var s = ('' + reason).trim();
  var m = /^((?:login-server: )?)(\S+\.json) empty (\{\}) — no reply$/.exec(s);
  if (m) return m[1] + m[2] + ' = {} · empty announce file · no reply';
  return s;
}

/* appendNoAck — catatan no-ack logger (extra) jadi baris ERROR di baris
 * utama: nama event dari frame di dalamnya, alasan dari teks logger. */
function appendNoAck(e, out) {
  var m = NOACK.exec('' + (e.extra || ''));
  if (!m) return;
  var loc = null;
  try {
    var d = decodeFrame(m[1], 'send', ackKey(e), e);
    if (d && d.name) loc = flowPfx(e) + '.' + d.name;
  } catch (errNA) { loc = null; }
  if (!loc) loc = flowPfx(e) + '.socket';
  out.push({ loc: 'ERROR ' + loc, rest: ' — ' + noAckDesc(m[2]), err: true });
}

/* transportLine — baris transport socket.io (GET/POST polling) — path mentah
 * apa adanya (aturan r8: kawat socket.io tidak dibersihkan), tanpa byte size;
 * long-poll membawa teks logger verbatim di ekornya. */
function transportLine(e, flow) {
  var s = { loc: flow + '.socket',
            rest: ' ' + (e.method || 'GET') + ' ' + ('' + (e.path || '')) +
                  ' → ' + (e.status || 0) + ' · ' + (e.durMs || 0) + ' ms' };
  if (isLongPoll(e)) s.rest += ' · ' + ('' + (e.extra || ''));
  return s;
}

/* mainLinesOf — SEMUA baris utama satu entri (locator + isi).
 * r10: isi mentah apa adanya, tanpa byte size, tanpa pemendekan. */
function mainLinesOf(e) {
  var k = e.kind || '', flow = flowPfx(e);

  if (k === 'CLIENT')
    return [{ loc: e.method ? 'client.' + e.method : 'client',
              rest: ' — ' + ('' + (e.msg || '')) }];

  if (k === 'WATCH' || k === 'BOOT' || k === 'EXTRACT' || k === 'LOGCAT' || k === 'SYS')
    return [{ loc: flow + '.' + k.toLowerCase(),
              rest: ' — ' + ('' + (e.msg || e.path || '')) }];

  if (k === 'WS') {
    var fr = framesOf(e), out = [];
    if (fr) out = fr.slice();
    else {
      var mm = WSWORD.exec('' + (e.msg || ''));
      if (mm) out.push({ loc: flow + '.socket ' + mm[1],
                         rest: ' — ' + stripByteMarks(mm[2] || '(no detail)') });
      else out.push({ loc: flow + '.socket',
                      rest: ' — ' + stripByteMarks(('' + (e.msg || '')).replace(/^WS[ \u00B7]*/, '')) });
    }
    appendNoAck(e, out);
    return out;
  }

  if (isSockio(e)) {
    var fr2 = framesOf(e), out2 = fr2 ? fr2.slice() : [];
    out2.push(transportLine(e, flow));
    appendNoAck(e, out2);
    return out2;
  }

  /* HTTP biasa — status dari baris itu sendiri; 404 = file tidak ada.
   * r10.1 — msg TERCETAK di baris (verifikasi ulang: alasan CFGW/result
   * ada di msg — bila tidak dicetak, baris ERROR tanpa alasannya = log
   * cacat lagi. msg kosong = tidak ada tambahan. */
  var lc = loginchkOf(e);
  var file = lc ? lc.file : normQ(e.path);
  var st = e.status || 0, ms = e.durMs || 0, mth = e.method || 'GET';
  var msgTxt = (e.msg != null && e.msg !== '') ? ' · ' + ('' + e.msg) : '';
  if (st >= 400)
    return [{ loc: flow + '.http ' + st,
              rest: ' ' + mth + ' ' + file + ' — ' +
                    (st === 404 ? '404 Not Found · file not found in server_root'
                                : 'HTTP ' + st) + msgTxt }];
  if (isReqKind(e) && ms >= SLOW_MS && !isLongPoll(e))
    return [{ loc: flow + '.http',
              rest: ' ' + mth + ' ' + file + ' → ' + st + ' · ' + ms +
                    ' ms · slow request (≥ 5000 ms)' + msgTxt }];
  if (EMPTY_2XX_WARN && isReqKind(e) && st >= 200 && st < 300 &&
      (e.respLen || 0) === 0 && !isSockio(e) && !isCapturePath(e))
    return [{ loc: flow + '.http',
              rest: ' ' + mth + ' ' + file + ' → ' + st + ' · ' + ms +
                    ' ms · response empty (respLen 0)' + msgTxt }];
  return [{ loc: flow + '.http',
            rest: ' ' + mth + ' ' + file + ' → ' + st + ' · ' + ms + ' ms' + msgTxt }];
}

/* ======================================================================
 * 5. RINCIAN SELALU TERBUKA (inti mesin r2 — TANPA KLIK)
 *    Semua field yang ADA tampil — tidak peduli entri punya msg atau tidak.
 * ==================================================================== */

function detailsOf(e) {
  var out = [], extra, i;
  var fr = framesOf(e);
  var dec = !!(fr && fr.length);

  /* decoded sudah di baris utama (r10) — raw byte msg tetap di rincian agar
   * RE tetap melihat byte aslinya (aturan r8, lanjut r10). */
  if (dec && (e.kind || '') === 'WS' && e.msg != null && e.msg !== '')
    out.push('raw: ' + maskTok('' + e.msg));

  /* frame kirim/terima PENUH — salin nilai server apa adanya (token panjang
   * dimask di layar; nilai penuh tetap ada di inspektur JSON). Bila isinya
   * sudah ada di msg (duplikat WS), jangan cetak dua kali. */
  if (e.reqPreview && !(dec && e.msg && ('' + e.msg).indexOf('' + e.reqPreview) >= 0)) {
    out.push('request:  ' + maskTok(e.reqPreview));
  }
  if (e.respPreview && !(dec && e.msg && ('' + e.msg).indexOf('' + e.respPreview) >= 0)) {
    out.push('response: ' + maskTok(e.respPreview));
  }

  /* field sub — decode sudah di baris utama; rincian = raw apa adanya.
   * Untuk entri yang TIDAK ter-decode (bukan kawat), sub tampil apa adanya. */
  if (e.sub && e.sub.length) {
    for (i = 0; i < e.sub.length; i++) {
      if (e.sub[i] === null || e.sub[i] === undefined || ('' + e.sub[i]) === '') continue;
      var sv = '' + e.sub[i];
      out.push(dec ? 'raw: ' + sv : sv);
    }
  }

  /* extra — apa adanya; no-ack sudah di baris utama → raw di sini.
   * DECODED-XOR (isi setting_BS_Android.bin hasil XOR — kawat config live
   * 1.0.0: url/update/loginServer/loginPort 5052) dipatahkan per baris
   * supaya nilai config kebaca langsung */
  extra = e.extra == null ? '' : '' + e.extra;
  if (extra && dec && NOACK.test(extra)) {
    out.push('raw: ' + maskTok(extra));
  } else if (extra && extra.indexOf('DECODED-XOR') < 0) {
    out.push(maskTok(extra));
  } else if (extra.indexOf(' | DECODED-XOR: ') >= 0) {
    var i3 = extra.indexOf(' | DECODED-XOR: '), hd = extra.substring(0, i3);
    if (hd) out.push(hd);
    var ls = extra.substring(i3 + ' | DECODED-XOR: '.length).split('\n');
    for (var j = 0; j < ls.length; j++) out.push('DECODED-XOR: ' + ls[j]);
  } else if (extra) {
    out.push(maskTok(extra));
  }

  /* field error — apa adanya */
  if (e.error) out.push('error: ' + e.error);

  /* stack mentah hanya untuk entri BUKAN [ERR] — [ERR] sudah dibedah mesin
   * eruda (bagian 6) dan menampilkan frame-nya satu per satu */
  if (e.stack && !isErr(e)) out.push('stack: ' + e.stack);

  /* r10.6 — FIELD META NDJSON DIBUANG DARI RINCIAN (koreksi owner: "nah
   * gitu benerrr .. tapi masih banyak teks sampah seperti status, reqLen
   * RespLen dan lainnya!!"): blok FIELD PENUH r10.3 MATI — port/bagian/
   * kind/seq/ts/sid/method/path/status/durMs/reqLen/respLen/headers TIDAK
   * PERNAH dicetak lagi. SEMUA-nya meta logger yang sudah ada (atau tidak
   * berguna) di baris utama: jam+ikon+LEVEL di kepala baris, method/path/
   * status/durasi di isi baris (GET file → 200 · 12 ms · system.http 404
   * GET file), sid di baris open, seq = nomor internal logger, headers
   * = panjang dan isinya selalu sama (UA EgretNative).
   * Rincian kini = ISI SAJA: raw (byte kawat utuh) · request/response ·
   * sub · extra (DECODED-XOR) · error · stack — dan loop generik DIPERTA-
   * HANKAN utk field BENAR-BENAR baru (tidak ada field yang bisa lolos
   * dari log); yang difilter hanya meta di atas. data: JSON penuh dari
   * mesin decode r8/r9/r10 tidak tersentuh — tetap dicetak di baris. */
  var SHOWN = { icon: 1, time: 1, level: 1, msg: 1,
                port: 1, bagian: 1, kind: 1, seq: 1, ts: 1, sid: 1,
                method: 1, path: 1, status: 1, durMs: 1,
                reqLen: 1, respLen: 1, headers: 1,
                reqPreview: 1, respPreview: 1, sub: 1, extra: 1, error: 1 };
  if (!isErr(e)) SHOWN.stack = 1;   /* stack bukan-[ERR] sudah dicetak di atas */
  var fk2, fv2;
  for (fk2 in e) {
    if (SHOWN[fk2]) continue;
    fv2 = e[fk2];
    if (fv2 === undefined || fv2 === null || fv2 === '') continue;
    if (typeof fv2 === 'object') {
      try { fv2 = JSON.stringify(fv2); } catch (e3) { fv2 = '' + fv2; }
    }
    out.push(fk2 + ': ' + maskTok('' + fv2));
  }

  /* r10.7 — ANALISIS di ujung rincian utk SETIAP entri ERROR/WARN: tiga
   * baris PENYEBAB — DAMPAK — LANGKAH dari fakta barisnya sendiri (owner:
   * "itu error masih gk mau di analisis????"). INFO tetap tanpa analisis —
   * log tetap bersih. */
  var clsA = classify(e);
  if (clsA) out = out.concat(analysisOf(e, clsA));

  /* r10.7 — rincian kembar dibuang (isi sama dicetak sekali saja) */
  return dedupeDetails(out);
}

/* ======================================================================
 * 5b. ANALISIS TIAP ERROR/WARN (r10.7) + DEDUPE RINCIAN
 *     Owner: "itu error masih gk mau di analisis????" — setiap entri
 *     berlabel ERROR/WARN membawa blok ANALISIS di ujung rinciannya:
 *     PENYEBAB — DAMPAK — LANGKAH. Semua disusun dari FAKTA BARIS ITU
 *     SENDIRI (teks logger, field NDJSON, frame ter-decode) + kamus file
 *     UI bs/ yang dikenal — NOL karangan. INFO tetap tanpa analisis.
 * ==================================================================== */

/* kamus file UI bs/ yang dikenal — nama resource Egret <nama>_png = file
 * gambar UI; yang sering 404 di local server disebut artinya apa */
var BSNAME = {
  'denglujiemianxuanzhejiemiannew21_png':
    'latar "pilih layar login" (denglujiemianxuanzhejiemian = 登录界面选择界面 — new21)',
  'Instagram_png': 'ikon Instagram (panel login/about)',
  'Telegram_png': 'ikon Telegram (panel login/about)',
  'Discord_png': 'ikon Discord (panel login/about)',
  'Logo18+Full_png': 'logo rating usia 18+ (layar login)'
};

function bsNameOf(file) {
  var m = /^bs\/(\S+)$/.exec('' + file);
  if (!m) return null;
  return BSNAME[m[1]] || ('sprite UI folder bs/ (' + m[1] + ')');
}

/* errTriggerOf — SATU kalimat faktual kenapa baris ini berlabel ERROR
 * (urutan mengikuti classify(), jadi selalu konsisten dgn labelnya) */
function errTriggerOf(e) {
  if ((e.level || '') === 'ERROR') return 'level ERROR dari logger device';
  if (/\[ERR\]/.test('' + (e.msg || '')) || /\[ERR\]/.test('' + (e.extra || '')))
    return 'console.error [ERR] client';
  if ((e.status || 0) >= 400) return 'status HTTP ' + e.status;
  var t = factText(e);
  if (CFGW.test(t)) return 'config/file kosong atau korup (.json/.bin empty · missing · corrupted)';
  if (t.indexOf('EVENT (no ack)') >= 0) return 'event tanpa balasan (EVENT no ack)';
  if (retNonZero(t)) return 'ret ≠ 0 di payload';
  if ((e.error || '').length) return 'field error logger';
  if ((e.stack || '').length) return 'stack error';
  if (ERRW.test(t)) return 'kata gagal di isi baris (FAILED/MISSING/not found/…)';
  var fr = framesOf(e);
  if (fr) {
    for (var i = 0; i < fr.length; i++)
      if (fr[i].level === 'ERROR' || fr[i].err) return 'baris decode berlabel ERROR';
  }
  return 'fakta barisnya sendiri';
}

function analysisOf(e, cls) {
  var out = [];
  function A(c, i, l) {
    out.push('analysis: PENYEBAB — ' + c);
    out.push('          DAMPAK  — ' + i);
    out.push('          LANGKAH — ' + l);
  }
  var msg = '' + (e.msg || ''), extra = '' + (e.extra || ''),
      err = '' + (e.error || ''), st = e.status || 0,
      file = normQ(e.path), flow = flowPfx(e);

  /* 1 — EXITINFO: catatan AKHIR SESI SEBELUMNYA, direkam wrapper lalu
   *      direplay sekali di awal sesi baru. Bukan error sesi sekarang. */
  if (e.method === 'EXITINFO' || /previous session ended/.test(msg)) {
    var rm = /reason=(\S+)/.exec(msg), tm = /time=(\d{4}-\d{2}-\d{2}[ T][\d:.]+)/.exec(msg);
    var reason = rm ? rm[1] : '?', when = tm ? tm[1] : '?';
    var what = reason === 'CRASH'
      ? 'mati ABNORMAL (uncaught error — proses berakhir tanpa shutdown bersih)'
      : reason === 'SIGNALED'
      ? 'DIHENTIKAN sinyal kill dari luar (SIGKILL/SIGTERM — bukan bug kode)'
      : 'berakhir dengan reason=' + reason;
    A('sesi device SEBELUMNYA ' + what + ' pada ' + when +
      ' — EXITINFO direkam wrapper dan direplay SEKALI di awal sesi baru',
      'historis — bukan error sesi sekarang; sesi ini mulai bersih',
      'tidak ada yang harus diperbaiki utk sesi ini; kalau reason=' + reason +
      ' muncul lagi di jam yang sama tiap start, catat jamnya lalu cocokkan dgn apa yang berjalan saat itu');
    return out;
  }

  /* 2 — EVENT (no ack): file json kosong (kontrak no reply) / event
   *      tanpa balasan sama sekali. */
  var na = NOACK.exec(extra);
  if (na) {
    var naReason = ('' + na[2]).trim();
    var jf = /(\S+\.json) empty \{\}/.exec(naReason);
    if (jf) {
      A('client minta isi ' + jf[1] + ' dan file itu KOSONG ({}) di device — kontrak logger 1.0.0: file announce kosong = TIDAK ADA balasan',
        'tidak ada konten utk bagian itu di game (announce kosong = tidak ada banner pengumuman) — perilaku normal local server, BUKAN kegagalan koneksi',
        'kalau mau bagian itu berisi: taruh konten di server/' + jf[1] + ' di device; kalau tidak — baris ini aman diabaikan');
      return out;
    }
    A('event ' + na[1] + ' dikirim TANPA ack id dan tidak dibalas server — catatan logger: ' + naReason,
      'event tanpa balasan = fitur yang menunggu event itu tidak jalan',
      'cek file/handler server utk event ini; kalau event-nya opsional (announce dsb), baris ini aman diabaikan');
    return out;
  }

  /* 3 — enterGame template kosong: balasan canned server lokal, bukan
   *      data hilang (owner perlu tahu bedanya). */
  if (isTemplateAck(msg) || isTemplateAck(extra)) {
    A('main-server menjawab enterGame dgn TEMPLATE akun baru yang canned (ret 0): _id="" · serverId 0 · _nickName "Player" · heros {} · backpack [] — server lokal TIDAK menyimpan state akun, jadi balasan selalu template yang sama',
      'game memperlakukannya sbg akun baru dan jalan normal — baris ERROR per field di atas = daftar field template yang kosong, bukan data hilang dan bukan crash',
      'tidak perlu apa-apa di sisi game; kalau mau akun persisten (hero/backpack tersimpan antar sesi), main-server harus menyimpan state user per userId — itu fitur baru, bukan perbaikan bug');
    return out;
  }

  /* 4 — HTTP ≥ 400: 404 file UI kosmetik (kamus bs/) / 404 umum / HTTP
   *      lain (5xx dsb). */
  if (st >= 400) {
    var arti = bsNameOf(file);
    if (st === 404 && arti) {
      A(arti + ' diminta client tapi file-nya TIDAK ADA — bukan di server_root maupun di APK assets',
        'kosmetik saja — ikon/latar tampil kosong, request dibalas 404 dan game lanjut normal (bukan file data/gameplay)',
        'kalau mau 404-nya hilang: taruh file persis dgn path-nya di server/ (mis. server/' + file + ' — PNG transparan 1×1 pun cukup); kalau tidak, biarkan — aman');
      return out;
    }
    if (st === 404) {
      A('file ' + file + ' tidak ada di server_root dan bukan bagian APK assets',
        'tergantung file-nya: aset UI = tampilan kosong; file config/data = fitur yang memakainya tidak jalan',
        'cocokkan dgn mirror hasil download_res.sh (server/) atau ekstrak dari APK assets; kalau memang tidak dibutuhkan game lokal, biarkan');
      return out;
    }
    A('server membalas HTTP ' + st + ' utk ' + file,
      'request gagal — bagian game yang memakai path ini tidak jalan',
      'cocokkan jam ini dgn isi error:/response: di atas + status server bagian ' + flow);
    return out;
  }

  /* 5 — console.error [ERR]: headline (mesin eruda, atau baris [ERR] apa
   *      adanya bila headline tidak mulai dgn TypeError/Exception) + tunjuk
   *      stack, arahkan salin. Gate = [ERR] di msg (bukan sekadar level
   *      ERROR — CFGW/dll tetap masuk fallback generik). */
  var ep = errParts(e);
  if (/\[ERR\]/.test(msg) && (ep.hd || ep.ctx.length || ep.frames.length)) {
    var hdA = ep.hd ||
      (ep.ctx.length ? ep.ctx[ep.ctx.length - 1].replace(/^\[ERR\]\s*/, '') : '');
    A('error runtime di sisi client — headline: ' + hdA + '; frame stack di atas menunjuk file:baris persisnya',
      'tergantung lokasinya — frame di game (main.min/…) = logika game, di engine (egret/…) = engine, di monitor = dashboard ini',
      'salin baris ini (tombol salin) dan tempel ke chat dev — arsip disk menyimpan stack penuh');
    return out;
  }

  /* 6 — WARN: fakta ukur LAMBAT / KOSONG (r7) dijelaskan juga */
  if (cls === 'WARN') {
    if (isReqKind(e) && (e.durMs || 0) >= SLOW_MS && !isLongPoll(e)) {
      A('request ' + (e.method || 'GET') + ' ' + file + ' selesai dalam ' + (e.durMs || 0) + ' ms (≥ ' + SLOW_MS + ' ms)',
        'bagian game yang menunggu request ini terasa lama',
        'kalau berulang di path yang sama → server lambat menjawab path itu — cek file/handler-nya (long-poll socket.io tidak masuk sini)');
      return out;
    }
    if (EMPTY_2XX_WARN && isReqKind(e) && st >= 200 && st < 300 && (e.respLen || 0) === 0) {
      A('server membalas ' + st + ' tapi respLen 0 — jawaban tanpa byte utk ' + (e.method || 'GET') + ' ' + file,
        'client dapat jawaban kosong — kalau ini file config/aset, bagian yang memakainya gagal senyap',
        'cek apakah path ini seharusnya ada isinya di server/ atau handler-nya memang balik kosong');
      return out;
    }
    A('berlabel WARN dari fakta ukur barisnya sendiri',
      'lihat isi baris utk detailnya',
      'kalau berulang dan mengganggu, salin baris ini ke chat dev');
    return out;
  }

  /* 7 — fallback generik ERROR: MENYEBUT pemicunya (bukan vage "ada error") */
  A('berlabel ERROR — pemicu: ' + errTriggerOf(e),
    err ? 'isi field error: ' + err : 'isi barisnya sendiri (lihat error:/raw: di rincian)',
    'kalau perlu tindak lanjut: salin baris ini (tombol salin) dan tempel ke chat dev — arsip disk menyimpan entri penuh');
  return out;
}

/* dedupeLines — baris utama kembar (loc+rest persis sama) dicetak sekali */
function dedupeLines(ls) {
  var seen = {}, res = [], i;
  for (i = 0; i < ls.length; i++) {
    var k = (ls[i].loc || '') + '\u0001' + ls[i].rest;
    if (seen[k]) continue;
    seen[k] = 1;
    res.push(ls[i]);
  }
  return res;
}

/* dedupeDetails — rincian kembar dibuang; 'raw: X' dan 'X' dihitung sama
 * (prefix 'raw: ' hanyalah penanda byte kawat, bukan isi berbeda) */
function dedupeDetails(ls) {
  var seen = {}, res = [], i;
  for (i = 0; i < ls.length; i++) {
    var k = ('' + ls[i]).replace(/^raw: /, '');
    if (seen[k]) continue;
    seen[k] = 1;
    res.push(ls[i]);
  }
  return res;
}

/* ======================================================================
 * 6. MESIN ERROR GAYA ERUDA — inti keluhan owner
 * ==================================================================== */

function isErr(e) {
  if ((e.level || '') === 'ERROR') return true;
  if (/\[ERR\]/.test('' + (e.msg || ''))) return true;
  return false;
}

/* errParts — pecah isi [ERR] APA ADANYA (tidak menambah kata):
 *   ctx    : baris konteks sebelum headline (label, tanggal, dsb)
 *   hd     : headline error — "TypeError: …" / "…Exception: …"
 *   frames : baris stack "at …" (penuh, tiap frame satu baris)
 *   tail   : sisa pesan setelah headline */
function errParts(e) {
  var txt = (e.msg != null ? '' + e.msg : '');
  if (e.stack) txt += (txt ? '\n' : '') + ('' + e.stack);
  var ctx = [], hd = '', frames = [], tail = [], segs = txt.split(' | ');
  for (var i = 0; i < segs.length; i++) {
    var lines = segs[i].split('\n');
    for (var j = 0; j < lines.length; j++) {
      var L = lines[j].replace(/\s+$/, ''), t = L.replace(/^\s+/, '');
      if (!t) continue;
      if (/^at\s/.test(t)) { frames.push(t); continue; }
      if (!hd && /^[A-Za-z$_][\w$]*(Error|Exception)\b/.test(t)) { hd = t; continue; }
      (hd ? tail : ctx).push(t);
    }
  }
  return { ctx: ctx, hd: hd, frames: frames, tail: tail };
}

/* parseFrame — bedah satu baris "at …" jadi fungsi + lokasi:
 *   JS  : at fn (http://127.0.0.1:5050/bs/js/main.min_777039fc.js:798574:13)
 *         at file.js:12:34
 *   Java: at com.db.local.server.HttpWorker.writeResponse(HttpWorker.java:214)
 * keluar { fn, file, line, col } — semua boleh kosong (fallback teks polos). */
function parseFrame(t) {
  var m = /^at\s+(.*?)\s*\((.+?):(\d+)(?::(\d+))?\)$/.exec(t);
  if (m) return { fn: m[1], file: m[2], line: m[3], col: m[4] || '', raw: t };
  m = /^at\s+(.+?):(\d+):(\d+)$/.exec(t);
  if (m) return { fn: '', file: m[1], line: m[2], col: m[3], raw: t };
  return { fn: '', file: '', line: '', col: '', raw: t };
}

/* nama file pendek untuk sorotan lokasi (URL penuh tetap ada di title/JSON) */
function shortFile(f) {
  var s = '' + f, i = s.lastIndexOf('/');
  return i >= 0 ? s.slice(i + 1) : s;
}

function frameHtml(t) {
  var f = parseFrame(t);
  if (!f.file) {
    return '<div class="er-st">' + hlEsc(esc(t)) + '</div>';
  }
  var loc = shortFile(f.file) + ':' + f.line + (f.col ? ':' + f.col : '');
  var h = '<div class="er-st" title="' + esc(f.raw || t) + '">';
  h += '<span class="er-at">at</span> ';
  if (f.fn) h += '<span class="er-fn">' + hlEsc(esc(f.fn)) + '</span> ';
  h += '<span class="er-loc">(' + hlEsc(esc(loc)) + ')</span>';
  h += '</div>';
  return h;
}

/* ======================================================================
 * 6.5 KLASIFIKASI v3/v4 + FAKTA UKUR r7 (## 98/## 99)
 *     Label HANYA dari fakta baris itu sendiri — metadata logger, teks yang
 *     sudah ada, dan angka ukur (durMs/respLen) — NOL tafsiran, NOL baris
 *     sintetis.
 * ==================================================================== */

var ERRW = /FAILED|failed|corrupted|\bcorrupt\b|MISSING|not found|not responding|never sent|not started the WS probe|— FAIL|login-server error|connection failed|seed failed|open failed|start failed|write failed|bind FAILED/;
var CFGW = /SDK-CONFIG (corrupted|write failed)|dataFile missing\/corrupt|❓ login|\.json empty|\.bin empty|no file to answer|file missing/;

function rowText(e) {
  return (e.msg != null && e.msg !== '') ? ('' + e.msg)
    : (('' + (e.error || '')) + ' ' + ('' + (e.respPreview || '')) + ' ' +
       ('' + (e.reqPreview || '')) + ' ' + ('' + (e.extra || '')));
}

function factText(e) {
  return rowText(e) + ' ' + ('' + (e.error || '')) + ' ' + ('' + (e.respPreview || '')) + ' ' +
         ('' + (e.extra || '')) + ' ' + ('' + (e.stack || ''));
}

function retNonZero(t) {
  var m = t.match(/\bret (\d+)/); if (m && +m[1] !== 0) return true;
  m = t.match(/"ret":(\d+)/); if (m && +m[1] !== 0) return true;
  return false;
}

/* v4 — dari paste owner 17:48 ("ini error server yg config salah"):
 * enterGame TEMPLATE KOSONG = ERROR (r10: menyebut fieldnya satu per satu,
 * baris MERAH) · WS close sesudahnya = ERROR · entri boot luar alur = hidden. */
var CLSO = {}, TG = false;
var CLSW = /WS[ \u00B7]*(close|closed|ended)/;
var HIDE = /CrashHook installed|default uncaught handler replaced/;

/* hidden — entri DI LUAR ALUR SERVER tidak dirender & tidak ikut disalin:
 * baris boot pemantau proses bukan bagian alur request/response yang di-RE
 * (teks device dicocokkan apa adanya — data matcher, bukan kosakata UI).
 * Arsip disk tetap utuh. */
function hidden(e) {
  if (e.kind === 'CRASH' || e.method === 'CRASHHOOK') return true;
  if (('' + (e.path || '')).indexOf('CrashHook') === 0) return true;
  return HIDE.test('' + (e.msg || '')) || HIDE.test('' + (e.path || '')) ||
         HIDE.test('' + (e.extra || ''));
}

function hasRet0(s) { return s.indexOf('"ret":0') >= 0 || s.indexOf('ret 0') >= 0; }

function isTemplateAck(t) {
  if (('' + t).indexOf('enterGame') < 0) return false;
  var s = ('' + t).replace(/\\/g, '');
  if (!hasRet0(s)) return false;
  return s.indexOf('_id":""') >= 0
    && s.indexOf('_nickName":"Player"') >= 0
    && s.indexOf('"serverId":0') >= 0
    && s.indexOf('"heros":{"_heros":{}}') >= 0
    && s.indexOf('"backpack":[]') >= 0;
}

function preTrack(e) {
  var t = factText(e);
  if (isTemplateAck(t)) { TG = true; CLSO[e.seq] = 'ERROR'; return; }
  if (TG && CLSW.test(t)) { TG = false; CLSO[e.seq] = 'ERROR'; }
}

/* v7 — fakta ukur request/response (semua dari field baris itu sendiri):
 *  - isReqKind : entri request/response nyata (bukan BOOT/EXTRACT/SYS/WATCH/
 *    CLIENT yang durasinya bukan durasi HTTP).
 *  - LAMBAT: durMs ≥ 5000 pada request nyata, KECUALI long-poll socket.io
 *    yang memang didesain menunggu (extra "long-poll timeout") — loading
 *    lama harus terlihat DI BARISNYA, bukan log diam.
 *  - KOSONG: status 2xx tapi respLen 0 — KECUALI WS/socket.io/capture
 *    /log/client yang memang boleh balik tanpa byte — respons kosong
 *    dicurigai file/config salah arah. */
function isReqKind(e) {
  var k = e.kind || '';
  return k !== 'BOOT' && k !== 'EXTRACT' && k !== 'SYS' &&
         k !== 'WATCH' && k !== 'CLIENT' && k !== 'WS';
}

function isLongPoll(e) {
  return isSockio(e) && ('' + (e.extra || '')).indexOf('long-poll timeout') === 0;
}

function isCapturePath(e) {
  return ('' + (e.path || '')).indexOf('/log/client') >= 0;
}

/* v7 ambang — satu tempat, mudah disetel ulang lewat file ini saja */
var SLOW_MS = 5000;        // request ≥ 5 s = WARN LAMBAT
var EMPTY_2XX_WARN = true; // respons 2xx tanpa byte = WARN KOSONG

/* r10 — SEMUA jenis salah config = ERROR (label 'CONFIG-SALAH' dihapus per
 * owner: "jangan pakai bahasa lu config salah!!") + SEGALA JENIS ERROR wajib
 * tercetak jelas — label HANYA dari fakta baris itu sendiri:
 *   level ERROR/WARN logger · status ≥ 400 · ret ≠ 0 · socket.io error frame ·
 *   field salah di payload (baris err hasil decode) · CFGW (.json/.bin empty,
 *   file missing, config corrupted) · EVENT (no ack) · result:false ·
 *   field error · stack · watchdog not responding · console.error · ERRW.
 * WARN: request ≥ 5 s (bukan long-poll) · respons 200 kosong · CLIENT
 * longtask/EXCESSIVE/warn. NOL tafsiran di luar fakta itu. */
function classify(e) {
  var pre = CLSO[e.seq]; if (pre) return pre;
  if ((e.level || '') === 'ERROR') return 'ERROR';
  if ((e.level || '') === 'WARN') return 'WARN';
  /* r10.1 — [ERR] APAPUN = ERROR (verifikasi ulang: tanpa ini, [ERR] dgn
   * headline di luar kamus ERRW lolos jadi INFO dan stack disembunyikan —
   * melanggar "stack [ERR] → eruda penuh" — error wajib tercetak jelas) */
  if (/\[ERR\]/.test('' + (e.msg || '')) || /\[ERR\]/.test('' + (e.extra || ''))) return 'ERROR';
  if ((e.status || 0) >= 400) return 'ERROR';
  /* r7 — fakta ukur: LAMBAT + KOSONG */
  if (isReqKind(e) && (e.durMs || 0) >= SLOW_MS && !isLongPoll(e)) return 'WARN';
  if (EMPTY_2XX_WARN && isReqKind(e) && (e.status || 0) >= 200 && (e.status || 0) < 300 &&
      (e.respLen || 0) === 0 && !isSockio(e) && !isCapturePath(e)) return 'WARN';
  var t = factText(e);
  if (CFGW.test(t)) return 'ERROR';
  if (t.indexOf('EVENT (no ack)') >= 0) return 'ERROR';
  if (retNonZero(t)) return 'ERROR';
  if (t.indexOf('"result":false') >= 0 && t.indexOf('"note"') < 0 &&
      bagOf(e) === 'SDK-SERVER') return 'ERROR';
  if ((e.error || '').length) return 'ERROR';
  if ((e.stack || '').length) return 'ERROR';
  if (e.kind === 'CLIENT') {
    var m = e.method || '', p = '' + (e.path || '');
    if (m === 'watchdog' && p.indexOf('not responding') >= 0) return 'ERROR';
    if (m === 'error') return 'ERROR';
  }
  if (ERRW.test(t)) return 'ERROR';
  if (e.kind === 'CLIENT') {
    var m2 = e.method || '';
    if (m2 === 'longtask' || m2 === 'EXCESSIVE_RESOURCE_USAGE' || m2.indexOf('warn') >= 0) return 'WARN';
  }
  /* frame kawat ter-decode: socket.io error frame / field salah di payload */
  var fr = framesOf(e);
  if (fr) {
    for (var i = 0; i < fr.length; i++)
      if (fr[i].level === 'ERROR' || fr[i].err) return 'ERROR';
  }
  return null;
}

/* entri yang dihitung chip ERROR + filter error = SEMUA berlabel ERROR/WARN
 * (r10: 'CONFIG-SALAH' digabung ke ERROR — satu sumber dengan render) */
function isBad(e) { return classify(e) != null; }

/* ======================================================================
 * 7. ITEM → RENDER (mesin render satu; format salin = format tampil)
 *    Format baris ## 96.1: HH:MM icon [LABEL] pesan — TANPA [ BAGIAN ].
 * ==================================================================== */

/* ======================================================================
 * 6.6 MESIN DECODE KAWAT (r8) — engine.io v3 (EIO=3) + socket.io v2
 *     Frame kawat dijelaskan pakai kosakata PROTOKOLNYA SENDIRI + fakta
 *     dari isinya. ACK dikorelasikan dengan event yang menunggu balasan.
 *     Raw byte PENUH tetap dicetak sbg baris 'raw:' + inspektur JSON +
 *     arsip disk. NOL tafsiran di luar isi frame. Decode gagal → baris
 *     mentah apa adanya (NOL crash).
 * ==================================================================== */

var EIO_KINDS = 'EIO=3 packets: 0 open · 1 close · 2 ping · 3 pong · 4 message · 5 upgrade · 6 noop';
var ACKMAP = {};    /* key → { id: 'user.enterGame' } — event yang menunggu ack */
var OPENSID = {};   /* bagian → sid hasil decode frame open (fallback korelasi) */
var ACKCAP = 64;
/* r10 — fakta sesi utk baris error (fakta dari frame, bukan karangan): */
var GSVSID = null;                        /* serverId dari ack GetServerList */
var GSVNAME = null;                       /* nama server #N dari ack GetServerList */
var UIDFACT = null;                       /* userId/accountToken dari args event */
var TPLSEEN = { hash: null, uid: null };  /* template enterGame — deteksi 'response identical for different uid' */

function ackKey(e) {
  var sd = sidOf(e);
  if (sd) return 's:' + sd;
  var os = OPENSID[bagOf(e)];
  return os ? 's:' + os : 'b:' + bagOf(e);
}

function ackRemember(key, id, desc) {
  if (id == null || !desc) return;
  var m = ACKMAP[key] || (ACKMAP[key] = {});
  m[id] = desc;
  var ks = Object.keys(ACKMAP);
  if (ks.length > ACKCAP) delete ACKMAP[ks[0]];
}

function ackLookup(key, id) {
  var m = ACKMAP[key];
  return (m && m[id]) ? m[id] : null;
}

/* parseLenPrefixedLenient — badan transport polling: '96:0{...}2:40' →
 * [{pkt:'0{...}', len:96}, {pkt:'40', len:2}]. r10.2: frame TERPOTONG di
 * preview tetap dilucuti — isi yang ada di-decode apa adanya (tanda cut),
 * TANPA teks meta "bytes incomplete / decode needs raw": yang tampil =
 * isi frame, bukan keluhan. Bukan bentuk len-prefix sama sekali → null. */
function parseLenPrefixedLenient(body) {
  var s = '' + body, out = [], i = 0;
  while (i < s.length) {
    var c = s.charCodeAt(i);
    if (c < 48 || c > 57) return out.length ? out : null;
    var j = i;
    while (j < s.length && s.charCodeAt(j) >= 48 && s.charCodeAt(j) <= 57) j++;
    if (s.charAt(j) !== ':') return out.length ? out : null;
    var len = +s.slice(i, j);
    if (!isFinite(len) || len < 0) return out.length ? out : null;
    if (j + 1 + len > s.length) {
      out.push({ pkt: s.substr(j + 1), len: len, cut: true });
      return out;
    }
    out.push({ pkt: s.substr(j + 1, len), len: len });
    i = j + 1 + len;
  }
  return out.length ? out : null;
}

/* kvShort — nilai APA ADANYA utk fakta argumen/data (r10: NOL pemendekan —
 * nilai penuh di baris, wrap di layar). Token 32-hex dimask di layar;
 * nilai penuh tetap ada di inspektur JSON. */
function kvShort(v) {
  if (v === null) return 'null';
  var t = typeof v;
  if (t === 'string') return v === '' ? '""' : maskTok(v);
  if (t === 'number' || t === 'boolean') return '' + v;
  try { return JSON.stringify(v); } catch (e) { return '' + v; }
}

/* argsBody — argumen TANPA kepala type.action (kepala menjadi locator):
 * 'userId 1796393619957 · subChannel "" · channel quick' */
function argsBody(a) {
  if (a == null) return '';
  if (typeof a !== 'object' || Array.isArray(a)) return kvShort(a);
  var ks = Object.keys(a), out = [];
  for (var i = 0; i < ks.length; i++) {
    var k = ks[i];
    if (k === 'type' || k === 'action') continue;
    out.push(k + ' ' + kvShort(a[k]));
  }
  return out.join(' · ');
}

/* argsDesc — lengkap dengan kepala: 'User.GetServerList · userId …'
 * (dipakai utk event tanpa type.action, mis. verify) */
function argsDesc(a) {
  if (a == null) return '';
  if (typeof a !== 'object' || Array.isArray(a)) return kvShort(a);
  var ks = Object.keys(a), out = [], head = '', i;
  if (a.type != null && a.action != null) head = a.type + '.' + a.action;
  for (i = 0; i < ks.length; i++) {
    var k = ks[i];
    if ((k === 'type' || k === 'action') && head) continue;
    out.push(k + ' ' + kvShort(a[k]));
  }
  if (!out.length) return head;
  return head ? head + ' · ' + out.join(' · ') : out.join(' · ');
}

function evNameFull(ev) {
  if (!ev || !ev.length) return null;
  var a = ev[1];
  if (a && typeof a === 'object' && !Array.isArray(a) &&
      a.type != null && a.action != null) return a.type + '.' + a.action;
  return '' + ev[0];
}

function parseSioJson(payload) {
  var s = '' + payload;
  if (s.charAt(0) !== '[' && s.charAt(0) !== '{') return null;
  try { return JSON.parse(s); } catch (e) { return null; }
}

/* dataDesc — fakta dari isi data balasan (sudah di-JSON.parse dari string
 * ganda socket.io: data:"{\"serverList\":…}"). Satu baris per fakta.
 * Validator field = kontrak data game — dipakai isTemplateObj + fieldErrLines. */
var EMPTY_FIELDS = [
  ['user._id ""',             function (d) { return d.user && d.user._id === ''; }],
  ['user._nickName "Player"', function (d) { return d.user && d.user._nickName === 'Player'; }],
  ['serverId 0',              function (d) { return d.serverId === 0; }],
  ['heros._heros {}',         function (d) { return d.heros && d.heros._heros && Object.keys(d.heros._heros).length === 0; }],
  ['backpack []',             function (d) { return Array.isArray(d.backpack) && d.backpack.length === 0; }]
];

function isTemplateObj(d) {
  var n = 0;
  for (var i = 0; i < EMPTY_FIELDS.length; i++) {
    try { if (EMPTY_FIELDS[i][1](d)) n++; } catch (e) { /* field aneh — bukan fakta ini */ }
  }
  return n === EMPTY_FIELDS.length;
}

/* r10 — fieldErrLines: salah config MENYEBUT FIELDNYA, dari ISI payload
 * enterGame itu sendiri (owner: "ada salah config jelas error _id atau error
 * apa jelas!!"). Satu baris ERROR per field yang salah — field persisnya +
 * nilai asli + fakta korelasi sesi (userId dari args, serverId+nama dari ack
 * GetServerList) + akibatnya. Partial: hanya field yang salah ditulis —
 * field yang benar TIDAK dituduh. Baris dirender MERAH di stream. */
function fieldErrLines(d, evLoc) {
  var out = [], u = d.user || {};
  function fe(loc, facts, tag) {
    out.push({ loc: 'ERROR ' + loc, rest: ' — ' + facts, err: true, tag: tag });
  }

  var uidFact = UIDFACT != null ? ' · userId ' + UIDFACT + ' in enterGame' : '';
  if (u._id === undefined) fe(evLoc + '._id', '_id missing' + uidFact + ' · account not bound', '_id missing');
  else if (u._id === '') fe(evLoc + '._id', '_id="" · _id empty' + uidFact + ' · account not bound', '_id empty');

  var sidFact = GSVSID != null
    ? ' · GetServerList had serverId=' + GSVSID + (GSVNAME ? ' "' + GSVNAME + '"' : '')
    : ' · GetServerList not seen';
  if (d.serverId === undefined) fe(evLoc + '.serverId', 'serverId missing' + sidFact + ' · serverId mismatch', 'serverId mismatch');
  else if (d.serverId === 0) fe(evLoc + '.serverId', 'serverId=0' + sidFact + ' · serverId mismatch', 'serverId mismatch');

  if (u._nickName === undefined) fe(evLoc + '._nickName', '_nickName missing · account nickname missing', 'nickname missing');
  else if (u._nickName === 'Player') fe(evLoc + '._nickName', '_nickName="Player" · placeholder value · account nickname missing', 'nickname missing');
  else if (u._nickName === '') fe(evLoc + '._nickName', '_nickName="" · _nickName empty · account nickname missing', 'nickname missing');

  if (d.heros && d.heros._heros && Object.keys(d.heros._heros).length === 0)
    fe(evLoc + '.heros._heros', 'heros=' + kvShort(d.heros) + ' · heros empty · account state empty', 'heros empty');
  if (Array.isArray(d.backpack) && d.backpack.length === 0)
    fe(evLoc + '.backpack', 'backpack=' + kvShort(d.backpack) + ' · backpack empty · account state empty', 'backpack empty');
  return out;
}

/* r10 — bugLine: baris bug enterGame (owner: "bug ya bug" — bug harus jelas
 * muncul, bukan menyamar). Template penuh → 'empty template · account data
 * not used in enterGame response' (+ ' · response identical for different
 * uid' bila template yang SAMA terlihat lagi dengan uid berbeda — fakta
 * sesi). Partial → 'enterGame response incomplete · <fakta field yang salah>'. */
function bugLine(d, evLoc, errs) {
  var out = [];
  function be(facts) {
    out.push({ loc: 'ERROR ' + evLoc + ' bug', rest: ' — ' + facts, err: true });
  }
  if (isTemplateObj(d)) {
    var facts = 'empty template · account data not used in enterGame response';
    var h = null;
    try { h = JSON.stringify(d); } catch (eJ) { h = null; }
    if (h != null && TPLSEEN.hash === h) {
      if (TPLSEEN.uid != null && UIDFACT != null && TPLSEEN.uid !== UIDFACT)
        facts += ' · response identical for different uid';
      else facts += ' · response identical';
    }
    if (h != null) TPLSEEN = { hash: h, uid: UIDFACT };
    be(facts);
  } else if (errs.length) {
    var tags = [];
    for (var i = 0; i < errs.length; i++) tags.push(errs[i].tag);
    be('enterGame response incomplete · ' + tags.join(' · '));
  }
  return out;
}

/* r10 — dataDesc: isi balasan APA ADANYA (owner: "muncul isinya biar jelas
 * kosong ya kosong isi ya isi" + "tidak ada log yg disingkat"):
 *  - serverList → per server, SEMUA field-nya berurutan (bukan pilihan)
 *  - enterGame salah config → 'data: <JSON penuh>' + baris ERROR per field
 *    + baris bug (sisa kunci sudah ada di JSON penuh — tidak diduplikasi)
 *  - enterGame sehat → fakta per field + sisa kunci apa adanya */
var DKEYS = { serverList: 1, history: 1, todayLoginCount: 1, user: 1 };

function dataDesc(d, evLoc) {
  var out = [], i, k;
  if (d == null) return [{ loc: null, rest: 'data null' }];
  if (typeof d !== 'object') return [{ loc: null, rest: 'data ' + kvShort(d) }];

  if (Array.isArray(d.serverList)) {
    out.push({ loc: null, rest: 'serverList ' + d.serverList.length +
              (d.serverList.length === 1 ? ' server' : ' servers') });
    for (i = 0; i < d.serverList.length; i++) {
      var s2 = d.serverList[i] || {}, bits = [];
      if (s2.serverId != null) {
        GSVSID = '' + s2.serverId;
        GSVNAME = s2.name != null ? '' + s2.name : null;
      }
      /* '#1 Nama' satu bit — id dan nama rapat, sisa field berurutan */
      if (s2.name) bits.push((s2.serverId != null ? '#' + s2.serverId + ' ' : '') + maskTok('' + s2.name));
      else if (s2.serverId != null) bits.push('#' + s2.serverId);
      for (k in s2) {
        if (k === 'serverId' || k === 'name') continue;
        bits.push(k + ' ' + kvShort(s2[k]));
      }
      out.push({ loc: null, rest: bits.join(' · ') || '(empty server entry)' });
    }
  }
  if (d.history !== undefined) {
    out.push({ loc: null, rest: 'history ' + (Array.isArray(d.history) ? d.history.length : d.history) });
  }
  if (d.todayLoginCount !== undefined)
    out.push({ loc: null, rest: 'todayLoginCount ' + d.todayLoginCount });

  if (d.user && typeof d.user === 'object') {
    var errs = [];
    try { errs = fieldErrLines(d, evLoc); } catch (eFE) { errs = []; }
    if (errs.length) {
      var jf = null;
      try { jf = JSON.stringify(d); } catch (eJ2) { jf = null; }
      out.push({ loc: null, rest: 'data: ' + (jf != null ? jf : kvShort(d)) });
      out = out.concat(errs);
      out = out.concat(bugLine(d, evLoc, errs));
      return out;   /* sisa kunci sudah ada di JSON penuh — tidak duplikasi */
    }
    var u = d.user;
    out.push({ loc: null, rest: 'user — _id ' + kvShort(u._id) + ' · _nickName ' + kvShort(u._nickName) });
    if (d.serverId !== undefined) out.push({ loc: null, rest: 'serverId ' + kvShort(d.serverId) });
    if (d.heros && d.heros._heros) out.push({ loc: null, rest: 'heros ' + Object.keys(d.heros._heros).length });
    if (Array.isArray(d.backpack)) out.push({ loc: null, rest: 'backpack ' + d.backpack.length });
    if (d.currency !== undefined) out.push({ loc: null, rest: 'currency ' + kvShort(d.currency) });
    out.push({ loc: null, rest: '(' + Object.keys(d).length + ' data keys)' });
  }

  var rest = [];
  for (k in d) {
    if (!DKEYS[k]) rest.push({ loc: null, rest: k + ' ' + kvShort(d[k]) });
  }
  return out.concat(rest);
}

/* sioMsg — bedah isi message socket.io (bagian setelah '4' engine.io):
 * 0 connect · 1 disconnect · 2<id?>[json] event · 3<id?>[json] ack ·
 * 4 error · 5/6 binary. JSON gagal → tetap dinamai, payload mentah jalan
 * lewat rincian raw. Baris = { loc, rest, err, level } — locator = kosakata
 * game (nama event/type.action); ACK dikorelasikan dgn event yang menunggu. */
function sioMsg(rest, dir, key, e) {
  var flow = flowPfx(e);
  var t = '' + rest, m, id, ev, ack;
  if (t.charAt(0) === '0') return { name: null, lines: [{ loc: flow + '.socket', rest: ' ' + dir + ' connect — namespace ' + (t.slice(1) || '/') }] };
  if (t.charAt(0) === '1') return { name: null, lines: [{ loc: flow + '.socket', rest: ' ' + dir + ' disconnect — namespace ' + (t.slice(1) || '/') }] };
  if (t.charAt(0) === '4') return { name: null, level: 'ERROR', lines: [{ loc: flow + '.socket', rest: ' ' + dir + ' socket.io error — ' + (t.slice(1) || '(no message)'), level: 'ERROR' }] };
  if (t.charAt(0) === '5') return { name: null, lines: [{ loc: flow + '.socket', rest: ' ' + dir + ' binary event (socket.io 45)' }] };
  if (t.charAt(0) === '6') return { name: null, lines: [{ loc: flow + '.socket', rest: ' ' + dir + ' binary ack (socket.io 46)' }] };
  m = /^2(\d*)/.exec(t);
  if (m) {
    id = m[1] !== '' ? m[1] : null;
    /* r10.2 — payload yang tidak ter-parse (terpotong/bukan JSON) tampil
     * APA ADANYA — bukan label "unreadable": isinya yang bicara. */
    var evRaw = t.slice(1 + m[1].length);
    ev = parseSioJson(evRaw);
    var wire = ev && ev.length ? '' + ev[0] : (evRaw !== '' ? evRaw : '(no payload)');
    var name = evNameFull(ev);
    var body = '';
    if (ev && ev.length > 1) {
      var a = ev[1];
      if (wire === 'handler.process' && a && typeof a === 'object' && !Array.isArray(a)) {
        body = argsBody(a);
        /* fakta sesi: userId utk baris error _id (korelasi, bukan karangan) */
        if (a.userId != null) UIDFACT = '' + a.userId;
        else if (a.accountToken != null) UIDFACT = '' + a.accountToken;
      } else body = argsDesc(a);
    }
    if (id != null && dir === 'send' && ev && name) ackRemember(key, id, name);
    return { name: name,
             lines: [{ loc: flow + '.' + (name || 'socket'),
                       rest: ' ' + dir + ' event ' + (id != null ? '#' + id : '(no ack id)') +
                             ' ' + wire + (body ? ' · ' + body : '') }] };
  }
  m = /^3(\d*)/.exec(t);
  if (m) {
    id = m[1] !== '' ? m[1] : null;
    /* r10.2 — payload tidak ter-parse (terpotong) = tampil apa adanya,
     * payload kosong = '(empty)' — dua-duanya fakta isi, NOL teks meta. */
    var rawAck = t.slice(1 + m[1].length);
    ack = parseSioJson(rawAck);
    var prev = id != null ? ackLookup(key, id) : null;
    var o = ack ? (Array.isArray(ack) ? ack[0] : ack) : null;
    var loc3 = flow + '.' + (prev || 'socket');
    if (!o || typeof o !== 'object') {
      return { name: prev || null,
               lines: [{ loc: loc3, rest: ' ' + dir + ' ack ' + (id != null ? '#' + id : '') +
                         ' · payload ' + (rawAck !== '' ? rawAck : '(empty)') }] };
    }
    var bits = [];
    if (o.ret !== undefined) bits.push('ret ' + o.ret);
    for (var k2 in o) {
      if (k2 === 'ret' || k2 === 'data') continue;
      bits.push(k2 + ' ' + kvShort(o[k2]));
    }
    var head3 = ' ' + dir + ' ack ' + (id != null ? '#' + id : '') +
                (bits.length ? ' · ' + bits.join(' · ') : '');
    if (prev === 'verify' && o.ret === 0) head3 += ' · verify success';
    var out3 = [{ loc: loc3, rest: head3 }];
    if (o.data !== undefined) {
      var dv = o.data;
      if (typeof dv === 'string') { try { dv = JSON.parse(dv); } catch (e2) { /* string bukan JSON — tampil apa adanya */ } }
      out3 = out3.concat(dataDesc(dv, flow + '.' + (prev || 'data')));
    }
    return { name: prev || null, lines: out3 };
  }
  return null;
}

/* decodeFrame — satu packet engine.io → baris decode { loc, rest } —
 * locator + isi dari kosakata protokolnya, TANPA byte size (permintaan
 * owner). e dipakai utk OPENSID/flow. */
function decodeFrame(pkt, dir, key, e) {
  var flow = flowPfx(e), L = flow + '.socket';
  var t = '' + pkt, o, r;
  if (t.charAt(0) === '0' && t.charAt(1) === '{') {
    try {
      o = JSON.parse(t.slice(1));
      var sid = o.sid != null ? '' + o.sid : '?';
      if (e && sid !== '?') OPENSID[bagOf(e)] = sid;
      var ups = (o.upgrades && o.upgrades.length) ? o.upgrades.join('+') : '—';
      var pi = o.pingInterval != null ? Math.round(o.pingInterval / 1000) + ' s' : '—';
      var pt = o.pingTimeout != null ? Math.round(o.pingTimeout / 1000) + ' s' : '—';
      return { name: null, lines: [{ loc: L, rest: ' ' + dir + ' open — sid ' + sid +
        ' · upgrade ' + ups + ' · ping ' + pi + ' · timeout ' + pt }] };
    } catch (err) { return { name: null, lines: [{ loc: L, rest: ' ' + dir + ' open — json unreadable' }] }; }
  }
  if (t === '1') return { name: null, lines: [{ loc: L, rest: ' ' + dir + ' close' }] };
  if (t.charAt(0) === '1') return { name: null, lines: [{ loc: L, rest: ' ' + dir + ' close — payload ' + kvShort(t.slice(1)) }] };
  if (t === '2probe') return { name: null, lines: [{ loc: L, rest: ' ' + dir + ' ping (probe upgrade)' }] };
  if (t === '2')      return { name: null, lines: [{ loc: L, rest: ' ' + dir + ' ping (heartbeat)' }] };
  if (t === '3probe') return { name: null, lines: [{ loc: L, rest: ' ' + dir + ' pong (probe upgrade)' }] };
  if (t === '3')      return { name: null, lines: [{ loc: L, rest: ' ' + dir + ' pong (heartbeat)' }] };
  /* r10.7 — noop engine.io '6' (pasca-upgrade) benar nama-nya — dulu jatuh
   * ke 'unknown frame "6"'. Frame '46…' tetap binary ack socket.io. */
  if (t === '6') return { name: null, lines: [{ loc: L, rest: ' ' + dir + ' noop (engine.io 6 — keepalive pasca-upgrade)' }] };
  if (t.charAt(0) === '5') return { name: null, lines: [{ loc: L, rest: ' ' + dir + ' upgrade — websocket UP' }] };
  if (t.charAt(0) === '4') {
    r = sioMsg(t.slice(1), dir, key, e);
    if (r) return r;
  }
  return { name: null, lines: [{ loc: L, rest: ' ' + dir + ' unknown frame "' +
    t + '" — not in ' + EIO_KINDS }] };
}

/* decodeSubLine — baris sub logger: 'recv 96:0{…}' / 'send 122:420[…]'.
 * Polling = badan ber-prefix panjang (frame terpotong pun di-decode dari
 * isi yang ada — r10.2); WS = frame langsung. Kembalikan array baris
 * { loc, rest, err, level }, atau null bila bukan frame kawat. */
function decodeSubLine(sv, e) {
  var m = /^(send|recv) ([\s\S]+)$/.exec('' + sv);
  if (!m) return null;
  var dir = m[1], body = m[2];
  var key = ackKey(e);
  var frames = parseLenPrefixedLenient(body), out = [], i;
  if (frames) {
    for (i = 0; i < frames.length; i++) {
      out = out.concat(decodeFrame(frames[i].pkt, dir, key, e).lines);
    }
    return out;
  }
  return decodeFrame(body, dir, key, e).lines;
}

/* decodeWsMsg — msg WS dari logger: 'WS · send (63 B) 422[…] · recv (1758 B) 431[…]'
 * → baris decode per frame (locator + isi). Bukan bentuk itu → null. */
function decodeWsMsg(msg, e) {
  var s = '' + (msg || '');
  var t = s.replace(/^WS[ \u00B7]*/, '');
  var re = /(send|recv) \((\d+) B\) /g, m, marks = [];
  while ((m = re.exec(t))) {
    marks.push({ dir: m[1], at: m.index, end: m.index + m[0].length });
  }
  if (!marks.length) return null;
  var key = ackKey(e), out = [], i;
  for (i = 0; i < marks.length; i++) {
    var upto = i + 1 < marks.length ? marks[i + 1].at : t.length;
    var body = t.substring(marks[i].end, upto).replace(/[ \u00B7]+$/, '');
    out = out.concat(decodeFrame(body, marks[i].dir, key, e).lines);
  }
  return out;
}

/* framesOf — SEMUA frame ter-decode satu entri (cache per seq; decode juga
 * mengisi fakta sesi: OPENSID/ACKMAP/GSVSID/GSVNAME/UIDFACT/TPLSEEN).
 * r10.7 — polling GET/POST yang sub-nya kosong kini di-decode JUGA dari
 * request/response preview (body len-prefixed) — ack GetServerList lewat
 * polling selalu mengisi GSVSID/GSVNAME/UIDFACT; baris error enterGame
 * menyebut 'GetServerList had serverId=…', bukan 'not seen' yang salah. */
var FRM = {};
/* mergeUnique — gabung baris decode, yang persis sama (loc+rest) dilewati:
 * sub dan preview bisa memuat frame yang sama — jangan dicetak dua kali. */
function mergeUnique(dst, add) {
  var seen = {}, i;
  for (i = 0; i < dst.length; i++) seen[(dst[i].loc || '') + '\u0001' + dst[i].rest] = 1;
  for (i = 0; i < add.length; i++) {
    var k = (add[i].loc || '') + '\u0001' + add[i].rest;
    if (!seen[k]) { seen[k] = 1; dst.push(add[i]); }
  }
  return dst;
}
function framesOf(e) {
  var sk = '' + e.seq;
  if (FRM[sk] !== undefined) return FRM[sk];
  var fr = null;
  try {
    if ((e.kind || '') === 'WS') {
      fr = e.msg ? decodeWsMsg(e.msg, e) : null;
    } else if (isSockio(e)) {
      fr = [];
      if (e.sub && e.sub.length) {
        for (var i = 0; i < e.sub.length; i++) {
          var f = decodeSubLine(e.sub[i], e);
          if (f) fr = fr.concat(f);
        }
      }
      /* r10.7 — fallback preview: body transport len-prefixed di
       * reqPreview/respPreview di-decode apa adanya. Body BUKAN len-
       * prefixed (mis. 'ok') dilewati — bukan frame, tidak dikarang. */
      var pv = [];
      if (e.reqPreview) pv.push(['send', '' + e.reqPreview]);
      if (e.respPreview) pv.push(['recv', '' + e.respPreview]);
      var added = [];
      for (var j = 0; j < pv.length; j++) {
        var body = pv[j][1].replace(/^(send|recv) /, '');
        var frames = parseLenPrefixedLenient(body);
        if (!frames) continue;
        for (var k = 0; k < frames.length; k++) {
          added = added.concat(decodeFrame(frames[k].pkt, pv[j][0], ackKey(e), e).lines);
        }
      }
      if (added.length) fr = mergeUnique(fr, added);
      if (!fr.length) fr = null;
    }
  } catch (errF) { fr = null; }
  FRM[sk] = fr;
  return fr;
}

/* catatan no-ack dari logger — dijawab appendNoAck() di baris utama (r10);
 * raw extra tetap di rincian. */
var NOACK = /^EVENT \(no ack\): (\S+) \| ([\s\S]*)$/;

function iconOf(e) { return e.icon ? e.icon : emojiOf(e); }

function itemOf(e) {
  var cls = classify(e);
  var err = cls === 'ERROR';
  var warn = cls === 'WARN';
  var icon = iconOf(e);
  var dim = !cls && (icon === '\uD83D\uDCA4' || icon === '\uD83E\uDDE0'); // 💤 🧠
  if (warn) dim = false;
  return {
    seq: e.seq, time: hhmmssms(e), icon: icon,
    cls: cls || null, label: cls || 'INFO',   /* r10: LEVEL DI SETIAP baris */
    err: err, warn: warn, dim: dim,
    lines: dedupeLines(mainLinesOf(e)), ep: err ? errParts(e) : null
  };
}

/* kepala baris = HH:MM:SS.mmm ikon LEVEL — r10 (## 96.1 lanjut: bagian tetap
 * tidak dirender; locator + isi menyusun di mainLinesOf) */
function lineHead(it) { return it.time + ' ' + it.icon + ' ' + it.label + ' '; }

/* chip LEVEL inline (INFO / WARN / ERROR) — r10: DI SETIAP baris,
 * label dari fakta baris itu sendiri (owner: "error ya error bug ya bug") */
function labelText(it) {
  var k = it.warn ? 'w' : (it.cls === 'ERROR' ? 'e' : 'i');
  return '<span class="lb lb-' + k + '">' + esc(it.label) + '</span> ';
}

/* TEKS SALIN per entri — SATU MESIN dengan yang tampil: baris utama
 * (locator + isi, atau bedahan error eruda) + SEMUA rincian (raw/request/
 * response/extra/error/stack) ikut disalin, urutan sama dengan tampilan. */
function itemLines(e) {
  var it = itemOf(e), out = [], i;
  var head = lineHead(it);
  var L = it.lines;

  if (it.ep && (it.ep.hd || it.ep.frames.length)) {
    var ep = it.ep;
    var loc0 = L[0] && L[0].loc ? L[0].loc + ' — ' : '';
    if (ep.ctx.length) {
      for (i = 0; i < ep.ctx.length; i++)
        out.push((i === 0 ? head + loc0 : '  ') + ep.ctx[i]);
    } else {
      out.push(head + (L[0] ? fullLine(L[0]) : ''));
    }
    if (ep.hd) out.push('  ' + ep.hd);
    for (i = 0; i < ep.frames.length; i++) out.push('  ' + ep.frames[i]);
    for (i = 0; i < ep.tail.length; i++) out.push('  ' + ep.tail[i]);
  } else {
    out.push(head + fullLine(L[0]));
    for (i = 1; i < L.length; i++) out.push('  ' + fullLine(L[i]));
  }

  var ds = detailsOf(e);
  for (i = 0; i < ds.length; i++) out.push('  ' + ds[i]);
  return out;
}

/* HTML tampil per entri. Setiap baris: locator disorot <span class=loc>;
 * baris ERROR (field/bag) = MERAH — salah config/bug harus lompat ke mata.
 * Entri error [ERR]: konteks → headline merah tebal → STACK PENUH per frame
 * (langsung terbuka, lokasi file:baris disorot) → sisa pesan.
 * Rincian dirender detailHtml() tepat di bawah kartu — SELALU TERBUKA. */
function lineInnerHtml(o) {
  if (o.loc) return '<span class=loc>' + hlEsc(esc(o.loc)) + '</span>' + hlEsc(esc(o.rest));
  return hlEsc(esc(o.rest));
}

function itemHtml(it) {
  var head = '<span class=tm>' + hlEsc(esc(it.time)) + '</span> ' +
             '<span class=em>' + it.icon + '</span> ' + labelText(it);
  var L = it.lines;

  if (it.ep && (it.ep.hd || it.ep.frames.length)) {
    var ep = it.ep;
    var loc0 = L[0] && L[0].loc ? '<span class=loc>' + hlEsc(esc(L[0].loc)) + '</span> — ' : '';
    var h = '<div class="ev r">' + head + '<span class=er-ct>' +
            (ep.ctx.length ? loc0 + hlEsc(esc(ep.ctx[0]))
                           : hlEsc(esc(L[0] ? L[0].rest : ''))) + '</span>';
    for (var c = 1; c < ep.ctx.length; c++) h += '<div class=er-ct>' + hlEsc(esc(ep.ctx[c])) + '</div>';
    if (ep.hd) h += '<span class=er-hd>' + hlEsc(esc(ep.hd)) + '</span>';
    for (var i = 0; i < ep.frames.length; i++) h += frameHtml(ep.frames[i]);
    for (var k = 0; k < ep.tail.length; k++) h += '<div class=er-ms>' + hlEsc(esc(ep.tail[k])) + '</div>';
    return h;
  }

  var rc = it.warn ? ' y' : '';
  var h2 = '<div class="ev' + rc + '">' + head + lineInnerHtml(L[0]);
  for (var j = 1; j < L.length; j++) {
    h2 += L[j].err
      ? '<div class="sub err">' + lineInnerHtml(L[j]) + '</div>'
      : '<div class=sub>' + lineInnerHtml(L[j]) + '</div>';
  }
  return h2;
}

/* rincian otomatis (tanpa klik) di bawah baris — SEMUA field yang ada */
function detailHtml(seq) {
  var e = ENT[seq]; if (!e) return '';
  var ds = detailsOf(e); if (!ds.length) return '';
  var w = '<div class=dtl>';
  for (var i = 0; i < ds.length; i++) {
    /* baris error di rincian juga merah — 'error: …' (field logger) dan
     * 'ERROR …' (locator r10) dua-duanya */
    w += /^(error|ERROR)[: ]/.test(ds[i])
      ? '<div class="dl err">' + hlEsc(esc(ds[i])) + '</div>'
      : '<div class=dl>' + hlEsc(esc(ds[i])) + '</div>';
  }
  return w + '</div>';
}

/* tombol aksi per baris: SALIN saja (r10.4 — tombol {} inspektur DIHAPUS;
 * field NDJSON sudah tampil penuh di rincian, tidak ada di balik klik) */
function rowToolsHtml(seq) {
  return '<span class="rt">' +
    '<button type=button class=rtb data-act=copyrow data-seq=' + seq +
    ' title="Salin baris ini (utuh — rincian ikut)">' + ic('copy') + '</button>' +
    '</span>';
}

/* ======================================================================
 * 8. INSPEKTUR JSON DIHAPUS TOTAL (r10.4 — koreksi owner: "di klik muncul
 *    keterangan.. itu bikin mata sepet!!") — field NDJSON SUDAH tampil
 *    penuh di rincian tiap baris (detailsOf, r10.3), tidak ada lagi nilai
 *    yang tersimpan di balik klik. Salin = satu-satunya jalan ambil nilai
 *    mentah (format salin = format render, satu mesin).
 * ==================================================================== */

/* ======================================================================
 * 9. BUFFER + ALIRAN (append, trim, filter) + FAKTA HIDUP BANNER/FOOTER
 * ==================================================================== */

var ENT = {};        // seq → entri asli (untuk filter/detail/inspektur/salin)
var COPYL = {};      // seq → baris salin (cache mesin render satu)
var MAXC = 3000;     // batas baris DOM — yang terbuang arsipnya tetap di disk
var LASTSUM = '';
var lastDrop = -1, lastGap = false;

/* fakta hidup (semua dari entri nyata, bukan karangan): */
var LASTRECV = 0;    // epoch ms kapan terakhir menerima ≥1 entri (jam diam)
var LASTPORT = {};   // bagian → { ms, label, seq } kapan server itu terakhir bicara
var SIDS = '';       // sid socket login run terkini (dari entri nyata)
var FLASH_UNTIL = 0; // pesan kilat di footer dilindungi sampai detik ini

function copyLines(e) {
  if (hidden(e)) return [];          // entri luar alur — stream+copy disembunyikan, arsip disk utuh
  if (COPYL[e.seq]) return COPYL[e.seq];
  var ls = itemLines(e);
  COPYL[e.seq] = ls;
  return ls;
}

function emitItem(it) {
  var tb = $('tb');
  var div = document.createElement('div');
  div.className = 'ln' + (it.err ? ' r' : '') +
                  (it.warn ? ' y' : '') + (it.dim ? ' dim' : '');
  div.setAttribute('data-seq', it.seq);
  div.innerHTML = itemHtml(it) + detailHtml(it.seq) + rowToolsHtml(it.seq);
  tb.appendChild(div);
}

function append(list) {
  var sc = $('stream');
  var pin = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 60;

  var now = Date.now();

  for (var i = 0; i < list.length; i++) {
    var e = list[i];
    if (hidden(e)) continue;          /* entri luar alur tidak dirender; NDJSON disk tetap utuh */
    ENT[e.seq] = e;
    preTrack(e);                      /* v4 — enterGame template → WS close tracking */

    /* fakta hidup: kapan entri ini diterima, per bagian; sid terkini */
    var bag = bagOf(e);
    var rec = LASTPORT[bag];
    if (!rec || e.seq > rec.seq) LASTPORT[bag] = { ms: now, label: hhmmss(e), seq: e.seq };
    var sd = sidOf(e);
    if (sd) SIDS = sd;

    pushEntry(e, function (it) {
      emitItem(it);
      LASTSUM = lineHead(it) + fullLine(it.lines[0]);
    });
  }

  if (list.length) LASTRECV = now;   // jam diam mulai dihitung ulang

  /* buang baris tertua di DOM + sampah datanya (arsip disk tetap utuh) */
  var tb = $('tb'), rs = tb.children, over = rs.length - MAXC;
  for (var j2 = 0; j2 < over; j2++) {
    var seq = rs[0].getAttribute('data-seq');
    delete ENT[seq]; delete COPYL[seq];
    tb.removeChild(rs[0]);
  }

  applyFilter();
  paintCounts();
  paintSilence();
  /* pesan kilat (salin/bersih/unduh) dilindungi — jangan ditimpa saat poll baru masuk */
  if (LASTSUM && Date.now() >= FLASH_UNTIL) $('sum').innerHTML = '<b>terakhir:</b> ' + esc(LASTSUM);
  var lastSeq = list.length ? list[list.length - 1].seq : S.since;
  $('meta').textContent = tb.children.length + ' baris · ' + CTERR + ' error · seq ' + (lastSeq || '—');
  if (pin) sc.scrollTop = sc.scrollHeight;
}

function pushEntry(e, emit) {
  var it = itemOf(e);
  COPYL[e.seq] = itemLines(e);
  emit(it);
}

/* ======================================================================
 * 10. FAKTA HIDUP: FOOTER (jam diam) + NOTIS DIAM SERVER (r7) — keluhan
 *     owner "loading lama sementara log cuma diam" → diam harus TERLIHAT,
 *     sebagai fakta ukur dari entri nyata, NOL baris karangan.
 *     (r10.5: paintBanner + slot bl- dan bsid DIHAPUS — banner dua baris;
 *     kapan-terakhir-bicara per server tetap terlihat di STATUS LISTENER
 *     /stats dan notis diam server di bawah.)
 * ==================================================================== */

function paintSilence() {
  var el = $('sil');
  if (!el) return;
  if (!LASTRECV) { el.textContent = 'entri terakhir —'; el.className = ''; return; }
  var s = Math.max(0, Math.round((Date.now() - LASTRECV) / 1000));
  el.textContent = 'entri terakhir ' + s + ' s lalu';
  el.className = s <= 5 ? '' : s <= 20 ? 'w' : 's';
}

/* r7 — NOTIS DIAM SERVER: satu server tadi bicara lalu DIAM > QUIET_MS
 * sementara server lain masih aktif bicara (game sedang jalan) → notis
 * SEKALI per kejadian; pulih bicara lagi → reset. Kalau SEMUA server diam
 * bareng = game idle — bukan anomali per-server, tidak dibunyikan.
 * Ini fakta umur entri nyata — bukan polling luar alur, bukan karangan. */
var QUIET = {};            // bagian → true (notis keluar, belum pulih)
var QUIET_MS = 30000;      // ambang diam 30 s
var QUIET_FRESH = 12000;   // "masih aktif" = server lain bicara ≤12 s lalu

function checkQuiet() {
  if (!S.auto || OFF) return;
  if (!LASTRECV) return;
  var now = Date.now();

  /* game hidup? minimal satu server bicara ≤ QUIET_FRESH lalu */
  var otherFresh = false;
  for (var b in LASTPORT) {
    if (now - LASTPORT[b].ms <= QUIET_FRESH) { otherFresh = true; break; }
  }
  if (!otherFresh) return;

  for (var i = 0; i < CHIP_ORDER.length; i++) {
    var bag = CHIP_ORDER[i];
    var rec = LASTPORT[bag];
    if (!rec) continue;
    var age = now - rec.ms;
    if (age > QUIET_MS && !QUIET[bag]) {
      QUIET[bag] = true;
      note('nt-w', 'octagon',
        bag + ' DIAM ' + Math.round(age / 1000) + ' s (terakhir bicara ' + rec.label +
        ') sementara server lain masih bicara — loading menggantung di server itu terlihat di sini, bukan log diam');
    } else if (age <= QUIET_FRESH && QUIET[bag]) {
      QUIET[bag] = false;   /* pulih — ambang siap dipakai lagi */
    }
  }
}

/* ======================================================================
 * 11. FILTER: cari + error — dan HITUNGAN PER SERVER DI BANNER (r10.4 —
 *     tab/chip DIHAPUS; hitungan ditulis di baris banner server-nya)
 * ==================================================================== */

/* sar pencarian: SEMUA kolom teks entri, termasuk sub[] dan sid */
function haystack(e) {
  var t = ((e.msg || '') + ' ' + (e.bagian || '') + ' ' + (e.kind || '') + ' ' +
           (e.method || '') + ' ' + (e.path || '') + ' ' + (e.reqPreview || '') + ' ' +
           (e.respPreview || '') + ' ' + (e.extra || '') + ' ' + (e.error || '') + ' ' +
           (e.stack || '') + ' ' + (e.sid || '') + ' ' + (e.icon || '') + ' ' +
           (e.sub && e.sub.length ? e.sub.join(' ') : ''));
  return t.toLowerCase();
}

function pass(e) {
  if (S.err && !isBad(e)) return false;
  if (S.q && haystack(e).indexOf(S.q) < 0) return false;
  return true;
}

function applyFilter() {
  var rs = $('tb').children;
  for (var i = 0; i < rs.length; i++) {
    var e = ENT[rs[i].getAttribute('data-seq')];
    rs[i].style.display = (e && !pass(e)) ? 'none' : '';
  }
}

/* re-render isi baris yang SUDAH tampil — dipanggil saat kata cari berubah,
 * supaya sorotan <mark> menjangkau baris lama juga (baris baru otomatis
 * tersorot saat dirender). */
var RERENDER_T = null;
function rerenderAll() {
  var tb = $('tb'), rs = tb.children;
  for (var i = 0; i < rs.length; i++) {
    var div = rs[i], seq = div.getAttribute('data-seq');
    if (!ENT[seq]) continue;
    var it = itemOf(ENT[seq]);
    div.innerHTML = itemHtml(it) + detailHtml(seq) + rowToolsHtml(seq);
  }
  applyFilter();
}
function scheduleRerender() {
  if (RERENDER_T) clearTimeout(RERENDER_T);
  RERENDER_T = setTimeout(function () { RERENDER_T = null; rerenderAll(); }, 120);
}

/* hitungan ERROR untuk footer #meta (r10.5 — loop bc- per server DIHAPUS
 * bareng baris banner; total error tetap terlihat di footer tanpa tab) */
var CTERR = 0;
function paintCounts() {
  var c = { __err: 0 };
  for (var seq in ENT) {
    var e = ENT[seq];
    if (!e) continue;
    var b = bagOf(e);
    c[b] = (c[b] || 0) + 1;
    if (isBad(e)) c.__err++;
  }
  CTERR = c.__err || 0;
}

function syncErrToggle() {
  $('errf').classList.toggle('erron', S.err);
  $('errf').setAttribute('aria-pressed', S.err ? 'true' : 'false');
}

/* ======================================================================
 * 12. NOTIS + STATUS KONEKSI
 * ==================================================================== */

function note(cls, icon, txt) {
  var d = document.createElement('div');
  d.className = 'nt ' + cls;
  d.innerHTML = ic(icon) + '<span> ' + esc(txt) + '</span>';
  $('notices').appendChild(d);
  /* maksimal 3 notis — yang lama digeser (bukan diam-DIAM dibuang tanpa jejak) */
  var ns = $('notices').children;
  while (ns.length > 3) $('notices').removeChild(ns[0]);
}

function flashSum(msg) {
  FLASH_UNTIL = Date.now() + 4000;
  $('sum').innerHTML = '<b>' + esc(msg) + '</b>';
  setTimeout(function () {
    if (Date.now() >= FLASH_UNTIL && LASTSUM) $('sum').innerHTML = '<b>terakhir:</b> ' + esc(LASTSUM);
  }, 4000);
}

/* titik status: hijau = poll hidup · kuning = menunggu/ulang · merah = putus ·
 * abu = jeda */
function setDot(state, title) {
  var d = $('dot');
  d.className = '';
  if (state) d.classList.add(state);
  d.title = title;
}

/* ======================================================================
 * 13. SALIN (massal + per baris) — fallback untuk WebView tanpa clipboard
 * ==================================================================== */

function fallbackCopy(txt, done) {
  var ta = document.createElement('textarea');
  ta.value = txt;
  ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.focus(); ta.select();
  try {
    if (document.execCommand('copy')) done();
    else flashSum('gagal salin — pakai tombol unduh arsip');
  } catch (e) { flashSum('gagal salin — pakai tombol unduh arsip'); }
  document.body.removeChild(ta);
}

function copyText(txt, okMsg) {
  var done = function () { flashSum(okMsg); };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(done, function () { fallbackCopy(txt, done); });
  } else fallbackCopy(txt, done);
}

function doCopy() {
  var rows = $('tb').children, out = [], n = 0;
  for (var i = 0; i < rows.length; i++) {
    var e = ENT[rows[i].getAttribute('data-seq')];
    if (e && pass(e)) {
      var ls = copyLines(e);
      for (var j = 0; j < ls.length; j++) out.push(ls[j]);
      n++;
    }
  }
  if (!out.length) { flashSum('kosong — tidak ada baris yang lolos filter'); return; }
  copyText(out.join('\n'), 'tersalin ' + n + ' baris (utuh, rincian ikut) — tempel ke chat dev');
}

function doCopyRow(seq) {
  var e = ENT[seq];
  if (!e) { flashSum('baris tidak ada lagi di tampilan'); return; }
  var ls = copyLines(e);
  if (!ls || !ls.length) { flashSum('baris kosong'); return; }
  copyText(ls.join('\n'), 'tersalin 1 baris (utuh) — tempel ke chat dev');
}

/* ======================================================================
 * 14. STATUS LISTENER SELALU TERBUKA (r10.4 — pengganti drawer klik):
 *     /stats + /health + daftar arsip /download — render GENERIK apa
 *     adanya (bentuk JSON listener tidak diasumsikan; tidak ada field
 *     karangan), dirender ke #live di bawah banner, auto-refresh 5 dtk,
 *     NOL klik, NOL hidden — semuanya terbaca langsung di halaman.
 * ==================================================================== */

/* apa pun bentuk JSON-nya: objek → baris kunci:nilai bersarang berindentasi,
 * array → daftar, nilai panjang → patah baris */
function prettyKV(v, indent, out) {
  indent = indent || '';
  if (v === null || v === undefined) { out.push(indent + '—'); return; }
  if (Array.isArray(v)) {
    if (!v.length) { out.push(indent + '(kosong)'); return; }
    for (var i = 0; i < v.length; i++) {
      if (v[i] && typeof v[i] === 'object') {
        out.push(indent + '[' + i + ']');
        prettyKV(v[i], indent + '  ', out);
      } else out.push(indent + '[' + i + '] ' + v[i]);
    }
    return;
  }
  if (typeof v === 'object') {
    var keys = Object.keys(v);
    if (!keys.length) { out.push(indent + '(kosong)'); return; }
    for (var k = 0; k < keys.length; k++) {
      var key = keys[k], val = v[key];
      if (val && typeof val === 'object') {
        out.push(indent + key + ':');
        prettyKV(val, indent + '  ', out);
      } else {
        var s = '' + val;
        if (s.length > 400) s = s.slice(0, 400) + '…(' + s.length + ' karakter)';
        out.push(indent + key + ': ' + s);
      }
    }
    return;
  }
  out.push(indent + v);
}

function renderSection(title, obj) {
  var out = [title];
  prettyKV(obj, '  ', out);
  /* arsip bisa membengkak — daftar tetap terbuka, sisa diringkas SATU
   * baris fakta (bukan tombol buka-tutup — tidak ada yang disembunyikan
   * di balik klik; endpoint /download tetap menyediakan daftar penuh) */
  if (out.length > 32) {
    var rest = out.length - 31;
    out = out.slice(0, 31);
    out.push('… +' + rest + ' baris lagi (daftar penuh: endpoint /download · arsip disk tetap utuh)');
  }
  return '<pre class=stsec>' + esc(out.join('\n')) + '</pre>';
}

var LIVE_PEND = false;   /* anti tumpang — satu refresh live pada satu waktu */

function liveStatus() {
  if (LIVE_PEND || OFF) return;
  var body = $('livebody');
  if (!body) return;
  LIVE_PEND = true;
  var parts = {}, pend = 3;

  function done() {
    if (--pend > 0) { LIVE_PEND = false; return; }
    var html = '';
    if (parts.stats !== undefined) html += renderSection('/stats', parts.stats);
    if (parts.health !== undefined) html += renderSection('/health', parts.health);
    if (parts.dl !== undefined) html += renderSection('/download — daftar arsip logs/*.json', parts.dl);
    html += '<div class=stnote>render apa adanya — bentuk JSON listener tidak diubah, tidak ditebak · auto-refresh 5 dtk · SELALU TERBUKA (r10.4 — tidak ada lagi drawer klik)</div>';
    body.innerHTML = html || '(kosong)';
    LIVE_PEND = false;
  }

  function grab(url, key) {
    return fetch(url).then(function (r) { return r.json(); })
      .then(function (j) { parts[key] = j; })
      .catch(function () { parts[key] = { error: 'endpoint tidak merespons' }; })
      .then(done);
  }
  grab('/stats', 'stats');
  grab('/health', 'health');
  grab('/download', 'dl');
}

/* ======================================================================
 * 15. POLLING — incremental since, backoff, gap/dropped, titik status
 * ==================================================================== */

var failN = 0;          // kegagalan beruntun (backoff)
var OFF = false;        // sedang putus?

function url() { return '/logs?mode=all&limit=1000&since=' + S.since; }

function pollLoop() {
  if (!S.auto) { setTimeout(pollLoop, 500); return; }
  if (document.hidden) { setTimeout(pollLoop, 1500); return; } // hemat baterai

  var t0 = Date.now();
  fetch(url())
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function (j) {
      if (OFF) { OFF = false; note('nt-g', 'flame', 'koneksi pulih — log mengalir lagi'); }
      failN = 0;
      setDot('ok', 'poll hidup — balasan ' + (Date.now() - t0) + ' ms');

      /* entri baru → render; SEQ maju walau kosong (incremental ketat) */
      if (j.entries && j.entries.length) {
        append(j.entries);
        S.since = j.seqNewest;
      } else if (j.seqNewest !== undefined && j.seqNewest > S.since) {
        S.since = j.seqNewest;
      }

      /* gap: sebagian entri tak muat di memori listener — arsip disk tetap utuh */
      var gap = !!j.gap && !!(j.entries && j.entries.length);
      if (gap && !lastGap) note('nt-w', 'octagon',
        'GAP: sebagian entri tidak muat di memori listener — arsip disk tetap utuh');
      lastGap = gap;

      /* buffer penuh: entri terbuang dari memori — notis sekali per angka baru */
      var tot = (j.droppedGlobal || 0) + (j.droppedPort || 0);
      if (tot > 0 && tot !== lastDrop) {
        lastDrop = tot;
        note('nt-e', 'octagon',
          'buffer listener penuh: ' + tot + ' entri terbuang dari memori — arsip disk tetap utuh');
      }

      setTimeout(pollLoop, 1200);
    })
    .catch(function () {
      failN++;
      if (!OFF && failN >= 2) {
        OFF = true;
        note('nt-e', 'octagon', 'koneksi ke listener (' + location.port +
          ') terputus — menunggu, arsip disk tetap terekam');
      }
      setDot('bad', 'poll gagal ×' + failN + ' — mencoba lagi');
      /* backoff: 3 → 5 → 8 dtk (dituding ala failN) */
      var wait = failN >= 4 ? 8000 : failN === 3 ? 5000 : 3000;
      setTimeout(pollLoop, wait);
    });
}

/* ======================================================================
 * 16. EVENT TOOLBAR + BARIS (delegasi)
 * ==================================================================== */

function wireToolbar() {
  var q = $('q');
  q.value = S.q; // pulihkan pencarian tersimpan
  q.oninput = function () {
    S.q = q.value.toLowerCase();
    $('qclr').style.display = q.value ? '' : 'none';
    saveS(); applyFilter(); scheduleRerender();
  };
  $('qclr').style.display = S.q ? '' : 'none';
  $('qclr').onclick = function () {
    q.value = ''; S.q = ''; saveS(); applyFilter(); rerenderAll();
    $('qclr').style.display = 'none'; q.focus();
  };

  $('errf').onclick = function () {
    S.err = !S.err; syncErrToggle(); saveS(); applyFilter();
    flashSum(S.err ? 'filter ERROR aktif — tampil ERROR / WARN saja'
                   : 'filter ERROR mati — tampil semua');
  };

  $('copy').onclick = doCopy;

  $('pause').onclick = function () {
    S.auto = !S.auto;
    $('pause').innerHTML = ic(S.auto ? 'pause' : 'play');
    $('pause').setAttribute('aria-pressed', S.auto ? 'false' : 'true');
    $('cursor').style.display = S.auto ? 'inline-block' : 'none';
    $('pausemark').textContent = S.auto ? '' : 'jeda — pembaruan otomatis berhenti';
    setDot(S.auto ? 'ok' : 'idle', S.auto ? 'poll hidup' : 'poll dijeda');
    flashSum(S.auto ? 'pembaruan otomatis lanjut' : 'jeda — baris baru tidak ditarik');
  };

  /* r10.4: tombol statbtn (drawer klik) DIHAPUS — status selalu terbuka */
  $('clearbtn').onclick = function () {
    var tb = $('tb'), n = tb.children.length;
    while (tb.firstChild) tb.removeChild(tb.firstChild);
    ENT = {}; COPYL = {}; CLSO = {}; TG = false; ACKMAP = {}; OPENSID = {}; FRM = {};
    GSVSID = null; GSVNAME = null; UIDFACT = null; TPLSEEN = { hash: null, uid: null };
    LASTPORT = {}; SIDS = ''; LASTRECV = 0; QUIET = {};
    paintCounts(); paintSilence();
    $('meta').textContent = '0 baris · 0 error';
    flashSum('tampilan dibersihkan (' + n + ' baris) — arsip device tetap utuh');
  };
  $('dlbtn').onclick = function () {
    flashSum('mengunduh arsip terbaru…');
    location.href = '/download?latest=1';
  };
  $('wrapbtn').onclick = function () {
    S.wrap = !S.wrap;
    document.body.classList.toggle('nowrap', !S.wrap);
    $('wrapbtn').setAttribute('aria-pressed', S.wrap ? 'true' : 'false');
    saveS();
    flashSum(S.wrap ? 'wrap panjang: menyala' : 'wrap panjang: mati (scroll samping)');
  };
  $('fsbtn').onclick = function () {
    S.fs = (S.fs + 1) % 3;
    applyFs();
    saveS();
    flashSum('ukuran huruf: ' + ['kecil', 'sedang', 'besar'][S.fs]);
  };
}

function applyFs() {
  document.body.classList.remove('fs0', 'fs1', 'fs2');
  document.body.classList.add('fs' + S.fs);
}

function wireStream() {
  /* delegasi klik di aliran: TOMBOL SALIN SAJA (r10.4 — klik baris tidak
   * lagi membuka apa pun; semua keterangan sudah tercetak di barisnya) */
  $('tb').addEventListener('click', function (ev) {
    var btn = ev.target.closest ? ev.target.closest('.rtb') : null;
    if (btn && btn.getAttribute('data-act') === 'copyrow') {
      ev.stopPropagation();
      doCopyRow(btn.getAttribute('data-seq'));
    }
  });
}

/* ======================================================================
 * 17. INIT
 * ==================================================================== */

function init() {
  loadS();
  document.title = 'DB LOCAL SERVER :' + location.port;
  /* banner baris pertama = identitas listener — fakta port nyata (4000, atau
   * 4001 bila fallback), sama konvensi v4 "#LOGGER 4000 : UP" */
  var b1 = $('b1');
  /* r10.2 — banner menyebut versi monitor yang SEDANG JALAN: satu lihat,
   * ketahuan file mana yang aktif (tidak bisa tertukar lagi). r10.3 — judul
   * dibuat BESAR terang di CSS (owner: "judul banner yg jelas!!"). */
  if (b1) b1.textContent = '#LOGGER ' + location.port + ' : UP · MONITOR 1.0.0 r11';

  /* r10.7 — BUKTI SET FILE PER FILE tetap ada tapi SATU BARIS PENDEK (#setok):
   *   index.html  : data-monitorver === 'r11'
   *   monitor.js  : file ini sendiri (yang jalan sekarang)
   *   monitor.css : probe .vprobe letter-spacing 10px (css lama = 'normal')
   * Set utuh = hijau "SET FILE r11 OK"; campuran = MERAH menyebut file
   * yang bukan r11. Teks panjang dilarang — banner bukan tempat essay. */
  var VER = 'r11', mix = [];
  var htmlV = document.documentElement.getAttribute('data-monitorver');
  if (htmlV !== VER) mix.push('index.html (' + (htmlV || 'tanpa tanda') + ')');
  var probe = $('cssprobe');
  var cssOk = false;
  if (probe) {
    cssOk = (getComputedStyle(probe).letterSpacing === '10px');
    if (!cssOk) mix.push('monitor.css (lama/ter-cache)');
  } else {
    mix.push('index.html (tanpa probe css)');
  }
  var setok = $('setok');
  if (mix.length) {
    if (setok) {
      setok.textContent = 'SET FILE CAMPURAN — bukan r11 utuh: ' + mix.join(' · ') + ' — timpa 3 file satu set lalu reload';
      setok.className = 'setbad';
    }
    note('nt-e', 'octagon',
      'SET FILE CAMPURAN: ' + mix.join(' · ') + ' bukan r11 — APK lama memasang ulang monitor lama TIAP START aplikasi; pasang APK r11 yang membawa r11 (assets/server_root/sistem/dashboard), bukan timpaan manual');
  } else if (setok) {
    setok.textContent = 'SET FILE r11 OK';
    setok.className = 'setok';
  }

  document.body.classList.toggle('nowrap', !S.wrap);
  applyFs();
  syncErrToggle();
  paintIcons();
  wireToolbar();
  wireStream();
  paintCounts();
  setDot(S.auto ? 'ok' : 'idle', S.auto ? 'poll hidup' : 'poll dijeda');
  paintSilence();
  /* STATUS LISTENER SELALU TERBUKA (r10.4) — /stats · /health · daftar arsip
   * render apa adanya di bawah banner; refresh 5 dtk, NOL klik */
  liveStatus();
  setInterval(liveStatus, 5000);
  /* fakta hidup di-refresh tiap detik: jam diam footer + notis diam server
   * (r7) — semuanya hitung ulang dari data yang SAMA (r10.5: tanpa baris
   * banner per-server — status server ada di STATUS LISTENER /stats) */
  setInterval(function () { paintSilence(); checkQuiet(); }, 1000);
  pollLoop();
}

init();

})();
