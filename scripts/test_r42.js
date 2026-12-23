'use strict';
/* test_r42.js — UJI FORMAT LOG BARU (contoh owner ronde-42):
   kategori process/resource + per-server, body "IKON [ LABEL ] pesan",
   marker SUCCESS!!!/FAILED!!!, pasangan k:v, ekor " — sebab-akibat",
   BattleStart/BattleEnd dungeon, panel ?v=R42, regresi r35/r40.
   Basis uji: seed r23 (v4.9.4-20261221) + overlay 9 file r42. */
var P = require('path'), FS = require('fs'), CP = require('child_process'),
    HTTP = require('http'), NET = require('net');
var ENV = P.join('/home/z/my-project/scripts', 'r42-env', 'server');
var OUTLOG = P.join('/home/z/my-project/scripts', 'r42-env', 'boot-output.txt');
var MM = '/tmp/my-project/work/apk/seed-r23/server/sistem/js/main.min_777039fc.js';
var io = require('socket.io-client'); /* resolve via /home/z/node_modules (induk proyek) */

var PASS = 0, FAIL = 0, FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('PASS ' + name); }
  else { FAIL++; FAILS.push(name); console.log('FAIL ' + name + (detail ? ' :: ' + String(detail).slice(0, 220) : '')); }
}
function waitPort(port, cb) {
  var n = 0;
  (function tryc() {
    var s = NET.connect({ port: port, host: '127.0.0.1' });
    s.on('connect', function () { s.destroy(); cb(); });
    s.on('error', function () { s.destroy(); if (++n > 100) { console.log('PORT ' + port + ' TIDAK HIDUP'); process.exit(1); } setTimeout(tryc, 200); });
  })();
}
function httpReq(port, method, path, body, cb) {
  var req = HTTP.request({ host: '127.0.0.1', port: port, path: path, method: method,
    headers: body ? { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(body) } : {} },
    function (res) { var b = []; res.on('data', function (c) { b.push(c); }); res.on('end', function () { cb(res.statusCode, Buffer.concat(b).toString('utf8')); }); });
  req.on('error', function (e) { cb(0, String(e)); });
  if (body) req.write(body); req.end();
}

/* TEA encrypt — persis kelas TEA klien (server decrypt dgn kunci 'verification') */
function strToLongs(s) { var l = Math.ceil(s.length / 4), v = [], i; for (i = 0; i < l; i++) { var a = s.charCodeAt(4 * i) & 255, b = 4 * i + 1 < s.length ? s.charCodeAt(4 * i + 1) & 255 : 0, c = 4 * i + 2 < s.length ? s.charCodeAt(4 * i + 2) & 255 : 0, d = 4 * i + 3 < s.length ? s.charCodeAt(4 * i + 3) & 255 : 0; v[i] = a + (b << 8) + (c << 16) + (d << 24); } return v; }
function longsToStr(v) { var s = [], i; for (i = 0; i < v.length; i++) s[i] = String.fromCharCode(v[i] & 255, v[i] >>> 8 & 255, v[i] >>> 16 & 255, v[i] >>> 24 & 255); return s.join(''); }
function utf8bin(s) { return Buffer.from(s, 'utf8').toString('binary'); }
function teaEncrypt(str, key) {
  if (str.length === 0) return '';
  var n = strToLongs(utf8bin(str)); if (n.length <= 1) n[1] = 0;
  var k = strToLongs(utf8bin(key).slice(0, 16));
  var v = n.length, z = n[v - 1], y = n[0], delta = 2654435769, rounds = Math.floor(6 + 52 / v), sum = 0, e;
  while (rounds-- > 0) { sum += delta; e = sum >>> 2 & 3; for (var p = 0; v > p; p++) { y = n[(p + 1) % v]; z = n[p] += (((z >>> 5 ^ y << 2) + (y >>> 3 ^ z << 4)) ^ ((sum ^ y) + (k[(p & 3) ^ e] ^ z))); } }
  return Buffer.from(longsToStr(n), 'binary').toString('base64');
}
/* klien verify: jawab challenge server */
function attachVerify(s) {
  s.on('verify', function (chal, ack) { s.emit('verify', teaEncrypt(String(chal), 'verification'), function (r) { if (ack && r) ack(r); }); });
}
function rpc(s, msg, cb) { s.emit('handler.process', msg, function (r) { cb(r || {}); }); }

