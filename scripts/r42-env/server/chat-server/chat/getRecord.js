
'use strict';
/* chat.<action> — 5 endpoint modul chat (chat-server :9003, verify aktif).
   login/joinRoom/leaveRoom/sendMsg/getRecord + push Notify ke ruang (event "Notify"). */
var store = require('../../sdk-server/data/store.js');
module.exports = function (msg, ctx) {
  var a = msg && msg.action, sock = ctx && ctx.sock;
  var rooms = (ctx && ctx.rooms) || (ctx && (ctx.rooms = {})) || {};
  var room = String(msg.roomId || 'world');
  switch (a) {
    case 'login':
      return W.ok({ errorCode: 0, userId: msg.userId || '' });
    case 'joinRoom':
      if (sock) {
        rooms[room] = rooms[room] || [];
        if (rooms[room].indexOf(sock) < 0) rooms[room].push(sock);
        sock._room = room;
      }
      return W.ok({ errorCode: 0, roomId: room });
    case 'leaveRoom':
      if (sock && rooms[room]) {
        var i = rooms[room].indexOf(sock);
        if (i >= 0) rooms[room].splice(i, 1);
      }
      return W.ok({ errorCode: 0, roomId: room });
    case 'sendMsg':
      var payload = {
        ret: 'SUCCESS',
        data: JSON.stringify({ roomId: room, userId: msg.userId || '', nickName: msg.nickName || '',
          content: msg.content || '', type: msg.type || 1, time: new Date().toISOString() }),
        compress: false
      };
      if (ctx && ctx.io) ctx.io(room, null, payload); // push Notify ke semua anggota ruang
      return W.ok({ errorCode: 0, roomId: room });
    case 'getRecord':
      return W.ok({ data: [], errorCode: 0 });
    default:
      return W.stub(msg);
  }
};
