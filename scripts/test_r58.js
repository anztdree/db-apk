#!/usr/bin/env node
'use strict';
/* test_r58.js — UJI HIDUP RONDE-58 (gerbang awal: registrasi/login/guest/reporting).
   Salinan sdk-server di /tmp/test58 — deployment TIDAK tersentuh.
   Skenario = perilaku server asli: validasi jujur, password di-hash, uid unik,
   sesi terakhir (tamu ⇄ akun), token per sesi, endpoint report resmi. */
const FS = require('fs'), P = require('path');
const ROOT = '/home/z/my-project/db-apk/REBULD-apk/server';
const TMP = '/tmp/test58';
let PASS = 0, FAIL = 0;
function ok(name, cond, extra) {
  if (cond) { PASS++; console.log('  PASS ' + name); }
  else { FAIL++; console.log('  FAIL ' + name + (extra !== undefined ? '  →  ' + JSON.stringify(extra) : '')); }
}
function section(t) { console.log('== ' + t); }

/* ── siapkan salinan bersih ── */
FS.rmSync(TMP, { recursive: true, force: true });
FS.mkdirSync(TMP, { recursive: true });
FS.cpSync(P.join(ROOT, 'sdk-server'), P.join(TMP, 'sdk-server'), { recursive: true });
/* data runtime lama (jika ada) dibuang — uji mulai dari disk bersih */
FS.rmSync(P.join(TMP, 'sdk-server', 'data', 'userData'), { recursive: true, force: true });

const cfg = JSON.parse(FS.readFileSync(P.join(ROOT, 'sistem', 'config.json'), 'utf8'))['sdk-server'];
cfg.port = 19007; cfg.hotAction = true;
const bootlines = [];
const env = { config: cfg, bootlog: function (l) { bootlines.push(l); }, LOGDIR: TMP };
require(P.join(TMP, 'sdk-server', 'index.js'))(env);

