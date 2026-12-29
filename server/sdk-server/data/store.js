
'use strict';
/* store.js — DATABASE USER, MILIK sdk-server (keputusan owner 21 Des, r16:
   "data bagian dari user, user bagian dari sdk-server"). Dipakai lintas layanan
   (login/main/chat) via require — dalam satu proses ini, require lintas komponen
   = padanan "layanan game memanggil layanan akun SDK".

   FINAL — BACKEND SQLITE (owner 28 Des: "sdk ini mengatur banyak hal. kalau sdk
   user dalam bentuk json jelas itu akan bikin rusak. seharusnya sqlite." +
   keputusan rebuild final: "kita baru aja mulai rebuild jadi gk ada data user
   tersimpan — SQLite dibuat BARU BERSIH, TANPA migrasi JSON"):
   SEMUA data user/akun/sesi hidup di SATU file SQLite — data/store.sqlite
   (satu baris = satu data; tulis = atomik; tidak ada lagi JSON setengah jadi
   bila proses mati di tengah tulis). Backend dipilih otomatis saat boot dan
   disebut di boot log (sdk/index.js membaca store.backend()):
     1. node:sqlite — Node ≥22.5, sync, tanpa dependensi (sandbox/server baru)
     2. sql.js      — SQLite resmi kompilasi WASM, murni JS tanpa native
                      (dibundel di server/sdk-server/vendor/sql.js di dalam seed APK;
                      init sinkron via hook instantiateWasm + WebAssembly.Module
                      yang sync — DB terbuka sebelum event I/O pertama, jadi
                      request HTTP pertama pun menemui DB sudah siap)
     3. JSON        — fallback persis perilaku lama (file per-user + atomic
                      tmp+rename + .bak) — hanya bila 1 dan 2 tidak tersedia
   TANPA MIGRASI (keputusan owner 28 Des): DB SQLite dibuat BARU BERSIH saat
   pertama jalan — file JSON lama (userData/, accounts/, lastSession.json)
   dibiarkan UTUH tak tersentuh (pelajaran r25: server tidak pernah menghapus
   data owner diam-diam), tapi tidak pernah dibaca lagi. Tag store = 'final'.
   Skema (format file sama untuk kedua backend — SQLite asli):
     users(uid PK, data)              = data user   (dulu <uid>.json)
     parts(uid+name PK, data)         = savePart    (dulu <uid>.<name>.json)
     accounts(username PK, uid, data) = registry    (dulu accounts/<user>.json)
     kv(k PK, v)                      = lastSession + meta
     trash(k PK, data, at)            = deleteAccount (dulu folder .trash — tetap pulihable)
   API TIDAK BERUBAH (kontrak r58/r67/r68): load, save, create, savePart,
   pathOf, loadAccount, saveAccount, nextUid, findAccountByUid, lastAccount,
   hash, randToken, touchAccount, setLastSession, getLastSession, guest, tag,
   listAccounts, renameAccount, deleteAccount. TAMBAHAN final: backend() dan
   ready (Promise — resolve begitu backend terbuka). Tag store → 'final'. */
var FS = require('fs'), P = require('path'), CRYPTO = require('crypto');
/* r89 (owner 29 Des: "udah pasang versi 1.1.7 masih aja login jadi guest · padahal udah
   registrasi by email · tiba tiba berubah") — LOKASI STORE DIPINDAH KE ZONA AMAN DEX.
   Fakta dex (classes2.dex BootProvider, dibedah 29 Des):
   - tiap boot: rmRF('server/server') · rmRF('server/log-server') · rmRF('server/data')
     TANPA syarat, SEBELUM gate VERSION;
   - saat VERSION naik: rmRFKeep(server) menghapus SEMUA kecuali 'sistem/data/userData'
     dan 'sistem/debug/log' (rmRFKeep1, string eksak di dex).
   → store.sqlite lama di sdk-server/data/ DI LUAR daftar itu = terhapus tiap upgrade
     seed (semua akun hilang saat pindah versi APK). Kini DB + folder JSON fallback
     hidup di sistem/data/userData/sdk-store/ — dilindungi rmRFKeep DEX, kebal
     upgrade versi dan rmRF harian. Bila folder aman tak bisa dibuat → fallback
     lokasi lama (perilaku 1.1.7). MODSTORE_DIR / MODSTORE_DB = tuas debug. */
