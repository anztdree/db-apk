
'use strict';
/* userMsg.getMsgList — kontrak 1:1 dari klien ASLI (main.min_777039fc.js, grep 28 Des):
   LoadingComplete (s): ts.processHandler({type:"userMsg",action:"getMsgList",
     userId:a,version:"1.0"},function(e){MailInfoManager.getInstance()
     .setMessageFriendSimpleList(e._brief),UIWindowManager.runSceneEntrust(i)},
     function(e){Logger.serverDebugLog("请求私信简要失败！！！"),
     UIWindowManager.runSceneEntrust(i)}) — SETELAH hero.getAttrs di akhir loading;
     GAGAL pun alur lanjut (runSceneEntrust tetap dipanggil — tidak memblokir).
     Juga getSimpleFriendMessage (tab Surat Pribadi papan surat dibuka).
   setMessageFriendSimpleList: t.messageFriendSimpleItemList={};
     for(var n in e._brief){var o=new UserMessageFriendSimpleItem;
     e._brief[n].lastMsgTime&&(o.lastMsgTime=e._brief[n].lastMsgTime),
     e._brief[n].lastReadTime&&(o.lastReadTime=e._brief[n].lastReadTime),
     o.msg=e._brief[n].msg,o.userInfo.deserialize(e._brief[n].userInfo),
     t.messageFriendSimpleItemList[n]=o}
   — respons yang dibaca klien HANYA `_brief` = PETA
     {friendId:{lastMsgTime,lastReadTime,msg,userInfo:entri TeamUserItem-wire
     (_serverId,_userId,_nickName,_headImage,…)}} — userInfo di-deserialize klien.
   Red dot (checkFriendMailRed): entri dihitung belum dibaca bila
     lastMsgTime > lastReadTime.
   - OFFLINE: belum ada simpanan pesan privat antar user → `_brief` peta kosong
     (kotak surat pribadi kosong + tanpa titik merah, bukan error).
   - Tanpa field karangan. */
module.exports = function (msg, ctx) {
  if (msg.userId === undefined) return { ret: 8, data: '', compress: false }; /* ERROR_LACK_PARAM id=8 */
  return W.ok({ _brief: {} });
};
