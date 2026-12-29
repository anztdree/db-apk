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
  /* r42 — ekor per rpc (format contoh owner: "— server list send to client") —
     kata dari contoh owner + main.min.js; per server (blok WIRE tetap salinan). */

  // respons amplop 1:1: {ret, data:"<string JSON>", compress} (R11)
  function ok(obj, compress) {
    var s = JSON.stringify(obj);
    var c = !!compress && s.length > 1024;
    return { ret: 0, data: c ? require('lz-string').compressToUTF16(s) : s, compress: c };
  }

  function makeDispatch(dir, LOG, ctx, EMBED) {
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
        var src0 = EMBED && EMBED[String(type) + '/' + String(action) + '.js'];
        if (src0) {
          /* r79 — ENOENT + EMBED → pasang dulu dari EMBED (pola r60: file hilang diheal
             SEBELUM fallback — ret:5 pada deployment yang dibawa index.js bisa membuat
             klien mengira fitur mati). mode 0666 world-writable (r59). */
          try { require('fs').mkdirSync(require('path').dirname(f), 493); } catch (eM0) { } /* 493 = 0755 */
          require('fs').writeFileSync(f, src0);
          try { require('fs').chmodSync(f, 438); } catch (eC0) { } /* 438 = 0666 (r59) */
          LOG(String(type) + '/' + String(action) + '.js tidak ada di disk — dipasang dari EMBED SUCCESS!!! · file dibuat baru milik app mode 0666 world-writable (r59 — bisa ditimpa manager) · isi = cadangan byte-identik deployment · endpoint siap');
        } else {
        var key = type + '.' + action;
        if (!global.__MISSSEEN) global.__MISSSEEN = {};
        if (global.MODSTATS && global.MODSTATS.missing === undefined) global.MODSTATS.missing = 0;
        if (global.MODSTATS) global.MODSTATS.missing++;
        if (!global.__MISSSEEN[key]) {
          global.__MISSSEEN[key] = true;
          global.__MISSFRESH = key; /* r42: entri 🚨 FAILED!!! pertama dicetak logger handler.process (dengan ms) — bukan di sini */
        }
        return { ret: 5, data: '', compress: false };
        } /* r79: else — tanpa EMBED utk aksi ini */
      }
      if (ctx.hotAction) delete require.cache[require.resolve(f)]; // hot: edit action tanpa restart
      /* r79 — EACCES/EPERM di device (log HP 27-28 Des: file salinan manager =
         milik proses lain — open EACCES dan chmod EPERM di FUSE; preseden
         r55-r60 registerUser.js): (1) chmod 0666 dulu (bisa saja file milik app
         yang kehilangan izin); (2) masih gagal + EMBED ada → PASANG-ULANG
         r56/r60: unlink file asing (izin tulis FOLDER milik app), tulis ulang
         dari EMBED (byte-identik deployment, milik app — selalu terbaca),
         mode 0666 world-writable agar manager owner bisa menimpa lagi (r59);
         (3) tanpa EMBED = lempar apa adanya → log handler error utuh (R59).
         Bug handler (bukan izin) TIDAK pernah memicu penulisan ulang — file
         valid tidak pernah ditimpa embed (r25-safe). Blok identik 4 server (R10). */
      var mod;
      try { mod = require(f); }
      catch (eLoad) {
        if (!(eLoad && (eLoad.code === 'EACCES' || eLoad.code === 'EPERM'))) throw eLoad;
        try { require('fs').chmodSync(f, 438); } catch (eChmod) { } /* 438 = 0666 (r59) */
        try { mod = require(f); } /* setelah chmod — bila kini terbaca, selesai */
        catch (eAgain) {
          if (!(eAgain && (eAgain.code === 'EACCES' || eAgain.code === 'EPERM'))) throw eAgain;
          var src = EMBED && EMBED[String(type) + '/' + String(action) + '.js'];
          if (!src) throw eAgain;
          try { require('fs').unlinkSync(f); } catch (eUn) { }
          require('fs').writeFileSync(f, src);
          try { require('fs').chmodSync(f, 438); } catch (eCh) { }
          LOG(String(type) + '/' + String(action) + '.js dipasang ulang oleh server dari EMBED SUCCESS!!! · file tidak terbaca (EACCES · chmod EPERM) · dibuat baru milik app mode 0666 world-writable (r59 — bisa ditimpa manager) · isi = cadangan byte-identik deployment');
          mod = require(f);
        }
      }
      return mod(msg, ctx);
    };
  }

  function embedCheck(dir, LOG, EMBED) {
    /* r79 — cek sinkron EMBED vs disk tiap boot (pola r60; READ-ONLY — file valid
       tidak pernah ditimpa embed, pelajaran r25). tak-terbaca = ⚠️ siap dipasang-
       ulang dari EMBED saat aksi dipanggil; beda = ⚠️ file disk tetap dipakai
       (embed hanya untuk file tak terbaca). Blok identik 4 server (R10). */
    var n = 0, k;
    for (k in EMBED) n++;
    if (!n) return;
    var syn = 0, beda = 0, ec = 0;
    for (k in EMBED) {
      var d = null;
      try { d = require('fs').readFileSync(require('path').join(dir, k), 'utf8'); } catch (e) { d = null; }
      if (d === null) { ec++; LOG('embed ' + k + ' ⚠️ disk tidak terbaca/hilang · dipasang-ulang otomatis dari EMBED saat aksi dipanggil'); }
      else if (d === EMBED[k]) { syn++; }
      else { beda++; LOG('embed ' + k + ' ⚠️ isi disk beda dari EMBED · file disk tetap dipakai (embed hanya untuk file tak terbaca) · perbarui EMBED bila deployment berubah'); }
    }
    LOG('embed check · sinkron:' + syn + ' · beda:' + beda + ' · tak-terbaca:' + ec);
  }

  function attach(hs, opts) {
    var io = require('socket.io')(hs, { serveClient: false });
    hs.on('clientError', function (e, sk) { LOGE('clientError FAILED!!! · ' + ((e && e.message) || e)); try { sk.end('400'); } catch (x) { } });
    if (io.engine && io.engine.on) io.engine.on('connection_error', function (err) {
      LOGE('engine.io connection_error FAILED!!! · code:' + err.code + ' · ' + err.message + (err.context ? ' · ' + JSON.stringify(err.context) : ''));
    });
    io.on('connection', function (s) {
      var since = Date.now();
      if (global.MODSTATS) { global.MODSTATS.conn++; global.MODSTATS.connTotal++; }
      LOG('connect id:' + s.id + ' · socket open · session start'); /* r42: format contoh owner — clientsCount di baris disconnect */
      if (opts.verify) {
        var chal = CRYPTO.randomUUID(); // challenge UUID — persis pola probe server asli
        s.emit('verify', chal);
        s.on('verify', function (ans, ack) {
          var ok = false;
          try { ok = new TEA().decrypt(String(ans), 'verification') === chal; } catch (e) { }
          if (ack) ack({ ret: ok ? 0 : 2 });
          if (ok) { if (global.MODSTATS) global.MODSTATS.verifyOk++; LOG('verify ret:0 SUCCESS!!! · id:' + s.id); }
          else { if (global.MODSTATS) global.MODSTATS.verifyFail++; LOGE('verify ret:2 FAILED!!! · id:' + s.id); s.disconnect(true); }
        });
      }
      s.on('handler.process', function (msg, cb) {
        var t0 = Date.now(), resp;
        if (global.MODSTATS) global.MODSTATS.rpc++;
        try { resp = opts.dispatch(msg, s); }
        catch (e) {
          if (global.MODSTATS) global.MODSTATS.rpcErr++;
          LOGE(pkt(msg) + ' FAILED!!! · handler error · ' + ((e && e.message) || e) + '\n' + ((e && e.stack) || e));
          resp = { ret: 1, data: '', compress: false }; /* ERROR_UNKNOWN — errorDefine.json id=1 */
        }
        /* logger handler.process — gaya log ASLI klien (grep main.min.js):
           Logger.serverDebugLog("["+new Date+"]data request:"+...),
           Logger.serverDebugLog("result.ret:"+e.ret). errorCode dibaca dari
           data (compress dibongkar dulu) — field yang memang dicek klien di
           flow tertentu (SaveLanguage 0===t.errorCode, prePayRet.errorCode).
           ret=5 (ERROR_INVALID_COMMAND) cukup INFO — entri [ERROR] pertamanya
           sudah dari makeDispatch. */
        var errc, note = '', __dataTxt = ''; /* r50: isi data jawaban server — utk log utuh */
        if (resp.compress) {
          note = ' · compress';
          try { __dataTxt = require('lz-string').decompressFromUTF16(resp.data) || ''; errc = JSON.parse(__dataTxt).errorCode; } catch (e) { }
        } else {
          __dataTxt = resp.data || '';
          try { errc = JSON.parse(resp.data).errorCode; } catch (e) { }
        }
        var __u = (msg && (msg.userId || msg.uid)) || '-';
        var __ms = Date.now() - t0, __pk = pkt(msg);
        /* r42 — FORMAT BARIS = contoh owner ("⚔️ [ main-server ] user.enterGame SUCCESS!!! ·
           userId:1001 · 45ms — player enter game" / "🚨 [ main-server ] friend.friendServerAction
           FAILED!!! · userId:1001 · ret:5 · ERROR_INVALID_COMMAND · ShowErrorTips · 1ms — no
           handler in server · client show error tips") — panggilan pertama tanpa handler = entri
           🚨 (waktu diukur logger); ulangan = baris dim (MODSTATS.missing tetap dihitung). */
        if (resp.ret === 5) {
          /* r48 (owner: "JELASIN ERRORNYA!!" · "ngapain ada showErrorTips" · ekor
             "— no handler in server · client show error tips" = karangan, dihapus):
             error dijelaskan utuh di dalam tabel — nama + id errorDefine + file yang
             dicari dan memang tidak ada; tanpa token kosong, tanpa ekor karangan. */
          var __f = (msg && msg.type) + '/' + (msg && msg.action) + '.js';
          if (global.__MISSFRESH === __pk) {
            global.__MISSFRESH = null;
            LOGE(__pk + ' FAILED!!! · ' + kvOf(msg) + 'ret:5 · error:ERROR_INVALID_COMMAND (id:5, no file in server) · file:' + __f + ' not found · ' + __ms + 'ms');
          } else {
            LOGV(__pk + ' · ' + kvOf(msg) + 'ret:5 · error:ERROR_INVALID_COMMAND (id:5, no file in server) · file:' + __f + ' not found · ' + __ms + 'ms');
          }
        } else if (errc > 0) {
          LOGW(__pk + ' FAILED!!! · ' + kvOf(msg) + 'ret:' + resp.ret + ' · errorCode:' + errc + ' · ' + __ms + 'ms' + note + (__dataTxt ? ' · data:' + __dataTxt : ''));
        } else if (resp.ret !== 0) {
          /* r59 (owner: "sempurnakan dulu untuk chat-server wajib Sempurna") — envelope
             ret != 0 tanpa errorCode dalam data (contoh ASLI: chat.sendMsg ret:36001 —
             klien main.min.js: 36001==t.ret → BarTypeTips) = FAILED!!! jujur, bukan
             SUCCESS palsu. WIRE tetap identik 4 server (R10). */
          LOGE(__pk + ' FAILED!!! · ' + kvOf(msg) + 'ret:' + resp.ret + ' · ' + __ms + 'ms' + note + (__dataTxt ? ' · data:' + __dataTxt : ''));
        } else {
          if (__pk !== 'user.enterGame') LOG(__pk + ' SUCCESS!!! · ' + kvOf(msg) + __ms + 'ms' + note + ' · ret:' + resp.ret + (__dataTxt ? ' · data:' + __dataTxt : '')); /* r42: enterGame = baris kaya entlog sendiri — tanpa baris tipis dobel */
          if (__pk === 'teamDungeonTeam.startBattle') LOG('########BattleStart#########' + Date.now() + ' · teamDungeonTeam · userId:' + __u); /* r42: contoh owner */
          if (__pk === 'teamDungeonTeam.queryBattleRecord') LOG('########BattleEnd#########' + Date.now() + ' · SUCCESS!!! · userId:' + __u); /* r42: contoh owner */
        }
        if (cb) cb(resp);
      });
      s.on('disconnect', function (reason) {
        if (global.MODSTATS && global.MODSTATS.conn > 0) global.MODSTATS.conn--;
        LOG('server disconnect reason · id:' + s.id + ' · session:' + (Date.now() - since) + 'ms · clientsCount:' + Math.max(0, io.engine.clientsCount - 1)); /* r42: "server disconnect reason" verbatim main.min.js (format contoh owner); clientsCount-1 = socket penutup masih terhitung engine */
      });
      s.on('error', function (e) { LOGE('socket error FAILED!!! · id:' + s.id + ' · ' + e); });
    });
    return io;
  }

  /* r50 (owner: "rincian berdasarkan main.min.js !! bukan dari asumsi" · "log itu
     penting wajib lengkaps jangan di potong!!") — SEMUA field payload ASLI klien
     masuk baris log: k:v utk skalar, k:JSON utk objek/array — tanpa potongan. */
  function kvOf(o) {
    var a = [], k;
    for (k in o) {
      var v = o[k];
      if (v === undefined) continue;
      a.push(k + ':' + (v !== null && typeof v === 'object' ? JSON.stringify(v) : String(v)));
    }
    return a.length ? a.join(' · ') + ' · ' : '';
  }
  // HTTP POST (lapisan teamDungeonTeam — httpReqHandler klien):
  // POST url, Content-Type: application/x-www-form-urlencoded, body "data=<JSON>"
  function attachHttp(hs, opts) {
    hs._httpHandled = true; // default-404 menuruni diri
    hs.on('request', function (req, res) {
      var path = (req.url || '/').split('?')[0];
      if (path !== '/' && path !== '') { LOGV('http ' + req.method + ' ' + path + ' · 404 · FAILED!!!'); res.writeHead(404); return res.end('404'); }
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
        var __pk2 = payload ? pkt(payload) : '', __u2 = (payload && (payload.userId || payload.uid || payload.accountToken)) || '-', __ms2 = Date.now() - t0;
        if (resp.ret === 5) {
          /* r48 (owner: "JELASIN ERRORNYA!!") — sama seperti jalur socket: error
             utuh di tabel, tanpa ShowErrorTips, tanpa ekor karangan. */
          var __f2 = (payload && payload.type) + '/' + (payload && payload.action) + '.js';
          if (global.__MISSFRESH === __pk2) {
            global.__MISSFRESH = null;
            LOGE(__pk2 + ' FAILED!!! · ' + kvOf(payload) + 'ret:5 · error:ERROR_INVALID_COMMAND (id:5, no file in server) · file:' + __f2 + ' not found · ' + __ms2 + 'ms');
          } else {
            LOGV(__pk2 + ' · ' + kvOf(payload) + 'ret:5 · error:ERROR_INVALID_COMMAND (id:5, no file in server) · file:' + __f2 + ' not found · ' + __ms2 + 'ms');
          }
        } else if (ecH > 0) {
          LOGW(__pk2 + ' FAILED!!! · ' + kvOf(payload) + 'ret:' + resp.ret + ' · errorCode:' + ecH + ' · ' + __ms2 + 'ms' + (resp.data ? ' · data:' + resp.data : ''));
        } else if (resp.ret !== 0) {
          /* r59 — jalur httpReqHandler: sama dengan jalur socket, FAILED!!! jujur
             utk envelope ret != 0 tanpa errorCode (WIRE tetap identik 4 server — R10). */
          LOGE(__pk2 + ' FAILED!!! · ' + kvOf(payload) + 'ret:' + resp.ret + ' · ' + __ms2 + 'ms' + (resp.data ? ' · data:' + resp.data : ''));
        } else {
          LOG(__pk2 + ' SUCCESS!!! · ' + kvOf(payload) + __ms2 + 'ms' + ' · ret:' + resp.ret + (resp.data ? ' · data:' + resp.data : ''));
          if (__pk2 === 'teamDungeonTeam.startBattle') LOG('########BattleStart#########' + Date.now() + ' · teamDungeonTeam · userId:' + __u2);
          if (__pk2 === 'teamDungeonTeam.queryBattleRecord') LOG('########BattleEnd#########' + Date.now() + ' · SUCCESS!!! · userId:' + __u2);
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(resp));
      });
    });
  }
  return { attach: attach, attachHttp: attachHttp, ok: ok, makeDispatch: makeDispatch, embedCheck: embedCheck };
})();
/* action files adalah modul terpisah — W dipublikasikan agar mod(msg, ctx) bisa W.ok() (R30: stub dihapus — tak ada lagi balasan pseudo-sukses)
   (satu proses = satu W; isi identik antar server — R10 tetap terpenuhi) */
