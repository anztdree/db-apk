'use strict';
/* /v1/auth/cUserTrash — r86 (owner 29 Des: "fungsi sdk di sini ituu banyak").
   Kontrak asli dex: penghapusan akun (trash) yang diminta DARI KLIEN SDK
   (delete account). Implementasi LOKAL SUNGGUHAN: akun sesi dihapus lewat
   store.deleteAccount — akun + data karakter pindah ke .trash (identik perilaku
   panel Users). Tamu default (uid 1001) dilindungi. */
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
    var name = String(q.username || '').replace(/^\s+|\s+$/g, '');
    if (name) acc = store.loadAccount(name);
    if (!acc) {
      var ls = (store.getLastSession && store.getLastSession()) || null;
      acc = (ls && !ls.isGuest) ? (store.findAccountByUid && store.findAccountByUid(ls.uid)) || null : null;
    }
  } catch (e) { }
  if (!acc) return ctx.sendErr(ctx.res, 'no signed-in account');
  if (String(acc.uid) === '1001') return ctx.sendErr(ctx.res, 'guest account is protected');
  var r = store.deleteAccount(String(acc.username));
  if (!r) return ctx.sendErr(ctx.res, 'account not found');
  try { ctx.LOG('auth cUserTrash SUCCESS!!! · user:' + acc.username + ' · uid:' + (r.uid || '-') + ' · ' + (r.moved ? r.moved.length : 0) + ' files → .trash'); } catch (e) { }
  ctx.send(ctx.res, '');
};
