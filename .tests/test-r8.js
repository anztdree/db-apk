/* Test harness r8+r9 — dashboard app.js di-eval dgn stub DOM, entri = baris
 * PERSIS paste device owner 08:06. Assert = hasil decode + label + r9:
 * salah config MENYEBUT FIELDNYA (baris error _id/… per field, merah) +
 * kasus partial (hanya field yang salah yang dituduh).
 *
 * HISTORIS (era r8/r9): ekspektasi label 'CONFIG-SALAH' + format baris HH:MM
 * sudah DIGANTI format r10 (HH:MM:SS.mmm · ikon · LEVEL · locator — isi;
 * CONFIG-SALAH digabung ke ERROR). Harness format r10 = .tests/test-r10.js. */
'use strict';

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
try { global.navigator = {}; } catch (e) { /* node baru: navigator getter-only — app.js hanya baca clipboard saat klik */ }
global.location = { port: '4000', href: '' };
global.setInterval = function () { return 0; };

/* ---------- entri = paste owner 08:06 (dibangun utk prefix panjang konsisten) ---------- */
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

/* r9 — kasus partial: _id + _nickName + serverId BENAR, heros + backpack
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
    msg: 'WS · send (206 B) ' + fEnterGame + ' · recv (' + Buffer.byteLength(fEnterAck2) + ' B) ' + fEnterAck2 }
];

global.fetch = function () {
  return Promise.resolve({ ok: true, json: function () { return Promise.resolve({ entries: ENTRIES, seqNewest: 30, gap: false, droppedGlobal: 0, droppedPort: 0 }); } });
};

/* ---------- eval dashboard ---------- */
var fs = require('fs');
var src = fs.readFileSync('/home/z/db-apk/release-mod/server/monitor/app.js', 'utf8');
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
function hasClass(seq, str, name) {
  var r = row(seq);
  ok(r && r.className.indexOf(str) >= 0, name);
}

