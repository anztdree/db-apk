# -*- coding: utf-8 -*-
"""Template JS untuk otak seed (server/). Setiap komponen self-contained (R10):
blok WIRE disalin verbatim ke index.js masing-masing server — bukan require bersama."""

# ---------------------------------------------------------------- TEA (verbatim dari klien)
# Port langsung kelas TEA main.min_777039fc.js (grep 16 Des 2026): encrypt, decrypt,
# strToLongs, longsToStr. Base64 = Buffer; Utf8 = buffer binary string.
TEA_JS = r"""
// ===== TEA/XXTEA — port verbatim kelas TEA klien (main.min.js) =====
var TEA = (function () {
  function e() {}
  function strToLongs(s) {
    var l = Math.ceil(s.length / 4), v = new Array(l);
    for (var i = 0; i < l; i++) {
      var a = s.charCodeAt(4 * i) & 255;
      var b = 4 * i + 1 < s.length ? s.charCodeAt(4 * i + 1) & 255 : 0;
      var c = 4 * i + 2 < s.length ? s.charCodeAt(4 * i + 2) & 255 : 0;
      var d = 4 * i + 3 < s.length ? s.charCodeAt(4 * i + 3) & 255 : 0;
      v[i] = a + (b << 8) + (c << 16) + (d << 24);
    }
    return v;
  }
  function longsToStr(v) {
    var s = new Array(v.length);
    for (var i = 0; i < v.length; i++)
      s[i] = String.fromCharCode(v[i] & 255, v[i] >>> 8 & 255, v[i] >>> 16 & 255, v[i] >>> 24 & 255);
    return s.join("");
  }
  function utf8bin(s) { return Buffer.from(s, 'utf8').toString('binary'); }
  e.prototype.encrypt = function (str, key) {
    if (str.length === 0) return "";
    var n = strToLongs(utf8bin(str));
    if (n.length <= 1) n[1] = 0;
    var k = strToLongs(utf8bin(key).slice(0, 16));
    var v = n.length, z = n[v - 1], y = n[0], delta = 2654435769, rounds = Math.floor(6 + 52 / v), sum = 0, e;
    while (rounds-- > 0) {
      sum += delta; e = sum >>> 2 & 3;
      for (var p = 0; v > p; p++) {
        y = n[(p + 1) % v];
        z = n[p] += (((z >>> 5 ^ y << 2) + (y >>> 3 ^ z << 4)) ^ ((sum ^ y) + (k[(p & 3) ^ e] ^ z)));
      }
    }
    return Buffer.from(longsToStr(n), 'binary').toString('base64');
  };
  e.prototype.decrypt = function (b64, key) {
    if (b64.length === 0) return "";
    var n = strToLongs(Buffer.from(b64, 'base64').toString('binary'));
    var k = strToLongs(utf8bin(key).slice(0, 16));
    var v = n.length, z = n[v - 1], y = n[0], delta = 2654435769, rounds = Math.floor(6 + 52 / v), sum = rounds * delta, e;
    while (sum !== 0) {
      e = sum >>> 2 & 3;
      for (var p = v - 1; p >= 0; p--) {
        z = n[p > 0 ? p - 1 : v - 1];
        y = n[p] -= (((z >>> 5 ^ y << 2) + (y >>> 3 ^ z << 4)) ^ ((sum ^ y) + (k[(p & 3) ^ e] ^ z)));
      }
      sum -= delta;
    }
    return longsToStr(n).replace(/\0+$/, "");
  };
  return e;
})();
"""

