
'use strict';
/* user.registChat — kontrak 1:1 dari klien ASLI (main.min_777039fc.js, grep 26 Des):
   ts.processHandler({type:"user",action:"registChat",userId:…,version:"1.0"},function(n){
     n._success ? ( serverItem.chaturl=n._chatServerUrl, serverItem.worldRoomId=n._worldRoomId,
       serverItem.guildRoomId=n._guildRoomId, serverItem.teamDungeonChatRoom=n._teamDungeonChatRoom,
       serverItem.teamChatRoomId=n._teamChatRoom, clearInterval(ts.chatInterval),
       t.clientStartChat(!1,e) ) : ( ts.chatConnectCount++, …>15 && clearInterval ) })
   - dipanggil tiap 3 dtk sampai _success truthy (maks 15 percobaan); e = hasil
     ts.chatJoinRecord({_record:enterGame.broadcastRecord}) — riwayat siaran awal.
   - 6 field respons = SEMUA yang klien baca; dunia wajib truthy (joinRoom 4 ruang —
     bukti log device r23 "chat joinRoom×4"). _chatServerUrl = URL socket chat
     (TSSocketClient("chat-server",!0) — verify XXTEA aktif).
   - tanpa field karangan: respons PERSIS 6 field kontrak. */
module.exports = function (msg, ctx) {
  var chat = (ctx && ctx.allConfig && ctx.allConfig['chat-server']) || {};
  var host = chat.host || '127.0.0.1';
  var port = chat.port || 9003;
  return W.ok({
    _success: true,
    _chatServerUrl: 'http://' + host + ':' + port,
    _worldRoomId: 'world',
    _guildRoomId: 'guild',
    _teamDungeonChatRoom: 'team-dungeon',
    _teamChatRoom: 'team'
  });
};
