module.exports = function (env) {

'use strict';
/* debug/ — console v8 (owner request: megah, elegan, rinci — every log line caught:
   internal app activity, errors, bugs) + client report receiver :9005.
   - GET /         : panel html v7 (debug/panel.html)
   - GET /console  : SATU aliran log gabungan (mesin Java + node semua komponen)
                     tab=all|log|error|warn · n · q (cari) · comp (filter komponen)
                     fmt=raw → teks polos penuh (untuk unduh .log)
   - GET /status   : uptime, versi, memori, port hidup, statistik global, error terakhir
   - GET /config + POST /config : editor config.json (validasi anti config mati)
   - POST /restart : keluar 2 dtk → watchdog BootProvider menyalakan ulang
   - :9005         : penerima laporan klien (reportBattlleLog + JS error hook) →
                     diarsip ke debug/log/client-report.log; js-error klasifikasi:
                     noise analitik → verbose, sisanya [ERROR] + error.log */
var HTTP = require('http'), P = require('path'), FS = require('fs'), NET = require('net'), CRYPTO = require('crypto'); /* r40: hash Ekspor utk penjaga log.txt */
var ROOT = P.join(__dirname, '..', '..'); // server/ (R17: debug kini di server/sistem/debug/)
var CFGD = env.config;
var LOGDIR = env.LOGDIR;
var __COMP__ = 'debug';
var __LOGFILE = P.join(LOGDIR, 'log.txt'); // SATU konsol untuk semua
// R18: SATU FILE — error.log dihapus; error = entri [ERROR] di log.txt (stack = baris lanjutan)
var S = global.MODSTATS || (global.MODSTATS = { rpc: 0, rpcErr: 0, http: 0, httpErr: 0, report: 0, jserr: 0,
  verifyOk: 0, verifyFail: 0, conn: 0, connTotal: 0, err: 0, warn: 0, boot: Date.now() });
/* r68: tag versi utk diagnosa salinan tidak lengkap — STAG = sdk-server/data/store.js,
   DEBUG_TAG = file ini. Panel membandingkan dengan tag-nya sendiri; beda = folder
   yang tersalin ke perangkat tidak lengkap (bukti HP 26 Des). */
var DEBUG_TAG = 'r92'; /* r92: tab Log bahasa game (judul = baris asli server + bracket [ server ]) + battle client report diparse — tag panel/debug seangkatan r92 */
var STAG = null;
try { STAG = require(P.join(ROOT, 'sdk-server', 'data', 'store.js')).tag() || null; } catch (e) { }

function ts() {
  var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000);
  return ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2);
}
/* R34 — EMOJI STYLE KEMBALI (owner 21 Des: "kok emoji style hilang dan teks jadi
   poloos? bukankah saya sudah suruh memperiindah.") — r32 menghapus ikon bersama
   kata karangan; larangan owner adalah KATA KARANGAN, bukan ikon. Ikon kini
   dipilih dari ISI PESAN (bukan kosakata): start=🚀 sukses=✅ tunggu/ulang=⏳
   http=🌐 rpc=⚔️ http-rpc=📨 koneksi=🔌 verify=🎫 bug klien=🐞
   karantina=🧹 warn=⚠️ error=❌; tanpa cocok → ikon komponen
   (chat 💬 dungeon 🏰 sdk 🛰️ login 🎫 lainnya ⚙️). */
/* r42 — IKON dari ISI PESAN (format contoh owner: "🚀 [ SISTEM ] server start SUCCESS!!! · …",
   "🎫 [ login-server ] online · …", "⚔️ [ main-server ] user.enterGame SUCCESS!!! · …").
   Marker SUCCESS!!!/FAILED!!! = keluarga rpc → ikon per server; keputusan r34 tetap. */
var SVRICO = { 'login-server': '🎫', 'main-server': '⚔️', 'chat-server': '💬', 'dungeon-server': '⚔️',
  'sdk-server': '🛰️', 'debug': '🛠️', 'process': '⚙️', 'resource': '📄' };
