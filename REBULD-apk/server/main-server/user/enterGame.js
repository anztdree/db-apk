'use strict';
/* user.enterGame — masuk dunia. R25: badan lengkap kontrak parser klien asli (52 field
   + scheduleInfo 45 counter — dibedah verbatim). R26: isi nyata (starter hero 1205 Goku,
   item level 104, task 6001). R27 — SEMPURNA (permintaan owner: "buat enterGame yg
   sempurna … gk suruh tambal error satu-satu"): SEMUA 24 slot formasi (LAST_TEAM_TYPE
   1..24 verbatim klien) diisi bentuk sah {_team:[{_heroId,_position}],_superSkill:[{_id}]}
   — firstLoginSetMyTeam/getMyTeamByType/getLastTeamItemsByType aman untuk SEMUA sistem
   (hangup 9, arena 5, dungeon 6, guild boss 7, time trial 23 …) + fastTeam struktur +
   item ekonomi dasar 102/103/131/104. Basis riset: probe server resmi (server list asli
   619KB; handshake verify XXTEA "verification" LOLOS di main-server resmi — protokol
   persis klien; akun baru resmi ditolak 103 SDK-only → kontrak klien 100% jadi acuan).
   Kebijakan per field (semua diverbatim dari parser klien):
   - DIKIRIM (bentuk asli, nilai pemain-baru): konsumen TANPA guard atau guard-nya
     lolos dengan nilai kosong — setUserInfo/setOnHook/setSummon/setBackpack/setSign/
     setEquip/setCounterpart/setTeamTechnology/setTeamTraining/setSummomLogList/setTeam/
     setMainTask/setSignIn/AllRefreshCount.initData/initDragonBallEquip/HerosManager.
     readByData/initSuperSkill/Welfare(giftInfo,monthCard,recharge,timesInfo,vipLog,
     cardLog,userDownloadReward,hideHeroes,QQ)/counter harian/Arena/timeBonusInfo/
     onlineBulletin/karin/serverId/imageVersion/channelSpecial/teamDungeon(setLoginInfo,
     SplBcst,NormBcst,InvitedFriends,templeLess)/blacklist/shopNewHeroes.
   - TIDAK DIKIRIM (guard klien `e.x&&` atau `void 0!=e.x` + bentuk deserialize tak
     terpetakan — mengirim sebagian justru berisiko): userGuild(+_tech/Pub/guildLevel/
     guildTreasureMatchRet), checkin, heroSkin, teamTraining, timeMachine, warInfo,
     userWar, headEffect, userBallWar/ballWarState/ballBroadcast/ballWarInfo,
     guildActivePoints, YouTuberRecruit, timeTrial(+NextOpenTime), expedition,
     retrieve, battleMedal, gemstone, questionnaires, resonance, fastTeam, gravity,
     littleGame, teamDungeonTask, teamDungeonHideInfo, teamDungeonOpenTime,
     serverVersion, serverOpenDate, forbiddenChat, genki — menunggu tangkapan akun
     sungguhan (P1) bila owner ingin nilai terisi.
   R14/R17/R18/R24 fixes tetap (lesson 10101, backpackLevel bagPlus.json, curMainTask
   {}, lastTeam {_lastTeamInfo:{}} — cetak riwayat ada di git ronde lama). */
var store = require('../../sdk-server/data/store.js');
function hex(n) { var s = '', i, c = '0123456789abcdef'; for (i = 0; i < n; i++) s += c[Math.floor(Math.random() * 16)]; return s; }

/* SKELETON akun-baru bentuk asli — sumber tiap kelompok = parser klien (lihat header).
   Dipakai untuk MIGRASI pemain lama (field hilang diisi default) + pemain baru.
   R26 — ISI NYATA (bukan kosong): akun baru diberi piawaian akun baru sungguhan:
   - STARTER HERO 1205 (Goku) — bukti tabel asli: heroPropGames.json "玩家英雄" heroID=1205
     (hero pemain), hero.json[1205] quality purple, tag saiyan/child/tortoise.
     Bentuk entri = SetHeroDataToModel verbatim: _heroId/_heroDisplayId/_heroStar/
     _expeditionMaxLevel/_heroTag/_fragment/_superSkillResetCount/_potentialResetCount/
     _superSkillLevel/_potentialLevel/_qigongStage/_heroBaseAttr — TANPA satu field pun
     akan menghantam parser (crash 'heroId of undefined' di clickHeroListItem = akun
     tanpa hero, log HP run-4 02:29). _heroStar:0 (zero-star = piawaian; klien pasang
     maxlevel dari constant.heroZeroStarMaxLevel — cap level bintang-nol).
     _heroBaseAttr dari tabel asli heroLevelAttr.json lvl-1 (hp 1240 / attack 125 /
     armor 205) × balance hero.json[1205] (semuanya 1) + speed 376.
   - ITEM LEVEL PEMAIN 104 (PLAYERLEVELID verbatim klien) _num=1 — setBackpack:
     `_id==PLAYERLEVELID && setLastUserLevel(_num)` — level pemain = item 104.
   - MAIN TASK 6001 AKTIF — task.json rantai utama mulai 6001 ("lesson 10102");
     setMianTask verbatim: peta {"6001":{_id,_state}} — tanpa ini rantai tugas mati. */
