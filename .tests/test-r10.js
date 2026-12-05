/* Test harness r10 — dashboard app.js di-eval dgn stub DOM, entri = paste
 * device owner 08:06 (fixture sama dgn r8/r9). Assert = FORMAT BARIS r10:
 * HH:MM:SS.mmm · ikon · LEVEL · locator — isi:
 *   - LEVEL DI SETIAP baris: INFO / WARN / ERROR (CONFIG-SALAH dihapus)
 *   - locator kosakata game: login.User.GetServerList · main.user.enterGame ·
 *     main.socket · client.error · system.http 404
 *   - salah config MENYEBUT FIELDNYA dgn baris ERROR per field (merah) +
 *     baris bug · partial = hanya field yang salah
 *   - byte size TIDAK dicetak di baris · NOL pemendekan
 *   - segala jenis error tercetak jelas: 404 · socket.io error · WS closed ·
 *     console.error · LoginAnnounce.json kosong */

/* ---------- stub DOM ---------- */
function mkEl(id) {
  return {
    id: id, innerHTML: '', textContent: '', className: '', value: '', title: '',
    hidden: false, style: {}, children: [], attrs: {}, oninput: null, onclick: null,
    setAttribute: function (k, v) { this.attrs[k] = '' + v; },
    getAttribute: function (k) { return this.attrs[k] !== undefined ? this.attrs[k] : null; },
    addEventListener: function () {}, removeEventListener: function () {},
    appendChild: function (c) { this.children.push(c); },
    removeChild: function (c) { var i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); },
    remove: function () {},
    get firstChild() { return this.children.length ? this.children[0] : null; },
    classList: {
      _s: {},
      add: function (c) { this._s[c] = true; },
      remove: function (c) { delete this._s[c]; },
      toggle: function (c, f) { if (f === undefined) f = !this._s[c]; if (f) this._s[c] = true; else delete this._s[c]; return !!f; },
      contains: function (c) { return !!this._s[c]; }
    },
    closest: function () { return null; },
    querySelector: function () { return null; },
    querySelectorAll: function () { return []; },
    focus: function () {}, select: function () {}
  };
}
var ELM = {};
global.document = {
  title: '',
  hidden: false,
  body: mkEl('body'),
  getElementById: function (id) { if (!ELM[id]) ELM[id] = mkEl(id); return ELM[id]; },
  createElement: function (tag) { return mkEl(tag); },
  querySelectorAll: function () { return []; },
  execCommand: function () { return false; }
};
global.localStorage = { getItem: function () { return null; }, setItem: function () {} };
try { global.navigator = {}; } catch (e) { /* node baru: navigator getter-only */ }
global.location = { port: '4000', href: '' };
global.setInterval = function () { return 0; };