function ICON(line, sev, tag) {
  if (sev === 'ERROR') return /\[onerror\]|\[unhandledrejection\]|\[console\.error\]|js-error full/.test(line) ? '🐞' : '🚨';
  if (sev === 'WARN') return '⚠️';
  if (/^server start/.test(line)) return '🚀';
  if (/^post error/.test(line)) return '⚙️';
  if (/^stub-arsip|harvest\.pack/.test(line)) return '🧹';
  if (/^debug server/.test(line)) return '🛠️';
  if (/^game file server/.test(line)) return '✅';
  if (/^GET |^POST /.test(line)) return '📄';
  if (/^http /.test(line)) return '🌐';
  if (/^connect /.test(line) || /^server disconnect/.test(line) || /^disconnect/.test(line)) return '🔌';
  if (/^loginchecknative|^verify /.test(line)) return '🎫';
  if (/^online /.test(line)) return '🎫';
  if (/^########Battle/.test(line)) return '⚔️';
  if (/ SUCCESS!!!| FAILED!!!/.test(line)) return SVRICO[tag] || '⚙️';
  if (/wait|Retry/.test(line)) return '⏳';
  if (/^exit |^SIGTERM|^SIGINT/.test(line)) return '⚙️';
  return SVRICO[tag] || '⚙️';
}
/* R35 — LOG TIDAK DISIMPAN (owner: "log TIDAK di simpan .. tidak pernah di simpan,
   tapi siapkan Fitur export di website") — log sesi hidup di MEMORI; file log.txt
   hanya ditulis saat tombol Ekspor panel (POST /export). */
function memlog(block) { var g = (global.MODLOG || (global.MODLOG = [])); if (g.length >= 20000) g.shift(); g.push(block); }

var ERRRE = /\bERROR\b|FATAL|Uncaught|exception|failed|error/i;
var WARNRE = /\[WARN\]|warn/;
function LOG(line, label) { // R19: judul + pesan rata kiri; r42: body ber-label "[ LABEL ]" (format contoh owner)
  var isErr = ERRRE.test(line), isWarn = !isErr && WARNRE.test(line);
  var ic = ICON(line, isErr ? 'ERROR' : isWarn ? 'WARN' : '', __COMP__); /* r36fix: sekali */
  line = ic + ' [ ' + (label || __COMP__) + ' ] ' + line;
  console.log("[" + __COMP__ + "]" + (isErr ? "[ERROR]" : isWarn ? "[WARN]" : "") + "\n" + line);
  memlog("[" + ts() + "] " + ic + " [" + __COMP__ + "]" + (isErr ? "[ERROR]" : isWarn ? "[WARN]" : "") + "\n" + line + "\n"); /* r35: memori · r36: ikon judul gaya r31 */
  if (isErr) S.err++;
  else if (isWarn) S.warn++;
}
function LOGV(line, label) { // [V] dilepas (r17) · ikon r34 di depan pesan
  var ic = ICON(line, '', __COMP__);
  line = ic + ' [ ' + (label || __COMP__) + ' ] ' + line;
  console.log("[" + __COMP__ + "]\n" + line);
  memlog("[" + ts() + "] " + ic + " [" + __COMP__ + "]\n" + line + "\n"); /* r35: memori · r36: ikon judul */
}
function LOGE(line, label) { S.err++; var ic = ICON(line, 'ERROR', __COMP__); line = ic + ' [ ' + (label || __COMP__) + ' ] ' + line; console.log("[" + __COMP__ + "][ERROR]\n" + line); memlog("[" + ts() + "] " + ic + " [" + __COMP__ + "][ERROR]\n" + line + "\n"); }

var T0 = Date.now();
var TSRE = /^\[(\d{2}:\d{2}:\d{2})\]/;
var COMPRE = /^\[\d{2}:\d{2}:\d{2}\] (?:🚀|🎫|⚔️|💬|🏰|🐞|🛰️|☕|⚙️|🔧|🚨|⚠️|🧹|✅|🌐|❌|📨|🔌|⏳|🛠️|📄|▸|⚠|-)? ?\[([a-z-]+)\]/u; // R19 ikon; r36 + ✅🌐❌📨🔌⏳; r42 + 🛠️📄
function readLines(f, max) {
  try {
    var d = FS.readFileSync(f, 'utf8').split('\n');
    while (d.length && d[d.length - 1] === '') d.pop();
    /* baris lanjutan (tanpa prefiks [..], bukan banner) disatukan ke baris logikal
       sebelumnya dengan \n — panel merender \n sebagai baris kedua yang NYAMBUNG
       di baris zebra yang sama (sub-judul + keterangan di bawahnya) */
    var out = [];
    for (var i = 0; i < d.length; i++) {
      if (!d[i]) continue;
      if (out.length && !TSRE.test(d[i]) && !/^[║╚╔]/.test(d[i])) out[out.length - 1] += '\n' + d[i]; // R17: entri baru = baris ber-waktu; selain itu = lanjutan (judul + sub-judul)
      else out.push(d[i]);
    }
    return out; /* r53: cap DIHAPUS di sini juga — nol potongan */
  } catch (e) { return []; }
}
/* mergedLines — R18: SATU FILE log.txt (owner 21 Des) — mesin Java r18 menulis ke
   file yang sama. Baris gaya-lama (java 1 baris / format r16-r18) DINORMALISASI ke
   gaya R19 (judul "[ts] IKON [komp]" + pesan rata kiri) saat disajikan — SEMUA entri
   tampil seragam 2 baris. Filter tab + pencarian q + komponen comp tetap berlaku. */
function normEntry(l) {
  /* R19 — BUG AKAR (owner: "apanya yg 2 baris!! lihat baik-baik!!"): detektor lama
     memakai KELAS KARAKTER (charclass) untuk ikon — 🚨 adalah SURROGATE PAIR dan
     charclass cocok per CODE-UNIT, jadi D83D tunggalnya membocori AWAL 🚀/📦/🔁 →
     baris status mesin dinilai "sudah baru" → lolos normalisasi → tampil 1 baris.
     SEMUA regex emoji kini ALTERNATION LITERAL + u-flag. */
  var m;
  function mk(t, comp, sev, msg) { // judul "[ts] [komp]" + pesan rata kiri — r32 tanpa ikon
    msg = String(msg).replace(/^\[V\] /, '');
    return '[' + t + '] [' + comp + ']' + (sev || '') + '\n' + msg;
  }
  if (/^\[\d{2}:\d{2}:\d{2}\] (?:🚀|🎫|⚔️|💬|🏰|🐞|🛰️|☕|⚙️|🔧|🚨|⚠️|🧹|✅|🌐|❌|📨|🔌|⏳|🛠️|📄)? ?\[[a-z-]+\]/u.test(l) && l.indexOf('\n') >= 0) return l; // judul ber-ikon — sudah 2 baris
  if ((m = /^\[(\d{2}:\d{2}:\d{2})\] (?:▸|⚠|🚨) \[([a-z-]+)\](\[ERROR\]|\[WARN\])? ?\n?(?:   └─ )?([\s\S]*)$/.exec(l)))
    return mk(m[1], m[2], m[3], m[4]);                                     // R18 lama (▸ + └─)
  if ((m = /^\[(\d{2}:\d{2}:\d{2})\] - \[([a-z-]+)\](\[ERROR\]|\[WARN\])?\n?([\s\S]*)$/.exec(l)))
    return mk(m[1], m[2], m[3], m[4]);                                     // R17 lama ("- [comp]")
  if ((m = /^\[(\d{2}:\d{2}:\d{2})\] \[([a-z-]+)\] ?(.*)$/.exec(l)))
    return mk(m[1], m[2], '', m[3]);                                       // java ber-komp (rpt/pipe) + format r16
  if ((m = /^\[(\d{2}:\d{2}:\d{2})\] ([\s\S]*)$/.exec(l)))
    return mk(m[1], 'client-java', '', m[2]);                              // java status — FIXED r19 (bug astral)
  if ((m = /^\[[A-Za-z]{3} [A-Za-z]{3} +\d+ (\d{2}:\d{2}:\d{2})[^\]]*\] ([\s\S]*)$/.exec(l)))
    return mk(m[1], 'engine-java', '', m[2]);                              // [Mon Dec 21 16:50:38 GMT+07:00 2026] → 2 baris
  if (l.indexOf('\n') >= 0) return l;                                       // sudah 2 baris — utuh
  /* R20 — JAMINAN MUTLAK (owner: "TIDAK ADA TOLERANSI"): TIDAK ADA entri
     1-baris yang keluar dari server — apa pun bentuknya disintesis 2 baris. */
  m = /^\[(\d{2}:\d{2}:\d{2})\] ([\s\S]*)$/.exec(l);
  return m ? mk(m[1], 'engine-java', '', m[2]) : '[--:--:--] [engine-java]\n' + l;
}
/* R35→R40 — SUMBER LOG: MEMORI SAJA (owner 22 Des: "kenapa log.txt ada debug log?
   saya sudah bilang ke anda tidak boleh mencetak log sebagai file kecuali saya
   export!!!!") — gabungan file (baris [client-java] mesin + sisa Ekspor) dihapus:
   panel & Ekspor membaca memori sesi persis seperti yang tampil; log.txt tidak
   pernah dipakai sebagai sumber lagi. Penjaga file ada di index-native.js. */
