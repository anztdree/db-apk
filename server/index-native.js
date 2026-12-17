#!/usr/bin/env node
/* index-native.js — BOOT OTAK ("nginx.conf" mini), R2/R7/R8:
   SATU proses Node; semua layanan hidup di proses ini; semua port dari config.json.
   Dipanggil mesin lewat pointer.js (files internal) — path otak di sini absolut. */
'use strict';
var HTTP = require('http'), FS = require('fs'), P = require('path');
var ROOT = __dirname; // <otak>/server
var CFG = JSON.parse(FS.readFileSync(P.join(ROOT, 'config.json'), 'utf8'));
var LOGDIR = P.join(ROOT, 'debug', 'log');
function mkdirp(d) { var a = d.split(P.sep); for (var i = 1; i <= a.length; i++) { var x = a.slice(0, i).join(P.sep); if (x && !FS.existsSync(x)) FS.mkdirSync(x); } }
mkdirp(LOGDIR);
function bootlog(m) {
  var l = "[" + new Date().toISOString() + "] " + m;
  console.log("[boot] " + m);
  try { FS.appendFileSync(P.join(LOGDIR, 'server.log'), l + "\n"); } catch (e) { }
}
bootlog("=== BOOT OTAK mulai (satu proses, R2) ===");

/* ---------- :9000 — statis /bs/* dari sistem/ (R8) ---------- */
var CT = { '.js': 'application/javascript', '.json': 'application/json', '.html': 'text/html; charset=utf-8',
  '.bin': 'application/octet-stream', '.zip': 'application/zip', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.fnt': 'application/octet-stream', '.mp3': 'audio/mpeg',
  '.cfg': 'application/octet-stream', '.xml': 'application/xml', '.css': 'text/css' };
if (CFG.server && CFG.server.aktif) {
  var SYS = P.join(ROOT, 'sistem');
  var bootSrv = HTTP.createServer(function (req, res) {
    var url = decodeURIComponent((req.url || '').split('?')[0]);
    var rel = null;
    if (url.indexOf('/bs/') === 0) rel = url.slice(4);
    else if (url === '/bs') rel = '';
    if (rel === null) { res.writeHead(404); return res.end('404'); }
    var f = P.join(SYS, rel);
    if (!FS.existsSync(f) || FS.statSync(f).isDirectory()) { // fallback: index / 404
      if (rel === '' || rel === 'index-native.html') f = P.join(SYS, 'index-native.html');
      else { bootlog('404 ' + url); res.writeHead(404); return res.end('404'); }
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
  bootSrv.on('error', function (e) { bootlog("server statik GAGAL: " + e.message); });
  bootSrv.listen(CFG.server.port, CFG.server.host || '127.0.0.1', function () {
    bootlog("server :" + CFG.server.port + " SIAP — menyajikan sistem/ di URL /bs/ (R8)");
  });
}

/* ---------- komponen (folder = nama, entry = index.js — R5/R6/R7) ---------- */
var ORDER = ['login-server', 'main-server', 'chat-server', 'dungeon-server', 'log-server', 'debug', 'sdk-server'];
ORDER.forEach(function (k) {
  var c = CFG[k];
  if (!c || !c.aktif) return bootlog(k + ": MATI (saklar config)");
  if (!c.port) return bootlog(k + ": dilewati (port null — menunggu bukti)");
  try {
    var mod = require(P.join(ROOT, k, 'index.js'));
    mod({ config: c, allConfig: CFG, bootlog: bootlog, mkdirp: mkdirp, LOGDIR: LOGDIR });
    bootlog(k + " memulai :" + c.port + (c.host ? " (host " + c.host + ")" : ""));
  } catch (e) {
    bootlog(k + " GAGAL: " + ((e && e.stack) || e));
  }
});
bootlog("=== BOOT selesai — proses tunggal menahan semua listener ===");