# ---------------------------------------------------------------- WIRE (R10)
WIRE_JS = r"""
/* ================================================================
   WIRE — BLOK IDENTIK ANTAR SERVER (R10). Disalin oleh generator ke
   index.js setiap komponen socket. Bukan modul bersama.
   Sumber 1:1: kelas TSSocketClient + TEA klien (grep 16 Des 2026):
   - event: "verify" (challenge → XXTEA "verification" → ack {ret}),
            "handler.process" (RPC), "Notify" (push)
   - verifyEnable: login TANPA verify; main/chat/dungeon DENGAN verify
   ================================================================ */
var W = (function () {
  var CRYPTO = require('crypto');
__TEA__
  function pkt(msg) { return (msg && msg.type) + "." + (msg && msg.action); }

  // respons amplop 1:1: {ret, data:"<string JSON>", compress} (R11)
  function ok(obj, compress) {
    var s = JSON.stringify(obj);
    var c = !!compress && s.length > 1024;
    return { ret: 0, data: c ? require('lz-string').compressToUTF16(s) : s, compress: c };
  }
  function stub(msg) { // R15: stub sah, BUKAN error socket
    return { ret: 0, data: JSON.stringify({ errorCode: 0 }), compress: false };
  }

  function makeDispatch(dir, LOG, ctx) {
    return function (msg, sock) {
      if (sock) ctx.sock = sock; // akses socket saat ini (chat: joinRoom/leaveRoom)
      var type = msg && msg.type, action = msg && msg.action;
      if (!type || !action) return ok({ errorCode: 400, errorMessage: 'type/action kosong' });
      var f = require('path').join(dir, String(type), String(action) + '.js');
      if (!require('fs').existsSync(f)) return stub(msg);
      if (ctx.hotAction) delete require.cache[require.resolve(f)]; // hot: edit action tanpa restart
      var mod = require(f);
      return mod(msg, ctx);
    };
  }

  function attach(hs, opts) {
    var io = require('socket.io')(hs, { serveClient: false });
    io.on('connection', function (s) {
      LOG('connect sid=' + s.id + (opts.verify ? ' (verify aktif)' : ' (tanpa verify)'));
      if (opts.verify) {
        var chal = CRYPTO.randomUUID(); // challenge UUID — persis pola probe server asli
        s.emit('verify', chal);
        s.on('verify', function (ans, ack) {
          var ok = false;
          try { ok = new TEA().decrypt(String(ans), 'verification') === chal; } catch (e) { }
          if (ack) ack({ ret: ok ? 0 : 2 });
          if (ok) LOG('verify OK sid=' + s.id);
          else { LOG('verify GAGAL sid=' + s.id); s.disconnect(true); }
        });
      }
      s.on('handler.process', function (msg, cb) {
        var t0 = Date.now(), resp;
        try { resp = opts.dispatch(msg, s); }
        catch (e) {
          LOG('ERROR ' + pkt(msg) + ': ' + e);
          resp = ok({ errorCode: 500, errorMessage: String((e && e.message) || e) });
        }
        LOG('rpc ' + pkt(msg) + ' ret=' + resp.ret + ' ' + (Date.now() - t0) + 'ms' + (resp.compress ? ' (LZ)' : ''));
        if (cb) cb(resp);
      });
      s.on('disconnect', function () { LOG('disconnect sid=' + s.id); });
      s.on('error', function (e) { LOG('socket error: ' + e); });
    });
    return io;
  }

  // HTTP POST (lapisan teamDungeonTeam — httpReqHandler klien):
  // POST url, Content-Type: application/x-www-form-urlencoded, body "data=<JSON>"
  function attachHttp(hs, opts) {
    hs._httpHandled = true; // default-404 menuruni diri
    hs.on('request', function (req, res) {
      var path = (req.url || '/').split('?')[0];
      if (path !== '/' && path !== '') { res.writeHead(404); return res.end('404'); }
      var chunks = [];
      req.on('data', function (b) { chunks.push(b); });
      req.on('end', function () {
        var t0 = Date.now(), resp;
        try {
          var body = Buffer.concat(chunks).toString('utf8');
          var payload = null;
          if (body.indexOf('data=') === 0) payload = JSON.parse(decodeURIComponent(body.slice(5)));
          else if (body) payload = JSON.parse(body);
          resp = payload ? opts.dispatch(payload) : ok({ errorCode: 400, errorMessage: 'body kosong' });
        } catch (e) {
          LOG('http ERROR: ' + e);
          resp = ok({ errorCode: 500, errorMessage: String((e && e.message) || e) });
        }
        LOG('http-rpc ' + pkt(req) + ' ' + (Date.now() - t0) + 'ms');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(resp));
      });
    });
  }
  return { attach: attach, attachHttp: attachHttp, ok: ok, stub: stub, makeDispatch: makeDispatch };
})();
/* action files adalah modul terpisah — W dipublikasikan agar mod(msg, ctx) bisa W.ok()/W.stub()
   (satu proses = satu W; isi identik antar server — R10 tetap terpenuhi) */
if (!global.W) global.W = W;
"""

