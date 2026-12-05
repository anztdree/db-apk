/* Preview r10 — render baris r10 (HH:MM:SS.mmm · ikon · LEVEL · locator — isi)
 * utk paste owner 08:06 + segala jenis error (strip tag → teks) */
function mkEl(id) {
  return {
    id: id, innerHTML: '', textContent: '', className: '', value: '', title: '',
    hidden: false, style: {}, children: [], attrs: {},
    setAttribute: function (k, v) { this.attrs[k] = '' + v; },
    getAttribute: function (k) { return this.attrs[k] !== undefined ? this.attrs[k] : null; },
    addEventListener: function () {}, appendChild: function (c) { this.children.push(c); },
    removeChild: function (c) { var i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); },
    get firstChild() { return this.children.length ? this.children[0] : null; },
    classList: { _s: {}, add: function (c) { this._s[c] = true; }, remove: function (c) { delete this._s[c]; },
      toggle: function (c, f) { if (f === undefined) f = !this._s[c]; if (f) this._s[c] = true; else delete this._s[c]; return !!f; },
      contains: function (c) { return !!this._s[c]; } },
    closest: function () { return null; }, querySelector: function () { return null; },
    querySelectorAll: function () { return []; }, focus: function () {}, select: function () {}
  };
}
var ELM = {};
global.document = { title: '', hidden: false, body: mkEl('body'),
  getElementById: function (id) { if (!ELM[id]) ELM[id] = mkEl(id); return ELM[id]; },
  createElement: function () { return mkEl(); }, querySelectorAll: function () { return []; } };
global.localStorage = { getItem: function () { return null; }, setItem: function () {} };
global.location = { port: '4000', href: '' };
global.setInterval = function () { return 0; };

function openFrame(sid, pi, pt) { return '0' + JSON.stringify({ sid: sid, upgrades: ['websocket'], pingInterval: pi, pingTimeout: pt }); }
function lenBody(frames) { var s = ''; for (var i = 0; i < frames.length; i++) s += Buffer.byteLength(frames[i]) + ':' + frames[i]; return s; }
var serverObj = { serverId: '1', url: 'http://127.0.0.1:5052', new: true, hot: false, name: 'DragonBall Local', online: true, openDate: '2026-11-26T00:00:00.000Z', offlineReason: '', merge: false, mergeTo: '', chaturl: 'http://127.0.0.1:5053', dungeonurl: 'http://127.0.0.1:5054', worldRoomId: '', guildRoomId: '', teamChatRoomId: '', teamDungeonChatRoom: '' };
var fGS = '420' + JSON.stringify(['handler.process', { type: 'User', action: 'GetServerList', userId: '1796393619957', subChannel: '', channel: 'quick' }]);
var fGSA = '430' + JSON.stringify([{ ret: 0, data: JSON.stringify({ serverList: [serverObj], history: [] }, null, 2) }]);
var fSH = '421' + JSON.stringify(['handler.process', { type: 'User', action: 'SaveHistory', accountToken: '1796393619957', channelCode: 'quick', serverId: '1', securityCode: '3fbd3ecc25ab8db2336a77f415330db9', subChannel: '', version: '1.0' }]);
var fSHA = '431' + JSON.stringify([{ ret: 0, data: JSON.stringify({ todayLoginCount: 1 }) }]);
var fLA = '422' + JSON.stringify(['handler.process', { type: 'User', action: 'LoginAnnounce' }]);
var fVS = '42' + JSON.stringify(['verify', '4e55e4d3-12e2-41b6-995e-e7d433140b6e']);
var fVC = '420' + JSON.stringify(['verify', '7kAumRfjuhkQwEZI9YakLN6FNCZD/fA1mVkxb2gxvsxjJI0X']);
var fVA = '430' + JSON.stringify([{ ret: 0 }]);
var fEG = '421' + JSON.stringify(['handler.process', { type: 'user', action: 'enterGame', loginToken: '3fbd3ecc25ab8db2336a77f415330db9', userId: '1796393619957', serverId: 1, version: '1.0', language: 'en', gameVersion: '202109150935' }]);
var tplData = JSON.stringify({ user: { _id: '', _pwd: '', _nickName: 'Player', _headImage: '', _lastLoginTime: 0, _createTime: 0, _bulletinVersions: '', _oriServerId: 0 }, hangup: { _curLess: 0, _maxPassLesson: 0, _haveGotChapterReward: [], _maxPassChapter: 0, _clickGlobalWarBuffTag: 0, _buyFund: 0, _haveGotFundReward: [] }, summon: { _energy: 0, _wishList: [], _wishVersion: 0, _canCommonFreeTime: 0, _canSuperFreeTime: 0, _summonTimes: {} }, totalProps: { _items: {} }, backpackLevel: 0, currency: 0, superSkill: [], heros: { _heros: {} }, scheduleInfo: {}, curMainTask: {}, backpack: [], sign: [], signIn: [], equip: [], counterpart: [], teamTechnology: [], teamTraining: [], team: [], mainTask: [], giftInfo: { _fristRecharge: 0, _haveGotVipRewrd: [], _buyVipGiftCount: 0, _onlineGift: [], _gotBSAddToHomeReward: [], _clickHonghuUrlTime: 0 }, clickSystem: { _clickSys: [] }, channelSpecial: {}, userDownloadReward: { _isClick: 0, _haveGotDlReward: [], _isBind: 0, _haveGotBindReward: [] }, YouTuberRecruit: { _hidden: 0 }, lastTeam: { _lastTeamInfo: {} }, ballWarInfo: { topMsg: '', point: 0, signed: 0, fieldId: 0 }, serverId: 0, myTeamServerSocketUrl: '', guildName: '', serverVersion: '', serverOpenDate: '', enableShowQQ: 0, showQQ: '', showQQVip: '', showQQImg1: '', showQQImg2: '', showQQUrl: '', globalWarBuffTag: 0, globalWarLastRank: 0, globalWarBuffEndTime: 0, karinStartTime: 0, karinEndTime: 0, heroImageVersion: 0, superImageVersion: 0, teamDungeonOpenTime: 0, timeTrialNextOpenTime: 0, guildActivePoints: 0 });
var fEGA = '431' + JSON.stringify([{ ret: 0, data: tplData, serverTime: 1796432774933, server0Time: 0 }]);
var tpl2 = JSON.parse(tplData);
tpl2.user._id = '1796393619957'; tpl2.user._nickName = 'ZaiTester'; tpl2.serverId = 1;
var fEGA2 = '431' + JSON.stringify([{ ret: 0, data: JSON.stringify(tpl2), serverTime: 1796432774933, server0Time: 0 }]);

