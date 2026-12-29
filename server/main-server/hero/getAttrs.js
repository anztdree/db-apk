
'use strict';
/* hero.getAttrs — kontrak 1:1 dari klien ASLI (main.min_777039fc.js, grep 28 Des):
   LoadingComplete: var o=HerosManager.getInstance().getHeroList() (UUID instance semua
     hero), r=function(){ts.processHandler({type:"hero",action:"getAttrs",userId:a,
     heros:o,version:"1.0"},function(e){HerosManager.getInstance().getAttrsCallBack(o,e),
     s()},function(e){Logger.serverDebugLog("失败！！！"),s()})}
     — dipanggil SETELAH heroImage.getAll sukses/gagal di akhir loading (bukti log HP
     28 Des: heroImage.getAll → hero.getAttrs → userMsg.getMsgList), dan setelah klien
     dapat hero baru (_addHeroes/_addTotal — saveGainWithOutItems/openLuckPoolGetTip:
     heros = id instance hero yang baru).
   getAttrsCallBack=function(e,t){for(var o in t._attrs){var a=n.getHero(e[o]);
     var r={};r._totalAttr=t._attrs[o],r._baseAttr=t._baseAttrs[o];
     n.setTotalAttrs(r,a)}} — respons yang dibaca klien HANYA `_attrs` + `_baseAttrs`
     = PETA per INDEKS heros request (kunci "0","1",…).
   - `_attrs` PETA KOSONG = loop tidak berjalan = atribut hero TIDAK dioverwrite —
     klien mempertahankan hitungan atribut lokalnya; jalur gagal klien pun sama
     (callback error → s() tetap lanjut, loading tidak terblokir).
   - Server offline belum menghitung totalAttr server-side (tidak ada capture
     produksi untuk dipakai) → peta kosong yang sah, BUKAN angka atribut karangan.
   - Tanpa field karangan lain. */
module.exports = function (msg, ctx) {
  if (msg.userId === undefined || !Array.isArray(msg.heros))
    return { ret: 8, data: '', compress: false }; /* ERROR_LACK_PARAM id=8 */
  return W.ok({ _attrs: {}, _baseAttrs: {} });
};
