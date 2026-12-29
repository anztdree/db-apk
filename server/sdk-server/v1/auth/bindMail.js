'use strict';
/* /v1/auth/bindMail — r86 (owner 29 Des: "sempurnakan ... reporting dan lainnya").
   Kontrak asli dex: UI aksi akun (bind email). Implementasi LOKAL SUNGGUHAN:
   email disimpan ke record akun sesi (terlihat langsung di panel Users —
   kolom EMAIL). Validasi bentuk email minimal x@y.z. */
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
  var mail = String(q.email || q.mail || q.bindEmail || '').replace(/^\s+|\s+$/g, '');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return ctx.sendErr(ctx.res, 'invalid email address');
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
  acc.email = mail;
  acc.edited = new Date().toISOString();
  store.saveAccount(String(acc.username), acc);
  try { ctx.LOG('auth bindMail SUCCESS!!! · user:' + acc.username + ' · email:' + mail); } catch (e) { }
  ctx.send(ctx.res, '');
};