function collectBlocks() {
  return (global.MODLOG || []).slice();
}
function allLines(max) { // blok → baris logikal (judul + lanjutan digabung \n) — menggantikan readLines file /* r53: cap DIHAPUS — owner "ngapain di batasin pula!!!" */
  var flat = [], out = [], i, k;
  collectBlocks().forEach(function (b) {
    var ls = b.replace(/\n$/, '').split('\n');
    for (i = 0; i < ls.length; i++) if (ls[i]) flat.push(ls[i]);
  });
  for (k = 0; k < flat.length; k++) {
    if (out.length && !TSRE.test(flat[k]) && !/^[║╚╔]/.test(flat[k])) out[out.length - 1] += '\n' + flat[k];
    else out.push(flat[k]);
  }
  return out; /* r53: NOL batasan — semua baris logikal kembali utuh */
}
function mergedLines(tab, n, q, comp) {
  var all = allLines().map(normEntry); /* r50 (owner: "log wajib lengkap jangan di potong!!") — log utuh, nol potongan */
  var i, l;
  if (tab === 'error') { var fe = []; for (i = 0; i < all.length; i++) if (all[i].indexOf('[ERROR]') >= 0) fe.push(all[i]); all = fe; }
  else if (tab === 'warn') { var fw = []; for (i = 0; i < all.length; i++) if (all[i].indexOf('[ERROR]') < 0 && WARNRE.test(all[i])) fw.push(all[i]); all = fw; }
  if (q) { var fq = [], Q = q.toLowerCase(); for (i = 0; i < all.length; i++) if (all[i].toLowerCase().indexOf(Q) >= 0) fq.push(all[i]); all = fq; }
  if (comp) {
    var fc = [];
    for (i = 0; i < all.length; i++) { l = all[i]; var m = COMPRE.exec(l); var c = m ? m[1] : 'engine-java';
      if (c === comp || (comp === 'engine' && (c === 'boot' || c === 'engine'))) fc.push(l); }
    all = fc;
  }
  var seq = 0;
  var keyed = all.map(function (l) { var m = TSRE.exec(l); seq++; return { l: l, i: seq, t: m ? m[1] : '00:00:00' }; });
  keyed.sort(function (x, y) { return x.t < y.t ? -1 : (x.t > y.t ? 1 : (x.i < y.i ? -1 : 1)); });
  var out = keyed.map(function (k) { return k.l; });
  return out.length > n ? out.slice(-n) : out;
}
function countAll() { // jumlah baris + error + warn (r35: memori + blok file)
  var a = allLines();
  var e = 0, w = 0;
  for (var i = 0; i < a.length; i++) { if (a[i].indexOf('[ERROR]') >= 0) e++; else if (WARNRE.test(a[i])) w++; }
  return { lines: a.length, err: e, warn: w };
}
function lastError() {
  var a = allLines(); /* r35: memori + blok file */
  for (var i = a.length - 1; i >= 0; i--) if (a[i].indexOf('[ERROR]') >= 0) return a[i];
  return null;
}
function portAlive(port, host, cb) { // cek nyata: port benar-benar listen?
  if (!port) return cb(false);
  var s = NET.connect({ port: port, host: host || '127.0.0.1' });
  var done = false;
  var fin = function (ok) { if (!done) { done = true; try { s.destroy(); } catch (e) { } cb(ok); } };
  s.setTimeout(400, function () { fin(false); });
  s.on('connect', function () { fin(true); });
  s.on('error', function () { fin(false); });
}
function check(req, url) {
  if (!CFGD.token) return true;
  if (req.method === 'GET' && (url === '/' || url.indexOf('/console') === 0 || url === '/status' || url === '/net')) return true;
  var q = url.indexOf('token=') >= 0 ? (url.split('token=')[1] || '').split('&')[0] : '';
  return q === CFGD.token || req.headers['x-token'] === CFGD.token;
}
var PANEL = FS.readFileSync(P.join(__dirname, 'panel.html'), 'utf8');
var hs = HTTP.createServer(function (req, res) {
  var url = decodeURIComponent((req.url || '').split('?')[0]);
  S.http++;
  if (!check(req, req.url || '')) { res.writeHead(403); return res.end('403'); }
  if (url === '/') {
    /* FINAL: 302 → /?v=YYYYMMDD = KUNCI CACHE dari TANGGAL BUILD (keputusan owner 28 Des:
       "?v20261228 ya intinya sesuai waktu aja seperti penamaan main.min.js") — tidak ada
       lagi angka ronde yang bisa macet; nilai ditulis otomatis saat build APK. no-store
       menjaga ke depan. */
    if ((req.url || '').indexOf('v=') < 0) {
      res.writeHead(302, { Location: '/?v=20261231', 'Cache-Control': 'no-store, max-age=0' }); return res.end(); /* kunci cache = stempel tanggal build (final 20261228) */
    }
    /* R24: log "console opened in browser" DIHAPUS — owner (21 Des): buka browser
       tidak perlu muncul di log. Fakta: tiap GET /?v= memicu 1 baris; header no-store
       membuat Chrome me-reload penuh tiap kembali ke tab → 1 baris per pindah tab = spam.
       R25: seed kini ikut membawa fix ini (sumber tunggal seed → REBULD-apk/server). */
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store, max-age=0', 'Pragma': 'no-cache' }); return res.end(PANEL);
  }
  if (url === '/console') {
    var qq = req.url.split('?')[1] || '';
    function gp(k, d) { var m = new RegExp(k + '=([^&]*)').exec(qq); return m ? decodeURIComponent(m[1]) : d; }
    var tab = gp('tab', 'log');
    var nn = Math.min(parseInt(gp('n', '500'), 10) || 500, 200000); /* r33: FULL — panel minta semua */
    var q = gp('q', '');
    var comp = gp('comp', '');
    if (gp('fmt', '') === 'raw') { // unduh penuh (teks polos)
      var raw = mergedLines('all', 0, '', '').join('\n');
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Disposition': 'attachment; filename="console-export.log"', 'Cache-Control': 'no-store, max-age=0' });
      return res.end(raw);
    }
    if (gp('fmt', '') === 'pretty') { // R21: ekspor format cantik — TEMPLATE OWNER (R22: nama komponen PENUH)
      var REN = /^\[(\d{2}:\d{2}:\d{2})\] ((?:🚀|🎫|⚔️|💬|🏰|🐞|🛰️|☕|⚙️|🔧|🚨|⚠️|🛠️|📄) ?)?\[([a-z-]+)\](\[ERROR\]|\[WARN\])? ?\n?([\s\S]*)$/u;
      var pretty = mergedLines('all', 0, '', '').map(function (l) {
        var m = REN.exec(l);
        if (m) { var s = m[4] === '[ERROR]' ? ' - [ ⚠️ ERROR ]' : m[4] === '[WARN]' ? ' - [ ⚠️ WARN ]' : '';
          return '⏱️[' + m[1] + '] - [' + (m[2] ? m[2] + ' ' : '') + m[3].toUpperCase() + ']' + s + '\n' + m[5].replace(/^\n/, ''); }
        return l;
      }).join('\n');
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Disposition': 'attachment; filename="console-pretty.log"', 'Cache-Control': 'no-store, max-age=0' });
      return res.end(pretty);
    }
    var lines = mergedLines(tab, nn, q, comp);
    var cnt = countAll();
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store, max-age=0' });
    return res.end(JSON.stringify({ tab: tab, lines: lines, counts: cnt, shown: lines.length }));
  }
  function readVersion() { /* final: VERSION hanya di dalam seed APK — repo tidak membawanya; baca gagal = tanda '?' bukan crash */
    try { return FS.readFileSync(P.join(ROOT, 'VERSION'), 'utf8').trim(); } catch (e) { return '?'; }
  }
  if (url === '/status') {
    var cfgNow = {};
    try { cfgNow = JSON.parse(FS.readFileSync(P.join(ROOT, 'sistem', 'config.json'), 'utf8')); } catch (e) { }
    var ports = [], pend = 0, alive = {};
    ['server', 'login-server', 'main-server', 'chat-server', 'dungeon-server', 'debug'].forEach(function (k) {
      var c = cfgNow[k]; if (c && c.active && c.port) { ports.push(':' + c.port); pend++; portAlive(c.port, c.host, function (ok) { alive[k] = ok; if (--pend === 0) send(); }); }
    });
    if (cfgNow.debug && cfgNow.debug['port-report']) { ports.push(':' + cfgNow.debug['port-report']); }
    var doneToo = false;
    function send() {
      if (doneToo) return; doneToo = true;
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store, max-age=0' });
      res.end(JSON.stringify({ uptimeSec: Math.floor((Date.now() - T0) / 1000),
        version: readVersion(),
        errorCount: S.err, warnCount: S.warn, memMB: Math.round(process.memoryUsage().rss / 1048576),
        config: cfgNow, node: process.version, pid: process.pid, ports: ports, alive: alive,
        stats: S, lastError: lastError(), storeTag: STAG, debugTag: DEBUG_TAG })); /* r68: tag store + debug utk pill panel */
    }
    if (pend === 0) send();
    else setTimeout(function () { // jaring pengaman: jawab walau port-check belum selesai
      if (doneToo) return; doneToo = true;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ uptimeSec: Math.floor((Date.now() - T0) / 1000),
        version: readVersion(),
        errorCount: S.err, warnCount: S.warn, memMB: Math.round(process.memoryUsage().rss / 1048576),
        config: cfgNow, node: process.version, pid: process.pid, ports: ports, alive: alive, stats: S, lastError: lastError(), storeTag: STAG, debugTag: DEBUG_TAG })); }, 800);
    return;
  }
  if (url === '/net') {
    /* R30 — ring trafik :9000 (ditulis index-native.js): SEMUA request HTTP,
       termasuk aset 200 yang senyap di log Console. Tab Network membaca ini. */
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store, max-age=0' });
    return res.end(JSON.stringify({ lines: global.MODNET || [] }));
  }
  /* r86 (owner 29 Des: "config sdk di web cuma jadi sampah. hapus laah") — /sdkconfig DIHAPUS;
     diagnosis SDK cukup lewat log Console (keputusan owner, dipertahankan di r92). */
  if (url === '/config' && req.method === 'GET') {
    var cfgGet = JSON.parse(FS.readFileSync(P.join(ROOT, 'sistem', 'config.json'), 'utf8'));
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, config: cfgGet, note: 'edit values → SAVE → RESTART ENGINE to apply' }));
  }
  if (url === '/config' && req.method === 'POST') {
    var cb2 = [];
    req.on('data', function (b) { cb2.push(b); });
    req.on('end', function () {
      try {
        var obj = JSON.parse(Buffer.concat(cb2).toString('utf8'));
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('body must be a JSON object');
        ['server', 'debug', 'login-server', 'main-server', 'chat-server', 'dungeon-server'].forEach(function (w) {
          if (!(w in obj)) throw new Error('required section "' + w + '" missing — config rejected to keep services alive');
        });
        for (var kk in obj) if (obj[kk] && typeof obj[kk] === 'object' && obj[kk].port != null && obj[kk].port !== '' && (typeof obj[kk].port !== 'number' || obj[kk].port < 1024 || obj[kk].port > 65535)) throw new Error('port ' + kk + ' invalid (must be 1024-65535 or empty)');
        FS.writeFileSync(P.join(ROOT, 'sistem', 'config.json'), JSON.stringify(obj, null, 2) + '\n');
        LOG('config save SUCCESS!!! · section:' + Object.keys(obj).length); /* r42 */
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, note: 'saved — press RESTART ENGINE to apply' }));
      } catch (e) {
        LOGE('config save FAILED!!! · ' + ((e && e.message) || e));
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: String((e && e.message) || e) }));
      }
    });
    return;
  }
  /* ── r67 (owner 25 Des) — MANAJEMEN USER di :4000 (lihat header atas).
     r68 — DIAGNOSA SALINAN TIDAK LENGKAP: bukti HP 26 Des = sistem/debug r67
     tapi folder sdk-server masih lama → /users dijawab store lama tanpa
     listAccounts → panel menampilkan list kosong TANPA jejak. Kini: store
     lama/ gagal baca = error TEKS JELAS ke panel + tag versi (storeTag)
     di /users dan /status — pill panel membandingkannya dengan tag panel. */
  function userStore() {
    try { return require(P.join(ROOT, 'sdk-server', 'data', 'store.js')); }
    catch (e) { return { __err: 'store.js unreadable: ' + ((e && e.message) || e) }; }
  }
  function storeErr(SU) {
    return SU.__err || 'data/store.js OLD · install seed/APK · Restart Engine';
  }
  function readJSON(cb) {
    var b = [];
    req.on('data', function (x) { b.push(x); });
    req.on('end', function () { try { cb(null, JSON.parse(Buffer.concat(b).toString('utf8') || '{}')); } catch (e) { cb(e); } });
  }
  if (url === '/users' && req.method === 'GET') {
    var SU0 = userStore();
    if (!SU0.listAccounts) { res.writeHead(500, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: false, error: storeErr(SU0), storeTag: (SU0.tag && SU0.tag()) || null })); }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store, max-age=0' });
    var urows = SU0.listAccounts();
    /* r121: DATA PEMAIN GAME — u.state dipersist utuh oleh enterGame (u.state = st):
       zeni/permata/item = state.totalProps._items (102=zeni 10000, 131=permata 1000,
       134=50, 9015=1 — nilai produksi capture r28), hero = state.heros, task = state.curMainTask */
    try { urows.forEach(function (u) {
      var rec = null; try { rec = SU0.load(String(u.uid)); } catch (e) { }
      var st = rec && rec.state;
      if (st) {
        u.game = {};
        try { var it = (st.totalProps && st.totalProps._items) || {};
          Object.keys(it).forEach(function (k) { var x = it[k]; var num = x && (x._num !== undefined ? x._num : x.num); if (num !== undefined) u.game['item' + k] = num; });
        } catch (e) { }
        try { var hs = st.heros || {}; var hk = Object.keys(hs); if (hk.length) { u.game.heroCount = hk.length; var h0 = hs[hk[0]]; var lv = h0 && h0._heroBaseAttr && h0._heroBaseAttr._level; if (lv !== undefined) u.game.heroLevel = lv; } } catch (e) { }
        try { var t = st.curMainTask; if (t && t._id !== undefined) u.game.task = t._id; } catch (e) { }
        try { if (rec.enterGameCount) u.game.enterCount = rec.enterGameCount; } catch (e) { }
      }
    }); } catch (e) { }
    return res.end(JSON.stringify({ ok: true, users: urows, guestUid: (SU0.guest && SU0.guest().uid) || '1001', storeTag: (SU0.tag && SU0.tag()) || null }));
  }
  if (url === '/users/edit' && req.method === 'POST') {
    return readJSON(function (je, jo) {
      if (je) { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: false, error: 'body is not JSON' })); }
      var SU = userStore(), uname = String((jo && jo.username) || '');
      if (!SU.listAccounts) { LOGE('/users/edit FAILED!!! · ' + storeErr(SU)); res.writeHead(500, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: false, error: storeErr(SU) })); }
      if (!uname) { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: false, error: 'username empty' })); }
      /* r122: EDIT ITEM BEBAS — jo.items {itemNNN: jumlah} ditulis ke rec.state.totalProps._items
         (struktur via setBackpack main.min.js: entry {_id, _num}; keyName = config thingsID).
         Ditulis via SU.save(rec) — berlaku saat karakter masuk game berikutnya. */
      var wantItems = (jo.items && typeof jo.items === 'object' && Object.keys(jo.items).length) ? jo.items : null;
      var r = null;
      if (jo.newUsername || jo.newPassword) {
        r = SU.renameAccount(uname, { newUsername: jo.newUsername ? String(jo.newUsername) : '', newPassword: jo.newPassword ? String(jo.newPassword) : '' });
        if (!r) { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: false, error: 'user not found' })); }
        if (r.error) { LOGE('/users/edit FAILED!!! · username:' + uname + ' · ' + r.error); res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: false, error: r.error })); }
        LOG('/users/edit SUCCESS!!! · username:' + uname + ' → ' + r.username); /* r42 */
      } else {
        var rowsE = SU.listAccounts();
        for (var re = 0; re < rowsE.length; re++) if (String(rowsE[re].username) === uname) r = rowsE[re];
        if (!r) { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: false, error: 'user not found' })); }
      }
      var itemsDone = 0;
      if (wantItems) {
        var recE = null; try { recE = SU.load(String(r.uid)); } catch (eE) { }
        var stE = recE && recE.state;
        var itE = stE && stE.totalProps && stE.totalProps._items;
        if (itE) {
          Object.keys(wantItems).forEach(function (ik) {
            var mid = /^item(\d+)$/.exec(String(ik)); if (!mid) return;
            var num = Number(wantItems[ik]); if (!isFinite(num) || num < 0) return;
            if (itE[ik]) itE[ik]._num = num; else itE[ik] = { _id: Number(mid[1]), _num: num }; /* setBackpack: a=n[o]._id, r=n[o]._num */
            itemsDone++;
          });
          try { SU.save(recE); } catch (eS) { }
          LOG('/users/items SUCCESS!!! · username:' + (r.username || uname) + ' · uid:' + (r.uid || '?') + ' · ' + itemsDone + ' item · state dipersist'); /* r42 */
        } else {
          LOGE('/users/items FAILED!!! · username:' + (r.username || uname) + ' · state belum ada (karakter belum pernah masuk game)');
        }
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ ok: true, user: { username: r.username, uid: String(r.uid || ''), created: r.created || '', lastLogin: r.lastLogin || '' }, items: itemsDone }));
    });
  }
  if (url === '/users/delete' && req.method === 'POST') {
    return readJSON(function (je, jo) {
      if (je) { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: false, error: 'body is not JSON' })); }
      var SU = userStore(), uname = String((jo && jo.username) || '');
      if (!SU.listAccounts) { LOGE('/users/delete FAILED!!! · ' + storeErr(SU)); res.writeHead(500, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: false, error: storeErr(SU) })); }
      if (!uname) { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: false, error: 'username empty' })); }
      var r = SU.deleteAccount(uname);
      if (!r) { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: false, error: 'user not found' })); }
      if (r.protected) { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: false, error: 'guest default (uid:1001) protected' })); }
      LOG('/users/delete SUCCESS!!! · username:' + uname + ' · uid:' + r.uid + ' · ' + r.moved.length + ' file → .trash'); /* r42 */
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ ok: true, uid: r.uid, moved: r.moved.length }));
    });
  }
  if (url === '/export' && req.method === 'POST') {
    /* R35→R40 (owner: "log baru muncul di sistem/debug/log.txt setelah export" +
       "tidak boleh mencetak log sebagai file kecuali saya export") — SATU-SATUNYA
       saat log ditulis ke file: isi = log sesi (memori) SAJA. Hash+teks Ekspor
       dicatat → penjaga 10 detik (index-native.js) membiarkan file ini utuh dan
       membuang baris [client-java] mesin yang menyusul. */
    var eb = collectBlocks();
    var etxt = eb.join('');
    try {
      FS.writeFileSync(__LOGFILE, etxt);
      global.MODLOGFILEH = CRYPTO.createHash('sha1').update(etxt).digest('hex');
      global.MODLOGFILETXT = etxt;
    } catch (e) { }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store, max-age=0' });
    return res.end(JSON.stringify({ ok: true, entries: eb.length, bytes: Buffer.byteLength(etxt), note: 'sistem/debug/log/log.txt written' }));
  }
  if (url === '/clear' && req.method === 'POST') {
    /* R33 (owner: "fungsi clear log apa kalau log.txt gk ikut bersih.. di pecet
       yaa tetep aja muncul log yg di bersihkan") — tombol Bersihkan panel kini
       MENGKOSONGKAN log.txt betulan; entri lama tidak muncul kembali.
       appendFileSync tiap komponen membuka-tutup file per baris — truncasi aman,
       penulisan berikutnya normal. Penghitung error/warn panel ikut nol. */
    if (global.MODLOG) global.MODLOG.length = 0; /* r35: memori sesi ikut kosong */
    global.MODLOGFILETXT = ''; global.MODLOGFILEH = ''; /* r40: setelah Bersihkan penjaga bebas mengosongkan file */
    try { FS.writeFileSync(__LOGFILE, ''); } catch (e) { } /* sisa Ekspor/baris java ikut kosong */
    S.err = 0; S.warn = 0;
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store, max-age=0' });
    return res.end(JSON.stringify({ ok: true }));
  }
  if (url === '/restart' && req.method === 'POST') {
    LOG('restart SUCCESS!!! · wait 2000ms · exit'); /* r42 */
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, note: 'service exits in 2s — reconnects automatically once console is online' }));
    setTimeout(function () { process.exit(0); }, 2000);
    return;
  }
  res.writeHead(404); res.end('404');
});