/* ===== 1) BOOT ===== */
var child = CP.spawn('node', ['index-native.js'], { cwd: ENV, env: Object.assign({}, process.env, { MOD_TZOFF: '420' }) });
var outf = FS.createWriteStream(OUTLOG);
child.stdout.pipe(outf, { end: false }); child.stderr.pipe(outf, { end: false });
console.log('boot index-native.js …');

waitPort(4000, function () {
  console.log('panel :4000 hidup — simulasi klien …');
  var pend = 7;
  function done() { if (--pend === 0) setTimeout(checks, 500); }

  /* a) resource :9000 — gate 200 + 404 */
  httpReq(9000, 'GET', '/bs/index-native.html', null, function (st) { ok('resource GET index 200', st === 200, st); done(); });
  httpReq(9000, 'GET', '/bs/Instagram_png', null, function (st) { ok('resource 404 Instagram', st === 404, st); done(); });

  /* b) login-server HTTP loginchecknative */
  httpReq(9001, 'GET', '/loginchecknative?uid=1001&username=Player1001&token=tok1001&usermode=1&os=Android&sdk=BS', null, function (st) { ok('loginchecknative 200', st === 200, st); done(); });

  /* c) login socket — User.GetServerList */
  var s1 = io('http://127.0.0.1:9001', { transports: ['websocket'], reconnection: false });
  s1.on('connect', function () {
    rpc(s1, { type: 'User', action: 'GetServerList', userId: '1001' }, function (r) {
      ok('GetServerList ret 0', r.ret === 0, 'ret=' + r.ret);
      setTimeout(function () { s1.disconnect(); }, 120); /* utk baris disconnect */
    });
  });
  s1.on('disconnect', function () { done(); });

  /* d) main-server — verify → enterGame → backpack.plus → friend (ret5) → http 404 */
  var s2 = io('http://127.0.0.1:9002', { transports: ['websocket'], reconnection: false });
  attachVerify(s2);
  var s2step = 0;
  s2.on('connect', function () {
    rpc(s2, { type: 'user', action: 'enterGame', userId: '1001', loginToken: 'local-token-1001', serverId: 1, version: '1.0', language: 'id', gameVersion: 'v4.9.4' }, function (r) {
      ok('enterGame ret 0', r.ret === 0, 'ret=' + r.ret);
      s2step = 1;
      rpc(s2, { type: 'backpack', action: 'plus', userId: '1001', version: '1.0' }, function (r2) {
        ok('backpack.plus ret 0', r2.ret === 0, 'ret=' + r2.ret);
        s2step = 2;
        rpc(s2, { type: 'friend', action: 'friendServerAction', userId: '1001' }, function (r3) {
          ok('friend ret 5 (no handler)', r3.ret === 5, 'ret=' + r3.ret);
          s2step = 3;
          httpReq(9002, 'GET', '/xx-no-file', null, function (st) { ok('main http 404', st === 404, st); s2.disconnect(); });
        });
      });
    });
  });
  s2.on('disconnect', function () { ok('main selesai 3 langkah', s2step === 3, 'step=' + s2step); done(); });

  /* e) chat-server — verify → chat.login → sendMsg */
  var s3 = io('http://127.0.0.1:9003', { transports: ['websocket'], reconnection: false });
  attachVerify(s3);
  var s3step = 0;
  s3.on('connect', function () {
    rpc(s3, { type: 'chat', action: 'login', userId: '1001' }, function (r) {
      ok('chat.login ret 0', r.ret === 0, 'ret=' + r.ret);
      s3step = 1;
      rpc(s3, { type: 'chat', action: 'sendMsg', userId: '1001', roomId: 'world', content: 'halo r42', nickName: 'Player1001' }, function (r2) {
        ok('sendMsg ret 0', r2.ret === 0, 'ret=' + r2.ret);
        s3step = 2; s3.disconnect();
      });
    });
  });
  s3.on('disconnect', function () { ok('chat selesai 2 langkah', s3step === 2, 'step=' + s3step); done(); });

  /* f) dungeon-server — verify → socket startBattle + queryBattleRecord; HTTP queryTodayMap */
  var s4 = io('http://127.0.0.1:9004', { transports: ['websocket'], reconnection: false });
  attachVerify(s4);
  var s4step = 0;
  s4.on('connect', function () {
    rpc(s4, { type: 'teamDungeonTeam', action: 'startBattle', userId: '1001' }, function (r) {
      ok('startBattle ret 0', r.ret === 0, 'ret=' + r.ret);
      s4step = 1;
      rpc(s4, { type: 'teamDungeonTeam', action: 'queryBattleRecord', userId: '1001' }, function (r2) {
        ok('queryBattleRecord ret 0', r2.ret === 0, 'ret=' + r2.ret);
        s4step = 2; s4.disconnect();
      });
    });
  });
  s4.on('disconnect', function () { ok('dungeon socket selesai', s4step === 2, 'step=' + s4step); done(); });
  httpReq(9004, 'POST', '/', 'data=' + encodeURIComponent(JSON.stringify({ type: 'teamDungeonTeam', action: 'queryTodayMap', userId: '1001' })), function (st) {
    ok('dungeon httpReqHandler 200', st === 200, st); done();
  });
  httpReq(9004, 'POST', '/', 'data=' + encodeURIComponent(JSON.stringify({ type: 'teamDungeonTeam', action: 'queryRobot', userId: '1001' })), function (st) {
    ok('dungeon httpReqHandler ret5 (stub dikarantina)', st === 200, st); done();
  });

  /* g) sdk-server — system/init */
  httpReq(9006, 'GET', '/v1/system/init', null, function (st) { ok('sdk init 200', st === 200, st); done(); });
});

