
'use strict';
/* teamDungeonTeam.queryTodayMap — kontrak 1:1 dari klien ASLI (main.min_777039fc.js, 27 Des):
   TeamworkManager.getTodayMaps: ts.httpReqHandler(e.teamServerHttpUrl,
     {type:"teamDungeonTeam",action:"queryTodayMap"},function(t){e._todayMaps=t._maps},
     void 0,!0) — lewat lapisan HTTP httpReqHandler klien (bukan socket): POST
     "data=<JSON>" → amplop {ret:0,data:"<string JSON>",compress} → 0===ret:
     parse(data) → callback.
   - Respons yang dibaca klien HANYA `_maps` = PETA per dungeonId; pemakaian
     (TeamworkBossInfo.setBaseMapInfoGroup): i=todayMaps[n.dungeonId]; for(l in i.map)
     cells = i.map[l][m] {type:TD_CELL_TYPE,…}; i.items = butir peta.
   - OFFLINE: belum ada runtime tim dungeon (server belum menyusun peta harian) →
     `_maps` peta kosong — todayMaps={} (ruang pertarungan tim tak terjangkau
     tanpa tim). Tanpa field karangan. */
module.exports = function (msg, ctx) {
  return W.ok({ _maps: {} });
};
