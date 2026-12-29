
'use strict';
/* friend.friendServerAction — kontrak 1:1 dari klien ASLI (main.min_777039fc.js, grep 27 Des):
   RELAY: satu file, banyak aksi lewat `relayAction` (semua request
   {type:"friend",action:"friendServerAction",relayAction:…,userId,version:"1.0"}).
   relayAction yang DIVERBATIKM di klien utk type friend:
   - queryFriends   → TeamworkFriendManager.queryTeamworkFriend: callback(n)
     saveFriendData(n): for(var n in e.users){var o=new FSUser;o.deserialize(e.users[n])}
     — respons = `users` PETA (kunci bebas) entri TeamUserItem+FSUser:
       TeamUserItem.deserialize: "_superSkill"→superSkill, "_teams"→teams, sisanya
       `_xxx`→xxx (isCommonType); FSUser.deserialize: …, this.state=t.state (kunci
       LITERAL `state`, FSFriendState OFFLINE=0 ONLINE=1 IN_TEAM=2).
       Field wire entri: _serverId,_oriServerId,_userId,_nickName,_headImage,
       _headEffect,_headBox,_guildName,_level,_vip,_superSkill,_totalPower + state.
   - queryBlackList → setMyTeamworkBlicklist(n): e.users for-in → FSUser (bentuk sama).
   - addToBlacklist / removeBalcklist → isi respons TIDAK dibaca klien
     (addBlackList/removeBlacklist bekerja lokal dari data yang dikirim).
   - getMsg (friendId,time) → n._msgs (pesan privat kawan — TeamworkMailInfoManager).
   - readMsg (friendId) → t._readTime (setMessageReadWithFriendId).
   Sumber data = FAKTA store (sdk-server/data/store.js): seluruh user perangkat ini
   (akun registry + tamu 1001) yang SUDAH punya karakter (state.user._id), kecuali
   peminta (userId = UUID state.user._id yang dikirim klien). OFFLINE server: state
   koneksi tak dilacak → `state`:0 (OFFLINE) jujur. relayAction tanpa jalur di sini
   = envelope ret:5 (ERROR_INVALID_COMMAND id=5) — jujur spt file hilang (R30/R59). */
var store = require('../../sdk-server/data/store.js');

/* kumpulkan SEMUA user ber-charakter dari store — kecuali peminta (UUID) */
function scanStates(exceptUuid) {
  var uids = {}, accs = [], i, out = [];
  try { accs = store.listAccounts(); } catch (e) { }
  for (i = 0; i < accs.length; i++) if (accs[i].uid) uids[String(accs[i].uid)] = true;
  try { if (store.pathOf('1001')) uids['1001'] = true; } catch (e) { } /* tamu default */
  var k;
  for (k in uids) {
    var u = null;
    try { u = store.load(k); } catch (e) { }
    if (!u || !u.state || !u.state.user || u.state.user._id === undefined) continue;
    if (exceptUuid !== undefined && String(u.state.user._id) === String(exceptUuid)) continue;
    out.push(u);
  }
  return out;
}

/* entri FSUser wire dari fakta state user (TeamUserItem + FSUser) */
function fsUserOf(u) {
  var st = u.state, lvl = 0;
  try { var it = st.totalProps && st.totalProps._items && st.totalProps._items['104'];
    if (it && typeof it._num === 'number') lvl = it._num; } catch (e) { } /* PLAYERLEVELID klien */
  var he = st.headEffect || {};
  return {
    _serverId: 1, _oriServerId: 1,
    _userId: st.user._id,
    _nickName: st.user._nickName !== undefined ? String(st.user._nickName) : String(u.userId),
    _headImage: st.user._headImage !== undefined ? String(st.user._headImage) : '',
    _headEffect: he._curEffect !== undefined ? he._curEffect : 0,
    _headBox: he._curBox !== undefined ? he._curBox : 0,
    _guildName: '',
    _level: lvl,
    _vip: 0,
    _superSkill: [],
    _totalPower: st.heros && st.heros._maxPower !== undefined ? st.heros._maxPower : 0,
    state: 0 /* FSFriendState.OFFLINE — offline server tidak melacak koneksi */
  };
}

module.exports = function (msg, ctx) {
  var relay = String((msg && msg.relayAction) || '');
  if (!relay || msg.userId === undefined)
    return { ret: 8, data: '', compress: false }; /* ERROR_LACK_PARAM id=8 */
  switch (relay) {
    case 'queryFriends':
      var users = {}, i;
      var list = scanStates(String(msg.userId));
      for (i = 0; i < list.length; i++) users[String(i)] = fsUserOf(list[i]);
      return W.ok({ users: users });
    case 'queryBlackList':
      return W.ok({ users: {} }); /* daftar hitam kosong (enterGame blacklist=[]) */
    case 'addToBlacklist':
    case 'removeBalcklist': /* ejaan verbatim klien */
      return W.ok({});
    case 'getMsg':
      if (msg.friendId === undefined) return { ret: 8, data: '', compress: false };
      return W.ok({ _msgs: {} }); /* belum ada simpanan pesan privat kawan */
    case 'readMsg':
      if (msg.friendId === undefined) return { ret: 8, data: '', compress: false };
      return W.ok({ _readTime: Date.now() });
    default:
      return { ret: 5, data: '', compress: false }; /* ERROR_INVALID_COMMAND id=5 */
  }
};
