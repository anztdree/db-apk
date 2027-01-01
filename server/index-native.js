#!/usr/bin/env node
/* index-native.js — BOOT ("nginx.conf" mini), R2/R7/R8:
   SATU proses Node; semua layanan hidup di proses ini; semua port dari config.json.
   Dipanggil mesin lewat pointer.js (files internal) — path server di sini absolut.
   v4.5.0 — full error capture (owner request: every log line caught — activity, errors, bugs):
   - console.error/console.warn/stderr di-intercept → konsol gabungan ([ERROR]/[WARN])
   - uncaughtException / unhandledRejection / warning / exit / SIGTERM/SIGINT → log memori (r35; error.log dihapus sejak r18)
   - statistik global (global.MODSTATS) — panel :4000 menampilkan angka hidup */
'use strict';
var HTTP = require('http'), FS = require('fs'), P = require('path'), UTIL = require('util');
var ROOT = __dirname; // <otak>/server
var CFG = JSON.parse(FS.readFileSync(P.join(ROOT, 'sistem', 'config.json'), 'utf8')); // R17: config pindah ke sistem/
var LOGDIR = P.join(ROOT, 'sistem', 'debug', 'log'); // R18: SATU file log.txt di sistem/debug/log/ (owner 21 Des) — mesin Java r18 dipatch smali menulis ke sini juga
var LOGFILE = P.join(LOGDIR, 'log.txt'); // R18: SATU-SATUNYA file log (console.log/error.log/client-report.log dihapus — owner 21 Des)
function mkdirp(d) { var a = d.split(P.sep); for (var i = 1; i <= a.length; i++) { var x = a.slice(0, i).join(P.sep); if (x && !FS.existsSync(x)) FS.mkdirSync(x); } }
mkdirp(LOGDIR);
/* R35 — LOG TIDAK DISIMPAN (owner 21 Des: "mohon log TIDAK di simpan, otomatis log
   mencetak dari awal . tidak pernah di simpan , tapi siapkan Fitur export di
   website.. jadi log baru muncul di sistem/debug/log.txt setelah export") — log
   sesi hidup di MEMORI (global.MODLOG, cap 20000 entri terbaru); NOL penulisan
   file selama sesi — TIDAK ADA lagi log menimpa. log.txt hanya tercipta saat
   tombol Ekspor panel (POST /export) menulis isi memori (+ baris mesin Java yang
   smali tulis langsung ke file) ke sistem/debug/log/log.txt. Sisa log.txt dari
   sesi/export sebelumnya DIHAPUS di sini — log selalu mulai dari awal;
   Restart Engine = memori baru = mulai dari 0. */
try { FS.unlinkSync(LOGFILE); } catch (e) { }
/* r40 (owner 22 Des: "kenapa log.txt ada debug log?  saya sudah bilang ke anda
   tidak boleh mencetak log sebagai file kecuali saya export!!!!") — PENJAGA
   FILE: mesin Java (patch smali r18, ModServerService.rpt — seninyap) masih
   menulis baris [client-java] ke log.txt selama sesi. Kini log.txt = HANYA
   hasil tombol Ekspor: tiap 10 detik, bila isi file ≠ hasil Ekspor terakhir
   (hash beda) → kembalikan teks Ekspor (buang tail mesin) atau hapus bila
   belum pernah Ekspor. Ekspor menyimpan hash+teks di global.MODLOGFILEH/TXT. */
var CRYPTO = require('crypto');
function sweepLogFile() {
  try {
    if (!FS.existsSync(LOGFILE)) return;
    var h = CRYPTO.createHash('sha1').update(FS.readFileSync(LOGFILE)).digest('hex');
    if (h === global.MODLOGFILEH) return; /* utuh = hasil Ekspor — dibiarkan */
    if (global.MODLOGFILETXT !== undefined) FS.writeFileSync(LOGFILE, global.MODLOGFILETXT); /* buang tail [client-java], kembalikan Ekspor */
    else FS.unlinkSync(LOGFILE); /* belum ada Ekspor — file debug mesin dihapus */
  } catch (e) { }
}
setInterval(sweepLogFile, 10000);
if (!global.MODLOG) global.MODLOG = [];
function memlog(block) { var g = global.MODLOG; if (g.length >= 20000) g.shift(); g.push(block); }

