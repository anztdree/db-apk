#!/usr/bin/env node
/* verify_formatter_v29.js — UJI FORMATTER v20 TEKS-PER-TEKS (Bagian 85.5.3).
 * Dump device owner (Bagian 85.1: 67 entri, 23:48:40.616-23:49:14.249,
 * uid=1795884526002 Guest2271, socket STIGlLwji3ZBIMnDmSZA + 3fe8iI4xd5DbBnPcoo4s)
 * dirender formatter v20 dashboard 4000 (fungsi textLines PERSIS yang live)
 * → hasil WAJIB sama teks-per-teks dengan GOLDEN di bawah (kontrak 85.4,
 * dengan kata server DIPERTAHANKAN penuh — R16 menang atas singkatan contoh;
 * daftar beda contoh 85.4 vs implementasi tercatat di readme Bagian 86).
 *
 * Fixture = rekonstruksi 67 entri dari peta sumber 85.4 (bentuk entri NDJSON
 * persis seperti yang dikirim dex v29 — teks server apa adanya).
 */
'use strict';
const fs = require('fs');

const DASH = '/tmp/v29/dashboard.html';

/* ---------- 1. muat formatter v20 dari dashboard 4000 ---------- */
const html = fs.readFileSync(DASH, 'utf8');
const mjs = html.match(/<script>([\s\S]*)<\/script>/);
if (!mjs) { console.error('FAIL: blok <script> tidak ketemu'); process.exit(1); }
const jsSrc = mjs[1];

const documentStub = {
  title: '',
  getElementById: function () {
    return { innerHTML: '', style: {}, textContent: '',
             classList: { toggle: function () {} },
             children: [], appendChild: function () {}, removeChild: function () {},
             querySelector: function () { return null; },
             setAttribute: function () {} };
  },
  querySelectorAll: function () { return []; },
  createElement: function () {
    return { style: {}, setAttribute: function () {}, className: '', innerHTML: '',
             appendChild: function () {} };
  },
  body: { appendChild: function () {}, removeChild: function () {} },
  execCommand: function () { return false; }
};
const sandboxApi = new Function(
    'document', 'window', 'navigator', 'location', 'fetch', 'setTimeout',
    'clearTimeout', 'setInterval',
    jsSrc + '\nreturn { textLines: textLines, emojiOf: emojiOf, mainText: mainText,' +
    ' lineHead: lineHead, detailsOf: detailsOf, isDup: isDup, normQ: normQ };')(
    documentStub, {}, {}, { port: '4000' },
    function () { return Promise.reject(new Error('no-network-in-test')); },
    function () { return 0; }, function () {}, function () { return 0; });

/* ---------- 2. fixture — 67 entri dump device owner (rekonstruksi 85.1) ---------- */
const T = '2026-11-28 ';
let q = 0;
function E(time, port, kind, method, path, o) {
  q++;
  const e = { seq: q, ts: 0, time: T + time, port: port, kind: kind, method: method,
              path: path, status: 200, durMs: 0, reqLen: 0, respLen: 0 };
  if (o) for (const k in o) e[k] = o[k];
  return e;
}
const SID_L = 'STIGlLwji3ZBIMnDmSZA';
const SID_G = '3fe8iI4xd5DbBnPcoo4s';
const entries = [];

/* boot */
entries.push(E('23:48:40.616', 4000, 'BOOT', 'BOOT',
  'mini-server up; logger port 4000; NDJSON archive: /storage/emulated/0/Android/data/com.db.local/server/logs'));

/* config bin 9527 (×2 — ulangan identik, ?rnd acak dibuang tampilan) */
entries.push(E('23:48:42.191', 9527, 'HTTP', 'GET',
  'http://127.0.0.1:9527/bs/db/android/setting_BS_Android.bin?rnd=0.759363',
  { durMs: 1, respLen: 687, respPreview: '[bin 687 B]',
    extra: 'src=assets | respCT=application/octet-stream' }));
entries.push(E('23:48:42.261', 9527, 'HTTP', 'GET',
  'http://127.0.0.1:9527/bs/db/android/setting_BS_Android.bin?rnd=0.812345',
  { durMs: 1, respLen: 687, respPreview: '[bin 687 B]',
    extra: 'src=assets | respCT=application/octet-stream' }));
