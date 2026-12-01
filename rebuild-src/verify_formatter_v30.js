#!/usr/bin/env node
/* verify_formatter_v30.js — UJI GOLDEN FORMAT CONTROL OWNER (v30).
 * Arahan owner (kata-kata persis, Bagian 88):
 *   "pisahkan tiap server pakai banner agar jelas laaaaah"
 *   "untuk log polling yg bener laaaah berlaku semua line"
 *   "JANGAN PERNAH KLIK UNTUK DETAIL WAJIB RINCI DETAIL LANGSUNG TANPA KLIK !!!"
 *   "UKURAN FONT DI PERKECIL !!" + "GARIS BATAS PERLINE JEELAAAASSS"
 *   "Waktu baris jadi HH:MM tetap ini gk boleh ganti biar gk panjang !!"
 *   "yaa karena sudah ada perwakilan server di sub judul [ main - server ]
 *    dan lainnya"  (URL polling RELATIF — tanpa host)
 * Baris dashboard HARUS persis:
 *     HH:MM [ BAGIAN ] icon pesan
 * dengan frame polling/WS verbatim LANGSUNG di baris berikutnya (sub-baris
 * msg multi-baris — TANPA KLIK) + 🧠 hasil baca ACK. Entri NDJSON (field
 * bagian/icon/msg dari dex v30) → textLines() dashboard → dibandingkan
 * TEKS-PER-TEKS dengan GOLDEN di bawah. NOL toleransi teks.
 *
 * Cara pakai:
 *   java -cp build-smoke FormatterDump /tmp/v30/dashboard.html
 *   node verify_formatter_v30.js
 * Exit 0 = SAMA TEKS-PER-TEKS; exit 1 = daftar baris beda.
 */
const fs = require('fs');
const path = '/tmp/v30/dashboard.html';
if (!fs.existsSync(path)) {
  console.error('dashboard belum di-dump: java -cp build-smoke FormatterDump ' + path);
  process.exit(2);
}
const html = fs.readFileSync(path, 'utf8');
const m = html.match(/<script>\n([\s\S]*)<\/script>/);
if (!m) { console.error('blok <script> tidak ketemu'); process.exit(2); }
const js = m[1];

/* ---- documentStub cukup untuk memuat blok JS (tanpa browser) ---- */
function makeEl() {
  return {
    innerHTML: '', textContent: '', style: {}, children: [],
    setAttribute() {}, getAttribute() { return null; },
    appendChild(c) { this.children.push(c); },
    removeChild(c) { this.children = this.children.filter((x) => x !== c); },
    querySelector() { return null; },
    addEventListener() {}, onclick: null,
  };
}
const els = {};
const sandbox = {
  window: {}, document: {
    getElementById: (id) => (els[id] = els[id] || makeEl()),
    querySelectorAll: () => [],
    createElement: () => makeEl(),
    addEventListener() {}, title: '',
  },
  navigator: {}, fetch: () => new Promise(() => {}),
  setTimeout() {}, setInterval() {}, clearTimeout() {}, clearInterval() {},
  location: { port: '4000' },
};
sandbox.window = sandbox;
const fn = new Function('window', 'document', 'navigator', 'fetch', 'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval', 'location',
    js + '\nreturn { textLines: textLines, emojiOf: emojiOf, mainText: mainText, lineHead: lineHead, itemOf: itemOf, bagianOf: bagianOf };');
let api;
try {
  api = fn(sandbox.window, sandbox.document, sandbox.navigator, sandbox.fetch,
     sandbox.setTimeout, sandbox.setInterval, sandbox.clearTimeout, sandbox.clearInterval, sandbox.location);
} catch (e) {
  console.error('JS dashboard GAGAL dieksekusi: ' + e.message);
  process.exit(2);
}
const textLines = api.textLines;