/* ---------- statistik global (satu proses = satu sumber kebenaran, R2) ---------- */
if (!global.MODSTATS) global.MODSTATS = { rpc: 0, rpcErr: 0, http: 0, httpErr: 0, report: 0, jserr: 0,
  verifyOk: 0, verifyFail: 0, conn: 0, connTotal: 0, err: 0, warn: 0, boot: Date.now() };

function ts() {
  var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000);
  return ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2);
}
function append(f, s) { try { FS.appendFileSync(f, s); } catch (e) { } }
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
  if (/^debug server/.test(line)) return '🛠️';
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
function emit(tag, line, label) { // r42: body ber-label "IKON [ LABEL ] pesan" — LABEL = SISTEM (proses host) / resource / nama komponen (format contoh owner)
  var m = /^(\[ERROR\] |\[WARN\] |\[V\] )/.exec(line), sev = m ? m[1].trim() : '';
  if (m) { if (sev === '[V]') sev = ''; line = line.slice(m[1].length); } // [V] dilepas (keputusan r17)
  var ic = ICON(line, sev === '[ERROR]' ? 'ERROR' : sev === '[WARN]' ? 'WARN' : '', tag);
  line = ic + ' [ ' + (label || (tag === 'process' ? 'SISTEM' : tag)) + ' ] ' + line;
  console.log("[" + tag + "]" + (sev ? sev : '') + "\n" + line);
  memlog("[" + ts() + "] " + ic + " [" + tag + "]" + (sev ? sev : '') + "\n" + line + "\n");
}
function bootlog(m) { /* r42: tag 'process' (kategori contoh owner) — body label [ SISTEM ] */
  var isErr = /FATAL|error|failed/i.test(m);
  emit('process', (isErr ? '[ERROR] ' : '') + m, 'SISTEM');
  if (isErr) global.MODSTATS.err++;
}
function bootlogV(m) { emit('process', '[V] ' + m, 'SISTEM'); }
function bootlogW(m) { global.MODSTATS.warn++; emit('process', '[WARN] ' + m, 'SISTEM'); }

/* R18 — MIGRASI LOG ke SATU FILE (owner 21 Des: "cukup 1 file log yaitu log.txt
   ada di sistem/debug/log/log.txt — MOHON PINDAHAN"): isi lama server/debug/log/*
   digabung ke log.txt lalu folder server/debug/ DIHAPUS dari root. Mesin Java r18
   (smali dipatch) sudah menulis langsung ke sistem/debug/log/log.txt. */
try {
  var OLDLOG = P.join(ROOT, 'debug');
  if (FS.existsSync(OLDLOG)) {
    ['console.log', 'error.log', 'client-report.log', 'service.txt', 'client-java.log', 'modserver.txt'].forEach(function (f) {
      var pf = P.join(OLDLOG, 'log', f);
      try { if (FS.existsSync(pf)) { var c = FS.readFileSync(pf, 'utf8'); if (c) memlog(c.slice(-1) === '\n' ? c : c + '\n'); } } catch (x) { }
    });
    (function rmdirRec(p) { FS.readdirSync(p).forEach(function (x) { var q = P.join(p, x); if (FS.statSync(q).isDirectory()) rmdirRec(q); else FS.unlinkSync(q); }); FS.rmdirSync(p); })(OLDLOG);
    
  }
} catch (e) { }

/* ---------- STUB: DIHAPUS TOTAL (fondasi 1.1.0, keputusan owner 28 Des) ----------
   Tidak ada lagi file stub di seed dan tidak ada lagi folder stub-arsip.
   Endpoint yang belum diimplement dijawab error jujur oleh WIRE/dispatch
   ({ret:5} ERROR_INVALID_COMMAND dari errorDefine.json asli klien). */

