'use strict';
/* /v1/data/report — REPORTING klien (gerbang awal r58). Fakta: device log r57
   membuktikan klien memanggil path ini ke :9006 (bukan di JS main.min.js, bukan
   literal di dex — pemanggil dipastikan saat run berikutnya lewat req decoded
   yang kini UTUH di baris http router r53/r55 + label elegan panel r59).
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
  if (dt || uid) { /* event tanpa nama & tanpa id (payload kosong) → cukup baris http router */
    var born = /create/i.test(dt); /* createRole / create_role / CreateRole — kelahiran karakter */
    ctx.LOG((born ? 'report createRole' : 'report ' + (dt || 'event')) + ' SUCCESS!!! · ' +
      'userId:' + (uid || '-') + (role ? ' · roleName:' + role : '') +
      (area ? ' · areaId:' + area : '') +
      (born ? ' · NEW CHARACTER CREATED 🎉' : '')); /* r70: bahasa internal game (owner: "tetep pakai bahasa internal game bukan bahasa Indonesia") — r42: SUCCESS!!! → ikon keluarga rpc */
  }
  ctx.send(ctx.res, '');
};