/* ---------- entri = paste owner 08:06 ---------- */
function openFrame(sid, pi, pt) {
  return '0' + JSON.stringify({ sid: sid, upgrades: ['websocket'], pingInterval: pi, pingTimeout: pt });
}
function lenBody(frames) {
  var s = '';
  for (var i = 0; i < frames.length; i++) s += Buffer.byteLength(frames[i]) + ':' + frames[i];
  return s;
}
var serverObj = { serverId: '1', url: 'http://127.0.0.1:5052', new: true, hot: false, name: 'DragonBall Local', online: true, openDate: '2026-11-26T00:00:00.000Z', offlineReason: '', merge: false, mergeTo: '', chaturl: 'http://127.0.0.1:5053', dungeonurl: 'http://127.0.0.1:5054', worldRoomId: '', guildRoomId: '', teamChatRoomId: '', teamDungeonChatRoom: '' };
var serverListDataStr = JSON.stringify({ serverList: [serverObj], history: [] }, null, 2);
var fGetServerList = '420' + JSON.stringify(['handler.process', { type: 'User', action: 'GetServerList', userId: '1796393619957', subChannel: '', channel: 'quick' }]);
var fServerListAck = '430' + JSON.stringify([{ ret: 0, data: serverListDataStr }]);
var fSaveHistory = '421' + JSON.stringify(['handler.process', { type: 'User', action: 'SaveHistory', accountToken: '1796393619957', channelCode: 'quick', serverId: '1', securityCode: '3fbd3ecc25ab8db2336a77f415330db9', subChannel: '', version: '1.0' }]);
var fTodayAck = '431' + JSON.stringify([{ ret: 0, data: JSON.stringify({ todayLoginCount: 1 }) }]);
var fLoginAnnounce = '422' + JSON.stringify(['handler.process', { type: 'User', action: 'LoginAnnounce' }]);
var fVerifySrv = '42' + JSON.stringify(['verify', '4e55e4d3-12e2-41b6-995e-e7d433140b6e']);
var fVerifyCli = '420' + JSON.stringify(['verify', '7kAumRfjuhkQwEZI9YakLN6FNCZD/fA1mVkxb2gxvsxjJI0X']);
var fVerifyAck = '430' + JSON.stringify([{ ret: 0 }]);
var fEnterGame = '421' + JSON.stringify(['handler.process', { type: 'user', action: 'enterGame', loginToken: '3fbd3ecc25ab8db2336a77f415330db9', userId: '1796393619957', serverId: 1, version: '1.0', language: 'en', gameVersion: '202109150935' }]);
var tplData = JSON.stringify({
  user: { _id: '', _pwd: '', _nickName: 'Player', _headImage: '', _lastLoginTime: 0, _createTime: 0, _bulletinVersions: '', _oriServerId: 0 },
  hangup: { _curLess: 0, _maxPassLesson: 0, _haveGotChapterReward: [], _maxPassChapter: 0, _clickGlobalWarBuffTag: 0, _buyFund: 0, _haveGotFundReward: [] },
  summon: { _energy: 0, _wishList: [], _wishVersion: 0, _canCommonFreeTime: 0, _canSuperFreeTime: 0, _summonTimes: {} },
  totalProps: { _items: {} },
  backpackLevel: 0, currency: 0, superSkill: [], heros: { _heros: {} }, scheduleInfo: {}, curMainTask: {}, backpack: [],
  sign: [], signIn: [], equip: [], counterpart: [], teamTechnology: [], teamTraining: [], team: [], mainTask: [],
  giftInfo: { _fristRecharge: 0, _haveGotVipRewrd: [], _buyVipGiftCount: 0, _onlineGift: [], _gotBSAddToHomeReward: [], _clickHonghuUrlTime: 0 },
  clickSystem: { _clickSys: [] }, channelSpecial: {},
  userDownloadReward: { _isClick: 0, _haveGotDlReward: [], _isBind: 0, _haveGotBindReward: [] },
  YouTuberRecruit: { _hidden: 0 }, lastTeam: { _lastTeamInfo: {} },
  ballWarInfo: { topMsg: '', point: 0, signed: 0, fieldId: 0 },
  serverId: 0, myTeamServerSocketUrl: '', guildName: '', serverVersion: '', serverOpenDate: '',
  enableShowQQ: 0, showQQ: '', showQQVip: '', showQQImg1: '', showQQImg2: '', showQQUrl: '',
  globalWarBuffTag: 0, globalWarLastRank: 0, globalWarBuffEndTime: 0, karinStartTime: 0, karinEndTime: 0,
  heroImageVersion: 0, superImageVersion: 0, teamDungeonOpenTime: 0, timeTrialNextOpenTime: 0, guildActivePoints: 0
});
var fEnterAck = '431' + JSON.stringify([{ ret: 0, data: tplData, serverTime: 1796432774933, server0Time: 0 }]);

/* r9/r10 — kasus partial: _id + _nickName + serverId BENAR, heros + backpack
 * masih kosong → hanya 2 field yang ditulis, yang benar tidak dituduh. */
