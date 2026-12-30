'use strict';
/* /v1/data/report — REPORTING klien (gerbang awal r58). Fakta: device log r57
   membuktikan klien memanggil path ini ke :9006 (path tidak ada sebagai string
   di JS main.min.js maupun literal di dex — dan sejak r68 PEMANGGILNYA
   TERKONFIRMASI: ToolCommon.ReportToCpapiCreaterole → TSBrowser.executeFunction
   → dex SDK → HTTP /v1/data/report — lihat paragraf r68 di bawah).
   Isi payload = data event klien — DITERIMA dan DIJAWAB, bukan dibuang:
   - baris http router kini menampilkan req decoded + jawaban (tanpa 🚨 "belum
     punya file" lagi — endpoint ini resmi punya file, R15: URL path = file path)
   - jawaban = pola aman getNotice {result:true,msg:'',data:''} — parser klien
     paling tolerant, tidak memicu error check network
   - payload TIDAK ditulis ke file (aturan owner r39: log = hanya Ekspor panel)
     — data event tetap terlihat penuh di log panel (bisa di-Copy/Unduh/Ekspor)

   r68 (owner 26 Des: "reporitng sampai saat ini gak muncul di log") — event klien
   kini punya BARIS LOG SENDIRI yang jelas (dulu: tenggelam di baris http generik
   raksasa). Trigger terverifikasi dari main.min.js (sistem/js/main.min_777039fc.js):
   ToolCommon.ReportToCpapiCreaterole = {gameId:261, userId, areaId, roleName, sign}
   → TSBrowser.executeFunction('reportToCpapiCreaterole', e) → dex SDK →
   HTTP /v1/data/report — jalur yang SAMA dengan bukti gameReady di log HP 26 Des
   ({"dataType":"gameReady","userId":"",...}). Bentuk payload klien bervariasi
   (variant BSH5: uid/userRoleId/userRoleName/serverName) — semua dipetakan.
   createRole = NEW CHARACTER CREATED → baris paling menonjol. 'sign' TIDAK dicetak. */
function parseReq(raw) {
  var o = {}, i, eq, kv;
  if (!raw || typeof raw !== 'string') return o;
  try {
    if (raw.charAt(0) === '{') { var j = JSON.parse(raw); for (var k in j) o[k] = j[k]; return o; }
    kv = raw.split('&');
    for (i = 0; i < kv.length; i++) { eq = kv[i].indexOf('='); if (eq > 0) o[kv[i].slice(0, eq)] = kv[i].slice(eq + 1); }
    if (o.data !== undefined) {
      var dj = Buffer.from(decodeURIComponent(o.data), 'base64').toString('utf8');
      try { return JSON.parse(dj); } catch (e) { return o; }
    }
  } catch (e) { }
  return o;
}
module.exports = function (ctx) {
  var d = parseReq(ctx.body);
  var dt = String(d.dataType || d.eventType || d.type || d.event || '');
  var uid = String(d.userId || d.uid || d.userRoleId || '');
  var role = String(d.roleName || d.userRoleName || '');
  var area = String(d.areaId || d.serverId || d.serverName || '');
  /* r98 (owner: "reporting jenisnyaa? gak main.min.js log report kaya gitu .. kan
     mereka ngirim ke FB ada yg kemana gitu") — JENIS report = nama enum ASLI
     main.min.js @891249 (ReportDataType, 32 anggota verbatim — nilai 16 memang
     tidak ada di enum asli). "report 3" kini lahir sebagai "report 3 EnterGame"
     langsung di baris server, bukan tebakan tampilan. Bridge klien yang
     TERBUKTI di main.min.js: ToolCommon.ReportSdkInfoXX(ReportDataType…) /
     ReportToCpapiCreaterole → TSBrowser.executeFunction("report2Sdk" /
     "reportToCpapiCreaterole") → dex SDK → HTTP /v1/data/report. Bridge
     FaceBook/ThinkingData/Yahoo (ReportBsH5FaceBookSdkInfo("track",…) ·
     ThinkingdataSingleton · ta.track · reportLogToPP) adalah jalur lain yang
     tidak lewat endpoint ini — payload actionName/eventName diterima dan
     ditampilkan dengan kata ASLInya (track · CompleteRegistration · AddToCart ·
     Purchase · …). 'sign' TIDAK dicetak. */
  var RDT = {'1':'ChangeServer','2':'CreateRole','3':'EnterGame','4':'LevelUp','5':'ExitGame','6':'ChangeName','7':'EndGuide','8':'GetFirstRecharge','9':'GetVipLevelReward','10':'LevelAchieved','11':'LevelAchieved2','12':'LevelAchieved4','13':'LevelAchieved6','14':'LevelAchievedv2','15':'LevelAchievedv6','17':'LevelAchieved20','18':'LevelAchieved25','19':'LevelAchieved30','20':'LevelAchieved35','21':'LevelAchieved40','22':'SecondDaySign','23':'userLevelAchieved3','24':'userLevelAchieved6','25':'userLevelAchieved18','26':'userevelAchieved28','27':'firstViewRechargePanel','28':'blackStoneLoginCount4','29':'blackStoneLoginCount6','30':'blackStoneLessonFinish','31':'EnterGameFalse','32':'UserVipLevelUP'};
  var act = String(d.actionName || ''), evn = String(d.eventName || '');
  if (dt || uid || (act && evn)) { /* event tanpa nama & tanpa id (payload kosong) → cukup baris http router */
    var born = /create/i.test(dt); /* createRole / create_role / CreateRole — kelahiran karakter */
    var nm = born ? 'report createRole'
           : dt ? ('report ' + dt + (RDT[dt] ? ' ' + RDT[dt] : ''))
           : (act && evn ? 'report ' + act + ' ' + evn : 'report event');
    ctx.LOG(nm + ' SUCCESS!!! · ' +
      'userId:' + (uid || '-') + (role ? ' · roleName:' + role : '') +
      (area ? ' · areaId:' + area : '') +
      (!dt && act ? ' · actionName:' + act : '') + (!dt && evn ? ' · eventName:' + evn : '') +
      (born ? ' · NEW CHARACTER CREATED 🎉' : '')); /* r70: bahasa internal game — r42: SUCCESS!!! → ikon keluarga rpc · r98: nama enum + FB track verbatim */
  }
  /* r86 (owner 29 Des: "sempurnakan ... reporting") — reporting TIDAK cuma lewat log:
     1) ring event global.MODREPORT (50 terakhir) — statistik hidup server;
     2) lastEvent + counter per akun (acc.lastEvent, acc.events) — panel Users
        menampilkan aktivitas terakhir pemain sungguhan. */
  try {
    var g = (global.MODREPORT || (global.MODREPORT = []));
    if (g.length >= 50) g.shift();
    g.push({ at: new Date().toISOString(), type: (dt || 'event'), userId: uid, role: role, area: area });
    var store = require('../../data/store.js');
    var acc = null;
    if (uid) acc = (store.findAccountByUid && store.findAccountByUid(uid)) || null;
    if (acc) {
      acc.lastEvent = { type: (dt || 'event'), at: new Date().toISOString() };
      acc.events = (parseInt(acc.events, 10) || 0) + 1;
      if (role) acc.role = acc.role || {};
      if (role) acc.role.roleName = role;
      if (area && acc.role) acc.role.serverName = area;
      store.saveAccount(String(acc.username), acc);
    }
  } catch (eS) { }
  ctx.send(ctx.res, '');
};