entries.push(E('23:48:42.254', 9527, 'HTTP', 'GET',
  'http://127.0.0.1:9527/bs/db/android/com_db_local.bin?rnd=0.870879',
  { durMs: 2, respLen: 2, respPreview: '{}',
    extra: 'src=assets | respCT=application/octet-stream | DECODED-XOR: {}' }));
entries.push(E('23:48:42.270', 9527, 'HTTP', 'GET',
  'http://127.0.0.1:9527/bs/db/android/com_db_local.bin?rnd=0.506791',
  { durMs: 3, respLen: 2, respPreview: '{}',
    extra: 'src=assets | respCT=application/octet-stream | DECODED-XOR: {}' }));

/* upgrade check 9528 */
entries.push(E('23:48:43.276', 9528, 'HTTP', 'GET',
  'http://127.0.0.1:9528/bs/upgrade/base.version?rnd=0.820978',
  { durMs: 1, respLen: 4, respPreview: '110', extra: 'respCT=text/plain; charset=utf-8' }));
entries.push(E('23:48:43.283', 9528, 'HTTP', 'GET',
  'http://127.0.0.1:9528/bs/upgrade/resource.version?rnd=0.695534',
  { durMs: 2, respLen: 5, respPreview: '11390', extra: 'respCT=text/plain; charset=utf-8' }));
entries.push(E('23:48:43.289', 9528, 'HTTP', 'GET',
  'http://127.0.0.1:9528/bs/upgrade/upgrade.json?rnd=0.494507',
  { durMs: 1, respLen: 130, respPreview: '{"11389":"11389_11390.zip","all":"all.zip"}',
    extra: 'respCT=application/json; charset=utf-8' }));
entries.push(E('23:48:43.296', 9528, 'HTTP', 'GET',
  'http://127.0.0.1:9528/bs/upgrade/size.json?rnd=0.353795',
  { durMs: 0, respLen: 105,
    respPreview: '{"base":"31015076","11389":252562,"all":19385098}',
    extra: 'respCT=application/json; charset=utf-8' }));
entries.push(E('23:48:43.483', 9528, 'HTTP', 'GET',
  'http://127.0.0.1:9528/bs/upgrade/all.zip?v=11011390',
  { durMs: 183, respLen: 19385098, extra: 'respCT=application/zip' }));

/* SDK-CONFIG seed ×6 (9530) */
entries.push(E('23:48:44.697', 9530, 'SYS', '', 'SDK-CONFIG seed: errors.json', { status: 0 }));
entries.push(E('23:48:44.699', 9530, 'SYS', '', 'SDK-CONFIG seed: QHinfo (21 B)', { status: 0 }));
entries.push(E('23:48:44.704', 9530, 'SYS', '', 'SDK-CONFIG seed: v1/system/init.json (595 B)', { status: 0 }));
entries.push(E('23:48:44.709', 9530, 'SYS', '', 'SDK-CONFIG seed: v1/user/ckRegVistor.json (66 B)', { status: 0 }));
entries.push(E('23:48:44.711', 9530, 'SYS', '', 'SDK-CONFIG seed: fallback.json (72 B)', { status: 0 }));
entries.push(E('23:48:44.713', 9530, 'SYS', '', 'SDK-CONFIG seed: profile.json (513 B)', { status: 0 }));

/* SDK API 9530 */
entries.push(E('23:48:44.717', 9530, 'HTTP', 'POST', 'http://127.0.0.1:9530/v1/system/init',
  { durMs: 27, respLen: 594 }));
entries.push(E('23:48:44.726', 9530, 'HTTP', 'POST', 'http://127.0.0.1:9530/v1/system/getNotice',
  { durMs: 4, respLen: 25 }));
entries.push(E('23:48:46.024', 9530, 'SYS', '', 'new account uid=1795884526002 username=Guest2271', { status: 0 }));
entries.push(E('23:48:46.025', 9530, 'HTTP', 'POST', 'http://127.0.0.1:9530/v1/user/registerVisitor',
  { durMs: 26, respLen: 317 }));

/* extract ×2 → satu baris (kata server penuh) */
entries.push(E('23:48:47.201', 4000, 'EXTRACT', 'EXTRACT', 'extract server_root/bs done (2759 files)'));
entries.push(E('23:48:47.202', 4000, 'EXTRACT', 'EXTRACT',
  'extract done: 2759 files -> /storage/emulated/0/Android/data/com.db.local/server'));