/* ---- cek TANPA KLIK: togDetail hilang, detailHtml ada ---- */
if (js.indexOf('function togDetail') >= 0) {
  console.error('PELANGGARAN: function togDetail MASIH ADA (owner: JANGAN PERNAH KLIK)');
  process.exit(1);
}
if (js.indexOf('function detailHtml') < 0 || js.indexOf('detailHtml(it.seq)') < 0) {
  console.error('PELANGGARAN: detail fakta tidak dirender inline (detailHtml hilang)');
  process.exit(1);
}
if (html.indexOf('id=bsid') >= 0) {
  console.error('PELANGGARAN: banner sid dinamis masih ada (harus sid pengganti rTAE…)');
  process.exit(1);
}
/* ---- cek BANNER PER SERVER (satu baris per server) ---- */
const bn = html.match(/<div id=banner>([\s\S]*?)<\/div><\/div>/);
if (!bn) { console.error('banner tidak ketemu'); process.exit(2); }
const bnl = bn[1].split('\n');
const BEXPECT = [
  ['SISTEM', '9527</span> config', '9528</span> CDN + capture', '4000</span> logger'],
  ['SDK-SERVER', '9530'],
  ['LOGIN-SERVER', '9528</span> socket + ', '5050</span> loginchecknative'],
  ['MAIN-SERVER', 'serverItem.url', '9528</span> (5051 siap)'],
  ['CHAT-SERVER', 'chatInner'],
  ['DUNGEON-SERVER', 'dungeonClient'],
  ['sid', 'rTAE3GWBZvtdg9eBjnAq'],
];
for (const need of BEXPECT) {
  const hit = bnl.some((l) => need.every((k) => l.indexOf(k) >= 0));
  if (!hit) {
    console.error('PELANGGARAN banner per server: satu baris harus memuat ' + JSON.stringify(need));
    process.exit(1);
  }
}

/* ---- entri NDJSON dex v30 (field persis LoggerCore.toJson v30) ---- */
const E = [];
function e(o) { E.push(Object.assign({
  seq: E.length + 1, ts: 0, time: '2026-11-30 16:38:00.000', port: 9528,
  kind: 'HTTP', method: 'GET', path: '', status: 200, durMs: 0, reqLen: 0, respLen: 0,
}, o)); }

/* contoh A — aliran asli run 16:38 (format v30 control owner) */
e({ time: '2026-11-30 16:38:12.100', port: 9527, bagian: 'SISTEM', icon: '🧾',
    msg: 'setting_BS_Android.bin — loginServer http://127.0.0.1 · loginPort 9528 · loginWebPort 5050' });
e({ time: '2026-11-30 16:38:12.300', port: 9528, kind: 'CLIENT', method: 'resource',
    bagian: 'SISTEM', icon: '📥', msg: 'base.version — 110', durMs: 1 });
e({ time: '2026-11-30 16:38:13.000', port: 9530, bagian: 'SDK-SERVER', icon: '🌐',
    msg: 'system/init — result true', durMs: 3 });
e({ time: '2026-11-30 16:38:13.200', port: 5050, bagian: 'LOGIN-SERVER', icon: '🌐',
    msg: 'loginchecknative — code 0 · userid 1795772300555', durMs: 4 });
/* OPEN sesi login — GET + frame open verbatim (sid → <eio-1>) */
e({ time: '2026-11-30 16:38:14.000', port: 9528, bagian: 'LOGIN-SERVER', icon: '📡',
    msg: 'GET /socket.io/?EIO=3&transport=polling&t=Q8SNjcQ · 200 · 103 B · 1 ms\n'
       + 'terima 96:0{"sid":"<eio-1>","upgrades":["websocket"],"pingInterval":25000,"pingTimeout":5000}\n'
       + 'terima 2:40', durMs: 1 });
e({ time: '2026-11-30 16:38:14.100', port: 9528, kind: 'WS', method: 'WS',
    bagian: 'LOGIN-SERVER', icon: '📡', msg: 'websocket upgrade', durMs: 0 });
/* probe WS — digabung SATU baris (contoh owner) */
e({ time: '2026-11-30 16:38:14.200', port: 9528, kind: 'WS', method: 'WS',
    bagian: 'LOGIN-SERVER', icon: '📡', msg: 'WS · kirim (6 B) 2probe · terima (6 B) 3probe', durMs: 0 });
