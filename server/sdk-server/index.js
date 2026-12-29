'use strict';
/* r60 — SUMBER PASANG-ULANG registerUser.js = EMBED di file ini (REGISTERUSER_EMBED).
   Sejarah keputusan: r28 melarang embed karena bug r25 (string embed versi LAMA menimpa
   file BARU di HP) dan memilih "baca file asli di disk" — tapi bukti log HP 25 Des 09:55
   membuktikan heal itu mustahil saat yang tidak terbaca MEMANG file itu sendiri: heal r56
   membaca SRCFILE = file yang EACCES → "gagal dipasang ulang · EPERM chmod". Maka: file
   di disk TETAP satu-satunya implementasi & sumber utama (r28 berlaku untuk kasus normal);
   embed HANYA dipakai saat file TIDAK TERBACA (EACCES) / TIDAK ADA (ENOENT) dan chmod
   gagal — TIDAK PERNAH menimpa file valid (r25 tidak terulang), dan kemiripan embed vs
   disk dicek tiap boot (log ✅ sinkron / ⚠️ beda) agar embed tidak bisa usang diam-diam. */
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

/* r60: byte-identik dengan v1/user/registerUser.js deployment — DIBANGKITKAN SKRIP
   (scripts/embed_registeruser_r60.py), JANGAN diedit tangan; setiap ronde yang mengubah
   registerUser.js WAJIB regenerasi (boot log ✅/⚠️ akan berteriak bila lupa). */
