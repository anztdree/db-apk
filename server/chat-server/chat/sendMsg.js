
'use strict';
/* chat.sendMsg — kontrak 1:1 dari klien ASLI (main.min_777039fc.js, grep 26 Des):
   ToolCommon.sendMsg(content,kind,msgType,param,cb): pilih roomId per kind
     (worldRoomId / guildRoomId / teamDungeonChatRoom / teamChatRoomId) lalu
     ts.processHandlerWithChat({type:"chat",action:"sendMsg",userId,kind,content,
       msgType,param,roomId,version:"1.0"},
       function(e){ ts.createLocalData(content,kind,e._time,msgType,param) … },   ← respons: _time saja
       function(t){ 36001==t.ret && BarTypeTips(chatMain id3) })                   ← envelope ret 36001 = diam
   PUSH ke anggota ruang = event "Notify" (klien startChatListenNotify):
     e.ret=="SUCCESS" (STRING) · e.data = string JSON {_msg:entri} · e.compress.
   ENTRI = ChatDataBaseClass.getData (13 field dibaca klien; entri tanpa _type
     DIBUANG klien): _id,_time,_kind,_name,_content,_image,_param,_type,
     _headEffect,_headBox,_oriServerId,_serverId,_showMain — _headBoxId klien
     dibaca dari field _headBox.
   MESSAGE_KIND (main.min.js): SYSTEM=1 WORLD=2 GUILD=3 PRIVATE=4 WORLD_TEAM=5
     TEAM=6 · TeamDungeonBroadcastID=50 (undangan tim dungeon lewat friend modul).
   _name/_image = fakta store (sdk-server/data/store.js: nickName, headerImage) —
     identitas penerima; _serverId/_oriServerId = serverId chat.login socket.
   FORBIDDEN = global.CHATFORBIDDEN {userId: finishTime epoch-ms} 0 = selamanya
     (sumber = forbiddenChat enterGame {users,finishTime}; klien memfilter lokal
     lewat setUserBidden — server menegakkan: ret:36001, klien menampilkan tips).
   msgType bisa undefined (ToolCommon.sendMsg WORLD void 0) → _type=0 (CT_NULL)
     agar entri tidak dibuang klien. */
var store = require('../../sdk-server/data/store.js');
module.exports = function (msg, ctx) {
  var room = String((msg && msg.roomId) || '');
  if (!room || msg.userId === undefined || msg.kind === undefined || msg.content === undefined)
    return { ret: 8, data: '', compress: false }; /* ERROR_LACK_PARAM — errorDefine.json id=8 */
  var now = Date.now();
  var forb = global.CHATFORBIDDEN || {};
  var f = forb[msg.userId];
  if (f !== undefined && (f === 0 || f > now)) return { ret: 36001, data: '', compress: false };
  var u = store.load(String(msg.userId)) || {};
  var sock = ctx && ctx.sock;
  var sid = sock && sock._chatServerId !== undefined ? sock._chatServerId : (msg && msg.serverId);
  var entry = {
    _id: msg.userId,
    _time: now,
    _kind: msg.kind,
    _name: u.nickName !== undefined ? String(u.nickName) : String(msg.userId),
    _content: msg.content,
    _image: u.headerImage !== undefined ? String(u.headerImage) : '',
    _param: msg.param,
    _type: typeof msg.msgType === 'number' ? msg.msgType : 0,
    _oriServerId: sid,
    _serverId: sid,
    _showMain: false
  };
  var hist = (ctx && ctx.history) || (ctx && (ctx.history = {}));
  var list = hist[room] || (hist[room] = []);
  list.push(entry);
  if (list.length > 100) list.splice(0, list.length - 100);
  var payload = { ret: 'SUCCESS', data: JSON.stringify({ _msg: entry }), compress: false };
  if (ctx && ctx.io) ctx.io(room, null, payload, sock); /* r59: except = pengirim (echo lokal sudah dari respons) */
  return W.ok({ _time: entry._time });
};
