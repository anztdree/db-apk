
'use strict';
/* User.SaveHistory / SaveLanguage / SaveUserEnterInfo — simpan pilihan klien
   (server/data/userData/<userId>.<nama>.json). Respons sah minimal. */
var store = require('../../sdk-server/data/store.js');
module.exports = function (msg, ctx) {
  try {
    var uid = String((msg && msg.userId) || 'anon');
    store.savePart(uid, 'saveuserenterinfo', msg || {});
  } catch (e) { }
  return W.ok({ errorCode: 0 });
};