var REGISTERUSER_EMBED = "'use strict';\n/* /v1/user/registerUser \u2014 registrasi AKUN (username + password, bukan tamu).\n   Kontrak TIDAK BERUBAH (terverifikasi di disk): {result:true, data:\"<JSON string>\"} \u2014\n   string berisi authToken + userData{uid, username, displayUid, token, isGuest,\n   openType, isNewUser, isTrash} \u2014 parser sama:\n   psalmicvolleyball.cointhreat.cointhreat(String) + bean/QGUserData.generateFromJson.\n   Jawaban GAGAL kini bentuk SDK yang benar juga: {result:false, msg:<alasan>,\n   data:null} (sendErr) \u2014 parser SDK membaca result dulu, msg tampil.\n   r58 (gerbang awal \u2014 registrasi terasa server asli; owner: \"server kita\n   harusnya sudah cukup untuk membuat sistem login/registrasi terasa nyata\"):\n   - username/password KOSONG \u2192 result:false (bukan diam-diam jatuh ke config)\n   - username SUDAH TERDAFTAR + password BEDA \u2192 result:false \"user already exist\"\n   - username SUDAH TERDAFTAR + password SAMA \u2192 jawab uid lama (idempoten \u2014 retry\n     registrasi tidak membuat akun ganda, perilaku r28 dijaga)\n   - password disimpan passHash (sha256) \u2014 TIDAK pernah plaintext lagi\n   - akun baru: isNewUser:1 (sekali, saat lahir), displayUid = uid sendiri\n     (bukan displayUid config tamu), token/authToken BARU milik akun\n   - sesi terakhir = akun ini (autoLogin/getUserInfo mengikuti)\n   Body klien = form main.min.js sv=v2&data=<base64>&sign=<md5> (atau JSON polos). */\nfunction parseReq(raw) {\n  var o = {}, i, eq, kv;\n  if (!raw || typeof raw !== 'string') return o;\n  try {\n    if (raw.charAt(0) === '{') { var j = JSON.parse(raw); for (var k in j) o[k] = j[k]; return o; }\n    kv = raw.split('&');\n    for (i = 0; i < kv.length; i++) { eq = kv[i].indexOf('='); if (eq > 0) o[kv[i].slice(0, eq)] = kv[i].slice(eq + 1); }\n    if (o.data !== undefined) {\n      var dj = Buffer.from(decodeURIComponent(o.data), 'base64').toString('utf8');\n      try { return JSON.parse(dj); } catch (e) { return o; }\n    }\n  } catch (e) { }\n  return o;\n}\nmodule.exports = function (ctx) {\n  var u = ((ctx.config && ctx.config.answer) || {}).user || {};\n  var q = parseReq(ctx.body);\n  var name = String(q.username || '').replace(/^\\s+|\\s+$/g, '');\n  var pass = String(q.password || '');\n  /* r58: validasi JUJUR \u2014 registrasi tanpa nama/password = error, bukan akun bayangan */\n  if (!name) return ctx.sendErr(ctx.res, 'username is empty');\n  if (!pass) return ctx.sendErr(ctx.res, 'password is empty');\n  var store = require('../../data/store.js');\n  var acc = store.loadAccount(name);\n  if (acc) {\n    /* registrasi ulang: password SAMA \u2192 uid lama (idempoten); BEDA \u2192 ditolak.\n       Akun lama tanpa passHash (warisan r28, plaintext `password`) dicocokkan\n       lalu DIMIGRASI ke passHash. */\n    var same = acc.passHash ? (store.hash(pass) === acc.passHash)\n             : (acc.password !== undefined ? (pass === String(acc.password)) : true);\n    if (!same) return ctx.sendErr(ctx.res, 'user already exist');\n    acc = store.touchAccount(name, {\n      passHash: store.hash(pass), password: undefined,\n      lastLogin: new Date().toISOString(), token: store.randToken(),\n      authToken: acc.authToken || store.randToken(), isNewUser: false\n    });\n  } else {\n    /* r28 (owner: \"setiap registrasi semua id 1001 .jelas ini cacat !\") \u2014 akun\n       BARU = uid BARU (di atas uid config tamu): 1002, 1003, \u2026 */\n    var uid = store.nextUid();\n    acc = { uid: uid, username: name, passHash: store.hash(pass), password: undefined,\n      authToken: store.randToken(), token: store.randToken(), isGuest: false,\n      isNewUser: true, created: new Date().toISOString(), lastLogin: new Date().toISOString() };\n    store.saveAccount(name, acc);\n    try { var rec0 = store.load(uid); if (!rec0) store.create(uid, { nickName: name, fromChannel: (q.channelCode || 'BS') }); } catch (e) { }\n  }\n  var uid = String(acc.uid);\n  try { /* r57: mode akun tersimpan \u2014 autoLogin/getUserInfo membaca ini */\n    var rec = store.load(uid);\n    if (rec) { rec.sdkAccount = { isGuest: false, username: name, at: new Date().toISOString() }; store.save(rec); }\n  } catch (e) { }\n  store.setLastSession(uid, false); /* r58: sesi terakhir global */\n  ctx.send(ctx.res, JSON.stringify({\n    authToken: String(acc.authToken || ''),\n    userData: {\n      uid: uid,\n      username: String(acc.username || name),\n      displayUid: uid, /* r58: identitas akun sendiri, bukan displayUid config tamu */\n      token: String(acc.token || ''),\n      isGuest: '0', /* registrasi akun bukan guest */\n      openType: String(u.openType || '1'),\n      isNewUser: (acc.isNewUser ? 1 : 0), /* r58: 1 hanya di kelahiran akun */\n      isTrash: (u.isTrash === undefined ? 0 : u.isTrash)\n    }\n  }));\n};\n";

