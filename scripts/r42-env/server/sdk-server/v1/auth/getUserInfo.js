'use strict';
/* /v1/auth/getUserInfo — data OBJECT in the QGUserInfo shape
   (bean/QGUserInfo: nickName/sexType/phone getString, isBindPhone/useWallet getInt).
   Nilai dari config.json → "sdk-server"."answer".userInfo (nickName fallback ke user.username). */
module.exports = function (ctx) {
  var A = (ctx.config && ctx.config.answer) || {};
  var ui = A.userInfo || {}, u = A.user || {};
  ctx.send(ctx.res, {
    nickName: String(ui.nickName || (u.username || '')),
    sexType: String(ui.sexType === undefined ? '0' : ui.sexType),
    phone: String(ui.phone || ''),
    isBindPhone: (ui.isBindPhone === undefined ? 0 : ui.isBindPhone),
    useWallet: (ui.useWallet === undefined ? 0 : ui.useWallet)
  });
};