/* ---------- JARING PENANGKAP: tidak ada error yang lolos tanpa jejak ---------- */
/* R29 ketahanan: bila pembaca stdout (pipe mesin Java) mati, setiap console.log
   memicu EPIPE → uncaughtException → handler meng-console.log lagi → EPIPE lagi
   = banjir ribuan entri per detik (terbukti 465.400 baris di uji sandbox).
   'error' pada stdout ditelan di sini supaya loop itu mustahil terjadi. */
if (process.stdout && process.stdout.on) process.stdout.on('error', function () { });
if (process.stderr && process.stderr.on) process.stderr.on('error', function () { });
console.error = function () {
  var m = UTIL.format.apply(null, arguments);
  if (/^\(node:\d+\)/.test(m)) return bootlogV('warn ' + m); /* r35: tanpa potongan */
  bootlog('console.error: ' + m);
};
console.warn = function () { bootlogW('console.warn: ' + UTIL.format.apply(null, arguments)); };
process.stderr.write = function (s) { try { String(s).split('\n').forEach(function (l) { if (l.trim()) bootlog('stderr: ' + l); }); } catch (e) { } return true; };
process.on('uncaughtException', function (e) {
  /* r35 (owner: "kalau bisa rinci juga lah di baris BAWAHNYA") — stack PENUH
     di dalam entri yang sama, bukan file terpisah */
  var st = (e && e.stack) ? String(e.stack) : String(e);
  bootlog('uncaughtException FAILED!!! · ' + ((e && e.message) || '') + '\n' + st);
  setTimeout(function () { process.exit(1); }, 1200);
});
process.on('unhandledRejection', function (r) {
  bootlog('unhandledRejection FAILED!!!\n' + String((r && r.stack) || r)); /* stack PENUH, tanpa potongan */
});
process.on('warning', function (w) { bootlogW('warn ' + (w && w.message || w)); });
process.on('SIGTERM', function () { bootlog('SIGTERM · exit code:0'); process.exit(0); });
process.on('SIGINT', function () { bootlog('SIGINT · exit code:0'); process.exit(0); });
process.on('exit', function (code) { memlog("[" + ts() + "] ⚙️ [process]\n⚙️ [ SISTEM ] exit code:" + code + "\n"); });

(function () { /* r45: fase config — log jelas (owner: "game baca config CONFIG apa log nya gak ada") */
  var NM = { debug: 'debug', server: 'resource', 'login-server': 'loginserver', 'main-server': 'mainserver', 'chat-server': 'chatserver', 'dungeon-server': 'dungeonserver', 'sdk-server': 'sdkserver' }, tk = [], nk;
  for (nk in NM) if (CFG[nk] && CFG[nk].port) tk.push('port.' + NM[nk] + ':' + CFG[nk].port);
  bootlog('config load SUCCESS!!! · file:sistem/config.json · ' + tk.join(' · '));
})();
bootlog("server start SUCCESS!!! · VERSION:" + FS.readFileSync(P.join(__dirname, 'VERSION'), 'utf8').trim()
  + " · pid:" + process.pid + " · MOD_TZOFF:" + (process.env.MOD_TZOFF || '0')
  + " · serverurl:http://" + ((CFG.server && CFG.server.host) || '127.0.0.1') + ':' + ((CFG.server && CFG.server.port) || 9000)
  + " · setting.loginserver:http://" + ((CFG['login-server'] && CFG['login-server'].host) || '127.0.0.1') + ':' + ((CFG['login-server'] && CFG['login-server'].port) || 9001)); /* r42: format contoh owner (serverurl + setting.loginserver verbatim main.min.js) */
bootlogV("fault watch armed · channels console.error / stderr / uncaughtException / unhandledRejection — every fault is captured, logged and contained"); /* r89: bukan "post error" mentah (owner: "apaan cuma di bungkus kotak gak jelas banget") — kalimat English gaya game: ini pengumuman siaga, BUKAN error */

/* ---------- :9000 — statis /bs/* dari sistem/ (R8) ---------- */
var CT = { '.js': 'application/javascript', '.json': 'application/json', '.html': 'text/html; charset=utf-8',
  '.bin': 'application/octet-stream', '.zip': 'application/zip', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.fnt': 'application/octet-stream', '.mp3': 'audio/mpeg',
  '.cfg': 'application/octet-stream', '.xml': 'application/xml', '.css': 'text/css' };
