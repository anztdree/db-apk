module.exports = function (env) {

'use strict';
/* debug/ :4000 — panel pengelola otak (alat utama tanpa PC — owner tidak punya PC).
   - GET /            : panel html
   - GET /log?f=nama  : ekor berkas log (server.log, modserver.txt, <komponen>.log, client-report.log)
   - GET /status      : uptime + config berjalan + daftar berkas log
   - POST /config     : simpan config.json (perlu restart komponen = proses exit → watchdog mesin menyalakan lagi)
   - POST /restart    : exit(1) — proses :modserver mati → BootProvider watchdog menyalakan ulang
   Token opsional: config.debug.token (bila diset, semua endpoint non-GET harus ?token= atau header x-token). */
var HTTP = require('http'), P = require('path'), FS = require('fs');
var ROOT = P.join(__dirname, '..'); // server/
var CFGD = env.config;
var LOGDIR = env.LOGDIR;
var __COMP__ = 'debug';
var __LOGFILE = P.join(LOGDIR, 'debug.log');

/* LOG — tiap komponen menulis berkasnya sendiri di server/debug/log/<nama>.log
   + console.log (dipindah logcat oleh libmodserver). Panel :4000 membaca berkasnya. */
var __LOGFILE;
function LOG(line) {
  var ts = new Date().toISOString();
  var l = "[" + ts + "] " + line;
  console.log("[" + __COMP__ + "] " + line);
  try { require('fs').appendFileSync(__LOGFILE, l + "\n"); } catch (e) { }
}

var T0 = Date.now();
function tail(f, n) {
  try {
    var d = FS.readFileSync(f, 'utf8');
    var a = d.split('\n'); a = a.slice(Math.max(0, a.length - n));
    return a.join('\n');
  } catch (e) { return "(berkas tidak ada: " + f + ")"; }
}
function check(req, url) {
  if (!CFGD.token) return true;
  if (req.method === 'GET' && (url === '/' || url.indexOf('/log') === 0 || url === '/status')) return true;
  var q = url.indexOf('token=') >= 0 ? (url.split('token=')[1] || '').split('&')[0] : '';
  return q === CFGD.token || req.headers['x-token'] === CFGD.token;
}
var PANEL = FS.readFileSync(P.join(__dirname, 'panel.html'), 'utf8');
var hs = HTTP.createServer(function (req, res) {
  var url = decodeURIComponent((req.url || '').split('?')[0]);
  if (!check(req, req.url || '')) { res.writeHead(403); return res.end('403'); }
  if (url === '/' ) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(PANEL); }
  if (url === '/status') {
    var cfgNow = JSON.parse(FS.readFileSync(P.join(ROOT, 'config.json'), 'utf8'));
    var logs = FS.readdirSync(LOGDIR).filter(function (f) { return f.indexOf('.log') >= 0 || f === 'modserver.txt'; });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ uptimeDetik: Math.floor((Date.now() - T0) / 1000), versiOtak: FS.readFileSync(P.join(ROOT, 'VERSION'), 'utf8').trim(),
      log: logs, config: cfgNow, node: process.version, pid: process.pid }));
  }
  if (url === '/log') {
    var q = (req.url.split('f=')[1] || 'server').split('&')[0];
    var f = P.join(LOGDIR, q.replace(/[^a-zA-Z0-9._-]/g, ''));
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end(tail(f, 400));
  }
  if (url === '/config' && req.method === 'POST') {
    var b = []; req.on('data', function (x) { b.push(x); });
    return req.on('end', function () {
      try {
        var c = JSON.parse(Buffer.concat(b).toString('utf8'));
        JSON.parse(JSON.stringify(c)); // valid JSON
        FS.writeFileSync(P.join(ROOT, 'config.json'), JSON.stringify(c, null, 2));
        LOG('config disimpan — restart diperlukan agar port/saklar baru berlaku');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end('{"ok":true,"pesan":"tersimpan; tekan RESTART"}');
      } catch (e) { res.writeHead(400); res.end('{"ok":false,"pesan":"' + String((e && e.message) || e) + '"}'); }
    });
  }
  if (url === '/restart' && req.method === 'POST') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('restart...');
    LOG('RESTART diminta dari panel — proses exit, watchdog mesin menyalakan ulang');
    setTimeout(function () { process.exit(1); }, 150);
    return;
  }
  res.writeHead(404); res.end('404');
});
hs.on('error', function (e) { LOG('debug LISTEN GAGAL: ' + e.message); });
hs.listen(CFGD.port, CFGD.host || '0.0.0.0', function () {
  LOG("debug panel SIAP :" + CFGD.port + (CFGD.token ? " (dengan token)" : " (TANPA token — jaringan lokal saja)"));
});

};
