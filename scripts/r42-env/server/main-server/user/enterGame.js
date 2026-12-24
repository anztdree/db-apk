'use strict';
/* user.enterGame — R28: REPRODUKSI 1:1 KONTRAK enterGame SERVER RESMI (production).
   DASAR: CAPTURE NYATA dari server produksi yang masih hidup (ronde-28, instruksi owner
   "nyamar jadi user, ambil config enterGame"): loginGame fromChannel='TanWanH5' LOLOS
   (errorCode 0 — probe r27 salah pakai 'sdk' → errorCode 103 '本服务器只允许特定的渠道来源'),
   alur verbatim klien loginGame → GetServerList → SaveHistory → main-server verify XXTEA
   → enterGame. Respons asli AKUN BARU tercapture UTUH: 21.851 chars · 79 field top-level
   (bukti tersimpan scripts/probe/entergame_real_r28.json + entergame_pretty_r28.json).
   Kebijakan r28 (owner: "SEMPURNA, bukan tambal-gejala, bukan minimalis"):
   - SETIAP field produksi DIKIRIM dengan bentuk persis capture (tipe, nested key, urutan)
     — termasuk yang r27 TIDAK dikirim (userGuild 33 tech, userGuildPub, guide, teamDungeonTask
     8 achievement, userTopBattle, checkin, YouTuberRecruit, userYouTuberRecruit, forbiddenChat,
     heroSkin, teamTraining, headEffect, userBallWar, expedition, retrieve, battleMedal,
     timeTrial, timeTrialNextOpenTime, mergedServers, warInfo:null, serverVersion).
   - NILAI AKUN BARU produksi dipakai verbatim: zeni 10000, permata 131=1000, 134=50,
     9015=1, hero starter 1205 level 3 (UUID instance, _heroId=UUID, _heroDisplayId=1205),
     superSkill 1120561 level 1, kuota harian terisi (arena 5, karin 10, maha 10,
     strongEnemy 6, topBattle 5, bossCpt 3, treasure 3, mineReset 3, guildBoss 2,
     dungeon 1/2/4/5/7/8=2, snake 1, cellGame 1, entrust 1, temple 10, karinFeet 5,
     training 10, expedition 10), checkin aktif hari-1, task 6001 state 1 target 10102.
   - lastTeam._lastTeamInfo = {} PERSIS PRODUKSI (firstLoginSetMyTeam: for-in {} aman;
     getMyTeamByType/getLastTeamItemsByType/getLastTeamSuperByType semua guard ? : void 0 —
     diverbatim main.min.js. Isi 24 slot r27 = bukan perilaku produksi, DIBERHENTIKAN).
   - TIMESTAMP = EPOCH MS (produksi), bukan string ISO (r27 salah tipe).
   - live-data global (summonLog/vipLog/cardLog/broadcastRecord) = [] — data pemain lain
     tidak ada di offline; BENTUK ARRAY dipertahankan.
   - NILAI LINGKUNGAN LOKAL (satu-satunya deviasi dari capture, demi perangkat offline):
     serverId 1 · _oriServerId 1 · _account userId · _channelId channel login ·
     teamServerHttpUrl + myTeamServerSocketUrl → dungeon-server lokal (konsumen klien
     teamServerHttpUrl langsung HTTP getTodayMaps/getTodayRobot — wajib URL hidup lokal).
     serverVersion/serverOpenDate & konstanta versi = nilai produksi verbatim.
   - MIGRASI akun lama (r18-r27) ke bentuk produksi: data pemain DIPERTAHANKAN (level,
     item, task, formasi, nick), field hilang diisi default produksi, bentuk lama (ISO,
     _heroId numerik, _items map) dinormalisasi. Penanda state: __ver=28.
   - checkContract(): setiap enterGame memverifikasi 79 field + bentuk kritis dilog
     'kontrak=79/79' — jaminan ketepatan terlihat owner di log. */
var store = require('../../sdk-server/data/store.js');

/* R29 — LOG enterGame SAMPAI KE DEVICE. Fakta log HP r28: console.log SATU BARIS
   (📤 + ⚠️ kontrak) tidak pernah muncul di log device — pipe mesin Java hanya
   membawa bentuk 2 baris komponen ("IKON [tag]" + pesan), dan baris ini juga
   tidak pernah ditulis ke log.txt. Akibatnya checkContract yang seharusnya
   "terlihat owner di log" ternyata buta. Kini gaya yang sama dengan LOG
   komponen: console.log 2 baris + MEMORI sesi global.MODLOG (r35 — bukan lagi
   append log.txt). Pesan di-blit ke satu baris fisik agar pipe mesin tidak
   memotongnya. */
var P = require('path');
/* r35: log sesi di MEMORI (owner: log tidak pernah disimpan — file log.txt hanya
   ditulis saat tombol Ekspor panel) */
function entlog(line, isWarn) { /* r38 (owner: "ada Main-server yg polosss .. ada yg gak rincii banyak pulaaa") — blok gaya r31 PENUH: ikon di JUDUL + body (persis LOG/LOGE/LOGW WIRE) — tidak ada lagi entri tanpa ikon (chip panel "—") */
  var flat = String(line); /* r40: struktur multi-baris RAPI dipertahankan — dulu diratakan ' | ' (r38) */
  var ic = isWarn ? '⚠️' : '⚔️'; /* ⚔️ = keluarga rpc (spt handler.process); ⚠️ = warn kontrak */
  var title = '[main-server]' + (isWarn ? '[WARN]' : '');
  var out = ic + ' [ main-server ] ' + flat; /* r42: label body — format contoh owner */
  console.log(title + '\n' + out); /* pipe mesin: bentuk 2 baris komponen (ikon di body, r31) */
  try {
    var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000);
    var ts = ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2);
    var g = (global.MODLOG || (global.MODLOG = [])); if (g.length >= 20000) g.shift();
    g.push('[' + ts + '] ' + ic + ' ' + title + '\n' + out + '\n'); /* r38: ikon di judul — gaya r31 pulang, dulu MENTAH tanpa ikon */
    if (isWarn && global.MODSTATS) global.MODSTATS.warn++; /* r38: warn kontrak ikut statistik spt LOGW WIRE */
  } catch (eL) { }
}

/* ===== KONSTANTA PRODUKSI — verbatim capture r28 ===== */
var SERVER_VERSION = 'v2024102918';           /* serverVersion produksi */
var HERO_VERSION = '202010131125';            /* entri hero._version produksi */
var GUILD_TECH_VERSION = '201912101403';      /* userGuild._tech.*.techItems._version */
var VIP_LEVEL_VERSION = '201912301726';       /* user._vipLevelVersion produksi */
var TEAM_TASK_VERSIONS = {                    /* teamDungeonTask._achievement._version verbatim */
  '101': '202603021000',
  '102': '202607241013',
  '103': '202612081155',
  '104': '202605111505',
  '105': '202609291709',
  '106': '202508081025',
  '107': '202510151400',
  '108': '202512261000'
};
var GUILD_TECH_GROUP1 = ['31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41'];
var GUILD_TECH_GROUP2 = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];
var GUILD_TECH_GROUP3 = ['61', '62', '63', '64', '65', '66', '67', '68', '69', '70', '71'];
var DUNGEON_TYPES = ['1', '2', '4', '5', '6', '7', '8'];      /* dungeon._dungeons produksi (tanpa 3) */
var DUNGEON_TIMES_TYPES = ['1', '2', '4', '5', '7', '8'];     /* scheduleInfo._dungeonTimes produksi */
var BASE_ITEM_IDS = [101, 102, 103, 104, 105, 106, 111, 112, 113, 114];
var EXTRA_ITEM_NUMS = { '131': 1000, '134': 50, '9015': 1 };  /* ekonomi akun baru produksi */
var FRESH_BASE_ITEM_NUMS = {                                  /* 10 atribut dasar produksi */
  '101': 0, '102': 10000, '103': 0, '104': 1, '105': 0,
  '106': 0, '111': 0, '112': 0, '113': 0, '114': 0
};
var STARTER_HERO = 1205;
var STARTER_HEAD_IMAGE = 'hero_icon_1205';
var STARTER_SUPER_SKILL = 1120561;
var MAIN_TASK_FIRST = 6001;
var MAIN_TASK_TARGET = 10102;
var PLAYER_LEVEL_ITEM = 104;                                  /* PLAYERLEVELID klien */
var ONLINE_GIFT_DELAY = 300000;                               /* _onlineGift._nextTime produksi = +5 menit */
var KARIN_WINDOW_BACK = 3600000;                              /* jendela karin 40 jam: -1 jam */
var KARIN_WINDOW_AHEAD = 39 * 3600000;                        /* …+39 jam (semantik produksi 40h) */
var TIME_TRIAL_AHEAD = 7 * 86400000;
var TIME_TRIAL_BACK = 7 * 86400000;
var TEAM_DUNGEON_AHEAD = 30 * 86400000;
var BATTLE_MEDAL_CYCLE = 29 * 86400000;

/* ===== UTIL — ES5, gaya server ===== */
function hex(n) {
  var s = '', i, c = '0123456789abcdef';
  for (i = 0; i < n; i++) s += c[Math.floor(Math.random() * 16)];
  return s;
}
function uuid() {
  /* v4 — bentuk identik produksi c489717b-cd41-4125-944c-a9651fecce83 */
  return hex(8) + '-' + hex(4) + '-4' + hex(3) + '-' +
    '89ab'[Math.floor(Math.random() * 4)] + hex(3) + '-' + hex(12);
}
function uuid4prefix(u) { return String(u).slice(0, 4); }
function ms(v) {
  if (typeof v === 'number' && isFinite(v)) return Math.floor(v);
  if (typeof v === 'string') {
    var p = Date.parse(v);
    if (isFinite(p)) return p;
    var n = Number(v);
    if (isFinite(n) && n > 0) return Math.floor(n);
  }
  return Date.now();
}
function token32() {
  var h = '', i, c = '0123456789abcdef';
  for (i = 0; i < 32; i++) h += c[Math.floor(Math.random() * 16)];
  return h;
}
function isUuid(s) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s));
}
function itemsMap(nums) {
  var out = {}, k;
  for (k in nums) out[k] = { _id: parseInt(k, 10), _num: nums[k] };
  return out;
}
function mergeMissing(dst, src) {
  /* isi kunci yang BELUM ada di dst dari src — data pemain tidak ditimpa */
  var k;
  for (k in src) if (dst[k] === undefined) dst[k] = src[k];
  return dst;
}

/* ===== KONTRAK PRODUKSI — urutan field 1:1 capture r28 (79 field) ===== */
var PROD_FIELDS = [
  '_arenaTeam', '_arenaSuper', 'user', 'heros', 'hangup', 'totalProps', 'backpackLevel',
  'imprint', 'weapon', 'summon', 'dungeon', 'equip', 'userGuild', 'userGuildPub',
  'guildLevel', 'guildTreasureMatchRet', 'onlineBulletin', 'giftInfo', 'guide', 'summonLog',
  'vipLog', 'cardLog', 'dragonEquiped', 'scheduleInfo', 'timesInfo', 'serverVersion',
  'lastTeam', 'heroImageVersion', 'superImageVersion', 'karinStartTime', 'karinEndTime',
  'cellgameHaveSetHero', 'newUser', 'training', 'superSkill', 'warInfo', 'userWar',
  'globalWarBuffTag', 'globalWarLastRank', 'globalWarBuff', 'globalWarBuffEndTime',
  'serverId', 'mergedServers', 'headEffect', 'userBallWar', 'ballWarState', 'enableShowQQ',
  'showQQVip', 'showQQ', 'showQQImg1', 'showQQImg2', 'showQQUrl', 'expedition', 'retrieve',
  'battleMedal', 'currency', 'teamTraining', 'heroSkin', 'shopNewHeroes', 'channelSpecial',
  'hideHeroes', 'broadcastRecord', 'teamServerHttpUrl', 'teamDungeonOpenTime',
  'teamDungeonTask', 'teamDungeonSplBcst', 'teamDungeonNormBcst', 'teamDungeonHideInfo',
  'templeLess', 'userTopBattle', 'blacklist', 'forbiddenChat', 'timeTrial',
  'timeTrialNextOpenTime', 'serverOpenDate', 'YouTuberRecruit', 'userYouTuberRecruit',
  'checkin', 'curMainTask'
];
/* PEMERIKSA BENTUK PENUH — setiap nested key bentuk produksi diverifikasi eksplisit.
   Bukan hanya 79 field top-level: tiap sistem dicek kunci-demi-kunci dari capture r28.
   Return daftar jalur yang bermasalah ('system.kunci') — kosong = bentuk produksi penuh. */