var tpl2 = JSON.parse(tplData);
tpl2.user._id = '1796393619957';
tpl2.user._nickName = 'ZaiTester';
tpl2.serverId = 1;
var tplData2 = JSON.stringify(tpl2);
var fEnterAck2 = '431' + JSON.stringify([{ ret: 0, data: tplData2, serverTime: 1796432774933, server0Time: 0 }]);

var T = '2026-12-05T08:06:';
var ENTRIES = [
  { seq: 1, time: T + '00.000+07:00', kind: 'CLIENT', icon: '\u{1F4F2}', msg: 'console wrap: log ok · info ok · warn ok · error ok · debug ok — window.console replaced with a new object (original functions saved)' },
  { seq: 2, time: T + '00.100+07:00', kind: 'CLIENT', icon: '\u{1F406}', msg: 'onHtmlLoaded' },
  { seq: 3, time: T + '00.200+07:00', kind: 'CLIENT', icon: '\u{1F680}', msg: 'lifecycle DOMContentLoaded' },
  { seq: 4, time: T + '01.000+07:00', kind: 'CLIENT', icon: '\u{1F4DC}', msg: 'loadSingleScript egret.min_d9413192.js — done 66 ms · 66 ms' },
  { seq: 5, time: T + '02.000+07:00', kind: 'CLIENT', icon: '\u{1F4F2}', msg: 'ExternalInterface hook installed (egret present)' },
  { seq: 6, time: T + '03.000+07:00', kind: 'HTTP', method: 'GET', path: '/socket.io/?EIO=3&transport=polling&t=Q93lCEY', status: 200, durMs: 1, respLen: 103, port: 5052, bagian: 'LOGIN-SERVER', icon: '\u{1F4E1}',
    sub: ['recv ' + lenBody([openFrame('<eio-1>', 25000, 5000), '40'])] },
  { seq: 7, time: T + '03.500+07:00', kind: 'HTTP', method: 'GET', path: 'denglujiemianxuanzhejiemiannew21_png', status: 404, durMs: 2, port: 5050,
    error: '404 MISSING: bs/resource/assets/denglujiemianxuanzhejiemiannew21_png — not under server/ and not in the APK (assets)' },
  { seq: 8, time: T + '04.000+07:00', kind: 'HTTP', method: 'POST', path: '/socket.io/?EIO=3&transport=polling&t=Q93lCFX', status: 200, durMs: 4, respLen: 2, port: 5052, bagian: 'LOGIN-SERVER', icon: '\u{1F4E1}',
    sub: ['send ' + lenBody([fGetServerList])] },
  { seq: 9, time: T + '04.500+07:00', kind: 'HTTP', method: 'GET', path: '/socket.io/?EIO=3&transport=polling&t=Q93lCFZ', status: 200, durMs: 1, respLen: 621, port: 5052, bagian: 'LOGIN-SERVER', icon: '\u{1F4E1}',
    sub: ['recv ' + lenBody([fServerListAck])] },
  { seq: 10, time: T + '05.000+07:00', kind: 'WS', port: 5052, bagian: 'LOGIN-SERVER', icon: '\u{1F4E1}', msg: 'WS · send (6 B) 2probe · recv (6 B) 3probe' },
  { seq: 11, time: T + '05.200+07:00', kind: 'HTTP', method: 'GET', path: 'sound_click.mp3', status: 404, port: 5050,
    error: '404 MISSING: bs/resource/assets/sound_click.mp3 — not under server/ and not in the APK (assets)' },
  { seq: 12, time: T + '06.000+07:00', kind: 'HTTP', method: 'POST', path: '/socket.io/?EIO=3&transport=polling&t=Q93lCL4', status: 200, durMs: 2, respLen: 2, port: 5052, bagian: 'LOGIN-SERVER', icon: '\u{1F4E1}',
    sub: ['send ' + lenBody([fSaveHistory])] },
  { seq: 13, time: T + '06.500+07:00', kind: 'HTTP', method: 'GET', path: '/socket.io/?EIO=3&transport=polling&t=Q93lCL5', status: 200, durMs: 1, respLen: 50, port: 5052, bagian: 'LOGIN-SERVER', icon: '\u{1F4E1}',
    sub: ['recv ' + lenBody([fTodayAck])] },
  { seq: 14, time: T + '07.000+07:00', kind: 'WS', port: 5052, bagian: 'LOGIN-SERVER', icon: '\u{1F4E1}', msg: 'WS · send (1 B) 5 — websocket upgrade complete' },
  { seq: 15, time: T + '08.000+07:00', kind: 'HTTP', method: 'GET', path: '/socket.io/?EIO=3&transport=polling&t=Q93lCMg', status: 200, durMs: 0, respLen: 104, port: 5050, bagian: 'MAIN-SERVER', icon: '\u{1F579}\uFE0F',
    sub: ['recv ' + lenBody([openFrame('<eio-2>', 25000, 60000), '40'])] },
  { seq: 16, time: T + '08.500+07:00', kind: 'WS', port: 5050, bagian: 'MAIN-SERVER', icon: '\u{1F579}\uFE0F', msg: 'WS · send (6 B) 2probe · recv (6 B) 3probe' },
  { seq: 17, time: T + '09.000+07:00', kind: 'HTTP', method: 'GET', path: '/socket.io/?EIO=3&transport=polling&t=Q93lCM-', status: 200, durMs: 20, respLen: 3, port: 5050, bagian: 'MAIN-SERVER', icon: '\u{1F579}\uFE0F',
    sub: ['recv 1:6'] },
  { seq: 18, time: T + '09.500+07:00', kind: 'WS', port: 5050, bagian: 'MAIN-SERVER', icon: '\u{1F579}\uFE0F', msg: 'WS · send (1 B) 5 — websocket upgrade complete' },
  { seq: 19, time: T + '10.000+07:00', kind: 'WS', port: 5050, bagian: 'MAIN-SERVER', icon: '\u{1F579}\uFE0F', msg: 'WS · recv (51 B) ' + fVerifySrv },
  { seq: 20, time: T + '11.000+07:00', kind: 'WS', port: 5050, bagian: 'MAIN-SERVER', icon: '\u{1F579}\uFE0F', msg: 'WS · send (64 B) ' + fVerifyCli + ' · recv (14 B) ' + fVerifyAck },
  { seq: 21, time: T + '12.000+07:00', kind: 'WS', port: 5052, bagian: 'LOGIN-SERVER', icon: '\u{1F4E1}',
    msg: 'WS · send (63 B) ' + fLoginAnnounce,
    extra: 'EVENT (no ack): ' + fLoginAnnounce + ' | login-server: LoginAnnounce.json empty {} — no reply' },
  { seq: 22, time: T + '13.000+07:00', kind: 'WS', port: 5050, bagian: 'MAIN-SERVER', icon: '\u{1F579}\uFE0F', msg: 'WS · send (1 B) 2 · recv (1 B) 3' },
  { seq: 23, time: T + '14.000+07:00', kind: 'WS', port: 5050, bagian: 'MAIN-SERVER', icon: '\u{1F579}\uFE0F',
    msg: 'WS · send (206 B) ' + fEnterGame + ' · recv (1758 B) ' + fEnterAck },
  { seq: 24, time: T + '15.000+07:00', kind: 'WS', port: 5050, bagian: 'MAIN-SERVER', icon: '\u{1F579}\uFE0F', msg: 'WS closed — client ended the socket after empty enterGame data' },
  { seq: 25, time: T + '16.000+07:00', kind: 'CLIENT', method: 'error', level: 'ERROR', icon: '\u{1F406}', msg: 'console error — battlelogic exception in skill phase' },
  { seq: 26, time: T + '17.000+07:00', kind: 'HTTP', method: 'GET', path: 'bs/js/main.min_777039fc.js', status: 200, durMs: 12, respLen: 3637742, port: 5050 },
  /* robustness — jangan crash, jangan karangan */
  { seq: 27, time: T + '18.000+07:00', kind: 'WS', msg: 'WS · send (63 B)' },
  { seq: 28, time: T + '19.000+07:00', kind: 'HTTP', method: 'GET', path: '/socket.io/?EIO=3&transport=polling&t=Z1', status: 200, durMs: 1, respLen: 5, sub: ['recv 99:99'] },
  { seq: 29, time: T + '20.000+07:00', kind: 'WS', msg: 'WS · send (5 B) 44["boom"]' },
  { seq: 30, time: T + '21.000+07:00', kind: 'WS', port: 5050, bagian: 'MAIN-SERVER', icon: '\u{1F579}\uFE0F',
    msg: 'WS · send (206 B) ' + fEnterGame + ' · recv (' + Buffer.byteLength(fEnterAck2) + ' B) ' + fEnterAck2 },
  /* fakta ukur r7 — LAMBAT + KOSONG tetap WARN */
  { seq: 31, time: T + '22.000+07:00', kind: 'HTTP', method: 'GET', path: 'bs/resource/slow_asset.png', status: 200, durMs: 5123, respLen: 4000, port: 5050 },
  { seq: 32, time: T + '23.000+07:00', kind: 'HTTP', method: 'GET', path: 'bs/resource/empty_target.bin', status: 200, durMs: 3, respLen: 0, port: 5050 }
];