# ---------------------------------------------------------------- LOG util (per komponen)
LOGUTIL_JS = r"""
/* LOG — tiap komponen menulis berkasnya sendiri di server/debug/log/<nama>.log
   + console.log (dipindah logcat oleh libmodserver). Panel :4000 membaca berkasnya. */
var __LOGFILE;
function LOG(line) {
  var ts = new Date().toISOString();
  var l = "[" + ts + "] " + line;
  console.log("[" + __COMP__ + "] " + line);
  try { require('fs').appendFileSync(__LOGFILE, l + "\n"); } catch (e) { }
}
"""

# ---------------------------------------------------------------- index-native.js (BOOT)
BOOT_JS = r"""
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
"""

# ---------------------------------------------------------------- wrapper komponen socket
# __NAME__ __PORT__ __HOST__ __VERIFY__ __DIR__ __COMP__
COMPONENT_JS = r"""
'use strict';
/* __NAME__/index.js — entry komponen (R6). Self-contained: blok WIRE di bawah
   adalah salinan generator (R10), dispatch ke folder <type>/<action>.js. */
var HTTP = require('http'), P = require('path'), FS = require('fs');
var ROOT = __dirname; // server/__NAME__
var CFGD = __CFGD__;  // konfigurasi komponen ini (dari config.json via boot)
var LOGDIR = __LOGDIR__;
var __LOGFILE = P.join(LOGDIR, '__NAME__.log');
var __COMP__ = '__NAME__';
__LOGUTIL__
var ctx = { hotAction: CFGD.hotAction !== false, config: CFGD, allConfig: env.allConfig || {}, ROOT: ROOT };
var dispatch = W.makeDispatch(ROOT, LOG, ctx);
var hs = HTTP.createServer(function (req, res) { if (hs._httpHandled) return; res.writeHead(404); res.end(); });
__EXTRA__
W.attach(hs, { name: '__NAME__', verify: __VERIFY__, dispatch: dispatch });
hs.on('error', function (e) { LOG('__NAME__ LISTEN GAGAL: ' + e.message); });
hs.listen(CFGD.port, CFGD.host || '127.0.0.1', function () {
  LOG("__NAME__ SIAP di :" + CFGD.port + " (verify=" + __VERIFY__ + ")");
});
__FOOTER__
"""

DUNGEON_EXTRA = r"""W.attachHttp(hs, { name: 'dungeon-server', dispatch: dispatch }); // lapisan HTTP teamDungeonTeam"""

CHAT_FOOTER = r"""
/* ruang chat + push Notify (event "Notify" — klien listenNotify) */
var rooms = {};
ctx.rooms = rooms; // dibagi ke action chat (joinRoom/leaveRoom/sendMsg)
ctx.io = function (room, ev, obj) {
  var r = rooms[room];
  if (r) r.forEach(function (s) { try { s.emit('Notify', obj); } catch (e) { } });
};
"""

