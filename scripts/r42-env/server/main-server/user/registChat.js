
'use strict';
/* user.registChat — pendaftaran chat (FASE 3 #18). Field 1:1 grep main.min:
   {_success, _chatServerUrl, _worldRoomId, _guildRoomId, _teamDungeonChatRoom, _teamChatRoom} */
module.exports = function (msg, ctx) {
  var cfg = ctx && ctx.allConfig || {};
  var chat = cfg['chat-server'] || { port: 9003 };
  return W.ok({
    errorCode: 0,
    _success: true,
    _chatServerUrl: 'http://127.0.0.1:' + chat.port,
    _worldRoomId: 'world',
    _guildRoomId: 'guild',
    _teamDungeonChatRoom: 'team-dungeon',
    _teamChatRoom: 'team'
  });
};