function deepCheck(r) {
  var bad = [];
  function ck(obj, key, kind, path) {
    var v = obj ? obj[key] : undefined;
    var p = path ? path + '.' + key : key;
    if (v === undefined || v === null) { bad.push(p + ' ERROR_DATA_NO_FIND'); return; } /* errorDefine.json id=20002 */
    if (kind === 'obj' && (typeof v !== 'object' || v instanceof Array)) bad.push(p + ' ERROR_TYPE');
    if (kind === 'arr' && !(v instanceof Array)) bad.push(p + ' ERROR_TYPE');
    if (kind === 'num' && typeof v !== 'number') bad.push(p + ' ERROR_TYPE');
    if (kind === 'str' && typeof v !== 'string') bad.push(p + ' ERROR_TYPE');
    if (kind === 'bool' && typeof v !== 'boolean') bad.push(p + ' ERROR_TYPE');
    if (kind === 'items' && (!v || typeof v !== 'object' || v instanceof Array)) bad.push(p + ' ERROR_TYPE');
  }
  function ckOpt(obj, key, kind, path) {
    var v = obj ? obj[key] : undefined;
    if (v === undefined || v === null) return;
    ck(obj, key, kind, path);
  }

  /* ── user (17 kunci produksi) ── */
  ck(r, 'user', 'obj');
  if (r.user) {
    var U = r.user;
    ck(U, '_id', 'str', 'user');
    ck(U, '_nickName', 'str', 'user');
    ck(U, '_oldName', 'str', 'user');
    ck(U, '_headImage', 'str', 'user');
    ck(U, '_account', 'str', 'user');
    ck(U, '_channelId', 'str', 'user');
    ck(U, '_pwd', 'str', 'user');
    ck(U, '_privilege', 'num', 'user');
    ck(U, '_attribute', 'obj', 'user');
    if (U._attribute) {
      ck(U._attribute, '_items', 'items', 'user._attribute');
      var ai, akeys = ['101', '102', '103', '104', '105', '106', '111', '112', '113', '114'];
      for (ai = 0; ai < akeys.length; ai++) {
        if (U._attribute._items[akeys[ai]] === undefined) { bad.push('user._attribute._items.' + akeys[ai] + ' ERROR_DATA_NO_FIND'); continue; }
        ck(U._attribute._items[akeys[ai]], '_id', 'num', 'user._attribute._items.' + akeys[ai]);
        ck(U._attribute._items[akeys[ai]], '_num', 'num', 'user._attribute._items.' + akeys[ai]);
      }
    }
    ck(U, '_lastLoginTime', 'num', 'user');
    ck(U, '_offlineTime', 'num', 'user');
    ck(U, '_nickChangeTimes', 'num', 'user');
    ck(U, '_levelChangeTime', 'num', 'user');
    ck(U, '_createTime', 'num', 'user');
    ck(U, '_oriServerId', 'num', 'user');
    ck(U, '_vipLevelVersion', 'str', 'user');
    ck(U, '_os', 'str', 'user');
    ck(U, '_bulletinVersions', 'obj', 'user');
    ck(U, '_oldUserBackTime', 'num', 'user');
  }

  /* ── heros (peta UUID + entri 17 kunci) ── */
  ck(r, 'heros', 'obj');
  if (r.heros) {
    var H = r.heros;
    ck(H, '_id', 'str', 'heros');
    ck(H, '_heros', 'items', 'heros');
    ck(H, '_maxPower', 'num', 'heros');
    ck(H, '_maxPowerChangeTime', 'num', 'heros');
    if (H._heros) {
      var hk, hcount = 0;
      for (hk in H._heros) {
        hcount++;
        var h = H._heros[hk], hp = 'heros._heros[' + hk + ']';
        if (hcount > 3) break; /* entri mewakili — bentuknya sama semua */
        ck(h, '_heroId', 'str', hp);
        ck(h, '_heroDisplayId', 'num', hp);
        ck(h, '_heroBaseAttr', 'obj', hp);
        if (h._heroBaseAttr) {
          ck(h._heroBaseAttr, '_level', 'num', hp + '._heroBaseAttr');
          ck(h._heroBaseAttr, '_evolveLevel', 'num', hp + '._heroBaseAttr');
        }
        ck(h, '_heroStar', 'num', hp);
        ck(h, '_superSkillLevel', 'num', hp);
        ck(h, '_potentialLevel', 'obj', hp);
        ck(h, '_superSkillResetCount', 'num', hp);
        ck(h, '_potentialResetCount', 'num', hp);
        ck(h, '_qigong', 'obj', hp);
        if (h._qigong) ck(h._qigong, '_items', 'items', hp + '._qigong');
        ck(h, '_qigongTmp', 'obj', hp);
        if (h._qigongTmp) ck(h._qigongTmp, '_items', 'items', hp + '._qigongTmp');
        ck(h, '_qigongTmpPower', 'num', hp);
        ck(h, '_qigongStage', 'num', hp);
        ck(h, '_breakInfo', 'obj', hp);
        if (h._breakInfo) {
          ck(h._breakInfo, '_breakLevel', 'num', hp + '._breakInfo');
          ck(h._breakInfo, '_level', 'num', hp + '._breakInfo');
          ck(h._breakInfo, '_attr', 'obj', hp + '._breakInfo');
          if (h._breakInfo._attr) ck(h._breakInfo._attr, '_items', 'items', hp + '._breakInfo._attr');
          ck(h._breakInfo, '_version', 'str', hp + '._breakInfo');
        }
        ck(h, '_totalCost', 'obj', hp);
        if (h._totalCost) {
          var costKeys = ['_wakeUp', '_earring', '_levelUp', '_evolve', '_skill', '_qigong', '_heroBreak'], ci;
          for (ci = 0; ci < costKeys.length; ci++) {
            ck(h._totalCost, costKeys[ci], 'obj', hp + '._totalCost');
            if (h._totalCost[costKeys[ci]]) ck(h._totalCost[costKeys[ci]], '_items', 'items', hp + '._totalCost.' + costKeys[ci]);
          }
        }
        ck(h, '_expeditionMaxLevel', 'num', hp);
        ck(h, '_gemstoneSuitId', 'num', hp);
        ck(h, '_linkTo', 'arr', hp);
        ck(h, '_linkFrom', 'str', hp);
        ck(h, '_resonanceType', 'num', hp);
        ck(h, '_version', 'str', hp);
      }
      if (hcount === 0) bad.push('heros._heros ERROR_DATA_ERROR');
    }
  }

  /* ── hangup (16 kunci produksi) ── */
  ck(r, 'hangup', 'obj');
  if (r.hangup) {
    var HG = r.hangup;
    ck(HG, '_id', 'str', 'hangup');
    ck(HG, '_lastGainTime', 'num', 'hangup');
    ck(HG, '_waitGain', 'obj', 'hangup');
    if (HG._waitGain) ck(HG._waitGain, '_items', 'items', 'hangup._waitGain');
    ck(HG, '_waitRand', 'obj', 'hangup');
    if (HG._waitRand) ck(HG._waitRand, '_items', 'items', 'hangup._waitRand');
    ck(HG, '_actReward', 'obj', 'hangup');
    if (HG._actReward) ck(HG._actReward, '_items', 'items', 'hangup._actReward');
    ck(HG, '_curLess', 'num', 'hangup');
    ck(HG, '_maxPassLesson', 'num', 'hangup');
    ck(HG, '_passLessonTime', 'num', 'hangup');
    ck(HG, '_maxPassChapter', 'num', 'hangup');
    ck(HG, '_lastNormalGainTime', 'num', 'hangup');
    ck(HG, '_lastRandGainTime', 'num', 'hangup');
    ck(HG, '_haveGotChapterReward', 'obj', 'hangup');
    ck(HG, '_firstGain', 'bool', 'hangup');
    ck(HG, '_clickGlobalWarBuffTag', 'str', 'hangup');
    ck(HG, '_buyFund', 'bool', 'hangup');
    ck(HG, '_haveGotFundReward', 'obj', 'hangup');
  }

  /* ── totalProps (10 dasar + 131/134/9015) ── */
  ck(r, 'totalProps', 'obj');
  if (r.totalProps) {
    ck(r.totalProps, '_items', 'items', 'totalProps');
    var ti, tkeys = ['101', '102', '103', '104', '105', '106', '111', '112', '113', '114', '131', '134', '9015'];
    for (ti = 0; ti < tkeys.length; ti++) {
      if (r.totalProps._items[tkeys[ti]] === undefined) { bad.push('totalProps._items.' + tkeys[ti] + ' ERROR_DATA_NO_FIND'); continue; }
      ck(r.totalProps._items[tkeys[ti]], '_id', 'num', 'totalProps._items.' + tkeys[ti]);
      ck(r.totalProps._items[tkeys[ti]], '_num', 'num', 'totalProps._items.' + tkeys[ti]);
    }
  }
  ck(r, 'backpackLevel', 'num');

  /* ── imprint & weapon (_items ARRAY bentuk produksi) ── */
  ck(r, 'imprint', 'obj');
  if (r.imprint) { ck(r.imprint, '_id', 'str', 'imprint'); ck(r.imprint, '_items', 'arr', 'imprint'); }
  ck(r, 'weapon', 'obj');
  if (r.weapon) { ck(r.weapon, '_id', 'str', 'weapon'); ck(r.weapon, '_items', 'arr', 'weapon'); }

  /* ── summon (11 kunci produksi) ── */
  ck(r, 'summon', 'obj');
  if (r.summon) {
    var SM = r.summon;
    ck(SM, '_id', 'str', 'summon');
    ck(SM, '_energy', 'num', 'summon');
    ck(SM, '_haveCommonGuide', 'bool', 'summon');
    ck(SM, '_haveSuperGuide', 'bool', 'summon');
    ck(SM, '_canCommonFreeTime', 'num', 'summon');
    ck(SM, '_canSuperFreeTime', 'num', 'summon');
    ck(SM, '_summonTimes', 'obj', 'summon');
    ck(SM, '_logicInfo', 'obj', 'summon');
    ck(SM, '_firstDiamond10', 'bool', 'summon');
    ck(SM, '_wishList', 'arr', 'summon');
    ck(SM, '_wishVersion', 'num', 'summon');
  }

  /* ── _arenaTeam PETA + _arenaSuper ARRAY (bentuk produksi) ── */
  ck(r, '_arenaTeam', 'items');
  ck(r, '_arenaSuper', 'arr');

  /* ── dungeon (7 tipe produksi 1,2,4,5,6,7,8 × 3 kunci) ── */
  ck(r, 'dungeon', 'obj');
  if (r.dungeon) {
    ck(r.dungeon, '_id', 'str', 'dungeon');
    ck(r.dungeon, '_dungeons', 'items', 'dungeon');
    if (r.dungeon._dungeons) {
      var di, dkeys = ['1', '2', '4', '5', '6', '7', '8'];
      for (di = 0; di < dkeys.length; di++) {
        var dd = r.dungeon._dungeons[dkeys[di]];
        if (dd === undefined) { bad.push('dungeon._dungeons.' + dkeys[di] + ' ERROR_DATA_NO_FIND'); continue; }
        ck(dd, '_type', 'num', 'dungeon._dungeons.' + dkeys[di]);
        ck(dd, '_lastLevel', 'num', 'dungeon._dungeons.' + dkeys[di]);
        ck(dd, '_curMaxLevel', 'num', 'dungeon._dungeons.' + dkeys[di]);
      }
    }
  }

  /* ── equip ── */
  ck(r, 'equip', 'obj');
  if (r.equip) { ck(r.equip, '_suits', 'items', 'equip'); ck(r.equip, '_id', 'str', 'equip'); }

  /* ── userGuild (satanGift + 3 grup tech × 11 item × 3 kunci) ── */
  ck(r, 'userGuild', 'obj');
  if (r.userGuild) {
    var G = r.userGuild;
    ck(G, '_id', 'str', 'userGuild');
    ck(G, '_satanGift', 'obj', 'userGuild');
    if (G._satanGift) {
      ck(G._satanGift, '_exp', 'num', 'userGuild._satanGift');
      ck(G._satanGift, '_level', 'num', 'userGuild._satanGift');
      ck(G._satanGift, '_canRewardTime', 'obj', 'userGuild._satanGift');
    }
    ck(G, '_tech', 'obj', 'userGuild');
    if (G._tech) {
      var gkeys = ['1', '2', '3'], gid = 0, glists = [GUILD_TECH_GROUP1, GUILD_TECH_GROUP2, GUILD_TECH_GROUP3];
      for (gid = 0; gid < gkeys.length; gid++) {
        var gk = gkeys[gid], grp = G._tech[gk];
        if (grp === undefined) { bad.push('userGuild._tech.' + gk + ' ERROR_DATA_NO_FIND'); continue; }
        ck(grp, '_firstRest', 'bool', 'userGuild._tech.' + gk);
        ck(grp, '_totalCost', 'obj', 'userGuild._tech.' + gk);
        if (grp._totalCost) ck(grp._totalCost, '_items', 'items', 'userGuild._tech.' + gk + '._totalCost');
        ck(grp, '_totalLevel', 'num', 'userGuild._tech.' + gk);
        ck(grp, 'techItems', 'items', 'userGuild._tech.' + gk);
        if (grp.techItems) {
          var gi2, ids = glists[gid];
          for (gi2 = 0; gi2 < ids.length; gi2++) {
            var it = grp.techItems[ids[gi2]];
            if (it === undefined) { bad.push('userGuild._tech.' + gk + '.techItems.' + ids[gi2] + ' ERROR_DATA_NO_FIND'); continue; }
            ck(it, '_level', 'num', 'userGuild._tech.' + gk + '.techItems.' + ids[gi2]);
            ck(it, '_attrs', 'obj', 'userGuild._tech.' + gk + '.techItems.' + ids[gi2]);
            if (it._attrs) ck(it._attrs, '_items', 'items', 'userGuild._tech.' + gk + '.techItems.' + ids[gi2] + '._attrs');
            ck(it, '_version', 'str', 'userGuild._tech.' + gk + '.techItems.' + ids[gi2]);
          }
        }
      }
    }
  }

  /* ── userGuildPub (8 kunci produksi) ── */
  ck(r, 'userGuildPub', 'obj');
  if (r.userGuildPub) {
    var GP = r.userGuildPub;
    ck(GP, '_id', 'str', 'userGuildPub');
    ck(GP, '_guildId', 'str', 'userGuildPub');
    ck(GP, '_haveReadBulletin', 'bool', 'userGuildPub');
    ck(GP, '_requestedGuild', 'arr', 'userGuildPub');
    ck(GP, '_canJoinGuildTime', 'num', 'userGuildPub');
    ck(GP, '_createGuildCD', 'bool', 'userGuildPub');
    ck(GP, '_ballWarJoin', 'bool', 'userGuildPub');
    ck(GP, '_lastRefreshTime', 'num', 'userGuildPub');
  }
  ck(r, 'guildLevel', 'num');
  ck(r, 'guildTreasureMatchRet', 'num');
  ck(r, 'onlineBulletin', 'arr');

  /* ── giftInfo (11 kunci + nested 2+2) ── */
  ck(r, 'giftInfo', 'obj');
  if (r.giftInfo) {
    var GF = r.giftInfo;
    ck(GF, '_id', 'str', 'giftInfo');
    ck(GF, '_isBuyFund', 'bool', 'giftInfo');
    ck(GF, '_levelGiftCount', 'obj', 'giftInfo');
    ck(GF, '_fundGiftCount', 'obj', 'giftInfo');
    ck(GF, '_fristRecharge', 'obj', 'giftInfo');
    if (GF._fristRecharge) {
      ck(GF._fristRecharge, '_canGetReward', 'bool', 'giftInfo._fristRecharge');
      ck(GF._fristRecharge, '_haveGotReward', 'bool', 'giftInfo._fristRecharge');
    }
    ck(GF, '_haveGotVipRewrd', 'obj', 'giftInfo');
    ck(GF, '_buyVipGiftCount', 'obj', 'giftInfo');
    ck(GF, '_onlineGift', 'obj', 'giftInfo');
    if (GF._onlineGift) {
      ck(GF._onlineGift, '_curId', 'num', 'giftInfo._onlineGift');
      ck(GF._onlineGift, '_nextTime', 'num', 'giftInfo._onlineGift');
    }
    ck(GF, '_gotChannelWeeklyRewardTag', 'str', 'giftInfo');
    ck(GF, '_clickHonghuUrlTime', 'num', 'giftInfo');
    ck(GF, '_gotBSAddToHomeReward', 'bool', 'giftInfo');
  }

  /* ── guide ── */
  ck(r, 'guide', 'obj');
  if (r.guide) { ck(r.guide, '_id', 'str', 'guide'); ck(r.guide, '_steps', 'items', 'guide'); }

  /* ── log live-data global: bentuk array (offline = []) ── */
  ck(r, 'summonLog', 'arr');
  ck(r, 'vipLog', 'arr');
  ck(r, 'cardLog', 'arr');
  ck(r, 'dragonEquiped', 'obj');

  /* ── scheduleInfo (49 kunci produksi + peta dungeon 6 tipe) ── */
  ck(r, 'scheduleInfo', 'obj');
  if (r.scheduleInfo) {
    var SI = r.scheduleInfo;
    ck(SI, '_id', 'str', 'scheduleInfo');
    ck(SI, '_refreshTime', 'num', 'scheduleInfo');
    ck(SI, '_templeBuyCount', 'num', 'scheduleInfo');
    ck(SI, '_marketDiamondRefreshCount', 'num', 'scheduleInfo');
    ck(SI, '_vipMarketDiamondRefreshCount', 'num', 'scheduleInfo');
    ck(SI, '_arenaAttackTimes', 'num', 'scheduleInfo');
    ck(SI, '_arenaBuyTimesCount', 'num', 'scheduleInfo');
    ck(SI, '_arenaHaveJoinToday', 'bool', 'scheduleInfo');
    ck(SI, '_snakeResetTimes', 'num', 'scheduleInfo');
    ck(SI, '_snakeSweepCount', 'num', 'scheduleInfo');
    ck(SI, '_cellGameHaveGotReward', 'bool', 'scheduleInfo');
    ck(SI, '_cellGameHaveTimes', 'num', 'scheduleInfo');
    ck(SI, '_strongEnemyTimes', 'num', 'scheduleInfo');
    ck(SI, '_strongEnemyBuyCount', 'num', 'scheduleInfo');
    ck(SI, '_monthCardHaveGotReward', 'obj', 'scheduleInfo');
    ck(SI, '_dungeonTimes', 'items', 'scheduleInfo');
    ck(SI, '_dungeonBuyTimesCount', 'items', 'scheduleInfo');
    if (SI._dungeonTimes) {
      var sd1, dtkeys = ['1', '2', '4', '5', '7', '8'];
      for (sd1 = 0; sd1 < dtkeys.length; sd1++)
        if (SI._dungeonTimes[dtkeys[sd1]] === undefined)
          bad.push('scheduleInfo._dungeonTimes.' + dtkeys[sd1] + ' ERROR_DATA_NO_FIND');
    }
    if (SI._dungeonBuyTimesCount) {
      var sd2;
      for (sd2 = 0; sd2 < dtkeys.length; sd2++)
        if (SI._dungeonBuyTimesCount[dtkeys[sd2]] === undefined)
          bad.push('scheduleInfo._dungeonBuyTimesCount.' + dtkeys[sd2] + ' ERROR_DATA_NO_FIND');
    }
    ck(SI, '_karinBattleTimes', 'num', 'scheduleInfo');
    ck(SI, '_karinBuyBattleTimesCount', 'num', 'scheduleInfo');
    ck(SI, '_karinBuyFeetCount', 'num', 'scheduleInfo');
    ck(SI, '_goldBuyCount', 'num', 'scheduleInfo');
    ck(SI, '_entrustResetTimes', 'num', 'scheduleInfo');
    ck(SI, '_likeRank', 'obj', 'scheduleInfo');
    ck(SI, '_giveHearts', 'arr', 'scheduleInfo');
    ck(SI, '_getHearts', 'arr', 'scheduleInfo');
    ck(SI, '_mahaAttackTimes', 'num', 'scheduleInfo');
    ck(SI, '_mahaBuyTimesCount', 'num', 'scheduleInfo');
    ck(SI, '_mineResetTimes', 'num', 'scheduleInfo');
    ck(SI, '_mineBuyResetTimesCount', 'num', 'scheduleInfo');
    ck(SI, '_mineBuyStepCount', 'num', 'scheduleInfo');
    ck(SI, '_guildBossTimes', 'num', 'scheduleInfo');
    ck(SI, '_guildBossTimesBuyCount', 'num', 'scheduleInfo');
    ck(SI, '_treasureTimes', 'num', 'scheduleInfo');
    ck(SI, '_guildCheckInType', 'num', 'scheduleInfo');
    ck(SI, '_dragonExchangeSSPoolId', 'num', 'scheduleInfo');
    ck(SI, '_dragonExchangeSSSPoolId', 'num', 'scheduleInfo');
    ck(SI, '_clickTimeGift', 'bool', 'scheduleInfo');
    ck(SI, '_trainingBuyCount', 'num', 'scheduleInfo');
    ck(SI, '_commentedHeroes', 'obj', 'scheduleInfo');
    ck(SI, '_bossCptTimes', 'num', 'scheduleInfo');
    ck(SI, '_bossCptBuyCount', 'num', 'scheduleInfo');
    ck(SI, '_ballWarBuyCount', 'num', 'scheduleInfo');
    ck(SI, '_expeditionEvents', 'obj', 'scheduleInfo');
    ck(SI, '_expeditionSpeedUpCost', 'num', 'scheduleInfo');
    ck(SI, '_clickExpedition', 'bool', 'scheduleInfo');
    ck(SI, '_mergeBossBuyCount', 'num', 'scheduleInfo');
    ck(SI, '_templeDailyReward', 'bool', 'scheduleInfo');
    ck(SI, '_templeYesterdayLess', 'num', 'scheduleInfo');
    ck(SI, '_teamDugeonUsedRobots', 'arr', 'scheduleInfo');
    ck(SI, '_topBattleTimes', 'num', 'scheduleInfo');
    ck(SI, '_topBattleBuyCount', 'num', 'scheduleInfo');
    ck(SI, '_timeTrialBuyTimesCount', 'num', 'scheduleInfo');
    ck(SI, '_keyItemCount', 'obj', 'scheduleInfo');
    ck(SI, '_gravityTrialBuyTimesCount', 'num', 'scheduleInfo');
  }

  /* ── timesInfo (12 kunci produksi) ── */
  ck(r, 'timesInfo', 'obj');
  if (r.timesInfo) {
    var TI = r.timesInfo;
    ck(TI, 'templeTimes', 'num', 'timesInfo');
    ck(TI, 'templeTimesRecover', 'num', 'timesInfo');
    ck(TI, 'mineSteps', 'num', 'timesInfo');
    ck(TI, 'mineStepsRecover', 'num', 'timesInfo');
    ck(TI, 'karinFeet', 'num', 'timesInfo');
    ck(TI, 'karinFeetRecover', 'num', 'timesInfo');
    ck(TI, 'mahaTimes', 'num', 'timesInfo');
    ck(TI, 'mahaTimesRecover', 'num', 'timesInfo');
    ck(TI, 'marketRefreshTimes', 'num', 'timesInfo');
    ck(TI, 'marketRefreshTimesRecover', 'num', 'timesInfo');
    ck(TI, 'vipMarketRefreshTimes', 'num', 'timesInfo');
    ck(TI, 'vipMarketRefreshTimesRecover', 'num', 'timesInfo');
  }

  /* ── serverVersion, lastTeam, imageVersion, jendela karin ── */
  ck(r, 'serverVersion', 'str');
  ck(r, 'lastTeam', 'obj');
  if (r.lastTeam) {
    ck(r.lastTeam, '_id', 'str', 'lastTeam');
    ck(r.lastTeam, '_lastTeamInfo', 'items', 'lastTeam');
  }
  ck(r, 'heroImageVersion', 'num');
  ck(r, 'superImageVersion', 'num');
  ck(r, 'karinStartTime', 'num');
  ck(r, 'karinEndTime', 'num');
  if (typeof r.karinStartTime === 'number' && typeof r.karinEndTime === 'number' && r.karinEndTime <= r.karinStartTime)
    bad.push('karinStartTime ERROR_STATE_ERROR');
  ck(r, 'cellgameHaveSetHero', 'bool');
  ck(r, 'newUser', 'bool');

  /* ── training (8 kunci produksi) ── */
  ck(r, 'training', 'obj');
  if (r.training) {
    var TR = r.training;
    ck(TR, '_id', 'str', 'training');
    ck(TR, '_type', 'num', 'training');
    ck(TR, '_cfgId', 'num', 'training');
    ck(TR, '_questionId', 'num', 'training');
    ck(TR, '_enemyId', 'num', 'training');
    ck(TR, '_enemyHp', 'obj', 'training');
    ck(TR, '_times', 'num', 'training');
    ck(TR, '_timesStartRecover', 'num', 'training');
  }

  /* ── superSkill (skill starter 1120561 bentuk produksi) ── */
  ck(r, 'superSkill', 'obj');
  if (r.superSkill) {
    ck(r.superSkill, '_id', 'str', 'superSkill');
    ck(r.superSkill, '_skills', 'items', 'superSkill');
    if (r.superSkill._skills) {
      var sk1 = r.superSkill._skills[String(STARTER_SUPER_SKILL)];
      if (sk1 === undefined) bad.push('superSkill._skills.' + STARTER_SUPER_SKILL + ' ERROR_DATA_NO_FIND');
      else {
        ck(sk1, '_skillId', 'num', 'superSkill._skills[' + STARTER_SUPER_SKILL + ']');
        ck(sk1, '_level', 'num', 'superSkill._skills[' + STARTER_SUPER_SKILL + ']');
        ck(sk1, '_needEvolve', 'bool', 'superSkill._skills[' + STARTER_SUPER_SKILL + ']');
        ck(sk1, '_totalCost', 'obj', 'superSkill._skills[' + STARTER_SUPER_SKILL + ']');
        if (sk1._totalCost) ck(sk1._totalCost, '_items', 'items', 'superSkill._skills[' + STARTER_SUPER_SKILL + ']._totalCost');
      }
    }
  }

  /* ── warInfo: null eksplisit produksi + userWar 9 kunci ── */
  if (r.warInfo !== null) bad.push('warInfo ERROR_TYPE');
  ck(r, 'userWar', 'obj');
  if (r.userWar) {
    var UW = r.userWar;
    ck(UW, '_id', 'str', 'userWar');
    ck(UW, '_session', 'num', 'userWar');
    ck(UW, '_worldId', 'num', 'userWar');
    ck(UW, '_areaId', 'num', 'userWar');
    ck(UW, '_auditionWinCount', 'num', 'userWar');
    ck(UW, '_gotAuditionReward', 'obj', 'userWar');
    ck(UW, '_bet', 'obj', 'userWar');
    ck(UW, '_liked', 'bool', 'userWar');
    ck(UW, '_championCount', 'num', 'userWar');
  }

  /* ── globalWar + serverId + mergedServers ── */
  ck(r, 'globalWarBuffTag', 'str');
  ck(r, 'globalWarLastRank', 'obj');
  ck(r, 'globalWarBuff', 'num');
  ck(r, 'globalWarBuffEndTime', 'num');
  ck(r, 'serverId', 'num');
  ck(r, 'mergedServers', 'arr');

  /* ── headEffect + userBallWar + ballWarState ── */
  ck(r, 'headEffect', 'obj');
  if (r.headEffect) {
    var HE = r.headEffect;
    ck(HE, '_id', 'str', 'headEffect');
    ck(HE, '_curBox', 'num', 'headEffect');
    ck(HE, '_curEffect', 'num', 'headEffect');
    ck(HE, '_effects', 'arr', 'headEffect');
  }
  ck(r, 'userBallWar', 'obj');
  if (r.userBallWar) {
    var UB = r.userBallWar;
    ck(UB, '_id', 'str', 'userBallWar');
    ck(UB, '_times', 'num', 'userBallWar');
    ck(UB, '_timesStartRecover', 'num', 'userBallWar');
    ck(UB, '_fieldId', 'str', 'userBallWar');
    ck(UB, '_readRecordTime', 'num', 'userBallWar');
    ck(UB, '_nextCanFightTime', 'num', 'userBallWar');
  }
  ck(r, 'ballWarState', 'num');

  /* ── saluran QQ (6 field bentuk produksi) ── */
  ck(r, 'enableShowQQ', 'bool');
  ck(r, 'showQQVip', 'num');
  ck(r, 'showQQ', 'num');
  ck(r, 'showQQImg1', 'str');
  ck(r, 'showQQImg2', 'str');
  ck(r, 'showQQUrl', 'str');

  /* ── expedition (7 kunci + passLesson 3 tipe) ── */
  ck(r, 'expedition', 'obj');
  if (r.expedition) {
    var EX = r.expedition;
    ck(EX, '_id', 'str', 'expedition');
    ck(EX, '_passLesson', 'items', 'expedition');
    if (EX._passLesson) {
      var ep1, epkeys = ['1', '2', '3'];
      for (ep1 = 0; ep1 < epkeys.length; ep1++)
        if (EX._passLesson[epkeys[ep1]] === undefined)
          bad.push('expedition._passLesson.' + epkeys[ep1] + ' ERROR_DATA_NO_FIND');
    }
    ck(EX, '_machines', 'obj', 'expedition');
    ck(EX, '_collection', 'arr', 'expedition');
    ck(EX, '_teams', 'obj', 'expedition');
    ck(EX, '_times', 'num', 'expedition');
    ck(EX, '_timesStartRecover', 'num', 'expedition');
  }

  /* ── retrieve (7 kunci produksi) ── */
  ck(r, 'retrieve', 'obj');
  if (r.retrieve) {
    var RT = r.retrieve;
    ck(RT, '_id', 'str', 'retrieve');
    ck(RT, '_finishDungeons', 'obj', 'retrieve');
    ck(RT, '_calHangupTime', 'num', 'retrieve');
    ck(RT, '_retrieveHangupReward', 'obj', 'retrieve');
    if (RT._retrieveHangupReward) ck(RT._retrieveHangupReward, '_items', 'items', 'retrieve._retrieveHangupReward');
    ck(RT, '_retrieveHangupTime', 'num', 'retrieve');
    ck(RT, '_retrieveDungeons', 'obj', 'retrieve');
    ck(RT, '_finishTime', 'num', 'retrieve');
  }

  /* ── battleMedal (11 kunci produksi) ── */
  ck(r, 'battleMedal', 'obj');
  if (r.battleMedal) {
    var BM = r.battleMedal;
    ck(BM, '_id', 'str', 'battleMedal');
    ck(BM, '_battleMedalId', 'str', 'battleMedal');
    ck(BM, '_cycle', 'num', 'battleMedal');
    ck(BM, '_nextRefreshTime', 'num', 'battleMedal');
    ck(BM, '_level', 'num', 'battleMedal');
    ck(BM, '_curExp', 'num', 'battleMedal');
    ck(BM, '_openSuper', 'bool', 'battleMedal');
    ck(BM, '_task', 'obj', 'battleMedal');
    ck(BM, '_levelReward', 'obj', 'battleMedal');
    ck(BM, '_shopBuyTimes', 'obj', 'battleMedal');
    ck(BM, '_buyLevelCount', 'num', 'battleMedal');
  }
  ck(r, 'currency', 'str');

  /* ── teamTraining + heroSkin ── */
  ck(r, 'teamTraining', 'obj');
  if (r.teamTraining) {
    ck(r.teamTraining, '_id', 'str', 'teamTraining');
    ck(r.teamTraining, '_levels', 'items', 'teamTraining');
    ck(r.teamTraining, '_unlock', 'bool', 'teamTraining');
    ck(r.teamTraining, '_version', 'str', 'teamTraining');
  }
  ck(r, 'heroSkin', 'obj');
  if (r.heroSkin) {
    ck(r.heroSkin, '_id', 'str', 'heroSkin');
    ck(r.heroSkin, '_skins', 'items', 'heroSkin');
    ck(r.heroSkin, '_curSkin', 'items', 'heroSkin');
  }
  ck(r, 'shopNewHeroes', 'obj');

  /* ── channelSpecial (14 kunci produksi) ── */
  ck(r, 'channelSpecial', 'obj');
  if (r.channelSpecial) {
    var CS = r.channelSpecial;
    ck(CS, '_id', 'str', 'channelSpecial');
    ck(CS, '_show', 'bool', 'channelSpecial');
    ck(CS, '_icon', 'str', 'channelSpecial');
    ck(CS, '_bg', 'str', 'channelSpecial');
    ck(CS, '_btn1Url', 'str', 'channelSpecial');
    ck(CS, '_btn2Url', 'str', 'channelSpecial');
    ck(CS, '_vip', 'num', 'channelSpecial');
    ck(CS, '_hideHeroes', 'arr', 'channelSpecial');
    ck(CS, '_weeklyReward', 'obj', 'channelSpecial');
    if (CS._weeklyReward) ck(CS._weeklyReward, '_items', 'items', 'channelSpecial._weeklyReward');
    ck(CS, '_weeklyRewardTag', 'str', 'channelSpecial');
    ck(CS, '_honghuUrl', 'str', 'channelSpecial');
    ck(CS, '_honghuUrlStartTime', 'num', 'channelSpecial');
    ck(CS, '_honghuUrlEndTime', 'num', 'channelSpecial');
    ck(CS, '_bsAddToHomeIcon', 'str', 'channelSpecial');
    ck(CS, '_bsAddToHomeReward', 'obj', 'channelSpecial');
    if (CS._bsAddToHomeReward) ck(CS._bsAddToHomeReward, '_items', 'items', 'channelSpecial._bsAddToHomeReward');
  }
  ck(r, 'hideHeroes', 'arr');
  ck(r, 'broadcastRecord', 'arr');
  ck(r, 'teamServerHttpUrl', 'str');
  if (typeof r.teamServerHttpUrl === 'string' && r.teamServerHttpUrl.indexOf('127.0.0.1') < 0 && r.teamServerHttpUrl.indexOf('localhost') < 0)
    bad.push('teamServerHttpUrl ERROR_INVALID');
  ck(r, 'teamDungeonOpenTime', 'num');
  if (typeof r.teamDungeonOpenTime === 'number' && r.teamDungeonOpenTime <= Date.now())
    bad.push('teamDungeonOpenTime ERROR_STATE_ERROR');

  /* ── teamDungeonTask (8 achievement × 3 kunci + 3 kunci root) ── */
  ck(r, 'teamDungeonTask', 'obj');
  if (r.teamDungeonTask) {
    var TT = r.teamDungeonTask;
    ck(TT, '_achievement', 'items', 'teamDungeonTask');
    if (TT._achievement) {
      var ta1, takeys = ['101', '102', '103', '104', '105', '106', '107', '108'];
      for (ta1 = 0; ta1 < takeys.length; ta1++) {
        var ach = TT._achievement[takeys[ta1]];
        if (ach === undefined) { bad.push('teamDungeonTask._achievement.' + takeys[ta1] + ' (tidak ada)'); continue; }
        ck(ach, '_version', 'str', 'teamDungeonTask._achievement.' + takeys[ta1]);
        ck(ach, '_tasks', 'obj', 'teamDungeonTask._achievement.' + takeys[ta1]);
        ck(ach, '_type', 'num', 'teamDungeonTask._achievement.' + takeys[ta1]);
      }
    }
    ck(TT, '_dailyRefreshTime', 'num', 'teamDungeonTask');
    ck(TT, '_daily', 'obj', 'teamDungeonTask');
    ck(TT, '_id', 'str', 'teamDungeonTask');
  }

  /* ── teamDungeon broadcast + hideInfo + templeLess ── */
  ck(r, 'teamDungeonSplBcst', 'obj');
  ck(r, 'teamDungeonNormBcst', 'obj');
  ck(r, 'teamDungeonHideInfo', 'obj');
  ck(r, 'templeLess', 'num');

  /* ── userTopBattle (12 kunci produksi) ── */
  ck(r, 'userTopBattle', 'obj');
  if (r.userTopBattle) {
    var TB = r.userTopBattle;
    ck(TB, '_id', 'str', 'userTopBattle');
    ck(TB, '_teams', 'obj', 'userTopBattle');
    ck(TB, '_teamTag', 'str', 'userTopBattle');
    ck(TB, '_nextSetTeamTime', 'num', 'userTopBattle');
    ck(TB, '_lastPoint', 'num', 'userTopBattle');
    ck(TB, '_history', 'arr', 'userTopBattle');
    ck(TB, '_records', 'arr', 'userTopBattle');
    ck(TB, '_areaId', 'num', 'userTopBattle');
    ck(TB, '_season', 'num', 'userTopBattle');
    ck(TB, '_bet', 'obj', 'userTopBattle');
    ck(TB, '_liked', 'bool', 'userTopBattle');
    ck(TB, '_gotRankReward', 'arr', 'userTopBattle');
  }
  ck(r, 'blacklist', 'arr');

  /* ── forbiddenChat ── */
  ck(r, 'forbiddenChat', 'obj');
  if (r.forbiddenChat) {
    ck(r.forbiddenChat, 'users', 'arr', 'forbiddenChat');
    ck(r.forbiddenChat, 'finishTime', 'obj', 'forbiddenChat');
  }

  /* ── timeTrial (8 kunci + NextOpenTime) ── */
  ck(r, 'timeTrial', 'obj');
  if (r.timeTrial) {
    var TM = r.timeTrial;
    ck(TM, '_id', 'str', 'timeTrial');
    ck(TM, '_levelStars', 'obj', 'timeTrial');
    ck(TM, '_gotStarReward', 'obj', 'timeTrial');
    ck(TM, '_totalStars', 'num', 'timeTrial');
    ck(TM, '_totalStarChangeTime', 'num', 'timeTrial');
    ck(TM, '_haveTimes', 'num', 'timeTrial');
    ck(TM, '_timesStartRecover', 'num', 'timeTrial');
    ck(TM, '_startTime', 'num', 'timeTrial');
  }
  ck(r, 'timeTrialNextOpenTime', 'num');
  if (typeof r.timeTrialNextOpenTime === 'number' && r.timeTrialNextOpenTime <= Date.now())
    bad.push('timeTrialNextOpenTime ERROR_STATE_ERROR');
  ck(r, 'serverOpenDate', 'num');

  /* ── YouTuberRecruit (8 kunci) + userYouTuberRecruit (6 kunci) ── */
  ck(r, 'YouTuberRecruit', 'obj');
  if (r.YouTuberRecruit) {
    var YR = r.YouTuberRecruit;
    ck(YR, '_id', 'str', 'YouTuberRecruit');
    ck(YR, '_image', 'str', 'YouTuberRecruit');
    ck(YR, '_content', 'str', 'YouTuberRecruit');
    ck(YR, '_reward', 'obj', 'YouTuberRecruit');
    if (YR._reward) ck(YR._reward, '_items', 'items', 'YouTuberRecruit._reward');
    ck(YR, '_mailAddr', 'str', 'YouTuberRecruit');
    ck(YR, '_jumpLink', 'arr', 'YouTuberRecruit');
    ck(YR, '_nextRefreshTime', 'num', 'YouTuberRecruit');
    ck(YR, '_hidden', 'bool', 'YouTuberRecruit');
  }
  ck(r, 'userYouTuberRecruit', 'obj');
  if (r.userYouTuberRecruit) {
    var UY = r.userYouTuberRecruit;
    ck(UY, '_id', 'str', 'userYouTuberRecruit');
    ck(UY, '_hasJoin', 'bool', 'userYouTuberRecruit');
    ck(UY, '_gotReward', 'bool', 'userYouTuberRecruit');
    ck(UY, '_nextRefreshTime', 'num', 'userYouTuberRecruit');
    ck(UY, '_mailAddr', 'str', 'userYouTuberRecruit');
    ck(UY, '_joinTime', 'num', 'userYouTuberRecruit');
  }

  /* ── checkin (5 kunci produksi) ── */
  ck(r, 'checkin', 'obj');
  if (r.checkin) {
    var CH = r.checkin;
    ck(CH, '_id', 'str', 'checkin');
    ck(CH, '_activeItem', 'arr', 'checkin');
    ck(CH, '_curCycle', 'num', 'checkin');
    ck(CH, '_maxActiveDay', 'num', 'checkin');
    ck(CH, '_lastActiveDate', 'num', 'checkin');
  }

  /* ── curMainTask (entri 4 kunci: _id/_curCount/_targetCount/_state) ── */
  ck(r, 'curMainTask', 'items');
  if (r.curMainTask) {
    var cm1 = r.curMainTask[String(MAIN_TASK_FIRST)];
    if (cm1 === undefined) bad.push('curMainTask.' + MAIN_TASK_FIRST + ' ERROR_DATA_NO_FIND');
    else {
      ck(cm1, '_id', 'num', 'curMainTask.' + MAIN_TASK_FIRST);
      ck(cm1, '_curCount', 'num', 'curMainTask.' + MAIN_TASK_FIRST);
      ck(cm1, '_targetCount', 'num', 'curMainTask.' + MAIN_TASK_FIRST);
      ck(cm1, '_state', 'num', 'curMainTask.' + MAIN_TASK_FIRST);
    }
  }

  /* ── URL team lokal (wajib hidup untuk TeamworkManager) ── */
  ck(r, 'myTeamServerSocketUrl', 'str');
  if (typeof r.myTeamServerSocketUrl === 'string' && r.myTeamServerSocketUrl.indexOf('127.0.0.1') < 0 && r.myTeamServerSocketUrl.indexOf('localhost') < 0)
    bad.push('myTeamServerSocketUrl ERROR_INVALID');

  return bad;
}

