'use strict';
/* /v1/system/getNotice — data is a JSON STRING (parser singersmooth:
   getBoolean("result") && getString("data").length()>2 → getJSONObject("data"));
   an empty data string means no notice — the game skips it (original experience).
   Nilai dari config.json → "sdk-server"."answer".notice. */
module.exports = function (ctx) {
  var n = ((ctx.config && ctx.config.answer) || {}).notice || { content: '', showNode: 0 };
  if (!String(n.content || '').trim()) return ctx.send(ctx.res, ''); /* no notice = original experience */
  ctx.send(ctx.res, JSON.stringify({ content: String(n.content), showNode: (n.showNode === undefined ? 0 : n.showNode) }));
};
