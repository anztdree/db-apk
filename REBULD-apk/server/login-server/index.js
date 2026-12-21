module.exports = function (env) {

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
      if (!type || !action) return ok({ errorCode: 400, errorMessage: 'empty type/action' });
      var f = require('path').join(dir, String(type), String(action) + '.js');
      if (!require('fs').existsSync(f)) { if (!global.__STUBSEEN) global.__STUBSEEN = {}; global.__STUBSEEN[type + '.' + action] = true; LOGV('📭 ' + type + '.' + action + ' → stub (action file not created yet — replying empty errorCode 0)'); return stub(msg); }
      if (ctx.hotAction) delete require.cache[require.resolve(f)]; // hot: edit action tanpa restart
      var mod = require(f);
      return mod(msg, ctx);
    };
  }

  function attach(hs, opts) {
    var io = require('socket.io')(hs, { serveClient: false });
    hs.on('clientError', function (e, sk) { LOGE('http clientError: ' + ((e && e.message) || e)); try { sk.end('400'); } catch (x) { } });
    if (io.engine && io.engine.on) io.engine.on('connection_error', function (err) {
      LOGE('engine.io connection_error code=' + err.code + ' · ' + err.message + (err.context ? ' · ' + JSON.stringify(err.context).slice(0, 160) : ''));
    });
    io.on('connection', function (s) {
      var since = Date.now();
      if (global.MODSTATS) { global.MODSTATS.conn++; global.MODSTATS.connTotal++; }
      LOG('🔌 client connected sid=' + s.id + ' ip=' + ((s.client && s.client.conn && s.client.conn.remoteAddress) || '?') + ' · online: ' + io.engine.clientsCount + (opts.verify ? ' · verify ON (waiting for client answer)' : ' · verify OFF (instantly active)'));
      if (opts.verify) {
        var chal = CRYPTO.randomUUID(); // challenge UUID — persis pola probe server asli
        s.emit('verify', chal);
        s.on('verify', function (ans, ack) {
          var ok = false;
          try { ok = new TEA().decrypt(String(ans), 'verification') === chal; } catch (e) { }
          if (ack) ack({ ret: ok ? 0 : 2 });
          if (ok) { if (global.MODSTATS) global.MODSTATS.verifyOk++; LOG('🔓 verify passed sid=' + s.id); }
          else { if (global.MODSTATS) global.MODSTATS.verifyFail++; LOGE('verify FAILED sid=' + s.id + ' — wrong XXTEA answer'); s.disconnect(true); }
        });
      }
      s.on('handler.process', function (msg, cb) {
        var t0 = Date.now(), resp;
        if (global.MODSTATS) global.MODSTATS.rpc++;
        try { resp = opts.dispatch(msg, s); }
        catch (e) {
          if (global.MODSTATS) global.MODSTATS.rpcErr++;
          LOGE('handler crashed ' + pkt(msg) + ': ' + ((e && e.stack) || e));
          resp = ok({ errorCode: 500, errorMessage: String((e && e.message) || e) });
        }
        /* R29 LOG JUJUR (owner: "log gak jelas … di game banyak bug namun hanya
           log itu yg muncul — jelas bikin sesat"). Tiga fakta yang membuat log
           lama menyesatkan, semuanya dibuktikan di log HP r28:
           (1) respons data-bearing produksi (enterGame 80 field) MEMANG tanpa
               kunci errorCode → logger lama mencap ⚠️ errorCode undefined pada
               RPC yang SUKSES; (2) data terkompresi (lz) tidak pernah dicek;
               (3) stub W.stub membalas {"errorCode":0} → tampil ✅ padahal
               fiturnya kosong di layar game.
           Kini: errorCode dibaca dari data (lz dibongkar dulu) — hanya
           errorCode > 0 yang ⚠️; respons kosong tanda-tangan stub dicatat
           JUJUR sebagai STUB — panggilan PERTAMA per endpoint masuk log
           (peta fitur yang belum ada di offline), sisanya hanya dihitung. */
        var errc, note = '', isStub = false;
        if (resp.compress) {
          note = ' · lz';
          try { errc = JSON.parse(require('lz-string').decompressFromUTF16(resp.data)).errorCode; } catch (e) { }
        } else {
          try { var __d = JSON.parse(resp.data); errc = __d.errorCode;
            if (JSON.stringify(__d) === '{"errorCode":0}') isStub = true; } catch (e) { }
        }
        var __u = (msg && (msg.userId || msg.uid || msg.accountToken)) || '-';
        if (isStub) {
          if (!global.__STUBSEEN) global.__STUBSEEN = {};
          if (global.MODSTATS && global.MODSTATS.stub === undefined) global.MODSTATS.stub = 0;
          if (global.MODSTATS) global.MODSTATS.stub++;
          if (!global.__STUBSEEN[pkt(msg)]) {
            global.__STUBSEEN[pkt(msg)] = true;
            LOGW('🧪 STUB ' + pkt(msg) + ' · user=' + __u + ' — fitur belum diimplement offline · dibalas respons sah kosong errorCode:0 · di layar: tidak terjadi apa-apa');
          }
        }
        if (errc > 0) LOGW('📡 rpc ' + pkt(msg) + ' · user=' + __u + ' → ret ' + resp.ret + ' · ' + (Date.now() - t0) + 'ms' + note + ' ⚠️ errorCode ' + errc);
        else LOGV('📡 rpc ' + pkt(msg) + ' · user=' + __u + ' → ret ' + resp.ret + ' · ' + (Date.now() - t0) + 'ms' + note + (isStub ? ' · STUB' : '') + (errc === 0 ? ' ✅' : ''));
        if (cb) cb(resp);
      });
      s.on('disconnect', function () {
        if (global.MODSTATS && global.MODSTATS.conn > 0) global.MODSTATS.conn--;
        var dur = Math.floor((Date.now() - since) / 1000);
        LOG('👋 client left sid=' + s.id + ' · sesi ' + (dur < 60 ? dur + ' dtk' : Math.floor(dur / 60) + ' mnt ' + (dur % 60) + ' dtk') + ' · sisa online: ' + io.engine.clientsCount);
      });
      s.on('error', function (e) { LOGE('socket error sid=' + s.id + ': ' + e); });
    });
    return io;
  }

  // HTTP POST (lapisan teamDungeonTeam — httpReqHandler klien):
  // POST url, Content-Type: application/x-www-form-urlencoded, body "data=<JSON>"
  function attachHttp(hs, opts) {
    hs._httpHandled = true; // default-404 menuruni diri
    hs.on('request', function (req, res) {
      var path = (req.url || '/').split('?')[0];
      if (path !== '/' && path !== '') { LOGV('🌐 http 404 ' + req.method + ' ' + path); res.writeHead(404); return res.end('404'); }
      var chunks = [];
      req.on('data', function (b) { chunks.push(b); });
      req.on('end', function () {
        var t0 = Date.now(), resp;
        try {
          var body = Buffer.concat(chunks).toString('utf8');
          var payload = null;
          if (body.indexOf('data=') === 0) payload = JSON.parse(decodeURIComponent(body.slice(5)));
          else if (body) payload = JSON.parse(body);
          resp = payload ? opts.dispatch(payload) : ok({ errorCode: 400, errorMessage: 'empty body' });
        } catch (e) {
          if (global.MODSTATS) global.MODSTATS.httpErr++;
          LOGE('http-rpc error: ' + ((e && e.stack) || e));
          resp = ok({ errorCode: 500, errorMessage: String((e && e.message) || e) });
        }
        if (global.MODSTATS) global.MODSTATS.http++;
        LOG('📡 http-rpc ' + (payload ? pkt(payload) : '(empty body)') + ' · ' + (Date.now() - t0) + 'ms');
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

'use strict';
/* login-server/index.js — entry komponen (R6). Self-contained: blok WIRE di bawah
   adalah salinan generator (R10), dispatch ke folder <type>/<action>.js. */
var HTTP = require('http'), P = require('path'), FS = require('fs');
var ROOT = __dirname; // server/login-server
var CFGD = env.config; // konfigurasi komponen ini (dari config.json via boot)
var LOGDIR = env.LOGDIR;
var __LOGFILE = P.join(LOGDIR, 'log.txt');
var __COMP__ = 'login-server';

/* LOG — SATU KONSOL, SATU FILE (owner 17+21 Des): sistem/debug/log/log.txt.
   GAYA R19 (owner 21 Des: "tambah └─ malah makin jelek!! di percantik — emoji
   style yg bagus"): judul "[HH:MM:SS] IKON [komponen]" — IKON PER KOMPONEN —
   + sub-judul pesan RATA KIRI (└─ dan indent dihapus). 🚨 = error, ⚠️ = warn. */
var __ICON__ = '🎫';
function LOG(line) {
  var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000), ts = ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2);
  var isErr = /\bERROR\b|GAGAL|FATAL|Uncaught|exception|failed|crashed|❌/i.test(line);
  if (global.MODSTATS && isErr) global.MODSTATS.err++;
  console.log((isErr ? "🚨" : __ICON__) + " [" + __COMP__ + "]" + (isErr ? "[ERROR]" : "") + "\n" + line);
  try { require('fs').appendFileSync(__LOGFILE, "[" + ts + "] " + (isErr ? "🚨 [" + __COMP__ + "][ERROR]" : __ICON__ + " [" + __COMP__ + "]") + "\n" + line + "\n"); } catch (e) { }
}
function TS0() { var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000); return ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2); }
function LOGE(line) { // error eksplisit — 🚨 di judul + stack penuh sebagai baris lanjutan (satu file)
  console.log("🚨 [" + __COMP__ + "][ERROR]\n" + line);
  try { FS.appendFileSync(__LOGFILE, "[" + TS0() + "] 🚨 [" + __COMP__ + "][ERROR]\n" + line + "\n"); } catch (e) { }
  if (global.MODSTATS) global.MODSTATS.err++;
}
function LOGW(line) { // peringatan — ⚠️ di judul (R19)
  console.log("⚠️ [" + __COMP__ + "][WARN]\n" + line);
  try { FS.appendFileSync(__LOGFILE, "[" + TS0() + "] ⚠️ [" + __COMP__ + "][WARN]\n" + line + "\n"); } catch (e) { }
  if (global.MODSTATS) global.MODSTATS.warn++;
}
function LOGV(line) { // verbose — [V] dilepas (r17) · gaya baru (r19)
  var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000), ts = ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2);
  console.log(__ICON__ + " [" + __COMP__ + "]\n" + line);
  try { require('fs').appendFileSync(__LOGFILE, "[" + ts + "] " + __ICON__ + " [" + __COMP__ + "]\n" + line + "\n"); } catch (e) { }
}