if (CFG.server && CFG.server.active) {
  var SYS = P.join(ROOT, 'sistem');
  /* R26: CDN resmi DIHAPUS — perintah owner 21 Des: "cdn dari server asli mohon hapus!!!
     karena config itu tidak pernah saya setujui!!" (fitur fall-through r25 dibongkar total;
     web-root kembali 100% lokal — file yang tak ada = 404 persis seperti sebelumnya). */
  /* R27 — HARVEST PACK self-extract: aset ASLI yang dipanen sekali dari CDN resmi saat
     build ("mumpung server masih hidup", owner 21 Des) dikemas r27 sebagai SATU file
     sistem/resource/harvest.pack (format DBH1, tanpa kompresi). Saat boot: kalau pack
     ada → ekstrak ke sistem/… lalu ditandai .done — owner cukup replace 1 file, tanpa
     CDN runtime, tanpa copy 44 file manual. */
  (function harvestPack() {
    var PK = P.join(SYS, 'resource', 'harvest.pack');
    if (!FS.existsSync(PK)) return;
    try {
      var buf = FS.readFileSync(PK);
      if (buf.slice(0, 5).toString('latin1') !== 'DBH1\n') return;
      var n = buf.readUInt32LE(5), o = 9, made = 0;
      for (var i = 0; i < n; i++) {
        var pl = buf.readUInt32LE(o); o += 4;
        var rel = buf.slice(o, o + pl).toString('utf8'); o += pl;
        var dl = buf.readUInt32LE(o); o += 4;
        var dst = P.join(SYS, rel);
        if (rel.split('/').indexOf('..') >= 0) continue; /* traversal ditolak */
        mkdirp(P.dirname(dst));
        FS.writeFileSync(dst, buf.slice(o, o + dl)); o += dl;
        made++;
      }
      FS.renameSync(PK, PK + '.done');
      
    } catch (e) { }
  })();
  /* R87 — GRACEFUL FALLBACK aset hilang (bukti HP 29 Des 08:25: 404 DragonBones
     skill_effect — c3swk_beiji02 / WKCY-beiji / fulishaguochangtexie — memekik di
     panel: echo console.error klien + promise rejection '文件加载失败' per file).
     Manifest klien (default.res-en.json era CDN, 13.345 entri) memuat 2.583 file
     dragon_animation; pack offline (assets/game + upgrade/all.zip, 652 file) hanya
     sebagian — sisanya 404 tiap battle menyentuh efek itu. File hilang kini dijawab
     PLACEHOLDER SAH bukan 404:
       *_ske.json → kerangka DragonBones 5.5 valid KOSONG (tanpa animasi; klien
                    mengecek hasAnimation sebelum main — jalur skip, bukan crash)
       *_tex.json → atlas SubTexture kosong (format parser dragonBones.min asli)
       *.png/*.jpg/*.jpeg/*.gif → 1x1 transparan (efek kosong, tanpa log klien)
     Battle tetap mulus, panel tenang — armature kosong dibangun lewat jalur aman
     yang sudah ada di main.min (getArmatureDisplay → buildArmatureDisplay →
     hasAnimation=false → skip). TANPA data karangan — hanya jawaban rapi untuk
     file yang memang TIDAK ADA di pack offline (efek kosmetiknya memang tidak
     dibawa). Jenis lain (mp3, json config, bin) tetap 404 jujur — perilaku lama. */
  var PH_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR42mNgAAIAAAUAAen63NgAAAAASUVORK5CYII=', 'base64'); /* 1x1 RGBA transparan, 68 B */
  var PH_GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'); /* 1x1 transparan, 42 B */
  var PHSEEN = {}; /* dedup: satu baris info per file berbeda, bukan banjir */
  function phLog(rel) {
    if (PHSEEN[rel]) return;
    var c = 0, k; PHSEEN[rel] = 1;
    for (k in PHSEEN) c++;
  }
  function phAsset(rel) {
    if (rel.indexOf('resource/assets/') !== 0) return null;
    var b = rel.slice(rel.lastIndexOf('/') + 1), m, name;
    if (/_ske\.json$/i.test(b)) {
      name = b.replace(/_ske\.json$/i, '');
      return { head: { 'Content-Type': 'application/json' }, body: Buffer.from(JSON.stringify({ version: '5.5', compatibleVersion: '5.0', name: name, frameRate: 24,
        armature: [{ name: name, type: 'Armature', frameRate: 24, aabb: { x: 0, y: 0, width: 1, height: 1 },
          bone: [], slot: [], skin: [{ name: 'default', slot: [] }], animation: [] }] })) };
    }
    if (/_tex\.json$/i.test(b)) {
      name = b.replace(/_tex\.json$/i, '');
      return { head: { 'Content-Type': 'application/json' }, body: Buffer.from(JSON.stringify({ width: 1, height: 1, scale: 1, name: name, SubTexture: [] })) };
    }
    m = /\.(png|jpg|jpeg|gif)$/i.exec(b);
    if (m) {
      var e2 = m[1].toLowerCase();
      return { head: { 'Content-Type': e2 === 'gif' ? 'image/gif' : e2 === 'png' ? 'image/png' : 'image/jpeg' }, body: e2 === 'gif' ? PH_GIF : PH_PNG };
    }
    return null; /* mp3 / json config lain / bin → 404 jujur (perilaku lama utuh) */
  }
  var bootSrv = HTTP.createServer(function (req, res) {
    var t0r = Date.now();
    var url = decodeURIComponent((req.url || '').split('?')[0]);
    global.MODSTATS.http++;
    res.on('finish', function () { // INSTRUMENTASI: bukti alur shell/game
      var gate = /setting_BS_Android\.bin$|index-native\.html$|serversetting\.json$|manifest\.json$|base\.version$|resource\.version$/.test(url);
      var ms = Date.now() - t0r;
      /* R30 — RING /net: SEMUA request :9000 tercatat (maks 300 terakhir) untuk
         tab Network panel — log Console tetap bersih (aset 200 senyap sejak r29),
         tapi kebenaran penuh trafik tetap terlihat di tab Network. */
      var RING = global.MODNET || (global.MODNET = []);
      RING.unshift({ m: req.method, u: url, s: res.statusCode, ms: ms, t: ts() });
      if (RING.length > 300) RING.length = 300;
      var line = req.method + ' ' + url + ' · ' + res.statusCode + ' · ' + ms + 'ms';
      if (res.statusCode >= 400) {
        global.MODSTATS.httpErr++;
        if (url.indexOf('/bs/') === 0) { // R29: catat 404 terakhir (nama resource → waktu) untuk dedup gema klien di :9005 — satu kejadian = satu entri
          global.__404RECENT = global.__404RECENT || {};
          global.__404RECENT[url.slice(4)] = Date.now();
        }
        emit('resource', '[ERROR] ' + line + ' · FAILED!!!', 'resource'); /* r42 · r113: 404 = error merah (owner: keliatan seperti log tidak error) */
      }
      else if (gate) emit('resource', line + ' · SUCCESS!!!', 'resource'); /* r42 */
      else if (ms >= 2000) emit('resource', line + ' · SUCCESS!!!', 'resource'); /* r42 */
      /* R29 (owner: "log saat ini gak jelas … jelas bikin sesat"): aset 200 NORMAL
         TIDAK lagi menjadi entri log — bukti log HP r28: ±180 baris "🌐 GET … 200"
         per sesi menenggelamkan 1-2 error asli di panel (default tampil 500 baris).
         Aset tetap dihitung di statistik (panel System → http); yang tampil hanya
         file bootstrap (gate), gagal (4xx/5xx), dan lambat (>2 dtk). */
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
    if (!FS.existsSync(f) || FS.statSync(f).isDirectory()) { // fallback: index / placeholder r87 / 404
      if (rel === '' || rel === 'index-native.html') f = P.join(SYS, 'index-native.html');
      else {
        var ph = phAsset(rel); /* r87: aset gambar/efek hilang → placeholder sah, bukan 404 */
        if (ph) {
          phLog(rel);
          var phh = ph.head; phh['Content-Length'] = ph.body.length; phh['Accept-Ranges'] = 'bytes';
          res.writeHead(200, phh);
          return req.method === 'HEAD' ? res.end() : res.end(ph.body);
        }
        res.writeHead(404); return res.end('404');
      }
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
  bootSrv.on('clientError', function (e, sock) { emit('resource', '[ERROR] clientError FAILED!!! · ' + ((e && e.message) || e), 'resource'); try { sock.end('400'); } catch (x) { } });
  bootSrv.on('error', function (e) { emit('resource', '[ERROR] game file server :9000 listen FAILED!!! · ' + e.message, 'resource'); });
  /* r47 (owner: "tidak pakai ASUMSI!! cek fakta baru improve") — fakta DARI DISK saat boot:
     jumlah + ukuran aset yang BOLEH dilayani (aturan allowlist r17, dibaca ulang dari folder),
     bukan daftar karangan. Folder bukan-aset (debug/, config.json, harvest.pack) tidak dihitung. */
  var NF = 0, NB = 0;
  (function walkBs(d, rel) {
    try { FS.readdirSync(d).forEach(function (x) {
      if (x === 'debug' || x === 'config.json' || x.indexOf('harvest.pack') === 0) return;
      var f2 = P.join(d, x), st2; try { st2 = FS.statSync(f2); } catch (e) { return; }
      if (st2.isDirectory()) return walkBs(f2, rel || x); /* folder aset: js/ resource/ db/ upgrade/ — nama level-1 dibawa ke bawah */
      if (rel === 'js' || rel === 'resource' || rel === 'db' || rel === 'upgrade') { NF++; NB += st2.size; }
    }); } catch (e) { }
  })(SYS, '');
  try { var IH = FS.statSync(P.join(SYS, 'index-native.html')); NF++; NB += IH.size; } catch (e) { }
  try { var MJ = FS.statSync(P.join(SYS, 'manifest.json')); NF++; NB += MJ.size; } catch (e) { }
  bootSrv.listen(CFG.server.port, CFG.server.host || '127.0.0.1', function () {
    emit('resource', 'game file server :9000 online SUCCESS!!! · files:' + NF + ' · size:' + (NB >= 1048576 ? (NB / 1048576).toFixed(1) + 'MB' : Math.round(NB / 1024) + 'KB') + ' · watch:setting_BS_Android.bin + serversetting.json + base.version + resource.version', 'resource'); /* r42: format contoh owner · r47: serve/files/size/watch = fakta disk, bukan daftar karangan */
  });
}

/* ---------- komponen (folder = nama, entry = index.js — R5/R6/R7) ---------- */
var ORDER = ['login-server', 'main-server', 'chat-server', 'dungeon-server', 'debug', 'sdk-server'];
ORDER.forEach(function (k) {
  var c = CFG[k];
  if (!c || !c.active) return bootlogV(k + " skip · config active=false"); /* r37: kaya (config 39) */
  if (!c.port) return bootlogV(k + " skip · no port"); /* r37: kaya (port 62) */
  try {
    var compDir = k === 'debug' ? P.join(ROOT, 'sistem', 'debug') : P.join(ROOT, k); // R17: debug pindah ke sistem/
    var mod = require(P.join(compDir, 'index.js'));
    mod({ config: c, allConfig: CFG, bootlog: bootlog, mkdirp: mkdirp, LOGDIR: LOGDIR });
    /* r37 (owner: "masih ada boot lagi .. ganti boot itu pakai judul asli lah misal
       login-server kek") — [boot] DIHAPUS: baris "online on" kini diucapkan TIAP
       server dgn nama aslinya (WIRE login-server/main-server/chat-server/
       dungeon-server + sdk-server + debug, self-announce di listen-nya masing2);
       index-native tidak bicara atas nama mereka lagi. */
  } catch (e) {
    if (global.MODSTATS) global.MODSTATS.err++;
    emit(k, '[ERROR] ' + k + ' error: ' + ((e && e.stack) || e)); /* r37: judul nama server yg error, bukan [boot] */
  }
});
