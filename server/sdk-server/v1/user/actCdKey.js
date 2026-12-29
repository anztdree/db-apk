'use strict';
/* /v1/user/actCdKey — r86 (owner 29 Des: "fungsi sdk di sini ituu banyak").
   Kontrak asli dex: redeem CDKEY. Implementasi LOKAL:
   - daftar cdkey hidup di config.json → "sdk-server"."answer"."cdkeys":
       "cdkeys": { "DBLOCAL2026": { "gift": "Starter Pack", "note": "..." }, ... }
     bisa diisi owner lewat panel (config.json bebas user) — tanpa APK baru.
   - key cocok → result:true + data:{giftId, giftName}; KEY per akun dihitung
     (acc.cdkeysUsed[key]) — redeem ulang akun sama → result:false "cdkey already used"
   - key tidak ada → result:false "cdkey invalid" (jujur — parser QG menampilkan msg). */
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
  var key = String(q.cdkey || q.cdKey || q.key || q.code || '').replace(/^\s+|\s+$/g, '').toUpperCase();
  if (!key) return ctx.sendErr(ctx.res, 'cdkey is empty');
  var table = ((ctx.config && ctx.config.answer) || {}).cdkeys || {};
  var gift = table[key];
  if (!gift) {
    try { ctx.LOG('user actCdKey FAILED!!! · cdkey:' + key + ' · not in the redeem table'); } catch (e) { }
    return ctx.sendErr(ctx.res, 'cdkey invalid');
  }
  var store = require('../../data/store.js');
  var acc = null;
  try {
    var ls = (store.getLastSession && store.getLastSession()) || null;
    acc = (ls && !ls.isGuest) ? (store.findAccountByUid && store.findAccountByUid(ls.uid)) || null : null;
  } catch (e) { }
  if (acc) {
    acc.cdkeysUsed = acc.cdkeysUsed || {};
    if (acc.cdkeysUsed[key]) {
      try { ctx.LOG('user actCdKey FAILED!!! · user:' + acc.username + ' · cdkey:' + key + ' · already redeemed'); } catch (e) { }
      return ctx.sendErr(ctx.res, 'cdkey already used');
    }
    acc.cdkeysUsed[key] = new Date().toISOString();
    store.saveAccount(String(acc.username), acc);
  }
  var giftName = (gift && (gift.gift || gift.name)) || 'reward';
  var giftId = (gift && gift.giftId) || key;
  try { ctx.LOG('user actCdKey SUCCESS!!! · user:' + ((acc && acc.username) || '-') + ' · cdkey:' + key + ' · gift:' + giftName); } catch (e) { }
  ctx.send(ctx.res, JSON.stringify({ giftId: String(giftId), giftName: String(giftName) }));
};