/* panel :4000 — tunggu port lepas dari fallback Java, bind SEKALI saja (anti dobel). */
var __panelTries = 0, __panelReady = false;
function __panelBind() {
  if (__panelReady) return;
  hs.listen(CFGD.port, CFGD.host || '0.0.0.0', function () {
    if (__panelReady) return;
    __panelReady = true;
    LOG("debug server :" + CFGD.port + " online SUCCESS!!! · api:/console + /net + /status + /users + /config + /export + /clear + /restart · report:" + ((CFGD && CFGD['port-report']) || 9005), 'SISTEM'); /* r45: nama + peran pusat · r47: daftar api + report = endpoint asli file ini · r108 dipulihkan (owner: bukan di hapus tapi di perjelas) */
  });
}
hs.on('error', function (e) {
  if (e && e.code === 'EADDRINUSE' && !__panelReady && __panelTries < 150) {
    __panelTries++;
    LOGV("debug :" + CFGD.port + " EADDRINUSE · port used by previous process · wait 2000ms · Retry " + __panelTries, 'SISTEM');
    setTimeout(__panelBind, 2000);
  } else if (!__panelReady) {
    LOGE('debug listen FAILED!!! · ' + e.message, 'SISTEM');
  }
});
__panelBind();

/* penerima laporan klien :9005 — R18: TANPA arsip terpisah (client-report.log dihapus);
   R33 (owner: "kok lognya pecah gak full?"): laporan bug JS = SATU entri log.txt UTUH —
   header + stack penuh + isi JSON penuh, TANPA slice/potongan. Klasifikasi: path
   /js-error → laporan bug JS klien (window.onerror/unhandledrejection); noise analitik
   (ThinkingAnalytics dll) → verbose; sisanya → [ERROR]. */
