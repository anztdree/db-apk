/* backpack.plus — R17, dari bedah main.min.js (HeroBagUpgrade.confirmBtnTap):
   ts.processHandler({type:"backpack",action:"plus",userId,version:"1.0"}) → sukses:
   UserInfoSingleton.heroBackPack = e._level (setter: bagplus[e].max — kunci valid
   1..61) + ItemsCommonSingleton.resetTtemsCallBack(e) (ter-guard: if (e._changeInfo)).
   Tanpa file ini stub {errorCode:0} membuat e._level undefined → crash 'max' of
   undefined yang sama dengan enterGame sebelum R17. Mod: gratis — level +1 (maks 61). */
'use strict';
var store = require('../../sdk-server/data/store.js');
var MAX = 61; // kunci terakhir tabel bagPlus.json asli
module.exports = function (msg, ctx) {
  var userId = String((msg && msg.userId) || '');
  var u = store.load(userId);
  if (!u) return W.ok({ errorCode: 1, errorMessage: 'user not found' });
  var st = (u.state = u.state || {});
  var cur = Number(st.backpackLevel) || 1;
  if (cur < MAX) { st.backpackLevel = cur + 1; try { store.save(u); } catch (e) { } }
  return W.ok({ errorCode: 0, _level: st.backpackLevel });
};
