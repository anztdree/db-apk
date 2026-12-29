'use strict';
/* /v1/user/registerUser — registrasi AKUN (username + password, bukan tamu).
   Kontrak TIDAK BERUBAH (terverifikasi di disk): {result:true, data:"<JSON string>"} —
   string berisi authToken + userData{uid, username, displayUid, token, isGuest,
   openType, isNewUser, isTrash} — parser sama:
   psalmicvolleyball.cointhreat.cointhreat(String) + bean/QGUserData.generateFromJson.
   Jawaban GAGAL kini bentuk SDK yang benar juga: {result:false, msg:<alasan>,
   data:null} (sendErr) — parser SDK membaca result dulu, msg tampil.
   r58 (gerbang awal — registrasi terasa server asli; owner: "server kita
   harusnya sudah cukup untuk membuat sistem login/registrasi terasa nyata"):
   - username/password KOSONG → result:false (bukan diam-diam jatuh ke config)
   - username SUDAH TERDAFTAR + password BEDA → result:false "user already exist"
   - username SUDAH TERDAFTAR + password SAMA → jawab uid lama (idempoten — retry
     registrasi tidak membuat akun ganda, perilaku r28 dijaga)
   - password disimpan passHash (sha256) — TIDAK pernah plaintext lagi
   - akun baru: isNewUser:1 (sekali, saat lahir), displayUid = uid sendiri
     (bukan displayUid config tamu), token/authToken BARU milik akun
   - sesi terakhir = akun ini (autoLogin/getUserInfo mengikuti)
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
  var name = String(q.username || '').replace(/^\s+|\s+$/g, '');
  var pass = String(q.password || '');
  /* r58: validasi JUJUR — registrasi tanpa nama/password = error, bukan akun bayangan */
  if (!name) return ctx.sendErr(ctx.res, 'username is empty');
  if (!pass) return ctx.sendErr(ctx.res, 'password is empty');
  var store = require('../../data/store.js');
  var acc = store.loadAccount(name);
  if (acc) {
    /* registrasi ulang: password SAMA → uid lama (idempoten); BEDA → ditolak.
       Akun lama tanpa passHash (warisan r28, plaintext `password`) dicocokkan
       lalu DIMIGRASI ke passHash. */
    var same = acc.passHash ? (store.hash(pass) === acc.passHash)
             : (acc.password !== undefined ? (pass === String(acc.password)) : true);
    if (!same) return ctx.sendErr(ctx.res, 'user already exist');
    acc = store.touchAccount(name, {
      passHash: store.hash(pass), password: undefined,
      lastLogin: new Date().toISOString(), token: store.randToken(),
      authToken: acc.authToken || store.randToken(), isNewUser: false
    });
  } else {
    /* r28 (owner: "setiap registrasi semua id 1001 .jelas ini cacat !") — akun
       BARU = uid BARU (di atas uid config tamu): 1002, 1003, … */
    var uid = store.nextUid();
    acc = { uid: uid, username: name, passHash: store.hash(pass), password: undefined,
      authToken: store.randToken(), token: store.randToken(), isGuest: false,
      isNewUser: true, created: new Date().toISOString(), lastLogin: new Date().toISOString() };
    store.saveAccount(name, acc);
    try { var rec0 = store.load(uid); if (!rec0) store.create(uid, { nickName: name, fromChannel: (q.channelCode || 'BS') }); } catch (e) { }
  }
  var uid = String(acc.uid);
  try { /* r57: mode akun tersimpan — autoLogin/getUserInfo membaca ini */
    var rec = store.load(uid);
    if (rec) { rec.sdkAccount = { isGuest: false, username: name, at: new Date().toISOString() }; store.save(rec); }
  } catch (e) { }
  store.setLastSession(uid, false); /* r58: sesi terakhir global */
  ctx.send(ctx.res, JSON.stringify({
    authToken: String(acc.authToken || ''),
    userData: {
      uid: uid,
      username: String(acc.username || name),
      displayUid: uid, /* r58: identitas akun sendiri, bukan displayUid config tamu */
      token: String(acc.token || ''),
      isGuest: '0', /* registrasi akun bukan guest */
      openType: String(u.openType || '1'),
      isNewUser: (acc.isNewUser ? 1 : 0), /* r58: 1 hanya di kelahiran akun */
      isTrash: (u.isTrash === undefined ? 0 : u.isTrash)
    }
  }));
};
