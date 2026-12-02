# PETA ACTION LENGKAP — hasil ekstraksi main.min_777039fc.js (offset verbatim, 2 Des 2026)

> Metode: semua send-site `.processHandler*(` dibedah — request `{type,action,...}` +
> body callback ACK (brace-balanced) → kunci yang DIBACA client dari ACK. 507 pasang
> statis + 18 send-site dinamis. Seed = `MainServerSeeds.java` → boot menulis ke
> `<serverRoot>/{main,dungeon,chat}-server/<type>/<action>.json` di ANDROID/DATA
> (satu tempat config — aturan folder oke owner; TIDAK di assets APK).

## ATURAN MESIN FILE-ACK (satu aturan untuk SEMUA action — tanpa kode per action)

| File | Perilaku |
|---|---|
| `<type>/<action>.json` berisi `{}` | DIAM (tanpa ACK) — client toast id10 setelah 10 dtk jika action itu buka LoadingPanel |
| berisi objek TANPA `ret` | dibungkus `43<id>[{"ret":0,"data":"<stringify isi>"}]` |
| berisi objek DENGAN `ret` | dikirim PERSIS (owner kontrol penuh; kunci `dataFile` di-resolve isi file `data/…` + serverTime/server0Time segar) |
| file TIDAK ADA (incl. action dinamis) | DIAM + wire verbatim masuk logs/ (kandidat file berikutnya) |


## MAIN-SERVER — 495 action, 60 type

### `YouTuber/` — 2 action

| action | kunci ACK dibaca client |
|---|---|
| `getYouTuberRecruitReward` | — |
| `joinYouTuberPlan` | — |
### `activity/` — 102 action

