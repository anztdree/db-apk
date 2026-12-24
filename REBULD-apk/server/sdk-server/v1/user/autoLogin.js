'use strict';
/* /v1/user/autoLogin — {result:true, data:"<JSON string>"} — the data STRING contains:
   {"authToken":str(required),"tips":optional,"userData":{"username":str(required),
    "uid":str(required),"displayUid":str,"token":str(required),"isGuest":"1"(string),
    "openType":str,"isNewUser":int,"isTrash":int,"bindInfo":optional}}
   parser: psalmicvolleyball.cointhreat.cointhreat(String) + bean/QGUserData.generateFromJson.
   Nilai dari config.json → "sdk-server"."answer".user. */
module.exports = function (ctx) {
  var u = ((ctx.config && ctx.config.answer) || {}).user || {};
  var acc = null;
  try { var store = require('../../data/store.js'); var rec = store.load(String(u.uid || '1001')); acc = (rec && rec.sdkAccount) || null; } catch (e) { }
  /* r57: autoLogin mengikuti mode akun di store — registerUser/loginByName = akun (0), registerVisitor = tamu (1) */
  var guest = (acc && typeof acc.isGuest === 'boolean') ? (acc.isGuest ? '1' : '0') : String(u.isGuest === undefined ? '1' : u.isGuest);
  var name = String((acc && acc.username) || u.username || '');
  ctx.send(ctx.res, JSON.stringify({
    authToken: String(u.authToken || ''),
    userData: {
      uid: String(u.uid || ''),
      username: name,
      displayUid: String(u.displayUid || ''),
      token: String(u.token || ''),
      isGuest: guest,
      openType: String(u.openType || '1'),
      isNewUser: (u.isNewUser === undefined ? 0 : u.isNewUser),
      isTrash: (u.isTrash === undefined ? 0 : u.isTrash)
    }
  }));
};
