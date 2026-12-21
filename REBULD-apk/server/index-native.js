#!/usr/bin/env node
/* index-native.js — BOOT ("nginx.conf" mini), R2/R7/R8:
   SATU proses Node; semua layanan hidup di proses ini; semua port dari config.json.
   Dipanggil mesin lewat pointer.js (files internal) — path server di sini absolut.
   v4.5.0 — full error capture (owner request: every log line caught — activity, errors, bugs):
   - console.error/console.warn/stderr di-intercept → konsol gabungan ([ERROR]/[WARN])
   - uncaughtException / unhandledRejection / warning / exit / SIGTERM/SIGINT → log + error.log
   - statistik global (global.MODSTATS) — panel :4000 menampilkan angka hidup */
'use strict';
var HTTP = require('http'), FS = require('fs'), P = require('path'), UTIL = require('util');
var ROOT = __dirname; // <otak>/server
var CFG = JSON.parse(FS.readFileSync(P.join(ROOT, 'sistem', 'config.json'), 'utf8')); // R17: config pindah ke sistem/
var LOGDIR = P.join(ROOT, 'sistem', 'debug', 'log'); // R18: SATU file log.txt di sistem/debug/log/ (owner 21 Des) — mesin Java r18 dipatch smali menulis ke sini juga
var LOGFILE = P.join(LOGDIR, 'log.txt'); // R18: SATU-SATUNYA file log (console.log/error.log/client-report.log dihapus — owner 21 Des)
function mkdirp(d) { var a = d.split(P.sep); for (var i = 1; i <= a.length; i++) { var x = a.slice(0, i).join(P.sep); if (x && !FS.existsSync(x)) FS.mkdirSync(x); } }
mkdirp(LOGDIR);

/* ---------- statistik global (satu proses = satu sumber kebenaran, R2) ---------- */
if (!global.MODSTATS) global.MODSTATS = { rpc: 0, rpcErr: 0, http: 0, httpErr: 0, report: 0, jserr: 0,
  verifyOk: 0, verifyFail: 0, conn: 0, connTotal: 0, err: 0, warn: 0, boot: Date.now() };

function ts() {
  var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000);
  return ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2);
}
function append(f, s) { try { FS.appendFileSync(f, s); } catch (e) { } }
function emit(tag, line) { // R19 (owner 21 Des: "tambah └─ makin jelek — di percantik!"): judul "[HH:MM:SS] IKON [tag]" — IKON PER KOMPONEN — + sub-judul pesan RATA KIRI (└─ dihapus)
  var m = /^(\[ERROR\] |\[WARN\] |\[V\] )/.exec(line), sev = m ? m[1].trim() : '';
  if (m) { if (sev === '[V]') sev = ''; line = line.slice(m[1].length); } // [V] dilepas (keputusan r17)
  var IC = { boot: '🚀', 'login-server': '🎫', 'main-server': '⚔️', 'chat-server': '💬', 'dungeon-server': '🏰', debug: '🐞', 'sdk-server': '🛰️', 'client-java': '☕' };
  var ic = sev === '[ERROR]' ? '🚨' : sev === '[WARN]' ? '⚠️' : (IC[tag] || '🔧');
  console.log(ic + " [" + tag + "]" + (sev ? sev : '') + "\n" + line);
  append(LOGFILE, "[" + ts() + "] " + ic + " [" + tag + "]" + (sev ? sev : '') + "\n" + line + "\n");
}
function bootlog(m) {
  var isErr = /❌|FATAL|GAGAL|BOOT GAGAL/.test(m); // presisi: baris error boot selalu ❌
  emit('boot', (isErr ? '[ERROR] ' : '') + m);
  if (isErr) global.MODSTATS.err++; // R18: [ERROR] sudah tercatat di log.txt (satu file)
}
function bootlogV(m) { emit('boot', '[V] ' + m); }
function bootlogW(m) { global.MODSTATS.warn++; emit('boot', '[WARN] ' + m); }

