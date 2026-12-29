'use strict';
/* /v1/auth/getUserInfo — data OBJECT in the QGUserInfo shape
   (bean/QGUserInfo: nickName/sexType/phone getString, isBindPhone/useWallet getInt).
   r58 (gerbang awal) — info user mengikuti SESI TERAKHIR yang sebenarnya:
   TAMU → nickName config (Player1001); AKUN → username akun sesi itu.
   Fallback: lastAccount (r28), lalu config. Akar bug lama: registry akun saja —
   begitu ada akun terdaftar, info tamu tidak pernah dijawab lagi. */
module.exports = function (ctx) {
  var A = (ctx.config && ctx.config.answer) || {};
  var ui = A.userInfo || {}, u = A.user || require('../../data/store.js').guest(); /* r67: tamu dari KODE — config.json bebas user */
  var store = require('../../data/store.js');
  var ls = (store.getLastSession && store.getLastSession()) || null;
  var acc = null, isGuest = null;
  if (ls && ls.isGuest) isGuest = true;
  else {
    acc = (ls ? (store.findAccountByUid && store.findAccountByUid(ls.uid)) : null) || (store.lastAccount && store.lastAccount()) || null;
    if (acc) isGuest = false;
  }
  var nick;
  if (isGuest) nick = String(ui.nickName || u.username || '');
  else nick = String((acc && acc.username) || ui.nickName || (u.username || ''));
  /* r86 (owner: "fungsi sdk di sini ituu banyak") — info akun kaya: email ter- bind
     (bindMail) + profil role (setGameRoleInfo) ikut dijawab — parser QG membaca field
     yang dikenalnya, field tambahan diabaikan aman. */
  var role = (acc && acc.role) || null;
  function g(k) { var v = role && role[k]; return (v === undefined || v === null) ? '' : String(v); }
  ctx.send(ctx.res, {
    nickName: nick,
    sexType: String(ui.sexType === undefined ? '0' : ui.sexType),
    phone: String(ui.phone || ''),
    isBindPhone: (ui.isBindPhone === undefined ? 0 : ui.isBindPhone),
    useWallet: (ui.useWallet === undefined ? 0 : ui.useWallet),
    email: String((acc && acc.email) || ui.email || ''),
    roleName: g('roleName') || g('userRoleName'),
    level: g('level') || g('userRoleLevel') || g('roleLevel')
  });
};