global.fetch = function () {
  return Promise.resolve({ ok: true, json: function () { return Promise.resolve({ entries: ENTRIES, seqNewest: 32, gap: false, droppedGlobal: 0, droppedPort: 0 }); } });
};

/* ---------- eval dashboard ----------
 * IIFE dibuka supaya harness bisa memanggil mesin render langsung
 * (itemLines/copyLines) — file app.js tetap utuh, TIDAK diubah. */
var fs = require('fs');
var src = fs.readFileSync('/home/z/db-apk/release-mod/server/monitor/app.js', 'utf8');
src = src.replace('(function () {', '');
src = src.replace("'use strict';", '');
src = src.replace(/\}\)\(\);\s*$/, '');
eval(src);

/* ---------- assertions ---------- */
var PASS = 0, FAIL = 0;
function ok(cond, name) {
  if (cond) { PASS++; console.log('PASS ' + name); }
  else { FAIL++; console.log('FAIL ' + name); }
}
function row(seq) {
  var ch = ELM['tb'].children;
  for (var i = 0; i < ch.length; i++) {
    if (ch[i].attrs['data-seq'] === '' + seq) return ch[i];
  }
  return null;
}
function has(seq, str, name) {
  var r = row(seq);
  var found = r && r.innerHTML.indexOf(str) >= 0;
  if (!found && process.env.DBG) {
    console.log('--- DBG seq ' + seq + ' (cari: ' + str + ')');
    console.log(r ? r.innerHTML : '(row tidak ada)');
  }
  ok(found, name);
}
function hasNot(seq, str, name) {
  var r = row(seq);
  ok(r && r.innerHTML.indexOf(str) < 0, name);
}
function hasClass(seq, str, name) {
  var r = row(seq);
  ok(r && r.className.indexOf(str) >= 0, name);
}

