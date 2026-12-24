'use strict';
/* /v1/user/autoLogin — {result:true, data:"<JSON string>"} — the data STRING contains:
   {"authToken":str(required),"tips":optional,"userData":{"username":str(required),
    "uid":str(required),"displayUid":str,"token":str(required),"isGuest":"1"(string),
    "openType":str,"isNewUser":int,"isTrash":int,"bindInfo":optional}}
   parser: psalmicvolleyball.cointhreat.cointhreat(String) + bean/QGUserData.generateFromJson.
   Nilai dari config.json → "sdk-server"."answer".user. */
module.exports = function (ctx) {
  var u = ((ctx.config && ctx.config.answer) || {}).user || {};
  var store = require('../../data/store.js');
  /* r28: autoLogin = lanjut sesi akun TERAKHIR yang login (lastLogin, fallback
     created) — tamu tanpa akun → uid config (1001). Tanpa loop rumit: helper
     lastAccount() di store. */
  var acc = store.lastAccount && store.lastAccount();
  var uid = String((acc && acc.uid) || u.uid || '');
  var rec = null; try { rec = store.load(uid); } catch (e) { }
  var sdkAcc = (rec && rec.sdkAccount) || null;
  /* r57: autoLogin mengikuti mode akun di store — registerUser/loginByName = akun (0), registerVisitor = tamu (1) */
  var guest = (sdkAcc && typeof sdkAcc.isGuest === 'boolean') ? (sdkAcc.isGuest ? '1' : '0') : String(u.isGuest === undefined ? '1' : u.isGuest);
  var name = String((sdkAcc && sdkAcc.username) || (acc && acc.username) || u.username || '');
  ctx.send(ctx.res, JSON.stringify({
    authToken: String((acc && acc.authToken) || u.authToken || ''),
    userData: {
      uid: uid,
      username: name,
      displayUid: String(u.displayUid || ''),
      token: String((acc && acc.token) || u.token || ''),
      isGuest: guest,
      openType: String(u.openType || '1'),
      isNewUser: (u.isNewUser === undefined ? 0 : u.isNewUser),
      isTrash: (u.isTrash === undefined ? 0 : u.isTrash)
    }
  }));
};
