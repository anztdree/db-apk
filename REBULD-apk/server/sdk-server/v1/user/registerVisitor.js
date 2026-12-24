'use strict';
/* /v1/user/registerVisitor — {result:true, data:"<JSON string>"} — the data STRING contains:
   {"authToken":str(required),"tips":optional,"userData":{"username":str(required),
    "uid":str(required),"displayUid":str,"token":str(required),"isGuest":"1"(string),
    "openType":str,"isNewUser":int,"isTrash":int,"bindInfo":optional}}
   parser: psalmicvolleyball.cointhreat.cointhreat(String) + bean/QGUserData.generateFromJson.
   Nilai dari config.json → "sdk-server"."answer".user. */
module.exports = function (ctx) {
  var u = ((ctx.config && ctx.config.answer) || {}).user || {};
  try { /* r57: sesi tamu tersimpan — autoLogin mengikuti (isGuest true) */
    var store = require('../../data/store.js');
    var rec = store.load(String(u.uid || '1001'));
    if (rec) { rec.sdkAccount = { isGuest: true, username: String(u.username || ''), at: new Date().toISOString() }; store.save(rec); }
  } catch (e) { }
  ctx.send(ctx.res, JSON.stringify({
    authToken: String(u.authToken || ''),
    userData: {
      uid: String(u.uid || ''),
      username: String(u.username || ''),
      displayUid: String(u.displayUid || ''),
      token: String(u.token || ''),
      isGuest: String(u.isGuest === undefined ? '1' : u.isGuest),
      openType: String(u.openType || '1'),
      isNewUser: (u.isNewUser === undefined ? 0 : u.isNewUser),
      isTrash: (u.isTrash === undefined ? 0 : u.isTrash)
    }
  }));
};