var STARTER_HERO = 1205;
var PLAYER_LEVEL_ITEM = 104; /* PLAYERLEVELID klien (verbatim main.min.js) */
var MAIN_TASK_FIRST = 6001;  /* task.json rantai utama pertama */
/* R27 — SLOT FORMASI LENGKAP: enum LAST_TEAM_TYPE klien (verbatim main.min.js) —
   24 tipe tim 1..24. firstLoginSetMyTeam membaca setiap entri TANPA guard:
   `for l in r._team` + `for l in r._superSkill` — for-in atas undefined = TypeError.
   SEMUA tipe diisi bentuk sah {_team:[{_heroId,_position}], _superSkill:[{_id}]} —
   slot formasi (hangup 9 / arena 5 / dungeon 6 / guild boss 7 …) langsung berfungsi. */
var LAST_TEAM_TYPES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24];
/* id item ekonomi dasar — dari tabel asli: lesson.json idleReward (102/103/131) + PLAYERLEVELID 104 */
var BASE_ITEMS = { '102': 0, '103': 0, '131': 0, '104': 1 };
function starterHero() {
  return { _heroId: STARTER_HERO, _heroDisplayId: STARTER_HERO, _heroStar: 0,
    _expeditionMaxLevel: 0, _heroTag: [], _fragment: 0,
    _superSkillResetCount: 0, _potentialResetCount: 0,
    _superSkillLevel: 0, _potentialLevel: 0, _qigongStage: 1,
    _heroBaseAttr: { _hp: 1240, _attack: 125, _armor: 205, _speed: 376,
      _level: 1, _exp: 0 } };
}
function starterItems() {
  var m = {};
  for (var k in BASE_ITEMS) m[k] = { _id: parseInt(k, 10), _num: BASE_ITEMS[k] };
  return m;
}
function fullTeams() {
  var t = {};
  for (var i = 0; i < LAST_TEAM_TYPES.length; i++)
    t[String(LAST_TEAM_TYPES[i])] = { _team: [{ _heroId: STARTER_HERO, _position: 1 }], _superSkill: [] };
  return t;
}
function skeleton() {
  return {
    /* setBackpack → totalProps._items [{_id,_num}] ; backpackLevel = kunci bagPlus.json (r17)
       r27 — item ekonomi dasar (102 zeni · 103 permata · 131 · 104 level pemain=1) */
    totalProps: { _items: starterItems() },
    backpackLevel: 1,
    /* setSign → e.imprint._items (guard if(e.imprint)) — kirim kosong = struktur hadir */
    imprint: { _items: {} },
    /* EquipInfoManager.readByData → e.equip._suits / e.weapon._items (guard each) */
    equip: { _suits: {} },
    weapon: { _items: {} },
    /* CounterpartSingleton.setCounterPart → e.dungeon._dungeons (guard) — peta {tipe:{_type,_curMaxLevel,_lastLevel,...}} */
    dungeon: { _dungeons: {} },
    /* setSummomLogList → e.summonLog (guard) */
    summonLog: {},
    /* initDragonBallEquip → e.dragonEquiped (for-in) */
    dragonEquiped: {},
    /* e.vipLog/cardLog → setVipLogList/setMonthCardLogList (for-in) */
    vipLog: {},
    cardLog: {},
    /* e.clickSystem._clickSys (guard if(e.clickSystem) + for-in) */
    clickSystem: { _clickSys: {} },
    /* giftInfo — SEMUA field dibaca tanpa guard saat e.giftInfo hadir (verbatim):
       setGotChannelWeeklyRewardTag(e) / _fristRecharge{canGet,haveGot} / setVIPRewrd(map) /
       setVIPPrerogativeGift(map) / setOnlineGift({curId,nextTime}) / _gotBSAddToHomeReward /
       _clickHonghuUrlTime||0 */
    giftInfo: { _gotChannelWeeklyRewardTag: false,
      _fristRecharge: { _canGetReward: false, _haveGotReward: false },
      _haveGotVipRewrd: {}, _buyVipGiftCount: {},
      _onlineGift: { _curId: 0, _nextTime: 0 },
      _gotBSAddToHomeReward: false, _clickHonghuUrlTime: 0 },
    /* setMonthCardInfo: _id + peta _card{endTime} ; setRechargeInfo: _id + peta _haveBought */
    monthCard: { _id: 0, _card: {} },
    recharge: { _id: 0, _haveBought: {} },
    /* TimesInfoSingleton.initData (verbatim): 4 market + temple/maha/mine/karin pasangan count/recover */
    timesInfo: { marketRefreshTimes: 0, marketRefreshTimesRecover: 0,
      vipMarketRefreshTimes: 0, vipMarketRefreshTimesRecover: 0,
      templeTimes: 0, templeTimesRecover: 0, mahaTimes: 0, mahaTimesRecover: 0,
      mineSteps: 0, mineStepsRecover: 0, karinFeet: 0, karinFeetRecover: 0 },
    /* userDownloadReward — 4 field dibaca (2 pertama ||!1) */
    userDownloadReward: { _isClick: false, _haveGotDlReward: false, _isBind: false, _haveGotBindReward: false },
    /* AltarInfoManger.setArenaTeamInfo: index 0..4, void 0→null ; setArenaSuperInfo: array id */
    _arenaTeam: [],
    _arenaSuper: [],
    /* setTimeLimitGiftBag: _id + array _timeBonus{endTime,giftID,isBuy,buyRemain,thingsId} */
    timeBonusInfo: { _id: 0, _timeBonus: [] },
    /* setBulletInfo: ARRAY — tiap item {startTime,endTime,info,interval,duration} */
    onlineBulletin: [],
    /* TowerDataManager.setKarinTime — assignment murni */
    karinStartTime: 0,
    karinEndTime: 0,
    /* void 0!= → 0 = "tidak ada gambar kustom" (nilai akun baru) */
    heroImageVersion: 0,
    superImageVersion: 0,
    /* e.serverId&&setServerId — server lokal #1 */
    serverId: '1',
    /* WelfareInfoManager.channelSpecial=e.channelSpecial — TANPA GUARD (harus objek!);
       _honghuUrl* dibaca hanya jika channelSpecial._honghuUrl ada */
    channelSpecial: { _honghuUrl: '', _honghuUrlStartTime: 0, _honghuUrlEndTime: 0, _hideHeroes: [] },
    /* setHideHeroes: channelSpecial._hideHeroes=e + lookup tabel hero per elemen — [] aman */
    hideHeroes: [],
    /* assignment murni — saluran BS/EN: QQ mati */
    enableShowQQ: false, showQQVip: false, showQQ: false,
    showQQImg1: '', showQQImg2: '', showQQUrl: '',
    /* e.shopNewHeroes&&(shopNewHero=…) */
    shopNewHeroes: [],
    /* TeamworkManager.setLoginInfo: _myTeam/_canCreateTeamTime/_nextCanJoinTime — assignment */
    teamDungeon: { _myTeam: 0, _canCreateTeamTime: 0, _nextCanJoinTime: 0 },
    /* SetTeamDungeonBroadcast(e,bool): for-in → sort → {} = kosong */
    teamDungeonSplBcst: {},
    teamDungeonNormBcst: {},
    /* void 0!= → kirim [] */
    teamDungeonInvitedFriends: [],
    /* setTempleLess: TempleTrialInfo._lastLess=e */
    templeLess: 0,
    /* setBlacklistPlayerInfo: e.blacklist for-in */
    blacklist: [],
    /* setOnHook tambahan (assignment murni): tag/buff/rank — 0/false = akun baru */
    globalWarBuffTag: false,
    globalWarBuff: 0,
    globalWarBuffEndTime: 0,
    globalWarLastRank: {},
    /* AllRefreshCount.initData (verbatim PENUH r25) — counter harian bentuk asli:
       _dungeonTimes/_dungeonBuyTimesCount = PETA {dungeonType: timer/beli} (for-in) */
    scheduleInfo: {
      _marketDiamondRefreshCount: 0, _vipMarketDiamondRefreshCount: 0,
      _arenaAttackTimes: 0, _arenaBuyTimesCount: 0,
      _snakeResetTimes: 0, _snakeSweepCount: 0,
      _cellGameHaveGotReward: false, _cellGameHaveTimes: 0, _cellgameHaveSetHero: false,
      _strongEnemyTimes: 0, _strongEnemyBuyCount: 0, _mergeBossBuyCount: 0,
      _dungeonTimes: {}, _dungeonBuyTimesCount: {},
      _karinBattleTimes: 0, _karinBuyBattleTimesCount: 0, _karinBuyFeetCount: 0,
      _entrustResetTimes: 0, _dragonExchangeSSPoolId: 0, _dragonExchangeSSSPoolId: 0,
      _teamDugeonUsedRobots: [], _timeTrialBuyTimesCount: 0,
      _monthCardHaveGotReward: {}, _goldBuyCount: 0, _likeRank: {},
      _mahaAttackTimes: 0, _mahaBuyTimesCount: 0,
      _mineResetTimes: 0, _mineBuyResetTimesCount: 0, _mineBuyStepCount: 0,
      _guildBossTimes: 0, _guildBossTimesBuyCount: 0, _treasureTimes: 0,
      _guildCheckInType: 0,
      _templeBuyCount: 0, _trainingBuyCount: 0,
      _bossCptTimes: 0, _bossCptBuyCount: 0, _ballWarBuyCount: 0,
      _topBattleTimes: 0, _topBattleBuyCount: 0, _gravityTrialBuyTimesCount: 0,
      _clickExpedition: 0, _templeDailyReward: 0, _templeYesterdayLess: 0
      /* _expeditionEvents/_expeditionSpeedUpCost sengaja kosong: event pemain & biaya
         speed-up butuh nilai server asli — kosong ≠ salah hitung */
    },
    /* r14/r17/r18/r24 — state inti (lihat komentar riwayat di git)
       r26 — heros + curMainTask DENGAN ISI NYATA (starter + rantai tugas)
       r27 — lastTeam: SEMUA 24 slot formasi terisi bentuk sah + fastTeam struktur */
    user: null, hangup: null, summon: null,
    heros: { _heros: (function () { var h = {}; h[String(STARTER_HERO)] = starterHero(); return h; })() },
    superSkill: { _skills: {} }, currency: 'USD',
    curMainTask: (function () { var t = {}; t[String(MAIN_TASK_FIRST)] = { _id: MAIN_TASK_FIRST, _state: 0 }; return t; })(),
    lastTeam: { _lastTeamInfo: fullTeams() },
    fastTeam: { _teamInfo: {} }
  };
}

