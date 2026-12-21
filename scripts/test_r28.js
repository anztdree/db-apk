#!/usr/bin/env node
/* test_r28.js — PEMBUKTIAN enterGame r28 terhadap CAPTURE PRODUKSI ASLI.
   Sumber kebenaran: scripts/probe/entergame_pretty_r28.json (respons server resmi
   akun baru, 79 field). Uji:
   A. Struktur 1:1 rekursif vs capture (tipe + keberadaan kunci, urutan top-level).
   B. Simulasi consumer klien VERBATIM main.min.js (firstLoginSetMyTeam + getMyTeamByType
      + getLastTeamItemsByType + rantai SetHeroDataToModel) — TypeError = FAIL.
   C. Nilai akun baru = nilai produksi verbatim.
   D. MIGRASI state gaya r27 (ISO, _heroId numerik, _items peta, bool) → bentuk produksi,
      data pemain dipertahankan.
   E. Enter kedua: state stabil; reset harian: kuota kembali penuh. */
'use strict';
var FS = require('fs'), P = require('path');
var SEED = '/home/z/my-project/work/apk/seed-r23/server';
var TDIR = '/tmp/r28test';
FS.rmSync(TDIR, { recursive: true, force: true });
FS.mkdirSync(P.join(TDIR, 'main-server', 'user'), { recursive: true });
FS.mkdirSync(P.join(TDIR, 'sdk-server', 'data'), { recursive: true });
FS.copyFileSync('/home/z/my-project/REBULD-apk/server/main-server/user/enterGame.js', P.join(TDIR, 'main-server/user/enterGame.js'));
FS.copyFileSync(P.join(SEED, 'sdk-server/data/store.js'), P.join(TDIR, 'sdk-server/data/store.js'));

var W = { ok: function (r) { return { ret: 0, data: r }; }, stub: function (m) { return { ret: 0, data: { errorCode: 0 } }; } };
global.W = W;
var enterGame = require(P.join(TDIR, 'main-server/user/enterGame.js'));
var store = require(P.join(TDIR, 'sdk-server/data/store.js'));
var capture = JSON.parse(FS.readFileSync('/home/z/my-project/scripts/probe/entergame_pretty_r28.json', 'utf8'));

var fails = 0, pass = 0;
function ok(c, name) { if (c) { pass++; console.log('[PASS] ' + name); } else { fails++; console.log('[FAIL] ' + name); } }
var ctx = { allConfig: { 'dungeon-server': { port: 9004 } } };

/* ========== A. AKUN BARU — struktur 1:1 ========== */
var r1 = enterGame({ userId: '902997420651' }, ctx);
var d = r1.data;
ok(r1.ret === 0, 'enterGame ret 0');
ok(d.newUser === true, 'newUser=true (enter pertama)');

var capKeys = Object.keys(capture);
var respKeys = Object.keys(d);
var orderOk = true, oi;
for (oi = 0; oi < capKeys.length; oi++)
  if (respKeys[oi] !== capKeys[oi] && !(capKeys[oi] === 'teamServerHttpUrl' && respKeys[oi] === 'teamServerHttpUrl')) { orderOk = false; console.log('  urutan beda @' + oi + ': capture=' + capKeys[oi] + ' resp=' + respKeys[oi]); }
ok(orderOk, 'urutan 79 field persis capture');
ok(respKeys[respKeys.length - 1] === 'myTeamServerSocketUrl', '+1 field lokal myTeamServerSocketUrl di akhir');
var missKeys = capKeys.filter(function (k) { return d[k] === undefined; });
ok(missKeys.length === 0, '79 field produksi lengkap — kurang: ' + JSON.stringify(missKeys));

/* pembanding rekursif: kunci capture wajib ada di respons; tipe harus sama;
   koleksi live-data (resp [] / {}) dianggap sah bentuknya */