setTimeout(function () {
  /* decode polling open + connect */
  has(6, 'recv open — sid &lt;eio-1&gt; · upgrade websocket · ping 25 s · timeout 5 s', 'open decoded (sid+upgrade+ping+timeout)');
  has(6, 'recv connect — namespace / (2 B)', 'connect decoded (namespace /)');
  has(6, 'raw: recv ' + openFrame('<eio-1>', 25000, 5000).length + ':0{"sid":"&lt;eio-1&gt;', 'raw open preserved');
  has(6, '/socket.io/?EIO=3&amp;transport=polling&amp;t=Q93lCEY', 'main socket.io GET shown');
  has(6, '\u00B7 103 B', 'main respLen shown');
  has(6, '\u{1F4E1}', 'icon per connection');

  /* decode event send */
  has(8, 'send event #0 handler.process — User.GetServerList · userId 1796393619957 · subChannel "" · channel quick', 'event GetServerList decoded');
  has(8, 'raw: send 122:', 'raw send preserved');

  /* decode ack + isi data */
  has(9, 'recv ack #0 \u2190 User.GetServerList \u00B7 ret 0', 'ack correlated with event');
  has(9, 'serverList 1 server', 'serverList count');
  has(9, '#1 DragonBall Local \u00B7 url http://127.0.0.1:5052 \u00B7 chaturl http://127.0.0.1:5053 \u00B7 dungeonurl http://127.0.0.1:5054 \u00B7 online true \u00B7 new true \u00B7 hot false', 'serverList facts');
  has(9, 'history 0', 'history count');

  /* handshake + heartbeat */
  has(10, 'send ping (probe upgrade) (6 B)', 'probe ping decoded');
  has(10, 'recv pong (probe upgrade) (6 B)', 'probe pong decoded');
  has(14, 'send upgrade — websocket UP (1 B)', 'upgrade decoded');
  has(22, 'send ping (heartbeat) (1 B)', 'heartbeat ping decoded');
  has(22, 'recv pong (heartbeat) (1 B)', 'heartbeat pong decoded');

  /* SaveHistory + todayLoginCount */
  has(12, 'send event #1 handler.process — User.SaveHistory · accountToken 1796393619957 · channelCode quick · serverId 1 · securityCode 3fbd3e\u20260db9 · subChannel "" · version 1.0', 'event SaveHistory decoded + token masked');
  has(13, 'recv ack #1 \u2190 User.SaveHistory \u00B7 ret 0 (47 B)', 'ack correlated with event');
  has(13, 'todayLoginCount 1', 'ack data fact (todayLoginCount)');

  /* MAIN conn */
  has(15, 'recv open — sid &lt;eio-2&gt; · upgrade websocket · ping 25 s · timeout 60 s', 'MAIN open decoded');
  has(17, 'recv unknown frame "6" — not in EIO=3', 'unknown frame honest');
  has(17, 'raw: recv 1:6', 'unknown raw preserved');
  has(19, 'recv event (no ack id) verify — 4e55e4d3-12e2-41b6-995e-e7d433140b6e (51 B)', 'server-initiated verify decoded');
  has(20, 'send event #0 verify — 7kAumRfjuhkQwEZI9YakLN6FNCZD/fA1mVkxb2gxvsxjJI0X (64 B)', 'verify send decoded');
  has(20, 'recv ack #0 \u2190 verify \u00B7 ret 0 (14 B)', 'verify ack correlated');

  /* LoginAnnounce — no ack + seed kosong */
  has(21, 'send event #2 handler.process — User.LoginAnnounce (63 B)', 'LoginAnnounce decoded');
  hasClass(21, ' c', 'LoginAnnounce labeled CONFIG-SALAH');
  has(21, 'CONFIG-SALAH', 'label text present');
  has(21, 'EVENT (no ack) — event #2 handler.process — User.LoginAnnounce (63 B) | login-server: LoginAnnounce.json empty {} — no reply', 'no-ack note decoded, reason verbatim');
  has(21, 'raw: EVENT (no ack):', 'no-ack raw preserved');

  /* enterGame — template kosong, SALAH CONFIG MENYEBUT FIELDNYA (r9) */
  has(23, 'send event #1 handler.process — user.enterGame · loginToken 3fbd3e\u20260db9 · userId 1796393619957 · serverId 1 · version 1.0 · language en · gameVersion 202109150935', 'enterGame args decoded + token masked');
  has(23, 'recv ack #1 ← user.enterGame · ret 0 · serverTime 1796432774933 · server0Time 0', 'enterGame ack correlated');
  has(23, 'TEMPLATE KOSONG — 5 field salah config:', 'template header (r9)');
  has(23, 'error _id: kosong "" — harusnya uid', 'error _id named');
  has(23, 'error _nickName: default "Player" — harusnya nick asli', 'error _nickName named');
  has(23, 'error serverId: 0 — harusnya serverId GetServerList (#1)', 'error serverId named + fakta GetServerList sesi');
  has(23, 'error heros: kosong {} — harusnya data hero', 'error heros named');
  has(23, 'error backpack: kosong [] — harusnya item backpack', 'error backpack named');
  has(23, 'class="sub err"', 'error line rendered merah (sub err)');
  hasClass(23, ' c', 'enterGame labeled CONFIG-SALAH');
  has(23, 'raw: WS · send (206 B) 421["handler.process"', 'enterGame raw preserved');

  /* enterGame partial (r9) — hanya field yang salah yang dituduh */
  has(30, 'SALAH CONFIG — 2 field:', 'partial header (r9)');
  has(30, 'error heros: kosong {} — harusnya data hero', 'partial: heros named');
  has(30, 'error backpack: kosong [] — harusnya item backpack', 'partial: backpack named');
  ok(row(30) && row(30).innerHTML.indexOf('error _id:') < 0, 'partial: _id benar — tidak dituduh');
  ok(row(30) && row(30).innerHTML.indexOf('error _nickName:') < 0, 'partial: nick benar — tidak dituduh');
  ok(row(30) && row(30).innerHTML.indexOf('error serverId:') < 0, 'partial: serverId benar — tidak dituduh');

  /* WS closed sesudah template = ERROR */
  hasClass(24, ' r', 'WS close after template labeled ERROR');
  has(24, 'ERROR', 'ERROR label text');

  /* 404 + console.error */
  hasClass(7, ' r', '404 png labeled ERROR');
  has(7, 'error: 404 MISSING', '404 error field shown');
  hasClass(25, ' r', 'console.error labeled ERROR');

  /* verbatim rows tak tersentuh */
  has(1, 'console wrap: log ok · info ok', 'CLIENT verbatim');
  has(26, 'main.min_777039fc.js', 'file GET verbatim');
  var r26 = row(26);
  ok(r26 && r26.className === 'ln', 'sehat tanpa label');
  has(19, 'raw: WS · recv (51 B) 42["verify"', 'WS raw preserved (server event)');

  /* robustness — tidak crash, tidak karangan */
  ok(row(27) !== null, 'malformed WS no crash');
  has(28, 'recv polling body — prefix panjang 99 B tapi byte tak utuh di preview', 'truncated polling body honest');
  has(29, 'socket.io error — ["boom"]', 'socket.io error decoded');

  console.log('');
  console.log('HASIL: ' + PASS + ' PASS / ' + FAIL + ' FAIL');
  process.exit(FAIL ? 1 : 0);
}, 300);