| action | kunci ACK dibaca client |
|---|---|
| `GAGetTaskReward` | — |
| `GAOpenBox` | `_record` |
| `GARoll` | — |
| `activityGetTaskReward` | — |
| `attackNienBeast` | — |
| `beStrongActiveActReward` | `_active` |
| `beStrongBuyDiscount` | — |
| `beStrongGiftActReward` | `_gift` |
| `beStrongRefreshDiscount` | `_discountItemId` |
| `blindBoxOpen` | `_uact` |
| `blindBoxRefresh` | `_uact` |
| `blindBoxShowRewards` | — |
| `buggyGetTaskReward` | — |
| `buggyTreasureNext` | `_uact` |
| `buggyTreasureRandom` | `_bigReward`, `_rewardId`, `_uact` |
| `bulmaPartyBuyGoods` | — |
| `buyDailyDiscount` | `prePayRet` |
| `buyFund` | `_buyTime`, `prePayRet` |
| `buyHeroSuperGift` | `prePayRet` |
| `buyNewServerGift` | — |
| `buySuperGift` | — |
| `buyTodayDiscount` | — |
| `costFeedback` | — |
| `cumulativeRechargeReward` | — |
| `dailyBigGiftReward` | — |
| `diamondShop` | `prePayRet` |
| `doubleElevenGetPayReward` | `_getRewardCount` |
| `entrustActReward` | — |
| `equipUp` | — |
| `friendBattleActReward` | — |
| `getActivityBrief` | `_acts` |
| `getActivityDetail` | `act`, `uact` |
| `getFundReward` | `_gotReward` |
| `getGrowActivityReward` | — |
| `getLanternBlessTaskReward` | — |
| `getLoginActivityExReward` | `_gotExRewards` |
| `getLoginActivityReward` | `_signedDay` |
| `getRank` | `_rank` |
| `gleaning` | `_gotItems` |
| `gleaningBuyTicket` | — |
| `goodHarvestsGetReward` | — |
| `heroGiftReward` | — |
| `heroHelpBuy` | `_linkHeroes`, `heroIds` |
| `heroOrangeReward` | — |
| `heroRewardBuyToken` | `prePayRet` |
| `heroRewardGetReward` | — |
| `imprintExtraction` | `imprintIds` |
| `imprintUpGetReward` | — |
| `imprintUpStudy` | `_changeInfo`, `_openType`, `_uact` |
| `karinActReward` | — |
| `karinRich` | `_changeInfo`, `_curTimes`, `_leftTimes`, `_rewardNum`, `_rewardRecords` |
| `karinRichTask` | — |
| `lanternBless` | `_blessRets` |
| `lanternBlessClickTip` | — |
| `luckEquipGetEquip` | `_uact` |
| `luckEquipGetReward` | — |
| `luckEquipPushEquip` | — |
| `luckEquipUp` | `_changeInfo`, `_openType`, `_uact` |
| `luckFeedbackGetBox` | `_curLuxuryLuckCount` |
| `luckFeedbackGetReward` | — |
| `luckyWheelGetReward` | — |
| `luckyWheelLottery` | `_count`, `_rdGroup`, `_rewardRecords` |
| `luxuryLuck` | `actId` |
| `marketActReward` | — |
| `merchantExchange` | `_exchangeCount`, `costGenkiIds`, `costImprintIds`, `costWeaponIds` |
| `mergeBossBuyTimes` | `_buyCount`, `_times` |
| `mergeBossInfo` | `_bossId`, `_curHp`, `_damageInfo`, `_totalHp` |
| `mergeBossStartBattle` | `_activePoints`, `_battleId`, `_battleResult`, `_memberDamage`, `_rightSuper`, `_rightTeam`, `_totalDamage`, `damage` |
| `newHeroChallenge` | `_battleId`, `_battleResult`, `_leftTeam`, `_rand`, `_rightTeam` |
| `newHeroChallengeLike` | — |
| `newHeroChallengeQueryHonorRoll` | — |
| `newHeroChallengeQueryWinRank` | `rank` |
| `newHeroRewardBuyGoods` | — |
| `newHeroRewardPropExchange` | — |
| `normalLuck` | `actId` |
| `queryCSRank` | — |
| `queryImprintTmpPower` | `_curImprintHeroId`, `_tmpPower` |
| `queryLanternBlessRecord` | `_records` |
| `queryWeaponCastRecord` | `_records` |
| `recharge3DayResign` | — |
| `recharge3DayReward` | — |
| `recharge3FinialReward` | — |
| `recharge7Reward` | — |
| `rechargeDailyReward` | — |
| `rechargeGiftReward` | — |
| `refreshImprint` | `_curImprintHeroId`, `_tmpPower` |
| `resetLanternBless` | `_changeInfo` |
| `shopBuy` | — |
| `singleRechargeReward` | — |
| `summonGiftReward` | — |
| `timeLimitPropExchange` | `uact` |
| `timeLimitPropReceive` | `uact` |
| `turnTable` | `_rdIds`, `_uact` |
| `turnTableGetReward` | — |
| `upsetBlindBox` | — |
| `userCertification` | `_uact` |
| `weaponCastGetReward` | — |
| `weaponCastLottery` | `_castMachine`, `_itemIndex`, `_userTask` |
| `whisFeastBlessExchange` | — |
| `whisFeastFoodFeedbackReward` | — |
| `whisFeastGetRankReward` | — |
| `whisFeastGivingFood` | `_blessCount`, `_likingCount` |
### `arena/` — 10 action

| action | kunci ACK dibaca client |
|---|---|
| `buy` | — |
| `getBattleRecord` | `_record` |
| `getDailyReward` | `_dailyRewardTag` |
| `getRank` | — |
| `getRecord` | — |
| `join` | `_arena`, `_dailyRank`, `_rank`, `_rewardTag` |
| `select` | — |
| `setTeam` | — |
| `startBattle` | `_arena`, `_battleId`, `_battleResult`, `_rand`, `_rightSuper`, `_rightTeam` |
| `topAward` | `_changeInfo` |
### `backpack/` — 5 action

| action | kunci ACK dibaca client |
|---|---|
| `openBox` | — |
| `plus` | `_level` |
| `randSummons` | — |
| `sell` | `_changeInfo` |
| `useItem` | — |
### `ballWar/` — 14 action

| action | kunci ACK dibaca client |
|---|---|
| `buyTimes` | `_ballWarBuyCount`, `_times`, `_timesStartRecover` |
| `checkHaveDefence` | `_haveDefence` |
| `getAreaInfo` | — |
| `getBriefInfo` | `_guilds` |
| `getFinishInfo` | `_guilds` |
| `getFlagOwnerInfo` | `_owner` |
| `getGuildMemberHonours` | `_rank` |
| `getPointRank` | `_rank` |
| `getRecord` | `_readRecordTime`, `_records` |
| `removeDefence` | — |
| `setDefence` | `_dragonBall`, `_success`, `_userBall` |
| `setTopMsg` | — |
| `signUpBallWar` | `label`, `sent` |
| `startBattle` | `_ballBattleRet`, `_battleRecord`, `_dragonBall`, `_userBall` |
### `battle/` — 1 action

