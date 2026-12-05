/*
  DB LOCAL SERVER — app.js (file device: Android/data/com.db.local/server/monitor/app.js)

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
    rute file = /app.js + /style.css (TIDAK ada /monitor.js) · endpoint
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

  FILTER (persist di localStorage 'dbmon1.0.0r7'):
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

function fmtB(n) {
  n = n || 0;
  if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
  if (n >= 1024) return (n / 1024).toFixed(1) + ' KB';
  return n + ' B';
}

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

/* token 32-hex ditengah — hanya menata teks server, bukan mengarang isi.
 * nilai penuh tetap ada di inspektur JSON (apa adanya). */
function maskTok(v) {
  return ('' + v).replace(/\b[0-9a-f]{32}\b/g, function (m) {
    return m.slice(0, 6) + '…' + m.slice(-4);
  });
}

/* ======================================================================
 * 1. STATE + PERSIST localStorage
 * ==================================================================== */

var LSKEY = 'dbmon1.0.0r7';
var S = {
  since: 0,          // SEQ terakhir yang sudah ditarik (incremental)
  q: '',             // kata cari (lowercase)
  err: false,        // filter error/warn/config-salah saja
  chips: {},         // { 'SDK-SERVER': true, … } — kosong = semua server
  auto: true,        // poll jalan
  fs: 1,             // ukuran huruf 0/1/2
  wrap: true,        // wrap baris panjang
  statsOpen: false   // drawer status terbuka
};

function saveS() {
  try {
    localStorage.setItem(LSKEY, JSON.stringify({
      q: S.q, err: S.err, chips: S.chips, fs: S.fs, wrap: S.wrap, statsOpen: S.statsOpen
    }));
  } catch (e) { /* storage bisa ditolak (mode privat) — lanjut tanpa persist */ }
}

