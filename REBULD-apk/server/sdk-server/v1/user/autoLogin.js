'use strict';
/* /v1/user/autoLogin — {result:true, data:"<JSON string>"} — the data STRING contains:
   {"authToken":str(required),"tips":optional,"userData":{"username":str(required),
    "uid":str(required),"displayUid":str,"token":str(required),"isGuest":"1"(string),
    "openType":str,"isNewUser":int,"isTrash":int,"bindInfo":optional}}
   parser: psalmicvolleyball.cointhreat.cointhroat(String) + bean/QGUserData.generateFromJson.
   r58 (gerbang awal — autoLogin mengikuti SESI TERAKHIR yang sebenarnya):
   - lastSession.json (global) menentukan: TAMU → uid config isGuest:"1";
     AKUN → akun dengan uid itu (dicari di registry, BUKAN sekadar terbaru dibuat)
   - fallback (tanpa lastSession): perilaku r28 (lastAccount), lalu config tamu
   - akar bug lama: lastAccount() hanya memindai registry akun — begitu ada akun
     terdaftar, sesi tamu tidak pernah dijawab lagi */
module.exports = function (ctx) {
  /* r67: tamu default dari KODE (store.guest()) — config.json bebas user */
  var u = ((ctx.config && ctx.config.answer) || {}).user || require('../../data/store.js').guest();
  var store = require('../../data/store.js');
  var ls = (store.getLastSession && store.getLastSession()) || null;
  var acc = null, guest = null;
  if (ls && ls.isGuest) {
    guest = '1'; /* r58: sesi tamu — uid config */
  } else {
    /* sesi akun: akun PERSIS dari sesi itu; tanpa sesi → lastAccount (r28) */
    acc = (ls ? (store.findAccountByUid && store.findAccountByUid(ls.uid)) : null) || (store.lastAccount && store.lastAccount()) || null;
    if (acc) guest = '0';
  }
  if (!acc && guest !== '1') guest = String(u.isGuest === undefined ? '1' : u.isGuest); /* fallback config */
  var uid = guest === '1' ? String(u.uid || '1001') : String((acc && acc.uid) || u.uid || '');
  var rec = null; try { rec = store.load(uid); } catch (e) { }
  var sdkAcc = (rec && rec.sdkAccount) || null;
  var name = guest === '1' ? String(u.username || '') : String((sdkAcc && sdkAcc.username) || (acc && acc.username) || u.username || '');
  ctx.send(ctx.res, JSON.stringify({
    authToken: String((acc && acc.authToken) || u.authToken || ''),
    userData: {
      uid: uid,
      username: name,
      displayUid: uid, /* r58: identitas = uid sendiri */
      token: String((acc && acc.token) || u.token || ''),
      isGuest: guest,
      openType: String(u.openType || '1'),
      isNewUser: (u.isNewUser === undefined ? 0 : u.isNewUser),
      isTrash: (u.isTrash === undefined ? 0 : u.isTrash)
    }
  }));
};
