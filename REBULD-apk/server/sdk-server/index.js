'use strict';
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
  /* R35: log sesi di MEMORI — file hanya saat Ekspor panel */
  function memlog(block) { var g = (global.MODLOG || (global.MODLOG = [])); if (g.length >= 20000) g.shift(); g.push(block); }
  function LOG(line) { // R19: ikon 🛰️ + sub-judul rata kiri + SATU file log.txt
    var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000),
        t = ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2);
    var ic = ICON(line, '', __COMP__); /* r36fix: sekali, sebelum prepend */
    line = ic + ' ' + line; /* ikon semantik di pesan */
    console.log("[" + __COMP__ + "]\n" + line);
    memlog("[" + t + "] " + ic + " [" + __COMP__ + "]\n" + line + "\n"); /* r35: memori · r36: ikon judul */
  }

  function send(res, data) {
    var body = JSON.stringify({ result: true, msg: '', data: data });
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
    res.end(body);
  }
  function sendErr(res, msg) {
    var body = JSON.stringify({ result: false, msg: String(msg || 'error'), data: null });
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
        var f = P.join(__dirname, url + '.js');        // URL → file 1:1
        if (f.indexOf(__dirname + P.sep) !== 0) { LOG('http 404 ' + url + ' · no file at path'); res.writeHead(404); return res.end('404'); } /* r41 */
        if (!FS.existsSync(f)) { LOG('http ' + url + ' · 200 · result=true · data={} · empty answer'); return send(res, {}); } /* r41: jawaban kosong dijelaskan */
        if (c.hotAction) delete require.cache[require.resolve(f)]; // hot: edit endpoint tanpa restart
        var mod = require(f);
        return mod({ config: c, req: req, res: res, body: Buffer.concat(chunks).toString('utf8'), send: send, sendErr: sendErr, bootlog: bootlog });
      } catch (e) {
        bootlog('sdk-server error ' + ((req && req.url) || '?') + ': ' + ((e && e.message) || e));
        try { sendErr(res, (e && e.message) || 'error'); } catch (x) { }
      }
    });
    res.on('finish', function () {
      /* r36 (owner: 'itu sdk kok bisa masuk ke judul boot?') — permintaan :9006 dicatat di nama sendiri, bukan [boot] */
      LOG('http ' + req.method + ' ' + (req.url || '?') + ' · ' + res.statusCode + ' · ' + (Date.now() - t0) + 'ms' + (res.statusCode >= 400 ? ' · request fail' : '')); /* r41: gagal ditandai */
    });
  });
  srv.on('clientError', function (e, sock) { try { sock.end('400'); } catch (x) { } });
  srv.on('error', function (e) { LOGE('sdk-server listen failed: ' + e.message); }); /* r37: judul [sdk-server][ERROR], bukan [boot] */
  srv.listen(c.port, c.host || '127.0.0.1', function () {
    LOG('sdk-server online on :' + c.port + ' · http /v1/* · sdk · channel\nsystem/init + getNotice + autoLogin · channel login answer'); /* r37 kaya -> r41: baris kedua = endpoint nyata */
    LOG('sdk config · loginTypes=' + JSON.stringify((c.answer && c.answer.loginTypes) || ['1']) + /* r37: kaya (config 39) */
        ' · uid=' + ((c.answer && c.answer.user && c.answer.user.uid) || '?') + '\nanswer from config · login types ready'); /* r41: baris kedua */
  });
};