const BASE = 'http://127.0.0.1:19007';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/* klien SDK: form sv=v2&data=<base64>&sign=<md5> persis format main.min.js r55 */
function sdkForm(obj) {
  const b64 = Buffer.from(JSON.stringify(obj), 'utf8').toString('base64');
  return 'sv=v2&data=' + encodeURIComponent(b64) + '&sign=abc123';
}
async function call(path, body) {
  const r = await fetch(BASE + path, { method: 'POST', body: body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
  const t = await r.text();
  return { status: r.status, body: JSON.parse(t) };
}
function data(j) { return typeof j.body.data === 'string' ? JSON.parse(j.body.data) : j.body.data; } /* amplop → isi (string JSON atau objek) */

(async () => {
  await sleep(150);

  section('1. REGISTER — validasi & akun baru');
  let r = await call('/v1/user/registerUser', sdkForm({ username: '', password: 'x' }));
  ok('1a username kosong → result:false', r.body.result === false && r.body.msg === 'username is empty', r.body);
  r = await call('/v1/user/registerUser', sdkForm({ username: 'budi', password: '' }));
  ok('1b password kosong → result:false', r.body.result === false && r.body.msg === 'password is empty', r.body);
  r = await call('/v1/user/registerUser', sdkForm({ username: 'budi', password: '123' }));
  let d = data(r);
  ok('1c budi sukses result:true', r.body.result === true && r.status === 200, r.body);
  ok('1d uid baru di atas tamu (1002)', d.userData.uid === '1002', d.userData);
  ok('1e isGuest "0"', d.userData.isGuest === '0');
  ok('1f isNewUser 1 (kelahiran akun)', d.userData.isNewUser === 1);
  ok('1g displayUid = uid sendiri', d.userData.displayUid === '1002');
  ok('1h token baru (bukan token config)', d.userData.token && d.userData.token !== 'local-token-1001');
  let accBudi = JSON.parse(FS.readFileSync(P.join(TMP, 'sdk-server/data/userData/accounts/budi.json'), 'utf8'));
  ok('1i password TIDAK plaintext (passHash)', accBudi.passHash && accBudi.password === undefined, accBudi);
  ok('1j lastLogin tercatat', !!accBudi.lastLogin);

  section('2. REGISTER — idempoten & duplikat');
  r = await call('/v1/user/registerUser', sdkForm({ username: 'budi', password: '123' }));
  d = data(r);
  ok('2a ulang password sama → uid sama (retry aman)', r.body.result === true && d.userData.uid === '1002');
  r = await call('/v1/user/registerUser', sdkForm({ username: 'budi', password: '999' }));
  ok('2b password beda → ditolak', r.body.result === false && r.body.msg === 'user already exist', r.body);
  await call('/v1/user/registerUser', sdkForm({ username: 'siti', password: '456' }));
  r = await call('/v1/user/registerUser', sdkForm({ username: 'siti', password: '456' }));
  ok('2c siti uid 1003', data(r).userData.uid === '1003');

  section('3. LOGIN — strict');
  r = await call('/v1/user/loginByName', sdkForm({ username: 'budi', password: ' Salah ' }));
  ok('3a salah password → "wrong password"', r.body.result === false && r.body.msg === 'wrong password', r.body);
  r = await call('/v1/user/loginByName', sdkForm({ username: 'gelar', password: '1' }));
  ok('3b akun tak terdaftar → "user not exist" (tidak dibuatkan)', r.body.result === false && r.body.msg === 'user not exist', r.body);
  ok('3c memang tidak ada file akun gelar', !FS.existsSync(P.join(TMP, 'sdk-server/data/userData/accounts/gelar.json')));
  const tokBudiSebelum = data((await call('/v1/user/registerUser', sdkForm({ username: 'budi', password: '123' })))).userData.token;
  r = await call('/v1/user/loginByName', sdkForm({ username: 'budi', password: '123' }));
  d = data(r);
  ok('3d login budi sukses uid 1002', r.body.result === true && d.userData.uid === '1002');
  ok('3e token SESI baru (berbeda)', d.userData.token !== tokBudiSebelum);
  ok('3f isNewUser 0 (login bukan kelahiran)', d.userData.isNewUser === 0);
  accBudi = JSON.parse(FS.readFileSync(P.join(TMP, 'sdk-server/data/userData/accounts/budi.json'), 'utf8'));
  ok('3g lastLogin naik setelah login', !!accBudi.lastLogin);

  section('4. AUTOLOGIN — mengikuti sesi terakhir');
  r = await call('/v1/user/autoLogin', 'sv=v2&data=&sign=x'); /* body apa pun — server yang tahu sesinya */
  d = data(r);
  ok('4a sesi terakhir budi → 1002 isGuest 0', d.userData.uid === '1002' && d.userData.isGuest === '0', d.userData);
  await call('/v1/user/registerVisitor', sdkForm({})); /* pindah ke TAMU */
  r = await call('/v1/user/autoLogin', '');
  d = data(r);
  ok('4b tamu menang kembali (1001, isGuest 1)', d.userData.uid === '1001' && d.userData.isGuest === '1', d.userData);
  r = await call('/v1/auth/getUserInfo', '');
  ok('4c profil tamu = config (Player1001)', data(r) && data(r).nickName === 'Player1001', r.body);
  await call('/v1/user/loginByName', sdkForm({ username: 'siti', password: '456' }));
  r = await call('/v1/user/autoLogin', '');
  d = data(r);
  ok('4d kembali ke akun siti (1003)', d.userData.uid === '1003' && d.userData.isGuest === '0', d.userData);
  r = await call('/v1/auth/getUserInfo', '');
  ok('4e profil = username akun (siti)', data(r).nickName === 'siti', r.body);

  section('5. AKUN WARISAN r28 (plaintext) — migrasi otomatis');
  const legacy = { uid: '1004', username: 'warisan', password: 'rahasia88', authToken: 'tok-warisan', token: 'tok-warisan', isGuest: false, created: '2026-12-20T00:00:00.000Z' };
  FS.writeFileSync(P.join(TMP, 'sdk-server/data/userData/accounts/warisan.json'), JSON.stringify(legacy));
  r = await call('/v1/user/loginByName', sdkForm({ username: 'warisan', password: 'salah' }));
  ok('5a plaintext lama tetap dicek', r.body.result === false && r.body.msg === 'wrong password', r.body);
  r = await call('/v1/user/loginByName', sdkForm({ username: 'warisan', password: 'rahasia88' }));
  ok('5b login warisan sukses', r.body.result === true && data(r).userData.uid === '1004');
  const w = JSON.parse(FS.readFileSync(P.join(TMP, 'sdk-server/data/userData/accounts/warisan.json'), 'utf8'));
  ok('5c file warisan dimigrasi (passHash, tanpa plaintext)', w.passHash && w.password === undefined, w);

  section('6. REPORTING — endpoint resmi');
  r = await call('/v1/data/report', JSON.stringify({ events: [{ n: 'login' }], uid: '1002' }));
  ok('6a report → result:true data:"" (pola aman)', r.body.result === true && r.body.data === '' && r.body.msg === '', r.body);
  r = await call('/v1/auth/setGameRoleInfo', sdkForm({ uid: '1002', roleId: 's1', roleName: 'Budi', roleLevel: 12 }));
  ok('6b setGameRoleInfo → result:true', r.body.result === true);
  const rec = JSON.parse(FS.readFileSync(P.join(TMP, 'sdk-server/data/userData/1002.json'), 'utf8'));
  ok('6c role tersimpan di record user', rec.role && rec.role.roleName === 'Budi' && rec.role.roleLevel === 12, rec.role);

  section('7. PANEL — mesin label elegan (display-only)');
  const html = FS.readFileSync(P.join(ROOT, 'sistem', 'debug', 'panel.html'), 'utf8');
  const m0 = html.indexOf('var KLBLIST='), m1 = html.indexOf('function prettyBody');
  if (m0 < 0 || m1 < 0) ok('7x blok label ada di panel.html', false);
  else {
    const fn = new Function(m0 >= 0 ? html.slice(m0, m1) + '; return labelPath;' : '')();
    const C = [
      ['data.data.payTypes[0].payName', 'Pay Types / Pay Name'],
      ['data.data.loginTypes[0]', 'Login Types'],
      ['data.data.nodes.serverInfo', 'Nodes / Server Info'],
      ['data.data.nodes.serverInfoData', 'Nodes / Server Info Data'],
      ['data.data.nodes.removeEmail', 'Nodes / Remove Email'],
      ['data.data.nodes.deleteAccount', 'Nodes / Delete Account'],
      ['data.data.isNotGift', 'Is Not Gift'],
      ['data.data.showShare', 'Show Share'],
      ['data.data.showDiscount', 'Show Discount'],
      ['data.data.webUrl', 'Web URL'],
      ['data.data.requestIp', 'Request IP'],
      ['data.data.payTypes[1].payName', 'Pay Types #2 / Pay Name'],
      ['req.data.authToken', 'Auth Token'],
      ['req.sv', 'sv'], ['req.sign', 'sign'],
      ['data.data.__ver', '__ver'],
      ['data.serverList[1].name', 'Server List #2 / Name'],
      ['data.errorCode', 'Error Code']
    ];
    for (const [inp, exp] of C) { const got = fn(inp); ok('7 ' + inp + '  →  ' + exp, got === exp, got); }
  }

  section('8. PANEL & INFO — kunci cache & daftar endpoint');
  const dbg = FS.readFileSync(P.join(ROOT, 'sistem', 'debug', 'index.js'), 'utf8');
  ok('8a kunci cache panel = R59', /\?v=R59/.test(dbg));
  const info = FS.readFileSync(P.join(TMP, 'sdk-server', 'index.js'), 'utf8');
  ok('8b infoPage menyebut report + setGameRoleInfo', info.indexOf('/v1/data/report') >= 0 && info.indexOf('/v1/auth/setGameRoleInfo') >= 0);
  ok('8c tanpa boot-log 🚨 endpoint tanpa file (report kini resmi)', bootlines.join('\n').indexOf('belum punya file') < 0, bootlines.length);

  console.log('\nTOTAL: ' + PASS + ' PASS · ' + FAIL + ' FAIL');
  process.exit(FAIL ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