var RPORT = (CFGD && CFGD['port-report']) || 9005;
var NOISE = /ThinkingAnalytics|ThinkingData|te\.sjflare|collect\.|analytics|adjust\.com|appsflyer|facebook\.com|googleapis|doubleclick/i;
/* R29 DEDUP — satu kejadian = satu entri (owner: log lama "jelas bikin sesat").
   404 aset di :9000 sudah punya entrinya sendiri (⚠️); egret lalu mengirim gema
   "Downloading X FAILED. errorCode: 404" (console.error) DAN "文件加载失败:X"
   (promise) ke :9005 → logger lama mencatat 3 entri [ERROR] + 2 blok JSON penuh
   untuk SATU gambar hilang (bukti log HP r28: 6 file 404 = 18 entri — tab ERROR
   penuh tekstur, bug asli tenggelam). Kini gema yang cocok dengan 404 20 dtk
   terakhir = 1 baris INFO per resource (sisanya dihitung), dan bug klien yang
   sama berulang ≤15 dtk tidak membuat entri baru. */
var __DUP = {}, __ECHO404 = {};
function dupKey(kind, msg) { return kind + '|' + msg.slice(0, 100); }
function dupSeen(k) { // true = bug identik sudah menjadi entri dalam 15 dtk terakhir
  var now = Date.now(), d = __DUP[k];
  if (d && now - d.t < 15000) { d.n++; return true; }
  __DUP[k] = { t: now, n: 1 };
  return false;
}
function hit404(name) { // resource ini pernah 404 di :9000 dalam 20 dtk terakhir?
  var t = global.__404RECENT && global.__404RECENT[name];
  return !!(t && Date.now() - t < 20000);
}
function echo404(name) { // true = gema PERTAMA untuk resource ini (boleh 1 baris); selalu dihitung
  S.echo = (S.echo || 0) + 1;
  if (!(name in __ECHO404)) { __ECHO404[name] = 1; return true; }
  __ECHO404[name]++;
  return false;
}
var rpt = HTTP.createServer(function (req, res) {
  var chunks = [];
  req.on('data', function (b) { chunks.push(b); });
  req.on('end', function () {
    var body = Buffer.concat(chunks).toString('utf8');
    S.report++;
    if (req.url.indexOf('/js-error') === 0) {
      S.jserr++;
      var kind = '-', msg = '-', src = '-', stack = '', j = null;
      try { j = JSON.parse(body); kind = j.kind || '-'; msg = String(j.msg || ''); src = String(j.src || '');
        if (j.stack) stack = String(j.stack); } catch (e) { msg = body; } /* r33: FULL tanpa potongan */
      if (NOISE.test(msg + src + stack)) {
        LOGV('kind:' + kind + ' · ' + msg, 'sdk-server');
      } else {
        var m404 = /^Downloading (\S+) FAILED\. errorCode: ?404/.exec(msg);
        var p404 = /文件加载失败[:：](\S+)/.exec(msg);
        var name404 = (m404 && m404[1]) || (p404 && p404[1]) || null;
        if (name404 && hit404(name404)) {
          /* gema 404: entri ⚠️-nya sudah ada dari :9000 — cukup 1 baris INFO */
          if (echo404(name404)) LOGE(String(msg), 'sdk-server'); /* r33: FULL · r113: gema 404 = ERROR merah (owner) — sejajar gate */
        } else if (dupSeen(dupKey(kind, msg))) {
          /* bug identik berulang ≤15 dtk — entrinya sudah ada, jangan banjiri panel */
        } else {
          /* r33 FULL (owner: "kok lognya pecah gak full?") — SATU entri utuh:
             header + stack penuh + isi laporan penuh — NOL potongan, NOL file terpisah
             r92: label [ client ] — laporan ini datang dari game client, bukan node */
          LOGE('kind:' + kind + ' FAILED!!! · ' + msg + (src ? ' @ ' + src.split('/').pop() : '') +
            (stack ? '\n' + stack : '') + '\nfull: ' + body, 'sdk-server');
        }
      }
    } else if (/\/error\/battle\/client/.test(req.url)) {
      /* r92 — LAPORAN BATTLE CLIENT ke bahasa game (owner: "dari sekian banyak log
         report.. 1 pun tidak ada tidak muncul di log ini") — dulu barisnya cuma
         "client report SUCCESS!!! · url:... · bytes:N" (konten dibuang). Payload
         = bentuk ASLI reportBattlleLog main.min.js: {gameModel, channel, serverId,
         userId, errorRecord, battleId, error}. Kini diemit SATU entri utuh ber-key
         (battleId/userId/serverId/gameModel jadi tabel k:v; errorRecord + error
         JSON utuh sebagai baris lanjutan — parser panel membongkarnya jadi tabel).
         battleId sama ≤15 dtk = ulangan, tidak buat entri baru (dedup r29). */
      var b92 = null;
      try { b92 = JSON.parse(body); } catch (e) { }
      if (b92 && (b92.battleId || b92.errorRecord || b92.error)) {
        var key92 = 'battle|' + String(b92.battleId || '') + '|' + String(b92.error ? JSON.stringify(b92.error) : '');
        if (!dupSeen(key92)) {
          LOGE('reportBattlleLog FAILED!!! · battleId:' + (b92.battleId !== undefined ? b92.battleId : '-') +
            ' · userId:' + (b92.userId !== undefined ? b92.userId : '-') +
            ' · serverId:' + (b92.serverId !== undefined ? b92.serverId : '-') +
            ' · gameModel:' + (b92.gameModel || '-') +
            (b92.channel ? ' · channel:' + b92.channel : '') +
            (b92.error ? '\nerror:' + JSON.stringify(b92.error) : '') +
            (b92.errorRecord ? '\nerrorRecord:' + JSON.stringify(b92.errorRecord) : '') +
            '\nreportBattlleLog full: ' + body, 'sdk-server');
        }
      } else {
        LOG('report SUCCESS!!! · url:' + req.url + ' · bytes:' + body.length, 'sdk-server');
      }
    } else if (/error|exception|crash|fail/i.test(body)) {
      LOG('report SUCCESS!!! · url:' + req.url + ' · bytes:' + body.length, 'sdk-server');
    } else {
      LOGV('report SUCCESS!!! · url:' + req.url + ' · bytes:' + body.length, 'sdk-server');
    }
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ok');
  });
});
var __rptReady = false;
  rpt.on('error', function (e) { if (!__rptReady) LOGE('debug report :' + RPORT + ' listen FAILED!!! · ' + e.message); });
rpt.listen(RPORT, (CFGD && CFGD.host) || '127.0.0.1', function () {
  if (__rptReady) return;
  __rptReady = true;
  LOGV("debug online · :" + RPORT + " · report", 'SISTEM'); /* r42 */
});

};