| action | kunci ACK dibaca client |
|---|---|
| `getRandom` | `_rand` |
### `battleMedal/` — 7 action

| action | kunci ACK dibaca client |
|---|---|
| `buyLevel` | `_buyLevelCount`, `_level` |
| `buySuper` | `prePayRet` |
| `getAllLevelReward` | — |
| `getAllTaskReward` | `_addExp`, `_curExp`, `_level`, `_task` |
| `getLevelReward` | — |
| `shop` | `_buyTimes` |
| `taskReward` | `_curExp`, `_level` |
### `battleRecordCheck/` — 1 action

| action | kunci ACK dibaca client |
|---|---|
| `checkBattleRecord` | `label`, `sent` |
### `bossCompetition/` — 6 action

| action | kunci ACK dibaca client |
|---|---|
| `attackBoss` | `_battleId`, `_battleResult`, `_bossCptTimes`, `_rand`, `_rightSuper`, `_rightTeam`, `_totalDamage` |
| `attackOwner` | `_battleId`, `_battleResult`, `_rand`, `_rightSuper`, `_rightTeam` |
| `autoFight` | — |
| `buyTimes` | `_bossCptBuyCount`, `_bossCptTimes` |
| `getBossList` | `_bossList` |
| `getDetail` | — |
### `buryPoint/` — 1 action

| action | kunci ACK dibaca client |
|---|---|
| `guideBattle` | — |
### `cellGame/` — 8 action

| action | kunci ACK dibaca client |
|---|---|
| `checkBattleResult` | `_battleResult` |
| `getChest` | `_changeInfo` |
| `getInfo` | `_info` |
| `recoverHero` | — |
| `reset` | — |
| `resetCellGame` | — |
| `setTeam` | — |
| `startBattle` | `_battleId`, `_rightSuper`, `_rightTeam`, `_totalDamage` |
### `checkin/` — 1 action

| action | kunci ACK dibaca client |
|---|---|
| `checkin` | `_changeInfo` |
### `downloadReward/` — 2 action

| action | kunci ACK dibaca client |
|---|---|
| `clickDownload` | — |
| `getDownloadReward` | — |
### `dragon/` — 3 action

| action | kunci ACK dibaca client |
|---|---|
| `equip` | — |
| `handleExchangeResult` | `_heros` |
| `wish` | `_heros` |
### `dungeon/` — 4 action

| action | kunci ACK dibaca client |
|---|---|
| `buyCount` | — |
| `checkBattleResult` | `_battleResult`, `_changeInfo`, `_signs` |
| `startBattle` | `_battleId`, `_rightSuper`, `_rightTeam` |
| `sweep` | `times` |
### `entrust/` — 11 action

| action | kunci ACK dibaca client |
|---|---|
| `finishNow` | — |
| `getFriendHeros` | `_friendHeroes` |
| `getHelpReward` | `_changeInfo` |
| `getHelpRewardInfo` | `_entrustPub` |
| `getInfo` | `_model` |
| `getReward` | — |
| `refreshCurrent` | `_entrusts`, `_refreshCount` |
| `reset` | — |
| `setHelpFriendHero` | — |
| `startEntrust` | `_entrusts`, `_helpedFrieds` |
| `userEntrustBook` | — |
### `equip/` — 10 action

| action | kunci ACK dibaca client |
|---|---|
| `activeRing` | `heroId` |
| `activeWeapon` | `heroId` |
| `autoMerge` | — |
| `autoRingLevelUp` | `_equip`, `heroId` |
| `merge` | `_changItem` |
| `ringEvolve` | `_changeInfo`, `_equip`, `_openType`, `heroId` |
| `takeOff` | `_delStoneId`, `heroId` |
| `takeOffAuto` | `_delStoneIds`, `_takeOffStoneIds`, `heroId` |
| `wear` | `heroId` |
| `wearAuto` | `heroId` |
### `expedition/` — 12 action