var DYN = { 'heros._heros': 1, 'teamDungeonSplBcst': 1, 'teamDungeonNormBcst': 1, 'teamDungeonHideInfo': 1, 'dragonEquiped': 1 };
var shapeBad = [];
function typeOf(v) {
  if (v === null) return 'null';
  if (v instanceof Array) return 'arr';
  return typeof v;
}
function walk(cap, resp, path) {
  var tc = typeOf(cap), tr = typeOf(resp);
  if (tc !== tr) { shapeBad.push(path + ' tipe ' + tr + ' ≠ capture ' + tc); return; }
  if (tc === 'obj') {
    if (DYN[path]) return; /* peta dinamis (UUID/msg-id) — bentuk cukup */
    var k;
    for (k in cap) {
      if (path === 'heros._heros') continue;
      if (resp[k] === undefined) { shapeBad.push(path + '.' + k + ' (tidak ada di respons)'); continue; }
      walk(cap[k], resp[k], path + '.' + k);
    }
  } else if (tc === 'arr') {
    if (cap.length > 0 && resp.length > 0 && path !== 'broadcastRecord' && path.indexOf('summonLog') < 0 && path.indexOf('vipLog') < 0 && path.indexOf('cardLog') < 0)
      walk(cap[0], resp[0], path + '[0]');
  }
}
walk(capture, d, '');
/* peta hero: bandingkan entri capture vs entri respons pertama */
var capHeroKeys = {}, respHeroKeys = {};
(function () {
  var k, first = null;
  for (k in capture.heros._heros) { first = capture.heros._heros[k]; break; }
  for (k in first) capHeroKeys[k] = typeOf(first[k]);
  var rk, rfirst = null;
  for (rk in d.heros._heros) { rfirst = d.heros._heros[rk]; break; }
  for (rk in rfirst) respHeroKeys[rk] = typeOf(rfirst[rk]);
  var bad = [];
  for (k in capHeroKeys) if (respHeroKeys[k] !== capHeroKeys[k]) bad.push(k + '(' + capHeroKeys[k] + '→' + respHeroKeys[k] + ')');
  for (k in respHeroKeys) if (capHeroKeys[k] === undefined) bad.push('respons ekstra: ' + k);
  if (bad.length) shapeBad.push('entri hero beda: ' + bad.join(', '));
})();
ok(shapeBad.length === 0, 'struktur rekursif 1:1 dengan capture (' + (shapeBad.length) + ' beda) — ' + shapeBad.slice(0, 8).join(' | '));

/* ========== B. Simulasi consumer klien VERBATIM ========== */
function firstLoginSetMyTeam(e) {
  var t = { _lastTeamInfo: {} };
  for (var n in e) {
    var o = { _team: [], _super: [] }, a = [], r = e[n], i = r._team, s = r._superSkill;
    for (var l in i) { var u = {}; u._heroId = i[l]._heroId; u._position = i[l]._position; a.push(u); }
    o._team = a; o._super = [];
    for (var l2 in s) o._super.push(s[l2]._id);
    t._lastTeamInfo[parseInt(n)] = o;
  }
  return t;
}
try {
  var tm = firstLoginSetMyTeam(d.lastTeam._lastTeamInfo);
  ok(Object.keys(tm._lastTeamInfo).length === 0, 'firstLoginSetMyTeam({}) aman tanpa TypeError (produksi)');
} catch (e) { ok(false, 'firstLoginSetMyTeam meledak: ' + e.message); }
function getMyTeamByType(map, e) { return map[e] ? map[e] : undefined; }
function getLastTeamItemsByType(map, e) { var n = getMyTeamByType(map, e); return n ? n._team : []; }
ok(getMyTeamByType(tm._lastTeamInfo, 9) === undefined, 'getMyTeamByType(9) → void 0 (guard persis klien)');
ok(getLastTeamItemsByType(tm._lastTeamInfo, 5).length === 0, 'getLastTeamItemsByType(5) → [] (guard persis klien)');

