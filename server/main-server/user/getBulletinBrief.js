
'use strict';
/* user.getBulletinBrief — kontrak 1:1 dari klien ASLI (main.min_777039fc.js, grep 27 Des):
   MailInfoManager.getBulletinBrief: ts.processHandler({type:"user",action:"getBulletinBrief",
     userId:UserInfoSingleton.getInstance().userId,version:"1.0"},function(n){
       t.bulletinList={};for(var o in n._brief)t.bulletinList[o]={bulletin:"",
       bulletinTitle:n._brief[o].title,bulletinVersion:n._brief[o].version,
       order:n._brief[o].order};e&&e()}) — dipanggil saat enterGame (saveUserData:
       MailInfoManager.getInstance().getBulletinBrief()) dan tiap tab Papan Pengumuman
       dibuka (emailTabBarTap → checkAskNoticeTime).
   - Satu-satunya field respons yang klien baca = `_brief` = PETA
     {id:{title,version,order}} — teks penuh TIDAK di sini: klien menariknya
     per-entri lewat user.readBulletin (respons _bulletin,_bulletinTitle,
     _bulletinVersion) hanya saat entri dibuka (noticeItem_showDetalBtnTap).
   - OFFLINE: belum ada sumber pengumuman → `_brief` peta kosong — klien:
     bulletinList={} → noNoticeGroup tampil (papan kosong, bukan error).
   - Tanpa field karangan: respons PERSIS {_brief}. */
module.exports = function (msg, ctx) {
  if (msg.userId === undefined) return { ret: 8, data: '', compress: false }; /* ERROR_LACK_PARAM id=8 */
  return W.ok({ _brief: {} });
};
