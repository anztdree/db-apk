'use strict';
/* /v1/system/init — {result:true, data:"<JSON string>"} — parser model/e.cointhreat(String):
   * payTypes   MUST exist, otherwise the parser returns null → init fails ("pay type no key")
   * payFast    MUST be a string (getString), not a boolean
   * nodes      MUST be an object (getJSONObject), not an array
   * loginTypes JSONArray; "1" = YOUKE/guest (QGConstant.LOGIN_OPEN_TYPE_YOUKE),
     the presence of "\"1\"" (string) switches on the guest button (model/e.influencecomparisonrestore)
   * version    object (parser g): versionNo "0" → never triggers an update dialog
   * productConfig object (parser d), lightPackage object, serverInfo int inside nodes
   Nilai dari config.json → "sdk-server"."answer".{init,loginTypes,payTypes}. */
module.exports = function (ctx) {
  var A = (ctx.config && ctx.config.answer) || {};
  var i = A.init || {};
  ctx.send(ctx.res, JSON.stringify({
    loginTypes: A.loginTypes || ['1'],
    payTypes: A.payTypes || [{ payTypeId: '1', payName: 'Local' }],
    nodes: i.nodes || { serverInfo: 0, serverInfoData: [], removeEmail: 0, deleteAccount: 0 },
    isNotGift: (i.isNotGift === undefined ? 1 : i.isNotGift),
    showShare: (i.showShare === undefined ? 0 : i.showShare),
    showDiscount: (i.showDiscount === undefined ? 0 : i.showDiscount),
    webUrl: String(i.webUrl || ''),
    requestIp: String(i.requestIp || '127.0.0.1'),
    productConfig: i.productConfig || { useServiceCenter: '0', title: '', logo: '', useSms: '0', serviceInfo: '', isShowFloat: '0' },
    otherpayType: String(i.otherpayType || ''),
    payFast: String(i.payFast || '0'),
    lightPackage: i.lightPackage || { mustUpdate: '0', packageName: '', versionNum: '0', signKey: '', downloadUrl: '' },
    version: i.version || { versionNo: '0', versionName: '', versionUrl: '', isMust: '0', updateTips: '', updateTime: '' }
  }));
};