/* ===== PETA KONSUMEN KLIEN — dipetakan dari main.min.js (diagnostik log):
   bila bentuk sebuah field salah, log menyebut sistem klien yang membacanya. ===== */
var CONSUMER_OF = {
  '_arenaTeam': 'AltarInfoManger.setArenaTeamInfo',
  '_arenaSuper': 'AltarInfoManger.setArenaSuperInfo',
  'user': 'setUserInfo / UserDataParser.saveUserData',
  'heros': 'HerosManager.readByData + SetHeroDataToModel',
  'hangup': 'setOnHook (TowerDataManager)',
  'totalProps': 'setBackpack → totalProps._items',
  'backpackLevel': 'setBackpack → bagPlus.json kunci',
  'imprint': 'setSign → imprint._items',
  'weapon': 'EquipInfoManager.readByData → weapon._items',
  'summon': 'setSummon (SummonSingleton)',
  'dungeon': 'CounterpartSingleton.setCounterPart → dungeon._dungeons',
  'equip': 'EquipInfoManager.readByData → equip._suits',
  'userGuild': 'setTeamTechnology → userGuild._tech (33 tech item)',
  'userGuildPub': 'GuildPubInfoManager.readByData',
  'guildLevel': 'setTeamTechnology → guildLevel',
  'guildTreasureMatchRet': 'setTeamTechnology → guildTreasureMatchRet',
  'onlineBulletin': 'OnlineBulletinManager',
  'giftInfo': 'WelfareInfoManager (giftInfo — SEMUA field tanpa guard)',
  'guide': 'GuideManager.readByData → guide._steps',
  'summonLog': 'setSummomLogList → summonLog',
  'vipLog': 'setVipLogList → vipLog (for-in)',
  'cardLog': 'setMonthCardLogList → cardLog (for-in)',
  'dragonEquiped': 'initDragonBallEquip (for-in)',
  'scheduleInfo': 'AllRefreshCount.initData (verbatim PENUH)',
  'timesInfo': 'TimesInfoSingleton.initData (4 market + temple/maha/mine/karin)',
  'serverVersion': 'UserInfoSingleton.serverVersion',
  'lastTeam': 'UserInfoSingleton.firstLoginSetMyTeam(e.lastTeam._lastTeamInfo)',
  'heroImageVersion': 'UserInfoSingleton.heroImageVersion',
  'superImageVersion': 'UserInfoSingleton.superImageVersion',
  'karinStartTime': 'TowerDataManager.setKarinTime',
  'karinEndTime': 'TowerDataManager.setKarinTime',
  'cellgameHaveSetHero': 'CellGameManager',
  'newUser': 'alur CreateRole (report SDK + first-login client)',
  'training': 'TrainingManager.readByData',
  'superSkill': 'initSuperSkill → superSkill._skills',
  'warInfo': 'WarManager (produksi eksplisit null)',
  'userWar': 'WarManager.readByData',
  'globalWarBuffTag': 'setOnHook tambahan (assignment)',
  'globalWarLastRank': 'setOnHook tambahan (assignment)',
  'globalWarBuff': 'setOnHook tambahan (assignment)',
  'globalWarBuffEndTime': 'setOnHook tambahan (assignment)',
  'serverId': 'setServerId (e.serverId &&)',
  'mergedServers': 'UserInfoSingleton.mergedServers',
  'headEffect': 'HeadEffectManager.readByData',
  'userBallWar': 'BallWarManager.readByData',
  'ballWarState': 'BallWarManager.state',
  'enableShowQQ': 'saluran BS/EN (QQ mati)',
  'showQQVip': 'saluran BS/EN (QQ mati)',
  'showQQ': 'saluran BS/EN (QQ mati)',
  'showQQImg1': 'saluran BS/EN (QQ mati)',
  'showQQImg2': 'saluran BS/EN (QQ mati)',
  'showQQUrl': 'saluran BS/EN (QQ mati)',
  'expedition': 'ExpeditionManager.readByData',
  'retrieve': 'RetrieveManager.readByData',
  'battleMedal': 'BattleMedalManager.readByData',
  'currency': 'UserInfoSingleton.currency',
  'teamTraining': 'setTeamTraining → teamTraining',
  'heroSkin': 'HeroSkinManager.readByData',
  'shopNewHeroes': 'shopNewHero (e.shopNewHeroes &&)',
  'channelSpecial': 'WelfareInfoManager.channelSpecial (TANPA guard — harus objek!)',
  'hideHeroes': 'setHideHeroes (lookup tabel hero per elemen)',
  'broadcastRecord': 'BroadcastManager.readByData (bar siaran global)',
  'teamServerHttpUrl': 'TeamworkManager.teamServerHttpUrl + getTodayMaps/getTodayRobot',
  'teamDungeonOpenTime': 'TeamworkManager.openTime',
  'teamDungeonTask': 'TeamworkManager.task readByData (8 achievement)',
  'teamDungeonSplBcst': 'SetTeamDungeonBroadcast(e,bool) for-in sort',
  'teamDungeonNormBcst': 'SetTeamDungeonBroadcast(e,bool) for-in sort',
  'teamDungeonHideInfo': 'TeamworkManager.hideInfo',
  'templeLess': 'setTempleLess → TempleTrialInfo._lastLess',
  'userTopBattle': 'TopBattleManager.readByData',
  'blacklist': 'setBlacklistPlayerInfo (for-in)',
  'forbiddenChat': 'ChatManager.forbidden readByData',
  'timeTrial': 'TimeTrialManager.readByData',
  'timeTrialNextOpenTime': 'TimeTrialManager.nextOpenTime',
  'serverOpenDate': 'UserInfoSingleton.setServerOpenDate',
  'YouTuberRecruit': 'YouTuberRecruitManager.plan readByData',
  'userYouTuberRecruit': 'YouTuberRecruitManager.user readByData',
  'checkin': 'setSignIn / CheckinManager.readByData',
  'curMainTask': 'setMianTask → peta {id:{_id,_curCount,_targetCount,_state}}',
  'myTeamServerSocketUrl': 'loginInfo.serverItem.dungeonurl (guard e.myTeamServerSocketUrl &&)'
};
function consumerHint(path) {
  var field = String(path || '').split('.')[0];
  if (CONSUMER_OF[field]) return field + ' ← ' + CONSUMER_OF[field];
  return field;
}

