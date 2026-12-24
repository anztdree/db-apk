'use strict';
/* /v1/auth/getUserInfo — data OBJECT in the QGUserInfo shape
   (bean/QGUserInfo: nickName/sexType/phone getString, isBindPhone/useWallet getInt).
   Nilai dari config.json → "sdk-server"."answer".userInfo (nickName fallback ke user.username). */
module.exports = function (ctx) {
  var A = (ctx.config && ctx.config.answer) || {};
  var ui = A.userInfo || {}, u = A.user || {};
  var store = require('../../data/store.js');
  /* r28: info user mengikuti akun terakhir yang login (registry akun) — bukan
     uid config tamu. getUserInfo = info akun sesi berjalan. */
  var acc = (store.lastAccount && store.lastAccount()) || null;
  var rec = null; try { rec = store.load(String((acc && acc.uid) || u.uid || '1001')); } catch (e) { }
  var sdkAcc = (rec && rec.sdkAccount) || null;
  ctx.send(ctx.res, {
    /* r57: nama profil mengikuti akun terdaftar di store (fallback config) */
    nickName: String((sdkAcc && sdkAcc.username) || (acc && acc.username) || ui.nickName || (u.username || '')),
    sexType: String(ui.sexType === undefined ? '0' : ui.sexType),
    phone: String(ui.phone || ''),
    isBindPhone: (ui.isBindPhone === undefined ? 0 : ui.isBindPhone),
    useWallet: (ui.useWallet === undefined ? 0 : ui.useWallet)
  });
};
