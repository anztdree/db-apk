
'use strict';
/* teamDungeonGame.queryMyRecord — kontrak 1:1 dari klien ASLI (main.min_777039fc.js, 27 Des):
   TeamworkManager.queryMyDungeonTeamRecord: ts.processHandler({type:"teamDungeonGame",
     action:"queryMyRecord",userId:UserInfoSingleton.getInstance().userId},function(n){
     e.getInstance().saveMyDungeonRecord(n),t&&t()},function(){Logger.serverDebugLog("查询我的记录失败")})
   — dipanggil klien setelah enterGame (teamServerHttpUrl && …queryMyDungeonTeamRecord())
     dan saat daftar Rekam Pertarungan tim dungeon dibuka (initAll → queryMyRecord).
   saveMyDungeonRecord: t.records=[];for(var n in e._records){var o=new UserTeamRecordItem;
     o.deserialize(e._records[n]),t.records.push(o)} — respons yang dibaca klien HANYA
     `_records` = ARRAY entri UserTeamRecordItem:
     _teamId,_mapId,_dungeonId,_teamServerId,_gotReward,_gotCaptainReward,_isCaptain,
     _captainName,_win,_gotBox[],_time + kunci literal teamServerHttpUrl
     (deserialize: "teamServerHttpUrl"==t → this.teamServerHttpUrl=n — URL server tim
     untuk membuka ulang pertarungan dari rekaman). Red dot: n.win && (!n.gotReward ||
     n.isCaptain && !n.gotCaptainReward).
   - OFFLINE: belum ada runtime pertarungan tim (server belum menyimpan rekaman) →
     `_records` ARRAY kosong — klien: records=[] → emptyGroup tampil (daftar kosong,
     bukan error). Tanpa field karangan. */
module.exports = function (msg, ctx) {
  if (msg.userId === undefined) return { ret: 8, data: '', compress: false }; /* ERROR_LACK_PARAM id=8 */
  return W.ok({ _records: [] });
};
