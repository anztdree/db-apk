
'use strict';
/* user.enterGame — masuk dunia (FASE 3 #17 → R14 PENUH per parser main.min.js).
   SETIAP field di bawah dibaca TANPA GUARD oleh UserDataParser (main.min.js):
   - setUserInfo:  e.user._id/_pwd/_nickName/_headImage/_lastLoginTime/_createTime/
                   _bulletinVersions/_oriServerId (+_nickChangeTimes opsional)
   - setOnHook:    e.hangup._curLess/_maxPassLesson/_haveGotChapterReward/_maxPassChapter/
                   _clickGlobalWarBuffTag/_buyFund/_haveGotFundReward
   - setSummon:    e.summon._energy/_wishList/_wishVersion/_canCommonFreeTime/
                   _canSuperFreeTime/_summonTimes
   - setBackpack:  e.totalProps._items
   - AllRefreshCount.initData: e.scheduleInfo._* (semua counter harian)
   - HerosManager.readByData:  e.heros._heros (map; kosong untuk pemain baru)
   - initSuperSkill: e.superSkill._skills (ter-guard `if(e)` — dikirim natural kosong)
   - ts.currency:   kunci currencyDisplay.json all.zip ("USD"/"CNY"/…) — game EN
   - e.newUser:     loginSuccessCallBack → laporan createRole (pertama kali saja)
   - myTeamServerSocketUrl/teamServerHttpUrl: bukti grep R6 (dungeon URLs)
   Field opsional ter-guard sengaja tidak dikirim (equip/weapon/guild/giftInfo/…). */
