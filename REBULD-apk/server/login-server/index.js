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

  function makeDispatch(dir, LOG, ctx) {
    return function (msg, sock) {
      if (sock) ctx.sock = sock; // akses socket saat ini (chat: joinRoom/leaveRoom)
      var type = msg && msg.type, action = msg && msg.action;
      if (!type || !action) return { ret: 8, data: '', compress: false }; /* ERROR_LACK_PARAM — errorDefine.json id=8 */
      var f = require('path').join(dir, String(type), String(action) + '.js');
      if (!require('fs').existsSync(f)) {
        /* R30 TANPA STUB (owner: "kita gak pakai stub!!") → R32 (owner: "banyak
           teks atau kata-katanya yg di luar dari bahasa game!! .. main.min.js ada
           disini!! .. saya gk mau ada asumsi lagi!!"): SEMUA kata log = verbatim
           main.min.js / errorDefine.json. Jalur gagal = jalur ASLI klien —
           processHandler/httpReqHandler: 0===e.ret ? parse(data) :
           ErrorHandler.ShowErrorTips(e.ret) (grep main.min.js). Maka type.action
           yang tidak ada dijawab {ret:5} — id=5 ERROR_INVALID_COMMAND dari tabel
           ASLI resource/json/errorDefine.json (all.zip seed); klien menampilkan
           tips error-nya sendiri. Panggilan PERTAMA per type.action = entri
           [ERROR]; ulangan hanya dihitung (MODSTATS). */
        var key = type + '.' + action;
        if (!global.__MISSSEEN) global.__MISSSEEN = {};
        if (global.MODSTATS && global.MODSTATS.missing === undefined) global.MODSTATS.missing = 0;
        if (global.MODSTATS) global.MODSTATS.missing++;
        if (!global.__MISSSEEN[key]) {
          global.__MISSSEEN[key] = true;
          LOGE('type=' + type + ' action=' + action + ' ret=5 ERROR_INVALID_COMMAND · ShowErrorTips');
        }
        return { ret: 5, data: '', compress: false };
      }
      if (ctx.hotAction) delete require.cache[require.resolve(f)]; // hot: edit action tanpa restart
      var mod = require(f);
      return mod(msg, ctx);
    };
  }

  function attach(hs, opts) {
    var io = require('socket.io')(hs, { serveClient: false });
    hs.on('clientError', function (e, sk) { LOGE('http clientError · request broken: ' + ((e && e.message) || e)); /* r41: sebab jelas */ try { sk.end('400'); } catch (x) { } });
    if (io.engine && io.engine.on) io.engine.on('connection_error', function (err) {
      LOGE('engine.io connection_error code=' + err.code + ' · ' + err.message + (err.context ? ' · ' + JSON.stringify(err.context).slice(0, 160) : ''));
    });
    io.on('connection', function (s) {
      var since = Date.now();
      if (global.MODSTATS) { global.MODSTATS.conn++; global.MODSTATS.connTotal++; }
      LOG('connect id=' + s.id + ' · socket open · clientsCount=' + io.engine.clientsCount + (opts.verify ? ' · verify on' : ' · verify=false') + ' · session start'); /* r41: kaya — owner: baris log jangan minimalis */
      if (opts.verify) {
        var chal = CRYPTO.randomUUID(); // challenge UUID — persis pola probe server asli
        s.emit('verify', chal);
        s.on('verify', function (ans, ack) {
          var ok = false;
          try { ok = new TEA().decrypt(String(ans), 'verification') === chal; } catch (e) { }
          if (ack) ack({ ret: ok ? 0 : 2 });
          if (ok) { if (global.MODSTATS) global.MODSTATS.verifyOk++; LOG('verify ret=0 id=' + s.id + ' · security clear · request open'); /* r41: arti ret=0 dijelaskan */ }
          else { if (global.MODSTATS) global.MODSTATS.verifyFail++; LOGE('verify ret=2 id=' + s.id + ' · security check FAILED · disconnect now'); /* r41: sebab + akibat */ s.disconnect(true); }
        });
      }
      s.on('handler.process', function (msg, cb) {
        var t0 = Date.now(), resp;
        if (global.MODSTATS) global.MODSTATS.rpc++;
        try { resp = opts.dispatch(msg, s); }
        catch (e) {
          if (global.MODSTATS) global.MODSTATS.rpcErr++;
          LOGE('handler.process error ' + pkt(msg) + ': ' + ((e && e.stack) || e));
          resp = { ret: 1, data: '', compress: false }; /* ERROR_UNKNOWN — errorDefine.json id=1 */
        }
        /* logger handler.process — gaya log ASLI klien (grep main.min.js):
           Logger.serverDebugLog("["+new Date+"]data request:"+...),
           Logger.serverDebugLog("result.ret:"+e.ret). errorCode dibaca dari
           data (compress dibongkar dulu) — field yang memang dicek klien di
           flow tertentu (SaveLanguage 0===t.errorCode, prePayRet.errorCode).
           ret=5 (ERROR_INVALID_COMMAND) cukup INFO — entri [ERROR] pertamanya
           sudah dari makeDispatch. */
        var errc, note = '';
        if (resp.compress) {
          note = ' · compress';
          try { errc = JSON.parse(require('lz-string').decompressFromUTF16(resp.data)).errorCode; } catch (e) { }
        } else {
          try { errc = JSON.parse(resp.data).errorCode; } catch (e) { }
        }
        var __u = (msg && (msg.userId || msg.uid || msg.accountToken)) || '-';
        if (errc > 0 && resp.ret !== 5) LOGW('handler.process ' + pkt(msg) + ' · userId=' + __u + ' · result.ret:' + resp.ret + ' · errorCode:' + errc + ' · ' + (Date.now() - t0) + 'ms' + note);
        else LOGV('handler.process ' + pkt(msg) + ' · userId=' + __u + ' · result.ret:' + resp.ret + ' · ' + (Date.now() - t0) + 'ms' + note + (resp.ret === 5 ? ' · ERROR_INVALID_COMMAND' : ''));
        if (cb) cb(resp);
      });
      s.on('disconnect', function () {
        if (global.MODSTATS && global.MODSTATS.conn > 0) global.MODSTATS.conn--;
        var dur = Math.floor((Date.now() - since) / 1000);
        LOG('disconnect id=' + s.id + ' · session ' + (Date.now() - since) + 'ms · clientsCount=' + io.engine.clientsCount + ' · socket close'); /* r41: lama sesi + akhir jelas */
      });
      s.on('error', function (e) { LOGE('socket error id=' + s.id + ' · connection fail: ' + e); /* r41: label sebab */ });
    });
    return io;
  }

  // HTTP POST (lapisan teamDungeonTeam — httpReqHandler klien):
  // POST url, Content-Type: application/x-www-form-urlencoded, body "data=<JSON>"
  function attachHttp(hs, opts) {
    hs._httpHandled = true; // default-404 menuruni diri
    hs.on('request', function (req, res) {
      var path = (req.url || '/').split('?')[0];
      if (path !== '/' && path !== '') { LOGV('http 404 ' + req.method + ' ' + path + ' · no file at path · request fail'); /* r41: arti 404 */ res.writeHead(404); return res.end('404'); }
      var chunks = [];
      req.on('data', function (b) { chunks.push(b); });
      req.on('end', function () {
        var t0 = Date.now(), resp;
        try {
          var body = Buffer.concat(chunks).toString('utf8');
          var payload = null;
          if (body.indexOf('data=') === 0) payload = JSON.parse(decodeURIComponent(body.slice(5)));
          else if (body) payload = JSON.parse(body);
          resp = payload ? opts.dispatch(payload) : { ret: 8, data: '', compress: false }; /* ERROR_LACK_PARAM */
        } catch (e) {
          if (global.MODSTATS) global.MODSTATS.httpErr++;
          LOGE('httpReqHandler error: ' + ((e && e.stack) || e));
          resp = { ret: 1, data: '', compress: false }; /* ERROR_UNKNOWN */
        }
        if (global.MODSTATS) global.MODSTATS.http++;
        var ecH; try { ecH = JSON.parse(resp.data).errorCode; } catch (e) { }
        LOG('httpReqHandler ' + (payload ? pkt(payload) : '') + ' · result.ret:' + resp.ret + ' · ' + (Date.now() - t0) + 'ms' +
          (resp.ret === 5 ? ' · ERROR_INVALID_COMMAND' : ecH > 0 ? ' · errorCode:' + ecH : ''));
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(resp));
      });
    });
  }
  return { attach: attach, attachHttp: attachHttp, ok: ok, makeDispatch: makeDispatch };
})();
/* action files adalah modul terpisah — W dipublikasikan agar mod(msg, ctx) bisa W.ok() (R30: stub dihapus — tak ada lagi balasan pseudo-sukses)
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

/* R35 — LOG TIDAK DISIMPAN (owner: "log TIDAK di simpan .. tidak pernah di simpan,
   tapi siapkan Fitur export di website") — log sesi hidup di MEMORI; file log.txt
   hanya ditulis saat tombol Ekspor panel (POST /export). */