| action | kunci ACK dibaca client |
|---|---|
| `checkBattleResult` | `_battleResult`, `_passLesson` |
| `clickExpedition` | — |
| `collection` | — |
| `delTeam` | — |
| `finishEvent` | — |
| `investigation` | `_newEvents` |
| `putInMachine` | `_addHeroes`, `_machine` |
| `quickFinishEvent` | `_expeditionSpeedUpCost` |
| `saveTeam` | `_teamId` |
| `startBattle` | `_battleId`, `_rightSuper`, `_rightTeam` |
| `startEvent` | `_event` |
| `takeOutMachine` | `_machine` |
### `friend/` — 16 action

| action | kunci ACK dibaca client |
|---|---|
| `addToBlacklist` | — |
| `applyFriend` | — |
| `autoGiveGetHeart` | — |
| `delFriend` | `friendId` |
| `findUserBrief` | `_headImage`, `_id`, `_level`, `_nickName` |
| `friendBattle` | `_battleId`, `_battleResult`, `_rand`, `_rightSuper`, `_rightTeam` |
| `friendServerAction` | `_brief`, `_msgs`, `_readTime` |
| `getApplyList` | — |
| `getFriendArenaDefenceTeam` | `_lastDenfenceSuperSkill`, `_team`, `_userBasic`, `friendId` |
| `getFriends` | — |
| `getHeart` | — |
| `giveHeart` | — |
| `handleApply` | — |
| `recommendBattleFriend` | `_recommendFriends` |
| `recommendFriend` | — |
| `removeBalcklist` | — |
### `gemstone/` — 4 action

| action | kunci ACK dibaca client |
|---|---|
| `appraisal` | `_heroSuitId`, `_heroTotalAttr`, `_stone` |
| `levelUp` | `_heroTotalAttr` |
| `takeOff` | `_delStoneId` |
| `wear` | `_delStoneIds`, `_heroSuitId` |
### `genki/` — 4 action

| action | kunci ACK dibaca client |
|---|---|
| `queryGenki` | `_genki` |
| `smelt` | — |
| `takeOff` | `heroId` |
| `wear` | `heroId` |
### `gift/` — 12 action

| action | kunci ACK dibaca client |
|---|---|
| `bsAddToHomeReward` | `_changeInfo` |
| `buyFund` | `prePayRet` |
| `buyGold` | `_changeInfo` |
| `buyVipGift` | `prePayRet` |
| `clickHonghuUrl` | `_clickHonghuUrlTime` |
| `getChannelWeeklyRewrd` | — |
| `getFrisetRechargeReward` | — |
| `getLevelReward` | `_fundGiftCount`, `_levelGiftCount` |
| `getOnlineGift` | `_onlineGift` |
| `getRewardInfo` | `_info` |
| `getVipReward` | — |
| `useActiveCode` | — |
### `gravity/` — 3 action

| action | kunci ACK dibaca client |
|---|---|
| `buyTimes` | `_gravityTrialBuyTimesCount` |
| `checkBattleResult` | `_battleResult` |
| `startBattle` | `_battleId`, `_leftSuper`, `_leftTeam`, `_rightSuper`, `_rightTeam` |
### `guide/` — 1 action

| action | kunci ACK dibaca client |
|---|---|
| `saveGuide` | — |
### `guild/` — 33 action

