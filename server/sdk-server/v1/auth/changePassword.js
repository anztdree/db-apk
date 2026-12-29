'use strict';
/* /v1/auth/changePassword — r86 (owner 29 Des: "fungsi sdk di sini ituu banyak").
   Kontrak asli dex: endpoint resmi SDK (UI aksi akun). Implementasi LOKAL SUNGGUHAN:
   - identitas = sesi terakhir (sessGet → findAccountByUid), atau q.username bila dibawa
   - bila akun punya passHash dan oldPassword tidak cocok → result:false "old password
     incorrect" (bentuk parser QG — pesan tampil di klien, tidak pernah bohong sukses)
   - sukses → passHash baru (sha256, TIDAK pernah plaintext), edited ditandai
   Jawaban sukses = pola aman {result:true,msg:'',data:''}. */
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
  var q = parseReq(ctx.body);
  var store = require('../../data/store.js');
  var acc = null;
  try {
    var name = String(q.username || q.account || '').replace(/^\s+|\s+$/g, '');
    if (name) acc = store.loadAccount(name);
    if (!acc) {
      var ls = (store.getLastSession && store.getLastSession()) || null;
      acc = ls ? (store.findAccountByUid && store.findAccountByUid(ls.uid)) || null : null;
      if (!acc && ls && ls.isGuest) acc = null;
    }
  } catch (e) { }
  if (!acc) return ctx.sendErr(ctx.res, 'no signed-in account');
  var np = String(q.newPassword || q.password || '');
  if (!np || np.length < 4) return ctx.sendErr(ctx.res, 'new password too short (min 4)');
  if (acc.passHash) {
    var op = String(q.oldPassword || q.password || '');
    if (store.hash(op) !== acc.passHash) return ctx.sendErr(ctx.res, 'old password incorrect');
  }
  acc.passHash = store.hash(np); delete acc.password;
  acc.edited = new Date().toISOString();
  store.saveAccount(String(acc.username), acc);
  try { ctx.LOG('auth changePassword SUCCESS!!! · user:' + acc.username + ' · password updated (sha256)'); } catch (e) { }
  ctx.send(ctx.res, '');
};
