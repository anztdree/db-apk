'use strict';
/* User.SaveHistory — the client saves its server choice right before entering the game.
   PROOF (main.min.js @1452863): request {accountToken: userId, channelCode, serverId,
   securityCode, subChannel: getAppId(), version}; the callback READS e.loginToken
   (the real game token for enterGame — the SDK token is never used there) and
   e.todayLoginCount (4/6 trigger special reports).
   R15 (keputusan owner — 1 aksi = 1 file, NOL helper): logika history.set dilipat ke
   sini — unshift/dedupe/max-10 identik dengan dulu helper history.js. */
var store = require('../../sdk-server/data/store.js');
function token() { var h = '', i, c = '0123456789abcdef'; for (i = 0; i < 32; i++) h += c[Math.floor(Math.random() * 16)]; return h; }
module.exports = function (msg, ctx) {
  var uid = String((msg && (msg.accountToken || msg.userId)) || 'anon');
  var serverId = (msg && msg.serverId !== undefined) ? String(msg.serverId) : '';
  try { store.savePart(uid, 'savehistory', msg || {}); } catch (e) { }
  var u = store.load(uid) || { userId: String(uid) };
  if (serverId) {                                   // ← feeds GetServerList "history"
    var h = Array.isArray(u.history) ? u.history : [];
    u.history = [serverId].concat(h.filter(function (s) { return String(s) !== serverId; })).slice(0, 10);
  }
  var today = new Date().toISOString().slice(0, 10);
  if (u.lastLoginDay !== today) { u.lastLoginDay = today; u.todayLoginCount = 0; }
  u.todayLoginCount = (u.todayLoginCount || 0) + 1;
  try { store.save(u); } catch (e) { }
  return W.ok({ errorCode: 0, loginToken: token(), todayLoginCount: u.todayLoginCount });
};