function loadS() {
  try {
    var j = JSON.parse(localStorage.getItem(LSKEY) || '{}');
    if (typeof j.q === 'string') S.q = j.q.toLowerCase();
    if (j.err) S.err = true;
    if (j.chips && typeof j.chips === 'object') S.chips = j.chips;
    if (j.fs === 0 || j.fs === 1 || j.fs === 2) S.fs = j.fs;
    if (j.wrap === false) S.wrap = false;
    if (j.statsOpen) S.statsOpen = true;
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
IC.activity= svg("<polyline points='22 12 18 12 15 21 9 3 6 12 2 12'/>");
IC.trash   = svg("<polyline points='3 6 5 6 21 6'/><path d='M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'/><line x1='10' y1='11' x2='10' y2='17'/><line x1='14' y1='11' x2='14' y2='17'/>");
IC.download= svg("<path d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'/><polyline points='7 10 12 15 17 10'/><line x1='12' y1='15' x2='12' y2='3'/>");
IC.wrap    = svg("<line x1='3' y1='6' x2='21' y2='6'/><path d='M3 12h15a3 3 0 1 1 0 6h-4'/><polyline points='16 16 14 18 16 20'/><line x1='3' y1='18' x2='10' y2='18'/>");
IC.type    = svg("<polyline points='4 7 4 4 20 4 20 7'/><line x1='9' y1='20' x2='15' y2='20'/><line x1='12' y1='4' x2='12' y2='20'/>");
IC.braces  = svg("<path d='M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1'/><path d='M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9 2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1'/>");

function ic(n) { return IC[n] || IC.octagon; }

function paintIcons() {
  var all = document.querySelectorAll('[data-ic]');
  for (var i = 0; i < all.length; i++) all[i].innerHTML = ic(all[i].getAttribute('data-ic'));
  $('pause').innerHTML = ic(S.auto ? 'pause' : 'play');
  $('errf').innerHTML = ic('octagon');
  $('copy').innerHTML = ic('copy');
  $('statbtn').innerHTML = ic('activity');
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

/* label pendek chip (layar sempit) — nama penuh tetap di title */
var CHIP_SHORT = {
  'SISTEM':         'SISTEM',
  'SDK-SERVER':     'SDK',
  'LOGIN-SERVER':   'LOGIN',
  'MAIN-SERVER':    'MAIN',
  'CHAT-SERVER':    'CHAT',
  'DUNGEON-SERVER': 'DUNGEON'
};

/* urutan chip stabil — chip lain (nilai bagian tak terduga) menempel di belakang */
var CHIP_ORDER = ['SISTEM', 'SDK-SERVER', 'LOGIN-SERVER',
                  'MAIN-SERVER', 'CHAT-SERVER', 'DUNGEON-SERVER'];

/* urutan baris banner = urutan chip; tiap baris punya slot status hidup */
var BANNER_ORDER = CHIP_ORDER;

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
   * LOGIN 🔑 · MAIN 🕹 · CHAT 💬 · DUNGEON ⚔ · SDK 🔐 */
  var bag = bagOf(e);
  if (bag === 'LOGIN-SERVER') return '\uD83D\uDD11';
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

/* baris utama tiap entri — terjemahan menata dari field, kata server sendiri */
function mainText(e) {
  var k = e.kind || '', m = e.method || '', p = '' + (e.path || ''), x = '' + (e.extra || '');
  if (k === 'WATCH' || k === 'BOOT' || k === 'EXTRACT' || k === 'LOGCAT') return p;
  if (k === 'SYS') return (m === 'BIND' && p.indexOf('BIND') !== 0 ? 'BIND ' : '') + p;
  if (k === 'CLIENT') return 'CLIENT ' + (m || 'event') + ' — ' + p;
  if (isSockio(e)) {
    if (x.indexOf('long-poll timeout') === 0) {
      var cut = x.indexOf(' tanpa data') >= 0 ? x.indexOf(' tanpa data') : x.indexOf(' without data');
      var tail = cut > 0 ? x.slice(0, cut) : x;
      return 'GET socket.io polling sid=' + sidOf(e) + ' → ' + (e.status || 0) +
             ' · ' + (e.durMs || 0) + ' ms · ' + fmtB(e.respLen || 0) + ' — ' + tail;
    }
    return (m || 'GET') + ' ' + p + ' → ' + (e.status || 0) + ' · ' + (e.durMs || 0) + ' ms';
  }
  var lc = loginchkOf(e);
  var file = lc ? lc.file : normQ(p);
  var t = (m || 'GET') + ' ' + file + ' → ' + (e.status || 0) + ' · ' + (e.durMs || 0) + ' ms';
  if (k !== 'WS' || (e.respLen || 0) > 0) t += ' · ' + fmtB(e.respLen || 0);
  return t;
}

/* ======================================================================
 * 5. RINCIAN SELALU TERBUKA (inti mesin r2 — TANPA KLIK)
 *    Semua field yang ADA tampil — tidak peduli entri punya msg atau tidak.
 * ==================================================================== */

function detailsOf(e) {
  var out = [], extra, i;

  /* frame kirim/terima PENUH — dulu tersembunyi begitu msg ada; sekarang
   * SELALU tampil. Salin nilai server apa adanya (token panjang dimasking
   * di layar; nilai penuh tetap ada di inspektur JSON). */
  if (e.reqPreview)  out.push('request:  ' + maskTok(e.reqPreview));
  if (e.respPreview) out.push('response: ' + maskTok(e.respPreview));

  /* field sub — format arsip v29: frame kirim/terima + catatan logger,
   * satu baris per elemen, verbatim. */
  if (e.sub && e.sub.length) {
    for (i = 0; i < e.sub.length; i++) {
      if (e.sub[i] !== null && e.sub[i] !== undefined && ('' + e.sub[i]) !== '') {
        out.push('' + e.sub[i]);
      }
    }
  }

  /* extra — apa adanya; DECODED-XOR (isi setting_BS_Android.bin hasil XOR
   * — kawat config live 1.0.0: url/update/loginServer/loginPort 5052)
   * dipatahkan per baris supaya nilai config kebaca langsung */
  extra = maskTok(e.extra || '');
  if (extra && extra.indexOf('DECODED-XOR') < 0) {
    out.push(extra);
  } else if (extra.indexOf(' | DECODED-XOR: ') >= 0) {
    var i3 = extra.indexOf(' | DECODED-XOR: '), hd = extra.substring(0, i3);
    if (hd) out.push(hd);
    var ls = extra.substring(i3 + ' | DECODED-XOR: '.length).split('\n');
    for (var j = 0; j < ls.length; j++) out.push('DECODED-XOR: ' + ls[j]);
  } else if (extra) {
    out.push(extra);
  }

  /* field error — apa adanya */
  if (e.error) out.push('error: ' + e.error);

  /* stack mentah hanya untuk entri BUKAN [ERR] — [ERR] sudah dibedah mesin
   * eruda (bagian 6) dan menampilkan frame-nya satu per satu */
  if (e.stack && !isErr(e)) out.push('stack: ' + e.stack);

  return out;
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

function baseOf(p) { var s = '' + (p || ''), i = s.lastIndexOf('/'); return i >= 0 ? s.slice(i + 1) : s; }

function isCfgPath(e) {
  return /\.(json|bin)($|\?)/i.test(baseOf(e.path || '')) ||
         /\.(json|bin)(\s|$)/i.test('' + (e.msg || ''));
}

function retNonZero(t) {
  var m = t.match(/\bret (\d+)/); if (m && +m[1] !== 0) return true;
  m = t.match(/"ret":(\d+)/); if (m && +m[1] !== 0) return true;
  return false;
}

/* v4 — dari paste owner 17:48 ("ini error server yg config salah"):
 * enterGame TEMPLATE KOSONG = CONFIG-SALAH (fakta field di payload itu
 * sendiri) · WS close sesudahnya = ERROR · entri boot luar alur = hidden. */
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
  if (isTemplateAck(t)) { TG = true; CLSO[e.seq] = 'CONFIG'; return; }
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

function classify(e) {
  var pre = CLSO[e.seq]; if (pre) return pre;
  if ((e.level || '') === 'ERROR') return 'ERROR';
  if ((e.level || '') === 'WARN') return 'WARN';
  if ((e.status || 0) >= 400) return isCfgPath(e) ? 'CONFIG' : 'ERROR';
  /* r7 — fakta ukur: LAMBAT + KOSONG */
  if (isReqKind(e) && (e.durMs || 0) >= SLOW_MS && !isLongPoll(e)) return 'WARN';
  if (EMPTY_2XX_WARN && isReqKind(e) && (e.status || 0) >= 200 && (e.status || 0) < 300 &&
      (e.respLen || 0) === 0 && !isSockio(e) && !isCapturePath(e)) return 'WARN';
  var t = factText(e);
  if (CFGW.test(t)) return 'CONFIG';
  if (t.indexOf('EVENT (no ack)') >= 0)
    return /\.json empty|\.bin empty|no file to answer|file missing/.test(t) ? 'CONFIG' : 'ERROR';
  if (retNonZero(t)) return 'ERROR';
  if (t.indexOf('"result":false') >= 0 && t.indexOf('"note"') < 0 &&
      bagOf(e) === 'SDK-SERVER') return 'ERROR';
  if ((e.error || '').length) return 'ERROR';
  if ((e.stack || '').length) return 'ERROR';
  if (e.kind === 'CLIENT') {
    var m = e.method || '', p = '' + (e.path || '');
    if (m === 'watchdog' && p.indexOf('not responding') >= 0) return 'ERROR';
  }
  if (ERRW.test(t)) return 'ERROR';
  if (e.kind === 'CLIENT') {
    var m2 = e.method || '';
    if (m2 === 'longtask' || m2 === 'EXCESSIVE_RESOURCE_USAGE' || m2.indexOf('warn') >= 0) return 'WARN';
  }
  return null;
}

function labelOf(cls) {
  return cls === 'CONFIG' ? 'CONFIG-SALAH' : cls;
}

/* entri yang dihitung chip ERROR + filter error = SEMUA yang berlabel
 * (ERROR / CONFIG-SALAH / WARN) — satu sumber dengan render */
function isBad(e) { return classify(e) != null; }

/* ======================================================================
 * 7. ITEM → RENDER (mesin render satu; format salin = format tampil)
 *    Format baris ## 96.1: HH:MM icon [LABEL] pesan — TANPA [ BAGIAN ].
 * ==================================================================== */

function iconOf(e) { return e.icon ? e.icon : emojiOf(e); }
function mainOf(e) { return (e.msg != null && e.msg !== '') ? e.msg : mainText(e); }

function itemOf(e) {
  var cls = classify(e);
  var err = cls === 'ERROR';
  var cfg = cls === 'CONFIG';
  var warn = cls === 'WARN';
  var icon = iconOf(e);
  var dim = !cls && (icon === '\uD83D\uDCA4' || icon === '\uD83E\uDDE0'); // 💤 🧠
  if (warn) dim = false;
  return {
    seq: e.seq, time: hhmm(e), icon: icon,
    cls: cls || null, label: cls ? labelOf(cls) : null,
    err: err, cfg: cfg, warn: warn, dim: dim,
    main: mainOf(e), ep: err ? errParts(e) : null
  };
}

/* kepala baris = HH:MM icon — v4 (## 96.1: render tidak menampilkan bagian) */
function lineHead(it) { return it.time + ' ' + it.icon + ' '; }

/* chip label inline (CONFIG-SALAH / ERROR / WARN) — hanya bila berlabel */
function labelText(it) {
  if (!it.label) return '';
  var k = it.cfg ? 'c' : (it.warn ? 'w' : 'e');
  return '<span class="lb lb-' + k + '">' + esc(it.label) + '</span> ';
}

/* TEKS SALIN per entri — SATU MESIN dengan yang tampil: baris utama
 * (atau bedahan error eruda) + SEMUA rincian (request/response/sub/extra/
 * error/stack) ikut disalin, urutan sama dengan tampilan. */
function itemLines(e) {
  var it = itemOf(e), out = [], i;
  var head = lineHead(it) + (it.label ? it.label + ' ' : '');

  if (it.ep && (it.ep.hd || it.ep.frames.length)) {
    var ep = it.ep;
    if (ep.ctx.length) {
      for (i = 0; i < ep.ctx.length; i++) out.push(head + ep.ctx[i]);
    } else {
      out.push(head + it.main);
    }
    if (ep.hd) out.push('  ' + ep.hd);
    for (i = 0; i < ep.frames.length; i++) out.push('  ' + ep.frames[i]);
    for (i = 0; i < ep.tail.length; i++) out.push('  ' + ep.tail[i]);
  } else {
    var ls = ('' + it.main).split('\n');
    out.push(head + ls[0]);
    for (i = 1; i < ls.length; i++) out.push('  ' + ls[i]);
  }

  var ds = detailsOf(e);
  for (i = 0; i < ds.length; i++) out.push('  ' + ds[i]);
  return out;
}

/* HTML tampil per entri. Entri biasa: satu baris + sub-baris multi-line.
 * Entri error: konteks → headline merah tebal → STACK PENUH per frame
 * (langsung terbuka, lokasi file:baris disorot) → sisa pesan.
 * Rincian (request/response/sub/extra/error/stack) dirender detailHtml()
 * tepat di bawah kartu — SELALU TERBUKA TANPA KLIK. */
function itemHtml(it) {
  var head = '<span class=tm>' + hlEsc(esc(it.time)) + '</span> ' +
             '<span class=em>' + it.icon + '</span>';

  if (it.ep && (it.ep.hd || it.ep.frames.length)) {
    var ep = it.ep;
    var h = '<div class="ev r">' + head + ' ' + labelText(it) + '<span class=er-ct>' +
            (ep.ctx.length ? hlEsc(esc(ep.ctx[0])) : hlEsc(esc(it.main))) + '</span>';
    for (var c = 1; c < ep.ctx.length; c++) h += '<div class=er-ct>' + hlEsc(esc(ep.ctx[c])) + '</div>';
    if (ep.hd) h += '<span class=er-hd>' + hlEsc(esc(ep.hd)) + '</span>';
    for (var i = 0; i < ep.frames.length; i++) h += frameHtml(ep.frames[i]);
    for (var k = 0; k < ep.tail.length; k++) h += '<div class=er-ms>' + hlEsc(esc(ep.tail[k])) + '</div>';
    return h;
  }

  var rc = it.cfg ? ' c' : (it.warn ? ' y' : '');
  var ls = ('' + it.main).split('\n');
  var h2 = '<div class="ev' + rc + '">' + head + ' ' + labelText(it) +
           '<span class=em>' + hlEsc(esc(ls[0])) + '</span>';
  for (var j = 1; j < ls.length; j++) h2 += '<div class=sub>' + hlEsc(esc(ls[j])) + '</div>';
  return h2;
}

/* rincian otomatis (tanpa klik) di bawah baris — SEMUA field yang ada */
function detailHtml(seq) {
  var e = ENT[seq]; if (!e) return '';
  var ds = detailsOf(e); if (!ds.length) return '';
  var w = '<div class=dtl>';
  for (var i = 0; i < ds.length; i++) w += '<div class=dl>' + hlEsc(esc(ds[i])) + '</div>';
  return w + '</div>';
}

/* tombol aksi per baris: salin entri itu + buka/tutup inspektur JSON */
function rowToolsHtml(seq) {
  return '<span class="rt">' +
    '<button type=button class=rtb data-act=copyrow data-seq=' + seq +
    ' title="Salin baris ini (utuh — rincian ikut)">' + ic('copy') + '</button>' +
    '<button type=button class=rtb data-act=json data-seq=' + seq +
    ' title="JSON apa adanya (semua field NDJSON)">' + ic('braces') + '</button>' +
    '</span>';
}

/* ======================================================================
 * 8. INSPEKTUR JSON — SEMUA field NDJSON, apa adanya (tanpa karangan).
 *    Daftar field GENERIK: field kenalan dulu (urutan stabil), field lain
 *    menyusul apa adanya — tidak ada field yang bisa lolos.
 * ==================================================================== */

var FIELD_ORDER = ['seq', 'time', 'ts', 'port', 'bagian', 'level', 'kind', 'method',
                   'path', 'status', 'durMs', 'reqLen', 'respLen', 'icon', 'msg', 'sid',
                   'reqPreview', 'respPreview', 'extra', 'stack', 'error', 'sub'];

function jval(v) {
  if (v === null) return 'null';
  if (typeof v === 'object') {
    try { return JSON.stringify(v, null, 2); } catch (e2) { return '' + v; }
  }
  return '' + v;
}

function jsonViewHtml(seq) {
  var e = ENT[seq]; if (!e) return '';
  var keys = [], seen = {}, i, k;
  for (i = 0; i < FIELD_ORDER.length; i++) {
    k = FIELD_ORDER[i];
    if (e[k] !== undefined && e[k] !== null && e[k] !== '') { keys.push(k); seen[k] = true; }
  }
  for (k in e) {
    if (!seen[k] && e[k] !== undefined && e[k] !== null && e[k] !== '') keys.push(k);
  }
  var rows = '';
  for (i = 0; i < keys.length; i++) {
    rows += '<div class=jk>' + esc(keys[i]) + '</div><div class=jv>' + esc(jval(e[keys[i]])) + '</div>';
  }
  if (!rows) rows = '<div class=jv>(entri tanpa field tampil)</div>';
  return '<div class=jview><div class=jh>NDJSON — field apa adanya</div>' +
         '<div class=jgrid>' + rows + '</div></div>';
}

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
  div.className = 'ln' + (it.err ? ' r' : '') + (it.cfg ? ' c' : '') +
                  (it.warn ? ' y' : '') + (it.dim ? ' dim' : '');
  div.setAttribute('data-seq', it.seq);
  div.innerHTML = itemHtml(it) + detailHtml(it.seq) + rowToolsHtml(it.seq) +
                  '<div class=jslot></div>';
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
      LASTSUM = lineHead(it) + (it.label ? it.label + ' ' : '') + it.main;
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
  renderChips();
  paintBanner();
  paintSilence();
  /* pesan kilat (salin/bersih/unduh) dilindungi — jangan ditimpa saat poll baru masuk */
  if (LASTSUM && Date.now() >= FLASH_UNTIL) $('sum').innerHTML = '<b>terakhir:</b> ' + esc(LASTSUM);
  var lastSeq = list.length ? list[list.length - 1].seq : S.since;
  $('meta').textContent = tb.children.length + ' baris · seq ' + (lastSeq || '—');
  if (pin) sc.scrollTop = sc.scrollHeight;
}

function pushEntry(e, emit) {
  var it = itemOf(e);
  COPYL[e.seq] = itemLines(e);
  emit(it);
}

/* ======================================================================
 * 10. FAKTA HIDUP: BANNER (kapan tiap server terakhir bicara + sid) DAN
 *     FOOTER (jam diam) + NOTIS DIAM SERVER (r7) — keluhan owner
 *     "loading lama sementara log cuma diam" → diam harus TERLIHAT,
 *     sebagai fakta ukur dari entri nyata, NOL baris karangan.
 * ==================================================================== */

function paintBanner() {
  var now = Date.now();
  for (var i = 0; i < BANNER_ORDER.length; i++) {
    var b = BANNER_ORDER[i];
    var el = $('bl-' + b);
    if (!el) continue;
    var rec = LASTPORT[b];
    if (!rec) { el.textContent = 'terakhir —'; el.className = 'bstat'; continue; }
    var s = Math.max(0, Math.round((now - rec.ms) / 1000));
    el.textContent = 'terakhir ' + rec.label + ' · ' + s + ' s';
    el.className = 'bstat ' + (s <= 10 ? 'f' : s <= 60 ? 'w' : 's');
  }
  var sidEl = $('bsid');
  if (sidEl) sidEl.textContent = SIDS || '—';
}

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
 * 11. FILTER: cari + chip + error — dan hitungan hidup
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
  var active = [];
  for (var b in S.chips) if (S.chips[b]) active.push(b);
  if (active.length && active.indexOf(bagOf(e)) < 0) return false;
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
 * tersorot saat dirender). Struktur kartu + status inspektur JSON dijaga. */
var RERENDER_T = null;
function rerenderAll() {
  var tb = $('tb'), rs = tb.children;
  for (var i = 0; i < rs.length; i++) {
    var div = rs[i], seq = div.getAttribute('data-seq');
    if (!ENT[seq]) continue;
    var wasOpen = div.classList.contains('jopen');
    var it = itemOf(ENT[seq]);
    div.innerHTML = itemHtml(it) + detailHtml(seq) + rowToolsHtml(seq) +
                    '<div class=jslot>' + (wasOpen ? jsonViewHtml(seq) : '') + '</div>';
    if (wasOpen) div.classList.add('jopen');
  }
  applyFilter();
}
function scheduleRerender() {
  if (RERENDER_T) clearTimeout(RERENDER_T);
  RERENDER_T = setTimeout(function () { RERENDER_T = null; rerenderAll(); }, 120);
}

/* hitung per bagian + error dari entri yang sedang dimuat */
function chipCounts() {
  var c = { __err: 0 }, tot = 0;
  for (var seq in ENT) {
    var e = ENT[seq];
    if (!e) continue;
    var b = bagOf(e);
    c[b] = (c[b] || 0) + 1;
    if (isBad(e)) c.__err++;
    tot++;
  }
  return { c: c, tot: tot };
}

/* chip stabil dulu (CHIP_ORDER), nilai tak terduga menyusul abjad */
function renderChips() {
  var st = chipCounts(), c = st.c, html = '';
  var names = CHIP_ORDER.slice();
  for (var b in c) if (b !== '__err' && names.indexOf(b) < 0) names.push(b);
  names.sort(function (a, b) {
    var ia = CHIP_ORDER.indexOf(a), ib = CHIP_ORDER.indexOf(b);
    if (ia >= 0 && ib >= 0) return ia - ib;
    if (ia >= 0) return -1;
    if (ib >= 0) return 1;
    return a < b ? -1 : a > b ? 1 : 0;
  });

  html += chipHtml('__err', 'ERROR', c.__err || 0, S.err, '#ff6b6b');
  for (var i = 0; i < names.length; i++) {
    var col = BG[names[i]] || '#8fa3b8';
    html += chipHtml(names[i], CHIP_SHORT[names[i]] || names[i], c[names[i]] || 0,
                     !!S.chips[names[i]], col);
  }
  $('chips').innerHTML = html;
}

function chipHtml(key, label, n, on, col) {
  return '<button type=button class="chip' + (on ? ' on' : '') + '" data-chip="' +
         esc(key) + '"' + (col && key !== '__err' ? ' style="--cc:' + col + '"' : '') +
         ' title="' + esc(label) + ' — klik untuk filter" aria-pressed="' + (on ? 'true' : 'false') + '">' +
         '<span class=cl>' + esc(label) + '</span><b>' + n + '</b></button>';
}

function onChipClick(key) {
  if (key === '__err') { S.err = !S.err; syncErrToggle(); }
  else { S.chips[key] = !S.chips[key]; if (!S.chips[key]) delete S.chips[key]; }
  saveS(); applyFilter(); renderChips();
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
 * 14. DRAWER STATUS — render GENERIK apa adanya (bentuk JSON listener
 *     tidak diasumsikan; tidak ada field karangan).
 *     APK 1.0.0: /stats + /health + daftar arsip /download (TIDAK ada
 *     /wire — endpoint itu milik APK lama; kawat config live terlihat
 *     lewat DECODED-XOR per baris di stream).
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
  return '<pre class=stsec>' + esc(out.join('\n')) + '</pre>';
}

function loadStats() {
  var body = $('statsbody');
  var pend = 3, parts = {};

  function done() {
    if (--pend > 0) return;
    var html = '';
    if (parts.stats !== undefined) html += renderSection('/stats', parts.stats);
    if (parts.health !== undefined) html += renderSection('/health', parts.health);
    if (parts.dl !== undefined) html += renderSection('/download — daftar arsip logs/*.json', parts.dl);
    html += '<div class=stnote>render apa adanya — bentuk JSON listener tidak diubah, tidak ditebak</div>';
    body.innerHTML = html || '(kosong)';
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

function toggleStats(force) {
  S.statsOpen = (force !== undefined) ? !!force : !S.statsOpen;
  $('stats').hidden = !S.statsOpen;
  $('statbtn').setAttribute('aria-expanded', S.statsOpen ? 'true' : 'false');
  $('statbtn').classList.toggle('on', S.statsOpen);
  saveS();
  if (S.statsOpen) loadStats();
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
    S.err = !S.err; syncErrToggle(); saveS(); applyFilter(); renderChips();
    flashSum(S.err ? 'filter ERROR aktif — tampil ERROR / CONFIG-SALAH / WARN saja'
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

  $('statbtn').onclick = function () { toggleStats(); };
  /* drawer status ikut balik saat tombolnya ditekan lagi — render generik */
  $('clearbtn').onclick = function () {
    var tb = $('tb'), n = tb.children.length;
    while (tb.firstChild) tb.removeChild(tb.firstChild);
    ENT = {}; COPYL = {}; CLSO = {}; TG = false;
    LASTPORT = {}; SIDS = ''; LASTRECV = 0; QUIET = {};
    renderChips(); paintBanner(); paintSilence();
    $('meta').textContent = '0 baris';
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
  /* delegasi klik di aliran: baris → inspektur JSON; tombol kecil → aksi */
  $('tb').addEventListener('click', function (ev) {
    var t = ev.target;
    var btn = t.closest ? t.closest('.rtb') : null;
    if (btn) {
      ev.stopPropagation();
      var seq = btn.getAttribute('data-seq');
      if (btn.getAttribute('data-act') === 'copyrow') doCopyRow(seq);
      else toggleJson(seq, btn);
      return;
    }
    var ln = t.closest ? t.closest('.ln') : null;
    if (ln) {
      var jb = ln.querySelector('.rtb[data-act=json]');
      if (jb) toggleJson(ln.getAttribute('data-seq'), jb);
    }
  });
}

function toggleJson(seq, btn) {
  var ln = btn.closest('.ln');
  var slot = ln.querySelector('.jslot');
  var open = ln.classList.toggle('jopen');
  if (open && !slot.firstChild) slot.innerHTML = jsonViewHtml(seq);
  btn.classList.toggle('on', open);
}

function wireChips() {
  $('chips').addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('.chip') : null;
    if (b) onChipClick(b.getAttribute('data-chip'));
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
  if (b1) b1.textContent = '#LOGGER ' + location.port + ' : UP';
  document.body.classList.toggle('nowrap', !S.wrap);
  applyFs();
  syncErrToggle();
  paintIcons();
  wireToolbar();
  wireChips();
  wireStream();
  renderChips();
  toggleStats(S.statsOpen); /* drawer ikut pulih dari localStorage */
  setDot(S.auto ? 'ok' : 'idle', S.auto ? 'poll hidup' : 'poll dijeda');
  paintBanner();
  paintSilence();
  /* fakta hidup di-refresh tiap detik: jam diam footer + kapan tiap server
   * terakhir bicara di banner + notis diam server (r7) — semuanya hitung
   * ulang dari data yang SAMA */
  setInterval(function () { paintSilence(); paintBanner(); checkQuiet(); }, 1000);
  pollLoop();
}

init();

})();