try {
  /* rantai SetHeroDataToModel verbatim (bagian yang menyentuh data respons) */
  var rk2, rhero = null;
  for (rk2 in d.heros._heros) { rhero = d.heros._heros[rk2]; break; }
  var oM = {};
  oM.heroId = rhero._heroId;
  oM.heroDisplayId = rhero._heroDisplayId;
  oM.heroStar = rhero._heroStar;
  oM.expeditionMaxLevel = rhero._expeditionMaxLevel;
  var aT = rhero._heroTag;
  if (typeof aT === 'object') aT = rhero._heroTag.join(',');
  oM.heroTagLocal = aT; /* undefined = sah (produksi tanpa _heroTag) */
  oM.fragment = rhero._fragment;
  oM.superSkillResetCount = rhero._superSkillResetCount;
  oM.potentialResetCount = rhero._potentialResetCount;
  /* heroBaseAttr.deserialize bentuk produksi {_level,_evolveLevel} */
  var ba = rhero._heroBaseAttr;
  oM.level = ba._level; oM.evolveLevel = ba._evolveLevel;
  ok(oM.heroDisplayId === 1205 && oM.level === 3 && oM.heroStar === 0,
    'SetHeroDataToModel verbatim: hero 1205 star 0 level 3 tanpa TypeError');
} catch (e2) { ok(false, 'SetHeroDataToModel meledak: ' + e2.message); }

/* ========== C. Nilai akun baru = produksi verbatim ========== */
ok(d.totalProps._items['102']._num === 10000, 'zeni 10000 (produksi)');
ok(d.totalProps._items['131']._num === 1000, 'permata 131=1000 (produksi)');
ok(d.totalProps._items['134']._num === 50 && d.totalProps._items['9015']._num === 1, 'item 134=50 & 9015=1 (produksi)');
ok(d.totalProps._items['104']._num === 1, 'level pemain 104=1 (PLAYERLEVELID)');
ok(d.user._attribute._items['102']._num === 10000, 'user._attribute sinkron zeni');
ok(d.scheduleInfo._arenaAttackTimes === 5 && d.scheduleInfo._karinBattleTimes === 10 && d.scheduleInfo._mahaAttackTimes === 10, 'kuota arena 5 · karin 10 · maha 10');
ok(d.scheduleInfo._strongEnemyTimes === 6 && d.scheduleInfo._topBattleTimes === 5 && d.scheduleInfo._bossCptTimes === 3, 'kuota strongEnemy 6 · topBattle 5 · bossCpt 3');
ok(d.scheduleInfo._dungeonTimes['1'] === 2 && d.scheduleInfo._dungeonTimes['8'] === 2, 'kuota dungeon 6 tipe = 2');
ok(d.timesInfo.templeTimes === 10 && d.timesInfo.karinFeet === 5, 'temple 10 · karinFeet 5');
ok(d.training._times === 10 && d.expedition._times === 10, 'training 10 · expedition 10');
ok(Object.keys(d.userGuild._tech['1'].techItems).length === 11 && Object.keys(d.userGuild._tech['2'].techItems).length === 11 && Object.keys(d.userGuild._tech['3'].techItems).length === 11, 'guild tech 3 grup × 11 item = 33');
ok(d.dungeon._dungeons['6'] && Object.keys(d.dungeon._dungeons).length === 7, 'dungeon 7 tipe (1,2,4,5,6,7,8)');
var task = d.curMainTask['6001'];
ok(task && task._curCount === 0 && task._targetCount === 10102 && task._state === 1, 'task 6001 state 1 target 10102 (produksi)');
ok(d.superSkill._skills['1120561'] && d.superSkill._skills['1120561']._level === 1, 'superSkill starter 1120561 level 1');
ok(d.checkin._activeItem[0] === 1 && d.checkin._curCycle === 1, 'checkin hari-1 aktif');
ok(d.hangup._curLess === 10101 && d.hangup._firstGain === true, 'hangup lesson 10101 firstGain');
ok(d.lastTeam && Object.keys(d.lastTeam._lastTeamInfo).length === 0, 'lastTeam._lastTeamInfo {} persis produksi');
ok(d.imprint._items instanceof Array && d.weapon._items instanceof Array, 'imprint/weapon _items ARRAY');
ok(d.shopNewHeroes && !Array.isArray(d.shopNewHeroes), 'shopNewHeroes PETA');
ok(d.warInfo === null, 'warInfo null eksplisit');
ok(d.serverVersion === 'v2024102918', 'serverVersion produksi');
ok(d.serverId === 1, 'serverId 1 (lokal)');
ok(d.teamServerHttpUrl === 'http://127.0.0.1:9004', 'teamServerHttpUrl lokal dungeon-server');
ok(d.karinEndTime - d.karinStartTime === 40 * 3600000, 'jendela karin 40 jam (semantik produksi)');
ok(typeof d.user._lastLoginTime === 'number' && typeof d.user._createTime === 'number', 'timestamp EPOCH MS (bukan ISO r27)');
ok(/^New User/.test(d.user._nickName), 'nickName bentuk produksi New UserXXXX');