/* loginchecknative — param utama di baris, sisanya ke ↳ (R25) */
entries.push(E('23:48:47.390', 5050, 'HTTP', 'GET',
  'http://127.0.0.1:5050/loginchecknative?uid=1795884526002&usermode=1&username=Guest2271' +
  '&token=4595b98d3f60a2c11e2f3a4b5c6d7e8f&appVersion=1&osVersion=31&sourceVersion=20200418' +
  '&model=itel+S665L&packageName=com.db.local&brand=Itel&os=Android&sdk=BS',
  { durMs: 1, respLen: 313,
    extra: 'loginchecknative uid=1795884526002 username=Guest2271 usermode=1 respCT=application/json' }));

/* html + manifest */
entries.push(E('23:48:47.692', 9528, 'HTTP', 'GET',
  'http://127.0.0.1:9528/bs/index-native.html?v=202109150935',
  { durMs: 7, respLen: 28900, extra: 'respCT=text/html; charset=utf-8' }));
entries.push(E('23:48:47.785', 9528, 'HTTP', 'GET',
  'http://127.0.0.1:9528/bs/manifest.json?v=0.0065566001245453975',
  { durMs: 5, respLen: 533, extra: 'respCT=application/json; charset=utf-8' }));

/* CLIENT capture: meta + chatter(3) + script(13) + ei */
entries.push(E('23:48:49.244', 9528, 'CLIENT', 'meta',
  'device halaman game: ua=Mozilla/5.0 (Linux; Android 12; itel S665L Build/SP1A.210812.016) ' +
  'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/61.0.2883.95 Mobile Safari/537.36 EgretNative' +
  ' | screen=63x63@1 | mem=?MB | conn=? | egret=true | lang=zh-CN',
  { status: 0, extra: 'sid=s-mx0na26w-cf569j' }));
entries.push(E('23:48:49.244', 9528, 'CLIENT', 'console.log', 'onHtmlLoaded', { status: 0 }));
entries.push(E('23:48:49.244', 9528, 'CLIENT', 'lifecycle', 'lifecycle DOMContentLoaded', { status: 0 }));
entries.push(E('23:48:49.245', 9528, 'CLIENT', 'lifecycle', 'lifecycle load', { status: 0 }));
const scripts = [
  ['js/egret.min_d9413192.js', 64], ['js/egret.web.min_b66ab113.js', 75],
  ['js/game.min_16249d0f.js', 18], ['js/tween.min_6c5a88f9.js', 5],
  ['js/assetsmanager.min_2ef412b7.js', 10], ['js/eui.min_493403ce.js', 62],
  ['js/dragonBones.min_6252b9c4.js', 54], ['js/md5.min_97e969ef.js', 5],
  ['js/lz-string.min_896bee8b.js', 3], ['js/socket.io.min_57ea9db7.js', 44],
  ['js/blockmessage.min_7dc7bcec.js', 21], ['js/battlelogic.min_d446437e.js', 60],
  ['js/ThinkingAnalyticsSDK.min_72d3fad5.js', 23]];
for (const sc of scripts)
  entries.push(E('23:48:49.245', 9528, 'CLIENT', 'script', 'script mulai: ' + sc[0], { status: 0, durMs: sc[1] }));
entries.push(E('23:48:49.246', 9528, 'CLIENT', 'ei', 'ExternalInterface hook terpasang (egret ada)', { status: 0 }));

/* crash hook */
entries.push(E('23:48:50.565', 4000, 'SYS', 'CRASHHOOK',
  'default uncaught handler replaced by third party (crash reporter) — re-wrapped, crashes still captured',
  { status: 0 }));

/* resource properties + clientversion ×2 (52.068 + 53.093) */
entries.push(E('23:48:52.068', 9528, 'HTTP', 'GET',
  'http://127.0.0.1:9528/bs/resource/properties/clientversion.json',
  { durMs: 1, respLen: 37, respPreview: '{"clientVersion": "202109150935"}',
    extra: 'respCT=application/json; charset=utf-8' }));
entries.push(E('23:48:52.072', 9528, 'HTTP', 'GET',
  'http://127.0.0.1:9528/bs/resource/properties/serversetting.json',
  { durMs: 1, respLen: 66, respPreview: '{"loginserver": "http://127.0.0.1:9528", "requireSDK": false}',
    extra: 'respCT=application/json; charset=utf-8' }));

