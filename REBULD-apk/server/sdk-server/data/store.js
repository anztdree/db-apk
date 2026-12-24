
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
module.exports = { load: load, save: save, create: create, savePart: savePart, pathOf: pathOf };