/* PEMERIKSA URUTAN FIELD — urutan 79 field produksi dijaga persis capture.
   myTeamServerSocketUrl (tambahan lokal, konsumen guarded) tidak dinilai. */
function checkFieldOrder(r) {
  var respKeys = Object.keys(r).filter(function (k) { return k !== 'myTeamServerSocketUrl'; }),
    i, j = 0, off = [];
  for (i = 0; i < respKeys.length; i++) {
    while (j < PROD_FIELDS.length && PROD_FIELDS[j] !== respKeys[i]) j++;
    if (j === PROD_FIELDS.length) { off.push(respKeys[i] + '@' + i); j = 0; continue; }
    j++;
  }
  return off;
}

/* PEMERIKSA NILAI AKUN BARU — hanya dijalankan saat r.newUser: nilai-nilai kunci
   dibandingkan dengan CAPTURE PRODUKSI r28 verbatim (bukan tebakan). */
function freshValueCheck(r) {
  var bad = [];
  function eq(path, got, want) {
    if (got !== want) bad.push(path + '=' + got + ' ERROR_INVALID ≠ ' + want);
  }
  var it = r.totalProps._items;
  eq('totalProps._items.102', it['102']._num, 10000);
  eq('totalProps._items.131', it['131']._num, 1000);
  eq('totalProps._items.134', it['134']._num, 50);
  eq('totalProps._items.9015', it['9015']._num, 1);
  eq('totalProps._items.104', it['104']._num, 1);
  eq('user._headImage', r.user._headImage, STARTER_HEAD_IMAGE);
  eq('user._pwd', r.user._pwd, '1111');
  eq('user._vipLevelVersion', r.user._vipLevelVersion, VIP_LEVEL_VERSION);
  eq('user._os', r.user._os, 'other');
  var hk;
  for (hk in r.heros._heros) {
    var h = r.heros._heros[hk];
    eq('heros._heroDisplayId', h._heroDisplayId, STARTER_HERO);
    eq('heros._heroStar', h._heroStar, 0);
    eq('heros._heroBaseAttr._level', h._heroBaseAttr._level, 3);
    eq('heros._heroBaseAttr._evolveLevel', h._heroBaseAttr._evolveLevel, 0);
    eq('heros._breakInfo._breakLevel', h._breakInfo._breakLevel, 1);
    eq('heros._qigongStage', h._qigongStage, 1);
    eq('heros._version', h._version, HERO_VERSION);
    break;
  }
  eq('hangup._curLess', r.hangup._curLess, 10101);
  eq('hangup._firstGain', r.hangup._firstGain, true);
  eq('summon._firstDiamond10', r.summon._firstDiamond10, true);
  var si = r.scheduleInfo;
  eq('scheduleInfo._arenaAttackTimes', si._arenaAttackTimes, 5);
  eq('scheduleInfo._karinBattleTimes', si._karinBattleTimes, 10);
  eq('scheduleInfo._mahaAttackTimes', si._mahaAttackTimes, 10);
  eq('scheduleInfo._strongEnemyTimes', si._strongEnemyTimes, 6);
  eq('scheduleInfo._topBattleTimes', si._topBattleTimes, 5);
  eq('scheduleInfo._bossCptTimes', si._bossCptTimes, 3);
  eq('scheduleInfo._treasureTimes', si._treasureTimes, 3);
  eq('scheduleInfo._mineResetTimes', si._mineResetTimes, 3);
  eq('scheduleInfo._guildBossTimes', si._guildBossTimes, 2);
  eq('scheduleInfo._snakeResetTimes', si._snakeResetTimes, 1);
  eq('scheduleInfo._cellGameHaveTimes', si._cellGameHaveTimes, 1);
  eq('scheduleInfo._entrustResetTimes', si._entrustResetTimes, 1);
  eq('scheduleInfo._dungeonTimes.1', si._dungeonTimes['1'], 2);
  eq('scheduleInfo._dungeonTimes.2', si._dungeonTimes['2'], 2);
  eq('scheduleInfo._dungeonTimes.4', si._dungeonTimes['4'], 2);
  eq('scheduleInfo._dungeonTimes.5', si._dungeonTimes['5'], 2);
  eq('scheduleInfo._dungeonTimes.7', si._dungeonTimes['7'], 2);
  eq('scheduleInfo._dungeonTimes.8', si._dungeonTimes['8'], 2);
  eq('timesInfo.templeTimes', r.timesInfo.templeTimes, 10);
  eq('timesInfo.karinFeet', r.timesInfo.karinFeet, 5);
  eq('training._times', r.training._times, 10);
  eq('expedition._times', r.expedition._times, 10);
  eq('serverVersion', r.serverVersion, SERVER_VERSION);
  eq('superSkill.level', r.superSkill._skills[String(STARTER_SUPER_SKILL)]._level, 1);
  var task = r.curMainTask[String(MAIN_TASK_FIRST)];
  eq('task.6001._id', task._id, MAIN_TASK_FIRST);
  eq('task.6001._curCount', task._curCount, 0);
  eq('task.6001._targetCount', task._targetCount, MAIN_TASK_TARGET);
  eq('task.6001._state', task._state, 1);
  eq('checkin._curCycle', r.checkin._curCycle, 1);
  eq('checkin._maxActiveDay', r.checkin._maxActiveDay, 1);
  eq('checkin._activeItem[0]', r.checkin._activeItem[0], 1);
  eq('userGuild._tech.1.techItems.31._version', r.userGuild._tech['1'].techItems['31']._version, GUILD_TECH_VERSION);
  eq('userGuild._satanGift._level', r.userGuild._satanGift._level, 1);
  eq('YouTuberRecruit._id', r.YouTuberRecruit._id, 'YouTuberRecruitPlan');
  eq('YouTuberRecruit._hidden', r.YouTuberRecruit._hidden, true);
  eq('serverId', r.serverId, 1);
  eq('lastTeam._lastTeamInfo', Object.keys(r.lastTeam._lastTeamInfo).length, 0);
  eq('imprint._items', r.imprint._items.length, 0);
  eq('weapon._items', r.weapon._items.length, 0);
  eq('broadcastRecord', r.broadcastRecord.length, 0);
  /* saluran QQ & globalWar — default produksi */
  eq('enableShowQQ', r.enableShowQQ, false);
  eq('showQQVip', r.showQQVip, 0);
  eq('showQQ', r.showQQ, 0);
  eq('showQQImg1', r.showQQImg1, '');
  eq('showQQImg2', r.showQQImg2, '');
  eq('showQQUrl', r.showQQUrl, '');
  eq('globalWarBuffTag', r.globalWarBuffTag, '');
  eq('globalWarBuff', r.globalWarBuff, 0);
  eq('globalWarBuffEndTime', r.globalWarBuffEndTime, 0);
  eq('ballWarState', r.ballWarState, 0);
  eq('templeLess', r.templeLess, 0);
  eq('cellgameHaveSetHero', r.cellgameHaveSetHero, false);
  eq('heroImageVersion', r.heroImageVersion, 0);
  eq('superImageVersion', r.superImageVersion, 0);
  eq('guildLevel', r.guildLevel, 0);
  eq('guildTreasureMatchRet', r.guildTreasureMatchRet, 0);
  eq('warInfo', r.warInfo, null);
  eq('mergedServers.len', r.mergedServers.length, 0);
  eq('onlineBulletin.len', r.onlineBulletin.length, 0);
  eq('hideHeroes.len', r.hideHeroes.length, 0);
  eq('blacklist.len', r.blacklist.length, 0);
  eq('summonLog.len', r.summonLog.length, 0);
  eq('vipLog.len', r.vipLog.length, 0);
  eq('cardLog.len', r.cardLog.length, 0);
  eq('teamDungeonSplBcst.len', Object.keys(r.teamDungeonSplBcst).length, 0);
  eq('teamDungeonNormBcst.len', Object.keys(r.teamDungeonNormBcst).length, 0);
  eq('teamDungeonHideInfo.len', Object.keys(r.teamDungeonHideInfo).length, 0);
  /* channelSpecial — 14 default produksi */
  eq('channelSpecial._id', r.channelSpecial._id, '');
  eq('channelSpecial._show', r.channelSpecial._show, false);
  eq('channelSpecial._icon', r.channelSpecial._icon, '');
  eq('channelSpecial._bg', r.channelSpecial._bg, '');
  eq('channelSpecial._btn1Url', r.channelSpecial._btn1Url, '');
  eq('channelSpecial._btn2Url', r.channelSpecial._btn2Url, '');
  eq('channelSpecial._vip', r.channelSpecial._vip, 0);
  eq('channelSpecial._weeklyRewardTag', r.channelSpecial._weeklyRewardTag, '');
  eq('channelSpecial._honghuUrl', r.channelSpecial._honghuUrl, '');
  eq('channelSpecial._honghuUrlStartTime', r.channelSpecial._honghuUrlStartTime, 0);
  eq('channelSpecial._honghuUrlEndTime', r.channelSpecial._honghuUrlEndTime, 0);
  eq('channelSpecial._bsAddToHomeIcon', r.channelSpecial._bsAddToHomeIcon, '');
  /* guild tech — 11 item per grup, semua level 0 */
  var gvk, gvlists = [GUILD_TECH_GROUP1, GUILD_TECH_GROUP2, GUILD_TECH_GROUP3];
  for (gvk = 0; gvk < 3; gvk++) {
    var gvcnt = 0, gvkey;
    for (gvkey in r.userGuild._tech[String(gvk + 1)].techItems) {
      gvcnt++;
      eq('userGuild._tech.' + (gvk + 1) + '.techItems.' + gvkey + '._level', r.userGuild._tech[String(gvk + 1)].techItems[gvkey]._level, 0);
    }
    eq('userGuild._tech.' + (gvk + 1) + '.techItems', gvcnt, gvlists[gvk].length);
  }
  eq('userGuild._satanGift._exp', r.userGuild._satanGift._exp, 0);
  /* dungeon — 7 tipe, level baru 0 */
  var dvk, dvcnt = 0;
  for (dvk in r.dungeon._dungeons) {
    dvcnt++;
    eq('dungeon._dungeons.' + dvk + '._lastLevel', r.dungeon._dungeons[dvk]._lastLevel, 0);
    eq('dungeon._dungeons.' + dvk + '._curMaxLevel', r.dungeon._dungeons[dvk]._curMaxLevel, 0);
  }
  eq('dungeon._dungeons', dvcnt, 7);
  /* timesInfo sisanya 0 (recover/market/maha/mine) */
  eq('timesInfo.templeTimesRecover', r.timesInfo.templeTimesRecover, 0);
  eq('timesInfo.mineSteps', r.timesInfo.mineSteps, 0);
  eq('timesInfo.mineStepsRecover', r.timesInfo.mineStepsRecover, 0);
  eq('timesInfo.karinFeetRecover', r.timesInfo.karinFeetRecover, 0);
  eq('timesInfo.mahaTimes', r.timesInfo.mahaTimes, 0);
  eq('timesInfo.mahaTimesRecover', r.timesInfo.mahaTimesRecover, 0);
  eq('timesInfo.marketRefreshTimes', r.timesInfo.marketRefreshTimes, 0);
  eq('timesInfo.marketRefreshTimesRecover', r.timesInfo.marketRefreshTimesRecover, 0);
  eq('timesInfo.vipMarketRefreshTimes', r.timesInfo.vipMarketRefreshTimes, 0);
  eq('timesInfo.vipMarketRefreshTimesRecover', r.timesInfo.vipMarketRefreshTimesRecover, 0);
  /* sinkron user._attribute = subset dasar totalProps (10 id dasar) */
  var ubi;
  for (ubi = 0; ubi < BASE_ITEM_IDS.length; ubi++) {
    var ubid = String(BASE_ITEM_IDS[ubi]);
    if (r.user._attribute._items[ubid] === undefined)
      bad.push('user._attribute.' + ubid + ' ERROR_DATA_NO_FIND');
    else if (r.totalProps._items[ubid] && r.user._attribute._items[ubid]._num !== r.totalProps._items[ubid]._num)
      bad.push('user._attribute.' + ubid + '._num=' + r.user._attribute._items[ubid]._num +
        ' ERROR_INVALID ≠ totalProps._items.' + ubid);
  }
  /* jendela karin semantik produksi 40 jam */
  if (r.karinEndTime - r.karinStartTime !== KARIN_WINDOW_BACK + KARIN_WINDOW_AHEAD)
    bad.push('karinStartTime=' + ((r.karinEndTime - r.karinStartTime) / 3600000) + ' ERROR_STATE_ERROR ≠ 40');
  if (r.giftInfo._onlineGift._nextTime <= Date.now())
    bad.push('giftInfo._onlineGift._nextTime ERROR_STATE_ERROR');
  /* identitas instance & konsistensi waktu */
  if (!isUuid(r.user._id)) bad.push('user._id ERROR_INVALID');
  if (!isUuid(r.battleMedal._battleMedalId)) bad.push('battleMedal._battleMedalId ERROR_INVALID');
  var fvh;
  for (fvh in r.heros._heros) {
    if (!isUuid(r.heros._heros[fvh]._heroId)) bad.push('heros._heroId ERROR_INVALID');
    if (fvh !== r.heros._heros[fvh]._heroId) bad.push('heros._heros ERROR_INVALID ≠ _heroId');
  }
  eq('heros._heros', Object.keys(r.heros._heros).length, 1);
  if (r.hangup._lastGainTime > Date.now()) bad.push('hangup._lastGainTime ERROR_STATE_ERROR');
  if (r.hangup._lastNormalGainTime > Date.now()) bad.push('hangup._lastNormalGainTime ERROR_STATE_ERROR');
  if (r.hangup._lastRandGainTime > Date.now()) bad.push('hangup._lastRandGainTime ERROR_STATE_ERROR');
  if (r.user._createTime > Date.now()) bad.push('user._createTime ERROR_STATE_ERROR');
  if (r.serverOpenDate !== r.user._createTime) bad.push('serverOpenDate ERROR_INVALID ≠ user._createTime');
  if (r.scheduleInfo._refreshTime > Date.now()) bad.push('scheduleInfo._refreshTime ERROR_STATE_ERROR');
  if (r.checkin._lastActiveDate > Date.now()) bad.push('checkin._lastActiveDate ERROR_STATE_ERROR');
  if (r.training._timesStartRecover > Date.now()) bad.push('training._timesStartRecover ERROR_STATE_ERROR');
  if (r.backpackLevel < 1) bad.push('backpackLevel < 1');
  if (r.teamServerHttpUrl !== r.myTeamServerSocketUrl)
    bad.push('teamServerHttpUrl ERROR_INVALID ≠ myTeamServerSocketUrl');
  /* konsistensi UUID — produksi memakai SATU user._id untuk semua sistem */
  var idSys = ['hangup', 'imprint', 'weapon', 'summon', 'dungeon', 'equip', 'userGuild',
    'userGuildPub', 'giftInfo', 'guide', 'training', 'superSkill', 'userWar', 'headEffect',
    'userBallWar', 'expedition', 'retrieve', 'battleMedal', 'teamTraining', 'heroSkin',
    'teamDungeonTask', 'userTopBattle', 'timeTrial', 'userYouTuberRecruit', 'checkin', 'lastTeam'];
  var idk;
  for (idk = 0; idk < idSys.length; idk++) {
    if (r[idSys[idk]] && r[idSys[idk]]._id !== undefined && r[idSys[idk]]._id !== r.user._id)
      bad.push(idSys[idk] + '._id ERROR_INVALID ≠ user._id');
  }
  eq('heros._id', r.heros._id, r.user._id);
  if (r.newUser && String(r.user._nickName).indexOf('New User') !== 0)
    bad.push('user._nickName ERROR_INVALID');
  return bad;
}