if (!global.W) global.W = W;

'use strict';
/* chat-server/index.js — entry komponen (R6). Self-contained: blok WIRE di bawah
   adalah salinan generator (R10), dispatch ke folder <type>/<action>.js. */
var HTTP = require('http'), P = require('path'), FS = require('fs');
var ROOT = __dirname; // server/chat-server
var CFGD = env.config; // konfigurasi komponen ini (dari config.json via boot)
var LOGDIR = env.LOGDIR;
var __LOGFILE = P.join(LOGDIR, 'log.txt');
var __COMP__ = 'chat-server';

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
  if (/^harvest\.pack/.test(line)) return '🧹';
  if (/^debug online/.test(line)) return '🛠️';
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
/* LOG — SATU KONSOL, SATU FILE (owner 17+21 Des): sistem/debug/log/log.txt.
   GAYA R19 (owner 21 Des: "tambah └─ malah makin jelek!! di percantik — emoji
   style yg bagus"): judul "[HH:MM:SS] IKON [komponen]" — IKON PER KOMPONEN —
   + sub-judul pesan RATA KIRI (└─ dan indent dihapus). 🚨 = error, ⚠️ = warn. */
function LOG(line) {
  var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000), ts = ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2);
  var isErr = /\bERROR\b|FATAL|Uncaught|exception|\bfailed\b|\berror\b/i.test(line); /* r50: kata utuh — errorCode di data JSON tidak lagi dianggap error */
  if (global.MODSTATS && isErr) global.MODSTATS.err++;
  var ic = ICON(line, isErr ? 'ERROR' : '', __COMP__); /* r36fix: sekali, sebelum prepend */
  line = ic + ' [ ' + __COMP__ + ' ] ' + line; /* r42: label body — format contoh owner "🎫 [ login-server ] …" */
  console.log("[" + __COMP__ + "]" + (isErr ? "[ERROR]" : "") + "\n" + line);
  memlog("[" + ts + "] " + ic + " [" + __COMP__ + "]" + (isErr ? "[ERROR]" : "") + "\n" + line + "\n"); /* r35: memori · r36: ikon judul gaya r31 */
}
function TS0() { var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000); return ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2); }
function LOGE(line) { // error eksplisit — 🐞/🚨 di judul (r36 gaya r31) + ikon semantik di pesan
  var ic = ICON(line, 'ERROR', __COMP__);
  line = ic + ' [ ' + __COMP__ + ' ] ' + line;
  console.log("[" + __COMP__ + "][ERROR]\n" + line);
  memlog("[" + TS0() + "] " + ic + " [" + __COMP__ + "][ERROR]\n" + line + "\n"); /* r35: memori */
  if (global.MODSTATS) global.MODSTATS.err++;
}
function LOGW(line) { // peringatan — ⚠️ di judul (r36 gaya r31) + di pesan
  var ic = ICON(line, 'WARN', __COMP__);
  line = ic + ' [ ' + __COMP__ + ' ] ' + line;
  console.log("[" + __COMP__ + "][WARN]\n" + line);
  memlog("[" + TS0() + "] " + ic + " [" + __COMP__ + "][WARN]\n" + line + "\n"); /* r35: memori */
  if (global.MODSTATS) global.MODSTATS.warn++;
}
function LOGV(line) { // verbose — [V] dilepas (r17) · ikon r34 di depan pesan
  var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000), ts = ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2);
  var ic = ICON(line, '', __COMP__);
  line = ic + ' [ ' + __COMP__ + ' ] ' + line;
  console.log("[" + __COMP__ + "]\n" + line);
  memlog("[" + ts + "] " + ic + " [" + __COMP__ + "]\n" + line + "\n"); /* r35: memori · r36: ikon judul */
}

