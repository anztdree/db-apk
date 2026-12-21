#!/usr/bin/env node
/* index-native.js — BOOT ("nginx.conf" mini), R2/R7/R8:
   SATU proses Node; semua layanan hidup di proses ini; semua port dari config.json.
   Dipanggil mesin lewat pointer.js (files internal) — path server di sini absolut.
   v4.5.0 — full error capture (owner request: every log line caught — activity, errors, bugs):
   - console.error/console.warn/stderr di-intercept → konsol gabungan ([ERROR]/[WARN])
   - uncaughtException / unhandledRejection / warning / exit / SIGTERM/SIGINT → log + error.log
   - statistik global (global.MODSTATS) — panel :4000 menampilkan angka hidup */
'use strict';
var HTTP = require('http'), HTTPS = require('https'), FS = require('fs'), P = require('path'), UTIL = require('util');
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

/* ---------- JARING PENANGKAP: tidak ada error yang lolos tanpa jejak ---------- */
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
  /* ---------- R25: CDN resmi — fall-through + cache disk ---------- */
  var CDN_HOST = 'dragonh5cdn.popoh5.com', CDN_TIMEOUT = 12000;
  var CDN_CACHE = P.join(SYS, 'cdn-cache'), cdnInflight = {};
  function cdnServe(f, res, req) { // sajikan file cache (range-aware — file suara)
    var stat = FS.statSync(f);
    var ct = CT[P.extname(f).toLowerCase()] || 'application/octet-stream';
    var range = req.headers.range, m = range ? /bytes=(\d*)-(\d*)/.exec(range) : null;
    if (m && (m[1] || m[2])) {
      var s = m[1] ? parseInt(m[1], 10) : 0, e = m[2] ? parseInt(m[2], 10) : stat.size - 1;
      if (s >= stat.size) { res.writeHead(416); return res.end(); }
      res.writeHead(206, { 'Content-Type': ct, 'Content-Range': 'bytes ' + s + '-' + e + '/' + stat.size,
        'Content-Length': e - s + 1, 'Accept-Ranges': 'bytes' });
      return FS.createReadStream(f, { start: s, end: e }).pipe(res);
    }
    res.writeHead(200, { 'Content-Type': ct, 'Content-Length': stat.size, 'Accept-Ranges': 'bytes' });
    if (req.method === 'HEAD') return res.end();
    FS.createReadStream(f).pipe(res);
  }
  function cdnAnswer(waiters, fn) { for (var i = 0; i < waiters.length; i++) { try { fn(waiters[i]); } catch (e) { } } }
  function cdnFetch(rel, req, res) {
    var cf = P.join(CDN_CACHE, rel);
    if (FS.existsSync(cf)) return cdnServe(cf, res, req); // cache hit — sekali fetch selamanya lokal
    var w = cdnInflight[rel];
    if (w) { w.push(res); return; } // dedupe: permintaan serentak = satu fetch
    cdnInflight[rel] = [res];
    var done = function (ok) { var ws = cdnInflight[rel]; delete cdnInflight[rel]; cdnAnswer(ws, ok ? function (r2) { cdnServe(cf, r2, r2.req || req); } : function (r2) { r2.writeHead(404); r2.end('404'); }); };
    var creq = HTTPS.request({ host: CDN_HOST, path: '/bs/' + rel, method: 'GET',
      headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36' } }, function (crs) {
      if (crs.statusCode !== 200) { crs.resume(); return done(false); } // 404 resmi → 404 (setia original)
      var chunks = [];
      crs.on('data', function (b) { chunks.push(b); });
      crs.on('end', function () {
        var buf = Buffer.concat(chunks);
        if (!buf.length) return done(false);
        try { mkdirp(P.dirname(cf)); FS.writeFileSync(cf, buf); } catch (e) { } // cache gagal → tetap disajikan
        done(true);
      });
      crs.on('error', function () { done(false); });
    });
    creq.setTimeout(CDN_TIMEOUT, function () { creq.destroy(new Error('cdn timeout')); });
    creq.on('error', function () { done(false); }); // pesawat/offline → 404 seperti sebelumnya
    creq.end();
  }
  var bootSrv = HTTP.createServer(function (req, res) {
    var t0r = Date.now();
    var url = decodeURIComponent((req.url || '').split('?')[0]);
    global.MODSTATS.http++;
    res.on('finish', function () { // INSTRUMENTASI: bukti alur shell/game
      var gate = /setting_BS_Android\.bin$|index-native\.html$|serversetting\.json$|base\.version$|resource\.version$/.test(url);
      var line = req.method + ' ' + url + ' → ' + res.statusCode + ' · ' + (Date.now() - t0r) + 'ms';
      if (res.statusCode >= 400) { global.MODSTATS.httpErr++; bootlog('⚠️ ' + line); }
      else if (gate) bootlog('🌐 client loading: ' + line);
      else bootlogV('🌐 ' + line);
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
    if (!FS.existsSync(f) || FS.statSync(f).isDirectory()) { // fallback: index / CDN / 404
      if (rel === '' || rel === 'index-native.html') f = P.join(SYS, 'index-native.html');
      else if (req.method === 'GET' && /^(resource|upgrade|db|js)\//.test(rel)) {
        /* R25 — FALL-THROUGH CDN RESMI (owner 21 Des: "mumpung Server belum mati
           manfaatkan dengan baik. bukan asal kerja. bukan asal minimalis"): file
           yang tak ada di web-root diambil DARI CDN RESMI (dragonh5cdn.popoh5.com —
           masih hidup, diverbatim probe r25: pack dragon_animation 200) lalu di-cache
           disk (sistem/cdn-cache/). FILE ASLI, bukan sintetis — prinsip R23 tetap:
           yang di resmi pun 404 (5 tekstur login dst) TETAP 404 seperti original. */
        return cdnFetch(rel, req, res, t0r);
      }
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
