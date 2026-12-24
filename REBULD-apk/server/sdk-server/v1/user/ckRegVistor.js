'use strict';
/* /v1/user/ckRegVistor — {result:true, data:{"isReged":int,"cdkey":str}} — data OBJECT
   (HWLoginActivity MSG_CHECK_REG_VISITOR: getInt("isReged"), getString("cdkey")).
   Nilai dari config.json → "sdk-server"."answer".ckRegVistor. */
module.exports = function (ctx) {
  var A = (ctx.config && ctx.config.answer) || {};
  ctx.send(ctx.res, A.ckRegVistor || { isReged: 0, cdkey: '' });
};
