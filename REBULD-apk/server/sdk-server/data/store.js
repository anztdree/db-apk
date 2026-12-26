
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
/* ── r67 (owner 25 Des: "di bagian config.json kok bisa ada user yg di hardcode
   jelas tidak boleh") — TAMU DEFAULT pindah dari config.json ke KODE.
   config.json kini BEBAS data user ("answer".user & "answer".userInfo dihapus);
   guest = konstanta kode di sini, endpoint v1/user & v1/auth memakai
   store.guest() sebagai fallback. nextUid tetap mulai DI ATAS uid tamu (1001) —
   tamu dan akun tidak pernah berbagi id. */
var DEFAULT_GUEST = { uid: '1001', username: 'Player1001', displayUid: '1001',
  token: 'local-token-1001', authToken: 'local-token-1001', isGuest: '1',
  openType: '1', isNewUser: 0, isTrash: 0 };
function guest() { return JSON.parse(JSON.stringify(DEFAULT_GUEST)); }
/* r68 — TAG VERSI (bukti HP 26 Des: sistem/debug sudah r67 tapi folder sdk-server
   di perangkat masih lama → "menu user kosong, visual tak berubah" tanpa jejak).
   Tag tampil di: boot log (sdk store), GET /users, GET /status, pill panel.
   Tag beda dengan panel = salinan sdk-server tidak lengkap → owner langsung
   tahu folder mana yang tertinggal. WAJIB naik setiap ronde yang menyentuh
   sdk-server. */
var R_TAG = 'r68';
function tag() { return R_TAG; }
/* ── r67 — MANAJEMEN USER (owner: "ganti tombol system dengan list user yg
   terdaftar bisa edit hapus user") — dipakai endpoint /users debug server :4000.
   List TANPA passHash/token (rahasia tidak pernah keluar ke panel). Edit:
   ganti username (rename file akun + nickName/sdkAccount di data user) dan/
   atau password (passHash sha256). Hapus: akun + seluruh data user (karakter)
   PINDAH ke data/userData/.trash — bukan unlink, bisa dipulihkan manual. */
function listAccounts() {
  var out = [];
  try { FS.readdirSync(DIRACC).forEach(function (x) {
    if (!/\.json$/.test(x)) return;
    var a = null; try { a = JSON.parse(FS.readFileSync(P.join(DIRACC, x), 'utf8')); } catch (e) { }
    if (a && a.username) out.push({ username: String(a.username), uid: String(a.uid || ''),
      isGuest: !!a.isGuest, isNewUser: !!a.isNewUser, created: String(a.created || ''),
      lastLogin: String(a.lastLogin || ''), hasData: !!FS.existsSync(pathOf(String(a.uid || ''))) });
  }); } catch (e) { }
  out.sort(function (p, q) { var a = parseInt(p.uid, 10) || 0, b = parseInt(q.uid, 10) || 0; return a - b; });
  return out;
}
function renameAccount(username, patch) {
  var acc = loadAccount(username);
  if (!acc) return null;
  var nu = String((patch && patch.newUsername) || '').replace(/^\s+|\s+$/g, '');
  if (nu && !/^[a-zA-Z0-9._@-]+$/.test(nu)) return { error: 'username hanya boleh huruf, angka, titik, garis' };
  if (nu && nu !== username && loadAccount(nu)) return { error: 'username sudah dipakai' };
  if (nu && nu !== username) {
    try { FS.renameSync(accPath(username), accPath(nu)); } catch (e) { return { error: 'rename file gagal' }; }
    acc.username = nu;
    try { var rec = load(String(acc.uid)); if (rec) { rec.nickName = nu; rec.sdkAccount = { isGuest: false, username: nu, at: new Date().toISOString() }; save(rec); } } catch (e) { }
  }
  if (patch && patch.newPassword) { acc.passHash = hash(patch.newPassword); delete acc.password; }
  acc.edited = new Date().toISOString();
  return saveAccount(nu || username, acc);
}
function deleteAccount(username) {
  var acc = loadAccount(username);
  if (!acc) return null;
  if (String(acc.uid) === '1001') return { protected: true }; /* tamu default — dilindungi */
  var moved = [], trash = P.join(DIR, '.trash');
  mkdirp(trash);
  var stamp = Date.now() + '.' + safeName(username) + '.';
  function toTrash(f) { try { if (FS.existsSync(f)) { FS.renameSync(f, P.join(trash, stamp + P.basename(f))); moved.push(P.basename(f)); } } catch (e) { } }
  toTrash(accPath(username));
  try { var uid = String(acc.uid);
    FS.readdirSync(DIR).forEach(function (x) { /* data user + part + backup: uid.json, uid.xxx.json, uid.json.bak */
      if (x === safeName(uid) + '.json' || x === safeName(uid) + '.json.bak' ||
          (x.indexOf(safeName(uid) + '.') === 0 && /\.json(\.bak)?(\.tmp)?$/.test(x))) toTrash(P.join(DIR, x));
    });
    FS.readdirSync(DIRACC).forEach(function (x) { if (/\.tmp$/.test(x) && x.indexOf(safeName(username)) === 0) toTrash(P.join(DIRACC, x)); });
  } catch (e) { }
  return { ok: true, uid: String(acc.uid), moved: moved, trash: trash };
}
module.exports = { load: load, save: save, create: create, savePart: savePart, pathOf: pathOf,
  loadAccount: loadAccount, saveAccount: saveAccount, nextUid: nextUid, findAccountByUid: findAccountByUid, lastAccount: lastAccount,
  hash: hash, randToken: randToken, touchAccount: touchAccount, setLastSession: setLastSession, getLastSession: getLastSession,
  guest: guest, tag: tag, listAccounts: listAccounts, renameAccount: renameAccount, deleteAccount: deleteAccount };