var ctx = { hotAction: CFGD.hotAction !== false, config: CFGD, allConfig: env.allConfig || {}, ROOT: ROOT };
var dispatch = W.makeDispatch(ROOT, LOG, ctx);
var hs = HTTP.createServer(function (req, res) {
  var u = (req.url || '').split('?')[0];
  if (u === '/loginchecknative') {
    /* PROVEN CHAIN (r13, zero assumptions):
       dex singersmooth.onLoginFinished → GET loginchecknative?uid=&username=&token=&usermode=&os=Android&sdk=&…device
       dex nationalcommunitymissing: response body == SdkParams.thirdParams
       MainActivity startGame → page: thirdParams.data.{sdk,nickname,userid,securityCode} == getSdkLoginInfo()
       main.min.js sdkLoginSuccess → GetServerList with a real userId. */
    var q = {};
    String((req.url || '').split('?')[1] || '').split('&').forEach(function (p) {
      var kv = p.split('='); if (kv[0]) q[kv[0]] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' '));
    });
    var body = { code: 0, msg: '', osType: 'Android',
      data: { sdk: q.sdk || 'BS', nickname: q.username || '', userid: q.uid || '', securityCode: q.token || '' } };
    LOG('🪪 loginchecknative ← shell Android (user=' + (q.username || '?') + ' uid=' + (q.uid || '?') + ') → 200 code:0 · game starts');
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify(body));
  }
  if (hs._httpHandled) return;
  if (u !== '/favicon.ico') LOG('🌐 HTTP ' + req.method + ' ' + u + ' → 404 · unknown path');
  res.writeHead(404); res.end();
});

W.attach(hs, { name: 'login-server', verify: false, dispatch: dispatch });
hs.on('error', function (e) { LOGE('login-server listen failed: ' + e.message); });
hs.listen(CFGD.port, CFGD.host || '127.0.0.1', function () {
  LOG("✅ login-server online on :" + CFGD.port + " · verify OFF");
});


};
