'use strict';
/* /v1/user/registerVisitor — {result:true, data:"<JSON string>"} — the data STRING contains:
   {"authToken":str(required),"tips":optional,"userData":{"username":str(required),
    "uid":str(required),"displayUid":str,"token":str(required),"isGuest":"1"(string),
    "openType":str,"isNewUser":int,"isTrash":int,"bindInfo":optional}}
   parser: psalmicvolleyball.cointhreat.cointhreat(String) + bean/QGUserData.generateFromJson.
   Nilai dari config.json → "sdk-server"."answer".user. */
module.exports = function (ctx) {
  var u = ((ctx.config && ctx.config.answer) || {}).user || {};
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