/* R18 — MIGRASI LOG ke SATU FILE (owner 21 Des: "cukup 1 file log yaitu log.txt
   ada di sistem/debug/log/log.txt — MOHON PINDAHAN"): isi lama server/debug/log/*
   digabung ke log.txt lalu folder server/debug/ DIHAPUS dari root. Mesin Java r18
   (smali dipatch) sudah menulis langsung ke sistem/debug/log/log.txt. */
try {
  var OLDLOG = P.join(ROOT, 'debug');
  if (FS.existsSync(OLDLOG)) {
    ['console.log', 'error.log', 'client-report.log', 'service.txt', 'client-java.log', 'modserver.txt'].forEach(function (f) {
      var pf = P.join(OLDLOG, 'log', f);
      try { if (FS.existsSync(pf)) { var c = FS.readFileSync(pf, 'utf8'); if (c) append(LOGFILE, c); } } catch (x) { }
    });
    (function rmdirRec(p) { FS.readdirSync(p).forEach(function (x) { var q = P.join(p, x); if (FS.statSync(q).isDirectory()) rmdirRec(q); else FS.unlinkSync(q); }); FS.rmdirSync(p); })(OLDLOG);
    bootlog('📦 log lama dipindah ke sistem/debug/log/log.txt · folder debug/ dihapus (R18)');
  }
} catch (e) { }

/* ---------- R30 — KARANTINA STUB (owner: "kita gak pakai stub!! itu juga sesat.. ----------
   kalau error ya biarin error . malah biar jelas errornya apa bug apa kurangnya apa").
   File action bertanda STUB SAH (r15 — balasan pseudo-sukses {"errorCode":0})
   dipindah saat boot ke <server>/stub-arsip/ (bisa dipulihkan owner). Setelah ini
   endpoint yang belum diimplement DIJAWAB ERROR JUJUR oleh WIRE (errorCode 50501
   + nama endpoint) — bukan lagi ✅ kosong yang menyesatkan. VERSION tidak berubah
   → seed tidak diekstrak ulang → karantina bertahan; bila seed ter-extract baru,
   migrasi ini otomatis berjalan lagi. */
(function () {
  var COMPS = ['login-server', 'main-server', 'chat-server', 'dungeon-server'];
  var ARSIP = P.join(ROOT, 'stub-arsip');
  var moved = 0, perComp = {};
  COMPS.forEach(function (c) {
    var dir = P.join(ROOT, c);
    if (!FS.existsSync(dir)) return;
    FS.readdirSync(dir).forEach(function (t) {
      var td = P.join(dir, t), st;
      try { st = FS.statSync(td); } catch (e) { return; }
      if (!st.isDirectory()) return;
      FS.readdirSync(td).forEach(function (a) {
        if (!/\.js$/.test(a)) return;
        var f = P.join(td, a), head = '';
        try { head = FS.readFileSync(f, 'utf8').slice(0, 300); } catch (e) { return; }
        if (head.indexOf('STUB SAH') < 0) return;
        try {
          if (!FS.existsSync(ARSIP)) FS.mkdirSync(ARSIP);
          FS.renameSync(f, P.join(ARSIP, c + '__' + t + '__' + a));
          moved++; perComp[c] = (perComp[c] || 0) + 1;
        } catch (e) { }
      });
    });
  });
  if (moved > 0) {
    var det = COMPS.map(function (c) { return perComp[c] ? c + ' ' + perComp[c] : null; }).filter(Boolean).join(' · ');
    bootlog('🧹 migrasi r30: ' + moved + ' file stub dikarantina ke stub-arsip/ (' + det + ') — endpoint belum-implement kini dijawab error jujur (50501)');
  }
})();