/* POST event + frame kirim verbatim */
e({ time: '2026-11-30 16:38:14.300', port: 9528, bagian: 'LOGIN-SERVER', icon: '📡',
    msg: 'POST /socket.io/?EIO=3&transport=polling&t=Q8T1abC · 200 · 2 B · 1 ms\n'
       + 'kirim 122:420["handler.process",{"type":"User","action":"GetServerList","userId":"1795772300555","subChannel":"","channel":"quick"}]',
    durMs: 2 });
/* GET membawa ACK 430 + 🧠 hasil baca (serverItem) */
e({ time: '2026-11-30 16:38:14.400', port: 9528, bagian: 'LOGIN-SERVER', icon: '📡',
    msg: 'GET /socket.io/?EIO=3&transport=polling&t=Q8T2abD · 200 · 445 B · 2 ms\n'
       + 'terima 444:430[{"ret":0,"data":"{\\"serverList\\":[{\\"serverId\\":\\"1\\",\\"url\\":\\"http://127.0.0.1:9528\\",\\"name\\":\\"DragonBall Local\\",\\"online\\":true}],\\"history\\":[]}"}]\n'
       + '🧠 430 ret 0 — serverList[1] · history[0] · serverItem url→9528', durMs: 2 });
e({ time: '2026-11-30 16:38:14.500', port: 9528, bagian: 'LOGIN-SERVER', icon: '📡',
    msg: 'POST /socket.io/?EIO=3&transport=polling&t=Q8T3abE · 200 · 2 B · 1 ms\n'
       + 'kirim 55:421["handler.process",{"type":"User","action":"SaveHistory"}]', durMs: 1 });
e({ time: '2026-11-30 16:38:14.550', port: 9528, bagian: 'LOGIN-SERVER', icon: '📡',
    msg: 'GET /socket.io/?EIO=3&transport=polling&t=Q8T4abF · 200 · 48 B · 1 ms\n'
       + 'terima 47:431[{"ret":0,"data":"{\\"todayLoginCount\\":1,\\"loginToken\\":\\"\\\\"}"}]\n'
       + '🧠 431 ret 0 — todayLoginCount 1', durMs: 1 });
/* upgrade '5' */
e({ time: '2026-11-30 16:38:14.600', port: 9528, kind: 'WS', method: 'WS',
    bagian: 'LOGIN-SERVER', icon: '📡', msg: 'WS · kirim (1 B) 5 — websocket upgrade selesai', durMs: 0 });
/* OPEN sesi game (serverItem.url) — sid → <eio-2> */
e({ time: '2026-11-30 16:38:14.700', port: 9528, bagian: 'MAIN-SERVER', icon: '🕹️',
    msg: 'GET /socket.io/?EIO=3&transport=polling&t=Q8T5abG · 200 · 103 B · 1 ms\n'
       + 'terima 96:0{"sid":"<eio-2>","upgrades":["websocket"],"pingInterval":25000,"pingTimeout":5000}\n'
       + 'terima 2:40', durMs: 1 });
e({ time: '2026-11-30 16:38:14.800', port: 9528, kind: 'WS', method: 'WS',
    bagian: 'MAIN-SERVER', icon: '🕹️', msg: 'websocket upgrade', durMs: 0 });
/* event game WS — kirim saja (gameServer transport-only) */
e({ time: '2026-11-30 16:38:14.850', port: 9528, kind: 'WS', method: 'WS',
    bagian: 'MAIN-SERVER', icon: '🕹️',
    msg: 'WS · kirim (92 B) 42["handler.process",{"type":"User","action":"verify","loginToken":"t"}]',
    durMs: 0 });
/* denyut + tunggu verify (warisan v29 — kata asli main.min.js) */
e({ time: '2026-11-30 16:38:14.900', port: 9528, kind: 'WATCH', method: 'WAIT0',
    bagian: 'MAIN-SERVER', icon: '⏳', msg: '网络已连接，等待验证 · 0 s' });
e({ time: '2026-11-30 16:38:15.000', port: 9528, kind: 'CLIENT', method: 'beat',
    bagian: 'MAIN-SERVER', icon: '💤', msg: '网络已连接，等待验证' });
e({ time: '2026-11-30 16:38:19.900', port: 9528, kind: 'WATCH', method: 'WAIT',
    bagian: 'MAIN-SERVER', icon: '⏳', msg: '网络已连接，等待验证 · 5 s' });
