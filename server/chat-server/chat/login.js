
'use strict';
/* chat.login — kontrak 1:1 dari klien ASLI (main.min_777039fc.js, grep 26 Des):
   chatLoginRequest: ts.processHandlerWithChat({type:"chat",action:"login",
     userId:UserInfoSingleton.getInstance().userId,
     serverId:UserInfoSingleton.getInstance().getServerId(),version:"1.0"}, function(e){…})
   - callback klien TIDAK membaca isi respons (langsung lanjut 4 joinRoom) —
     respons = identitas request yang dibalik (tanpa field karangan).
   - userId + serverId disematkan ke socket: _serverId entri chat (field
     _serverId/_oriServerId entri ChatDataBaseClass) diambil dari sini karena
     request sendMsg TIDAK membawa serverId. */
module.exports = function (msg, ctx) {
  var sock = ctx && ctx.sock;
  if (sock) {
    sock._chatUserId = msg && msg.userId;
    sock._chatServerId = msg && msg.serverId;
  }
  return W.ok({ userId: msg && msg.userId, serverId: msg && msg.serverId });
};