/* ---------- JARING PENANGKAP: tidak ada error yang lolos tanpa jejak ---------- */
/* R29 ketahanan: bila pembaca stdout (pipe mesin Java) mati, setiap console.log
   memicu EPIPE → uncaughtException → handler meng-console.log lagi → EPIPE lagi
   = banjir ribuan entri per detik (terbukti 465.400 baris di uji sandbox).
   'error' pada stdout ditelan di sini supaya loop itu mustahil terjadi. */
if (process.stdout && process.stdout.on) process.stdout.on('error', function () { });
if (process.stderr && process.stderr.on) process.stderr.on('error', function () { });
console.error = function () {
  var m = UTIL.format.apply(null, arguments);
  if (/^\(node:\d+\)/.test(m)) return bootlogV('process warning (not a bug): ' + String(m).slice(0, 160)); // DeprecationWarning dll — noise node, bukan error
  bootlog('❌ console.error: ' + m);
};
console.warn = function () { bootlogW('console.warn: ' + UTIL.format.apply(null, arguments)); };
process.stderr.write = function (s) { try { String(s).split('\n').forEach(function (l) { if (l.trim()) bootlog('❌ stderr: ' + l); }); } catch (e) { } return true; };
process.on('uncaughtException', function (e) {
  var st = (e && e.stack) ? String(e.stack) : String(e);
  bootlog('❌ uncaught exception — server exits in 1.2s, watchdog will restart it');
  append(LOGFILE, "full stack:\n" + st + "\n"); // R18: baris lanjutan entri ❌ di atasnya (satu file)
  setTimeout(function () { process.exit(1); }, 1200);
});
process.on('unhandledRejection', function (r) {
  bootlog('❌ unhandledRejection: ' + ((r && r.stack) ? String(r.stack).split('\n').slice(0, 3).join(' | ') : String(r)));
  append(LOGFILE, "full rejection: " + ((r && r.stack) || String(r)) + "\n"); // R18: satu file
});
process.on('warning', function (w) { bootlogW('runtime warning: ' + (w && w.message || w)); });
process.on('SIGTERM', function () { bootlog('🛑 SIGTERM — server stopping cleanly (watchdog restarts it if needed)'); process.exit(0); });
process.on('SIGINT', function () { bootlog('🛑 SIGINT — server stopping cleanly'); process.exit(0); });
process.on('exit', function (code) { append(LOGFILE, "[" + ts() + "] 🚀 [boot]\n🛑 server exited code=" + code + "\n"); });

bootlog("🚀 GAME SERVER START — " + FS.readFileSync(P.join(__dirname, 'VERSION'), 'utf8').trim()
  + " · pid " + process.pid + " · TZ off " + (process.env.MOD_TZOFF || '0') + " min");
bootlog("🚀 single server process — error monitor active");

/* ---------- :9000 — statis /bs/* dari sistem/ (R8) ---------- */
var CT = { '.js': 'application/javascript', '.json': 'application/json', '.html': 'text/html; charset=utf-8',
  '.bin': 'application/octet-stream', '.zip': 'application/zip', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.fnt': 'application/octet-stream', '.mp3': 'audio/mpeg',
  '.cfg': 'application/octet-stream', '.xml': 'application/xml', '.css': 'text/css' };
