'use strict';
/* /v1/user/loginByName — LOGIN AKUN (username + password). Kontrak TIDAK BERUBAH:
   sukses {result:true, data:"<JSON string>"} — string berisi authToken + userData{...} —
   parser: psalmicvolleyball.cointhreat.cointhreat(String) + bean/QGUserData.generateFromJson.
   GAGAL = bentuk SDK yang benar: {result:false, msg:<alasan>, data:null} (sendErr).
   r58 (gerbang awal — login terasa server asli):
   - akun TIDAK TERDAFTAR → result:false "user not exist" — TIDAK dibuatkan
     diam-diam lagi (registrasi punya jalannya sendiri: registerUser; auto-register
     r28 jadi tak diperlukan sejak endpoint registerUser ada di r53)
   - password SALAH → result:false "password error" — password kini DICEK
     (dulu: password apa pun diterima)
   - akun warisan r28 (plaintext `password`, tanpa passHash) dicocokkan sekali
     lalu DIMIGRASI ke passHash — pengguna lama tidak terkunci
   - sukses: lastLogin akun diupdate + token sesi BARU (authToken tetap per akun)
   - sesi terakhir = akun ini (autoLogin/getUserInfo mengikuti)
   Body = form main.min.js atau JSON polos. */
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
  /* r67: tamu default dari KODE (store.guest()) — config.json bebas user */
  var u = ((ctx.config && ctx.config.answer) || {}).user || require('../../data/store.js').guest();
  var q = parseReq(ctx.body);
  var name = String(q.username || '').replace(/^\s+|\s+$/g, '');
  var pass = String(q.password || '');
  if (!name) return ctx.sendErr(ctx.res, 'username is empty');
  if (!pass) return ctx.sendErr(ctx.res, 'password is empty');
  var store = require('../../data/store.js');
  /* r28: login akun yang SAMA → uid yang SAMA — dari registry akun (bukan uid
     config tamu). r58: akun tidak ada = error jujur, bukan dibuatkan. */
  var acc = store.loadAccount(name);
  if (!acc) return ctx.sendErr(ctx.res, 'user not exist');
  /* r58: password DICEK. passHash (sha256) = standar; field `password` plaintext
     warisan r28 dicocokkan sekali lalu dimigrasi; akun tanpa keduanya (pertama
     kali dipakai setelah update) = password ini menjadi passwordnya. */
  var ok = false, patch = { lastLogin: new Date().toISOString(), token: store.randToken() };
  if (acc.passHash) ok = (store.hash(pass) === acc.passHash);
  else if (acc.password !== undefined) { ok = (pass === String(acc.password)); patch.passHash = store.hash(pass); patch.password = undefined; }
  else { ok = true; patch.passHash = store.hash(pass); }
  if (!ok) return ctx.sendErr(ctx.res, 'wrong password'); /* r58: kata netral — tanpa kata 'error' agar baris log tidak salah ikon 🚨 */
  acc = store.touchAccount(name, patch);
  if (!acc.authToken) acc = store.touchAccount(name, { authToken: store.randToken() });
  var uid = String(acc.uid);
  try { /* r57: mode akun tersimpan */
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
      isGuest: '0', /* login akun bukan guest */
      openType: String(u.openType || '1'),
      isNewUser: 0, /* r58: login = bukan kelahiran akun (1 hanya dari registerUser) */
      isTrash: (u.isTrash === undefined ? 0 : u.isTrash)
    }
  }));
};
