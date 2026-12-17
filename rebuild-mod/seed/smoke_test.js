// smoke_test.js — uji end-to-end otak seed di sandbox (port uji 19000-19005)
// Alur 1:1 klien: login tanpa verify → loginGame → GetServerList → verify XXTEA →
// enterGame/registChat → HTTP POST teamDungeonTeam → log-server → setting.bin XOR.
'use strict';
const io = require('socket.io-client'); // v2.1.1 — EIO=3 sama dengan bundle klien
const http = require('http');

// TEA encrypt (port verbatim main.min) — untuk menjawab challenge verify
function strToLongs(s) {
  const l = Math.ceil(s.length / 4), v = [];
  for (let i = 0; i < l; i++) {
    const a = s.charCodeAt(4 * i) & 255;
    const b = 4 * i + 1 < s.length ? s.charCodeAt(4 * i + 1) & 255 : 0;
    const c = 4 * i + 2 < s.length ? s.charCodeAt(4 * i + 2) & 255 : 0;
    const d = 4 * i + 3 < s.length ? s.charCodeAt(4 * i + 3) & 255 : 0;
    v.push(a + (b << 8) + (c << 16) + (d << 24));
  }
  return v;
}
function longsToStr(v) {
  const s = [];
  for (let i = 0; i < v.length; i++) s.push(String.fromCharCode(v[i] & 255, v[i] >>> 8 & 255, v[i] >>> 16 & 255, v[i] >>> 24 & 255));
  return s.join('');
}
function TEAencrypt(str, key) {
  if (str.length === 0) return '';
  const n = strToLongs(Buffer.from(str, 'utf8').toString('binary'));
  if (n.length <= 1) n[1] = 0;
  const k = strToLongs(Buffer.from(key, 'utf8').toString('binary').slice(0, 16));
  const v = n.length, delta = 2654435769, rounds = Math.floor(6 + 52 / v);
  let z = n[v - 1], y = n[0], sum = 0, e;
  for (let r = 0; r < rounds; r++) {
    sum += delta; e = sum >>> 2 & 3;
    for (let p = 0; p < v; p++) {
      y = n[(p + 1) % v];
      z = n[p] += (((z >>> 5 ^ y << 2) + (y >>> 3 ^ z << 4)) ^ ((sum ^ y) + (k[(p & 3) ^ e] ^ z)));
    }
  }
  return Buffer.from(longsToStr(n), 'binary').toString('base64');
}

const P = 21001; // login
const M = 21002; // main
const C = 21003; // chat
const D = 21004; // dungeon (socket+http)
const B = 21000; // boot
const L = 21005; // log

const hasil = [];
function t(nama, ok, detil) { hasil.push({ nama, ok, detil }); console.log((ok ? 'LULUS ' : 'GAGAL ') + nama + (detil ? ' — ' + JSON.stringify(detil).slice(0, 160) : '')); }

function rpc(port, payload, verifyCb) {
  return new Promise((resolve, reject) => {
    const s = io('http://127.0.0.1:' + port, { reconnectionAttempts: 2, timeout: 5000, forceNew: true });
    const done = (r) => { s.destroy(); resolve(r); };
    s.on('connect', () => {
      if (!verifyCb) return s.emit('handler.process', payload, done);
      s.on('verify', (chal, ack) => {
        const enc = TEAencrypt(String(chal), 'verification');
        s.emit('verify', enc, function (a) {
          if (verifyCb) verifyCb(a);
          s.emit('handler.process', payload, done);
        });
      });
    });
    s.on('connect_error', (e) => reject(e));
    s.on('reconnect_failed', () => reject(new Error('reconnect gagal ' + port)));
    setTimeout(() => reject(new Error('timeout ' + port)), 8000);
  });
}
function post(port, obj, path) {
  return new Promise((resolve, reject) => {
    const body = 'data=' + encodeURIComponent(JSON.stringify(obj));
    const req = http.request({ host: '127.0.0.1', port, path: path || '/', method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(body) } },
      (res) => { let b = ''; res.on('data', (x) => b += x); res.on('end', () => { let j = b; try { j = JSON.parse(b); } catch (e) {} resolve({ status: res.statusCode, json: j }); }); });
    req.on('error', reject); req.setTimeout(6000, () => reject(new Error('timeout http')));
    req.end(body);
  });
}
function get(port, path) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path }, (res) => {
      const chunks = []; res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, buf: Buffer.concat(chunks) }));
    }).on('error', reject);
  });
}

