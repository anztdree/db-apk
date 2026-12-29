'use strict';
/* User.GetServerList — FASE 2 #14. Entry 1:1 with the live serverlist (2115 live servers;
   local = 1 server). urlInner follows the original port+10 pattern.
   PROOF (main.min.js, login screen — r13):
   - t.selectNewServer: filterByWhiteList(t.serverList) → changeServerInfo(t) → reads
     t.history[0] (REQUIRED array — "t.history.length" has NO guard) and t.offlineReason
   - changeServerInfo: each item reads e.offlineReason (top level), item.new/hot
   - window.serverList whitelist is not defined in the original page → all servers pass.
   R15 (keputusan owner — 1 aksi = 1 file, NOL helper): serverItem.js + history.js
   dilipat ke file ini; port main-server kini dari ctx.allConfig (bukan require config.json). */
var store = require('../../sdk-server/data/store.js');
module.exports = function (msg, ctx) {
  /* daftar server lokal (dulu serverItem.js): name = "Server " + serverId (probe 18 Des);
     server terbaru new:true / hot:false; urlInner = url — klien membaca serverItem.url
     (grep 17 Des), tidak ada yang mendengarkan port+10. */
  var mainPort = (ctx.allConfig && ctx.allConfig['main-server'] && ctx.allConfig['main-server'].port) || 9002;
  var url = 'http://127.0.0.1:' + mainPort;
  var serverList = [{
    serverId: '1',
    url: url,
    new: true, hot: false,
    name: 'Server 1',
    online: true,
    openDate: '2026-12-18T07:00:00.000Z',
    offlineReason: '',
    merge: false, mergeTo: '',
    urlInner: url,
    chatInner: ''
  }];
  /* history server terakhir (dulu history.js): WAJIB array — klien membaca history[0]
     tanpa guard (t.selectNewServer). */
  var u = store.load(String((msg && msg.userId) || ''));
  var history = (u && Array.isArray(u.history)) ? u.history : [];
  return W.ok({ errorCode: 0, offlineReason: '', history: history, serverList: serverList });
};