| action | kunci ACK dibaca client |
|---|---|
| `appointmentViceCaptain` | `_guildLog` |
| `buyBossTimes` | `times` |
| `changeGuildName` | — |
| `checkPropaganda` | `_nextPropaganda` |
| `createGuild` | `_guildInfo` |
| `getGuildBossInfo` | — |
| `getGuildByIdOrName` | `_guild` |
| `getGuildDetail` | `_guildInfo` |
| `getGuildList` | — |
| `getGuildLog` | `_logs` |
| `getMembers` | `_bulletin`, `_des`, `_icon`, `_leftExp`, `_level`, `_name` |
| `getRequestMembers` | `_limitLevel`, `_needAgree` |
| `getSatanGift` | `_activePoint`, `_canRewardTime`, `_changeInfo`, `_exp`, `_level` |
| `getTreasureInfo` | — |
| `getTreasurePoint` | — |
| `guildSign` | `_activePoint`, `_changeInfo`, `_guildLeftExp`, `_guildLevel`, `_guildLog` |
| `handleRequest` | `_guildLog` |
| `impeachCaptain` | `_guildLog` |
| `kickOut` | `_guildLog` |
| `quitGuild` | `_canJoinGuildTime` |
| `readBulletin` | — |
| `relieveViceCaptain` | `_guildLog` |
| `requestGuild` | `_requestSuccessCount` |
| `resetTech` | `_updateAttrs` |
| `startBoss` | `_battleId`, `_guildBossTimes`, `_rightSuper`, `_rightTeam`, `_totalDamage` |
| `transferCaptain` | `_guildLog` |
| `treasureStartBattle` | `_activePoints`, `_award`, `_battleId`, `_battleResult`, `_coin`, `_rand`, `_rightSuper`, `_rightTeam` |
| `updateBulletin` | — |
| `updateDes` | — |
| `updateGuildIcon` | — |
| `updateRequestCondition` | — |
| `updateTreasureDefenceTeam` | — |
| `upgradeTech` | `_updateAttrs` |
### `hangup/` — 6 action

| action | kunci ACK dibaca client |
|---|---|
| `checkBattleResult` | `_battleResult`, `_changeInfo`, `_curLess`, `_maxPassChapter`, `_maxPassLesson` |
| `gain` | `_changeInfo`, `_clickGlobalWarBuffTag`, `_exCount`, `_lastGainTime` |
| `getChapterReward` | — |
| `nextChapter` | `_curLess` |
| `saveGuideTeam` | `_battleResult`, `_changeInfo`, `_curLess`, `_maxPassLesson` |
| `startGeneral` | `_battleId`, `_rightSuper`, `_rightTeam` |
### `hero/` — 20 action

| action | kunci ACK dibaca client |
|---|---|
| `activeHeroBreak` | — |
| `activeSkill` | — |
| `activeSkin` | — |
| `autoHeroBreak` | `_changeInfo`, `_openType` |
| `autoLevelUp` | `_equip`, `heroId` |
| `cancelQigong` | — |
| `evolve` | `_changeInfo`, `_openType` |
| `getAttrs` | — |
| `heroBreak` | `_changeInfo`, `_openType` |
| `inherit` | `fromHeroId` |
| `qigong` | — |
| `queryArenaHeroEquipInfo` | — |
| `queryHeroEquipInfo` | — |
| `reborn` | `_linkHeroes` |
| `rebornSelfBreak` | — |
| `resolve` | `_linkHeroes` |
| `saveQigong` | — |
| `splitHero` | `_linkHeroes` |
| `useSkin` | `_totalAttrs` |
| `wakeUp` | `_changeInfo`, `_totalTalent`, `heroId`, `heros` |
### `heroImage/` — 6 action

| action | kunci ACK dibaca client |
|---|---|
| `addComment` | `_comment` |
| `getAll` | — |
| `getComments` | `_avgScore`, `_comments`, `_end` |
| `likeComment` | — |
| `readHeroVersion` | — |
| `unlikeComment` | — |
### `imprint/` — 10 action

| action | kunci ACK dibaca client |
|---|---|
| `addAttr` | `_curRdNum`, `_heroTotalAttr`, `_newAttr`, `imprintId`, `viceAttrId` |
| `autoTakeOff` | `heroId` |
| `autoWear` | `heroId` |
| `decompose` | — |
| `merge` | — |
| `queryImprint` | `_imprint` |
| `reborn` | — |
| `starUp` | `_changeInfo`, `_openType`, `heroId` |
| `takeOff` | `heroId`, `imprintId` |
| `wear` | `heroId` |
### `littleGame/` — 3 action

| action | kunci ACK dibaca client |
|---|---|
| `click` | `_clickTime` |
| `getBattleReward` | — |
| `getChapterReward` | — |
### `maha/` — 6 action

| action | kunci ACK dibaca client |
|---|---|
| `buyTimes` | — |
| `friendBattle` | `_battleAward`, `_battleId`, `_battleResult`, `_changeInfo`, `_killAward`, `_rand`, `_rightSuper`, `_rightTeam`, `_totalDamage` |
| `getFriend` | `_boss`, `_friend` |
| `join` | `_boss`, `_maha` |
| `risk` | `_boss`, `_maha` |
| `startBattle` | `_battleAward`, `_battleId`, `_battleResult`, `_changeInfo`, `_killAward`, `_rand`, `_rightSuper`, `_rightTeam`, `_totalDamage` |
### `mail/` — 6 action