/* long-poll hening 10 s — durasi = fakta tunggu (ikon ikut socket) */
e({ time: '2026-11-30 16:38:24.000', port: 9528, bagian: 'MAIN-SERVER', icon: '🕹️',
    msg: 'GET /socket.io/?EIO=3&transport=polling&t=Q8T6abH · 200 · 0 B · 10003 ms', durMs: 10003 });
e({ time: '2026-11-30 16:38:24.900', port: 9528, kind: 'WATCH', method: 'TARGET',
    bagian: 'MAIN-SERVER', icon: '🎯', msg: 'verify — tidak terjadi' });
e({ time: '2026-11-30 16:38:24.950', port: 4000, kind: 'WATCH', method: 'NOTE',
    bagian: 'SISTEM', icon: '🧠', msg: '4000 · 10 s tanpa verify · clientStartGame tidak berjalan' });
/* ping WS + close */
e({ time: '2026-11-30 16:38:39.000', port: 9528, kind: 'WS', method: 'WS',
    bagian: 'MAIN-SERVER', icon: '🕹️', msg: 'WS · ping → pong', durMs: 0 });
e({ time: '2026-11-30 16:38:50.000', port: 9528, kind: 'WS', method: 'WS',
    bagian: 'MAIN-SERVER', icon: '🕹️', msg: 'WS · close', durMs: 0 });
/* contoh B — 🚫 port tidak ada (client xhr GAGAL) */
e({ time: '2026-11-30 16:39:10.000', port: 9528, kind: 'CLIENT', method: 'xhr',
    bagian: 'MAIN-SERVER', icon: '🚫',
    msg: '5099 — tidak di-bind · port hidup: 4000 · 9527 · 9528 · 5050 · 5051 · 9530' });
/* contoh D — 🛑 pipa log mati */
e({ time: '2026-11-30 16:40:20.000', port: 9528, kind: 'WATCH', method: 'N2',
    bagian: 'MAIN-SERVER', icon: '🛑', msg: 'pipa log mati — 3 s · 4000' });
/* contoh E — error kata asli main.min */
e({ time: '2026-11-30 16:41:11.000', port: 5051, kind: 'CLIENT', method: 'console.error',
    bagian: 'MAIN-SERVER', icon: '💥', msg: '登录出错', level: 'ERROR' });
/* baris arsip LAMA (fallback — tanpa bagian/icon/msg) */
e({ time: '2026-11-30 15:00:01.000', port: 4000, kind: 'BOOT', method: 'BOOT',
    path: 'mini-server up; logger port 4000 (pola lama — fallback)' });

const got = textLines(E);

/* ---- GOLDEN — teks persis (HH:MM [ BAGIAN ] icon pesan) ---- */
const G = [];
G.push('16:38 [ SISTEM ] 🧾 setting_BS_Android.bin — loginServer http://127.0.0.1 · loginPort 9528 · loginWebPort 5050');
G.push('16:38 [ SISTEM ] 📥 base.version — 110');
G.push('16:38 [ SDK-SERVER ] 🌐 system/init — result true');
G.push('16:38 [ LOGIN-SERVER ] 🌐 loginchecknative — code 0 · userid 1795772300555');
G.push('16:38 [ LOGIN-SERVER ] 📡 GET /socket.io/?EIO=3&transport=polling&t=Q8SNjcQ · 200 · 103 B · 1 ms\n'
     + 'terima 96:0{"sid":"<eio-1>","upgrades":["websocket"],"pingInterval":25000,"pingTimeout":5000}\n'
     + 'terima 2:40');
G.push('16:38 [ LOGIN-SERVER ] 📡 websocket upgrade');
G.push('16:38 [ LOGIN-SERVER ] 📡 WS · kirim (6 B) 2probe · terima (6 B) 3probe');
G.push('16:38 [ LOGIN-SERVER ] 📡 POST /socket.io/?EIO=3&transport=polling&t=Q8T1abC · 200 · 2 B · 1 ms\n'
     + 'kirim 122:420["handler.process",{"type":"User","action":"GetServerList","userId":"1795772300555","subChannel":"","channel":"quick"}]');