LOGSERVER_JS = r"""
'use strict';
/* log-server :9005 — pengganti log.sjflaregame.com:10000.
   Terima POST laporan klien (ret 22 / 70001 → reportBattlleLog, dan /error/battle/client). */
var HTTP = require('http'), P = require('path'), FS = require('fs');
var CFGD = __CFGD__;
var __LOGFILE = P.join(__LOGDIR__, 'log-server.log');
var __COMP__ = 'log-server';
__LOGUTIL__
var OUT = P.join(__LOGDIR__, 'client-report.log');
var hs = HTTP.createServer(function (req, res) {
  var chunks = [];
  req.on('data', function (b) { chunks.push(b); });
  req.on('end', function () {
    var body = Buffer.concat(chunks).toString('utf8');
    FS.appendFileSync(OUT, "[" + new Date().toISOString() + "] " + req.url + " " + body + "\n");
    LOG("laporan klien masuk (" + body.length + " B) " + req.url);
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ok');
  });
});
hs.on('error', function (e) { LOG('log-server LISTEN GAGAL: ' + e.message); });
hs.listen(CFGD.port, CFGD.host || '127.0.0.1', function () {
  LOG("log-server SIAP :" + CFGD.port + " → debug/log/client-report.log");
});
"""

DEBUG_JS = r"""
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
var CFGD = __CFGD__;
var LOGDIR = __LOGDIR__;
var __COMP__ = 'debug';
var __LOGFILE = P.join(LOGDIR, 'debug.log');
__LOGUTIL__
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
"""

SDK_JS = r"""
'use strict';
/* sdk-server — pintu SDK (stub). Port asli belum ada bukti — jangan mengarang (R7).
   Dinyalakan otomatis begitu port diketahui: isi config.json → restart. */
var __COMP__ = 'sdk-server';
function LOG(line) { console.log("[" + __COMP__ + "] " + line); }
module.exports = function (env) {
  LOG("SDK stub aktif — port: " + JSON.stringify(env.config.port) + " (menunggu bukti port asli)");
};
"""

PANEL_HTML = r"""<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Panel Otak — db mod</title><style>
body{font-family:monospace;background:#111;color:#ddd;margin:0;padding:12px}
h1{font-size:16px;color:#9cf}pre{background:#000;border:1px solid #333;padding:8px;white-space:pre-wrap;max-height:45vh;overflow:auto;font-size:11px}
button,select,textarea{font-family:monospace;background:#222;color:#ddd;border:1px solid #555;padding:6px;margin:2px}
textarea{width:100%;height:40vh}a{color:#9cf}
</style></head><body>
<h1>Panel Otak — <span id="v"></span></h1>
<button onclick="r(200)">Muat ulang log</button>
<select id="lf" onchange="r(200)"></select>
<button onclick="location='/status'">status</button>
<button style="color:#f99" onclick="fetch('/restart',{method:'POST'}).then(_=>alert('restart dikirim'))">RESTART</button>
<pre id="lg">…</pre>
<h2>config.json (simpan lalu RESTART)</h2>
<textarea id="cfg"></textarea><br>
<button onclick="sv()">SIMPAN config</button> <a href="/status" target="_s">lihat status json</a>
<script>
document.getElementById('v').textContent='';
fetch('/status').then(r=>r.json()).then(function(s){
  document.getElementById('v').textContent = s.versiOtak + ' | uptime ' + s.uptimeDetik + 's | node ' + s.node;
  var sel=document.getElementById('lf');
  s.log.forEach(function(f){var o=document.createElement('option');o.value=f;o.textContent=f;sel.appendChild(o);});
  document.getElementById('cfg').value = JSON.stringify(s.config,null,2);
});
function r(){ var f=document.getElementById('lf').value||'server.log';
  fetch('/log?f='+f).then(r=>r.text()).then(function(t){document.getElementById('lg').textContent=t;});}
function sv(){ fetch('/config',{method:'POST',body:document.getElementById('cfg').value})
  .then(r=>r.json()).then(function(j){alert(j.pesan||j.ok);}); }
r();
</script></body></html>"""
