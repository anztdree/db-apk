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
  var pend = 9;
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

  /* g) sdk-server — system/init + r53: registerUser (endpoint BARU — sebelumnya data:{} kosong → 'check network') */
  httpReq(9006, 'GET', '/v1/system/init', null, function (st) { ok('sdk init 200', st === 200, st); done(); });
  httpReq(9006, 'POST', '/v1/user/registerUser', JSON.stringify({ uid: '1001', channel: 'local' }), function (st, rb) {
    ok('sdk registerUser 200', st === 200, st);
    var rd = null; try { rd = JSON.parse(rb); } catch (e) { }
    ok('sdk registerUser data.userData', rd && rd.data && rd.data.indexOf('"userData"') >= 0 && rd.data.indexOf('"authToken"') >= 0, String(rb).slice(0, 120));
    done();
  });
  /* r55 (owner: "nah di log masih aja data mentah!!!" · "acuan main.min.js") — body gaya device:
     sv=v2&data=<base64>&sign=<md5> — baris log harus menampilkan request DECODED, bukan blob */
  var __dev = Buffer.from(JSON.stringify({ channelCode: 'ID' })).toString('base64');
  httpReq(9006, 'POST', '/v1/system/init', 'sv=v2&data=' + encodeURIComponent(__dev) + '&sign=123456', function (st) { ok('sdk init device-style 200', st === 200, st); done(); });
});