/* NORMALISASI BENTUK LEGACY (r18-r27 → produksi) — field yang dulu DIKIRIM dengan
   bentuk lain sekarang diubah ke bentuk capture. Dipanggil di migrateAll sebelum
   builder; konversi eksplisit satu per satu (tanpa generic magic). */
function normalizeLegacyShapes(st) {
  var k, arr, v;
  /* _arenaTeam: lama ARRAY r27 → produksi PETA {} */
  if (st._arenaTeam instanceof Array) {
    v = {};
    for (k = 0; k < st._arenaTeam.length; k++) v[String(k)] = st._arenaTeam[k];
    st._arenaTeam = v;
  }
  /* shopNewHeroes: lama ARRAY → produksi PETA {} */
  if (st.shopNewHeroes instanceof Array) {
    v = {};
    for (k = 0; k < st.shopNewHeroes.length; k++) v[String(k)] = st.shopNewHeroes[k];
    st.shopNewHeroes = v;
  }
  /* hangup._haveGotChapterReward: lama BOOL → produksi PETA {} */
  if (st.hangup && typeof st.hangup._haveGotChapterReward === 'boolean')
    st.hangup._haveGotChapterReward = {};
  /* hangup._haveGotFundReward: lama BOOL → produksi PETA {} */
  if (st.hangup && typeof st.hangup._haveGotFundReward === 'boolean')
    st.hangup._haveGotFundReward = {};
  /* hangup._clickGlobalWarBuffTag: lama BOOL → produksi STRING */
  if (st.hangup && typeof st.hangup._clickGlobalWarBuffTag === 'boolean')
    st.hangup._clickGlobalWarBuffTag = st.hangup._clickGlobalWarBuffTag ? '1' : '';
  /* globalWarBuffTag: lama BOOL → produksi STRING */
  if (typeof st.globalWarBuffTag === 'boolean')
    st.globalWarBuffTag = st.globalWarBuffTag ? '1' : '';
  /* giftInfo._gotChannelWeeklyRewardTag: lama BOOL → produksi STRING */
  if (st.giftInfo && typeof st.giftInfo._gotChannelWeeklyRewardTag === 'boolean')
    st.giftInfo._gotChannelWeeklyRewardTag = st.giftInfo._gotChannelWeeklyRewardTag ? '1' : '';
  /* hangup._waitGain/_waitRand/_actReward: lama ARRAY → produksi PETA _items */
  if (st.hangup && st.hangup._waitGain instanceof Array) {
    v = {};
    for (k = 0; k < st.hangup._waitGain.length; k++) v[String(k)] = st.hangup._waitGain[k];
    st.hangup._waitGain = { _items: v };
  }
  if (st.hangup && st.hangup._waitRand instanceof Array) {
    v = {};
    for (k = 0; k < st.hangup._waitRand.length; k++) v[String(k)] = st.hangup._waitRand[k];
    st.hangup._waitRand = { _items: v };
  }
  if (st.hangup && st.hangup._actReward instanceof Array) {
    v = {};
    for (k = 0; k < st.hangup._actReward.length; k++) v[String(k)] = st.hangup._actReward[k];
    st.hangup._actReward = { _items: v };
  }
  /* dungeon._dungeons: lama ARRAY → produksi PETA per tipe */
  if (st.dungeon && st.dungeon._dungeons instanceof Array) {
    v = {};
    for (k = 0; k < st.dungeon._dungeons.length; k++) {
      var dEnt = st.dungeon._dungeons[k];
      if (dEnt && dEnt._type !== undefined) v[String(dEnt._type)] = dEnt;
      else v[String(k)] = dEnt;
    }
    st.dungeon._dungeons = v;
  }
  /* scheduleInfo._dungeonTimes/_dungeonBuyTimesCount: lama ARRAY → PETA */
  if (st.scheduleInfo) {
    if (st.scheduleInfo._dungeonTimes instanceof Array) {
      v = {};
      arr = st.scheduleInfo._dungeonTimes;
      for (k = 0; k < arr.length; k++) v[String(k + 1)] = arr[k];
      st.scheduleInfo._dungeonTimes = v;
    }
    if (st.scheduleInfo._dungeonBuyTimesCount instanceof Array) {
      v = {};
      arr = st.scheduleInfo._dungeonBuyTimesCount;
      for (k = 0; k < arr.length; k++) v[String(k + 1)] = arr[k];
      st.scheduleInfo._dungeonBuyTimesCount = v;
    }
    /* _likeRank/_monthCardHaveGotReward/_commentedHeroes/_keyItemCount: lama ARRAY → PETA */
    var mapKeys = ['_likeRank', '_monthCardHaveGotReward', '_commentedHeroes', '_keyItemCount', '_expeditionEvents'];
    var mk;
    for (mk = 0; mk < mapKeys.length; mk++) {
      if (st.scheduleInfo[mapKeys[mk]] instanceof Array) st.scheduleInfo[mapKeys[mk]] = {};
    }
    /* _teamDugeonUsedRobots/_giveHearts/_getHearts: wajib ARRAY */
    if (typeof st.scheduleInfo._teamDugeonUsedRobots !== 'undefined' && !(st.scheduleInfo._teamDugeonUsedRobots instanceof Array))
      st.scheduleInfo._teamDugeonUsedRobots = [];
    if (!(st.scheduleInfo._giveHearts instanceof Array)) st.scheduleInfo._giveHearts = [];
    if (!(st.scheduleInfo._getHearts instanceof Array)) st.scheduleInfo._getHearts = [];
  }
  /* summon._wishList/_summonTimes: array/peta produksi */
  if (st.summon) {
    if (!(st.summon._wishList instanceof Array)) st.summon._wishList = [];
    if (!(st.summon._summonTimes instanceof Array) && (typeof st.summon._summonTimes !== 'object' || st.summon._summonTimes === null))
      st.summon._summonTimes = {};
    if (!(st.summon._logicInfo instanceof Array) && (typeof st.summon._logicInfo !== 'object' || st.summon._logicInfo === null))
      st.summon._logicInfo = {};
  }
  /* heros._heros lama kunci '1205' tanpa UUID → dipindah ke kunci UUID oleh migrateHeros;
     di sini hanya jaga bentuk peta */
  if (st.heros && !(st.heros._heros instanceof Array) && (typeof st.heros._heros !== 'object' || st.heros._heros === null))
    st.heros._heros = {};
  /* imprint/weapon._items lama PETA → ARRAY (migrateItemsArray juga jalan; ini awal) */
  if (st.imprint && st.imprint._items && typeof st.imprint._items === 'object' && !(st.imprint._items instanceof Array)) {
    arr = [];
    for (k in st.imprint._items) arr.push(st.imprint._items[k]);
    st.imprint._items = arr;
  }
  if (st.weapon && st.weapon._items && typeof st.weapon._items === 'object' && !(st.weapon._items instanceof Array)) {
    arr = [];
    for (k in st.weapon._items) arr.push(st.weapon._items[k]);
    st.weapon._items = arr;
  }
  /* expedition._collection/_passLesson bentuk produksi */
  if (st.expedition) {
    if (!(st.expedition._collection instanceof Array)) st.expedition._collection = [];
    if (typeof st.expedition._passLesson !== 'object' || st.expedition._passLesson === null)
      st.expedition._passLesson = { '1': 0, '2': 0, '3': 0 };
  }
  /* retrieve._retrieveHangupReward: lama PETA polos → {_items:{}} */
  if (st.retrieve && st.retrieve._retrieveHangupReward && st.retrieve._retrieveHangupReward._items === undefined)
    st.retrieve._retrieveHangupReward = { _items: st.retrieve._retrieveHangupReward };
  /* teamDungeon broadcast: lama ARRAY → PETA msg-* (produksi PETA) */
  if (st.teamDungeonSplBcst instanceof Array) st.teamDungeonSplBcst = {};
  if (st.teamDungeonNormBcst instanceof Array) st.teamDungeonNormBcst = {};
  /* lastTeam lama tanpa _id */
  if (st.lastTeam && st.lastTeam._lastTeamInfo === undefined) st.lastTeam._lastTeamInfo = {};
  /* FIELD LEGACY r25-r27 — tidak dikirim produksi, TAPI dibaca handler lokal lain
     (gift/monthCard/recharge/clickSystem/teamDungeon). Bentuknya dijaga agar handler
     lain tidak rusak saat akun lama dimigrasi (data tetap dipelihara di state). */
  if (typeof st.monthCard !== 'object' || st.monthCard === null || st.monthCard instanceof Array)
    st.monthCard = { _id: 0, _card: {} };
  if (st.monthCard && st.monthCard._card === undefined) st.monthCard._card = {};
  if (typeof st.recharge !== 'object' || st.recharge === null || st.recharge instanceof Array)
    st.recharge = { _id: 0, _haveBought: {} };
  if (st.recharge && st.recharge._haveBought === undefined) st.recharge._haveBought = {};
  if (st.timeBonusInfo && (typeof st.timeBonusInfo !== 'object' || st.timeBonusInfo instanceof Array))
    st.timeBonusInfo = { _id: 0, _timeBonus: [] };
  if (st.timeBonusInfo && !(st.timeBonusInfo._timeBonus instanceof Array)) st.timeBonusInfo._timeBonus = [];
  if (st.clickSystem && st.clickSystem._clickSys === undefined) st.clickSystem = { _clickSys: {} };
  if (st.teamDungeon && (typeof st.teamDungeon !== 'object' || st.teamDungeon instanceof Array))
    st.teamDungeon = { _myTeam: 0, _canCreateTeamTime: 0, _nextCanJoinTime: 0 };
  if (st.teamDungeonInvitedFriends && !(st.teamDungeonInvitedFriends instanceof Array))
    st.teamDungeonInvitedFriends = [];
  if (st.userDownloadReward && st.userDownloadReward._isClick === undefined)
    st.userDownloadReward = { _isClick: false, _haveGotDlReward: false, _isBind: false, _haveGotBindReward: false };
  if (st.fastTeam && st.fastTeam._teamInfo === undefined) st.fastTeam = { _teamInfo: {} };
  /* curMainTask lama entri {_id,_state} tanpa _curCount/_targetCount → diisi migrateCurMainTask */
  if (st.curMainTask && st.curMainTask instanceof Array) {
    v = {};
    for (k = 0; k < st.curMainTask.length; k++) {
      var tEnt = st.curMainTask[k];
      if (tEnt && tEnt._id !== undefined) v[String(tEnt._id)] = tEnt;
    }
    st.curMainTask = v;
  }
  /* vipLog/cardLog/summonLog lama PETA → ARRAY (produksi array) */
  if (!(st.summonLog instanceof Array)) st.summonLog = [];
  if (!(st.vipLog instanceof Array)) st.vipLog = [];
  if (!(st.cardLog instanceof Array)) st.cardLog = [];
  /* dragonEquiped wajib PETA */
  if (st.dragonEquiped instanceof Array || typeof st.dragonEquiped !== 'object' || st.dragonEquiped === null)
    st.dragonEquiped = {};
  /* equip._suits wajib PETA */
  if (st.equip && !(st.equip._suits instanceof Array) && (typeof st.equip._suits !== 'object' || st.equip._suits === null))
    st.equip._suits = {};
}

/* ===== BUILDERS AKUN BARU — satu builder per sistem, field-per-field dari capture ===== */

/* refs = {userId, userUuid, heroUuid, medalUuid, nick, channel, createTimeMs} */
function buildUser(refs, now) {
  var u = {};
  u._id = refs.userUuid;
  u._nickName = refs.nick;
  u._oldName = '';
  u._headImage = STARTER_HEAD_IMAGE;
  u._account = String(refs.userId);
  u._channelId = refs.channel || 'local';
  u._pwd = '1111';
  u._privilege = 0;
  u._attribute = { _items: itemsMap(FRESH_BASE_ITEM_NUMS) };
  u._lastLoginTime = now;
  u._offlineTime = now - 30;
  u._nickChangeTimes = 0;
  u._levelChangeTime = 0;
  u._createTime = refs.createTimeMs;
  u._oriServerId = 1;
  u._vipLevelVersion = VIP_LEVEL_VERSION;
  u._os = 'other';
  u._bulletinVersions = {};
  u._oldUserBackTime = 0;
  return u;
}

function buildHeroEntry(displayId, level, heroUuid) {
  var h = {};
  h._heroId = heroUuid || uuid(); /* kunci peta = _heroId — produksi: satu UUID sama */
  h._heroDisplayId = displayId;
  h._heroBaseAttr = { _level: level, _evolveLevel: 0 };
  h._heroStar = 0;
  h._superSkillLevel = 0;
  h._potentialLevel = {};
  h._superSkillResetCount = 0;
  h._potentialResetCount = 0;
  h._qigong = { _items: {} };
  h._qigongTmp = { _items: {} };
  h._qigongTmpPower = 0;
  h._qigongStage = 1;
  h._breakInfo = { _breakLevel: 1, _level: 0, _attr: { _items: {} }, _version: '' };
  h._totalCost = {
    _wakeUp: { _items: {} },
    _earring: { _items: {} },
    _levelUp: { _items: {} },
    _evolve: { _items: {} },
    _skill: { _items: {} },
    _qigong: { _items: {} },
    _heroBreak: { _items: {} }
  };
  h._expeditionMaxLevel = 0;
  h._gemstoneSuitId = 0;
  h._linkTo = [];
  h._linkFrom = '';
  h._resonanceType = 0;
  h._version = HERO_VERSION;
  return h;
}

function buildHeros(refs) {
  var out = {};
  out._id = refs.userUuid;
  out._heros = {};
  out._heros[refs.heroUuid] = buildHeroEntry(STARTER_HERO, 3, refs.heroUuid);
  out._maxPower = 0;
  out._maxPowerChangeTime = 0;
  return out;
}

function buildHangup(refs, now) {
  var h = {};
  h._id = refs.userUuid;
  h._lastGainTime = now;
  h._waitGain = { _items: {} };
  h._waitRand = { _items: {} };
  h._actReward = { _items: {} };
  h._curLess = 10101;
  h._maxPassLesson = 0;
  h._passLessonTime = 0;
  h._maxPassChapter = 0;
  h._lastNormalGainTime = now;
  h._lastRandGainTime = now;
  h._haveGotChapterReward = {};
  h._firstGain = true;
  h._clickGlobalWarBuffTag = '';
  h._buyFund = false;
  h._haveGotFundReward = {};
  return h;
}

function buildTotalProps() {
  var t = {};
  t._items = itemsMap(FRESH_BASE_ITEM_NUMS);
  var k;
  for (k in EXTRA_ITEM_NUMS) t._items[k] = { _id: parseInt(k, 10), _num: EXTRA_ITEM_NUMS[k] };
  return t;
}

function buildImprint(refs) {
  var i = {};
  i._id = refs.userUuid;
  i._items = [];
  return i;
}

function buildWeapon(refs) {
  var w = {};
  w._id = refs.userUuid;
  w._items = [];
  return w;
}

function buildSummon(refs) {
  var s = {};
  s._id = refs.userUuid;
  s._energy = 0;
  s._haveCommonGuide = false;
  s._haveSuperGuide = false;
  s._canCommonFreeTime = 0;
  s._canSuperFreeTime = 0;
  s._summonTimes = {};
  s._logicInfo = {};
  s._firstDiamond10 = true;
  s._wishList = [];
  s._wishVersion = 0;
  return s;
}

function buildDungeon(refs) {
  var d = {};
  d._id = refs.userUuid;
  d._dungeons = {};
  var i;
  for (i = 0; i < DUNGEON_TYPES.length; i++)
    d._dungeons[DUNGEON_TYPES[i]] = { _type: parseInt(DUNGEON_TYPES[i], 10), _lastLevel: 0, _curMaxLevel: 0 };
  return d;
}

function buildEquip(refs) {
  var e = {};
  e._suits = {};
  e._id = refs.userUuid;
  return e;
}

function buildGuildTechItem() {
  var t = {};
  t._level = 0;
  t._attrs = { _items: {} };
  t._version = GUILD_TECH_VERSION;
  return t;
}

function buildGuildTechGroup(ids) {
  var g = {};
  g._firstRest = true;
  g._totalCost = { _items: {} };
  g._totalLevel = 0;
  g.techItems = {};
  var i;
  for (i = 0; i < ids.length; i++) g.techItems[ids[i]] = buildGuildTechItem();
  return g;
}

function buildUserGuild(refs) {
  var g = {};
  g._id = refs.userUuid;
  g._satanGift = { _exp: 0, _level: 1, _canRewardTime: {} };
  g._tech = {
    '1': buildGuildTechGroup(GUILD_TECH_GROUP1),
    '2': buildGuildTechGroup(GUILD_TECH_GROUP2),
    '3': buildGuildTechGroup(GUILD_TECH_GROUP3)
  };
  return g;
}

function buildUserGuildPub(refs, now) {
  var p = {};
  p._id = refs.userUuid;
  p._guildId = '';
  p._haveReadBulletin = false;
  p._requestedGuild = [];
  p._canJoinGuildTime = 0;
  p._createGuildCD = false;
  p._ballWarJoin = false;
  p._lastRefreshTime = now;
  return p;
}

function buildGiftInfo(refs, now) {
  var g = {};
  g._id = refs.userUuid;
  g._isBuyFund = false;
  g._levelGiftCount = {};
  g._fundGiftCount = {};
  g._fristRecharge = { _canGetReward: false, _haveGotReward: false };
  g._haveGotVipRewrd = {};
  g._buyVipGiftCount = {};
  g._onlineGift = { _curId: 0, _nextTime: now + ONLINE_GIFT_DELAY };
  g._gotChannelWeeklyRewardTag = '';
  g._clickHonghuUrlTime = 0;
  g._gotBSAddToHomeReward = false;
  return g;
}

function buildGuide(refs) {
  var g = {};
  g._id = refs.userUuid;
  g._steps = {};
  return g;
}

function buildDragonEquiped() { return {}; }

