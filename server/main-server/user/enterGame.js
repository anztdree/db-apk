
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