var PROTECTED = P.join(__dirname, '..', '..', 'sistem', 'data', 'userData', 'sdk-store');
function mkProtected() {
  try { FS.mkdirSync(PROTECTED, { recursive: true });
    FS.accessSync(PROTECTED, FS.constants.W_OK); return true; } catch (e) { return false; }
}
var IN_SAFE = mkProtected();
var DIR = IN_SAFE ? PROTECTED : P.join(__dirname, 'userData');  /* folder data JSON/sqlite — kini zona aman dex */
var DBFILE = IN_SAFE ? P.join(PROTECTED, 'store.sqlite') : P.join(__dirname, 'store.sqlite'); /* r81/r89: satu file database — sumber kebenaran, kini kebal rmRFKeep */
try { if (process.env.MODSTORE_DIR) { DIR = String(process.env.MODSTORE_DIR); IN_SAFE = true; }
      if (process.env.MODSTORE_DB) { DBFILE = String(process.env.MODSTORE_DB); } } catch (eE) { }
function storePath() { return DBFILE; }        /* r89: jalur DB utk boot self-check panel */
function inSafeZone() { return IN_SAFE; }      /* r89: true = DB di dalam zona aman rmRFKeep */
function slog(line) { try { if (typeof global.LOG === 'function') global.LOG(line); } catch (e) { } }
function mkdirp(d) { var a = d.split(P.sep); for (var i = 1; i <= a.length; i++) { var x = a.slice(0, i).join(P.sep); if (x && !FS.existsSync(x)) FS.mkdirSync(x); } }
mkdirp(DIR);
function safeName(id) { return String(id).replace(/[^a-zA-Z0-9._-]/g, '_'); }
function pathOf(userId) { return P.join(DIR, safeName(userId) + '.json'); } /* kompat r16: path data user versi JSON */

function hash(pw) { return CRYPTO.createHash('sha256').update(String(pw), 'utf8').digest('hex'); }
function randToken() { return CRYPTO.randomBytes(16).toString('hex'); }