(async () => {
  // FASE 0: boot statik + setting.bin XOR
  const m = await get(B, '/bs/manifest.json');
  t('GET /bs/manifest.json', m.status === 200 && JSON.parse(m.buf.toString()).initial.length === 7);
  const sb = await get(B, '/bs/db/android/setting_BS_Android.bin');
  const key = Buffer.from('DragonBall');
  const out = Buffer.from(sb.buf).toString('binary');
  const arr = [];
  for (let i = 0; i < out.length; i++) arr.push(String.fromCharCode(out.charCodeAt(i) ^ key[i % key.length]));
  const setting = JSON.parse(arr.join(''));
  t('setting.bin XOR DragonBall → url lokal', setting.url.indexOf('/bs/index-native.html') > 0 && setting.loginPort === 9001 && setting.update.indexOf('/bs/upgrade') > 0, { url: setting.url, loginPort: setting.loginPort });

  // FASE 2: login TANPA verify
  const lg = await rpc(P, { type: 'User', action: 'loginGame', userId: 'smoke-test-01', password: 'x', fromChannel: 'BS', version: '1.0' });
  const lgd = JSON.parse(lg.data);
  t('loginGame (tanpa verify)', lg.ret === 0 && lgd.errorCode === 0 && !!lgd.loginToken, lgd);
  const gsl = await rpc(P, { type: 'User', action: 'GetServerList', userId: 'smoke-test-01', subChannel: '', channel: 'BS', version: '1.0' });
  const gd = JSON.parse(gsl.data);
  t('GetServerList → url :19002', gsl.ret === 0 && gd.serverList[0].url === 'http://127.0.0.1:21002' && gd.serverList[0].urlInner === 'http://127.0.0.1:21012', gd.serverList[0]);

  // FASE 3: main DENGAN verify
  const eg = await rpc(M, { type: 'user', action: 'enterGame', loginToken: lgd.loginToken, userId: 'smoke-test-01', serverId: '1', version: '1.0', language: 'en', gameVersion: '1' }, (ack) => { if (ack.ret !== 0) throw new Error('verify ack ret=' + ack.ret); });
  const ed = JSON.parse(eg.data);
  t('verify XXTEA + enterGame', eg.ret === 0 && ed.errorCode === 0 && ed.myTeamServerSocketUrl === 'http://127.0.0.1:21004' && ed.teamServerHttpUrl === 'http://127.0.0.1:21004', ed);
  const rc = await rpc(M, { type: 'user', action: 'registChat', userId: 'smoke-test-01', version: '1.0' });
  const rd = JSON.parse(rc.data);
  t('registChat → _chatServerUrl :19003', rc.ret === 0 && rd._success === true && rd._chatServerUrl === 'http://127.0.0.1:21003', rd);

  // stub R15
  const st = await rpc(M, { type: 'hero', action: 'getHeroList', userId: 'smoke-test-01', version: '1.0' });
  t('stub R15 hero.getHeroList', st.ret === 0 && JSON.parse(st.data).errorCode === 0);

  // FASE 4: chat verify + HTTP POST teamDungeonTeam (lapisan httpReqHandler)
  const cj = await rpc(C, { type: 'chat', action: 'login', userId: 'smoke-test-01', version: '1.0' }, () => {});
  t('chat.login (verify)', cj.ret === 0 && JSON.parse(cj.data).errorCode === 0);
  const hp = await post(D, { type: 'teamDungeonTeam', action: 'queryTodayMap', version: '1.0' });
  t('HTTP POST teamDungeonTeam.queryTodayMap', hp.status === 200 && hp.json.ret === 0 && JSON.parse(hp.json.data).errorCode === 0, hp.json);

  // log-server
  const lr = await post(L, { test: 'laporan-smoke' });
  t('log-server terima POST', lr.status === 200 && lr.json === 'ok');

  const gagal = hasil.filter(h => !h.ok);
  console.log('=== HASIL: ' + (hasil.length - gagal.length) + '/' + hasil.length + ' LULUS ===');
  process.exit(gagal.length ? 1 : 0);
})().catch((e) => { console.error('SMOKE ERROR:', e); process.exit(2); });