| action | kunci ACK dibaca client |
|---|---|
| `autoDelMail` | `_delMail` |
| `delMail` | — |
| `getAllReward` | `_addHeroes`, `_addSigns`, `_addWeapons`, `_changeInfo` |
| `getMailList` | `_mails` |
| `getReward` | — |
| `readMail` | `_mail` |
### `market/` — 1 action

| action | kunci ACK dibaca client |
|---|---|
| `getInfo` | `_market` |
### `mine/` — 7 action

| action | kunci ACK dibaca client |
|---|---|
| `buyStep` | `_leftStep`, `_stepRecoverTime` |
| `getChest` | — |
| `getInfo` | `_model` |
| `move` | — |
| `openAll` | `_leftStep`, `_stepRecoverTime` |
| `resetCurLevel` | `_mineBuyResetTimesCount`, `_mineResetTimes`, `_model` |
| `startBattle` | `_battleId`, `_battleResult`, `_rand`, `_rightSuper`, `_rightTeam` |
### `monthCard/` — 2 action

| action | kunci ACK dibaca client |
|---|---|
| `buyCard` | `prePayRet` |
| `getReward` | — |
### `questionnaire/` — 1 action

| action | kunci ACK dibaca client |
|---|---|
| `submitQuestionnaire` | — |
### `rank/` — 2 action

| action | kunci ACK dibaca client |
|---|---|
| `getRank` | `_rank` |
| `like` | `_changeInfo` |
### `recharge/` — 1 action

| action | kunci ACK dibaca client |
|---|---|
| `recharge` | `prePayRet` |
### `resonance/` — 5 action

| action | kunci ACK dibaca client |
|---|---|
| `buySeat` | `_buySeatCount`, `_cabinDiamondSeat`, `_cabinSpecialSeat` |
| `clearSeatCD` | `_nextCanPutTime` |
| `putChild` | `_totalTalent` |
| `removeChild` | — |
| `setMainHero` | `_linkHeroes`, `_totalTalent` |
### `retrieve/` — 2 action

| action | kunci ACK dibaca client |
|---|---|
| `dungeonReward` | `_dungeonTimes` |
| `hangupReward` | — |
### `shop/` — 4 action

| action | kunci ACK dibaca client |
|---|---|
| `buy` | `_buyTime` |
| `getInfo` | `_shop` |
| `readNew` | `_newHeroes` |
| `refresh` | `_shop` |
### `snake/` — 8 action

| action | kunci ACK dibaca client |
|---|---|
| `awardBox` | `_changeInfo` |
| `getAllBoxReward` | `_changeInfo` |
| `getEnemyInfo` | — |
| `getSnakeInfo` | — |
| `recoverHero` | — |
| `reset` | — |
| `startBattle` | `_battleId`, `_battleResult`, `_leftTeam`, `_rand`, `_rightSuper`, `_rightTeam` |
| `sweep` | `_changeInfo` |
### `strongEnemy/` — 5 action

| action | kunci ACK dibaca client |
|---|---|
| `buyTimes` | `_buyCount`, `_times` |
| `checkBattleResult` | `_battleResult`, `_bossHp`, `_selfRank`, `_times` |
| `getInfo` | `_firstUsers`, `_info` |
| `getRankInfo` | — |
| `startBattle` | `_battleId`, `_rightSuper`, `_rightTeam`, `_totalDamage` |
### `summon/` — 6 action

| action | kunci ACK dibaca client |
|---|---|
| `readWishList` | `label`, `sent` |
| `setWishList` | `wishList` |
| `summonEnergy` | `justShowPage` |
| `summonOne` | — |
| `summonOneFree` | — |
| `summonTen` | — |
### `superSkill/` — 5 action

| action | kunci ACK dibaca client |
|---|---|
| `activeSuperSkill` | — |
| `autoLevelUpSuperSkill` | `_changeInfo`, `_openType`, `_skill` |
| `evolveSuperSkill` | `_skill` |
| `levelUpSuperSkill` | `_changeInfo`, `_openType`, `_skill` |
| `resetSuperSkill` | `_skill` |
### `task/` — 2 action