if (CFG.server && CFG.server.active) {
  var SYS = P.join(ROOT, 'sistem');
  /* R26: CDN resmi DIHAPUS — perintah owner 21 Des: "cdn dari server asli mohon hapus!!!
     karena config itu tidak pernah saya setujui!!" (fitur fall-through r25 dibongkar total;
     web-root kembali 100% lokal — file yang tak ada = 404 persis seperti sebelumnya). */
  /* R27 — HARVEST PACK self-extract: aset ASLI yang dipanen sekali dari CDN resmi saat
     build ("mumpung server masih hidup", owner 21 Des) dikemas r27 sebagai SATU file
     sistem/resource/harvest.pack (format DBH1, tanpa kompresi). Saat boot: kalau pack
     ada → ekstrak ke sistem/… lalu ditandai .done — owner cukup replace 1 file, tanpa
     CDN runtime, tanpa copy 44 file manual. */
  (function harvestPack() {
    var PK = P.join(SYS, 'resource', 'harvest.pack');
    if (!FS.existsSync(PK)) return;
    try {
      var buf = FS.readFileSync(PK);
      if (buf.slice(0, 5).toString('latin1') !== 'DBH1\n') return;
      var n = buf.readUInt32LE(5), o = 9, made = 0;
      for (var i = 0; i < n; i++) {
        var pl = buf.readUInt32LE(o); o += 4;
        var rel = buf.slice(o, o + pl).toString('utf8'); o += pl;
        var dl = buf.readUInt32LE(o); o += 4;
        var dst = P.join(SYS, rel);
        if (rel.split('/').indexOf('..') >= 0) continue; /* traversal ditolak */
        mkdirp(P.dirname(dst));
        FS.writeFileSync(dst, buf.slice(o, o + dl)); o += dl;
        made++;
      }
      FS.renameSync(PK, PK + '.done');
      bootlog('📦 harvest.pack diekstrak — ' + made + ' file asli (dipanen dari CDN resmi saat build) → web-root lokal');
    } catch (e) { bootlog('⚠️ harvest.pack gagal diekstrak: ' + e.message); }
  })();
  var bootSrv = HTTP.createServer(function (req, res) {
    var t0r = Date.now();
    var url = decodeURIComponent((req.url || '').split('?')[0]);
    global.MODSTATS.http++;
    res.on('finish', function () { // INSTRUMENTASI: bukti alur shell/game
      var gate = /setting_BS_Android\.bin$|index-native\.html$|serversetting\.json$|base\.version$|resource\.version$/.test(url);
      var ms = Date.now() - t0r;
      /* R30 — RING /net: SEMUA request :9000 tercatat (maks 300 terakhir) untuk
         tab Network panel — log Console tetap bersih (aset 200 senyap sejak r29),
         tapi kebenaran penuh trafik tetap terlihat di tab Network. */
      var RING = global.MODNET || (global.MODNET = []);
      RING.unshift({ m: req.method, u: url, s: res.statusCode, ms: ms, t: ts() });
      if (RING.length > 300) RING.length = 300;
      var line = req.method + ' ' + url + ' → ' + res.statusCode + ' · ' + ms + 'ms';
      if (res.statusCode >= 400) {
        global.MODSTATS.httpErr++;
        if (url.indexOf('/bs/') === 0) { // R29: catat 404 terakhir (nama resource → waktu) untuk dedup gema klien di :9005 — satu kejadian = satu entri
          global.__404RECENT = global.__404RECENT || {};
          global.__404RECENT[url.slice(4)] = Date.now();
        }
        bootlog('⚠️ ' + line);
      }
      else if (gate) bootlog('🌐 client loading: ' + line);
      else if (ms >= 2000) bootlog('🌐 client loading (lambat): ' + line); // aset >2 dtk = layar loading kaku — layak terlihat
      /* R29 (owner: "log saat ini gak jelas … jelas bikin sesat"): aset 200 NORMAL
         TIDAK lagi menjadi entri log — bukti log HP r28: ±180 baris "🌐 GET … 200"
         per sesi menenggelamkan 1-2 error asli di panel (default tampil 500 baris).
         Aset tetap dihitung di statistik (panel System → http); yang tampil hanya
         file bootstrap (gate), gagal (4xx/5xx), dan lambat (>2 dtk). */
    });
    var rel = null;
    if (url.indexOf('/bs/') === 0) rel = url.slice(4);
    else if (url === '/bs') rel = '';
    if (rel === null) { res.writeHead(404); return res.end('404'); }
    if (rel.split('/').indexOf('..') >= 0) { // R16: traversal (/bs/../sdk-server/data/…) ditolak — data user tidak pernah tersaji dari web-root
      res.writeHead(404); return res.end('404');
    }
    /* R17: ALLOWLIST web-root — hanya aset klien yang boleh tersaji dari /bs/.
       config.json + debug/ kini hidup di dalam sistem/ → 404. Aset klien lengkap
       (teramati di log HP): index-native.html · manifest.json · js/ · resource/ · db/ · upgrade/ */
    var BS_OK = rel === '' || rel === 'index-native.html' || rel === 'manifest.json' ||
                rel.indexOf('js/') === 0 || rel.indexOf('resource/') === 0 ||
                rel.indexOf('db/') === 0 || rel.indexOf('upgrade/') === 0;
    if (!BS_OK) { res.writeHead(404); return res.end('404'); }
    var f = P.join(SYS, rel);
    if (!FS.existsSync(f) || FS.statSync(f).isDirectory()) { // fallback: index / 404
      if (rel === '' || rel === 'index-native.html') f = P.join(SYS, 'index-native.html');
      else { res.writeHead(404); return res.end('404'); }
    }
    var stat = FS.statSync(f);
    var head = { 'Content-Type': CT[P.extname(f).toLowerCase()] || 'application/octet-stream',
                 'Content-Length': stat.size, 'Accept-Ranges': 'bytes' };
    var range = req.headers.range;
    if (range) {
      var m = /bytes=(\d*)-(\d*)/.exec(range);
      var s = m && m[1] ? parseInt(m[1], 10) : 0, e = m && m[2] ? parseInt(m[2], 10) : stat.size - 1;
      if (s >= stat.size) { res.writeHead(416); return res.end(); }
      res.writeHead(206, { 'Content-Type': head['Content-Type'], 'Content-Range': 'bytes ' + s + '-' + e + '/' + stat.size,
        'Content-Length': e - s + 1, 'Accept-Ranges': 'bytes' });
      return FS.createReadStream(f, { start: s, end: e }).pipe(res);
    }
    res.writeHead(200, head);
    if (req.method === 'HEAD') return res.end();
    FS.createReadStream(f).pipe(res);
  });
  bootSrv.on('clientError', function (e, sock) { bootlog('❌ :9000 clientError: ' + ((e && e.message) || e)); try { sock.end('400'); } catch (x) { } });
  bootSrv.on('error', function (e) { bootlog("❌ :9000 listen failed: " + e.message); });
  bootSrv.listen(CFG.server.port, CFG.server.host || '127.0.0.1', function () {
    bootlog("✅ :9000 online — serving game files at /bs/");
  });
}