function buildScheduleInfo(refs, now) {
  var s = {};
  s._id = refs.userUuid;
  s._refreshTime = now;
  s._templeBuyCount = 0;
  s._marketDiamondRefreshCount = 0;
  s._vipMarketDiamondRefreshCount = 0;
  s._arenaAttackTimes = 5;
  s._arenaBuyTimesCount = 0;
  s._arenaHaveJoinToday = false;
  s._snakeResetTimes = 1;
  s._snakeSweepCount = 0;
  s._cellGameHaveGotReward = false;
  s._cellGameHaveTimes = 1;
  s._strongEnemyTimes = 6;
  s._strongEnemyBuyCount = 0;
  s._monthCardHaveGotReward = {};
  s._dungeonTimes = {};
  var i;
  for (i = 0; i < DUNGEON_TIMES_TYPES.length; i++) s._dungeonTimes[DUNGEON_TIMES_TYPES[i]] = 2;
  s._dungeonBuyTimesCount = {};
  for (i = 0; i < DUNGEON_TIMES_TYPES.length; i++) s._dungeonBuyTimesCount[DUNGEON_TIMES_TYPES[i]] = 0;
  s._karinBattleTimes = 10;
  s._karinBuyBattleTimesCount = 0;
  s._karinBuyFeetCount = 0;
  s._goldBuyCount = 0;
  s._entrustResetTimes = 1;
  s._likeRank = {};
  s._giveHearts = [];
  s._getHearts = [];
  s._mahaAttackTimes = 10;
  s._mahaBuyTimesCount = 0;
  s._mineResetTimes = 3;
  s._mineBuyResetTimesCount = 0;
  s._mineBuyStepCount = 0;
  s._guildBossTimes = 2;
  s._guildBossTimesBuyCount = 0;
  s._treasureTimes = 3;
  s._guildCheckInType = 0;
  s._dragonExchangeSSPoolId = 1;
  s._dragonExchangeSSSPoolId = 1;
  s._clickTimeGift = false;
  s._trainingBuyCount = 0;
  s._commentedHeroes = {};
  s._bossCptTimes = 3;
  s._bossCptBuyCount = 0;
  s._ballWarBuyCount = 0;
  s._expeditionEvents = {};
  s._expeditionSpeedUpCost = 0;
  s._clickExpedition = false;
  s._mergeBossBuyCount = 0;
  s._templeDailyReward = false;
  s._templeYesterdayLess = 0;
  s._teamDugeonUsedRobots = [];
  s._topBattleTimes = 5;
  s._topBattleBuyCount = 0;
  s._timeTrialBuyTimesCount = 0;
  s._keyItemCount = {};
  s._gravityTrialBuyTimesCount = 0;
  return s;
}

function buildTimesInfo() {
  var t = {};
  t.templeTimes = 10;
  t.templeTimesRecover = 0;
  t.mineSteps = 0;
  t.mineStepsRecover = 0;
  t.karinFeet = 5;
  t.karinFeetRecover = 0;
  t.mahaTimes = 0;
  t.mahaTimesRecover = 0;
  t.marketRefreshTimes = 0;
  t.marketRefreshTimesRecover = 0;
  t.vipMarketRefreshTimes = 0;
  t.vipMarketRefreshTimesRecover = 0;
  return t;
}

function buildLastTeam(refs) {
  var l = {};
  l._id = refs.userUuid;
  l._lastTeamInfo = {};
  return l;
}

function buildTraining(refs, now) {
  var t = {};
  t._id = refs.userUuid;
  t._type = 0;
  t._cfgId = 0;
  t._questionId = 0;
  t._enemyId = 0;
  t._enemyHp = {};
  t._times = 10;
  t._timesStartRecover = now;
  return t;
}

function buildSuperSkill(refs) {
  var s = {};
  s._id = refs.userUuid;
  s._skills = {};
  s._skills[String(STARTER_SUPER_SKILL)] = {
    _skillId: STARTER_SUPER_SKILL,
    _level: 1,
    _needEvolve: false,
    _totalCost: { _items: {} }
  };
  return s;
}

function buildUserWar(refs) {
  var w = {};
  w._id = refs.userUuid;
  w._session = 0;
  w._worldId = 0;
  w._areaId = 0;
  w._auditionWinCount = 0;
  w._gotAuditionReward = {};
  w._bet = {};
  w._liked = false;
  w._championCount = 0;
  return w;
}

function buildHeadEffect(refs) {
  var h = {};
  h._id = refs.userUuid;
  h._curBox = 0;
  h._curEffect = 0;
  h._effects = [];
  return h;
}

function buildUserBallWar(refs) {
  var b = {};
  b._id = refs.userUuid;
  b._times = 0;
  b._timesStartRecover = 0;
  b._fieldId = '';
  b._readRecordTime = 0;
  b._nextCanFightTime = 0;
  return b;
}

function buildExpedition(refs) {
  var e = {};
  e._id = refs.userUuid;
  e._passLesson = { '1': 0, '2': 0, '3': 0 };
  e._machines = {};
  e._collection = [];
  e._teams = {};
  e._times = 10;
  e._timesStartRecover = 0;
  return e;
}

function buildRetrieve(refs) {
  var r = {};
  r._id = refs.userUuid;
  r._finishDungeons = {};
  r._calHangupTime = 0;
  r._retrieveHangupReward = { _items: {} };
  r._retrieveHangupTime = 0;
  r._retrieveDungeons = {};
  r._finishTime = 0;
  return r;
}

function buildBattleMedal(refs, now) {
  var b = {};
  b._id = refs.userUuid;
  b._battleMedalId = refs.medalUuid;
  b._cycle = 1;
  b._nextRefreshTime = now + BATTLE_MEDAL_CYCLE;
  b._level = 0;
  b._curExp = 0;
  b._openSuper = false;
  b._task = {};
  b._levelReward = {};
  b._shopBuyTimes = {};
  b._buyLevelCount = 0;
  return b;
}

function buildTeamTraining(refs) {
  var t = {};
  t._id = refs.userUuid;
  t._levels = {};
  t._unlock = false;
  t._version = '';
  return t;
}

function buildHeroSkin(refs) {
  var h = {};
  h._id = refs.userUuid;
  h._skins = {};
  h._curSkin = {};
  return h;
}

function buildChannelSpecial() {
  var c = {};
  c._id = '';
  c._show = false;
  c._icon = '';
  c._bg = '';
  c._btn1Url = '';
  c._btn2Url = '';
  c._vip = 0;
  c._hideHeroes = [];
  c._weeklyReward = { _items: {} };
  c._weeklyRewardTag = '';
  c._honghuUrl = '';
  c._honghuUrlStartTime = 0;
  c._honghuUrlEndTime = 0;
  c._bsAddToHomeIcon = '';
  c._bsAddToHomeReward = { _items: {} };
  return c;
}

function buildTeamDungeonTask(refs, now) {
  var t = {};
  t._achievement = {};
  var keys = ['101', '102', '103', '104', '105', '106', '107', '108'], i;
  for (i = 0; i < keys.length; i++)
    t._achievement[keys[i]] = { _version: TEAM_TASK_VERSIONS[keys[i]], _tasks: {}, _type: parseInt(keys[i], 10) };
  t._dailyRefreshTime = now;
  t._daily = {};
  t._id = refs.userUuid;
  return t;
}

function buildUserTopBattle(refs) {
  var t = {};
  t._id = refs.userUuid;
  t._teams = {};
  t._teamTag = '';
  t._nextSetTeamTime = 0;
  t._lastPoint = 0;
  t._history = [];
  t._records = [];
  t._areaId = 0;
  t._season = 0;
  t._bet = {};
  t._liked = false;
  t._gotRankReward = [];
  return t;
}

function buildForbiddenChat() {
  var f = {};
  f.users = [];
  f.finishTime = {};
  return f;
}

function buildTimeTrial(refs, createTimeMs) {
  var t = {};
  t._id = refs.userUuid;
  t._levelStars = {};
  t._gotStarReward = {};
  t._totalStars = 0;
  t._totalStarChangeTime = 0;
  t._haveTimes = 0;
  t._timesStartRecover = 0;
  t._startTime = createTimeMs - TIME_TRIAL_BACK;
  return t;
}

function buildYouTuberRecruit() {
  var y = {};
  y._id = 'YouTuberRecruitPlan';
  y._image = '';
  y._content = '';
  y._reward = { _items: {} };
  y._mailAddr = '';
  y._jumpLink = [];
  y._nextRefreshTime = 0;
  y._hidden = true;
  return y;
}

function buildUserYouTuberRecruit(refs) {
  var y = {};
  y._id = refs.userUuid;
  y._hasJoin = false;
  y._gotReward = false;
  y._nextRefreshTime = 0;
  y._mailAddr = '';
  y._joinTime = 0;
  return y;
}

function buildCheckin(refs, now) {
  var c = {};
  c._id = refs.userUuid;
  c._activeItem = [1];
  c._curCycle = 1;
  c._maxActiveDay = 1;
  c._lastActiveDate = now;
  return c;
}

function buildCurMainTask() {
  var m = {};
  m[String(MAIN_TASK_FIRST)] = {
    _id: MAIN_TASK_FIRST,
    _curCount: 0,
    _targetCount: MAIN_TASK_TARGET,
    _state: 1
  };
  return m;
}

/* ===== MIGRASI → BENTUK PRODUKSI (r28) =====
   Akun r18-r27 dibawa ke kontrak capture: DATA PEMAIN DIPERTAHANKAN, bentuk lama
   dinormalisasi (ISO→epoch ms, _heroId numerik→UUID, _items map→array), field hilang
   diisi default produksi. Penanda st.__ver=28. Semua eksplisit per sistem. */

function migrateUser(st, refs, now) {
  var u = st.user;
  if (!u || typeof u !== 'object') { st.user = buildUser(refs, now); return; }
  u._id = u._id && isUuid(u._id) ? u._id : refs.userUuid;
  if (u._nickName === undefined) u._nickName = refs.nick;
  if (u._oldName === undefined) u._oldName = '';
  if (u._headImage === undefined) u._headImage = STARTER_HEAD_IMAGE;
  u._account = String(refs.userId);
  if (u._channelId === undefined || u._channelId === '') u._channelId = refs.channel || 'local';
  if (u._pwd === undefined) u._pwd = '1111';
  if (u._privilege === undefined) u._privilege = 0;
  if (!u._attribute || !u._attribute._items) u._attribute = { _items: {} };
  var i, id;
  for (i = 0; i < BASE_ITEM_IDS.length; i++) {
    id = String(BASE_ITEM_IDS[i]);
    if (u._attribute._items[id] === undefined) {
      var num = (st.totalProps && st.totalProps._items && st.totalProps._items[id] &&
        st.totalProps._items[id]._num !== undefined) ? st.totalProps._items[id]._num : FRESH_BASE_ITEM_NUMS[id];
      u._attribute._items[id] = { _id: BASE_ITEM_IDS[i], _num: num };
    }
  }
  u._lastLoginTime = ms(u._lastLoginTime);
  u._offlineTime = u._offlineTime === undefined ? now - 30 : ms(u._offlineTime);
  if (u._nickChangeTimes === undefined) u._nickChangeTimes = 0;
  if (u._levelChangeTime === undefined) u._levelChangeTime = 0;
  u._createTime = ms(u._createTime !== undefined ? u._createTime : refs.createTimeMs);
  u._oriServerId = 1;
  if (u._vipLevelVersion === undefined) u._vipLevelVersion = VIP_LEVEL_VERSION;
  if (u._os === undefined) u._os = 'other';
  if (!u._bulletinVersions) u._bulletinVersions = {};
  if (u._oldUserBackTime === undefined) u._oldUserBackTime = 0;
  st.user = u;
}

function migrateHeroEntry(h) {
  if (!h || typeof h !== 'object') return null;
  var oldId = h._heroId;
  if (!h._heroId || !isUuid(h._heroId)) {
    if (h.__heroUuid && isUuid(h.__heroUuid)) h._heroId = h.__heroUuid;
    else h._heroId = uuid();
  }
  if (h._heroDisplayId === undefined) {
    h._heroDisplayId = (typeof oldId === 'number' && oldId >= 1000) ? oldId : STARTER_HERO;
  }
  if (!h._heroBaseAttr || h._heroBaseAttr._level === undefined) {
    var lvl = (h._heroBaseAttr && h._heroBaseAttr._level) || 3;
    h._heroBaseAttr = { _level: lvl, _evolveLevel: h._heroBaseAttr && h._heroBaseAttr._evolveLevel || 0 };
  } else {
    /* bentuk lama {_hp,_attack,_armor,_speed,_level,_exp} → produksi {_level,_evolveLevel}
       — attr hitung klien dari tabel; level pemain dipertahankan */
    h._heroBaseAttr = {
      _level: h._heroBaseAttr._level,
      _evolveLevel: h._heroBaseAttr._evolveLevel || 0
    };
  }
  if (h._heroStar === undefined) h._heroStar = 0;
  if (h._superSkillLevel === undefined) h._superSkillLevel = 0;
  if (h._potentialLevel === undefined || h._potentialLevel === null) h._potentialLevel = {};
  if (h._superSkillResetCount === undefined) h._superSkillResetCount = 0;
  if (h._potentialResetCount === undefined) h._potentialResetCount = 0;
  if (!h._qigong) h._qigong = { _items: {} };
  if (!h._qigongTmp) h._qigongTmp = { _items: {} };
  if (h._qigongTmpPower === undefined) h._qigongTmpPower = 0;
  if (h._qigongStage === undefined) h._qigongStage = 1;
  if (!h._breakInfo) h._breakInfo = { _breakLevel: 1, _level: 0, _attr: { _items: {} }, _version: '' };
  if (!h._totalCost) h._totalCost = {};
  var costKeys = ['_wakeUp', '_earring', '_levelUp', '_evolve', '_skill', '_qigong', '_heroBreak'], i;
  for (i = 0; i < costKeys.length; i++)
    if (!h._totalCost[costKeys[i]]) h._totalCost[costKeys[i]] = { _items: {} };
  if (h._expeditionMaxLevel === undefined) h._expeditionMaxLevel = 0;
  if (h._gemstoneSuitId === undefined) h._gemstoneSuitId = 0;
  if (!h._linkTo) h._linkTo = [];
  if (h._linkFrom === undefined) h._linkFrom = '';
  if (h._resonanceType === undefined) h._resonanceType = 0;
  if (h._version === undefined) h._version = HERO_VERSION;
  return h;
}

function migrateHeros(st, refs) {
  var src = st.heros && st.heros._heros ? st.heros._heros : null;
  var out = {};
  if (!src || Object.keys(src).length === 0) {
    st.heros = buildHeros(refs);
    return;
  }
  var k, h, rekeyed = false;
  for (k in src) {
    h = migrateHeroEntry(src[k]);
    if (!h) { rekeyed = true; continue; }
    if (!isUuid(k) || k !== h._heroId) { out[h._heroId] = h; rekeyed = true; }
    else out[k] = h;
  }
  st.heros = st.heros && typeof st.heros === 'object' ? st.heros : {};
  st.heros._id = (st.heros._id && isUuid(st.heros._id)) ? st.heros._id : refs.userUuid;
  st.heros._heros = out;
  if (st.heros._maxPower === undefined) st.heros._maxPower = 0;
  if (st.heros._maxPowerChangeTime === undefined) st.heros._maxPowerChangeTime = 0;
  if (rekeyed && Object.keys(out).length === 0) st.heros = buildHeros(refs);
}

function migrateHangup(st, refs, now) {
  var fresh = buildHangup(refs, now), h = st.hangup;
  if (!h || typeof h !== 'object') { st.hangup = fresh; return; }
  if (h._id === undefined) h._id = refs.userUuid;
  if (h._lastGainTime !== undefined) h._lastGainTime = ms(h._lastGainTime); else h._lastGainTime = now;
  if (!h._waitGain) h._waitGain = { _items: {} };
  if (!h._waitRand) h._waitRand = { _items: {} };
  if (!h._actReward) h._actReward = { _items: {} };
  if (h._curLess === undefined || +h._curLess < 10000) h._curLess = 10101;
  if (h._maxPassLesson === undefined) h._maxPassLesson = 0;
  if (h._passLessonTime === undefined) h._passLessonTime = 0;
  if (h._maxPassChapter === undefined) h._maxPassChapter = 0;
  if (h._lastNormalGainTime !== undefined) h._lastNormalGainTime = ms(h._lastNormalGainTime); else h._lastNormalGainTime = now;
  if (h._lastRandGainTime !== undefined) h._lastRandGainTime = ms(h._lastRandGainTime); else h._lastRandGainTime = now;
  if (!h._haveGotChapterReward) h._haveGotChapterReward = {};
  if (h._firstGain === undefined) h._firstGain = true;
  if (h._clickGlobalWarBuffTag === undefined) h._clickGlobalWarBuffTag = '';
  if (h._buyFund === undefined) h._buyFund = false;
  if (!h._haveGotFundReward) h._haveGotFundReward = {};
  st.hangup = h;
}

function migrateTotalProps(st) {
  var t = st.totalProps;
  if (!t || !t._items || typeof t._items !== 'object') st.totalProps = buildTotalProps();
  var tp = st.totalProps, i, id;
  for (i = 0; i < BASE_ITEM_IDS.length; i++) {
    id = String(BASE_ITEM_IDS[i]);
    if (tp._items[id] === undefined)
      tp._items[id] = { _id: BASE_ITEM_IDS[i], _num: FRESH_BASE_ITEM_NUMS[id] };
    else if (tp._items[id]._num === undefined)
      tp._items[id]._num = FRESH_BASE_ITEM_NUMS[id];
  }
  var k;
  for (k in EXTRA_ITEM_NUMS) {
    if (tp._items[k] === undefined)
      tp._items[k] = { _id: parseInt(k, 10), _num: EXTRA_ITEM_NUMS[k] };
    else if (tp._items[k]._num === undefined)
      tp._items[k]._num = EXTRA_ITEM_NUMS[k];
  }
  /* sinkron user._attribute subset dasar mengikuti totalProps (bentuk produksi) */
  if (st.user && st.user._attribute && st.user._attribute._items) {
    for (i = 0; i < BASE_ITEM_IDS.length; i++) {
      id = String(BASE_ITEM_IDS[i]);
      st.user._attribute._items[id] = {
        _id: BASE_ITEM_IDS[i],
        _num: tp._items[id] ? tp._items[id]._num : FRESH_BASE_ITEM_NUMS[id]
      };
    }
  }
}

function migrateItemsArray(st, key) {
  var v = st[key];
  if (!v || typeof v !== 'object') { st[key] = buildImprint({ userUuid: st.__userUuid }); return; }
  if (v._items === undefined) v._items = [];
  else if (!(v._items instanceof Array)) {
    var arr = [], k;
    for (k in v._items) arr.push(v._items[k]);
    v._items = arr;
  }
  if (v._id === undefined) v._id = st.__userUuid;
}