/* ═════════ BACKEND 3 — JSON (perilaku lama, verbatim r58/r67/r68) ═════════ */
var J = {
  isSqlite: false,
  load: function (userId) {
    var f = pathOf(userId);
    if (!FS.existsSync(f)) return null;
    try { return JSON.parse(FS.readFileSync(f, 'utf8')); }
    catch (e) { try { return JSON.parse(FS.readFileSync(f + '.bak', 'utf8')); } catch (e2) { return null; } }
  },
  save: function (user) {
    var f = pathOf(user.userId);
    try { if (FS.existsSync(f)) FS.copyFileSync(f, f + '.bak'); } catch (e) { }
    var tmp = f + '.tmp';
    FS.writeFileSync(tmp, JSON.stringify(user, null, 1));
    FS.renameSync(tmp, f);
    return user;
  },
  savePart: function (userId, name, obj) {
    var f = P.join(DIR, safeName(userId) + '.' + name + '.json');
    var tmp = f + '.tmp';
    FS.writeFileSync(tmp, JSON.stringify({ userId: String(userId), saved: new Date().toISOString(), data: obj }, null, 1));
    FS.renameSync(tmp, f);
    return true;
  },
  accDir: P.join(DIR, 'accounts'),
  accPath: function (username) { return P.join(J.accDir, safeName(username) + '.json'); },
  loadAccount: function (username) {
    try { return JSON.parse(FS.readFileSync(J.accPath(username), 'utf8')); } catch (e) { return null; }
  },
  saveAccount: function (username, acc) {
    mkdirp(J.accDir);
    var f = J.accPath(username), tmp = f + '.tmp';
    FS.writeFileSync(tmp, JSON.stringify(acc, null, 1));
    FS.renameSync(tmp, f);
    return acc;
  },
  eachAccount: function (fn) {
    try { FS.readdirSync(J.accDir).forEach(function (x) {
      if (!/\.json$/.test(x)) return;
      var a = null; try { a = JSON.parse(FS.readFileSync(P.join(J.accDir, x), 'utf8')); } catch (e) { }
      if (a) fn(a);
    }); } catch (e) { }
  },
  findAccountByUid: function (uid) {
    var out = null;
    J.eachAccount(function (a) { if (!out && String(a.uid) === String(uid)) out = a; });
    return out;
  },
  /* r89: versi JSON backend — sama kontraknya dgn sqlite ( authToken / token cocok eksak ) */
  findAccountByToken: function (tok) {
    var t = String(tok || ''), out = null;
    if (!t) return null;
    J.eachAccount(function (a) { if (!out && a && (String(a.authToken || '') === t || String(a.token || '') === t)) out = a; });
    return out;
  },
  lastAccount: function () {
    var out = null, outAt = '';
    J.eachAccount(function (a) {
      var at = String(a.lastLogin || a.created || '');
      if (!out || at > outAt) { out = a; outAt = at; }
    });
    return out;
  },
  nextUid: function () {
    var cfgUid = 1001;
    try { cfgUid = parseInt(String(global.__MODCFGUID || '1001'), 10) || 1001; } catch (e) { }
    var max = Math.max(1000, cfgUid);
    try { FS.readdirSync(DIR).forEach(function (x) {
      var m = /^(\d+)\.json$/.exec(x); if (m) { var n = +m[1]; if (n > max) max = n; }
    }); } catch (e) { }
    return String(max + 1);
  },
  listAccounts: function () {
    var out = [];
    J.eachAccount(function (a) {
      if (a && a.username) out.push(acctRow(a, !!FS.existsSync(pathOf(String(a.uid || '')))));
    });
    out.sort(function (p, q) { var a = parseInt(p.uid, 10) || 0, b = parseInt(q.uid, 10) || 0; return a - b; });
    return out;
  },
  sessSet: function (uid, isGuest) {
    var f = P.join(DIR, 'lastSession.json'), tmp = f + '.tmp';
    FS.writeFileSync(tmp, JSON.stringify({ uid: String(uid), isGuest: !!isGuest, at: new Date().toISOString() }));
    FS.renameSync(tmp, f);
    return true;
  },
  sessGet: function () {
    try { var s = JSON.parse(FS.readFileSync(P.join(DIR, 'lastSession.json'), 'utf8')); if (s && s.uid) return s; } catch (e) { }
    return null;
  },
  /* rename/delete versi FILE — verbatim perilaku lama r67 (folder .trash) */
  renameAccount: function (username, patch) {
    var acc = J.loadAccount(username);
    if (!acc) return null;
    var nu = String((patch && patch.newUsername) || '').replace(/^\s+|\s+$/g, '');
    if (nu && !/^[a-zA-Z0-9._@-]+$/.test(nu)) return { error: 'username hanya boleh huruf, angka, titik, garis' };
    if (nu && nu !== username && J.loadAccount(nu)) return { error: 'username sudah dipakai' };
    if (nu && nu !== username) {
      try { FS.renameSync(J.accPath(username), J.accPath(nu)); } catch (e) { return { error: 'rename file gagal' }; }
      acc.username = nu;
      try { var rec = J.load(String(acc.uid)); if (rec) { rec.nickName = nu; rec.sdkAccount = { isGuest: false, username: nu, at: new Date().toISOString() }; J.save(rec); } } catch (e) { }
    }
    if (patch && patch.newPassword) { acc.passHash = hash(patch.newPassword); delete acc.password; }
    acc.edited = new Date().toISOString();
    return J.saveAccount(nu || username, acc);
  },
  deleteAccount: function (username) {
    var acc = J.loadAccount(username);
    if (!acc) return null;
    if (String(acc.uid) === '1001') return { protected: true };
    var moved = [], trash = P.join(DIR, '.trash');
    mkdirp(trash);
    var stamp = Date.now() + '.' + safeName(username) + '.';
    function toTrash(f) { try { if (FS.existsSync(f)) { FS.renameSync(f, P.join(trash, stamp + P.basename(f))); moved.push(P.basename(f)); } } catch (e) { } }
    toTrash(J.accPath(username));
    try { var uid = String(acc.uid);
      FS.readdirSync(DIR).forEach(function (x) {
        if (x === safeName(uid) + '.json' || x === safeName(uid) + '.json.bak' ||
            (x.indexOf(safeName(uid) + '.') === 0 && /\.json(\.bak)?(\.tmp)?$/.test(x))) toTrash(P.join(DIR, x));
      });
      FS.readdirSync(J.accDir).forEach(function (x) { if (/\.tmp$/.test(x) && x.indexOf(safeName(username)) === 0) toTrash(P.join(J.accDir, x)); });
    } catch (e) { }
    return { ok: true, uid: String(acc.uid), moved: moved, trash: trash };
  }
};

/* ═════════ r67 — TAMU DEFAULT (kode, bukan config — config bebas data user) ═════════
   r88 (owner 29 Des: "login by guest pun seharusnya masuk dan terbaca dan tersimpan") —
   tamu kini AKUN REGISTRI PENUH: baris accounts (isGuest:1) + record users — tamu
   tampil di panel Users, uid TIDAK berubah tiap login (save game tamu utuh),
   dan autoLogin memakai identitas registri ini (bukan config karangan). */
var DEFAULT_GUEST = { uid: '1001', username: 'Player1001', displayUid: '1001',
  token: 'local-token-1001', authToken: 'local-token-1001', isGuest: '1',
  openType: '1', isNewUser: 0, isTrash: 0 };
function guest() { return JSON.parse(JSON.stringify(DEFAULT_GUEST)); }
/* r88 — TAMU AWET: cari akun tamu di registri (isGuest) → pakai itu;
   belum ada → buat baris accounts + record users dari DEFAULT_GUEST.
   Dipakai registerVisitor & autoLogin — identitas tamu STABIL lintas restart. */
