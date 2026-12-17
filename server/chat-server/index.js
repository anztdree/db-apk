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

'use strict';
/* chat-server/index.js — entry komponen (R6). Self-contained: blok WIRE di bawah
   adalah salinan generator (R10), dispatch ke folder <type>/<action>.js. */
var HTTP = require('http'), P = require('path'), FS = require('fs');
var ROOT = __dirname; // server/chat-server
var CFGD = env.config; // konfigurasi komponen ini (dari config.json via boot)
var LOGDIR = env.LOGDIR;
var __LOGFILE = P.join(LOGDIR, 'chat-server.log');
var __COMP__ = 'chat-server';

/* LOG — tiap komponen menulis berkasnya sendiri di server/debug/log/<nama>.log
   + console.log (dipindah logcat oleh libmodserver). Panel :4000 membaca berkasnya. */
var __LOGFILE;
function LOG(line) {
  var ts = new Date().toISOString();
  var l = "[" + ts + "] " + line;
  console.log("[" + __COMP__ + "] " + line);
  try { require('fs').appendFileSync(__LOGFILE, l + "\n"); } catch (e) { }
}

var ctx = { hotAction: CFGD.hotAction !== false, config: CFGD, allConfig: env.allConfig || {}, ROOT: ROOT };
var dispatch = W.makeDispatch(ROOT, LOG, ctx);
var hs = HTTP.createServer(function (req, res) { if (hs._httpHandled) return; res.writeHead(404); res.end(); });

W.attach(hs, { name: 'chat-server', verify: true, dispatch: dispatch });
hs.on('error', function (e) { LOG('chat-server LISTEN GAGAL: ' + e.message); });
hs.listen(CFGD.port, CFGD.host || '127.0.0.1', function () {
  LOG("chat-server SIAP di :" + CFGD.port + " (verify=" + true + ")");
});

/* ruang chat + push Notify (event "Notify" — klien listenNotify) */
var rooms = {};
ctx.rooms = rooms; // dibagi ke action chat (joinRoom/leaveRoom/sendMsg)
ctx.io = function (room, ev, obj) {
  var r = rooms[room];
  if (r) r.forEach(function (s) { try { s.emit('Notify', obj); } catch (e) { } });
};


};