function migrateSummon(st, refs) {
  var s = st.summon;
  if (!s || typeof s !== 'object') { st.summon = buildSummon(refs); return; }
  if (s._id === undefined) s._id = refs.userUuid;
  if (s._energy === undefined) s._energy = 0;
  if (s._haveCommonGuide === undefined) s._haveCommonGuide = false;
  if (s._haveSuperGuide === undefined) s._haveSuperGuide = false;
  if (s._canCommonFreeTime === undefined) s._canCommonFreeTime = 0;
  if (s._canSuperFreeTime === undefined) s._canSuperFreeTime = 0;
  if (!s._summonTimes) s._summonTimes = {};
  if (!s._logicInfo) s._logicInfo = {};
  if (s._firstDiamond10 === undefined) s._firstDiamond10 = true;
  if (!s._wishList) s._wishList = [];
  if (s._wishVersion === undefined) s._wishVersion = 0;
  st.summon = s;
}

function migrateDungeon(st, refs) {
  var d = st.dungeon;
  if (!d || !d._dungeons || typeof d._dungeons !== 'object') st.dungeon = buildDungeon(refs);
  var dd = st.dungeon._dungeons, i, key;
  for (i = 0; i < DUNGEON_TYPES.length; i++) {
    key = DUNGEON_TYPES[i];
    if (dd[key] === undefined) dd[key] = { _type: parseInt(key, 10), _lastLevel: 0, _curMaxLevel: 0 };
    else {
      if (dd[key]._type === undefined) dd[key]._type = parseInt(key, 10);
      if (dd[key]._lastLevel === undefined) dd[key]._lastLevel = 0;
      if (dd[key]._curMaxLevel === undefined) dd[key]._curMaxLevel = 0;
    }
  }
  if (st.dungeon._id === undefined) st.dungeon._id = refs.userUuid;
}

function migrateEquip(st, refs) {
  var e = st.equip;
  if (!e || typeof e !== 'object') { st.equip = buildEquip(refs); return; }
  if (!e._suits) e._suits = {};
  if (e._id === undefined) e._id = refs.userUuid;
  st.equip = e;
}

function migrateUserGuild(st, refs) {
  var g = st.userGuild;
  if (!g || typeof g !== 'object' || !g._tech) { st.userGuild = buildUserGuild(refs); return; }
  if (g._id === undefined) g._id = refs.userUuid;
  if (!g._satanGift) g._satanGift = { _exp: 0, _level: 1, _canRewardTime: {} };
  if (!g._tech['1']) g._tech['1'] = buildGuildTechGroup(GUILD_TECH_GROUP1);
  if (!g._tech['2']) g._tech['2'] = buildGuildTechGroup(GUILD_TECH_GROUP2);
  if (!g._tech['3']) g._tech['3'] = buildGuildTechGroup(GUILD_TECH_GROUP3);
  var groups = [g._tech['1'], g._tech['2'], g._tech['3']], gi, ti, ii, idList = [GUILD_TECH_GROUP1, GUILD_TECH_GROUP2, GUILD_TECH_GROUP3];
  for (gi = 0; gi < groups.length; gi++) {
    var grp = groups[gi];
    if (grp._firstRest === undefined) grp._firstRest = true;
    if (!grp._totalCost) grp._totalCost = { _items: {} };
    if (grp._totalLevel === undefined) grp._totalLevel = 0;
    if (!grp.techItems) grp.techItems = {};
    for (ii = 0; ii < idList[gi].length; ii++) {
      ti = idList[gi][ii];
      if (grp.techItems[ti] === undefined) grp.techItems[ti] = buildGuildTechItem();
      else {
        if (grp.techItems[ti]._level === undefined) grp.techItems[ti]._level = 0;
        if (!grp.techItems[ti]._attrs) grp.techItems[ti]._attrs = { _items: {} };
        if (grp.techItems[ti]._version === undefined) grp.techItems[ti]._version = GUILD_TECH_VERSION;
      }
    }
  }
  st.userGuild = g;
}

function migrateUserGuildPub(st, refs, now) {
  var p = st.userGuildPub;
  if (!p || typeof p !== 'object') { st.userGuildPub = buildUserGuildPub(refs, now); return; }
  if (p._id === undefined) p._id = refs.userUuid;
  if (p._guildId === undefined) p._guildId = '';
  if (p._haveReadBulletin === undefined) p._haveReadBulletin = false;
  if (!p._requestedGuild) p._requestedGuild = [];
  if (p._canJoinGuildTime === undefined) p._canJoinGuildTime = 0;
  if (p._createGuildCD === undefined) p._createGuildCD = false;
  if (p._ballWarJoin === undefined) p._ballWarJoin = false;
  if (p._lastRefreshTime === undefined) p._lastRefreshTime = now;
  st.userGuildPub = p;
}

function migrateGiftInfo(st, refs, now) {
  var g = st.giftInfo;
  if (!g || typeof g !== 'object') { st.giftInfo = buildGiftInfo(refs, now); return; }
  if (g._id === undefined) g._id = refs.userUuid;
  if (g._isBuyFund === undefined) g._isBuyFund = false;
  if (!g._levelGiftCount) g._levelGiftCount = {};
  if (!g._fundGiftCount) g._fundGiftCount = {};
  if (!g._fristRecharge) g._fristRecharge = { _canGetReward: false, _haveGotReward: false };
  if (g._fristRecharge._canGetReward === undefined) g._fristRecharge._canGetReward = false;
  if (g._fristRecharge._haveGotReward === undefined) g._fristRecharge._haveGotReward = false;
  if (!g._haveGotVipRewrd) g._haveGotVipRewrd = {};
  if (!g._buyVipGiftCount) g._buyVipGiftCount = {};
  if (!g._onlineGift) g._onlineGift = { _curId: 0, _nextTime: now + ONLINE_GIFT_DELAY };
  if (g._onlineGift._nextTime === undefined || g._onlineGift._nextTime === 0)
    g._onlineGift._nextTime = now + ONLINE_GIFT_DELAY;
  if (g._gotChannelWeeklyRewardTag === undefined) g._gotChannelWeeklyRewardTag = '';
  if (g._clickHonghuUrlTime === undefined) g._clickHonghuUrlTime = 0;
  if (g._gotBSAddToHomeReward === undefined) g._gotBSAddToHomeReward = false;
  st.giftInfo = g;
}

function migrateScheduleInfo(st, refs, now) {
  var fresh = buildScheduleInfo(refs, now), s = st.scheduleInfo;
  if (!s || typeof s !== 'object') { st.scheduleInfo = fresh; return; }
  mergeMissing(s, fresh);
  if (!s._dungeonTimes) s._dungeonTimes = {};
  if (!s._dungeonBuyTimesCount) s._dungeonBuyTimesCount = {};
  var i;
  for (i = 0; i < DUNGEON_TIMES_TYPES.length; i++) {
    if (s._dungeonTimes[DUNGEON_TIMES_TYPES[i]] === undefined)
      s._dungeonTimes[DUNGEON_TIMES_TYPES[i]] = 2;
    if (s._dungeonBuyTimesCount[DUNGEON_TIMES_TYPES[i]] === undefined)
      s._dungeonBuyTimesCount[DUNGEON_TIMES_TYPES[i]] = 0;
  }
  if (!s._giveHearts) s._giveHearts = [];
  if (!s._getHearts) s._getHearts = [];
  if (!s._likeRank) s._likeRank = {};
  if (!s._monthCardHaveGotReward) s._monthCardHaveGotReward = {};
  if (!s._commentedHeroes) s._commentedHeroes = {};
  if (!s._keyItemCount) s._keyItemCount = {};
  if (!s._teamDugeonUsedRobots) s._teamDugeonUsedRobots = [];
  if (!s._expeditionEvents) s._expeditionEvents = {};
  st.scheduleInfo = s;
}

function migrateTimesInfo(st) {
  var fresh = buildTimesInfo(), t = st.timesInfo;
  if (!t || typeof t !== 'object') { st.timesInfo = fresh; return; }
  mergeMissing(t, fresh);
  st.timesInfo = t;
}

function migrateSuperSkill(st, refs) {
  var s = st.superSkill;
  if (!s || !s._skills || typeof s._skills !== 'object') st.superSkill = buildSuperSkill(refs);
  if (st.superSkill._skills[String(STARTER_SUPER_SKILL)] === undefined)
    st.superSkill._skills[String(STARTER_SUPER_SKILL)] = {
      _skillId: STARTER_SUPER_SKILL, _level: 1, _needEvolve: false, _totalCost: { _items: {} }
    };
  if (st.superSkill._id === undefined) st.superSkill._id = refs.userUuid;
}

function migrateTraining(st, refs, now) {
  var t = st.training;
  if (!t || typeof t !== 'object') { st.training = buildTraining(refs, now); return; }
  if (t._id === undefined) t._id = refs.userUuid;
  if (t._type === undefined) t._type = 0;
  if (t._cfgId === undefined) t._cfgId = 0;
  if (t._questionId === undefined) t._questionId = 0;
  if (t._enemyId === undefined) t._enemyId = 0;
  if (!t._enemyHp) t._enemyHp = {};
  if (t._times === undefined) t._times = 10;
  if (t._timesStartRecover === undefined) t._timesStartRecover = now;
  st.training = t;
}

function migrateUserWar(st, refs) {
  var w = st.userWar;
  if (!w || typeof w !== 'object') { st.userWar = buildUserWar(refs); return; }
  if (w._id === undefined) w._id = refs.userUuid;
  if (w._session === undefined) w._session = 0;
  if (w._worldId === undefined) w._worldId = 0;
  if (w._areaId === undefined) w._areaId = 0;
  if (w._auditionWinCount === undefined) w._auditionWinCount = 0;
  if (!w._gotAuditionReward) w._gotAuditionReward = {};
  if (!w._bet) w._bet = {};
  if (w._liked === undefined) w._liked = false;
  if (w._championCount === undefined) w._championCount = 0;
  st.userWar = w;
}

function migrateHeadEffect(st, refs) {
  var h = st.headEffect;
  if (!h || typeof h !== 'object') { st.headEffect = buildHeadEffect(refs); return; }
  if (h._id === undefined) h._id = refs.userUuid;
  if (h._curBox === undefined) h._curBox = 0;
  if (h._curEffect === undefined) h._curEffect = 0;
  if (!h._effects) h._effects = [];
  st.headEffect = h;
}

function migrateUserBallWar(st, refs) {
  var b = st.userBallWar;
  if (!b || typeof b !== 'object') { st.userBallWar = buildUserBallWar(refs); return; }
  if (b._id === undefined) b._id = refs.userUuid;
  if (b._times === undefined) b._times = 0;
  if (b._timesStartRecover === undefined) b._timesStartRecover = 0;
  if (b._fieldId === undefined) b._fieldId = '';
  if (b._readRecordTime === undefined) b._readRecordTime = 0;
  if (b._nextCanFightTime === undefined) b._nextCanFightTime = 0;
  st.userBallWar = b;
}

function migrateExpedition(st, refs) {
  var e = st.expedition;
  if (!e || typeof e !== 'object') { st.expedition = buildExpedition(refs); return; }
  if (e._id === undefined) e._id = refs.userUuid;
  if (!e._passLesson) e._passLesson = { '1': 0, '2': 0, '3': 0 };
  if (!e._machines) e._machines = {};
  if (!e._collection) e._collection = [];
  if (!e._teams) e._teams = {};
  if (e._times === undefined) e._times = 10;
  if (e._timesStartRecover === undefined) e._timesStartRecover = 0;
  st.expedition = e;
}

function migrateRetrieve(st, refs) {
  var r = st.retrieve;
  if (!r || typeof r !== 'object') { st.retrieve = buildRetrieve(refs); return; }
  if (r._id === undefined) r._id = refs.userUuid;
  if (!r._finishDungeons) r._finishDungeons = {};
  if (r._calHangupTime === undefined) r._calHangupTime = 0;
  if (!r._retrieveHangupReward) r._retrieveHangupReward = { _items: {} };
  if (r._retrieveHangupTime === undefined) r._retrieveHangupTime = 0;
  if (!r._retrieveDungeons) r._retrieveDungeons = {};
  if (r._finishTime === undefined) r._finishTime = 0;
  st.retrieve = r;
}

function migrateBattleMedal(st, refs, now) {
  var b = st.battleMedal;
  if (!b || typeof b !== 'object') { st.battleMedal = buildBattleMedal(refs, now); return; }
  if (b._id === undefined) b._id = refs.userUuid;
  if (b._battleMedalId === undefined) b._battleMedalId = refs.medalUuid;
  if (b._cycle === undefined) b._cycle = 1;
  if (b._nextRefreshTime === undefined) b._nextRefreshTime = now + BATTLE_MEDAL_CYCLE;
  while (now >= b._nextRefreshTime) {       /* siklus medal lewat → maju siklus (semantik produksi) */
    b._cycle = (b._cycle || 1) + 1;
    b._nextRefreshTime += BATTLE_MEDAL_CYCLE;
  }
  if (b._level === undefined) b._level = 0;
  if (b._curExp === undefined) b._curExp = 0;
  if (b._openSuper === undefined) b._openSuper = false;
  if (!b._task) b._task = {};
  if (!b._levelReward) b._levelReward = {};
  if (!b._shopBuyTimes) b._shopBuyTimes = {};
  if (b._buyLevelCount === undefined) b._buyLevelCount = 0;
  st.battleMedal = b;
}

function migrateTeamTraining(st, refs) {
  var t = st.teamTraining;
  if (!t || typeof t !== 'object') { st.teamTraining = buildTeamTraining(refs); return; }
  if (t._id === undefined) t._id = refs.userUuid;
  if (!t._levels) t._levels = {};
  if (t._unlock === undefined) t._unlock = false;
  if (t._version === undefined) t._version = '';
  st.teamTraining = t;
}

function migrateHeroSkin(st, refs) {
  var h = st.heroSkin;
  if (!h || typeof h !== 'object') { st.heroSkin = buildHeroSkin(refs); return; }
  if (h._id === undefined) h._id = refs.userUuid;
  if (!h._skins) h._skins = {};
  if (!h._curSkin) h._curSkin = {};
  st.heroSkin = h;
}

function migrateChannelSpecial(st) {
  var fresh = buildChannelSpecial(), c = st.channelSpecial;
  if (!c || typeof c !== 'object') { st.channelSpecial = fresh; return; }
  mergeMissing(c, fresh);
  if (!c._hideHeroes) c._hideHeroes = [];
  if (!c._weeklyReward) c._weeklyReward = { _items: {} };
  if (!c._bsAddToHomeReward) c._bsAddToHomeReward = { _items: {} };
  st.channelSpecial = c;
}

function migrateTeamDungeonTask(st, refs, now) {
  var fresh = buildTeamDungeonTask(refs, now), t = st.teamDungeonTask;
  if (!t || !t._achievement) { st.teamDungeonTask = fresh; return; }
  var keys = ['101', '102', '103', '104', '105', '106', '107', '108'], i;
  for (i = 0; i < keys.length; i++) {
    if (t._achievement[keys[i]] === undefined)
      t._achievement[keys[i]] = fresh._achievement[keys[i]];
    else {
      if (t._achievement[keys[i]]._version === undefined)
        t._achievement[keys[i]]._version = TEAM_TASK_VERSIONS[keys[i]];
      if (!t._achievement[keys[i]]._tasks) t._achievement[keys[i]]._tasks = {};
      if (t._achievement[keys[i]]._type === undefined)
        t._achievement[keys[i]]._type = parseInt(keys[i], 10);
    }
  }
  if (t._dailyRefreshTime === undefined) t._dailyRefreshTime = now;
  if (!t._daily) t._daily = {};
  if (t._id === undefined) t._id = refs.userUuid;
  st.teamDungeonTask = t;
}

function migrateUserTopBattle(st, refs) {
  var t = st.userTopBattle;
  if (!t || typeof t !== 'object') { st.userTopBattle = buildUserTopBattle(refs); return; }
  if (t._id === undefined) t._id = refs.userUuid;
  if (!t._teams) t._teams = {};
  if (t._teamTag === undefined) t._teamTag = '';
  if (t._nextSetTeamTime === undefined) t._nextSetTeamTime = 0;
  if (t._lastPoint === undefined) t._lastPoint = 0;
  if (!t._history) t._history = [];
  if (!t._records) t._records = [];
  if (t._areaId === undefined) t._areaId = 0;
  if (t._season === undefined) t._season = 0;
  if (!t._bet) t._bet = {};
  if (t._liked === undefined) t._liked = false;
  if (!t._gotRankReward) t._gotRankReward = [];
  st.userTopBattle = t;
}

function migrateTimeTrial(st, refs, createTimeMs) {
  var t = st.timeTrial;
  if (!t || typeof t !== 'object') { st.timeTrial = buildTimeTrial(refs, createTimeMs); return; }
  if (t._id === undefined) t._id = refs.userUuid;
  if (!t._levelStars) t._levelStars = {};
  if (!t._gotStarReward) t._gotStarReward = {};
  if (t._totalStars === undefined) t._totalStars = 0;
  if (t._totalStarChangeTime === undefined) t._totalStarChangeTime = 0;
  if (t._haveTimes === undefined) t._haveTimes = 0;
  if (t._timesStartRecover === undefined) t._timesStartRecover = 0;
  if (t._startTime === undefined) t._startTime = createTimeMs - TIME_TRIAL_BACK;
  st.timeTrial = t;
}

function migrateUserYouTuberRecruit(st, refs) {
  var y = st.userYouTuberRecruit;
  if (!y || typeof y !== 'object') { st.userYouTuberRecruit = buildUserYouTuberRecruit(refs); return; }
  if (y._id === undefined) y._id = refs.userUuid;
  if (y._hasJoin === undefined) y._hasJoin = false;
  if (y._gotReward === undefined) y._gotReward = false;
  if (y._nextRefreshTime === undefined) y._nextRefreshTime = 0;
  if (y._mailAddr === undefined) y._mailAddr = '';
  if (y._joinTime === undefined) y._joinTime = 0;
  st.userYouTuberRecruit = y;
}

function migrateCheckin(st, refs, now) {
  var c = st.checkin;
  if (!c || typeof c !== 'object') { st.checkin = buildCheckin(refs, now); return; }
  if (c._id === undefined) c._id = refs.userUuid;
  if (!c._activeItem) c._activeItem = [1];
  if (c._curCycle === undefined) c._curCycle = 1;
  if (c._maxActiveDay === undefined) c._maxActiveDay = 1;
  if (c._lastActiveDate !== undefined) c._lastActiveDate = ms(c._lastActiveDate);
  else c._lastActiveDate = now;
  st.checkin = c;
}