function memlog(block) { var g = (global.MODLOG || (global.MODLOG = [])); if (g.length >= 20000) g.shift(); g.push(block); }
/* R34 — EMOJI STYLE KEMBALI (owner 21 Des: "kok emoji style hilang dan teks jadi
   poloos? bukankah saya sudah suruh memperiindah.") — r32 menghapus ikon bersama
   kata karangan; larangan owner adalah KATA KARANGAN, bukan ikon. Ikon kini
   dipilih dari ISI PESAN (bukan kosakata): start=🚀 sukses=✅ tunggu/ulang=⏳
   http=🌐 rpc=⚔️ http-rpc=📨 koneksi=🔌 verify=🎫 bug klien=🐞
   karantina=🧹 warn=⚠️ error=❌; tanpa cocok → ikon komponen
   (chat 💬 dungeon 🏰 sdk 🛰️ login 🎫 lainnya ⚙️). */
function ICON(line, sev, tag) {
  if (sev === 'ERROR') return /\[onerror\]|\[unhandledrejection\]|\[console\.error\]|js-error full/.test(line) ? '🐞' : '🚨'; /* r36: 🚨 error gaya r31, 🐞 bug klien */
  if (sev === 'WARN') return '⚠️';
  if (/^handler\.process/.test(line)) return '⚔️';
  if (/^httpReqHandler/.test(line)) return '📨';
  if (/client loading|^http |^GET |^POST /.test(line)) return '🌐';
  if (/^connect/.test(line)) return '🔌';
  if (/^disconnect/.test(line)) return '🔌';
  if (/verify/.test(line)) return '🎫';
  if (/stub-arsip/.test(line)) return '🧹';
  if (/^VERSION=/.test(line)) return '🚀'; /* header proses = start */
  if (/:90\d\d · /.test(line)) return '✅'; /* layanan :900x naik */
  if (/online|ready|listen/.test(line)) return '✅';
  if (/start/i.test(line)) return '🚀';
  if (/busy|wait|retry/i.test(line)) return '⏳';
  return { 'chat-server': '💬', 'dungeon-server': '🏰', 'sdk-server': '🛰️', 'login-server': '🎫' }[tag] || '⚙️';
}
/* LOG — SATU KONSOL, SATU FILE (owner 17+21 Des): sistem/debug/log/log.txt.
   GAYA R19 (owner 21 Des: "tambah └─ malah makin jelek!! di percantik — emoji
   style yg bagus"): judul "[HH:MM:SS] IKON [komponen]" — IKON PER KOMPONEN —
   + sub-judul pesan RATA KIRI (└─ dan indent dihapus). 🚨 = error, ⚠️ = warn. */