function checks() {
  httpReq(4000, 'GET', '/console?tab=all&n=100000', null, function (st, body) {
    var j = JSON.parse(body);
    var BIG = j.lines.join('\n');
    var EXP = [
      ['42.01 process start', '] 🚀 [process]\n🚀 [ SISTEM ] server start SUCCESS!!! · VERSION:v4.9.4-20261221 · pid:'],
      ['42.01b serverurl+loginserver', ' · serverurl:http://127.0.0.1:9000 · setting.loginserver:http://127.0.0.1:9001'],
      ['42.02 monitor post error', '⚙️ [ SISTEM ] post error : console.error · stderr · uncaughtException · unhandledRejection — catch every error · full detail prints in the same line'],
      ['42.03 resource online', '] ✅ [resource]\n✅ [ resource ] game file server :9000 online SUCCESS!!! · serve all client game files at /bs/ · index-native.html + upgrade + resource ready'],
      ['42.04 resource GET 200', '📄 [ resource ] GET /bs/index-native.html · 200 · '],
      ['42.04b GET tail', ' · SUCCESS!!! — game client start page'],
      ['42.05 resource 404', '⚠️ [ resource ] GET /bs/Instagram_png · 404 · '],
      ['42.05b 404 tail', ' · FAILED!!! — no file in server · client request asset fail'],
      ['42.06 debug online', '🛠️ [ SISTEM ] debug online · :4000 · folder debug — 5 server report log here · log save in folder debug'],
      ['42.07 login online', '🎫 [ login-server ] online · serverurl:http://127.0.0.1:9001 · verify:false (login check off) · ready: User.GetServerList + User.LoginAnnounce + User.SaveHistory + loginchecknative — first socket every game client open'],
      ['42.08 main online', '🎫 [ main-server ] online · serverurl:http://127.0.0.1:9002 · verify:true (login check on) · ready: user.enterGame + backpack.plus + friend + hero + teamInfo + market — every user request start here'],
      ['42.09 chat online', '🎫 [ chat-server ] online · serverurl:http://127.0.0.1:9003 · verify:true (login check on) · ready: chat.login + joinRoom + sendMsg — room + channel message socket'],
      ['42.10 dungeon online', '🎫 [ dungeon-server ] online · serverurl:http://127.0.0.1:9004 · verify:true (login check on) · ready: teamDungeonTeam + teamDungeonGame — dungeon battle request from game client'],
      ['42.11 sdk online', '🎫 [ sdk-server ] online · http /v1/* · no socket · ready: system/init + getNotice + autoLogin — channel login + notice answer'],
      ['42.12 connect', '🔌 [ login-server ] connect id:'],
      ['42.12b connect tail', ' · socket open · session start'],
      ['42.13 verify ret:0', 'verify ret:0 SUCCESS!!! · id:'],
      ['42.13b verify tail', ' — security clear · request open'],
      ['42.14 loginchecknative', '🎫 [ login-server ] loginchecknative SUCCESS!!! · user:Player1001 · uid:1001 · code:0 · '],
      ['42.14b logincheck tail', ' — web login check done · client get session'],
      ['42.15 GetServerList', '🎫 [ login-server ] User.GetServerList SUCCESS!!! · userId:1001 · '],
      ['42.15b GetServerList tail', ' — server list send to client'],
      ['42.16 enterGame', '] ⚔️ [main-server]\n⚔️ [ main-server ] user.enterGame SUCCESS!!! · userId:1001 · '],
      ['42.16b enterGame data', ' · newUser:'],
      ['42.16c enterGame hero', ' · hero:[1205 lvl'],
      ['42.16d enterGame task', ' · curMainTask:[6001→10102] · level:'],
      ['42.16e enterGame tail', ' — player enter game'],
      ['42.16f enterGame L2', ' · data:79/79 · '],
      ['42.17 backpack.plus', '⚔️ [ main-server ] backpack.plus SUCCESS!!! · userId:1001 · '],
      ['42.18 friend FAILED', '] 🚨 [main-server][ERROR]\n🚨 [ main-server ] friend.friendServerAction FAILED!!! · userId:1001 · ret:5 · ERROR_INVALID_COMMAND · ShowErrorTips · '],
      ['42.18b friend tail', ' — no handler in server · client show error tips'],
      ['42.19 chat.login', '💬 [ chat-server ] chat.login SUCCESS!!! · userId:1001 · '],
      ['42.19b chat.login tail', ' — client join room · channel message ready'],
      ['42.20 sendMsg', '💬 [ chat-server ] chat.sendMsg SUCCESS!!! · userId:1001 · '],
      ['42.20b sendMsg tail', ' — message send to channel'],
      ['42.21 dungeon http queryTodayMap', '⚔️ [ dungeon-server ] teamDungeonTeam.queryTodayMap SUCCESS!!! · userId:1001 · '],
      ['42.21b queryTodayMap tail', ' — dungeon today map send to client'],
      ['42.22 BattleStart', '⚔️ [ dungeon-server ] ########BattleStart#########'],
      ['42.22b BattleStart tail', ' · teamDungeonTeam · userId:1001 — dungeon battle start · team ready'],
      ['42.23 BattleEnd', '⚔️ [ dungeon-server ] ########BattleEnd#########'],
      ['42.23b BattleEnd tail', ' · SUCCESS!!! · userId:1001 — battle end · result send to client'],
      ['42.24 disconnect', '🔌 [ login-server ] server disconnect reason · id:'],
      ['42.24b disconnect tail', ' — client close socket · server ready for next connect'],
      ['42.25 sdk config', '🛰️ [ sdk-server ] sdk config SUCCESS!!! · loginTypes:["1"] · uid:1001 — answer from config · login types ready'],
      ['42.26 sdk http', '🌐 [ sdk-server ] http GET /v1/system/init · 200 · '],
      ['42.27 main http 404', '🌐 [ main-server ] http GET /xx-no-file · 404 · FAILED!!! — no file at path · request fail'],
      ['42.28 enterGame tunggal', ''],
      ['42.29 disconnect clientsCount:0', ' · clientsCount:0 — client close socket · server ready for next connect'],
      ['42.30 dungeon http FAILED stub', '🚨 [ dungeon-server ] teamDungeonTeam.queryRobot FAILED!!! · userId:1001 · ret:5 · ERROR_INVALID_COMMAND · ShowErrorTips · '],
      ['42.31 enterGame L2 ekor', ' · hangup._curLess:']
    ];
    EXP.forEach(function (e) {
      if (!e[1]) {
        if (e[0] === '42.28 enterGame tunggal') { var n = BIG.split('user.enterGame SUCCESS').length - 1; ok(e[0], n === 1, 'jumlah=' + n); }
        return;
      }
      ok(e[0], BIG.indexOf(e[1]) >= 0, 'tidak ada: ' + e[1]);
    });

    /* format lama TIDAK BOLEH ada lagi */
    ok('42.29 tanpa format lama result.ret', BIG.indexOf('result.ret:') < 0, 'masih ada');
    ok('42.30 tanpa connect id=', BIG.indexOf('connect id=') < 0, 'masih ada');
    ok('42.31 tanpa tag [game]', BIG.indexOf('[game]') < 0, 'masih ada');
    ok('42.32 tanpa tag [boot]', BIG.indexOf('[boot]') < 0, 'masih ada');
    ok('42.33 tanpa handler.process', BIG.indexOf('handler.process') < 0, 'masih ada');
    ok('42.34 tanpa "OK · KB"', BIG.indexOf(' · OK · ') < 0, 'masih ada');

    /* r35/r40 regresi: log.txt tidak ada sebelum Ekspor; Ekspor menulis */
    var LOGF = P.join(ENV, 'sistem', 'debug', 'log', 'log.txt');
    ok('42.35 log.txt belum ada sebelum Ekspor', !FS.existsSync(LOGF), 'file ada');
    httpReq(4000, 'POST', '/export', null, function (st2, b2) {
      var j2 = JSON.parse(b2);
      ok('42.36 Ekspor ok', j2.ok === true && j2.entries > 20, JSON.stringify(j2).slice(0, 120));
      ok('42.37 log.txt ada setelah Ekspor', FS.existsSync(LOGF));
      var exp = FS.readFileSync(LOGF, 'utf8');
      ok('42.38 log.txt = hasil Ekspor (ada BattleStart)', exp.indexOf('########BattleStart#########') >= 0 && exp.indexOf('server start SUCCESS!!!') >= 0);

      /* lexicon — kata dari baris baru harus ada di main.min.js / errorDefine / contoh owner */
      var mm = FS.readFileSync(MM, 'utf8');
      var OWNER = FS.readFileSync('/home/z/my-project/scripts/owner_corpus_r42.txt', 'utf8')
        + ' ERROR_INVALID_COMMAND ERROR_DATA_NO_FIND ERROR_TYPE ERROR_INVALID ERROR_STATE_ERROR ERROR_UNKNOWN ERROR_LACK_PARAM '
        + 'stub-arsip arsip loginTypes lz-string engine.io compress';
      var corpus = mm + ' ' + OWNER;
      var words = {}, i, w;
      var texts = EXP.map(function (e) { return e[1]; }).join(' ');
      texts.split(/[^A-Za-z_.-]+/).forEach(function (t) {
        if (t.length >= 4 && /[A-Za-z]/.test(t)) t.split(/[-.]/).forEach(function (x) { if (x.length >= 4 && /[A-Za-z]/.test(x)) words[x] = 1; });
      });
      var bad = [];
      Object.keys(words).forEach(function (k) { if (corpus.indexOf(k) < 0) bad.push(k); });
      ok('42.39 lexicon LOLOS 0', bad.length === 0, 'kata di luar bahasa: ' + bad.join(', '));

      /* stdout pipe: bentuk 2 baris komponen terjaga */
      var so = FS.readFileSync(OUTLOG, 'utf8');
      ok('42.40 stdout [process]', so.indexOf('[process]\n🚀 [ SISTEM ] server start SUCCESS!!!') >= 0);
      ok('42.41 stdout label body', so.indexOf('🎫 [ login-server ] online · serverurl:') >= 0);

      console.log('\n==== HASIL: ' + PASS + ' PASS · ' + FAIL + ' FAIL ====');
      if (FAILS.length) console.log('gagal: ' + FAILS.join(' · '));
      child.on('exit', function () { process.exit(FAIL ? 1 : 0); });
      child.kill('SIGTERM');
    });
  });
}
/* jaring pengaman: matikan setelah 60 dtk */
setTimeout(function () { console.log('TIMEOUT — kill'); try { child.kill('SIGKILL'); } catch (e) { } process.exit(1); }, 60000).unref();