function ensureGuest() {
  var g = guest(), found = null;
  eachAccountAll(function (a) { if (!found && a && a.isGuest) found = a; });
  if (!found) {
    found = { uid: g.uid, username: g.username, displayUid: g.uid,
      token: g.token, authToken: g.authToken, isGuest: true,
      openType: g.openType, isNewUser: false, isTrash: 0,
      created: new Date().toISOString(), lastLogin: new Date().toISOString() };
    saveAccount(found.username, found);
    try { var rec = load(found.uid); if (!rec) create(found.uid, { nickName: found.username, fromChannel: 'BS' }); } catch (e) { }
  }
  return found;
}
/* r88 — pemindaian seluruh registri (kedua backend, bentuk sama): fn(acc) per baris */
function eachAccountAll(fn) {
  var B = pick();
  if (B && B.eachAccountRaw) return B.eachAccountRaw(fn);
  if (B === J) return J.eachAccount(fn);
}

/* ═════════ r86 — BARIS AKUN UNTUK PANEL (rincian user jelas, keputusan owner 29 Des) ═════════
   Satu bentuk untuk JSON shim & sqlite: panel Users membaca field ini langsung —
   email (bindMail), role (setGameRoleInfo: roleName/level/server), lastEvent (report
   analytics terakhir), passSet (password hash terpasang), edited (edit terakhir). */
function acctRow(a, hasData, isSess) {
  var role = (a && a.role) || null;
  function pick(o, keys) { for (var i = 0; i < keys.length; i++) { var v = o && o[keys[i]]; if (v !== undefined && v !== null && String(v) !== '') return String(v); } return ''; }
  return {
    username: String(a.username), uid: String(a.uid || ''),
    isGuest: !!a.isGuest, isNewUser: !!a.isNewUser,
    created: String(a.created || ''), lastLogin: String(a.lastLogin || ''),
    edited: String(a.edited || ''), email: String(a.email || ''),
    passSet: !!a.passHash,
    roleName: pick(role, ['roleName', 'userRoleName', 'nickName']),
    level: pick(role, ['level', 'userRoleLevel', 'roleLevel']),
    server: pick(role, ['serverName', 'areaId', 'serverId', 'zoneId']),
    lastEvent: a.lastEvent ? { type: String(a.lastEvent.type || ''), at: String(a.lastEvent.at || '') } : null,
    hasData: !!hasData,
    session: !!isSess /* r88: uid ini = sesi berjalan (lastSession) — badge panel */
  };
}

/* ═════════ TAG + BACKEND (r86) ═════════
   Tag tampil di: boot log (sdk store), GET /users, GET /status, pill panel.
   Tag beda dengan panel = salinan sdk-server tidak lengkap → owner langsung
   tahu folder mana yang tertinggal. r86 = rincian user penuh di panel + SDK
   berfungsi lebih banyak (changePassword/bindMail/actCdKey/cUserTrash). */
var R_TAG = 'r91';
function tag() { return R_TAG; }
var BACKEND = null;    /* 'node:sqlite' | 'sql.js' | 'json' */
function backend() { return BACKEND; }
var READY_RESOLVE = null;
var ready = new Promise(function (res) { READY_RESOLVE = res; });
/* r87 — JENDELA WARMING (bukti HP 29 Des 08:24: boot log "gagal baca data/store.js ·
   store backend belum siap"): backend sql.js (nodejs-mobile tanpa node:sqlite)
   membuka DB lewat Promise WASM — beberapa callback boot (listen :9006, self-check)
   bisa berlari SEBELUM .then() jalan. Kini API publik TIDAK PERNAH melempar
   "belum siap": selama jendela itu semua panggilan dilayani backend JSON (baca =
   jujur kosong), tulisan dicatat di JWRITES lalu DIPUTAR ke sqlite begitu WASM
   terbuka — tidak ada data hilang, tidak ada error boot. */
var WARMING = false;
var JWRITES = [];
function replayJWrites() {
  if (!JWRITES.length) return;
  var n = 0, i, w;
  for (i = 0; i < JWRITES.length; i++) {
    try { w = JWRITES[i];
      if (w.k === 'save') S.save(w.u);
      else if (w.k === 'saveAccount') S.saveAccount(w.name, w.u);
      else if (w.k === 'savePart') S.savePart(w.uid, w.name, w.obj);
      else if (w.k === 'sessSet') S.sessSet(w.uid, w.isGuest);
      n++;
    } catch (e) { slog('sdk store ⚠️ replay warming gagal (' + (w && w.k) + '): ' + ((e && e.message) || e)); }
  }
  JWRITES = [];
  slog('sdk store · jendela warming ditutup · replay ' + n + ' tulisan JSON → sqlite (data utuh)');
}
function pick() { if (S) return S; if (WARMING) return J; throw new Error('store backend belum siap (bukan kehilangan data — ulangi request)'); }

