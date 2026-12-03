# BAGIAN 93 — STUDI APK ASLI vs RELEASE-MOD (sumber: BINER, bukan dokumen lama)

Tanggal: 3 Des 2026 · Metode: unduh LFS original (`b308c44d…`, 104.945.181 B) +
mod v36 (`de97e3dd…`, 202.728.414 B) → unzip → bedah isi + dekripsi asset +
baca `main.min_777039fc.js`. SEMUA di bawah = fakta biner yang saya verifikasi
sendiri hari ini, bukan warisan catatan.

## 93.1 — BEDA BINER ORIGINAL vs MOD v36 (pola mod, 5 titik)

| # | FILE | ORIGINAL | MOD v36 | ARTI |
|---|------|----------|---------|------|
| 1 | `assets/config_BS.properties` | EntryPoint1/2 = base64 `https://configus.sjmobilegame.com/bs/db/android` + COS myqcloud | base64 `http://127.0.0.1:9527/bs/db/android` (4 entri) | URL config → server lokal 9527 |
| 2 | `assets/QHinfo` | `http://qsdk.t4game.com` | `http://127.0.0.1:9530` | URL SDK → server lokal 9530 |
| 3 | `classes.dex` | 6.697.104 B | 6.697.176 B (+72 B, area string bergeser) | patch v19 "airplane" (string region) |
| 4 | `classes2.dex` | TIDAK ADA | 247.276 B | server lokal (ServerCore + 6 listener + logger 4000) |
| 5 | `assets/server_root/` | TIDAK ADA | 2.759 file | **CERMIN CDN PENUH** — diekstraksi boot → android/data, dilayani server |

Assets game obfuscated (`assets/game/`, 2.524 file, onepiece-encrypted) —
**TIDAK DISentuuh sama sekali** oleh mod. Seluruh pengalihan dilakukan di
lapisan URL/config, bukan di isi game.

## 93.2 — SCHEMA ENKRIPSI ASSET (terverifikasi dekripsi langsung)

- magic `onepieceencrypts` @ byte 16..32 (16 byte pertama = header tiap varian),
  key @ 32..48 di-XOR `onepiecedecryptk`, payload XXTEA varian delta konstan
  (skrip `rebuild-src/scripts/onepiece_decrypt.py` — port smali, BENAR);
- `vvcc.bin` → JSON **peta nama asli→obfuscated** (1.944 entri,
  `/image/en/… → /absorb_sialoid/…`);
- `pschent_full_tired.bin` → **ZIP = all.zip CADANGAN versi 11220** (isi
  `js/` + `resource/json/` + `resource/language/`);
- `infoinfo.bin` → teks polos `voyage_fancy_radius|pschent_full_tired`.
- Versi JALAN sekarang: `server_root/bs/upgrade/all.zip` v11390 (resource
  versi 11220 hanya cadangan). base.zip = 31 MB base 110.

## 93.3 — ISI server_root (file BUKAN dex → semuanya bisa diedit live di android/data)

```
android/data/com.db.local/server/
├── bs/db/android/setting_BS_Android.bin   ← CONFIG BIN (XOR "DragonBall", 687 B)
├── bs/resource/properties/serversetting.json  ← loginserver + requireSDK
├── bs/index-native.html                    ← shell HTML (Log_Clean, ExternalInterface)
├── bs/manifest.json                        ← 7 js initial + 8 js game
├── bs/js/*.js                              ← termasuk main.min_777039fc.js (4.9 MB)
├── bs/upgrade/{base.zip,all.zip,upgrade.json,size.json,base.version=110,resource.version=11390}
├── bs/resource/{json/,properties/,assets/,language/,default.res.json,default.thm.json,gameEui.json}
├── main-server/ dungeon-server/ chat-server/ logs/   (ACK-gate + arsip NDJSON, v32+)
└── monitor/                                ← monitor site v37 TERPASANG (Bagian 37 — oke owner)
```

CONFIG BIN ter-decode (saya dekode XOR "DragonBall" sendiri):
```json
{ "url":"http://127.0.0.1:9528/bs/index-native.html?v=202109150935",
  "update":"http://127.0.0.1:9528/bs/upgrade",
  "loginServer":"http://127.0.0.1", "loginPort":9528, "loginWebPort":5050,
  "testMode":1, "checkTime":300, "tsUrl":"http://dragon.sjmobilegame.com:82/bs103/…",
  "tsLoginServer":"http://118.24.68.91:7003", … }
```

