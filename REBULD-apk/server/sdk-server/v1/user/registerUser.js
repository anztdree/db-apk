'use strict';
/* /v1/user/registerUser — registrasi AKUN (username + password, bukan tamu).
   Kontrak = registerVisitor/loginByName (terverifikasi di disk): {result:true,
   data:"<JSON string>"} — string berisi authToken + userData{uid, username,
   displayUid, token, isGuest, openType, isNewUser, isTrash} — parser sama:
   psalmicvolleyball.cointhreat.cointhreat(String) + bean/QGUserData.generateFromJson.
   r57 (owner: "Register kok malah masuk jadi guest!!"): registrasi akun = BUKAN
   tamu — isGuest:"0" + username dari permintaan (fallback config), mode akun
   disimpan ke store (sdkAccount) supaya autoLogin/getUserInfo mengikutinya.
   Body klien = form main.min.js sv=v2&data=<base64>&sign=<md5> (atau JSON polos). */
function parseReq(raw) {
  var o = {}, i, eq, kv;
  if (!raw || typeof raw !== 'string') return o;
  try {
    if (raw.charAt(0) === '{') { var j = JSON.parse(raw); for (var k in j) o[k] = j[k]; return o; }
    kv = raw.split('&');
    for (i = 0; i < kv.length; i++) { eq = kv[i].indexOf('='); if (eq > 0) o[kv[i].slice(0, eq)] = kv[i].slice(eq + 1); }
    if (o.data !== undefined) {
      var dj = Buffer.from(decodeURIComponent(o.data), 'base64').toString('utf8');
      try { return JSON.parse(dj); } catch (e) { return o; }
    }
  } catch (e) { }
  return o;
}
module.exports = function (ctx) {
  var u = ((ctx.config && ctx.config.answer) || {}).user || {};
  var q = parseReq(ctx.body);
  var name = String(q.username || u.username || '');
  /* r28 (owner: "setiap registrasi semua id 1001 .jelas ini cacat !") — akun BARU =
     uid BARU (bukan uid config tamu): dicari dulu di registry akun — sudah ada →
     uid lama (registrasi ulang akun sama tidak membuat id ganda), belum → 1002, 1003, …
     File user store dibuat per uid — enterGame membuat data user sendiri per id. */
  var store = require('../../data/store.js');
  var acc = (name && store.loadAccount(name)) || null;
  if (!acc && name) {
    var uid = store.nextUid();
    acc = { uid: uid, username: name, password: String(q.password || ''), authToken: String(u.authToken || ''), token: String(u.token || ''), isGuest: false, created: new Date().toISOString() };
    store.saveAccount(name, acc);
    try { var rec = store.load(uid); if (!rec) store.create(uid, { nickName: name, fromChannel: (q.channelCode || 'BS') }); } catch (e) { }
  }
  var uid = String((acc && acc.uid) || u.uid || '');
  try { /* r57: mode akun tersimpan — autoLogin/getUserInfo membaca ini */
    var rec = store.load(uid);
    if (rec && name) { rec.sdkAccount = { isGuest: false, username: name, at: new Date().toISOString() }; store.save(rec); }
  } catch (e) { }
  ctx.send(ctx.res, JSON.stringify({
    authToken: String((acc && acc.authToken) || u.authToken || ''),
    userData: {
      uid: uid,
      username: name,
      displayUid: String(u.displayUid || ''),
      token: String((acc && acc.token) || u.token || ''),
      isGuest: '0', /* r57: registrasi akun bukan guest */
      openType: String(u.openType || '1'),
      isNewUser: (u.isNewUser === undefined ? 0 : u.isNewUser),
      isTrash: (u.isTrash === undefined ? 0 : u.isTrash)
    }
  }));
};