var ctx = { hotAction: CFGD.hotAction !== false, config: CFGD, allConfig: env.allConfig || {}, ROOT: ROOT };
/* r79 — EMBED: cadangan byte-identik handler deployment (pola r56/r59/r60 —
   registerUser). Dipakai HANYA bila file di disk EACCES (milik proses lain,
   chmod EPERM di FUSE) atau ENOENT; file valid di disk SELALU menang (r25-safe).
   Regenerasi WAJIB tiap ronde yang mengubah file di bawah — scripts/build_r79.py
   membaca ulang dari disk (⚠️ beda dilaporkan embedCheck saat boot). */
var EMBED = {
  "chat/login.js": "\n'use strict';\n/* chat.login \u2014 kontrak 1:1 dari klien ASLI (main.min_777039fc.js, grep 26 Des):\n   chatLoginRequest: ts.processHandlerWithChat({type:\"chat\",action:\"login\",\n     userId:UserInfoSingleton.getInstance().userId,\n     serverId:UserInfoSingleton.getInstance().getServerId(),version:\"1.0\"}, function(e){\u2026})\n   - callback klien TIDAK membaca isi respons (langsung lanjut 4 joinRoom) \u2014\n     respons = identitas request yang dibalik (tanpa field karangan).\n   - userId + serverId disematkan ke socket: _serverId entri chat (field\n     _serverId/_oriServerId entri ChatDataBaseClass) diambil dari sini karena\n     request sendMsg TIDAK membawa serverId. */\nmodule.exports = function (msg, ctx) {\n  var sock = ctx && ctx.sock;\n  if (sock) {\n    sock._chatUserId = msg && msg.userId;\n    sock._chatServerId = msg && msg.serverId;\n  }\n  return W.ok({ userId: msg && msg.userId, serverId: msg && msg.serverId });\n};\n",
  "chat/joinRoom.js": "\n'use strict';\n/* chat.joinRoom \u2014 kontrak 1:1 dari klien ASLI (main.min_777039fc.js, grep 26 Des):\n   chatJoinRequest: ts.processHandlerWithChat({type:\"chat\",action:\"joinRoom\",\n     userId:\u2026,roomId:e,version:\"1.0\"},function(e){t&&t(e)})\n   \u2192 respons DIBERIKAN KE ts.chatJoinRecord(e): var t=e._record;\n     for(var o in t){var a=t[o]; \u2026 ChatDataBaseClass.getData(a) \u2026}\n   - _record = PETA entri chat (kunci tak dibaca klien; iterasi for-in) \u2014\n     entri tanpa _type DIBUANG klien (void 0==t._type \u2192 void 0).\n   - 4 panggilan pertama (bukti log device r23 \"chat joinRoom\u00d74\"): world +\n     guild + team-dungeon + team \u2014 roomId = nilai dari user.registChat\n     (_worldRoomId/_guildRoomId/_teamDungeonChatRoom/_teamChatRoom).\n   - Riwayat = memori sesi (ctx.history per ruang, cap 100 \u2014 klien menyimpan\n     maks 60 per kind: chatNotifyData splice) \u2192 _record = entri terakhir.\n   - keanggotaan ruang = ctx.rooms (daftar socket per roomId; satu socket\n     berada di 4 ruang sekaligus) \u2014 sumber push ctx.io (event \"Notify\"). */\nmodule.exports = function (msg, ctx) {\n  var room = String((msg && msg.roomId) || '');\n  if (!room) return { ret: 8, data: '', compress: false }; /* ERROR_LACK_PARAM \u2014 errorDefine.json id=8 */\n  var sock = ctx && ctx.sock;\n  var rooms = (ctx && ctx.rooms) || (ctx && (ctx.rooms = {}));\n  var hist = (ctx && ctx.history) || (ctx && (ctx.history = {}));\n  if (sock) {\n    rooms[room] = rooms[room] || [];\n    if (rooms[room].indexOf(sock) < 0) rooms[room].push(sock);\n  }\n  var list = hist[room] || (hist[room] = []);\n  var rec = {}, n = 0;\n  for (var i = Math.max(0, list.length - 60); i < list.length; i++) rec[n++] = list[i];\n  return W.ok({ roomId: room, _record: rec }, true);\n};\n",
  "chat/leaveRoom.js": "\n'use strict';\n/* chat.leaveRoom \u2014 kontrak 1:1 dari klien ASLI (main.min_777039fc.js, grep 26 Des):\n   chatLeaveRequest: ts.processHandlerWithChat({type:\"chat\",action:\"leaveRoom\",\n     userId:\u2026,roomId:e,version:\"1.0\"},function(e){t&&t(e)})\n   - isi respons tidak dibaca klien (callback hanya diteruskan) \u2014 respons = echo\n     roomId; yang nyata = socket KELUAR dari daftar anggota ruang (ctx.rooms) \u2192\n     push \"Notify\" ruang itu berhenti untuk socket ini.\n   - satu socket bisa berada di beberapa ruang (login = joinRoom\u00d74) \u2014 hanya\n     roomId yang diminta yang dilepas. */\nmodule.exports = function (msg, ctx) {\n  var room = String((msg && msg.roomId) || '');\n  if (!room) return { ret: 8, data: '', compress: false }; /* ERROR_LACK_PARAM \u2014 errorDefine.json id=8 */\n  var sock = ctx && ctx.sock;\n  var rooms = (ctx && ctx.rooms) || (ctx && (ctx.rooms = {}));\n  var arr = rooms[room];\n  if (arr && sock) {\n    var i = arr.indexOf(sock);\n    if (i >= 0) arr.splice(i, 1);\n  }\n  return W.ok({ roomId: room });\n};\n",
  "chat/sendMsg.js": "\n'use strict';\n/* chat.sendMsg \u2014 kontrak 1:1 dari klien ASLI (main.min_777039fc.js, grep 26 Des):\n   ToolCommon.sendMsg(content,kind,msgType,param,cb): pilih roomId per kind\n     (worldRoomId / guildRoomId / teamDungeonChatRoom / teamChatRoomId) lalu\n     ts.processHandlerWithChat({type:\"chat\",action:\"sendMsg\",userId,kind,content,\n       msgType,param,roomId,version:\"1.0\"},\n       function(e){ ts.createLocalData(content,kind,e._time,msgType,param) \u2026 },   \u2190 respons: _time saja\n       function(t){ 36001==t.ret && BarTypeTips(chatMain id3) })                   \u2190 envelope ret 36001 = diam\n   PUSH ke anggota ruang = event \"Notify\" (klien startChatListenNotify):\n     e.ret==\"SUCCESS\" (STRING) \u00b7 e.data = string JSON {_msg:entri} \u00b7 e.compress.\n   ENTRI = ChatDataBaseClass.getData (13 field dibaca klien; entri tanpa _type\n     DIBUANG klien): _id,_time,_kind,_name,_content,_image,_param,_type,\n     _headEffect,_headBox,_oriServerId,_serverId,_showMain \u2014 _headBoxId klien\n     dibaca dari field _headBox.\n   MESSAGE_KIND (main.min.js): SYSTEM=1 WORLD=2 GUILD=3 PRIVATE=4 WORLD_TEAM=5\n     TEAM=6 \u00b7 TeamDungeonBroadcastID=50 (undangan tim dungeon lewat friend modul).\n   _name/_image = fakta store (sdk-server/data/store.js: nickName, headerImage) \u2014\n     identitas penerima; _serverId/_oriServerId = serverId chat.login socket.\n   FORBIDDEN = global.CHATFORBIDDEN {userId: finishTime epoch-ms} 0 = selamanya\n     (sumber = forbiddenChat enterGame {users,finishTime}; klien memfilter lokal\n     lewat setUserBidden \u2014 server menegakkan: ret:36001, klien menampilkan tips).\n   msgType bisa undefined (ToolCommon.sendMsg WORLD void 0) \u2192 _type=0 (CT_NULL)\n     agar entri tidak dibuang klien. */\nvar store = require('../../sdk-server/data/store.js');\nmodule.exports = function (msg, ctx) {\n  var room = String((msg && msg.roomId) || '');\n  if (!room || msg.userId === undefined || msg.kind === undefined || msg.content === undefined)\n    return { ret: 8, data: '', compress: false }; /* ERROR_LACK_PARAM \u2014 errorDefine.json id=8 */\n  var now = Date.now();\n  var forb = global.CHATFORBIDDEN || {};\n  var f = forb[msg.userId];\n  if (f !== undefined && (f === 0 || f > now)) return { ret: 36001, data: '', compress: false };\n  var u = store.load(String(msg.userId)) || {};\n  var sock = ctx && ctx.sock;\n  var sid = sock && sock._chatServerId !== undefined ? sock._chatServerId : (msg && msg.serverId);\n  var entry = {\n    _id: msg.userId,\n    _time: now,\n    _kind: msg.kind,\n    _name: u.nickName !== undefined ? String(u.nickName) : String(msg.userId),\n    _content: msg.content,\n    _image: u.headerImage !== undefined ? String(u.headerImage) : '',\n    _param: msg.param,\n    _type: typeof msg.msgType === 'number' ? msg.msgType : 0,\n    _oriServerId: sid,\n    _serverId: sid,\n    _showMain: false\n  };\n  var hist = (ctx && ctx.history) || (ctx && (ctx.history = {}));\n  var list = hist[room] || (hist[room] = []);\n  list.push(entry);\n  if (list.length > 100) list.splice(0, list.length - 100);\n  var payload = { ret: 'SUCCESS', data: JSON.stringify({ _msg: entry }), compress: false };\n  if (ctx && ctx.io) ctx.io(room, null, payload, sock); /* r59: except = pengirim (echo lokal sudah dari respons) */\n  return W.ok({ _time: entry._time });\n};\n",
  "chat/getRecord.js": "\n'use strict';\n/* chat.getRecord \u2014 kontrak 1:1 dari klien ASLI (main.min_777039fc.js, grep 26 Des):\n   BroadcastSingleton.getTeamDungeonInfoRecord: ruang = teamDungeonChatRoom;\n     ts.processHandlerWithChat({type:\"chat\",action:\"getRecord\",userId,roomId,\n       startTime:t.teamDungeonInfoStartTime,version:\"1.0\"},\n       function(t){ for(var n in t._record){ ChatDataBaseClass.getData(t._record[n])\n         \u2192 setSystemInfoArray(o) \u2192 ts.chatNotifyData(o) } })\n   - startTime = _time entri terakhir yang klien pegang (naik sendiri saat entri\n     WORLD_TEAM lebih baru) \u2192 kirim HANYA entri _time > startTime (incremental);\n     startTime 0 / tidak ada = entri terakhir (cap 60 \u2014 klien simpan maks 60/kind).\n   - _record = PETA entri (kunci tak dibaca klien); entri tanpa _type dibuang\n     klien \u2014 entri simpanan sendMsg selalu punya _type. */\nmodule.exports = function (msg, ctx) {\n  var room = String((msg && msg.roomId) || '');\n  if (!room) return { ret: 8, data: '', compress: false }; /* ERROR_LACK_PARAM \u2014 errorDefine.json id=8 */\n  var hist = (ctx && ctx.history) || (ctx && (ctx.history = {}));\n  var list = hist[room] || (hist[room] = []);\n  var st = typeof msg.startTime === 'number' ? msg.startTime : 0;\n  var rec = {}, n = 0;\n  for (var i = 0; i < list.length; i++) {\n    if (st > 0 && list[i]._time <= st) continue;\n    rec[n++] = list[i];\n  }\n  return W.ok({ roomId: room, _record: rec }, true);\n};\n"
};
var dispatch = W.makeDispatch(ROOT, LOG, ctx, EMBED);
W.embedCheck(ROOT, LOG, EMBED);
var hs = HTTP.createServer(function (req, res) { if (hs._httpHandled) return; res.writeHead(404); res.end(); });