| action | kunci ACK dibaca client |
|---|---|
| `getReward` | `_finishTasks`, `_nextTask`, `_nextTasks` |
| `queryTask` | `_tasks` |
### `teamDungeonGame/` — 19 action

| action | kunci ACK dibaca client |
|---|---|
| `addRobot` | — |
| `apply` | — |
| `autoApply` | `_joinTeam` |
| `createTeam` | `_canCreateTeamTime`, `_chatRoomId`, `_teamId`, `_teamServerSocketUrl` |
| `getAchReward` | — |
| `getAllReward` | — |
| `getDailyTaskReward` | — |
| `getReward` | — |
| `queryKillRank` | — |
| `queryMyApplyList` | `_teams` |
| `queryMyRecord` | — |
| `queryTeam` | `_myTeam`, `_teams` |
| `queryTeamByDisplayId` | `_team` |
| `queryTeamById` | `_team` |
| `queryTeamMembers` | `_members` |
| `queryTeamsMember` | — |
| `queryUserTeam` | `_uinfo` |
| `quitTeam` | — |
| `setTeamDungeonTeam` | — |
### `teamTraining/` — 4 action

| action | kunci ACK dibaca client |
|---|---|
| `autoTraining` | `_model`, `_updateAttrs` |
| `reborn` | `_model`, `_updateAttrs` |
| `training` | `_model`, `_updateAttrs` |
| `unlock` | `_model` |
### `timeBonus/` — 2 action

| action | kunci ACK dibaca client |
|---|---|
| `buyBonus` | `prePayRet` |
| `triggerLackOfGoldBonus` | `_openType` |
### `timeMachine/` — 4 action

| action | kunci ACK dibaca client |
|---|---|
| `checkBattleResult` | `_battleResult` |
| `getReward` | — |
| `start` | `_item` |
| `startBoss` | `_battleId`, `_rightSuper`, `_rightTeam` |
### `timeTrial/` — 6 action

| action | kunci ACK dibaca client |
|---|---|
| `buyTimes` | `times` |
| `checkBattleResult` | `_battleResult` |
| `getPassRank` | — |
| `getStarReward` | — |
| `getTimeTrialHeroPower` | `_powerInfo` |
| `startBattle` | `_battleId`, `_leftSuper`, `_leftTeam`, `_rightSuper`, `_rightTeam` |
### `topBattle/` — 18 action

| action | kunci ACK dibaca client |
|---|---|
| `bet` | `_bet` |
| `buyTimes` | `_buyCount`, `_times` |
| `getBattleRecord` | `_record` |
| `getBetReward` | — |
| `getRankReward` | `_gotRankReward` |
| `getTeamInfo` | — |
| `getTopBattleRecord` | `_record` |
| `like` | `_likeCount` |
| `queryBackupTeam` | `_teamInfo` |
| `queryBackupTeamEquip` | — |
| `queryHistory` | `_topUsers` |
| `queryHistoryList` | `_histories` |
| `queryRank` | `_rank` |
| `queryUserHistory` | `_history` |
| `setTeam` | — |
| `startBattle` | `_battleRecords`, `_userRecord` |
| `startSeason` | `_point` |
| `tryMatch` | `_matchUsersPonit`, `_matched`, `_matchedTeamInfo`, `_selfPoint` |
### `tower/` — 11 action

| action | kunci ACK dibaca client |
|---|---|
| `autoGetEventsReward` | `_changeInfo`, `_times` |
| `buyBattleTimes` | — |
| `buyClimbTimes` | — |
| `climb` | — |
| `getAllRank` | — |
| `getFeetInfo` | `_feetStartRecover`, `_feetTimes` |
| `getLocalRank` | — |
| `openBox` | `_changeInfo` |
| `openKarin` | — |
| `openTimesEvent` | — |
| `startBattle` | `_battleId`, `_battleResult`, `_rand`, `_rightSuper`, `_rightTeam` |
### `training/` — 7 action

