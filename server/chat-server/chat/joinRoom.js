
'use strict';
/* chat.joinRoom — kontrak 1:1 dari klien ASLI (main.min_777039fc.js, grep 26 Des):
   chatJoinRequest: ts.processHandlerWithChat({type:"chat",action:"joinRoom",
     userId:…,roomId:e,version:"1.0"},function(e){t&&t(e)})
   → respons DIBERIKAN KE ts.chatJoinRecord(e): var t=e._record;
     for(var o in t){var a=t[o]; … ChatDataBaseClass.getData(a) …}
   - _record = PETA entri chat (kunci tak dibaca klien; iterasi for-in) —
     entri tanpa _type DIBUANG klien (void 0==t._type → void 0).
   - 4 panggilan pertama (bukti log device r23 "chat joinRoom×4"): world +
     guild + team-dungeon + team — roomId = nilai dari user.registChat
     (_worldRoomId/_guildRoomId/_teamDungeonChatRoom/_teamChatRoom).
   - Riwayat = memori sesi (ctx.history per ruang, cap 100 — klien menyimpan
     maks 60 per kind: chatNotifyData splice) → _record = entri terakhir.
   - keanggotaan ruang = ctx.rooms (daftar socket per roomId; satu socket
     berada di 4 ruang sekaligus) — sumber push ctx.io (event "Notify"). */
module.exports = function (msg, ctx) {
  var room = String((msg && msg.roomId) || '');
  if (!room) return { ret: 8, data: '', compress: false }; /* ERROR_LACK_PARAM — errorDefine.json id=8 */
  var sock = ctx && ctx.sock;
  var rooms = (ctx && ctx.rooms) || (ctx && (ctx.rooms = {}));
  var hist = (ctx && ctx.history) || (ctx && (ctx.history = {}));
  if (sock) {
    rooms[room] = rooms[room] || [];
    if (rooms[room].indexOf(sock) < 0) rooms[room].push(sock);
  }
  var list = hist[room] || (hist[room] = []);
  var rec = {}, n = 0;
  for (var i = Math.max(0, list.length - 60); i < list.length; i++) rec[n++] = list[i];
  return W.ok({ roomId: room, _record: rec }, true);
};
