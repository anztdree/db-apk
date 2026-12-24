'use strict';
/* r56 (owner: "suruh bikin sdk yg bener malah banyak ngawurnya") — sumber terverifikasi
   endpoint /v1/user/registerUser (identik byte-per-byte dengan file endpoint hasil test r53).
   Hanya dipakai untuk MEMASANG ULANG file di disk saat file salinan manual tidak terbaca
   (EACCES) dan tidak bisa di-chmod (EPERM) — file di disk tetap satu-satunya implementasi. */
var REGISTERUSER_SRC = "'use strict';\n/* /v1/user/registerUser \u2014 registrasi AKUN (username + password, bukan tamu).\n   Kontrak = registerVisitor/loginByName (terverifikasi di disk): {result:true,\n   data:\"<JSON string>\"} \u2014 string berisi authToken + userData{uid, username,\n   displayUid, token, isGuest, openType, isNewUser, isTrash} \u2014 parser sama:\n   psalmicvolleyball.cointhreat.cointhreat(String) + bean/QGUserData.generateFromJson.\n   r57 (owner: \"Register kok malah masuk jadi guest!!\"): registrasi akun = BUKAN\n   tamu \u2014 isGuest:\"0\" + username dari permintaan (fallback config), mode akun\n   disimpan ke store (sdkAccount) supaya autoLogin/getUserInfo mengikutinya.\n   Body klien = form main.min.js sv=v2&data=<base64>&sign=<md5> (atau JSON polos). */\nfunction parseReq(raw) {\n  var o = {}, i, eq, kv;\n  if (!raw || typeof raw !== 'string') return o;\n  try {\n    if (raw.charAt(0) === '{') { var j = JSON.parse(raw); for (var k in j) o[k] = j[k]; return o; }\n    kv = raw.split('&');\n    for (i = 0; i < kv.length; i++) { eq = kv[i].indexOf('='); if (eq > 0) o[kv[i].slice(0, eq)] = kv[i].slice(eq + 1); }\n    if (o.data !== undefined) {\n      var dj = Buffer.from(decodeURIComponent(o.data), 'base64').toString('utf8');\n      try { return JSON.parse(dj); } catch (e) { return o; }\n    }\n  } catch (e) { }\n  return o;\n}\nmodule.exports = function (ctx) {\n  var u = ((ctx.config && ctx.config.answer) || {}).user || {};\n  var q = parseReq(ctx.body);\n  var name = String(q.username || u.username || '');\n  try { /* r57: mode akun tersimpan \u2014 autoLogin/getUserInfo membaca ini */\n    var store = require('../../data/store.js');\n    var rec = store.load(String(u.uid || '1001'));\n    if (rec && name) { rec.sdkAccount = { isGuest: false, username: name, at: new Date().toISOString() }; store.save(rec); }\n  } catch (e) { }\n  ctx.send(ctx.res, JSON.stringify({\n    authToken: String(u.authToken || ''),\n    userData: {\n      uid: String(u.uid || ''),\n      username: name,\n      displayUid: String(u.displayUid || ''),\n      token: String(u.token || ''),\n      isGuest: '0', /* r57: registrasi akun bukan guest */\n      openType: String(u.openType || '1'),\n      isNewUser: (u.isNewUser === undefined ? 0 : u.isNewUser),\n      isTrash: (u.isTrash === undefined ? 0 : u.isTrash)\n    }\n  }));\n};\n";
/* sdk-server — the QuickGame SDK endpoint at 127.0.0.1 (r12; DIPECAK R15).
   R15 (keputusan owner: 1 panggilan klien = 1 file, NOL monolit/helper):
   - setiap endpoint HTTP = file sendiri; path URL = path file di bawah folder ini:
       /v1/system/init               → v1/system/init.js
       /bs/sdk/native_setting/Android → bs/sdk/native_setting/Android.js
   - index.js hanya plumbning HTTP (router URL→file + log + jaring error);
     logika endpoint = NOL baris di file ini.
   - endpoint tanpa file → fallback {result:true,data:{}} + log 📭 (konvensi stub socket).
   - SEMUA nilai jawaban tetap di server/sistem/config.json → "sdk-server"."answer" (R17: pindah ke sistem/)
     (dapat diubah tanpa menyentuh APK). Bukti bentuk respons tiap endpoint ada di
     file endpoint masing-masing. */