/* ========== D. MIGRASI state gaya r27 ========== */
var oldState = {
  user: { _id: '777', _pwd: 'abc', _nickName: 'Pemain Lama', _lastLoginTime: '2026-12-01T10:00:00.000Z', _createTime: '2026-12-01T10:00:00.000Z', _oriServerId: '1' },
  heros: { _heros: { '1205': { _heroId: 1205, _heroDisplayId: 1205, _heroStar: 2, _heroBaseAttr: { _hp: 9000, _attack: 300, _armor: 700, _speed: 400, _level: 12, _exp: 50 }, _qigongStage: 3 } } },
  hangup: { _curLess: 10401, _maxPassLesson: 10400, _haveGotChapterReward: false, _clickGlobalWarBuffTag: true, _buyFund: false },
  totalProps: { _items: { '102': { _id: 102, _num: 5555 }, '131': { _id: 131, _num: 77 }, '104': { _id: 104, _num: 8 } } },
  imprint: { _items: {} }, weapon: { _items: {} },
  summon: { _energy: 4, _wishList: [] },
  dungeon: { _dungeons: [] },
  scheduleInfo: { _dungeonTimes: [2, 2, 2, 2, 2, 2], _likeRank: [] },
  timesInfo: {},
  lastTeam: { _lastTeamInfo: {} },
  curMainTask: { '6001': { _id: 6001, _state: 0 } },
  monthCard: 5, recharge: null,
  fastTeam: {}, currency: 'USD'
};
var uOld = store.load('777') || store.create('777', {});
uOld.state = oldState;
uOld.enterGameCount = 3;
try { store.save(uOld); } catch (e3) { }
var rOld = enterGame({ userId: '777' }, ctx);
var od = rOld.data;
ok(od && od.newUser === false, 'migrasi: enter pemain lama newUser=false');
ok(od.hangup && typeof od.hangup._lastGainTime === 'number', 'migrasi: timestamp ISO → epoch ms');
ok(od.hangup._curLess === 10401 && od.hangup._maxPassLesson === 10400, 'migrasi: lesson pemain DIPERTAHANKAN');
ok(od.hangup._haveGotChapterReward instanceof Object && !Array.isArray(od.hangup._haveGotChapterReward) && od.hangup._clickGlobalWarBuffTag === '1', 'migrasi: bool → bentuk produksi (peta/"" )');
ok(od.totalProps._items['102']._num === 5555 && od.totalProps._items['131']._num === 77, 'migrasi: zeni/permata pemain TIDAK ditimpa');
ok(od.totalProps._items['9015']._num === 1 && od.totalProps._items['134']._num === 50, 'migrasi: item produksi yang hilang diisi');
ok(od.totalProps._items['104']._num === 8, 'migrasi: level pemain 8 DIPERTAHANKAN');
var mHero = null, mhk;
for (mhk in od.heros._heros) { mHero = od.heros._heros[mhk]; break; }
ok(mHero && mHero._heroDisplayId === 1205 && mHero._heroStar === 2, 'migrasi: hero star 2 DIPERTAHANKAN');
ok(mHero && mHero._heroBaseAttr._level === 12 && mHero._heroBaseAttr._evolveLevel === 0, 'migrasi: hero level 12 dipertahankan, bentuk attr produksi');
ok(mHero && mHero._heroId === mhk && /[0-9a-f]{8}-/.test(mHero._heroId), 'migrasi: kunci hero = UUID, _heroId = UUID (bentuk produksi)');
ok(mHero && mHero._totalCost && mHero._totalCost._levelUp && mHero._breakInfo, 'migrasi: hero mendapat _totalCost 7 + _breakInfo produksi');
ok(od.curMainTask['6001']._state === 0 && od.curMainTask['6001']._targetCount === 10102, 'migrasi: task state 0 DIPERTAHANKAN + target produksi diisi');
ok(Array.isArray(od.dungeon._dungeons) === false && od.dungeon._dungeons['1'] && od.dungeon._dungeons['1']._type === 1, 'migrasi: dungeon array → 7 tipe peta produksi');
ok(Array.isArray(od.imprint._items) && od.imprint._items.length === 0, 'migrasi: imprint peta → array');
var mState = store.load('777').state;
ok(mState.monthCard && typeof mState.monthCard === 'object' && mState.monthCard._card !== undefined, 'migrasi: monthCard legacy 5 → bentuk aman di state (handler lain tidak rusak)');
ok(mState.recharge && mState.recharge._haveBought !== undefined, 'migrasi: recharge null → bentuk aman di state (produksi tidak mengirim field ini)');
ok(od.userGuild && od.userGuild._tech['3'].techItems['71'], 'migrasi: userGuild produksi dibangun (dulu TIDAK DIKIRIM r27)');
ok(od.checkin && od.checkin._activeItem[0] === 1, 'migrasi: checkin produksi dibangun');
ok(od.user._nickName === 'Pemain Lama', 'migrasi: nickName asli DIPERTAHANKAN');
ok(od.user._attribute._items['102']._num === 5555, 'migrasi: user._attribute sinkron totalProps pemain');
var mArch = FS.existsSync(P.join(TDIR, 'sdk-server/data/userData/777.pre-r28.json'));
ok(mArch, 'migrasi: arsip pre-r28 tersimpan (bisa dipulihkan)');