## 93.4 — PETA KAWAT GAME (dari main.min_777039fc.js, dibaca langsung)

1. **SHELL**: index-native.html → `ExternalInterface.call("startGame")` →
   egret runEglet; `Log_Clean=true` mematikan logger game
   (`egret.Logger.logLevel=OFF`) — mod membalik jadi `false` saat penyajian;
   console game memakai prefix `[Logger]`/`[TEST]` + toLocaleString.
2. **KONEKSI**: `io.connect(url,{reconnectionAttempts:10})`; event: connect,
   reconnect, reconnect_attempt, reconnect_error, reconnect_failed,
   connect_timeout, disconnect, error — semua melalui `Logger.showInfoLog`.
3. **VERIFY**: server kirim event `"verify"` (challenge) → client
   `(new TEA).encrypt(n,"verification")` → emit `"verify"` dengan ACK
   `{ret:0}`. Kunci XXTEA = literal `"verification"` (cocok TeaCrypt.java).
4. **PROTOKOL UTAMA**: `socket.emit("handler.process", payload, ack)` —
   payload = `{type, action, ...}`; ACK = `{ret, data, compress?, serverTime?,
   server0Time?}`; `data` = **JSON STRING** (opsional LZString UTF-16);
   ret≠0 → ErrorHandler.ShowErrorTips (ret "38" = reload, "22" = battle log).
5. **4 KLIEN**: loginClient (processHandlerWithLogin → loginserver 9528),
   mainClient (→ `serverItem.url` = 5051), chatClient, dungeonClient
   (`myTeamServerSocketUrl` → `serverItem.dungeonurl`).
6. **ALUR LOGIN**: GetServerList{userId,subChannel,channel} → ACK
   `serverList[]` + `history[]` → serverItem dipilih (url, serverId,
   worldRoomId, guildRoomId, teamChatRoomId, teamDungeonChatRoom) →
   SaveUserEnterInfo{accountToken,channelCode,subChannel} → clientEnterGame.
7. **enterGame** payload: `{type:"user",action:"enterGame",loginToken,userId,
   serverId,version:"1.0",language,gameVersion}`.

## 93.5 — KONTRAK DUNIA saveUserData (apa yang KURANG di v36 — akar dunia kosong)

`UserDataParser.saveUserData(e)` membaca kunci berikut dari `data` ACK
enterGame (versi v36 hanya mengirim 9 kunci kerangka):

```
currency · user{_id,_pwd,_nickName,_headImage,_lastLoginTime,_createTime,
  _bulletinVersions,_oriServerId,_nickChangeTimes}
hangup{_curLess,_maxPassLesson,_haveGotChapterReward,_maxPassChapter,
  _clickGlobalWarBuffTag,_buyFund,_haveGotFundReward}
globalWarBuffTag · globalWarLastRank · globalWarBuff · globalWarBuffEndTime
summon{_energy,_wishList,_wishVersion,_canCommonFreeTime,_canSuperFreeTime,
  _summonTimes}
backpack · sign · equip · counterpart · teamTechnology · teamTraining
superSkill · heroSkin · heros · team · mainTask · signIn
channelSpecial · scheduleInfo · cellgameHaveSetHero · dragonEquiped
vipLog · cardLog · guide · guildName · clickSystem{_clickSys}
giftInfo{_fristRecharge,_haveGotVipRewrd,_buyVipGiftCount,_onlineGift,
  _gotBSAddToHomeReward,_clickHonghuUrlTime}
monthCard · recharge · timesInfo · userDownloadReward{_isClick,_haveGotDlReward,
  _isBind,_haveGotBindReward}
YouTuberRecruit{_hidden} · userYouTuberRecruit · timeMachine
_arenaTeam · _arenaSuper · timeBonusInfo · onlineBulletin
karinStartTime · karinEndTime · serverVersion · serverOpenDate
lastTeam{_lastTeamInfo} · heroImageVersion · superImageVersion
training (padipata) · warInfo · userWar · serverId · headEffect
userBallWar · ballWarState · ballBroadcast · ballWarInfo{topMsg,point,signed,fieldId}
guildActivePoints · enableShowQQ/showQQ/showQQVip/showQQImg1/showQQImg2/showQQUrl
hideHeroes · expedition · timeTrial · timeTrialNextOpenTime · retrieve
battleMedal · shopNewHeroes · teamDungeon · teamServerHttpUrl
teamDungeonOpenTime · teamDungeonTask · teamDungeonSplBcst · teamDungeonNormBcst
teamDungeonHideInfo · teamDungeonInvitedFriends · myTeamServerSocketUrl
gemstone · questionnaires · resonance · TopBattle login · fastTeam
forbiddenChat · gravity · littleGame
```