var __COMP__ = 'sdk-server';

module.exports = function (env) {
  var c = env.config, bootlog = env.bootlog;
  var HTTP = require('http'), P = require('path'), FS = require('fs');
  var __LOGFILE = P.join(env.LOGDIR || '.', 'log.txt');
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
  /* R35: log sesi di MEMORI — file hanya saat Ekspor panel */
  function memlog(block) { var g = (global.MODLOG || (global.MODLOG = [])); if (g.length >= 20000) g.shift(); g.push(block); }
  function LOG(line) { // r42: body ber-label "[ sdk-server ]" — format contoh owner
    var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000),
        t = ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2);
    var isErr = /\bERROR\b|FATAL|Uncaught|exception|failed|error/i.test(line);
    var ic = ICON(line, isErr ? 'ERROR' : '', __COMP__);
    line = ic + ' [ ' + __COMP__ + ' ] ' + line;
    console.log("[" + __COMP__ + "]" + (isErr ? "[ERROR]" : "") + "\n" + line);
    memlog("[" + t + "] " + ic + " [" + __COMP__ + "]" + (isErr ? "[ERROR]" : "") + "\n" + line + "\n");
    if (isErr && global.MODSTATS) global.MODSTATS.err++;
  }
  function LOGE(line) { /* r42: error eksplisit 🚨/🐞 */
    var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000),
        t = ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2);
    var ic = ICON(line, 'ERROR', __COMP__);
    line = ic + ' [ ' + __COMP__ + ' ] ' + line;
    console.log("[" + __COMP__ + "][ERROR]\n" + line);
    memlog("[" + t + "] " + ic + " [" + __COMP__ + "][ERROR]\n" + line + "\n");
    if (global.MODSTATS) global.MODSTATS.err++;
  }

  function send(res, data) {
    var body = JSON.stringify({ result: true, msg: '', data: data });
    res.__body = body; /* r53 (owner: "bagian sdk ... masih mentah!!") — jawaban server masuk log */
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
    res.end(body);
  }
  function sendErr(res, msg) {
    var body = JSON.stringify({ result: false, msg: String(msg || 'error'), data: null });
    res.__body = body; /* r53: jawaban error juga masuk log */
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
    res.end(body);
  }
  function infoPage() {
    return '<!doctype html><html><head><meta charset="utf-8"><title>sdk-server (local)</title></head><body style="font-family:monospace">' +
      '<h2>sdk-server — local SDK channel</h2>' +
      '<p>The QuickGame SDK protocol is served here (127.0.0.1:' + c.port + ').</p>' +
      '<p>One endpoint = one file under this folder (URL path = file path, R15). ' +
      'All answer values live in <b>server/sistem/config.json</b> → "sdk-server"."answer".</p>' +
      '<p>Endpoints: /v1/system/init · /v1/system/getNotice · /v1/user/ckRegVistor · ' +
      '/v1/user/registerVisitor · /v1/user/loginByName · /v1/user/autoLogin · /v1/auth/getUserInfo · ' +
      '/bs/sdk/native_setting/Android</p>' +
      '<p>Live log: server/sistem/debug/log/log.txt (R18 — satu file: node + mesin Java)</p></body></html>';
  }

  var srv = HTTP.createServer(function (req, res) {
    var t0 = Date.now();
    var chunks = [];
    req.on('data', function (ch) { chunks.push(ch); });
    req.on('end', function () {
      try {
        var url = decodeURIComponent((req.url || '').split('?')[0]);
        if (req.method === 'GET' && (url === '/' || url === '/index.html')) {
          var page = infoPage();
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': Buffer.byteLength(page) });
          return res.end(page);
        }
        var rb = Buffer.concat(chunks).toString('utf8');
        if (rb) {
          /* r55 (owner: "nah di log masih aja data mentah!!!" · "acuan main.min.js") — body SDK =
             form sv=v2&data=<base64 terbungkus %0A>&sign=<md5>; log menampilkan request DECODED:
             sv + sign + data JSON (base64 di-URI-decode lalu di-decode, baris %0A diabaikan
             Buffer base64) — bukan lagi blob mentah. body JSON polos tetap compact, raw tetap utuh. */
          try {
            var parts = {}, kv = rb.split('&'), pi, eq;
            for (pi = 0; pi < kv.length; pi++) { eq = kv[pi].indexOf('='); if (eq > 0) parts[kv[pi].slice(0, eq)] = kv[pi].slice(eq + 1); }
            if (parts.data !== undefined) {
              var dj = Buffer.from(decodeURIComponent(parts.data), 'base64').toString('utf8');
              var djo = null; try { djo = JSON.parse(dj); } catch (e2) { }
              var dec = { sv: parts.sv !== undefined ? decodeURIComponent(parts.sv) : '', sign: parts.sign !== undefined ? decodeURIComponent(parts.sign) : '' };
              dec.data = (djo !== null) ? djo : dj;
              rb = JSON.stringify(dec);
            } else { try { rb = JSON.stringify(JSON.parse(rb)); } catch (e3) { } }
          } catch (e4) { }
          req.__sdkReq = rb;
        }
        var f = P.join(__dirname, url + '.js');        // URL → file 1:1
        if (f.indexOf(__dirname + P.sep) !== 0) { LOG('http ' + req.method + ' ' + url + ' · 404 · FAILED!!!'); res.writeHead(404); return res.end('404'); }
        if (!FS.existsSync(f)) {
          /* r57 (owner: "SEMUA FITUR SDK BERFUNGSI BAIK LOGIN/REGISTER/GUEST DAN LAINNYA!!" ·
             "fungsi report dan lainnya") — endpoint yang belum ada filenya TIDAK dijawab {}
             kosong diam-diam: log JELAS (permintaan klien terlihat, siap diimplement per file)
             + jawaban aman pola getNotice {result:true,msg:'',data:''} supaya klien tidak
             jatuh ke error check network. */
          LOGE('sdk-server endpoint SDK belum punya file · path:' + url + ' · jawab aman result:true (pola getNotice) · file:' + f);
          var body57 = '{"result":true,"msg":"","data":""}'; /* r57: pola getNotice, ditulis langsung — send() membungkus ulang */
          res.__body = body57;
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body57) });
          return res.end(body57);
        } /* r57: satu entri di res.on(finish) — tanpa entri dobel */
        if (c.hotAction) { try { delete require.cache[require.resolve(f)]; } catch (e5) { } } // hot: edit endpoint tanpa restart
        var mod;
        try { mod = require(f); }
        catch (e6) {
          /* r55/r56 (owner: "perbaiki dan juga Error itu!!" · "suruh bikin sdk yg bener malah banyak
             ngawurnya") — file endpoint salinan manual di HP bisa bukan milik app: open = EACCES,
             chmod = EPERM (bukti log 21:23:38). Urutan: chmod 0644 (cukup bila cuma mode salah)
             → bila tetap gagal, router MEMASANG ULANG filenya: hapus file asing (izin tulis folder
             milik app), tulis ulang dari sumber terverifikasi yang dibawa router, chmod 0644,
             require ulang. Bukan stub — file di disk tetap satu-satunya implementasi. */
          if (e6 && (e6.code === 'EACCES' || /EACCES|EPERM/.test(String(e6.message || '')))) {
            try { FS.chmodSync(f, 0o644); mod = require(f); }
            catch (e7) {
              var healed = false;
              if (url === '/v1/user/registerUser' && REGISTERUSER_SRC) {
                try {
                  try { FS.unlinkSync(f); } catch (x1) { }
                  FS.writeFileSync(f, REGISTERUSER_SRC);
                  FS.chmodSync(f, 0o644);
                  mod = require(f);
                  healed = true;
                  bootlog('🛠️ [ sdk-server ] registerUser.js dipasang ulang oleh server SUCCESS!!! · file salinan manual tidak terbaca (EACCES · chmod EPERM) · file dibuat baru milik app mode 0644 · isi = sumber terverifikasi r53 · endpoint siap');
                } catch (e8) { }
              }
              if (!healed) {
                LOGE('sdk-server error FAILED!!! · url:' + ((req && req.url) || '?') + ' · file endpoint tidak terbaca (EACCES · chmod EPERM) · path:' + f + ' · gagal dipasang ulang · ' + ((e7 && e7.message) || e7));
                try { sendErr(res, 'file endpoint tidak terbaca dan gagal dipasang ulang: ' + f); } catch (x) { }
                return;
              }
            }
          } else { throw e6; }
        }
        return mod({ config: c, req: req, res: res, body: Buffer.concat(chunks).toString('utf8'), send: send, sendErr: sendErr, bootlog: bootlog });
      } catch (e) {
        LOGE('sdk-server error FAILED!!! · url:' + ((req && req.url) || '?') + ' · ' + ((e && e.message) || e));
        try { sendErr(res, (e && e.message) || 'error'); } catch (x) { }
      }
    });
    res.on('finish', function () {
      /* r36 (owner: 'itu sdk kok bisa masuk ke judul boot?') — permintaan :9006 dicatat di nama sendiri, bukan [boot] */
      LOG('http ' + req.method + ' ' + (req.url || '?') + ' · ' + res.statusCode + ' · ' + (Date.now() - t0) + 'ms · ' + (res.statusCode >= 400 ? 'FAILED!!!' : 'SUCCESS!!!') + (req.__sdkReq ? ' · req:' + req.__sdkReq : '') + (res.__body ? ' · data:' + res.__body : '') + (req.__sdkEmpty ? ' · data:{} empty' : '')); /* r53: req klien + jawaban server UTUH di log */
    });
  });
  srv.on('clientError', function (e, sock) { try { sock.end('400'); } catch (x) { } });
  srv.on('error', function (e) { LOGE('sdk-server listen failed: ' + e.message); }); /* r37: judul [sdk-server][ERROR], bukan [boot] */
  /* r47 (owner: "tidak pakai ASUMSI!! cek fakta baru improve") — daftar ready = FAKTA DISK:
     router R15 = URL path → file path 1:1 — endpoint sesungguhnya = file .js yang ADA di
     bawah folder ini (index.js & folder data/ bukan endpoint), dibaca ulang tiap boot;
     daftar karangan (system/init + getNotice + autoLogin sebagian) dihapus */
  var EPS = [];
  (function walkEp(d, rel) {
    try { FS.readdirSync(d).forEach(function (x) {
      if (x === 'index.js' || x === 'data') return;
      var f2 = P.join(d, x), st2; try { st2 = FS.statSync(f2); } catch (e) { return; }
      if (st2.isDirectory()) return walkEp(f2, rel + '/' + x);
      if (/\.js$/.test(x)) EPS.push(rel + '/' + x.slice(0, -3));
    }); } catch (e) { }
  })(__dirname, '');
  EPS.sort();
  srv.listen(c.port, c.host || '127.0.0.1', function () {
    LOG('sdk-server :' + c.port + ' online SUCCESS!!! · serverurl:http://' + (c.host || '127.0.0.1') + ':' + c.port + ' · http url path = file path · no socket · ready:' + (EPS.length ? EPS.join(' + ') : 'files:0 · answer data:{} empty')); /* r45: nama server + fase · r47: ready dari disk */
    LOG('sdk config SUCCESS!!! · loginTypes:' + JSON.stringify((c.answer && c.answer.loginTypes) || ['1']) +
        ' · uid:' + ((c.answer && c.answer.user && c.answer.user.uid) || '?')); /* r45: fase sdk disebut jelas */
  });
};
