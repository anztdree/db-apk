
'use strict';
/* chat.getRecord — kontrak 1:1 dari klien ASLI (main.min_777039fc.js, grep 26 Des):
   BroadcastSingleton.getTeamDungeonInfoRecord: ruang = teamDungeonChatRoom;
     ts.processHandlerWithChat({type:"chat",action:"getRecord",userId,roomId,
       startTime:t.teamDungeonInfoStartTime,version:"1.0"},
       function(t){ for(var n in t._record){ ChatDataBaseClass.getData(t._record[n])
         → setSystemInfoArray(o) → ts.chatNotifyData(o) } })
   - startTime = _time entri terakhir yang klien pegang (naik sendiri saat entri
     WORLD_TEAM lebih baru) → kirim HANYA entri _time > startTime (incremental);
     startTime 0 / tidak ada = entri terakhir (cap 60 — klien simpan maks 60/kind).
   - _record = PETA entri (kunci tak dibaca klien); entri tanpa _type dibuang
     klien — entri simpanan sendMsg selalu punya _type. */
module.exports = function (msg, ctx) {
  var room = String((msg && msg.roomId) || '');
  if (!room) return { ret: 8, data: '', compress: false }; /* ERROR_LACK_PARAM — errorDefine.json id=8 */
  var hist = (ctx && ctx.history) || (ctx && (ctx.history = {}));
  var list = hist[room] || (hist[room] = []);
  var st = typeof msg.startTime === 'number' ? msg.startTime : 0;
  var rec = {}, n = 0;
  for (var i = 0; i < list.length; i++) {
    if (st > 0 && list[i]._time <= st) continue;
    rec[n++] = list[i];
  }
  return W.ok({ roomId: room, _record: rec }, true);
};
