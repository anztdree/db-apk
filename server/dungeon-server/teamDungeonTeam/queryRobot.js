
'use strict';
/* teamDungeonTeam.queryRobot — kontrak 1:1 dari klien ASLI (main.min_777039fc.js, 27 Des):
   TeamworkManager.getTodayRobot: ts.httpReqHandler(e.teamServerHttpUrl,
     {type:"teamDungeonTeam",action:"queryRobot"},function(t){e._robots={};
     for(var n in t._robots){var o=new TeamUserItem;o.deserialize(t._robots[n]),
     e._robots[n]=o}}) — lapisan HTTP httpReqHandler (bukan socket): POST
     "data=<JSON>" → amplop {ret:0,data:"<string JSON>",compress}.
   - Respons yang dibaca klien HANYA `_robots` = PETA entri TeamUserItem:
     TeamUserItem.deserialize: "_superSkill"→superSkill, "_teams"→teams, sisanya
     `_xxx`→xxx — field wire: _serverId,_oriServerId,_userId,_nickName,_headImage,
     _headEffect,_headBox,_guildName,_level,_vip,_superSkill,_totalPower.
   - OFFLINE: belum ada runtime tim dungeon (tidak ada robot harian) → `_robots`
     peta kosong — todayRobots={} (robo pemain tim tak tersedia). Tanpa field
     karangan. */
module.exports = function (msg, ctx) {
  return W.ok({ _robots: {} });
};
