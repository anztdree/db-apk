'use strict';
/* /v1/user/registerVisitor — {result:true, data:"<JSON string>"} — the data STRING contains:
   {"authToken":str(required),"tips":optional,"userData":{"username":str(required),
    "uid":str(required),"displayUid":str,"token":str(required),"isGuest":"1"(string),
    "openType":str,"isNewUser":int,"isTrash":int,"bindInfo":optional}}
   parser: psalmicvolleyball.cointhreat.cointhreat(String) + bean/QGUserData.generateFromJson.
   r67: nilai tamu kini dari KODE — store.guest() (owner: config.json tidak boleh
   berisi user hardcode); config "answer".user (kalau ada) tetap menang. */
module.exports = function (ctx) {
  var u = ((ctx.config && ctx.config.answer) || {}).user || require('../../data/store.js').guest();
  var uid = String(u.uid || '1001');
  try { /* r57: sesi tamu tersimpan — autoLogin mengikuti (isGuest true) */
    var store = require('../../data/store.js');
    var rec = store.load(uid);
    if (rec) { rec.sdkAccount = { isGuest: true, username: String(u.username || ''), at: new Date().toISOString() }; store.save(rec); }
    /* r58 (gerbang awal): sesi terakhir GLOBAL — tamu dihitung. Akar bug lama:
       autoLogin hanya melihat registry akun, jadi begitu ada akun terdaftar,
       tamu tidak pernah menang kembali. Kini lastSession.json mencatat mode. */
    store.setLastSession(uid, true);
  } catch (e) { }
  ctx.send(ctx.res, JSON.stringify({
    authToken: String(u.authToken || ''),
    userData: {
      uid: uid,
      username: String(u.username || ''),
      displayUid: uid, /* r58: identitas = uid sendiri (config sudah 1001 — dijaga konsisten) */
      token: String(u.token || ''),
      isGuest: String(u.isGuest === undefined ? '1' : u.isGuest),
      openType: String(u.openType || '1'),
      isNewUser: (u.isNewUser === undefined ? 0 : u.isNewUser),
      isTrash: (u.isTrash === undefined ? 0 : u.isTrash)
    }
  }));
};