module.exports = function (env) {
  var c = env.config, bootlog = env.bootlog;
  var SDK_TAG = 'r91'; /* r89: tag versi sdk-server — tampil di boot (sdk config) & /status; tag beda = salinan folder tidak lengkap; r89 = akun kebal upgrade versi (store pindah ke zona aman rmRFKeep: sistem/data/userData/sdk-store) + autoLogin mencocokkan authToken klien (klien QuickGame TIDAK pernah mengirim uid/username — dex singersmooth dibedah) */
  try { global.__MODCFGUID = String(((c.answer || {}).user || {}).uid || '1001'); } catch (e) { } /* r28: nextUid mulai di atas uid config */
  var HTTP = require('http'), P = require('path'), FS = require('fs');
  try { require('./data/store.js'); } catch (eSt) { } /* r81: SQLITE STORE SIAP SEJAK BOOT — init backend (node:sqlite / sql.js WASM) berjalan di tick boot, bukan menunggu request pertama; migrasi JSON lama → sqlite ikut di sini */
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
      '/v1/user/registerVisitor · /v1/user/registerUser · /v1/user/loginByName · /v1/user/autoLogin · ' +
      '/v1/auth/getUserInfo · /v1/auth/setGameRoleInfo · /v1/auth/changePassword · /v1/auth/bindMail · ' +
      '/v1/auth/cUserTrash · /v1/user/actCdKey · /v1/data/report · ' +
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
          /* r60: registerUser.js HILANG di disk (kehapus / belum ter-copy) — dipasang dulu
             dari EMBED, BUKAN dijawab kosong: registrasi yang dijawab {} kosong membuat
             klien mengira registrasi sukses tanpa akun terbentuk. Endpoint lain tetap
             dapat jawab aman r57 di bawah. */
          if (url === '/v1/user/registerUser' && REGISTERUSER_EMBED) {
            try {
              FS.writeFileSync(f, REGISTERUSER_EMBED);
              FS.chmodSync(f, 0o644); /* final: milik app — sdk-server TERSEMBUNYI dari replace manual (keputusan owner 28 Des); perbaikan = seed/APK, bukan file manager */
              LOG('registerUser.js tidak ada di disk — dipasang dari EMBED SUCCESS!!! · mode 0644 milik app (sdk terlindungi dari replace manual) · isi = cadangan r60 byte-identik deployment · endpoint siap'); /* r61: alur SDK-SERVER (LOG), bukan bootlog — bukti heal tampil di tempat owner membaca */
            } catch (eW) { }
          }
          if (!FS.existsSync(f)) {
          /* FINAL — A2 (owner 28 Des: "sdk tetap natural sempurna") — kontrak asli 32
             endpoint /v1/* dari dex original; endpoint tanpa implementasi lokal TIDAK
             PERNAH 404. Dua kelas jawaban supaya tetap natural:
             1) AKSI UI SDK (bind/hapus/ganti password/3rd-party/cdkey/order) →
                result:false + msg jujur — parser QG membaca result dulu, msg tampil;
                aksi yang tidak benar-benar dilakukan tidak pernah dibaca "sukses".
             2) AMBIEN/TELEMETRI (agreement/dmsg/onNewToken/jianchaLayLx/fb*) →
                result:true kosong pola getNotice — server asli menjawab kosong untuk
                panggilan ambien; klien tidak kena popup error saat boot. */
          var UIACT = /^\/v1\/(auth\/(bindMail|changePassword|cksnslogin|unBindOtherInfo|userBindOtherSdk|viewMigCode)|user\/(findPassByEmail|sendCodeByEmail|userLoginByOtherSdk|actCdKey|createOrder|postGooglePlayVerify|cUserTrash))$/;
          var isUi = UIACT.test(url);
          LOG('sdk-server endpoint kontrak tanpa implementasi lokal · path:' + url + ' · jawab ' + (isUi ? 'result:false bentuk parser SDK (aksi UI — jujur)' : 'result:true kosong (ambien, pola getNotice)'));
          var body57 = isUi ? JSON.stringify({ result: false, msg: 'not available in local server', data: null }) : '{"result":true,"msg":"","data":""}';
          res.__body = body57;
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body57) });
          return res.end(body57);
          } /* r60: bila heal EMBED berhasil, jatuh ke jalur require normal di bawah */
        } /* r57/r60: satu entri di res.on(finish) — tanpa entri dobel */
        if (c.hotAction) { try { delete require.cache[require.resolve(f)]; } catch (e5) { } } // hot: edit endpoint tanpa restart
        var mod;
        try { mod = require(f); }
        catch (e6) {
          /* r55/r56 (owner: "perbaiki dan juga Error itu!!" · "suruh bikin sdk yg bener malah banyak
             ngawurnya") — file endpoint salinan manual di HP bisa bukan milik app: open = EACCES,
             chmod = EPERM (bukti log 21:23:38). Urutan: chmod 0666 (cukup bila cuma mode salah)
             → bila tetap gagal, router MEMASANG ULANG filenya: hapus file asing (izin tulis folder
             milik app), tulis ulang dari sumber terverifikasi yang dibawa router, chmod 0666,
             require ulang. Bukan stub — file di disk tetap satu-satunya implementasi.
             r59 (bukti screenshot 25 Des: manager gagal TIMPA registerUser.js — open failed
             EACCES): file hasil pasang-ulang r56 ternyata 0644 milik app → TIDAK BISA ditimpa
             manager (uid lain butuh izin w pada FILE itu; hapus = izin FOLDER, jadi hapus-dulu
             lalu copy selalu berhasil). Mode 0666 world-writable membuat file hasil heal selalu
             bisa ditimpa manager lagi — kasus "cuma 1 file error" tak terulang. */
          if (e6 && (e6.code === 'EACCES' || e6.code === 'ENOENT' || /EACCES|EPERM|ENOENT/.test(String(e6.message || '')))) { /* r60: ENOENT ikut diheal — file kehapus/tak ter-copy → endpoint tetap hidup */
            try { FS.chmodSync(f, 0o666); mod = require(f); } /* r59: 0666 — bila chmod ini berhasil, file langsung bisa ditimpa manager */
            catch (e7) {
              var healed = false;
              /* r60: sumber = EMBED (milik app — SELALU terbaca), bukan lagi SRCFILE =
                 file yang sama yang EACCES (heal r56 → pasti gagal; bukti log HP 09:55
                 "gagal dipasang ulang · EPERM chmod"). Hanya menyentuh file tak
                 terbaca/hilang — file valid TIDAK pernah ditimpa (r25 tidak terulang). */
              if (url === '/v1/user/registerUser' && REGISTERUSER_EMBED) {
                try {
                  try { FS.unlinkSync(f); } catch (x1) { }
                  FS.writeFileSync(f, REGISTERUSER_EMBED);
                  FS.chmodSync(f, 0o644); /* final: milik app — sdk terlindungi; replace manual android/data/server/sdk bukan jalur perbaikan lagi (fix = seed/APK) */
                  mod = require(f);
                  healed = true;
                  LOG('registerUser.js dipasang ulang oleh server dari EMBED SUCCESS!!! · file tidak terbaca (EACCES · chmod EPERM) atau hilang (ENOENT) · file dibuat baru milik app mode 0644 (sdk terlindungi dari replace manual) · isi = cadangan r60 byte-identik deployment · endpoint siap'); /* r61: alur SDK-SERVER (LOG), bukan bootlog — bukti heal tampil di tempat owner membaca */
                } catch (e8) { }
              }
              if (!healed) {
                LOGE('sdk-server error FAILED!!! · url:' + ((req && req.url) || '?') + ' · file endpoint tidak terbaca (EACCES/ENOENT · chmod EPERM) · path:' + f + ' · gagal dipasang ulang dari embed · ' + ((e7 && e7.message) || e7));
                try { sendErr(res, 'file endpoint tidak terbaca dan gagal dipasang ulang: ' + f); } catch (x) { }
                return;
              }
            }
          } else { throw e6; }
        }
        return mod({ config: c, req: req, res: res, body: Buffer.concat(chunks).toString('utf8'), send: send, sendErr: sendErr, bootlog: bootlog, LOG: LOG }); /* r68: LOG ikut ke endpoint — event klien (report createRole/gameReady) dapat baris log sendiri berlabel [ sdk-server ] */
      } catch (e) {
        LOGE('sdk-server error FAILED!!! · url:' + ((req && req.url) || '?') + ' · ' + ((e && e.message) || e));
        try { sendErr(res, (e && e.message) || 'error'); } catch (x) { }
      }
    });
    res.on('finish', function () {
      /* r36 (owner: 'itu sdk kok bisa masuk ke judul boot?') — permintaan :9006 dicatat di nama sendiri, bukan [boot] */
      LOG('http ' + req.method + ' ' + (req.url || '?') + ' · ' + res.statusCode + ' · ' + (Date.now() - t0) + 'ms · ' + (res.statusCode >= 400 ? 'FAILED!!!' : 'SUCCESS!!!') + (req.__sdkReq ? ' · req:' + req.__sdkReq : '') + (res.__body ? ' · data:' + res.__body : '') + (req.__sdkEmpty ? ' · data:{} empty' : '')); /* r53: req klien + jawaban server UTUH di log */
      /* final: RING SDK utk tab Config SDK panel — 50 request terakhir (path, status, ms,
         jawaban result) di global.MODSDKREQ — dibaca debug/index.js GET /sdkconfig */
      try {
        var g = (global.MODSDKREQ || (global.MODSDKREQ = []));
        if (g.length >= 50) g.shift();
        g.push({ at: new Date().toISOString(), m: req.method, url: req.url || '?', st: res.statusCode, ms: Date.now() - t0,
          ok: !!(res.__body && /"result":true/.test(res.__body)) });
      } catch (e) { }
    });
  });
  srv.on('clientError', function (e, sock) { try { sock.end('400'); } catch (x) { } });
  srv.on('error', function (e) { LOGE('sdk-server listen failed: ' + e.message); }); /* r37: judul [sdk-server][ERROR], bukan [boot] */
  /* r47 (owner: "tidak pakai ASUMSI!! cek fakta baru improve") — daftar ready = FAKTA DISK:
     router R15 = URL path → file path 1:1 — endpoint sesungguhnya = file .js yang ADA di
     bawah folder ini (index.js & folder data/ RUNTIME puncak bukan endpoint; r60: v1/data/
     = endpoint resmi report — skip 'data' hanya berlaku di puncak), dibaca ulang tiap boot;
     daftar karangan (system/init + getNotice + autoLogin sebagian) dihapus */
  var EPS = [];
  (function walkEp(d, rel) {
    try { FS.readdirSync(d).forEach(function (x) {
      if (x === 'index.js' || (x === 'data' && rel === '') || x === 'vendor') return; /* fondasi 1.1.0: vendor = pustaka sqlite, bukan endpoint */ /* r60: bug — skip 'data' apa pun levelnya memakan v1/data/report dari ready list */
      var f2 = P.join(d, x), st2; try { st2 = FS.statSync(f2); } catch (e) { return; }
      if (st2.isDirectory()) return walkEp(f2, rel + '/' + x);
      if (/\.js$/.test(x)) EPS.push(rel + '/' + x.slice(0, -3));
    }); } catch (e) { }
  })(__dirname, '');
  EPS.sort();
  srv.listen(c.port, c.host || '127.0.0.1', function () {
    LOG('sdk-server :' + c.port + ' online SUCCESS!!! · serverurl:http://' + (c.host || '127.0.0.1') + ':' + c.port + ' · http url path = file path · no socket · ready:' + (EPS.length ? EPS.join(' + ') : 'files:0 · answer data:{} empty')); /* r45: nama server + fase · r47: ready dari disk */
    LOG('sdk config SUCCESS!!! · sdk:' + SDK_TAG + ' · loginTypes:' + JSON.stringify((c.answer && c.answer.loginTypes) || ['1']) +
        ' · uid:' + ((c.answer && c.answer.user && c.answer.user.uid) || '1001 (tamu kode — config bebas user)')); /* r45 · r68: tag sdk di boot — beda dgn panel = salinan tidak lengkap */
    /* r68: SELF-CHECK FILE CAMPURAN — bukti HP 26 Des: sistem/debug sudah r67 tapi
       folder sdk-server masih lama (log "uid:?") → menu user panel KOSONG tanpa
       jejak & visual tidak berubah. Kini tiap boot menyebut tag store + jumlah
       akun: tag beda/lebih tua = salinan tidak lengkap, owner langsung tahu. */
    try {
      var ST = require('./data/store.js');
      /* r87: SELF-CHECK MENUNGGU BACKEND BENAR-BENAR TERBUKA (store.ready) — bukti HP 29 Des
         08:24: self-check berlari sebelum WASM sql.js terbuka → log ERROR "store backend belum
         siap" padahal data aman. Kini SUCCESS log muncul SETELAH backend siap: backend +
         jumlah akun = fakta, bukan lelucon jendela warming. */
      ST.ready.then(function (bk) {
        try { LOG('sdk store SUCCESS!!! · store:' + (ST.tag && ST.tag()) + ' · backend:' + bk + ' · akun terdaftar:' + ST.listAccounts().length +
          ' · file ' + (ST.storePath && ST.storePath()) + (ST.inSafeZone && ST.inSafeZone()
            ? ' · ZONA AMAN rmRFKeep (sistem/data/userData — akun kebal upgrade versi APK)' /* r89: owner langsung tahu store kebal upgrade */
            : ' · ⚠️ DI LUAR zona aman — akun akan hilang saat upgrade seed') +
          ' · manajemen user panel siap (list/edit/hapus)'); }
        catch (eL) { LOG('sdk store ⚠️ backend terbuka tapi listAccounts gagal · ' + ((eL && eL.message) || eL)); }
      }).catch(function (eR) { LOG('sdk store ⚠️ backend gagal dibuka · ' + ((eR && eR.message) || eR)); });
    } catch (eS) { LOG('sdk store ⚠️ gagal baca data/store.js · ' + ((eS && eS.message) || eS)); }
    /* r60: DEPLOY CHECK — endpoint kontrak (infoPage) yang filenya tidak ada di deployment
       ditandai jelas saat boot. Bukti HP 25 Des: v1/data/report.js tidak ter-copy (folder
       v1/data baru) dan ready list kehilangan /v1/data/report tanpa ada teriakan. */
    ['/bs/sdk/native_setting/Android', '/v1/auth/getUserInfo', '/v1/auth/setGameRoleInfo',
     '/v1/system/getNotice', '/v1/system/init', '/v1/user/autoLogin', '/v1/user/ckRegVistor',
     '/v1/user/loginByName', '/v1/user/registerUser', '/v1/user/registerVisitor',
     '/v1/data/report'].forEach(function (u) {
      if (!FS.existsSync(P.join(__dirname, u + '.js'))) LOGE('endpoint kontrak belum ada filenya di deployment · copy ' + u + '.js dari folder deployment · url:' + u);
    });
    /* r60: cek sinkron EMBED vs disk (read-only — TIDAK pernah menulis; r25 dibuat
       KELIHATAN, bukan diam-diam): file disk tetap yang dipakai walau beda. */
    (function checkEmbed() {
      var EF = P.join(__dirname, 'v1', 'user', 'registerUser.js');
      try {
        if (!FS.existsSync(EF)) { LOGE('registerUser.js TIDAK ADA di disk · request pertama akan memasang dari EMBED (r60)'); return; }
        var disk = FS.readFileSync(EF, 'utf8');
        LOG(disk === REGISTERUSER_EMBED
          ? '✅ cadangan EMBED registerUser.js = file disk (sinkron, r60)'
          : '⚠️ cadangan EMBED registerUser.js ≠ file disk · file disk tetap dipakai · perbarui REGISTERUSER_EMBED di index.js (r60)');
      } catch (eRU) {
        LOGE('registerUser.js tidak terbaca di disk (EACCES) · request pertama akan memasang ulang dari EMBED (r60) · ' + ((eRU && eRU.message) || eRU));
      }
    })();
  });
};