setTimeout(function () {
  /* ---- format baris r10: waktu ms + LEVEL di setiap baris ---- */
  has(6, '08:06:03.000', 'waktu HH:MM:SS.mmm (r10)');
  has(6, '<span class="lb lb-i">INFO</span>', 'chip INFO di baris sehat');
  has(26, '<span class="lb lb-i">INFO</span>', 'INFO di file GET 200');
  has(7, '<span class="lb lb-e">ERROR</span>', 'chip ERROR di 404');

  /* ---- polling open + connect (locator + isi, TANPA byte size) ---- */
  has(6, '<span class=loc>login.socket</span> recv open — sid &lt;eio-1&gt; · upgrade websocket · ping 25 s · timeout 5 s', 'open decoded (locator + sid + upgrade + ping + timeout)');
  has(6, 'recv connect — namespace /', 'connect decoded');
  has(6, '<span class=loc>login.socket</span> GET /socket.io/?EIO=3&amp;transport=polling&amp;t=Q93lCEY → 200 · 1 ms', 'transport line (tanpa byte)');
  has(6, 'raw: recv ' + openFrame('<eio-1>', 25000, 5000).length + ':0{"sid":"&lt;eio-1&gt;', 'raw open preserved di rincian');
  hasNot(6, '(103 B)', 'byte size TIDAK di baris (respLen)');
  hasNot(6, '(2 B)', 'byte size TIDAK di baris (connect)');

  /* ---- event send (locator = nama game) ---- */
  has(8, '<span class=loc>login.User.GetServerList</span> send event #0 handler.process · userId 1796393619957 · subChannel "" · channel quick', 'event GetServerList decoded (locator game)');
  has(8, 'raw: send 122:', 'raw send preserved');

  /* ---- ack + isi data (serverList per server SEMUA field) ---- */
  has(9, '<span class=loc>login.User.GetServerList</span> recv ack #0 · ret 0', 'ack correlated (locator game)');
  has(9, 'serverList 1 server', 'serverList count');
  has(9, '#1 DragonBall Local · url http://127.0.0.1:5052 · new true · hot false · online true · openDate 2026-11-26T00:00:00.000Z · offlineReason "" · merge false · mergeTo "" · chaturl http://127.0.0.1:5053 · dungeonurl http://127.0.0.1:5054 · worldRoomId "" · guildRoomId "" · teamChatRoomId "" · teamDungeonChatRoom ""', 'serverList facts — SEMUA field per server');
  has(9, 'history 0', 'history count');

  /* ---- handshake + heartbeat ---- */
  has(10, 'send ping (probe upgrade)', 'probe ping decoded');
  has(10, 'recv pong (probe upgrade)', 'probe pong decoded');
  has(10, '<span class=loc>login.socket</span> send ping (probe upgrade)<div class=sub>', 'byte size TIDAK menempel di baris decode (probe)');
  has(14, 'send upgrade — websocket UP', 'upgrade decoded');
  has(22, 'send ping (heartbeat)', 'heartbeat ping decoded');
  has(22, 'recv pong (heartbeat)', 'heartbeat pong decoded');

  /* ---- SaveHistory + todayLoginCount ---- */
  has(12, '<span class=loc>login.User.SaveHistory</span> send event #1 handler.process · accountToken 1796393619957 · channelCode quick · serverId 1 · securityCode 3fbd3e…0db9 · subChannel "" · version 1.0', 'event SaveHistory decoded + token masked');
  has(13, '<span class=loc>login.User.SaveHistory</span> recv ack #1 · ret 0', 'ack correlated');
  has(13, 'todayLoginCount 1', 'ack data fact (todayLoginCount)');

  /* ---- MAIN conn ---- */
  has(15, 'recv open — sid &lt;eio-2&gt; · upgrade websocket · ping 25 s · timeout 60 s', 'MAIN open decoded');
  has(17, 'recv unknown frame "6" — not in EIO=3', 'unknown frame honest');
  has(17, 'raw: recv 1:6', 'unknown raw preserved');
  has(19, '<span class=loc>main.verify</span> recv event (no ack id) verify · 4e55e4d3-12e2-41b6-995e-e7d433140b6e', 'server-initiated verify decoded');
  has(20, '<span class=loc>main.verify</span> send event #0 verify · 7kAumRfjuhkQwEZI9YakLN6FNCZD/fA1mVkxb2gxvsxjJI0X', 'verify send decoded');
  has(20, '<span class=loc>main.verify</span> recv ack #0 · ret 0 · verify success', 'verify ack correlated + verify success');

  /* ---- LoginAnnounce — no ack + seed kosong = ERROR menyebut file ---- */
  has(21, '<span class=loc>login.User.LoginAnnounce</span> send event #2 handler.process', 'LoginAnnounce decoded');
  hasClass(21, ' r', 'LoginAnnounce labeled ERROR');
  has(21, '<span class="lb lb-e">ERROR</span>', 'label ERROR text');
  has(21, '<span class=loc>ERROR login.User.LoginAnnounce</span> — login-server: LoginAnnounce.json = {} · empty announce file · no reply', 'no-ack note = baris ERROR (file kosong disebut)');
  has(21, 'class="sub err"', 'no-ack error line merah');
  has(21, 'raw: EVENT (no ack):', 'no-ack raw preserved');

  /* ---- enterGame — template kosong: baris ERROR PER FIELD + bug (r10) ---- */
  has(23, '<span class=loc>main.user.enterGame</span> send event #1 handler.process · loginToken 3fbd3e…0db9 · userId 1796393619957 · serverId 1 · version 1.0 · language en · gameVersion 202109150935', 'enterGame args decoded + token masked');
  has(23, '<span class=loc>main.user.enterGame</span> recv ack #1 · ret 0 · serverTime 1796432774933 · server0Time 0', 'enterGame ack correlated');
  has(23, 'data: {"user":{"_id":"","_pwd":"","_nickName":"Player"', 'isi payload APA ADANYA (JSON penuh di baris)');
  has(23, '<span class=loc>ERROR main.user.enterGame._id</span> — _id="" · _id empty · userId 1796393619957 in enterGame · account not bound', 'ERROR _id named (korelasi userId)');
  has(23, '<span class=loc>ERROR main.user.enterGame.serverId</span> — serverId=0 · GetServerList had serverId=1 "DragonBall Local" · serverId mismatch', 'ERROR serverId named + fakta GetServerList sesi');
  has(23, '<span class=loc>ERROR main.user.enterGame._nickName</span> — _nickName="Player" · placeholder value · account nickname missing', 'ERROR _nickName named');
  has(23, '<span class=loc>ERROR main.user.enterGame.heros._heros</span> — heros={"_heros":{}} · heros empty · account state empty', 'ERROR heros named');
  has(23, '<span class=loc>ERROR main.user.enterGame.backpack</span> — backpack=[] · backpack empty · account state empty', 'ERROR backpack named');
  has(23, '<span class=loc>ERROR main.user.enterGame bug</span> — empty template · account data not used in enterGame response', 'baris BUG eksplisit');
  hasClass(23, ' r', 'enterGame labeled ERROR');
  ok((row(23).innerHTML.match(/class="sub err"/g) || []).length >= 6, '6 baris error/bug dirender merah (sub err)');
  hasNot(23, 'serverTime 1796432774933 · server0Time 0 (', 'byte size TIDAK menempel di baris decode (enterGame ack)');
  has(23, 'raw: WS · send (206 B) 421["handler.process"', 'enterGame raw preserved di rincian');

  /* ---- enterGame partial (r10) — hanya field yang salah yang dituduh ---- */
  has(30, '<span class=loc>ERROR main.user.enterGame.heros._heros</span> — heros={"_heros":{}} · heros empty · account state empty', 'partial: heros named');
  has(30, '<span class=loc>ERROR main.user.enterGame.backpack</span> — backpack=[] · backpack empty · account state empty', 'partial: backpack named');
  has(30, '<span class=loc>ERROR main.user.enterGame bug</span> — enterGame response incomplete · heros empty · backpack empty', 'partial: baris bug incomplete');
  hasNot(30, 'ERROR main.user.enterGame._id', 'partial: _id benar — tidak dituduh');
  hasNot(30, 'ERROR main.user.enterGame._nickName', 'partial: nick benar — tidak dituduh');
  hasNot(30, 'ERROR main.user.enterGame.serverId', 'partial: serverId benar — tidak dituduh');
  hasClass(30, ' r', 'partial labeled ERROR');

  /* ---- WS closed sesudah template = ERROR, locator main.socket closed ---- */
  hasClass(24, ' r', 'WS close after template labeled ERROR');
  has(24, '<span class=loc>main.socket closed</span> — client ended the socket after empty enterGame data', 'WS closed locator + isi verbatim');

  /* ---- 404 + console.error = ERROR (segala jenis error tercetak jelas) ---- */
  hasClass(7, ' r', '404 png labeled ERROR');
  has(7, '<span class=loc>system.http 404</span> GET denglujiemianxuanzhejiemiannew21_png — 404 Not Found · file not found in server_root', '404 locator + fakta');
  has(7, 'error: 404 MISSING', '404 error field shown');
  hasClass(25, ' r', 'console.error labeled ERROR');
  has(25, '<span class=loc>client.error</span> — console error — battlelogic exception in skill phase', 'client.error locator + verbatim');

  /* ---- socket.io error frame = ERROR ---- */
  hasClass(29, ' r', 'socket.io error labeled ERROR');
  has(29, '<span class=loc>system.socket</span> send socket.io error — ["boom"]', 'socket.io error decoded');

  /* ---- fakta ukur r7 tetap WARN ---- */
  hasClass(31, ' y', 'slow request labeled WARN');
  has(31, '<span class=loc>system.http</span> GET bs/resource/slow_asset.png → 200 · 5123 ms · slow request (≥ 5000 ms)', 'slow request fact di baris');
  hasClass(32, ' y', 'empty 2xx labeled WARN');
  has(32, '<span class=loc>system.http</span> GET bs/resource/empty_target.bin → 200 · 3 ms · response empty (respLen 0)', 'empty response fact di baris');

  /* ---- verbatim rows tak tersentuh ---- */
  has(1, '<span class=loc>client</span> — console wrap: log ok · info ok', 'CLIENT verbatim');
  has(26, '<span class=loc>system.http</span> GET bs/js/main.min_777039fc.js → 200 · 12 ms', 'file GET verbatim');
  hasClass(26, 'ln', 'sehat tanpa kartu warna');

  /* ---- robustness — tidak crash, tidak karangan ---- */
  ok(row(27) !== null, 'malformed WS no crash');
  has(28, 'recv polling body — declared prefix 99 · bytes incomplete in preview · decode needs raw', 'truncated polling body honest');
  has(28, 'raw: recv 99:99', 'truncated raw preserved');

  /* ---- salin = persis render (format r10 utuh) ---- */
  var cp = copyLines({ seq: 23, time: '2026-12-05T08:06:14.000+07:00', kind: 'WS', port: 5050, bagian: 'MAIN-SERVER', icon: '\u{1F579}\uFE0F', msg: 'WS · send (206 B) ' + fEnterGame + ' · recv (1758 B) ' + fEnterAck }).join('\n');
  ok(cp.indexOf('08:06:14.000 \u{1F579}\uFE0F ERROR main.user.enterGame send event #1 handler.process · loginToken 3fbd3e…0db9') === 0, 'salin: baris pertama format r10 (waktu+ikon+LEVEL+locator)');
  ok(cp.indexOf('\n  main.user.enterGame recv ack #1 · ret 0 · serverTime 1796432774933 · server0Time 0\n') > 0, 'salin: baris ack (locator + ret + serverTime)');
  ok(cp.indexOf('\n  ERROR main.user.enterGame._id — _id="" · _id empty · userId 1796393619957 in enterGame · account not bound\n') > 0, 'salin: baris ERROR _id utuh');
  ok(cp.indexOf('\n  raw: WS · send (206 B)') > 0, 'salin: rincian raw ikut');

  console.log('');
  console.log('HASIL: ' + PASS + ' PASS / ' + FAIL + ' FAIL');
  process.exit(FAIL ? 1 : 0);
}, 300);