/* ═════════ r81 — BACKEND SQLITE (1: node:sqlite · 2: sql.js WASM) ═════════ */
var SQLDB = null;      /* sql.js: handle DB di memori */
var SQLSCHEMA =
  'CREATE TABLE IF NOT EXISTS users(uid TEXT PRIMARY KEY, data TEXT NOT NULL);' +
  'CREATE TABLE IF NOT EXISTS parts(uid TEXT NOT NULL, name TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(uid,name));' +
  'CREATE TABLE IF NOT EXISTS accounts(username TEXT PRIMARY KEY, uid TEXT NOT NULL, data TEXT NOT NULL);' +
  'CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT NOT NULL);' +
  'CREATE TABLE IF NOT EXISTS trash(k TEXT PRIMARY KEY, data TEXT NOT NULL, at TEXT NOT NULL);';
function sqlFlush() {
  /* atomik: tulis tmp lalu rename — file utuh tidak pernah tersentuh tulisan setengah */
  var tmp = DBFILE + '.tmp';
  FS.writeFileSync(tmp, Buffer.from(SQLDB.export()));
  FS.renameSync(tmp, DBFILE);
}
function sqlAll(sql, args) {
  var st = SQLDB.prepare(sql); try { if (args && args.length) st.bind(args); var rows = []; while (st.step()) rows.push(st.getAsObject()); return rows; } finally { st.free(); }
}
function sqlRun(sql, args) {
  var st = SQLDB.prepare(sql); try { if (args && args.length) st.bind(args); st.step(); } finally { st.free(); }
  sqlFlush(); /* sql.js = DB di memori — tiap mutasi langsung diserahkan ke disk */
}
/* pabrik API backend sqlite — dbApi = {all, run}; isNode=true (node:sqlite) = tulis langsung file */
function makeSqliteApi(dbApi, isNode) {
  function rows2acc(rows) { if (!rows.length) return null; try { return JSON.parse(rows[0].data); } catch (e) { return null; } }
  var A = {
    isSqlite: true,
    load: function (userId) { return rows2acc(dbApi.all('SELECT data FROM users WHERE uid=?', [String(userId)])); },
    save: function (user) {
      dbApi.run('INSERT INTO users(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data',
        [String(user.userId), JSON.stringify(user, null, 1)]);
      return user;
    },
    savePart: function (userId, name, obj) {
      dbApi.run('INSERT INTO parts(uid,name,data) VALUES(?,?,?) ON CONFLICT(uid,name) DO UPDATE SET data=excluded.data',
        [String(userId), String(name), JSON.stringify({ userId: String(userId), saved: new Date().toISOString(), data: obj }, null, 1)]);
      return true;
    },
    loadAccount: function (username) { return rows2acc(dbApi.all('SELECT data FROM accounts WHERE username=?', [String(username)])); },
    saveAccount: function (username, acc) {
      dbApi.run('INSERT INTO accounts(username,uid,data) VALUES(?,?,?) ON CONFLICT(username) DO UPDATE SET uid=excluded.uid, data=excluded.data',
        [String(username), String(acc.uid || ''), JSON.stringify(acc, null, 1)]);
      return acc;
    },
    renameAccountRow: function (from, to, acc) {
      /* atomic: baris lama dihapus, baris baru dibuat — TIDAK ada duplikat */
      dbApi.run('DELETE FROM accounts WHERE username=?', [String(from)]);
      dbApi.run('INSERT INTO accounts(username,uid,data) VALUES(?,?,?)',
        [String(to), String(acc.uid || ''), JSON.stringify(acc, null, 1)]);
      return acc;
    },
    findAccountByUid: function (uid) { return rows2acc(dbApi.all('SELECT data FROM accounts WHERE uid=?', [String(uid)])); },
    /* r89: pencarian akun by TOKEN — klien QuickGame hanya mengirim authToken di
       autoLogin (dex: singersmooth memasang authToken + param perangkat SAJA; tanpa
       uid/username). Tanpa ini, akun terdaftar tidak pernah ditemukan lagi saat
       registerVisitor menimpa lastSession di boot → jawab tamu 1001 (bug owner). */
    findAccountByToken: function (tok) {
      var t = String(tok || ''), out = null;
      if (!t) return null;
      dbApi.all('SELECT data FROM accounts').forEach(function (r) {
        if (out) return;
        var a = null; try { a = JSON.parse(r.data); } catch (e) { }
        if (a && (String(a.authToken || '') === t || String(a.token || '') === t)) out = a;
      });
      return out;
    },
    lastAccount: function () {
      var all = dbApi.all('SELECT data FROM accounts'), out = null, outAt = '';
      for (var i = 0; i < all.length; i++) {
        var a = null; try { a = JSON.parse(all[i].data); } catch (e) { }
        if (!a) continue;
        var at = String(a.lastLogin || a.created || '');
        if (!out || at > outAt) { out = a; outAt = at; }
      }
      return out;
    },
    nextUid: function () {
      var cfgUid = 1001;
      try { cfgUid = parseInt(String(global.__MODCFGUID || '1001'), 10) || 1001; } catch (e) { }
      var max = Math.max(1000, cfgUid);
      var i, n;
      dbApi.all('SELECT uid FROM users').forEach(function (r) { n = parseInt(r.uid, 10); if (n > max) max = n; });
      dbApi.all('SELECT uid FROM accounts').forEach(function (r) { n = parseInt(r.uid, 10); if (n > max) max = n; });
      return String(max + 1);
    },
    eachAccountRaw: function (fn) {
      /* r88: pemindaian mentah seluruh registri (bentuk akun utuh, termasuk passHash) —
         dipakai ensureGuest mencari akun tamu; JSON shim pakai J.eachAccount */
      dbApi.all('SELECT data FROM accounts').forEach(function (r) {
        var a = null; try { a = JSON.parse(r.data); } catch (e) { }
        if (a) fn(a);
      });
    },
    listAccounts: function () {
      var out = [];
      dbApi.all('SELECT data FROM accounts').forEach(function (r) {
        var a = null; try { a = JSON.parse(r.data); } catch (e) { }
        if (a && a.username) out.push(acctRow(a, !!dbApi.all('SELECT uid FROM users WHERE uid=?', [String(a.uid || '')]).length));
      });
      out.sort(function (p, q) { var a = parseInt(p.uid, 10) || 0, b = parseInt(q.uid, 10) || 0; return a - b; });
      return out;
    },
    sessSet: function (uid, isGuest) {
      dbApi.run("INSERT INTO kv(k,v) VALUES('lastSession',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v",
        [JSON.stringify({ uid: String(uid), isGuest: !!isGuest, at: new Date().toISOString() })]);
      return true;
    },
    sessGet: function () {
      var rows = dbApi.all("SELECT v FROM kv WHERE k='lastSession'");
      if (!rows.length) return null;
      try { var s = JSON.parse(rows[0].v); if (s && s.uid) return s; } catch (e) { }
      return null;
    },
    trash: function (label, obj) {
      var k = Date.now() + '.' + safeName(label) + '.' + Math.random().toString(36).slice(2, 7);
      dbApi.run('INSERT INTO trash(k,data,at) VALUES(?,?,?)', [k, JSON.stringify(obj), new Date().toISOString()]);
      return k;
    },
    deleteAccountRow: function (username) { dbApi.run('DELETE FROM accounts WHERE username=?', [String(username)]); },
    userParts: function (uid) {
      return dbApi.all('SELECT name,data FROM parts WHERE uid=?', [String(uid)]).map(function (r) {
        var d = null; try { d = JSON.parse(r.data); } catch (e) { }
        return { name: String(r.name), data: d };
      });
    },
    wipeUser: function (uid) {
      dbApi.run('DELETE FROM users WHERE uid=?', [String(uid)]);
      dbApi.run('DELETE FROM parts WHERE uid=?', [String(uid)]);
    },
    counts: function () {
      var u = dbApi.all('SELECT COUNT(*) AS n FROM users'), a = dbApi.all('SELECT COUNT(*) AS n FROM accounts');
      return { users: (u[0] && u[0].n) || 0, accounts: (a[0] && a[0].n) || 0 };
    },
    flush: isNode ? null : sqlFlush
  };
  return A;
}
function sqliteOpened(api, isNode) {
  /* FINAL — DB BARU BERSIH: tidak ada migrasi JSON (keputusan owner 28 Des).
     File JSON warisan di userData/ dibiarkan utuh — tidak dibaca, tidak dihapus. */
  slog('sdk store · backend ' + (isNode ? 'node:sqlite' : 'sql.js (WASM)') + ' · file ' + DBFILE +
    ' · SEMUA data user/akun/sesi kini SATU tabel SQLite · DB BARU BERSIH — tanpa migrasi JSON (keputusan owner)');
  return api;
}

