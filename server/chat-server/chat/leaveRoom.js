
'use strict';
/* chat.leaveRoom — kontrak 1:1 dari klien ASLI (main.min_777039fc.js, grep 26 Des):
   chatLeaveRequest: ts.processHandlerWithChat({type:"chat",action:"leaveRoom",
     userId:…,roomId:e,version:"1.0"},function(e){t&&t(e)})
   - isi respons tidak dibaca klien (callback hanya diteruskan) — respons = echo
     roomId; yang nyata = socket KELUAR dari daftar anggota ruang (ctx.rooms) →
     push "Notify" ruang itu berhenti untuk socket ini.
   - satu socket bisa berada di beberapa ruang (login = joinRoom×4) — hanya
     roomId yang diminta yang dilepas. */
module.exports = function (msg, ctx) {
  var room = String((msg && msg.roomId) || '');
  if (!room) return { ret: 8, data: '', compress: false }; /* ERROR_LACK_PARAM — errorDefine.json id=8 */
  var sock = ctx && ctx.sock;
  var rooms = (ctx && ctx.rooms) || (ctx && (ctx.rooms = {}));
  var arr = rooms[room];
  if (arr && sock) {
    var i = arr.indexOf(sock);
    if (i >= 0) arr.splice(i, 1);
  }
  return W.ok({ roomId: room });
};
