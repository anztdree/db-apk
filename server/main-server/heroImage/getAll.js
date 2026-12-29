
'use strict';
/* heroImage.getAll — kontrak 1:1 dari klien ASLI (main.min_777039fc.js, grep 27 Des):
   LoadingComplete: ts.processHandler({type:"heroImage",action:"getAll",
     userId:UserInfoSingleton.getInstance().userId,version:"1.0"},function(e){
     HerosManager.getInstance().setAlreadyGainHeroID(e),r()},function(){
     Logger.serverDebugLog("请求图鉴失败！！！"),r()}) — dipanggil SEKALI di akhir
     loading, sebelum userMsg.getMsgList; gagal ≠ blokir (fallback r() tetap jalan).
   setAlreadyGainHeroID: for(var n in e._heros){var o=e._heros[n]._id,a=new HeroImageInfo;
     a.id=o,a.maxLevel=e._heros[n]._maxLevel,a.selfComments=[];
     var r=e._heros[n]._selfComments;if(r)for(var i=0;i<r.length;i++)a.selfComments.push(r[i])}
   — respons yang dibaca klien HANYA `_heros` = kumpulan hero YANG SUDAH DIMILIKI
     (buku hero): _id = heroDisplayId, _maxLevel = level hero sekarang,
     _selfComments = komentar pemilik entri buku (kosong = belum berkomentar).
   - Sumber = FAKTA store (sdk-server/data/store.js): state user dipersist di
     <uid>.json (u.state — enterGame), identitas = st.user._id (UUID yang klien
     kirim sbg userId). Hero yang belum dimiliki TIDAK masuk _heros.
   - Tanpa field karangan. */
var store = require('../../sdk-server/data/store.js');

module.exports = function (msg, ctx) {
  if (msg.userId === undefined) return { ret: 8, data: '', compress: false }; /* ERROR_LACK_PARAM id=8 */
  var me = null, accs = [], uids = {}, k;
  try { accs = store.listAccounts(); } catch (e) { }
  for (var i = 0; i < accs.length; i++) if (accs[i].uid) uids[String(accs[i].uid)] = true;
  try { if (store.pathOf('1001')) uids['1001'] = true; } catch (e) { } /* tamu default */
  for (k in uids) {
    var u = null;
    try { u = store.load(k); } catch (e) { }
    if (u && u.state && u.state.user && String(u.state.user._id) === String(msg.userId)) { me = u; break; }
  }
  var heros = [];
  if (me && me.state && me.state.heros && me.state.heros._heros) {
    var hk;
    for (hk in me.state.heros._heros) {
      var h = me.state.heros._heros[hk];
      heros.push({
        _id: h._heroDisplayId,
        _maxLevel: h._heroBaseAttr && h._heroBaseAttr._level !== undefined ? h._heroBaseAttr._level : 1,
        _selfComments: []
      });
    }
  }
  return W.ok({ _heros: heros });
};
