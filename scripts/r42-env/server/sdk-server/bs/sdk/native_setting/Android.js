'use strict';
/* /bs/sdk/native_setting/Android — pengaturan BS QuickGame.
   Port dari asset QHinfo → 127.0.0.1:9006 (QuickGameManager.initThirdDataSDK reads
   ACCESS_URLS[0]). Nilai dari config.json → "sdk-server"."answer".native_setting. */
module.exports = function (ctx) {
  var A = (ctx.config && ctx.config.answer) || {};
  ctx.send(ctx.res, A.native_setting ||
    { connect_url: 'http://127.0.0.1:9006/', connect_start: 1, authToken: 'local',
      url: 'http://127.0.0.1:9006/', host: '127.0.0.1', port: ctx.config.port });
};
