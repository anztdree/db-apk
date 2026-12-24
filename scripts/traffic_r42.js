'use strict';
/* traffic_r42.js — bangkitkan traffic untuk verifikasi visual panel (server tetap hidup). */
var P = require('path'), HTTP = require('http');
var ENV = P.join('/home/z/my-project/scripts', 'r42-env', 'server');
var io = require('socket.io-client');
function httpReq(port, method, path, body, cb) {
  var req = HTTP.request({ host: '127.0.0.1', port: port, path: path, method: method,
    headers: body ? { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(body) } : {} },
    function (res) { var b = []; res.on('data', function (c) { b.push(c); }); res.on('end', function () { cb(res.statusCode); }); });
  req.on('error', function () { cb(0); });
  if (body) req.write(body); req.end();
}
function strToLongs(s) { var l = Math.ceil(s.length / 4), v = [], i; for (i = 0; i < l; i++) { var a = s.charCodeAt(4 * i) & 255, b = 4 * i + 1 < s.length ? s.charCodeAt(4 * i + 1) & 255 : 0, c = 4 * i + 2 < s.length ? s.charCodeAt(4 * i + 2) & 255 : 0, d = 4 * i + 3 < s.length ? s.charCodeAt(4 * i + 3) & 255 : 0; v[i] = a + (b << 8) + (c << 16) + (d << 24); } return v; }
function longsToStr(v) { var s = [], i; for (i = 0; i < v.length; i++) s[i] = String.fromCharCode(v[i] & 255, v[i] >>> 8 & 255, v[i] >>> 16 & 255, v[i] >>> 24 & 255); return s.join(''); }
function teaEncrypt(str, key) {
  var n = strToLongs(Buffer.from(str, 'utf8').toString('binary')); if (n.length <= 1) n[1] = 0;
  var k = strToLongs(Buffer.from(key, 'utf8').toString('binary').slice(0, 16));
  var v = n.length, z = n[v - 1], y = n[0], delta = 2654435769, rounds = Math.floor(6 + 52 / v), sum = 0, e;
  while (rounds-- > 0) { sum += delta; e = sum >>> 2 & 3; for (var p = 0; v > p; p++) { y = n[(p + 1) % v]; z = n[p] += (((z >>> 5 ^ y << 2) + (y >>> 3 ^ z << 4)) ^ ((sum ^ y) + (k[(p & 3) ^ e] ^ z))); } }
  return Buffer.from(longsToStr(n), 'binary').toString('base64');
}
function attachVerify(s) { s.on('verify', function (chal, ack) { s.emit('verify', teaEncrypt(String(chal), 'verification'), function () { }); }); }
function rpc(s, msg, cb) { s.emit('handler.process', msg, function (r) { cb(r || {}); }); }

httpReq(9000, 'GET', '/bs/db/android/setting_BS_Android.bin', null, function () { });
httpReq(9000, 'GET', '/bs/Instagram_png', null, function () { });
httpReq(9001, 'GET', '/loginchecknative?uid=1001&username=Player1001&token=tok1001&usermode=1&os=Android&sdk=BS', null, function () { });

var s1 = io('http://127.0.0.1:9001', { transports: ['websocket'], reconnection: false });
s1.on('connect', function () { rpc(s1, { type: 'User', action: 'GetServerList', userId: '1001' }, function () { }); });

var s2 = io('http://127.0.0.1:9002', { transports: ['websocket'], reconnection: false });
attachVerify(s2);
s2.on('connect', function () {
  rpc(s2, { type: 'user', action: 'enterGame', userId: '1001', loginToken: 'local-token-1001', serverId: 1, version: '1.0', language: 'id', gameVersion: 'v4.9.4' }, function () {
    rpc(s2, { type: 'backpack', action: 'plus', userId: '1001', version: '1.0' }, function () {
      rpc(s2, { type: 'friend', action: 'friendServerAction', userId: '1001' }, function () { });
    });
  });
});

var s3 = io('http://127.0.0.1:9003', { transports: ['websocket'], reconnection: false });
attachVerify(s3);
s3.on('connect', function () {
  rpc(s3, { type: 'chat', action: 'login', userId: '1001' }, function () {
    rpc(s3, { type: 'chat', action: 'joinRoom', userId: '1001', roomId: 'world' }, function () {
      rpc(s3, { type: 'chat', action: 'sendMsg', userId: '1001', roomId: 'world', content: 'halo dari panel r42', nickName: 'Player1001' }, function () { });
    });
  });
});

var s4 = io('http://127.0.0.1:9004', { transports: ['websocket'], reconnection: false });
attachVerify(s4);
s4.on('connect', function () {
  rpc(s4, { type: 'teamDungeonTeam', action: 'startBattle', userId: '1001' }, function () {
    rpc(s4, { type: 'teamDungeonTeam', action: 'queryBattleRecord', userId: '1001' }, function () {
      httpReq(9004, 'POST', '/', 'data=' + encodeURIComponent(JSON.stringify({ type: 'teamDungeonTeam', action: 'queryTodayMap', userId: '1001' })), function () {
        httpReq(9004, 'POST', '/', 'data=' + encodeURIComponent(JSON.stringify({ type: 'teamDungeonTeam', action: 'queryRobot', userId: '1001' })), function () { });
      });
    });
  });
});
httpReq(9006, 'GET', '/v1/system/init', null, function () { });
httpReq(9002, 'GET', '/xx-no-file', null, function () { });
setTimeout(function () { console.log('traffic selesai — server tetap hidup'); process.exit(0); }, 1500);
