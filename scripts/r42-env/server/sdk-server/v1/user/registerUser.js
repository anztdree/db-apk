'use strict';
/* /v1/user/registerUser — r53 (owner: "sekalian juga SDK di perbaiki!! registrasi error
   check network!!"): endpoint ini TIDAK PERNAH ADA — fallback router menjawab data:{}
   kosong, parser SDK Java gagal, klien menampilkan error check network. Kontrak =
   registerVisitor (kontrak registrasi terverifikasi di disk): {result:true,
   data:"<JSON string>"} — string berisi authToken + userData{uid, username, displayUid,
   token, isGuest, openType, isNewUser, isTrash} — parser sama:
   psalmivevoli... cointhreat(String) + bean/QGUserData.generateFromJson.
   Nilai dari config.json -> "sdk-server"."answer".user. */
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