| action | kunci ACK dibaca client |
|---|---|
| `answer` | `_right` |
| `buyTimes` | `_trainingBuyCount` |
| `checkBattleResult` | `_battleResult`, `_model` |
| `getLog` | — |
| `move` | — |
| `runAway` | — |
| `startBattle` | `_battleId`, `_rightSuper`, `_rightTeam` |
### `trial/` — 5 action

| action | kunci ACK dibaca client |
|---|---|
| `checkBattleResult` | `_battleResult` |
| `getDailyReward` | — |
| `getState` | — |
| `startBattle` | `_battleId`, `_rightSuper`, `_rightTeam` |
| `vipBuy` | — |
### `user/` — 13 action

| action | kunci ACK dibaca client |
|---|---|
| `changeHeadBox` | — |
| `changeHeadImage` | — |
| `changeNickName` | — |
| `clickSystem` | — |
| `enterGame` | `broadcastRecord` |
| `exitGame` | — |
| `getBulletinBrief` | `_brief` |
| `queryPlayerHeadIcon` | — |
| `readBulletin` | — |
| `registChat` | `_chatServerUrl`, `_guildRoomId`, `_success`, `_teamChatRoom`, `_teamDungeonChatRoom`, `_worldRoomId` |
| `saveFastTeam` | — |
| `setFastTeamName` | — |
| `suggest` | — |
### `userMsg/` — 5 action

| action | kunci ACK dibaca client |
|---|---|
| `delFriendMsg` | `friendId` |
| `getMsg` | `_msgs` |
| `getMsgList` | `_brief` |
| `readMsg` | `_readTime` |
| `sendMsg` | `_selfMsg`, `friendId` |
### `vipMarket/` — 1 action

| action | kunci ACK dibaca client |
|---|---|
| `getInfo` | `_market` |
### `war/` — 12 action

| action | kunci ACK dibaca client |
|---|---|
| `bet` | `_bet` |
| `getAuditionInfo` | — |
| `getAuditionRank` | — |
| `getAuditionReward` | `_gotAuditionReward` |
| `getBattleRecord` | `_record` |
| `getBetReward` | — |
| `getChampionRank` | — |
| `getSignUpInfo` | — |
| `getTeamInfo` | `_attacker`, `_defencer`, `_failOdds`, `_winOdds` |
| `getUserTeam` | `_teamInfo` |
| `like` | — |
| `signUp` | `_userWar` |
### `weapon/` — 7 action

| action | kunci ACK dibaca client |
|---|---|
| `levelUpHalo` | — |
| `merge` | — |
| `reborn` | — |
| `resolve` | `_changeItem` |
| `takeOff` | `heroId` |
| `upgrade` | `_changeInfo`, `_openType`, `heroId` |
| `wear` | `heroId` |


## DUNGEON-SERVER — 7 action, 1 type

### `teamDungeonTeam/` — 7 action

| action | kunci ACK dibaca client |
|---|---|
| `agree` | — |
| `changeAutoJoinCondition` | `autoJoin`, `condition` |
| `changePos` | — |
| `clientConnect` | `_teamInfo`, `_usersInfo` |
| `queryUserTeam` | `_uinfo` |
| `refreshApplyList` | `_applyUsers`, `_userBrief` |
| `startBattle` | — |


## CHAT-SERVER — 5 action, 1 type

### `chat/` — 5 action

| action | kunci ACK dibaca client |
|---|---|
| `getRecord` | `_record` |
| `joinRoom` | — |
| `leaveRoom` | — |
| `login` | — |
| `sendMsg` | `_time` |

## SEND-SITE DINAMIS (action dari variabel — dilayani aturan file-hilang + log verbatim)

`action` dibangun runtime; nama muncul di logs/ saat pemain memicu. 12 site main-server:
ekspedisi (`type:"expedition"` + `action:t` machineId), battle (objek `m` pre-built GUILDBOSS),
war (`{type:n.type,action:n.action}`), activity handleRefreshImprintResult (pre-built),
imprint level (`action:e`), market refresh (`type:o` market/vipMarket + `action:"refresh"`),
privilege task (pre-built), fblike/iosComment (`action:a`).
6 site login-server = 6 action yang SUDAH DIVERIFIKASI live (GetServerList, LoginAnnounce,
SaveHistory, SaveLanguage, SaveUserEnterInfo, loginGame) — di `login-server/` (v31).
