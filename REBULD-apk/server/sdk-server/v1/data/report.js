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
     — data event tetap terlihat penuh di log panel (bisa di-Copy/Unduh/Ekspor) */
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
  /* terima apa pun bentuknya (JSON polos / form sv=v2) — isi penuh sudah tampil
     di baris http router (req decoded r55); jawab aman pola getNotice */
  parseReq(ctx.body); /* diparse agar data base64 tetap terbaca bila router melihat form mentah */
  ctx.send(ctx.res, '');
};