/* 404 ×6 — MERAH (baris sendiri, tidak di-×N) */
entries.push(E('23:48:53.071', 9528, 'HTTP', 'GET',
  'http://127.0.0.1:9528/bs/denglujiemianxuanzhejiemiannew21_png',
  { status: 404, durMs: 2, respLen: 55, level: 'ERROR',
    error: '404 MISSING: /bs/denglujiemianxuanzhejiemiannew21_png — tidak ada di server/' }));
entries.push(E('23:48:53.081', 9528, 'HTTP', 'GET', 'http://127.0.0.1:9528/bs/Instagram_png',
  { status: 404, durMs: 1, respLen: 32, level: 'ERROR', error: '404 MISSING: /bs/Instagram_png — tidak ada di server/' }));
entries.push(E('23:48:53.085', 9528, 'HTTP', 'GET', 'http://127.0.0.1:9528/bs/Discord_png',
  { status: 404, durMs: 1, respLen: 30, level: 'ERROR', error: '404 MISSING: /bs/Discord_png — tidak ada di server/' }));
entries.push(E('23:48:53.086', 9528, 'HTTP', 'GET', 'http://127.0.0.1:9528/bs/Telegram_png',
  { status: 404, durMs: 1, respLen: 31, level: 'ERROR', error: '404 MISSING: /bs/Telegram_png — tidak ada di server/' }));
entries.push(E('23:48:53.127', 9528, 'HTTP', 'GET', 'http://127.0.0.1:9528/bs/Logo18+Full_png',
  { status: 404, durMs: 2, respLen: 34, level: 'ERROR', error: '404 MISSING: /bs/Logo18+Full_png — tidak ada di server/' }));
entries.push(E('23:48:53.533', 9528, 'HTTP', 'GET',
  'http://127.0.0.1:9528/bs/resource/assets/image/public/sound/sound_click.mp3?v=2296163726',
  { status: 404, durMs: 2, respLen: 69, level: 'ERROR',
    error: '404 MISSING: /bs/resource/assets/image/public/sound/sound_click.mp3 — tidak ada di server/' }));

/* clientversion ulangan ke-2 (53.093) → ×2 update baris pertama */
entries.push(E('23:48:53.093', 9528, 'HTTP', 'GET',
  'http://127.0.0.1:9528/bs/resource/properties/clientversion.json?v=0.3170666716089785',
  { durMs: 1, respLen: 37, respPreview: '{"clientVersion": "202109150935"}',
    extra: 'respCT=application/json; charset=utf-8' }));

/* sesi login STIGl — 6 frame transport → SATU baris gabungan (R28) */
entries.push(E('23:48:53.113', 9528, 'HTTP', 'GET',
  'http://127.0.0.1:9528/socket.io/?EIO=3&transport=polling&t=Q9rK1a',
  { durMs: 1, respLen: 103,
    respPreview: '96:0{"sid":"' + SID_L + '","upgrades":["websocket"],"pingInterval":25000,"pingTimeout":5000}2:40',
    extra: 'open sid=' + SID_L }));
entries.push(E('23:48:53.154', 9528, 'WS', 'GET',
  'http://127.0.0.1:9528/socket.io/?EIO=3&transport=websocket&sid=' + SID_L,
  { status: 101, extra: 'ws upgrade sid=' + SID_L }));
entries.push(E('23:48:53.161', 9528, 'HTTP', 'POST',
  'http://127.0.0.1:9528/socket.io/?EIO=3&transport=polling&t=Q9rK1b&sid=' + SID_L,
  { durMs: 6, respLen: 2, respPreview: 'ok',
    reqPreview: '103:421["handler.process",{"type":"User","action":"GetServerList","userId":"1795884526002"}]' }));
entries.push(E('23:48:53.163', 9528, 'HTTP', 'GET',
  'http://127.0.0.1:9528/socket.io/?EIO=3&transport=polling&t=Q9rK1c&sid=' + SID_L,
  { durMs: 2, respLen: 448,
    respPreview: '117:430[{"ret":0,"data":"{\\"serverList\\":[{\\"serverId\\":\\"1\\",\\"url\\":\\"http://127.0.0.1:9528\\",\\"name\\":\\"DragonBall Local\\"}],\\"history\\":[]}"}]',
    extra: 'berisi: ACK 430 — GetServerList (file GetServerList.json dibaca ulang) | frame: 430[...]' }));