/* ── PILIH BACKEND (berjalan saat require — sebelum request pertama) ──
   Tuas MODSTORE_BACKEND=node:sqlite|sql.js|json — paksakan backend tertentu
   (debug di HP / uji di sandbox); tanpa tuas = urutan otomatis 1→2→3. */
var S = null;   /* API backend aktif */
(function chooseBackend() {
  var FORCE = String(process.env.MODSTORE_BACKEND || '').toLowerCase();
  if (FORCE === 'sqljs') FORCE = 'sql.js';
  /* 1) node:sqlite (sync total) */
  try {
    if (FORCE && FORCE !== 'node:sqlite') throw new Error('MODSTORE_BACKEND=' + FORCE);
    var sq = require('node:sqlite');
    var db = new sq.DatabaseSync(DBFILE);
    db.exec(SQLSCHEMA);
    var api = {
      all: function (sql, args) { var st = db.prepare(sql); return st.all.apply(st, args || []); },
      run: function (sql, args) { var st = db.prepare(sql); st.run.apply(st, args || []); },
      counts: function () {
        var u = db.prepare('SELECT COUNT(*) AS n FROM users').get(), a = db.prepare('SELECT COUNT(*) AS n FROM accounts').get();
        return { users: (u && u.n) || 0, accounts: (a && a.n) || 0 };
      }
    };
    S = makeSqliteApi(api, true);
    BACKEND = 'node:sqlite';
    sqliteOpened(api, true);
    READY_RESOLVE(BACKEND);
    return;
  } catch (e1) { }
  /* 2) sql.js — WASM; init sinkron (hook instantiateWasm) lalu resolve di microtask;
        microtask SELALU drain sebelum callback I/O pertama → request HTTP menemui DB siap */
  try {
    if (FORCE && FORCE !== 'sql.js') throw new Error('MODSTORE_BACKEND=' + FORCE);
    if (typeof WebAssembly !== 'undefined' && WebAssembly.Module && WebAssembly.Instance) {
      WARMING = true; /* r87: WASM masih dimuat — panggilan awal dilayani JSON, tulisan dijurnal */
      var initSqlJs = require('../vendor/sql.js'); /* fondasi 1.1.0: pustaka sqlite kini milik sdk-server/vendor */
      var pkgDir = P.join(__dirname, '..', 'vendor', 'sql.js');
      var wasmBinary = FS.readFileSync(P.join(pkgDir, 'dist', 'sql-wasm.wasm'));
      initSqlJs({ wasmBinary: wasmBinary,
        instantiateWasm: function (info, receiveInstance) {
          var mod = new WebAssembly.Module(wasmBinary);
          var inst = new WebAssembly.Instance(mod, info);
          receiveInstance(inst, mod);
          return inst.exports;
        } }).then(function (SQL) {
        try {
          /* r81: muat FILE yang sudah ada — DB di memori harus diawali isi disk,
             kalau tidak data akun lama hilang setiap restart (tertangkap uji) */
          var initBytes = null;
          try { if (FS.existsSync(DBFILE)) initBytes = FS.readFileSync(DBFILE); } catch (e0) { }
          SQLDB = (initBytes && initBytes.length) ? new SQL.Database(initBytes) : new SQL.Database();
          SQLDB.exec(SQLSCHEMA);
          var api = { all: sqlAll, run: sqlRun, counts: function () { return { users: sqlAll('SELECT COUNT(*) AS n FROM users')[0].n, accounts: sqlAll('SELECT COUNT(*) AS n FROM accounts')[0].n }; } };
          S = makeSqliteApi(api, false);
          BACKEND = 'sql.js';
          WARMING = false;
          replayJWrites(); /* r87: jurnal warming diputar ke sqlite — data utuh */
          sqliteOpened(api, false);
          sqlFlush();
          READY_RESOLVE(BACKEND);
        } catch (e2) {
          WARMING = false; S = J; BACKEND = 'json';
          slog('sdk store ⚠️ sql.js gagal buka DB (' + ((e2 && e2.message) || e2) + ') — fallback JSON, tulis atomik tetap aktif');
          READY_RESOLVE(BACKEND);
        }
      }).catch(function (e3) {
        WARMING = false; S = J; BACKEND = 'json';
        slog('sdk store ⚠️ sql.js init gagal (' + ((e3 && e3.message) || e3) + ') — fallback JSON, tulis atomik tetap aktif');
        READY_RESOLVE(BACKEND);
      });
      return;
    }
  } catch (e4) { }
  /* 3) JSON fallback — perilaku lama utuh */
  S = J; BACKEND = 'json';
  slog('sdk store ⚠️ backend JSON (node:sqlite & sql.js tidak tersedia — butuh Node ≥22.5 atau sdk-server/vendor/sql.js dari seed) · tulis atomik tmp+rename + .bak tetap aktif');
  READY_RESOLVE(BACKEND);
})();
try { process.on('exit', function () { try { if (BACKEND === 'sql.js' && SQLDB) sqlFlush(); } catch (e) { } }); } catch (e) { }