var T = '2026-12-05T08:06:';
var ENTRIES = [
  { seq: 1, time: T + '03.000+07:00', kind: 'HTTP', method: 'GET', path: '/socket.io/?EIO=3&transport=polling&t=Q93lCEY', status: 200, durMs: 1, respLen: 103, port: 5052, bagian: 'LOGIN-SERVER', icon: '\u{1F4E1}', sub: ['recv ' + lenBody([openFrame('<eio-1>', 25000, 5000), '40'])] },
  { seq: 2, time: T + '04.000+07:00', kind: 'HTTP', method: 'POST', path: '/socket.io/?EIO=3&transport=polling&t=Q93lCFX', status: 200, durMs: 4, respLen: 2, port: 5052, bagian: 'LOGIN-SERVER', icon: '\u{1F4E1}', sub: ['send ' + lenBody([fGS])] },
  { seq: 3, time: T + '04.500+07:00', kind: 'HTTP', method: 'GET', path: '/socket.io/?EIO=3&transport=polling&t=Q93lCFZ', status: 200, durMs: 1, respLen: 621, port: 5052, bagian: 'LOGIN-SERVER', icon: '\u{1F4E1}', sub: ['recv ' + lenBody([fGSA])] },
  { seq: 4, time: T + '05.000+07:00', kind: 'WS', port: 5052, bagian: 'LOGIN-SERVER', icon: '\u{1F4E1}', msg: 'WS · send (6 B) 2probe · recv (6 B) 3probe' },
  { seq: 5, time: T + '06.000+07:00', kind: 'HTTP', method: 'POST', path: '/socket.io/?EIO=3&transport=polling&t=Q93lCL4', status: 200, durMs: 2, respLen: 2, port: 5052, bagian: 'LOGIN-SERVER', icon: '\u{1F4E1}', sub: ['send ' + lenBody([fSH])] },
  { seq: 6, time: T + '06.500+07:00', kind: 'HTTP', method: 'GET', path: '/socket.io/?EIO=3&transport=polling&t=Q93lCL5', status: 200, durMs: 1, respLen: 50, port: 5052, bagian: 'LOGIN-SERVER', icon: '\u{1F4E1}', sub: ['recv ' + lenBody([fSHA])] },
  { seq: 7, time: T + '07.000+07:00', kind: 'WS', port: 5052, bagian: 'LOGIN-SERVER', icon: '\u{1F4E1}', msg: 'WS · send (1 B) 5 — websocket upgrade complete' },
  { seq: 8, time: T + '08.000+07:00', kind: 'HTTP', method: 'GET', path: 'denglujiemianxuanzhejiemiannew21_png', status: 404, durMs: 2, port: 5050,
    error: '404 MISSING: bs/resource/assets/denglujiemianxuanzhejiemiannew21_png — not under server/ and not in the APK (assets)' },
  { seq: 9, time: T + '09.000+07:00', kind: 'HTTP', method: 'GET', path: '/socket.io/?EIO=3&transport=polling&t=Q93lCMg', status: 200, durMs: 0, respLen: 104, port: 5050, bagian: 'MAIN-SERVER', icon: '\u{1F579}\uFE0F', sub: ['recv ' + lenBody([openFrame('<eio-2>', 25000, 60000), '40'])] },
  { seq: 10, time: T + '10.000+07:00', kind: 'WS', port: 5050, bagian: 'MAIN-SERVER', icon: '\u{1F579}\uFE0F', msg: 'WS · recv (51 B) ' + fVS },
  { seq: 11, time: T + '11.000+07:00', kind: 'WS', port: 5050, bagian: 'MAIN-SERVER', icon: '\u{1F579}\uFE0F', msg: 'WS · send (64 B) ' + fVC + ' · recv (14 B) ' + fVA },
  { seq: 12, time: T + '12.000+07:00', kind: 'WS', port: 5052, bagian: 'LOGIN-SERVER', icon: '\u{1F4E1}', msg: 'WS · send (63 B) ' + fLA, extra: 'EVENT (no ack): ' + fLA + ' | login-server: LoginAnnounce.json empty {} — no reply' },
  { seq: 13, time: T + '14.000+07:00', kind: 'WS', port: 5050, bagian: 'MAIN-SERVER', icon: '\u{1F579}\uFE0F', msg: 'WS · send (206 B) ' + fEG + ' · recv (1758 B) ' + fEGA },
  { seq: 14, time: T + '15.000+07:00', kind: 'WS', port: 5050, bagian: 'MAIN-SERVER', icon: '\u{1F579}\uFE0F', msg: 'WS closed — client ended the socket after empty enterGame data' },
  { seq: 15, time: T + '16.000+07:00', kind: 'CLIENT', method: 'error', level: 'ERROR', icon: '\u{1F406}', msg: 'console error — battlelogic exception in skill phase' },
  { seq: 16, time: T + '21.000+07:00', kind: 'WS', port: 5050, bagian: 'MAIN-SERVER', icon: '\u{1F579}\uFE0F', msg: 'WS · send (206 B) ' + fEG + ' · recv (' + Buffer.byteLength(fEGA2) + ' B) ' + fEGA2 },
  { seq: 17, time: T + '22.000+07:00', kind: 'HTTP', method: 'GET', path: 'bs/resource/slow_asset.png', status: 200, durMs: 5123, respLen: 4000, port: 5050 },
  { seq: 18, time: T + '23.000+07:00', kind: 'HTTP', method: 'GET', path: 'bs/resource/empty_target.bin', status: 200, durMs: 3, respLen: 0, port: 5050 }
];
global.fetch = function () { return Promise.resolve({ ok: true, json: function () { return Promise.resolve({ entries: ENTRIES, seqNewest: 18, gap: false, droppedGlobal: 0, droppedPort: 0 }); } }); };

var fs = require('fs');
eval(fs.readFileSync('/home/z/db-apk/release-mod/server/monitor/app.js', 'utf8'));

function strip(html) {
  return html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '\n')
    .replace(/\n{2,}/g, '\n').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}
setTimeout(function () {
  var ch = ELM['tb'].children;
  for (var i = 0; i < ch.length; i++) {
    console.log('======== seq ' + ch[i].attrs['data-seq'] + ' ========');
    console.log(strip(ch[i].innerHTML).trim());
    console.log('');
  }
  process.exit(0);
}, 300);