var store = require('../../sdk-server/data/store.js');
function hex(n) { var s = '', i, c = '0123456789abcdef'; for (i = 0; i < n; i++) s += c[Math.floor(Math.random() * 16)]; return s; }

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
  /* state game dipersist utuh — enter berikutnya mengembalikan state yang sama */
  var st = u.state || (u.state = {});
  if (!st.user) {
    st.user = { _id: userId, _pwd: hex(32), _nickName: u.nickName || ('Player' + userId),
      _headImage: u.headerImage || '', _lastLoginTime: now, _createTime: u.created || now,
      _bulletinVersions: {}, _oriServerId: '1', _nickChangeTimes: 0 };
  }
  st.user._lastLoginTime = now;
  /* R19 — CRASH #3 (log HP 16:50:57 "Cannot read property 'thisChapter' of undefined"):
     main.min.js: currChapterId() = lesson[hangup._curLess].thisChapter → getLoadingImage()
     = chapter[currChapterId].chapterLoading. _curLess HARUS kunci tabel lesson.json ASLI
     (611 entri — kunci PERTAMA 10101, BUKAN 0!): lesson[10101].thisChapter=801 ·
     chapter[801].chapterLoading='chapterLoading_801_jpg' · nextID=10102 ADA — semua
     terverifikasi dari tabel asli. _maxPassLesson=0 aman (checkLastLesson ter-guard
     !e._maxPassLesson); _maxPassChapter hanya assignment/komparasi.
     MIGRASI: pemain lama menyimpan _curLess:0 (era r14–r18) — 0 bukan kunci lesson
     yang sah (crash) → dinaik-tingkatkan ke kunci pertama tabel asli. */
  if (!st.hangup || !st.hangup._curLess || +st.hangup._curLess < 10000)
    st.hangup = { _curLess: 10101, _maxPassLesson: 0, _haveGotChapterReward: false,
      _maxPassChapter: 0, _clickGlobalWarBuffTag: false, _buyFund: false, _haveGotFundReward: false };
  if (!st.summon) st.summon = { _energy: 0, _wishList: [], _wishVersion: 0,
    _canCommonFreeTime: 0, _canSuperFreeTime: 0, _summonTimes: {} };
  if (!st.totalProps) st.totalProps = { _items: {} };
  if (!st.scheduleInfo) st.scheduleInfo = { _marketDiamondRefreshCount: 0, _vipMarketDiamondRefreshCount: 0,
    _arenaAttackTimes: 0, _arenaBuyTimesCount: 0, _snakeResetTimes: 0, _snakeSweepCount: 0,
    _cellGameHaveGotReward: 0, _cellGameHaveTimes: 0, _cellgameHaveSetHero: 0,
    _strongEnemyTimes: 0, _strongEnemyBuyCount: 0, _mergeBossBuyCount: 0, _dungeonTimes: 0 };
  if (!st.heros) st.heros = { _heros: {} };
  if (!st.superSkill) st.superSkill = { _skills: {} };
  if (!st.currency) st.currency = 'USD';
  /* R17 — FIX CRASH KLIEN. main.min.js: setBackpack(e) → i = e.backpackLevel →
     UserInfoSingleton.heroBackPack = i; setter: bagplus[i].max. Tanpa field ini
     klien crash "Cannot read property 'max' of undefined" (log HP 21 Des).
     Tabel bagPlus.json ASLI: kunci "1".."61" — 1 = awal (90 slot). */
  if (st.backpackLevel == null) st.backpackLevel = 1;
  /* R18 — CRASH #2 (log HP 21 Des 10:10:02): main.min.js saveUserData →
     setMainTask → setMianTask(e.curMainTask) → Object.keys(e) TANPA GUARD.
     {} = tanpa tugas utama aktif → _mainTask = null (perilaku sah klien).
     AUDIT PENUH rantai saveUserData: semua konsumen lain terkirim (r14/r17)
     atau ter-guard (imprint/teamTraining/userGuild/dungeon/userGuild[tech]/
     summonLog/heroSkin/vipLog/cardLog/guide/guildName/clickSystem/giftInfo/
     monthCard/recharge/timesInfo/userDownloadReward/YouTuberRecruit/timeMachine/
     _arenaTeam(if e)/_arenaSuper(if e)/karinStartTime-EndTime(assignment)/
     timeBonusInfo/onlineBulletin/serverVersion/serverOpenDate/lastTeam/
     heroImageVersion/superImageVersion/training/warInfo/userWar/serverId/
     headEffect — main.min.js diverifikasi satu per satu). */
  if (st.curMainTask == null) st.curMainTask = {};
  /* R24 — CRASH #4 (log HP 21 Des 20:58:05 "TypeError: Cannot read property '9' of undefined"):
     main.min.js UserDataParser.saveUserData: `e.lastTeam && UserInfoSingleton.getInstance()
     .firstLoginSetMyTeam(e.lastTeam._lastTeamInfo)` = SATU-SATUNYA inisialisasi
     UserInfoSingleton._lastTeamInfo — constructor TIDAK meng-init (fakta ctor:
     _userVipLevel.._gotBSAddToHomeReward, tanpa _lastTeamInfo). Audit R18 menandai lastTeam
     "ter-guard" — guard itu benar untuk saveUserData, TAPI konsekuensinya DEFERRED:
     _lastTeamInfo tetap undefined → loading selesai → loadResource (FIRSTENTER) → goHome →
     OnHookSingleton.getLastOnHookTeam() → getLastTeamItemsByType(LAST_TEAM_TYPE.HANGUP=9)
     → getMyTeamByType(9) → `t._lastTeamInfo[9]` → TypeError (guard di getMyTeamByType
     membaca field yang sama — tidak menolong). Pengecualian ditelan catch console.error
     di loadResource → goHome GUGUS sebelum daftar resource home dibangun (n/storyRes/
     RES.loadGroup tidak pernah dijalankan) → game tergantung di layar loading.
     FIX (server-side, bentuk = fakta parser firstLoginSetMyTeam: peta
     {tipe: {_team:[{_heroId,_position}], _superSkill:[{_id}]}}) — pemain lokal tanpa
     tim tersimpan → _lastTeamInfo = {} → getLastTeamItemsByType(9) = [] → goHome normal. */
  if (!st.lastTeam) st.lastTeam = { _lastTeamInfo: {} };
  u.lastLogin = now;
  var firstEnter = !(u.enterGameCount > 0);
  u.enterGameCount = (u.enterGameCount || 0) + 1;
  try { store.save(u); } catch (e) { }

  var r = { errorCode: 0, newUser: firstEnter || isNew, currency: st.currency };
  for (var k in st) r[k] = st[k];
  r.myTeamServerSocketUrl = 'http://127.0.0.1:' + dung.port;
  r.teamServerHttpUrl = 'http://127.0.0.1:' + dung.port;
  return W.ok(r);
};