/* ═════════ PUBLIC API — kontrak TIDAK BERUBAH (r87: warming-safe) ═════════ */
function load(userId) { return pick().load(userId); }
function save(user) { var B = pick(); if (B === J && WARMING) JWRITES.push({ k: 'save', u: user }); return B.save(user); }
function create(userId, msg) {
  var u = {
    userId: String(userId), nickName: String(msg.nickName || userId),
    headerImage: String(msg.headImageUrl || ''), channel: String(msg.fromChannel || ''),
    subChannel: String(msg.subChannel || ''), created: new Date().toISOString(),
    lastLogin: null, isCreated: true, state: null
  };
  return save(u);
}
function savePart(userId, name, obj) { var B = pick(); if (B === J && WARMING) JWRITES.push({ k: 'savePart', uid: String(userId), name: String(name), obj: obj }); return B.savePart(userId, name, obj); }
function loadAccount(username) { return pick().loadAccount(username); }
function saveAccount(username, acc) { var B = pick(); if (B === J && WARMING) JWRITES.push({ k: 'saveAccount', name: String(username), u: acc }); return B.saveAccount(username, acc); }
function nextUid() { return pick().nextUid(); }
function findAccountByUid(uid) { return pick().findAccountByUid(uid); }
function findAccountByToken(tok) { return pick().findAccountByToken(tok); } /* r89: akun by token — jalur penyelamat sesi terdaftar */
function lastAccount() { return pick().lastAccount(); }
function touchAccount(username, patch) {
  var a = loadAccount(username);
  if (!a) return null;
  var k;
  for (k in patch || {}) { if (patch[k] === undefined) delete a[k]; else a[k] = patch[k]; }
  return saveAccount(username, a);
}
function setLastSession(uid, isGuest) { var B = pick(); if (B === J && WARMING) JWRITES.push({ k: 'sessSet', uid: String(uid), isGuest: !!isGuest }); return B.sessSet(uid, isGuest); }
function getLastSession() { return pick().sessGet(); }
/* r67/r81 — MANAJEMEN USER (endpoint /users debug :4000). List TANPA passHash/token.
   Edit: ganti username/password. Hapus: akun + seluruh data user PINDAH ke
   tempat aman (sqlite: tabel trash · json: folder .trash) — pulihable manual. */