entries.push(E('23:48:53.507', 9528, 'WS', 'WS',
  'http://127.0.0.1:9528/socket.io/?EIO=3&transport=websocket&sid=' + SID_L,
  { reqLen: 1, reqPreview: '5',
    extra: 'upgrade selesai — 0 antre pindah ke WS + noop 6 sid=' + SID_L }));
entries.push(E('23:48:53.533', 9528, 'HTTP', 'GET',
  'http://127.0.0.1:9528/socket.io/?EIO=3&transport=polling&t=Q9rK1d&sid=' + SID_L,
  { respLen: 6, respPreview: '2:6',
    extra: 'berisi: noop 6 (upgrade selesai — transport pindah WS)' }));

/* ACK WS 45 B — paket bermakna → baris sendiri */
entries.push(E('23:48:53.641', 9528, 'WS', 'WS',
  'http://127.0.0.1:9528/socket.io/?EIO=3&transport=websocket&sid=' + SID_L,
  { respLen: 45, respPreview: '431[{"ret":0,"data":"{\\"todayLoginCount\\":1}"}]',
    extra: 'ACK 431 — SaveHistory (file SaveHistory.json dibaca ulang) | frame: 431[...] → dikirim: WS langsung' }));

/* EVENT LoginAnnounce — no ack (kata dex penuh) */
entries.push(E('23:48:53.643', 9528, 'WS', 'WS',
  'http://127.0.0.1:9528/socket.io/?EIO=3&transport=websocket&sid=' + SID_L,
  { reqLen: 63, reqPreview: '422["handler.process",{"type":"User","action":"LoginAnnounce"}]',
    extra: 'EVENT (no ack): 422["handler.process",{"type":"User","action":"LoginAnnounce"}] | login-server: LoginAnnounce.json kosong {} = DIAM' }));

/* sesi game 3fe8 — 3 frame transport → SATU baris gabungan */
entries.push(E('23:48:53.648', 9528, 'HTTP', 'GET',
  'http://127.0.0.1:9528/socket.io/?EIO=3&transport=polling&t=Q9rK1e',
  { durMs: 1, respLen: 103,
    respPreview: '96:0{"sid":"' + SID_G + '","upgrades":["websocket"],"pingInterval":25000,"pingTimeout":5000}2:40',
    extra: 'open sid=' + SID_G + ' — sesi aktif lain: 1 → sid=' + SID_L +
           ' (umur 1 dtk, diterima 4 paket (event: GetServerList,SaveHistory), dikirim 2, upgrade WS selesai)' }));
entries.push(E('23:48:53.667', 9528, 'WS', 'GET',
  'http://127.0.0.1:9528/socket.io/?EIO=3&transport=websocket&sid=' + SID_G,
  { status: 101, extra: 'ws upgrade sid=' + SID_G }));
entries.push(E('23:48:53.684', 9528, 'WS', 'WS',
  'http://127.0.0.1:9528/socket.io/?EIO=3&transport=websocket&sid=' + SID_G,
  { reqLen: 6, reqPreview: '2probe', respLen: 6, respPreview: '3probe' }));

/* long-poll hang 10 dtk + fakta sesi (R29: TANPA dikte) */
entries.push(E('23:49:03.690', 9528, 'HTTP', 'GET',
  'http://127.0.0.1:9528/socket.io/?EIO=3&transport=polling&t=Q9rK1f&sid=' + SID_G,
  { durMs: 10025, respLen: 0,
    extra: "long-poll timeout 10 dtk tanpa data — sesi " + SID_G +
           ": umur 10 dtk, diterima 1 paket (hanya probe WS — nol event dari client), dikirim 0, upgrade WS belum ('5' tak diterima)" }));

/* N1 watchdog ×2 (fakta server sendiri — Bagian 76-81) */
entries.push(E('23:49:03.902', 9528, 'WATCH', 'N1',
  "sesi " + SID_G + " diam 10 dtk — client tidak mengirim '5' — upgrade websocket tidak selesai"));