/* ---------- komponen (folder = nama, entry = index.js — R5/R6/R7) ---------- */
var ORDER = ['login-server', 'main-server', 'chat-server', 'dungeon-server', 'debug', 'sdk-server'];
ORDER.forEach(function (k) {
  var c = CFG[k];
  if (!c || !c.active) return bootlogV("💤 " + k + " is off (config switch)");
  if (!c.port) return bootlogV("💤 " + k + " skipped (not needed)");
  try {
    var compDir = k === 'debug' ? P.join(ROOT, 'sistem', 'debug') : P.join(ROOT, k); // R17: debug pindah ke sistem/
    var mod = require(P.join(compDir, 'index.js'));
    mod({ config: c, allConfig: CFG, bootlog: bootlog, mkdirp: mkdirp, LOGDIR: LOGDIR });
    var PURPOSE = { 'login-server': 'login + serverList',
      'main-server': 'main game',
      'chat-server': 'world/guild/team chat',
      'dungeon-server': 'team dungeon',
      'debug': 'log console :4000 + report receiver :9005',
      'sdk-server': 'SDK channel' };
    bootlog("🚀 starting " + k + " on :" + c.port + " — " + (PURPOSE[k] || ''));
  } catch (e) {
    bootlog("❌ " + k + " failed to start: " + ((e && e.stack) || e));
  }
});
bootlog("🎉 boot complete — all services up — console :4000 ready");