function listAccounts() {
  var ls = null;
  try { ls = pick().sessGet && pick().sessGet(); } catch (e) { }
  return pick().listAccounts().map(function (r) {
    if (ls && String(r.uid) === String(ls.uid)) r.session = true;
    else r.session = false;
    return r;
  });
}
function renameAccount(username, patch) {
  var B = pick();
  if (WARMING && B === J) return { error: 'store backend warming — ulangi sebentar' }; /* r87 */
  if (B.isSqlite) {
    var acc = B.loadAccount(username);
    if (!acc) return null;
    var nu = String((patch && patch.newUsername) || '').replace(/^\s+|\s+$/g, '');
    if (nu && !/^[a-zA-Z0-9._@-]+$/.test(nu)) return { error: 'username hanya boleh huruf, angka, titik, garis' };
    if (nu && nu !== username && B.loadAccount(nu)) return { error: 'username sudah dipakai' };
    if (nu && nu !== username) {
      B.trash('rename:' + username + '→' + nu, acc);
      B.renameAccountRow(username, nu, acc);
      acc.username = nu;
      try { var rec = B.load(String(acc.uid)); if (rec) { rec.nickName = nu; rec.sdkAccount = { isGuest: false, username: nu, at: new Date().toISOString() }; B.save(rec); } } catch (e) { }
    }
    if (patch && patch.newPassword) { acc.passHash = hash(patch.newPassword); delete acc.password; }
    acc.edited = new Date().toISOString();
    return B.saveAccount(nu || username, acc);
  }
  return J.renameAccount(username, patch);
}
function deleteAccount(username) {
  var B = pick();
  if (WARMING && B === J) return { error: 'store backend warming — ulangi sebentar' }; /* r87 */
  if (B.isSqlite) {
    var acc = B.loadAccount(username);
    if (!acc) return null;
    if (String(acc.uid) === '1001') return { protected: true }; /* tamu default — dilindungi */
    var moved = [], stamp = Date.now() + '.' + safeName(username) + '.';
    var uid = String(acc.uid);
    try { B.trash(stamp + 'account:' + username, acc); moved.push('account:' + username); } catch (e) { }
    try { var rec = B.load(uid); if (rec) { B.trash(stamp + 'user:' + uid, rec); moved.push('user:' + uid); } } catch (e) { }
    try { B.userParts(uid).forEach(function (p) { B.trash(stamp + 'part:' + uid + ':' + p.name, p.data); moved.push('part:' + uid + ':' + p.name); }); } catch (e) { }
    try { B.deleteAccountRow(username); B.wipeUser(uid); } catch (e) { }
    return { ok: true, uid: uid, moved: moved, trash: 'sqlite:trash' };
  }
  return J.deleteAccount(username);
}
module.exports = { load: load, save: save, create: create, savePart: savePart, pathOf: pathOf,
  loadAccount: loadAccount, saveAccount: saveAccount, nextUid: nextUid, findAccountByUid: findAccountByUid, findAccountByToken: findAccountByToken, lastAccount: lastAccount,
  hash: hash, randToken: randToken, touchAccount: touchAccount, setLastSession: setLastSession, getLastSession: getLastSession,
  guest: guest, ensureGuest: ensureGuest, tag: tag, listAccounts: listAccounts, renameAccount: renameAccount, deleteAccount: deleteAccount,
  backend: backend, ready: ready, storePath: storePath, inSafeZone: inSafeZone };
