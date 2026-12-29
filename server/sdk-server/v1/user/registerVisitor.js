'use strict';
/* /v1/user/registerVisitor — {result:true, data:"<JSON string>"} — the data STRING contains:
   {"authToken":str(required),"tips":optional,"userData":{"username":str(required),
    "uid":str(required),"displayUid":str,"token":str(required),"isGuest":"1"(string),
    "openType":str,"isNewUser":int,"isTrash":int,"bindInfo":optional}}
   parser: psalmicvolleyball.cointhreat.cointhreat(String) + bean/QGUserData.generateFromJson.

   r88 (owner 29 Des: "LOGIN BY GUEST PUN SEHARUSNYA MASUK DAN TERBACA DAN TERSIMPAN") —
   tamu bukan lagi bayangan config: login tamu = AKUN REGISTRI SUNGGUHAN.
   - identitas tamu STABIL: account row (isGuest:1, uid 1001) + record users dibuat
     SEKALI lalu dipakai ulang setiap login tamu — save game tamu tidak pernah pindah uid
   - terbaca: panel :4000 → tab Users menampilkan tamu (badge GUEST + badge SESSION)
   - tersimpan: baris accounts + record users + lastSession di store.sqlite
     (sdk-server/data — dilindungi rmRFKeep, kebal extract seed)
   - sesi terakhir global = tamu ini (autoLogin mengikuti)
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
  var store = require('../../data/store.js');
  var q = parseReq(ctx.body);
  /* r88: identitas tamu AWET dari registri (bukan config karangan) */
  var acc = store.ensureGuest();
  var uid = String(acc.uid || '1001');
  /* nama dari klien (bila dibawa) dipakai sebagai nama tampilan tamu — tanpa
     mengubah username registri (username = kunci baris, tetap stabil) */
  var nick = String(q.username || q.nickName || acc.username || '').replace(/^\s+|\s+$/g, '') || acc.username;
  try {
    var rec = store.load(uid);
    if (!rec) store.create(uid, { nickName: nick, fromChannel: (q.channelCode || 'BS') });
    else {
      rec.sdkAccount = { isGuest: true, username: nick, at: new Date().toISOString() };
      if (nick && nick !== rec.nickName) rec.nickName = nick;
      store.save(rec);
    }
  } catch (e) { }
  acc = store.touchAccount(String(acc.username), {
    lastLogin: new Date().toISOString(), isGuest: true,
    token: acc.token || store.randToken(),
    authToken: acc.authToken || store.randToken()
  }) || acc;
  store.setLastSession(uid, true); /* sesi tamu — autoLogin mengikuti bila klien tak bawa identitas */
  try { ctx.LOG('user registerVisitor SUCCESS!!! · guest login persisted · uid:' + uid + ' · name:' + nick + ' · account row + user record + session tersimpan (panel Users menampilkan tamu ini)'); } catch (e) { }
  ctx.send(ctx.res, JSON.stringify({
    authToken: String(acc.authToken || ''),
    userData: {
      uid: uid,
      username: String(nick || acc.username || ''),
      displayUid: uid,
      token: String(acc.token || ''),
      isGuest: '1',
      openType: String(acc.openType || '1'),
      isNewUser: 0, /* tamu lama bukan user baru — isNewUser 1 hanya di kelahiran akun */
      isTrash: (acc.isTrash === undefined ? 0 : acc.isTrash)
    }
  }));
};