entries.push(E('23:49:14.249', 9528, 'WATCH', 'N1',
  "sesi " + SID_G + " diam 20 dtk — client tidak mengirim '5' — upgrade websocket tidak selesai"));

if (entries.length !== 67) {
  console.error('FAIL: fixture harus 67 entri — dapat ' + entries.length);
  process.exit(1);
}

/* ---------- 3. GOLDEN — render formatter v20 (teks-per-teks) ---------- */
const G = [];
G.push('23:48:40.616 🚀 4000 mini-server up; logger port 4000; NDJSON archive: /storage/emulated/0/Android/data/com.db.local/server/logs');
G.push('23:48:42.191 🧾 9527 GET bs/db/android/setting_BS_Android.bin ×2 → 200 · 687 B · 1 ms');
G.push('23:48:42.254 🧾 9527 GET bs/db/android/com_db_local.bin ×2 → 200 · 2 B · 2–3 ms');
G.push('23:48:43.276 🌐 9528 GET bs/upgrade/base.version → 200 · 1 ms · 4 B');
G.push('23:48:43.283 🌐 9528 GET bs/upgrade/resource.version → 200 · 2 ms · 5 B');
G.push('23:48:43.289 🌐 9528 GET bs/upgrade/upgrade.json → 200 · 1 ms · 130 B');
G.push('23:48:43.296 🌐 9528 GET bs/upgrade/size.json → 200 · 0 ms · 105 B');
G.push('23:48:43.483 📥 9528 GET bs/upgrade/all.zip?v=11011390 → 200 · 183 ms · 19.4 MB');
G.push('23:48:44.697 📲 9530 SDK-CONFIG seed ×6 — errors.json · QHinfo (21 B) · v1/system/init.json (595 B) · v1/user/ckRegVistor.json (66 B) · fallback.json (72 B) · profile.json (513 B)');
G.push('23:48:44.717 📲 9530 POST v1/system/init → 200 · 27 ms · 594 B');
G.push('23:48:44.726 📲 9530 POST v1/system/getNotice → 200 · 4 ms · 25 B');
G.push('23:48:46.024 📲 9530 new account uid=1795884526002 username=Guest2271');
G.push('23:48:46.025 📲 9530 POST v1/user/registerVisitor → 200 · 26 ms · 317 B');
G.push('23:48:47.201 🧩 4000 extract server_root/bs done (2759 files) · extract done: 2759 files -> /storage/emulated/0/Android/data/com.db.local/server');
G.push('23:48:47.390 🔑 5050 GET loginchecknative?uid=1795884526002&username=Guest2271&token=4595b9…7e8f → 200 · 1 ms · 313 B');
G.push('↳ usermode=1&appVersion=1&osVersion=31&sourceVersion=20200418&model=itel+S665L&packageName=com.db.local&brand=Itel&os=Android&sdk=BS');
G.push('23:48:47.692 📄 9528 GET bs/index-native.html?v=202109150935 → 200 · 7 ms · 28.9 KB');
G.push('23:48:47.785 📄 9528 GET bs/manifest.json → 200 · 5 ms · 533 B');
G.push('23:48:49.244 📜 9528 CLIENT meta — device halaman game: ua=Mozilla/5.0 (Linux; Android 12; itel S665L Build/SP1A.210812.016) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/61.0.2883.95 Mobile Safari/537.36 EgretNative | screen=63x63@1 | mem=?MB | conn=? | egret=true | lang=zh-CN');
G.push('↳ sid: sid=s-mx0na26w-cf569j');
G.push('23:48:49.244 📜 9528 CLIENT onHtmlLoaded · lifecycle DOMContentLoaded · lifecycle load');
G.push('23:48:49.245 📜 9528 CLIENT script ×13 — js/egret.min_d9413192.js 64 ms · js/egret.web.min_b66ab113.js 75 ms · js/game.min_16249d0f.js 18 ms · js/tween.min_6c5a88f9.js 5 ms · js/assetsmanager.min_2ef412b7.js 10 ms · js/eui.min_493403ce.js 62 ms · js/dragonBones.min_6252b9c4.js 54 ms · js/md5.min_97e969ef.js 5 ms · js/lz-string.min_896bee8b.js 3 ms · js/socket.io.min_57ea9db7.js 44 ms · js/blockmessage.min_7dc7bcec.js 21 ms · js/battlelogic.min_d446437e.js 60 ms · js/ThinkingAnalyticsSDK.min_72d3fad5.js 23 ms');
G.push('23:48:49.246 📜 9528 CLIENT ei — ExternalInterface hook terpasang (egret ada)');
G.push('23:48:50.565 🐞 4000 default uncaught handler replaced by third party (crash reporter) — re-wrapped, crashes still captured');
G.push('23:48:52.068 🖼️ 9528 GET bs/resource/properties/clientversion.json ×2 → 200 · 37 B · 1 ms');
G.push('23:48:52.072 🖼️ 9528 GET bs/resource/properties/serversetting.json → 200 · 1 ms · 66 B');
G.push('23:48:53.071 📥 ERROR 9528 GET bs/denglujiemianxuanzhejiemiannew21_png → 404 · 2 ms · 55 B');
G.push('23:48:53.081 📥 ERROR 9528 GET bs/Instagram_png → 404 · 1 ms · 32 B');
G.push('23:48:53.085 📥 ERROR 9528 GET bs/Discord_png → 404 · 1 ms · 30 B');
G.push('23:48:53.086 📥 ERROR 9528 GET bs/Telegram_png → 404 · 1 ms · 31 B');
G.push('23:48:53.127 📥 ERROR 9528 GET bs/Logo18+Full_png → 404 · 2 ms · 34 B');
G.push('23:48:53.533 📥 ERROR 9528 GET bs/resource/assets/image/public/sound/sound_click.mp3?v=2296163726 → 404 · 2 ms · 69 B');
G.push('23:48:53.533 🔑 9528 socket.io sid=STIGlLwji3ZBIMnDmSZA — open 103 B · upgrade WS 101 · POST 2 B · GET 448 B · noop 6 B — upgrade selesai');
G.push('23:48:53.641 🌐 9528 WS sid=STIGlLwji3ZBIMnDmSZA → 200 · 45 B');
G.push('23:48:53.643 🌐 9528 WS EVENT (no ack): 422["handler.process",{"type":"User","action":"LoginAnnounce"}]');
G.push('↳ login-server: LoginAnnounce.json kosong {} = DIAM');
G.push('23:48:53.684 🔑 9528 socket.io sid=3fe8iI4xd5DbBnPcoo4s — open 103 B · upgrade WS 101 · WS 6 B');
G.push('23:49:03.690 ⏳ 9528 GET socket.io polling sid=3fe8iI4xd5DbBnPcoo4s → 200 · 10025 ms · 0 B — long-poll timeout 10 dtk');
G.push("↳ sesi 3fe8iI4xd5DbBnPcoo4s: umur 10 dtk · diterima 1 paket (hanya probe WS — nol event dari client) · dikirim 0 · upgrade WS belum ('5' tak diterima)");
G.push("23:49:03.902 ⏳ 9528 sesi 3fe8iI4xd5DbBnPcoo4s diam 10 dtk — client tidak mengirim '5' — upgrade websocket tidak selesai");
G.push("23:49:14.249 ⏳ 9528 sesi 3fe8iI4xd5DbBnPcoo4s diam 20 dtk — client tidak mengirim '5' — upgrade websocket tidak selesai");

/* ---------- 4. render + bandingkan ---------- */
const out = sandboxApi.textLines(entries);
let fail = 0;
const n = Math.max(out.length, G.length);
for (let i = 0; i < n; i++) {
  if (out[i] !== G[i]) {
    fail++;
    console.log('BARIS ' + (i + 1) + ' BEDA:');
    console.log('  formatter: ' + JSON.stringify(out[i] === undefined ? '(tidak ada)' : out[i]));
    console.log('  golden   : ' + JSON.stringify(G[i] === undefined ? '(tidak ada)' : G[i]));
  }
}
console.log('===== FORMATTER v20: ' + (fail === 0 ? 'SAMA TEKS-PER-TEKS' : fail + ' BARIS BEDA') +
    ' — ' + out.length + ' baris render vs ' + G.length + ' baris golden =====');
console.log('67 entri → ' + out.length + ' baris (' +
    out.filter(function (l) { return l.indexOf('↳') !== 0; }).length + ' baris utama + ' +
    out.filter(function (l) { return l.indexOf('↳') === 0; }).length + ' ↳)');
process.exit(fail === 0 ? 0 : 1);
