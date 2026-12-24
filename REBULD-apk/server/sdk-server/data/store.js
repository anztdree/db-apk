
'use strict';
/* store.js — DATABASE USER, MILIK sdk-server (keputusan owner 21 Des, r16:
   "data bagian dari user, user bagian dari sdk-server"). JSON per user di data/userData/.
   Dipakai lintas layanan (login/main/chat) via require — dalam satu proses ini,
   require lintas komponen = padanan "layanan game memanggil layanan akun SDK".
   Atomic write + backup (R13). Tanpa DB native. */
var FS = require('fs'), P = require('path');
var DIR = P.join(__dirname, 'userData');
function mkdirp(d) { var a = d.split(P.sep); for (var i = 1; i <= a.length; i++) { var x = a.slice(0, i).join(P.sep); if (x && !FS.existsSync(x)) FS.mkdirSync(x); } }
mkdirp(DIR);
function safeName(id) { return String(id).replace(/[^a-zA-Z0-9._-]/g, '_'); }
function pathOf(userId) { return P.join(DIR, safeName(userId) + '.json'); }
function load(userId) {
  var f = pathOf(userId);
  if (!FS.existsSync(f)) return null;
  try { return JSON.parse(FS.readFileSync(f, 'utf8')); }
  catch (e) { // berkas rusak → pakai backup
    try { return JSON.parse(FS.readFileSync(f + '.bak', 'utf8')); } catch (e2) { return null; }
  }
}
function save(user) {
  var f = pathOf(user.userId);
  try { if (FS.existsSync(f)) FS.copyFileSync(f, f + '.bak'); } catch (e) { }
  var tmp = f + '.tmp';
  FS.writeFileSync(tmp, JSON.stringify(user, null, 1));
  FS.renameSync(tmp, f);
  return user;
}
function create(userId, msg) {
  var u = {
    userId: String(userId), nickName: String(msg.nickName || userId),
    headerImage: String(msg.headImageUrl || ''), channel: String(msg.fromChannel || ''),
    subChannel: String(msg.subChannel || ''), created: new Date().toISOString(),
    lastLogin: null, isCreated: true, state: null
  };
  return save(u);
}
function savePart(userId, name, obj) {
  var f = P.join(DIR, safeName(userId) + '.' + name + '.json');
  var tmp = f + '.tmp';
  FS.writeFileSync(tmp, JSON.stringify({ userId: String(userId), saved: new Date().toISOString(), data: obj }, null, 1));
  FS.renameSync(tmp, f);
  return true;
}
/* ── r28 (owner: "setiap registrasi semua id 1001 .jelas ini cacat !") — AKUN SDK.
   Registry akun = DATA RUNTIME di folder data/userData/ (folder database user,
   sudah ada — bukan file repo baru). Satu akun = satu uid unik:
   - registerUser: akun BARU → uid baru (1002, 1003, …), file store sendiri
   - loginByName: akun yang SAMA → uid yang SAMA (dicari dari username)
   - registerVisitor: tamu tetap id config (uid 1001) — tamu memang satu
   Alokasi uid = counter tertinggi di disk + 1 (tanpa file config baru,
   tanpa asumsi: hanya melanjutkan urutan yang sudah ada). */
var DIRACC = P.join(DIR, 'accounts');
mkdirp(DIRACC);
function accPath(username) { return P.join(DIRACC, safeName(username) + '.json'); }
function loadAccount(username) {
  var f = accPath(username);
  try { return JSON.parse(FS.readFileSync(f, 'utf8')); } catch (e) { return null; }
}
function nextUid() {
  /* start di ATAS uid user config (tamu) — akun tidak boleh berbagi id tamu;
     lalu tertinggi dari SEMUA file user (termasuk akun) + 1 */
  var cfgUid = 1001;
  try { cfgUid = parseInt(String(global.__MODCFGUID || '1001'), 10) || 1001; } catch (e) { }
  var max = Math.max(1000, cfgUid);
  try { FS.readdirSync(DIR).forEach(function (x) {
    var m = /^(\d+)\.json$/.exec(x); if (m) { var n = +m[1]; if (n > max) max = n; }
  }); } catch (e) { }
  return String(max + 1);
}
function saveAccount(username, acc) {
  var tmp = accPath(username) + '.tmp';
  FS.writeFileSync(tmp, JSON.stringify(acc, null, 1));
  FS.renameSync(tmp, accPath(username));
  return acc;
}
function findAccountByUid(uid) {
  var out = null;
  try { FS.readdirSync(DIRACC).forEach(function (x) {
    if (out || !/\.json$/.test(x)) return;
    try { var a = JSON.parse(FS.readFileSync(P.join(DIRACC, x), 'utf8')); if (a.uid === String(uid)) out = a; } catch (e) { }
  }); } catch (e) { }
  return out;
}
function lastAccount() {
  var out = null, outAt = '';
  try { FS.readdirSync(DIRACC).forEach(function (x) {
    if (!/\.json$/.test(x)) return;
    try {
      var a = JSON.parse(FS.readFileSync(P.join(DIRACC, x), 'utf8'));
      var at = String(a.lastLogin || a.created || '');
      if (!out || at > outAt) { out = a; outAt = at; }
    } catch (e) { }
  }); } catch (e) { }
  return out;
}
/* ── r58 (gerbang awal: registrasi/login/guest terasa server asli) —
   1. Password TIDAK PERNAH disimpan mentah lagi: passHash = sha256 hex.
      Akun lama (field `password` warisan r28) dimigrasi otomatis saat
      login pertama — file akun baru tidak punya teks password.
   2. Sesi terakhir GLOBAL (lastSession.json): autoLogin/getUserInfo mengikuti
      sesi yang BENAR-BENAR terakhir — TAMU pun dihitung (r28 hanya melihat
      registry akun, tamu hilang begitu ada akun terdaftar).
   3. touchAccount = satu tempat update akun (lastLogin/token/rotasi) —
      lastAccount() jadi benar tanpa mengubah pemanggil lama. */
var CRYPTO = require('crypto');
function hash(pw) { return CRYPTO.createHash('sha256').update(String(pw), 'utf8').digest('hex'); }
function randToken() { return CRYPTO.randomBytes(16).toString('hex'); }
function touchAccount(username, patch) {
  var a = loadAccount(username);
  if (!a) return null;
  var k;
  for (k in patch || {}) { if (patch[k] === undefined) delete a[k]; else a[k] = patch[k]; }
  return saveAccount(username, a);
}
var SESSFILE = P.join(DIR, 'lastSession.json');
function setLastSession(uid, isGuest) {
  var tmp = SESSFILE + '.tmp';
  FS.writeFileSync(tmp, JSON.stringify({ uid: String(uid), isGuest: !!isGuest, at: new Date().toISOString() }));
  FS.renameSync(tmp, SESSFILE);
  return true;
}
function getLastSession() {
  try { var s = JSON.parse(FS.readFileSync(SESSFILE, 'utf8')); if (s && s.uid) return s; } catch (e) { }
  return null;
}
module.exports = { load: load, save: save, create: create, savePart: savePart, pathOf: pathOf,
  loadAccount: loadAccount, saveAccount: saveAccount, nextUid: nextUid, findAccountByUid: findAccountByUid, lastAccount: lastAccount,
  hash: hash, randToken: randToken, touchAccount: touchAccount, setLastSession: setLastSession, getLastSession: getLastSession };