function migrateCurMainTask(st) {
  var m = st.curMainTask;
  if (!m || typeof m !== 'object') { st.curMainTask = buildCurMainTask(); return; }
  var k, e;
  for (k in m) {
    e = m[k];
    if (!e || typeof e !== 'object') { delete m[k]; continue; }
    if (e._id === undefined) e._id = parseInt(k, 10);
    if (e._curCount === undefined) e._curCount = 0;
    if (e._targetCount === undefined && k === String(MAIN_TASK_FIRST)) e._targetCount = MAIN_TASK_TARGET;
    if (e._state === undefined) e._state = 1;
  }
  if (m[String(MAIN_TASK_FIRST)] === undefined) {
    m[String(MAIN_TASK_FIRST)] = {
      _id: MAIN_TASK_FIRST, _curCount: 0, _targetCount: MAIN_TASK_TARGET, _state: 1
    };
  }
  st.curMainTask = m;
}

/* MIGRASI PENUH — dipanggil bila st.__ver !== 28 */
function migrateAll(st, refs, now) {
  normalizeLegacyShapes(st);
  st.__userUuid = (st.user && st.user._id && isUuid(st.user._id)) ? st.user._id :
    (st.heros && st.heros._id && isUuid(st.heros._id)) ? st.heros._id : refs.userUuid;
  refs.userUuid = st.__userUuid;
  migrateUser(st, refs, now);
  migrateHeros(st, refs);
  migrateHangup(st, refs, now);
  migrateTotalProps(st);
  if (st.backpackLevel === undefined) st.backpackLevel = 1;
  migrateItemsArray(st, 'imprint');
  migrateItemsArray(st, 'weapon');
  migrateSummon(st, refs);
  migrateDungeon(st, refs);
  migrateEquip(st, refs);
  migrateUserGuild(st, refs);
  migrateUserGuildPub(st, refs, now);
  if (st.guildLevel === undefined) st.guildLevel = 0;
  if (st.guildTreasureMatchRet === undefined) st.guildTreasureMatchRet = 0;
  migrateGiftInfo(st, refs, now);
  if (!st.guide) st.guide = buildGuide(refs);
  if (!st.dragonEquiped) st.dragonEquiped = buildDragonEquiped();
  migrateScheduleInfo(st, refs, now);
  migrateTimesInfo(st);
  if (!st.lastTeam || !st.lastTeam._lastTeamInfo) {
    st.lastTeam = buildLastTeam(refs);
  } else if (st.lastTeam._id === undefined) st.lastTeam._id = refs.userUuid;
  migrateTraining(st, refs, now);
  migrateSuperSkill(st, refs);
  migrateUserWar(st, refs);
  migrateHeadEffect(st, refs);
  migrateUserBallWar(st, refs);
  migrateExpedition(st, refs);
  migrateRetrieve(st, refs);
  migrateBattleMedal(st, refs, now);
  migrateTeamTraining(st, refs);
  migrateHeroSkin(st, refs);
  migrateChannelSpecial(st);
  migrateTeamDungeonTask(st, refs, now);
  migrateUserTopBattle(st, refs);
  migrateTimeTrial(st, refs, st.user._createTime);
  migrateUserYouTuberRecruit(st, refs);
  migrateCheckin(st, refs, now);
  migrateCurMainTask(st);
  if (st.currency === undefined) st.currency = 'USD';
  if (st.cellgameHaveSetHero === undefined) st.cellgameHaveSetHero = false;
  if (st.heroImageVersion === undefined) st.heroImageVersion = 0;
  if (st.superImageVersion === undefined) st.superImageVersion = 0;
  if (st.templeLess === undefined) st.templeLess = 0;
  if (st.forbiddenChat === undefined) st.forbiddenChat = buildForbiddenChat();
  st.__ver = 28;
}

/* ===== STATE BARU PENUH ===== */
function freshState(refs, now) {
  var st = {};
  st.user = buildUser(refs, now);
  st.heros = buildHeros(refs);
  st.hangup = buildHangup(refs, now);
  st.totalProps = buildTotalProps();
  st.backpackLevel = 1;
  st.imprint = buildImprint(refs);
  st.weapon = buildWeapon(refs);
  st.summon = buildSummon(refs);
  st.dungeon = buildDungeon(refs);
  st.equip = buildEquip(refs);
  st.userGuild = buildUserGuild(refs);
  st.userGuildPub = buildUserGuildPub(refs, now);
  st.guildLevel = 0;
  st.guildTreasureMatchRet = 0;
  st.giftInfo = buildGiftInfo(refs, now);
  st.guide = buildGuide(refs);
  st.dragonEquiped = buildDragonEquiped();
  st.scheduleInfo = buildScheduleInfo(refs, now);
  st.timesInfo = buildTimesInfo();
  st.lastTeam = buildLastTeam(refs);
  st.training = buildTraining(refs, now);
  st.superSkill = buildSuperSkill(refs);
  st.userWar = buildUserWar(refs);
  st.headEffect = buildHeadEffect(refs);
  st.userBallWar = buildUserBallWar(refs);
  st.expedition = buildExpedition(refs);
  st.retrieve = buildRetrieve(refs);
  st.battleMedal = buildBattleMedal(refs, now);
  st.teamTraining = buildTeamTraining(refs);
  st.heroSkin = buildHeroSkin(refs);
  st.channelSpecial = buildChannelSpecial();
  st.teamDungeonTask = buildTeamDungeonTask(refs, now);
  st.userTopBattle = buildUserTopBattle(refs);
  st.forbiddenChat = buildForbiddenChat();
  st.timeTrial = buildTimeTrial(refs, refs.createTimeMs);
  st.userYouTuberRecruit = buildUserYouTuberRecruit(refs);
  st.checkin = buildCheckin(refs, now);
  st.curMainTask = buildCurMainTask();
  st.currency = 'USD';
  st.cellgameHaveSetHero = false;
  st.heroImageVersion = 0;
  st.superImageVersion = 0;
  st.templeLess = 0;
  st.__ver = 28;
  return st;
}

/* RESET HARIAN — perilaku produksi: kuota harian kembali penuh di pergantian hari.
   Tanpa ini kuota habis selamanya di offline (arena/karin/maha/dll mati hari ke-2). */
function dailyReset(st, now) {
  var today = new Date(now).toDateString();
  var s = st.scheduleInfo;
  if (st.__day === today) return false;
  st.__day = today;
  s._refreshTime = now;
  s._arenaAttackTimes = 5;
  s._arenaBuyTimesCount = 0;
  s._arenaHaveJoinToday = false;
  s._snakeResetTimes = 1;
  s._snakeSweepCount = 0;
  s._cellGameHaveGotReward = false;
  s._cellGameHaveTimes = 1;
  s._strongEnemyTimes = 6;
  s._strongEnemyBuyCount = 0;
  var i;
  for (i = 0; i < DUNGEON_TIMES_TYPES.length; i++) {
    s._dungeonTimes[DUNGEON_TIMES_TYPES[i]] = 2;
    s._dungeonBuyTimesCount[DUNGEON_TIMES_TYPES[i]] = 0;
  }
  s._karinBattleTimes = 10;
  s._karinBuyBattleTimesCount = 0;
  s._karinBuyFeetCount = 0;
  s._goldBuyCount = 0;
  s._entrustResetTimes = 1;
  s._mahaAttackTimes = 10;
  s._mahaBuyTimesCount = 0;
  s._mineResetTimes = 3;
  s._mineBuyResetTimesCount = 0;
  s._mineBuyStepCount = 0;
  s._guildBossTimes = 2;
  s._guildBossTimesBuyCount = 0;
  s._treasureTimes = 3;
  s._bossCptTimes = 3;
  s._bossCptBuyCount = 0;
  s._ballWarBuyCount = 0;
  s._mergeBossBuyCount = 0;
  s._topBattleTimes = 5;
  s._topBattleBuyCount = 0;
  s._timeTrialBuyTimesCount = 0;
  s._gravityTrialBuyTimesCount = 0;
  s._trainingBuyCount = 0;
  s._templeDailyReward = false;
  st.timesInfo.templeTimes = 10;
  st.timesInfo.templeTimesRecover = 0;
  st.timesInfo.karinFeet = 5;
  st.timesInfo.karinFeetRecover = 0;
  if (st.training) { st.training._times = 10; st.training._timesStartRecover = now; }
  if (st.teamDungeonTask) { st.teamDungeonTask._dailyRefreshTime = now; st.teamDungeonTask._daily = {}; }
  return true;
}

/* JENDELA EVENT — karin/timeTrial/teamDungeon: bila jendela terlewati, gulung maju
   (semantik produksi: server menggulung event; offline diulur agar selalu bisa main). */
function rollEventWindows(st, now) {
  if (!st.karinStartTime || !st.karinEndTime || now >= st.karinEndTime) {
    st.karinStartTime = now - KARIN_WINDOW_BACK;
    st.karinEndTime = now + KARIN_WINDOW_AHEAD;
  }
  if (!st.__timeTrialNextOpenTime || now >= st.__timeTrialNextOpenTime)
    st.__timeTrialNextOpenTime = now + TIME_TRIAL_AHEAD;
  if (!st.__teamDungeonOpenTime || now >= st.__teamDungeonOpenTime)
    st.__teamDungeonOpenTime = now + TEAM_DUNGEON_AHEAD;
}

module.exports = function (msg, ctx) {
  var t0 = Date.now(); /* r39: latency proses — masuk log sukses (format handler.process WIRE) */
  var cfg = ctx && ctx.allConfig || {};
  var dung = cfg['dungeon-server'] || { port: 9004 };
  var userId = String((msg && msg.userId) || '');
  var now = Date.now();
  var u = store.load(userId);
  var isNew = false;
  if (!u) {
    u = store.create(userId, {});
    isNew = true;
  }
  var refs = {
    userId: userId,
    userUuid: uuid(),
    heroUuid: uuid(),
    medalUuid: uuid(),
    nick: u.nickName && u.nickName !== userId ? u.nickName : 'New User' + hex(4),
    channel: u.channel || 'local',
    createTimeMs: ms(u.created)
  };
  var firstEnter = !(u.enterGameCount > 0);
  var st = u.state;
  var migrated28 = false;
  if (!st || st.__ver !== 28) {
    migrated28 = true;
    if (!st || typeof st !== 'object') st = freshState(refs, now);
    else {
      /* arsip keadaan lama sebelum migrasi — bisa dipulihkan owner bila perlu */
      try { store.savePart(userId, 'pre-r28', st); } catch (eM) { }
      migrateAll(st, refs, now);
    }
  }
  if (!refs.nick || refs.nick === userId) refs.nick = 'New User' + hex(4);
  /* identitas env-lokal selalu mengikuti login nyata perangkat ini */
  st.user._account = String(userId);
  st.user._channelId = refs.channel;
  var prevLogin = st.user._lastLoginTime;
  st.user._lastLoginTime = now;
  st.user._offlineTime = typeof prevLogin === 'number' && prevLogin > 0 ? prevLogin : now - 30;
  var resetDay = dailyReset(st, now);
  rollEventWindows(st, now);
  st.user._nickName = st.user._nickName || refs.nick;
  u.nickName = st.user._nickName;
  u.lastLogin = new Date(now).toISOString();
  u.state = st; /* state dipersist utuh — enter berikutnya mengembalikan state yang sama */
  u.enterGameCount = (u.enterGameCount || 0) + 1;
  try { store.save(u); } catch (e) { }

  /* RESPON — urutan field 1:1 capture produksi (79 field) + URL team lokal */
  var localTeamUrl = 'http://127.0.0.1:' + (dung.port || 9004);
  var r = {};
  r._arenaTeam = st._arenaTeam !== undefined ? st._arenaTeam : {};
  r._arenaSuper = st._arenaSuper !== undefined ? st._arenaSuper : [];
  r.user = st.user;
  r.heros = st.heros;
  r.hangup = st.hangup;
  r.totalProps = st.totalProps;
  r.backpackLevel = st.backpackLevel;
  r.imprint = st.imprint;
  r.weapon = st.weapon;
  r.summon = st.summon;
  r.dungeon = st.dungeon;
  r.equip = st.equip;
  r.userGuild = st.userGuild;
  r.userGuildPub = st.userGuildPub;
  r.guildLevel = st.guildLevel;
  r.guildTreasureMatchRet = st.guildTreasureMatchRet;
  r.onlineBulletin = [];
  r.giftInfo = st.giftInfo;
  r.guide = st.guide;
  r.summonLog = [];
  r.vipLog = [];
  r.cardLog = [];
  r.dragonEquiped = st.dragonEquiped;
  r.scheduleInfo = st.scheduleInfo;
  r.timesInfo = st.timesInfo;
  r.serverVersion = SERVER_VERSION;
  r.lastTeam = st.lastTeam;
  r.heroImageVersion = st.heroImageVersion;
  r.superImageVersion = st.superImageVersion;
  r.karinStartTime = st.karinStartTime;
  r.karinEndTime = st.karinEndTime;
  r.cellgameHaveSetHero = st.cellgameHaveSetHero;
  r.newUser = firstEnter || isNew;
  r.training = st.training;
  r.superSkill = st.superSkill;
  r.warInfo = null;
  r.userWar = st.userWar;
  r.globalWarBuffTag = st.globalWarBuffTag !== undefined ? st.globalWarBuffTag : '';
  r.globalWarLastRank = st.globalWarLastRank !== undefined ? st.globalWarLastRank : {};
  r.globalWarBuff = 0;
  r.globalWarBuffEndTime = 0;
  r.serverId = 1;
  r.mergedServers = [];
  r.headEffect = st.headEffect;
  r.userBallWar = st.userBallWar;
  r.ballWarState = 0;
  r.enableShowQQ = false;
  r.showQQVip = 0;
  r.showQQ = 0;
  r.showQQImg1 = '';
  r.showQQImg2 = '';
  r.showQQUrl = '';
  r.expedition = st.expedition;
  r.retrieve = st.retrieve;
  r.battleMedal = st.battleMedal;
  r.currency = st.currency;
  r.teamTraining = st.teamTraining;
  r.heroSkin = st.heroSkin;
  r.shopNewHeroes = st.shopNewHeroes !== undefined ? st.shopNewHeroes : {};
  r.channelSpecial = st.channelSpecial;
  r.hideHeroes = [];
  r.broadcastRecord = [];
  r.teamServerHttpUrl = localTeamUrl;
  r.teamDungeonOpenTime = st.__teamDungeonOpenTime;
  r.teamDungeonTask = st.teamDungeonTask;
  r.teamDungeonSplBcst = st.teamDungeonSplBcst !== undefined ? st.teamDungeonSplBcst : {};
  r.teamDungeonNormBcst = st.teamDungeonNormBcst !== undefined ? st.teamDungeonNormBcst : {};
  r.teamDungeonHideInfo = {};
  r.templeLess = st.templeLess;
  r.userTopBattle = st.userTopBattle;
  r.blacklist = [];
  r.forbiddenChat = st.forbiddenChat;
  r.timeTrial = st.timeTrial;
  r.timeTrialNextOpenTime = st.__timeTrialNextOpenTime;
  r.serverOpenDate = st.user._createTime;
  r.YouTuberRecruit = buildYouTuberRecruit();
  r.userYouTuberRecruit = st.userYouTuberRecruit;
  r.checkin = st.checkin;
  r.curMainTask = st.curMainTask;
  r.myTeamServerSocketUrl = localTeamUrl;

  /* jaminan bentuk minimum (migrasi tak lengkap tak boleh merobek kontrak) */
  if (r._arenaTeam === undefined || r._arenaTeam === null) r._arenaTeam = {};
  if (r.globalWarBuffTag === undefined) r.globalWarBuffTag = '';
  if (r.dragonEquiped === undefined) r.dragonEquiped = {};
  if (r.shopNewHeroes === undefined) r.shopNewHeroes = {};

  /* kontrak top-level + bentuk nested penuh — dijamin terlihat di log */
  var missing = [], mi;
  for (mi = 0; mi < PROD_FIELDS.length; mi++)
    if (r[PROD_FIELDS[mi]] === undefined) missing.push(PROD_FIELDS[mi]);
  var bad = deepCheck(r);
  var fvBad = r.newUser ? freshValueCheck(r) : [];
  var orderBad = checkFieldOrder(r);
  var bytes = JSON.stringify(r).length;
  var heroKeys = Object.keys(st.heros._heros);
  var heroDesc = [];
  var hi;
  for (hi = 0; hi < heroKeys.length && hi < 4; hi++) {
    var hh = st.heros._heros[heroKeys[hi]];
    heroDesc.push(hh._heroDisplayId + (hh._heroBaseAttr && hh._heroBaseAttr._level !== undefined ? ' lvl' + hh._heroBaseAttr._level : ''));
  }
  var taskKeys = Object.keys(st.curMainTask);
  var lvl = (st.totalProps._items[String(PLAYER_LEVEL_ITEM)] || {})._num;
  /* r42 — FORMAT CONTOH OWNER: "⚔️ [ main-server ] user.enterGame SUCCESS!!! · userId:1001 ·
     45ms · newUser:false · hero:[1205 lvl1] · curMainTask:[6001→10102] · level:1 — player enter
     game" — L1 persis contoh; L2 rincian kontrak tetap ada (owner r40: rincian jangan dipotong);
     kontrak error = baris ⚠️ terpisah di bawah. */
  entlog('user.enterGame SUCCESS!!! · userId:' + userId + ' · ' + (Date.now() - t0) + 'ms' +
    ' · newUser:' + (r.newUser ? 'true' : 'false') +
    ' · hero:[' + heroDesc.join(', ') + ']' +
    ' · curMainTask:[' + taskKeys.join(',') + (st.curMainTask[String(MAIN_TASK_FIRST)] ? '→' + st.curMainTask[String(MAIN_TASK_FIRST)]._targetCount : '') + ']' +
    ' · level:' + (lvl === undefined ? '?' : lvl) +
    ' — player enter game' +
    '\nfield:' + Object.keys(r).length + ' · data:' + (79 - missing.length) + '/79 · ' + (bytes / 1024).toFixed(1) + 'KB' +
    ' · item.102:' + (st.totalProps._items['102'] || {})._num +
    ' · item.131:' + (st.totalProps._items['131'] || {})._num +
    ' · lastTeam:' + Object.keys(st.lastTeam._lastTeamInfo || {}).length +
    ' · hangup._curLess:' + st.hangup._curLess +
    ' · __ver:28', false);
  if (missing.length)
    entlog('user.enterGame ERROR_DATA_NO_FIND · ' + missing.join(', ') + ' — enterGame 79 field check · client data fail', true);
  if (bad.length)
    entlog('user.enterGame ERROR_TYPE · ' + bad.slice(0, 12).map(consumerHint).join(' | ') + (bad.length > 12 ? ' | … +' + (bad.length - 12) : '') + ' — enterGame data type check · client data fail', true);
  if (fvBad.length)
    entlog('user.enterGame ERROR_INVALID · ' + fvBad.join(' | ') + ' — enterGame value check · client data fail', true);
  if (orderBad.length)
    entlog('user.enterGame ERROR_STATE_ERROR · ' + orderBad.join(', ') + ' — enterGame field order check · client data fail', true);
  return W.ok(r);
};
