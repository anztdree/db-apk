# -*- coding: utf-8 -*-
"""Template action JS yang DIREALISASIKAN di seed (sisanya stub R15 dari generator).
Semua nama field respons diambil persis dari probe live 16 Des 2026 + grep main.min.js."""

STORE_JS = r"""
'use strict';
/* store.js — lapisan data otak (BUKAN komponen): JSON per user di data/userData/
   Atomic write + backup (R13). Tanpa DB native. */
var FS = require('fs'), P = require('path');
var DIR = P.join(__dirname, 'userData');
function mkdirp(d) { var a = d.split(P.sep); for (var i = 1; i <= a.length; i++) { var x = a.slice(0, i).join(P.sep); if (x && !FS.existsSync(x)) FS.mkdirSync(x); } }
mkdirp(DIR);
function safeName(id) { return String(id).replace(/[^a-zA-Z0-9._-]/g, '_'); }
function pathOf(userId) { return P.join(DIR, safeName(userId) + '.json'); }
function load(userId) {
  var f = pathOf(userId);
  if (!FS.existsSync(f)) return null;
  try { return JSON.parse(FS.readFileSync(f, 'utf8')); }
  catch (e) { // berkas rusak → pakai backup
    try { return JSON.parse(FS.readFileSync(f + '.bak', 'utf8')); } catch (e2) { return null; }
  }
}
function save(user) {
  var f = pathOf(user.userId);
  try { if (FS.existsSync(f)) FS.copyFileSync(f, f + '.bak'); } catch (e) { }
  var tmp = f + '.tmp';
  FS.writeFileSync(tmp, JSON.stringify(user, null, 1));
  FS.renameSync(tmp, f);
  return user;
}
function create(userId, msg) {
  var u = {
    userId: String(userId), nickName: String(msg.nickName || userId),
    headerImage: String(msg.headImageUrl || ''), channel: String(msg.fromChannel || ''),
    subChannel: String(msg.subChannel || ''), created: new Date().toISOString(),
    lastLogin: null, isCreated: true, state: null
  };
  return save(u);
}
function savePart(userId, name, obj) {
  var f = P.join(DIR, safeName(userId) + '.' + name + '.json');
  var tmp = f + '.tmp';
  FS.writeFileSync(tmp, JSON.stringify({ userId: String(userId), saved: new Date().toISOString(), data: obj }, null, 1));
  FS.renameSync(tmp, f);
  return true;
}
module.exports = { load: load, save: save, create: create, savePart: savePart, pathOf: pathOf };
"""

LOGIN_GAME_JS = r"""
'use strict';
/* User.loginGame — masuk pertama (FASE 2 #13). Field respons 1:1 probe live 16 Des:
   {loginToken, userId, nickName, headerImage, isCreated, errorCode, errorMessage, channelCode}
   Mod: auto-register, TANPA pembatasan channel (asli menolak channel asing → errorCode 103). */
var store = require('../../data/store.js');
module.exports = function (msg, ctx) {
  var userId = String((msg && msg.userId) || '').trim();
  if (!userId) return W.ok({ errorCode: 401, errorMessage: 'userId kosong' });
  var user = store.load(userId) || store.create(userId, msg || {});
  user.lastLogin = new Date().toISOString();
  user.channel = String((msg && msg.fromChannel) || user.channel || '');
  user.subChannel = String((msg && msg.subChannel) || user.subChannel || '');
  store.save(user);
  return W.ok({
    loginToken: 'mod-' + userId + '-' + Date.now().toString(36),
    userId: user.userId,
    nickName: user.nickName,
    headerImage: user.headerImage || '',
    isCreated: !!user.isCreated,
    errorCode: 0,
    errorMessage: '',
    channelCode: user.channel || ''
  });
};
"""

GET_SERVER_LIST_JS = r"""
'use strict';
/* User.GetServerList — daftar server (FASE 2 #14). Entri 1:1 probe live (2115 entri asli;
   mod = 1 server). urlInner memakai pola asli port+10 (terbukti 2115/2115 entri live). */
module.exports = function (msg, ctx) {
  var cfg = ctx && ctx.allConfig || {};
  var main = cfg['main-server'] || { port: 9002 };
  var now = new Date().toISOString();
  var entry = {
    serverId: '1',
    url: 'http://127.0.0.1:' + main.port,
    new: false, hot: true,
    name: 'Server Mod 1',
    online: true,
    openDate: now,
    offlineReason: '',
    merge: false, mergeTo: '',
    urlInner: 'http://127.0.0.1:' + (main.port + 10),
    chatInner: ''
  };
  return W.ok({ errorCode: 0, serverList: [entry] });
};
"""

LOGIN_ANNOUNCE_JS = r"""
'use strict';
/* User.LoginAnnounce — pengumuman (probe live 16 Des: {data:[],errorCode:0}). */
module.exports = function (msg, ctx) { return W.ok({ data: [], errorCode: 0 }); };
"""

SAVE_ACTIONS_JS = r"""
'use strict';
/* User.SaveHistory / SaveLanguage / SaveUserEnterInfo — simpan pilihan klien
   (server/data/userData/<userId>.<nama>.json). Respons sah minimal. */
var store = require('../../data/store.js');
module.exports = function (msg, ctx) {
  try {
    var uid = String((msg && msg.userId) || 'anon');
    store.savePart(uid, '__SAVE_NAME__', msg || {});
  } catch (e) { }
  return W.ok({ errorCode: 0 });
};
"""

ENTER_GAME_JS = r"""
'use strict';
/* user.enterGame — masuk dunia (FASE 3 #17). WAJIB membawa dua URL dungeon (grep 16 Des):
   - myTeamServerSocketUrl → serverItem.dungeonurl → dungeonClient.connectToServer
   - teamServerHttpUrl     → TeamworkManager (target HTTP POST teamDungeonTeam)
   State user = MINIMAL-STATE: bentuk lengkap menunggu capture P1 (owner).
   Field opsional klien (gemstone/questionnaires/teamDungeon/record) sengaja tidak dikirim —
   kode klien menjaganya dengan guard (e.gemstone&& …). */
var store = require('../../data/store.js');
module.exports = function (msg, ctx) {
  var cfg = ctx && ctx.allConfig || {};
  var dung = cfg['dungeon-server'] || { port: 9004 };
  var userId = String((msg && msg.userId) || '');
  var user = store.load(userId) || store.create(userId, msg || {});
  return W.ok({
    errorCode: 0,
    userId: user.userId,
    nickName: user.nickName,
    headerImage: user.headerImage || '',
    // MINIMAL-STATE (P1 menyusul): dipanggil tiap login — klien mem-parse bila ada
    myTeamServerSocketUrl: 'http://127.0.0.1:' + dung.port,
    teamServerHttpUrl: 'http://127.0.0.1:' + dung.port,
    usedRobots: []
  });
};
"""

REGIST_CHAT_JS = r"""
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
"""

CHAT_ACTIONS_JS = r"""
'use strict';
/* chat.<action> — 5 endpoint modul chat (chat-server :9003, verify aktif).
   login/joinRoom/leaveRoom/sendMsg/getRecord + push Notify ke ruang (event "Notify"). */
var store = require('../../data/store.js');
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
"""

STUB_JS = r"""
'use strict';
/* STUB SAH (R15) — __TYPE__.__ACTION__ belum diimplement.
   Mengikuti pola live: ret:0 + data JSON berisi errorCode:0 — JANGAN pernah error socket.
   Isi: {ret:0, data:"{\"errorCode\":0}", compress:false} */
module.exports = function (msg, ctx) { return W.stub(msg); };
"""