W.attach(hs, { name: 'chat-server', verify: true, dispatch: dispatch });
hs.on('error', function (e) { LOGE('chat-server listen FAILED!!! · ' + e.message); });
/* r47 (owner: "tidak pakai ASUMSI!! cek fakta baru improve") — daftar ready = FAKTA DISK:
   dispatch r10 menjawab dari folder <type>/<action>.js — handler sesungguhnya = file yang
   ADA (chat.getRecord/joinRoom/leaveRoom/login/sendMsg), dibaca ulang tiap boot; push
   Notify = mekanisme asli ctx.io (event "Notify" — klien listenNotify) */
var ACTS = [];
(function () {
  try { FS.readdirSync(ROOT).forEach(function (t) {
    var td = P.join(ROOT, t); try { if (!FS.statSync(td).isDirectory()) return; } catch (e) { return; }
    try { FS.readdirSync(td).forEach(function (a) { if (/\.js$/.test(a)) ACTS.push(t + '.' + a.slice(0, -3)); }); } catch (e) { }
  }); } catch (e) { }
})();
ACTS.sort();
hs.listen(CFGD.port, CFGD.host || '127.0.0.1', function () {
  LOG('chat-server :' + CFGD.port + ' online SUCCESS!!! · serverurl:http://' + (CFGD.host || '127.0.0.1') + ':' + CFGD.port + ' · verify:true (login check on) · ready:' + (ACTS.length ? ACTS.join(' + ') : 'files:0 · answer ret:5 ERROR_INVALID_COMMAND') + ' · push:Notify'); /* r45: nama server + fase · r47: ready dari disk + push Notify asli */
});

/* ruang chat + push Notify (event "Notify" — klien listenNotify) */
var rooms = {};
ctx.rooms = rooms; // dibagi ke action chat (joinRoom/leaveRoom/sendMsg)
/* r59: except = socket pengirim — klien sudah echo lokal (createLocalData dari
   respons sendMsg e._time); push ke pengirim = pesan dobel di chatData. */
ctx.io = function (room, ev, obj, except) {
  var r = rooms[room];
  if (r) r.forEach(function (s) { if (except && s === except) return; try { s.emit('Notify', obj); } catch (e) { } });
};


};