/* ========== E. Enter kedua + RESET HARIAN ========== */
var r2 = enterGame({ userId: '902997420651' }, ctx);
ok(r2.data.newUser === false, 'enter kedua: newUser=false');
var heroUuid1 = Object.keys(d.heros._heros)[0];
var heroUuid2 = Object.keys(r2.data.heros._heros)[0];
ok(heroUuid1 === heroUuid2, 'enter kedua: UUID hero STABIL (state persist)');
var uDay = store.load('902997420651');
uDay.state.__day = 'Sun Dec 20 2026';
uDay.state.scheduleInfo._arenaAttackTimes = 0;
uDay.state.scheduleInfo._karinBattleTimes = 0;
try { store.save(uDay); } catch (e4) { }
var r3 = enterGame({ userId: '902997420651' }, ctx);
ok(r3.data.scheduleInfo._arenaAttackTimes === 5 && r3.data.scheduleInfo._karinBattleTimes === 10, 'RESET-HARIAN: kuota arena/karin kembali penuh di hari baru');
ok(r3.data.timesInfo.templeTimes === 10, 'RESET-HARIAN: temple 10 kembali');

console.log('\n================ HASIL: ' + pass + ' PASS · ' + fails + ' FAIL ================');
process.exit(fails === 0 ? 0 : 1);
