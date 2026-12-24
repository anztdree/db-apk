'use strict';
/* /v1/user/loginByName — LOGIN AKUN (username + password). Kontrak terverifikasi di disk:
   {result:true, data:"<JSON string>"} — string berisi authToken + userData{...} —
   parser: psalmicvolleyball.cointhreat.cointhreat(String) + bean/QGUserData.generateFromJson.
   r57: login akun = BUKAN tamu — isGuest:"0" + username dari permintaan (fallback config),
   mode akun disimpan ke store (sdkAccount). Body = form main.min.js atau JSON polos. */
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
  /* r28: login akun yang SAMA → uid yang SAMA — dari registry akun (bukan uid
     config tamu). Akun belum terdaftar → dibuatkan dulu (login pertama =
     otomatis terdaftar), lalu jawab dengan uid akun itu. */
  var store = require('../../data/store.js');
  var acc = (name && store.loadAccount(name)) || null;
  if (!acc && name) {
    var nud = store.nextUid();
    acc = { uid: nud, username: name, password: String(q.password || ''), authToken: String(u.authToken || ''), token: String(u.token || ''), isGuest: false, created: new Date().toISOString() };
    store.saveAccount(name, acc);
    try { var rc = store.load(nud); if (!rc) store.create(nud, { nickName: name, fromChannel: (q.channelCode || 'BS') }); } catch (e) { }
  }
  var uid = String((acc && acc.uid) || u.uid || '');
  try { /* r57: mode akun tersimpan */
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
      isGuest: '0', /* r57: login akun bukan guest */
      openType: String(u.openType || '1'),
      isNewUser: (u.isNewUser === undefined ? 0 : u.isNewUser),
      isTrash: (u.isTrash === undefined ? 0 : u.isTrash)
    }
  }));
};