module.exports = function (msg, ctx) {
  var cfg = ctx && ctx.allConfig || {};
  var dung = cfg['dungeon-server'] || { port: 9004 };
  var userId = String((msg && msg.userId) || '');
  var now = new Date().toISOString();
  var u = store.load(userId);
  var isNew = false;
  if (!u) {
    u = store.create(userId, { nickName: 'Player' + userId });
    isNew = true;
  }
  /* state game dipersist utuh — enter berikutnya mengembalikan state yang sama.
     MIGRASI r25: skeleton lengkap di-merge (field lama TIDAK ditimpa, yang hilang
     diisi default akun-baru) — pemain r18–r24 naik tingkat tanpa kehilangan data. */
  var st = u.state || (u.state = {});
  var sk = skeleton(), k;
  if (!st.user) {
    st.user = { _id: userId, _pwd: hex(32), _nickName: u.nickName || ('Player' + userId),
      _headImage: u.headerImage || '', _lastLoginTime: now, _createTime: u.created || now,
      _bulletinVersions: {}, _oriServerId: '1', _nickChangeTimes: 0 };
  }
  st.user._lastLoginTime = now;
  /* r19 — _curLess WAJIB kunci tabel lesson.json asli (kunci pertama 10101;
     lesson[10101].thisChapter=801 → chapterLoading sah). Migrasi nilai <10000. */
  if (!st.hangup || !st.hangup._curLess || +st.hangup._curLess < 10000)
    st.hangup = { _curLess: 10101, _maxPassLesson: 0, _haveGotChapterReward: false,
      _maxPassChapter: 0, _clickGlobalWarBuffTag: false, _buyFund: false, _haveGotFundReward: false };
  if (!st.summon) st.summon = { _energy: 0, _wishList: [], _wishVersion: 0,
    _canCommonFreeTime: 0, _canSuperFreeTime: 0, _summonTimes: {} };
  if (st.backpackLevel == null) st.backpackLevel = 1; /* r17: bagPlus.json kunci "1" */
  if (st.curMainTask == null) st.curMainTask = {};    /* r18: setMianTask → _mainTask=null sah */
  if (!st.lastTeam) st.lastTeam = { _lastTeamInfo: {} }; /* r24: inisialisasi _lastTeamInfo (crash '9') */
  /* merge skeleton r25: kunci yang belum ada di state pemain = default akun-baru */
  for (k in sk) if (st[k] === undefined) st[k] = sk[k];
  /* nested skeleton utk state lama yang strukturnya masih ramping */
  (function merge(dst, src) {
    for (var kk in src) {
      if (dst[kk] === undefined) dst[kk] = src[kk];
      else if (src[kk] && typeof src[kk] === 'object' && !Array.isArray(src[kk]) &&
               dst[kk] && typeof dst[kk] === 'object' && !Array.isArray(dst[kk])) merge(dst[kk], src[kk]);
    }
  })(st.scheduleInfo, sk.scheduleInfo);
  /* MIGRASI r26 — akun lama yang TANPA ISI (era r18–r25): starter hero + task pertama +
     item level pemain. Yang SUDAH punya data (hero hasil summon dll) TIDAK disentuh. */
  if (!st.heros || !st.heros._heros || Object.keys(st.heros._heros).length === 0)
    st.heros = sk.heros;
  if (st.curMainTask == null || Object.keys(st.curMainTask).length === 0)
    st.curMainTask = sk.curMainTask;
  if (!st.totalProps || !st.totalProps._items) st.totalProps = { _items: {} };
  if (st.totalProps._items[String(PLAYER_LEVEL_ITEM)] === undefined)
    st.totalProps._items[String(PLAYER_LEVEL_ITEM)] = { _id: PLAYER_LEVEL_ITEM, _num: 1 };
  /* MIGRASI r27 — slot formasi: lastTeam kosong → 24 tipe terisi; fastTeam struktur;
     item ekonomi yang hilang (102/103/131) diisi 0 tanpa menimpa nilai ada */
  if (!st.lastTeam || !st.lastTeam._lastTeamInfo || Object.keys(st.lastTeam._lastTeamInfo).length === 0)
    st.lastTeam = { _lastTeamInfo: fullTeams() };
  if (!st.fastTeam) st.fastTeam = { _teamInfo: {} };
  for (k in BASE_ITEMS) if (st.totalProps._items[k] === undefined)
    st.totalProps._items[k] = { _id: parseInt(k, 10), _num: BASE_ITEMS[k] };
  u.lastLogin = now;
  var firstEnter = !(u.enterGameCount > 0);
  u.enterGameCount = (u.enterGameCount || 0) + 1;
  try { store.save(u); } catch (e) { }

  var r = { errorCode: 0, newUser: firstEnter || isNew, currency: st.currency };
  for (k in st) r[k] = st[k];
  r.myTeamServerSocketUrl = 'http://127.0.0.1:' + dung.port;
  r.teamServerHttpUrl = 'http://127.0.0.1:' + dung.port;
  /* LOG r26 — owner: "log nya gak jelas malah gak jelas" → enterGame kini MELAPOR
     apa yang dikirim, dalam satu baris yang terbaca di konsol + log.txt */
  var heroIds = Object.keys(st.heros._heros).join(',') || '(kosong)';
  var taskIds = Object.keys(st.curMainTask).join(',') || '(tidak ada)';
  var lvl = (st.totalProps._items[String(PLAYER_LEVEL_ITEM)] || {})._num;
  var teams = Object.keys(st.lastTeam._lastTeamInfo).length;
  var bytes = JSON.stringify(r).length;
  console.log('📤 enterGame user=' + userId + ' · ' + (bytes / 1024).toFixed(1) + 'KB · ' +
    Object.keys(r).length + ' field · hero=[' + heroIds + '] · task=[' + taskIds + '] · ' +
    'lvl=' + (lvl == null ? '?' : lvl) + ' · formasi=' + teams + '/24 · lesson=' +
    st.hangup._curLess + ' · ' + (r.newUser ? 'AKUN BARU' : 'state lanjutan'));
  return W.ok(r);
};