G.push('16:38 [ LOGIN-SERVER ] 📡 GET /socket.io/?EIO=3&transport=polling&t=Q8T2abD · 200 · 445 B · 2 ms\n'
     + 'terima 444:430[{"ret":0,"data":"{\\"serverList\\":[{\\"serverId\\":\\"1\\",\\"url\\":\\"http://127.0.0.1:9528\\",\\"name\\":\\"DragonBall Local\\",\\"online\\":true}],\\"history\\":[]}"}]\n'
     + '🧠 430 ret 0 — serverList[1] · history[0] · serverItem url→9528');
G.push('16:38 [ LOGIN-SERVER ] 📡 POST /socket.io/?EIO=3&transport=polling&t=Q8T3abE · 200 · 2 B · 1 ms\n'
     + 'kirim 55:421["handler.process",{"type":"User","action":"SaveHistory"}]');
G.push('16:38 [ LOGIN-SERVER ] 📡 GET /socket.io/?EIO=3&transport=polling&t=Q8T4abF · 200 · 48 B · 1 ms\n'
     + 'terima 47:431[{"ret":0,"data":"{\\"todayLoginCount\\":1,\\"loginToken\\":\\"\\\\"}"}]\n'
     + '🧠 431 ret 0 — todayLoginCount 1');
G.push('16:38 [ LOGIN-SERVER ] 📡 WS · kirim (1 B) 5 — websocket upgrade selesai');
G.push('16:38 [ MAIN-SERVER ] 🕹️ GET /socket.io/?EIO=3&transport=polling&t=Q8T5abG · 200 · 103 B · 1 ms\n'
     + 'terima 96:0{"sid":"<eio-2>","upgrades":["websocket"],"pingInterval":25000,"pingTimeout":5000}\n'
     + 'terima 2:40');
G.push('16:38 [ MAIN-SERVER ] 🕹️ websocket upgrade');
G.push('16:38 [ MAIN-SERVER ] 🕹️ WS · kirim (92 B) 42["handler.process",{"type":"User","action":"verify","loginToken":"t"}]');
G.push('16:38 [ MAIN-SERVER ] ⏳ 网络已连接，等待验证 · 0 s');
G.push('16:38 [ MAIN-SERVER ] 💤 网络已连接，等待验证');
G.push('16:38 [ MAIN-SERVER ] ⏳ 网络已连接，等待验证 · 5 s');
G.push('16:38 [ MAIN-SERVER ] 🕹️ GET /socket.io/?EIO=3&transport=polling&t=Q8T6abH · 200 · 0 B · 10003 ms');
G.push('16:38 [ MAIN-SERVER ] 🎯 verify — tidak terjadi');
G.push('16:38 [ SISTEM ] 🧠 4000 · 10 s tanpa verify · clientStartGame tidak berjalan');
G.push('16:38 [ MAIN-SERVER ] 🕹️ WS · ping → pong');
G.push('16:38 [ MAIN-SERVER ] 🕹️ WS · close');
G.push('16:39 [ MAIN-SERVER ] 🚫 5099 — tidak di-bind · port hidup: 4000 · 9527 · 9528 · 5050 · 5051 · 9530');
G.push('16:40 [ MAIN-SERVER ] 🛑 pipa log mati — 3 s · 4000');
G.push('16:41 [ MAIN-SERVER ] 💥 登录出错');
G.push('15:00 [ SISTEM ] 🚀 mini-server up; logger port 4000 (pola lama — fallback)');

let bad = 0;
const n = Math.max(got.length, G.length);
for (let i = 0; i < n; i++) {
  if (got[i] !== G[i]) {
    bad++;
    console.log('BARIS ' + (i + 1) + ' BEDA');
    console.log('  dapat  : ' + JSON.stringify(got[i]));
    console.log('  golden : ' + JSON.stringify(G[i]));
  }
}
console.log('===== FORMATTER v30: ' + G.length + ' golden, ' + got.length + ' render, ' + bad + ' beda =====');
if (bad === 0) { console.log('SAMA TEKS-PER-TEKS'); process.exit(0); }
process.exit(1);