→ INI JAWABAN "APA YANG KURANG": kunci yang belum ada di ACK = bagian dunia
yang masih kosong. Data statis game (json/) SUDAH LENGKAP di
`bs/resource/json/` — yang kosong hanya STATE PEMAIN (ACK).

## 93.6 — JAWABAN TIGA ARAHAN OWNER

### (a) POLA dari perbandingan APK (sudah di atas, 93.1) — pelajaran pola:
mod = URL-rewrite + mirror file + server tambahan; assets & logika game
asli TIDAK disentuh. Pola ini yang diikuti, bukan bypass.

### (b) DASHBOARD 4000 sebagai INSTRUMEN RE (bukan dashboard kosong)
Fokus v2 BUKAN sekadar tampilan: dashboard harus MENJAWAB "sampai mana dan
apa kurang" — karena itu:
1. **PANEL ACTION/ACK**: setiap `handler.process` → nama action, ret, ukuran
   data, durasi — tabel semua action yang PERNAH diminta game + status ACK
   (dijawab / DIAM / file hilang) → PETA MAJU-MUNDUR real-time.
2. **PANEL KONTRAK DUNIA**: daftar kunci saveUserData (93.5) × status
   (ADA/KOSONG/TIDAK ADA) di ACK enterGame terakhir + parser mana yang
   berhenti — dunia terlihat ISI-nya, bukan tebakan.
3. **SEHAT (pipa tangkapan)**: console wrap / io trap / jembatan / worker /
   watchdog / watcher — tiap pipa + baris buktinya (Bagian 92).
4. STREAM tanpa klik + NETWORK + ERROR + SESSI + ARSIP NDJSON (Bagian 92).
5. Mesin render: append penuh TANPA klik, pohon JSON untuk data ACK,
   virtual list supaya ribuan baris tetap mulus (akar "cetak tidak sempurna").

### (c) PERGANTIAN PORT AGAR JELAS — permukaan konfigurasi (fakta 93.3):
| PORT | KAWAT DI MANA | EDIT LIVE (android/data)? |
|------|---------------|---------------------------|
| 9528 | config bin `url`+`update`+`loginPort` | YA (setting_BS_Android.bin) |
| 5050 | config bin `loginWebPort` | YA (setting_BS_Android.bin) |
| 5051 | serverList ACK `serverItem.url` | YA (main-server/serverList.json — file ACK) |
| 4000 | LOGGER — TETAP (arahan owner) | konstanta dex |
| 9527 | config_BS.properties (APK) | TIDAK (perlu rebuild — sudah pas) |
| 9530 | QHinfo (APK) | TIDAK (perlu rebuild — sudah pas) |
→ Ganti port game-facing TIDAK PERLU rebuild dex bila file-file itu yang
disunting + ServerCore ikut bind (dex, satu pass). Saran: peta port baru
diberi nama jelas (LOGGER 4000 · CONFIG 9527 · CDN+LOGIN-SOCKET 9528 ·
LOGIN-NATIVE 5050 · MAIN 5051 · SDK 9530) dan ditampilkan di banner
dashboard + INFO panel (sudah dirancang 92.4).

## 93.7 — BATAS JUJUR
- Semua di atas = bacaan statis + dekripsi; BELUM ada uji jalan baru.
- classes.dex patch v19 belum dibedah byte-per-byte sampai nama metodenya
  (area string bergeser — kendala alat di lab; bisa lanjut bila owner minta).
- Rancangan dashboard v2 (Bagian 92+93) MENUNGGU OKE owner sebelum dex; lab
  sandbox boleh dibangun dulu untuk melihat bentuk jadi tanpa menyentuh APK.

— AKHIR BAGIAN 93.
