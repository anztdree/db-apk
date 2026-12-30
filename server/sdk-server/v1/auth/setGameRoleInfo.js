'use strict';
/* /v1/auth/setGameRoleInfo — SDK memberi tahu server PROFIL ROLE game yang sedang
   dimainkan (keluarga report — role identitas di sisi SDK). Fakta dex:
   setGameRoleInfo = endpoint resmi SDK (string endpoint di classes.dex); nama
   field permintaannya belum bisa dipastikan tanpa run device — payload decoded
   tampil UTUH di baris http router (r53/r55) + label elegan panel r59, jadi run
   pertama menentukan field persisnya. Server menyimpan payload apa adanya ke
   record user sesi (rec.role) — natural: server "tahu" role pemainnya.
   Jawaban = pola aman {result:true,msg:'',data:''} (parser paling tolerant). */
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
  try {
    var store = require('../../data/store.js');
    /* uid sesi: dari payload bila dibawa, kalau tidak dari sesi terakhir */
    var uid = String(q.uid || q.userId || q.userid || '');
    if (!uid) { var ls = (store.getLastSession && store.getLastSession()) || null; uid = ls ? String(ls.uid) : ''; }
    var rec = uid ? store.load(uid) : null;
    if (rec) {
      rec.role = q; /* payload utuh — tanpa karangan field */
      rec.roleAt = new Date().toISOString();
      store.save(rec);
    }
    /* r86 (owner: "rincian user jelas") — profil role JUGA tersimpan di record akun
       (acc.role) → panel Users menampilkan Character / Level / Server langsung. */
    var acc = (store.findAccountByUid && uid) ? store.findAccountByUid(uid) : null;
    if (acc) {
      acc.role = q; acc.roleAt = rec ? rec.roleAt : new Date().toISOString();
      store.saveAccount(String(acc.username), acc);
    }
    function g(k) { var v = q[k]; return (v === undefined || v === null) ? '' : String(v); }
    var rn = g('roleName') || g('userRoleName') || g('nickName') || '-';
    var lv = g('level') || g('userRoleLevel') || g('roleLevel') || '-';
    try { ctx.LOG('auth setGameRoleInfo SUCCESS!!! · user:' + ((acc && acc.username) || uid || '-') + ' · roleName:' + rn + ' · roleLevel:' + lv); } catch (eL) { }
  } catch (e) { }
  ctx.send(ctx.res, '');
};
