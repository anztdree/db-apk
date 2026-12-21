#!/usr/bin/env node
/* impersonate_r28.js — NYAMAR JADI USER ASLI (instruksi owner r28):
   "lu kan pegang APK original.. lu nyamar lah pura2 jadi user ambil config enterGame".
   Alur PERSIS klien (verbatim main.min.js):
     clientLoginUser(e,t,n): {type:'User',action:'loginGame',userId:e,password:t,fromChannel:n,
       channelName:'',headImageUrl:'',nickName:'',subChannel:getAppId()||'',version:'1.0'}
     doOriginLoginRequest: password||'game_origin' → fromChannel = password = 'game_origin'
     clientRequestServerList: {type:'User',action:'GetServerList',userId,subChannel,channel}
     SaveHistory: {accountToken,channelCode,serverId,securityCode,subChannel,version}
     clientEnterGame: {type:'user',action:'enterGame',loginToken,userId,serverId:parseInt(),
       version:'1.0',language,gameVersion}
   Probe r27 GAGAL karena fromChannel:'sdk' (bukan nilai klien) → errorCode 103
   '本服务器只允许特定的渠道来源'. r28: daftar kandidat channel dari klien asli,
   coba satu-satu; begitu errorCode 0 → lanjut full flow → SIMPAN respons enterGame
   UTUH (tanpa pemotongan). Hanya MEMBACA; tak ada tulis/crud ke game data lain. */
'use strict';
const io = require('socket.io-client');
const LZString = require('lz-string');
const fs = require('fs');

function utf8Bytes(s) { return Array.from(Buffer.from(s, 'utf8')); }
function strToLongs(bytes) {
  var l = Math.ceil(bytes.length / 4), a = new Array(l);
  for (var n = 0; n < l; n++) a[n] = (bytes[4 * n] || 0) + ((bytes[4 * n + 1] || 0) << 8) + ((bytes[4 * n + 2] || 0) << 16) + ((bytes[4 * n + 3] || 0) << 24);
  return a;
}
function longsToStr(l) {
  var s = '';
  for (var n = 0; n < l.length; n++) s += String.fromCharCode(l[n] & 255, (l[n] >>> 8) & 255, (l[n] >>> 16) & 255, (l[n] >>> 24) & 255);
  return s;
}
function teaEncrypt(str, key) {
  if (0 == str.length) return '';
  var v = strToLongs(utf8Bytes(str)); if (v.length <= 1) v[1] = 0;
  var k = strToLongs(utf8Bytes(key).slice(0, 16));
  var n = v.length, z = v[n - 1], y = v[0], delta = 2654435769, rounds = Math.floor(6 + 52 / n), sum = 0, e;
  while (rounds-- > 0) {
    sum += delta; e = (sum >>> 2) & 3;
    for (var d = 0; d < n; d++) { y = v[(d + 1) % n]; z = v[d] += (((z >>> 5) ^ (y << 2)) + ((y >>> 3) ^ (z << 4))) ^ ((sum ^ y) + (k[(d & 3) ^ e] ^ z)); }
  }
  return Buffer.from(longsToStr(v), 'latin1').toString('base64');
}
function unwrap(r) {
  if (r && r.compress) return LZString.decompressFromUTF16(r.data);
  if (r && typeof r.data === 'string') return r.data;
  return r;
}

const LOGIN = 'https://login.popoh5.com:610';
const SERVER_ID = '2116', SERVER_URL = 'https://s2116-bs.popoh5.com:8341';
const GV = '20261208_184404-EN';
/* Kandidat channel — urut peluang. #1 verbatim klien asli (origin/no-SDK). */
const CHANNELS = ['game_origin', 'TanWanH5', 'tanwan', 'TanWan', 'popoh5', 'h5', 'official', 'local', 'youke', '1'];

const UID = '9' + String(Math.floor(Math.random() * 1e11)).padStart(11, '0');
const PASS = 'px' + Math.floor(Math.random() * 1e10);
const OUT = '/home/z/my-project/scripts/probe/entergame_real_r28.json';
const out = { userId: UID, password: PASS, attempts: [], success: null };

let loginToken = '', channelOk = '', ls;
const log = (m) => { console.log('[r28] ' + m); };

function save() { try { fs.writeFileSync(OUT, JSON.stringify(out)); } catch (e) { console.log('save fail ' + e.message); } }