function LOG(line) {
  var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000), ts = ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2);
  var isErr = /\bERROR\b|FATAL|Uncaught|exception|failed|error/i.test(line);
  if (global.MODSTATS && isErr) global.MODSTATS.err++;
  var ic = ICON(line, isErr ? 'ERROR' : '', __COMP__); /* r36fix: sekali, sebelum prepend */
  line = ic + ' ' + line; /* R34: ikon semantik di pesan */
  console.log("[" + __COMP__ + "]" + (isErr ? "[ERROR]" : "") + "\n" + line);
  memlog("[" + ts + "] " + ic + " [" + __COMP__ + "]" + (isErr ? "[ERROR]" : "") + "\n" + line + "\n"); /* r35: memori · r36: ikon judul gaya r31 */
}
function TS0() { var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000); return ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2); }
function LOGE(line) { // error eksplisit — 🐞/🚨 di judul (r36 gaya r31) + ikon semantik di pesan
  var ic = ICON(line, 'ERROR', __COMP__);
  line = ic + ' ' + line;
  console.log("[" + __COMP__ + "][ERROR]\n" + line);
  memlog("[" + TS0() + "] " + ic + " [" + __COMP__ + "][ERROR]\n" + line + "\n"); /* r35: memori */
  if (global.MODSTATS) global.MODSTATS.err++;
}
function LOGW(line) { // peringatan — ⚠️ di judul (r36 gaya r31) + di pesan
  var ic = ICON(line, 'WARN', __COMP__);
  line = ic + ' ' + line;
  console.log("[" + __COMP__ + "][WARN]\n" + line);
  memlog("[" + TS0() + "] " + ic + " [" + __COMP__ + "][WARN]\n" + line + "\n"); /* r35: memori */
  if (global.MODSTATS) global.MODSTATS.warn++;
}
function LOGV(line) { // verbose — [V] dilepas (r17) · ikon r34 di depan pesan
  var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000), ts = ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2);
  var ic = ICON(line, '', __COMP__);
  line = ic + ' ' + line;
  console.log("[" + __COMP__ + "]\n" + line);
  memlog("[" + ts + "] " + ic + " [" + __COMP__ + "]\n" + line + "\n"); /* r35: memori · r36: ikon judul */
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
    LOG('loginchecknative user=' + (q.username || '?') + ' uid=' + (q.uid || '?') + ' · 200 code:0 · web login check done'); /* r41: arti code:0 */
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify(body));
  }
  if (hs._httpHandled) return;
  if (u !== '/favicon.ico') LOG('http ' + req.method + ' ' + u + ' · 404');
  res.writeHead(404); res.end();
});

W.attach(hs, { name: 'login-server', verify: false, dispatch: dispatch });
hs.on('error', function (e) { LOGE('login-server listen failed: ' + e.message); });
hs.listen(CFGD.port, CFGD.host || '127.0.0.1', function () {
  LOG('login-server online on :' + CFGD.port + ' · verify=false · login · serverList\nserverList + LoginAnnounce + SaveHistory + loginchecknative · first socket of game'); /* r37 kaya -> r41: baris kedua = daftar tugas nyata (owner: jangan minimalis) */
});


};