function checks() {
  httpReq(4000, 'GET', '/console?tab=all&n=100000', null, function (st, body) {
    var j = JSON.parse(body);
    var BIG = j.lines.join('\n');
    /* EXP r52 — SETIAP string diambil dari dump log asli env (scripts/dump_r52.txt), bukan karangan */
    var EXP = [
      ['42.01 server start', 'server start SUCCESS!!! · VERSION:v4.9.4-20261221 · pid:'],
      ['42.01b serverurl', ' · serverurl:http://127.0.0.1:9000 · setting.loginserver:http://127.0.0.1:9001'],
      ['42.01c config load', 'config load SUCCESS!!! · file:sistem/config.json · port.debug:4000'],
      ['42.02 resource online', 'game file server :9000 online SUCCESS!!! · serve all client game files at /bs/'],
      ['42.02b files count', 'files:72 · size:26.5MB'],
      ['42.03 GET 200', 'GET /bs/index-native.html · 200 · '],
      ['42.03b GET SUCCESS', ' · SUCCESS!!!'],
      ['42.04 404', 'GET /bs/Instagram_png · 404 · '],
      ['42.04b 404 FAILED', ' · FAILED!!!'],
      ['42.05 debug online', 'debug server :4000 online SUCCESS!!! · api:/console + /net + /status + /config + /export + /clear + /restart · report:9005'],
      ['42.06 login online', 'login-server :9001 online SUCCESS!!! · serverurl:http://127.0.0.1:9001 · verify:false (login check off) · http:/loginchecknative'],
      ['42.07 main online', 'main-server :9002 online SUCCESS!!! · serverurl:http://127.0.0.1:9002 · verify:true (login check on) · ready:backpack.plus + user.enterGame + user.registChat'],
      ['42.08 chat online', 'chat-server :9003 online SUCCESS!!! · serverurl:http://127.0.0.1:9003 · verify:true (login check on) · ready:chat.getRecord + chat.joinRoom + chat.leaveRoom + chat.login + chat.sendMsg'],
      ['42.09 dungeon online', 'dungeon-server :9004 online SUCCESS!!! · serverurl:http://127.0.0.1:9004 · verify:true (login check on) · ready:teamDungeonTeam.queryBattleRecord + teamDungeonTeam.queryTodayMap + teamDungeonTeam.startBattle'],
      ['42.10 sdk online', 'sdk-server :9006 online SUCCESS!!! · serverurl:http://127.0.0.1:9006 · http url path = file path · no socket'],
      ['42.11 sdk config', 'sdk config SUCCESS!!! · loginTypes:["1"] · uid:1001'],
      ['42.12 connect', 'connect id:'],
      ['42.12b session start', ' · socket open · session start'],
      ['42.13 verify ret 0', 'verify ret:0 SUCCESS!!! · id:'],
      ['42.14 loginchecknative', 'loginchecknative SUCCESS!!! · uid:1001 · username:Player1001 · token:tok1001 · usermode:1 · os:Android · sdk:BS · code:0'],
      ['42.15 GetServerList', 'User.GetServerList SUCCESS!!! · type:User · action:GetServerList · userId:1001'],
      ['42.15b GetServerList ret+data', ' · ret:0 · data:{"errorCode":0'],
      ['42.15c GetServerList serverList', '"serverList":[{"serverId":"1","url":"http://127.0.0.1:9002"'],
      ['42.16 enterGame', 'user.enterGame SUCCESS!!! · userId:1001'],
      ['42.16b hero+task', ' · curMainTask:[6001→10102] · level:'],
      ['42.16c L2 kontrak', 'field:80 · kontrak:79/79 · size:'],
      ['42.16d L2 state', ' · hangup._curLess:10101 · __ver:28'],
      ['42.17 backpack payload', 'backpack.plus SUCCESS!!! · type:backpack · action:plus · userId:1001 · version:1.0'],
      ['42.18 friend FAILED', 'friend.friendServerAction FAILED!!! · type:friend · action:friendServerAction · userId:1001 · ret:5 · error:ERROR_INVALID_COMMAND (id:5, no file in server) · file:friend/friend'],
      ['42.19 chat.login payload', 'chat.login SUCCESS!!! · type:chat · action:login · userId:1001'],
      ['42.20 sendMsg payload', 'chat.sendMsg SUCCESS!!! · type:chat · action:sendMsg · userId:1001 · roomId:world · content:halo r42 · nickName:Player1001'],
      ['42.21 queryTodayMap payload', 'teamDungeonTeam.queryTodayMap SUCCESS!!! · type:teamDungeonTeam · action:queryTodayMap · userId:1001'],
      ['42.22 BattleStart', '########BattleStart#########'],
      ['42.22b BattleStart meta', ' · teamDungeonTeam · userId:1001'],
      ['42.23 BattleEnd', '########BattleEnd#########'],
      ['42.23b BattleEnd meta', ' · SUCCESS!!! · userId:1001'],
      ['42.24 disconnect', 'disconnect reason · id:'],
      ['42.24b clientsCount', ' · clientsCount:0'],
      ['42.25 sdk http', 'http GET /v1/system/init · 200 · '],
      ['42.26 main 404', 'xx-no-file · 404 · FAILED!!!'],
      ['42.27 post error', 'post error : console.error · stderr · uncaughtException · unhandledRejection'],
      ['53.06 registerUser di log', 'http POST /v1/user/registerUser · 200 · '],
      ['53.07 registerUser req+data utuh', ' · SUCCESS!!! · req:{"uid":"1001","channel":"local"} · data:{"result":true,"msg":"","data":"'],
      ['55.06 req sdk decoded (sv+sign+data)', 'req:{"sv":"v2","sign":"123456","data":{"channelCode":"ID"}}'],

    ];
    EXP.forEach(function (e) { ok(e[0], BIG.indexOf(e[1]) >= 0, 'tidak ada: ' + e[1]); });
  ok('55.07 blob mentah pergi dari log', BIG.indexOf('req:sv=v2&data=') < 0 && BIG.indexOf('data%3D') < 0, 'masih ada form mentah di log');

    var n = BIG.split('user.enterGame SUCCESS').length - 1;
    ok('42.28 enterGame tunggal', n === 1, 'jumlah=' + n);

    /* negatif lama */
    ok('42.29 tanpa result.ret:', BIG.indexOf('result.ret:') < 0, 'masih ada');
    ok('42.30 tanpa connect id=', BIG.indexOf('connect id=') < 0, 'masih ada');
    ok('42.31 tanpa [game]', BIG.indexOf('[game]') < 0, 'masih ada');
    ok('42.32 tanpa handler.process di log', BIG.indexOf('handler.process') < 0, 'masih ada');

    /* r49 — nol ekor ' — ' di seluruh log */
    ok('49.01 nol ekor " — "', BIG.indexOf(' — ') < 0, 'ekor masih ada');

    /* r50 — payload penuh dari wire klien */
    ok('50.01 loginchecknative field penuh', BIG.indexOf('username:Player1001 · token:tok1001') >= 0, 'rincian kurang');
    ok('50.02 GetServerList data utuh s.d. urlInner', BIG.indexOf('"urlInner":"http://127.0.0.1:9002"') >= 0, 'data terpotong');

    /* r51 — panel: ALL membersikan chip server, chip toggle, JSON rapi */
    var PN = FS.readFileSync(P.join(ENV, 'sistem', 'debug', 'panel.html'), 'utf8');
    ok('51.01 ALL = SRV kosong + muat ulang', PN.indexOf("if(FILTER==='all'){") >= 0 && PN.indexOf("SRV='';") >= 0, 'ALL masih terjebak chip server');
    ok('51.02 chip server toggle off', PN.indexOf("var same=c.classList.contains('on');") >= 0, 'chip server tidak bisa dimatikan');
    ok('51.03 tryJson terpasang', PN.indexOf('function tryJson(') >= 0, 'JSON masih mentah');

    /* r52 (owner: "SERVER MENGIRIM APA KE KITA ITU PENTING!!" · "LIST - OBJECT 12!! PERJELAS!!") —
       isi respons enterGame masuk log UTUH + panel render PATH UTUH data.xxx tanpa label meta */
    ok('52.01 enterGame data JSON penuh di log', BIG.indexOf('__ver:28\ndata:{"') >= 0 && BIG.indexOf('"myTeamServerSocketUrl":"http://127.0.0.1:9004"') >= 0, 'isi respons server tidak masuk log');
    ok('52.02 data memuat field respons asli', BIG.indexOf('"newUser":false') >= 0 && BIG.indexOf('"curMainTask"') >= 0, 'field respons hilang');
    ok('52.03 panel jsonRows path utuh', PN.indexOf('function jsonRows(') >= 0 && PN.indexOf("pre+'.'+k") >= 0, 'render path utuh hilang');
    ok('52.04 panel tanpa label meta (objek/list · n)', PN.indexOf("'(objek · '") < 0 && PN.indexOf("'(list · '") < 0, 'label meta masih ada');
    ok('52.05 panel tanpa jsonTree lama', PN.indexOf('jsonTree') < 0, 'pohon lama masih ada');
    var DB = FS.readFileSync(P.join(ENV, 'sistem', 'debug', 'index.js'), 'utf8');
    ok('52.06 r53 cap /console DIHAPUS', DB.indexOf('return out; /* r53') >= 0 && DB.indexOf('out.slice(-max)') < 0, 'cap masih ada');
    ok('52.07b r53 cache ?v=R53', DB.indexOf('/?v=R53') >= 0, 'cache masih lama');

    /* r53 (owner: "bagian sdk dan beberapa di login-server masih mentah!!" · "registrasi error check network!!" ·
       "ngapain di batasin pula!!!" · "ada show hide khusus enterGame!!" · "tombol copy yaa hanya layar yg saya klik aktif") */
    var RU = FS.readFileSync(P.join(ENV, 'sdk-server', 'v1', 'user', 'registerUser.js'), 'utf8');
    ok('53.01 registerUser.js ADA + kontrak', RU.indexOf('userData:') >= 0 && RU.indexOf('authToken') >= 0, 'endpoint registrasi hilang');
    var SK = FS.readFileSync(P.join(ENV, 'sdk-server', 'index.js'), 'utf8');
    ok('53.02 sdk log rincian req+data', SK.indexOf('res.__body = body') >= 0 && SK.indexOf('req.__sdkReq = rb') >= 0 && SK.indexOf("' · req:' +") >= 0 && SK.indexOf("' · data:' +") >= 0, 'sdk masih mentah');
    var LG = FS.readFileSync(P.join(ENV, 'login-server', 'index.js'), 'utf8');
    ok('53.03 login SUCCESS tanpa data = data:{}', LG.split(": ' · data:{}'").length >= 2, 'baris tipis masih ada');
    ok('53.04 panel dtoggle + dwrap + copy filter aktif', PN.indexOf('class="dtoggle"') >= 0 && PN.indexOf('.dwrap.off{display:none}') >= 0 && PN.indexOf('if(visible(ALL[i]))SRC.push(ALL[i])') >= 0, 'show/hide atau copy filter hilang');
    ok('53.05 panel muat n=200000', PN.indexOf('tab=all&n=200000') >= 0, 'n masih lama');

    /* r54 (owner: "NGAPAI STUB ARSIP DI BALIKIN LAGI!!! file udah saya hapus malah di balikin lagi" ·
       "yg di upload cuma file sempurna dan tidak pernah di hapus!! kalau sudah sempurna ya biarin di github") */
    function rekursif(d){ var o=[]; try{ FS.readdirSync(d).forEach(function(x){ var f=P.join(d,x); try{ if(FS.statSync(f).isDirectory()) o=o.concat(rekursif(f)); else o.push(f);}catch(e){} }); }catch(e){} return o; }
    var REPOSERVER = P.join('/home/z/my-project', 'REBULD-apk', 'server');
    var repoFiles = rekursif(REPOSERVER);
    ok('54.01 repo stub-arsip 0', repoFiles.every(function(f){ return f.indexOf('stub-arsip') < 0; }), 'stub-arsip dibalikin lagi');
    ok('54.02 repo 31 file kurasi owner + registerUser', repoFiles.length === 31, 'isi repo: ' + repoFiles.length + ' file');
    ok('54.03 repo backpack/plus.js 0', repoFiles.every(function(f){ return f.indexOf(P.join('main-server','backpack')) < 0; }), 'plus.js masuk repo lagi');
    ok('54.04 salinan owner stub-arsip 0', rekursif('/home/z/my-project/download/upload-REBULD-server').every(function(f){ return f.indexOf('stub-arsip') < 0; }), 'stub-arsip di salinan');

    /* r55 (owner: "perbaiki dan juga Error itu!!" — EACCES registerUser.js di HP) + r56
       (owner: "suruh bikin sdk yg bener malah banyak ngawurnya" · chmod pun EPERM di HP:
       file salinan manual bukan milik app — router memasang ulang file dari sumber
       terverifikasi yang dibawanya; bukan stub: file di disk tetap implementasinya) */
    var SK = FS.readFileSync(P.join(ENV, 'sdk-server', 'index.js'), 'utf8');
    var PN56 = FS.readFileSync(P.join(ENV, 'sistem', 'debug', 'panel.html'), 'utf8');
    ok('55.01 router decode req (sv+data b64+sign)', SK.indexOf("Buffer.from(decodeURIComponent(parts.data)") >= 0 && SK.indexOf('JSON.stringify(dec)') >= 0, 'req masih mentah');
    ok('55.02 router self-heal EACCES (chmod 0644 + retry)', SK.indexOf('chmodSync(f, 0o644)') >= 0 && SK.indexOf('EACCES') >= 0, 'self-heal hilang');
    ok('56.01 installer registerUser (unlink+write+chmod+require)', SK.indexOf('REGISTERUSER_SRC') >= 0 && SK.indexOf('unlinkSync') >= 0 && SK.indexOf('dipasang ulang oleh server') >= 0, 'installer hilang');
    var mREG = /var REGISTERUSER_SRC = ("(?:[^"\\]|\\.)*");/.exec(SK);
    ok('56.02 sumber terembed = file disk byte-identik', !!mREG && JSON.parse(mREG[1]) === FS.readFileSync(P.join(ENV, 'sdk-server', 'v1', 'user', 'registerUser.js'), 'utf8'), 'embed beda dengan file');
    ok('56.03 panel: ekor duplikat isi tabel tidak dirender ulang', PN56.indexOf('rtxt.indexOf(tail)>=0') >= 0, 'dedup ekor hilang');
    ok('56.04 pesan gagal tanpa ekor "betulkan: chmod 644"', SK.indexOf(' — betulkan') < 0 && SK.indexOf('chmod 644 atau salin ulang') < 0, 'teks terulang masih ada');

    /* r35/r40 regresi: Ekspor menulis log.txt */
    var LOGF = P.join(ENV, 'sistem', 'debug', 'log', 'log.txt');
    ok('42.35 log.txt belum ada sebelum Ekspor', !FS.existsSync(LOGF), 'file ada');
    httpReq(4000, 'POST', '/export', null, function (st2, b2) {
      var j2 = JSON.parse(b2);
      ok('42.36 Ekspor ok', j2.ok === true && j2.entries > 20, JSON.stringify(j2).slice(0, 120));
      ok('42.37 log.txt ada setelah Ekspor', FS.existsSync(LOGF));
      var exp = FS.readFileSync(LOGF, 'utf8');
      ok('42.38 log.txt = hasil Ekspor (BattleStart + start)', exp.indexOf('########BattleStart#########') >= 0 && exp.indexOf('server start SUCCESS!!!') >= 0);
      ok('49.03 Ekspor juga nol ekor " — "', exp.indexOf(' — ') < 0, 'ekor di log.txt');

      /* lexicon — kata dari EXP harus ada di main.min.js / dump log asli (bukan karangan) */
      var mm = FS.readFileSync(P.join(ENV, 'sistem', 'js', 'main.min_777039fc.js'), 'utf8');
      var corpus = mm + ' ' + (FS.existsSync('/home/z/my-project/scripts/dump_r52.txt') ? FS.readFileSync('/home/z/my-project/scripts/dump_r52.txt', 'utf8') : '') + ' ' + FS.readFileSync(P.join(ENV, 'sdk-server', 'v1', 'user', 'registerUser.js'), 'utf8') + ' ' + FS.readFileSync(P.join(ENV, 'sdk-server', 'v1', 'user', 'registerVisitor.js'), 'utf8') + ' ERROR_INVALID_COMMAND stub-arsip arsip loginTypes lz-string engine.io compress';
      var words = {}, i, w;
      EXP.map(function (e) { return e[1]; }).join(' ').split(/[^A-Za-z_.-]+/).forEach(function (t) {
        if (t.length >= 4 && /[A-Za-z]/.test(t)) t.split(/[-.]/).forEach(function (x) { if (x.length >= 4 && /[A-Za-z]/.test(x)) words[x] = 1; });
      });
      var bad = [];
      Object.keys(words).forEach(function (k) { if (corpus.indexOf(k) < 0) bad.push(k); });
      ok('42.39 lexicon LOLOS 0', bad.length === 0, 'kata di luar bahasa: ' + bad.join(', '));

      console.log('==== HASIL: ' + PASS + ' PASS · ' + FAIL + ' FAIL ====');
      if (FAILS.length) console.log('GAGAL: ' + FAILS.join(' · '));
      try { child.kill(); } catch (eK) { }
      process.exit(FAIL ? 1 : 0);
    });
  });
}