function tryLogin(idx) {
  if (idx >= CHANNELS.length) { out.success = false; out.reason = 'SEMUA channel ditolak (103)'; save(); log('GAGAL — semua channel ditolak'); process.exit(2); }
  const ch = CHANNELS[idx];
  ls.emit('handler.process', { type: 'User', action: 'loginGame', userId: UID, password: PASS,
    fromChannel: ch, channelName: '', headImageUrl: '', nickName: '', subChannel: '', version: '1.0' }, function (r) {
    const p = unwrap(r);
    let j = {}; try { j = JSON.parse(p); } catch (e) { }
    const rec = { channel: ch, errorCode: j.errorCode, errorMessage: j.errorMessage || '', loginToken: !!j.loginToken };
    out.attempts.push(rec); save();
    log('loginGame channel=' + ch + ' → errorCode=' + j.errorCode + (j.errorMessage ? ' · ' + j.errorMessage : ''));
    if (j.errorCode === 0 && j.loginToken) {
      channelOk = j.channelCode || ch;
      loginToken = j.loginToken;
      out.success = { channel: ch, channelCode: j.channelCode, isCreated: j.isCreated, nickName: j.nickName };
      out.loginGameRaw = p; save();
      afterLogin();
    } else if (j.errorCode === 103) {
      setTimeout(function () { tryLogin(idx + 1); }, 700);
    } else {
      out.success = false; out.reason = 'channel ' + ch + ' diterima TAPI error ' + j.errorCode + ' ' + (j.errorMessage || '');
      save(); log('STOP: ' + out.reason); process.exit(3);
    }
  });
}

function afterLogin() {
  /* verbatim clientRequestServerList */
  ls.emit('handler.process', { type: 'User', action: 'GetServerList', userId: UID, subChannel: '', channel: channelOk }, function (r) {
    const p = unwrap(r);
    out.getServerList = { size: (p || '').length, head: String(p || '').slice(0, 300) }; save();
    log('GetServerList size=' + (p || '').length);
    /* verbatim SaveHistory (dipanggil klien saat memilih server) */
    ls.emit('handler.process', { type: 'User', action: 'SaveHistory', accountToken: UID, channelCode: channelOk,
      serverId: SERVER_ID, securityCode: '', subChannel: '', version: '1.0' }, function (r2) {
      const p2 = unwrap(r2);
      out.SaveHistory = p2; save();
      let j2 = {}; try { j2 = JSON.parse(p2); } catch (e) { }
      if (j2.loginToken) loginToken = j2.loginToken;
      log('SaveHistory errorCode=' + j2.errorCode + ' token=' + (j2.loginToken ? 'ada' : 'KOSONG'));
      loginMain();
    });
  });
}

function loginMain() {
  const ms = io(SERVER_URL, { reconnectionAttempts: 1, timeout: 25000 });
  let entered = false;
  function go() {
    if (entered) return; entered = true;
    /* verbatim clientEnterGame */
    ms.emit('handler.process', { type: 'user', action: 'enterGame', loginToken: loginToken, userId: UID,
      serverId: parseInt(SERVER_ID), version: '1.0', language: 'en', gameVersion: GV }, function (r) {
      const p = unwrap(r);
      out.enterGameMeta = { ret: r && r.ret, compress: r && r.compress, rawLen: r && r.data ? r.data.length : 0, len: p ? p.length : 0 };
      out.enterGame = p;
      save();
      log('enterGame ret=' + (r && r.ret) + ' · compress=' + (r && r.compress) + ' · size=' + (p ? p.length : 0) + ' chars');
      if (p && p.length > 100) {
        try { fs.writeFileSync(OUT.replace('.json', '_entergame.json'), p); log('RESPON ENTERGAME UTUH TERSIMPAN ' + p.length + ' chars'); } catch (e) { }
      }
      try { ms.destroy(); } catch (e) { }
      try { ls.destroy(); } catch (e) { }
      process.exit(0);
    });
  }
  ms.on('verify', function (ch) { ms.emit('verify', teaEncrypt(String(ch), 'verification'), function (r) { log('main-verify ret=' + (r && r.ret)); if (r && r.ret === 0) go(); }); });
  ms.on('connect', function () { setTimeout(go, 6000); });
  ms.on('connect_error', e => { log('main connect_error ' + (e && e.message)); out.success = false; save(); process.exit(4); });
}

ls = io(LOGIN, { reconnectionAttempts: 1, timeout: 20000 });
ls.on('verify', function (ch) { ls.emit('verify', teaEncrypt(String(ch), 'verification'), function (r) { log('login-verify ret=' + (r && r.ret)); }); });
ls.on('connect', function () { log('login-connect · userId=' + UID); tryLogin(0); });
ls.on('connect_error', e => { out.error = String(e && e.message || e); save(); log('login connect_error ' + out.error); process.exit(1); });
setTimeout(function () { out.error = 'timeout 75s'; save(); log('timeout'); process.exit(5); }, 75000);
