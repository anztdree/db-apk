#!/usr/bin/env node
/* verify_formatter_v29.js — UJI GOLDEN FORMAT CONTROL OWNER (v29).
 * Arahan owner: CONTOH-LOG.md — baris dashboard HARUS persis:
 *     HH:MM [ BAGIAN ] icon pesan
 * Entri NDJSON (field bagian/icon/msg dari dex v29) → textLines() dashboard
 * → dibandingkan TEKS-PER-TEKS dengan GOLDEN di bawah (baris contoh A/D/F
 * dari CONTOH-LOG.md + baris warisan v28). NOL toleransi teks.
 *
 * Cara pakai: python3 smoke/run_smoke.py menyiapkan build-smoke; lalu:
 *   java -cp build-smoke FormatterDump /tmp/v29/dashboard.html
 *   node verify_formatter_v29.js
 * Exit 0 = SAMA TEKS-PER-TEKS; exit 1 = daftar baris beda.
 */
const fs = require('fs');
const path = '/tmp/v29/dashboard.html';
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

/* ---- entri NDJSON dex v29 (field persis LoggerCore.toJson v29) ---- */
const E = [];
function e(o) { E.push(Object.assign({
  seq: E.length + 1, ts: 0, time: '2026-11-30 16:38:00.000', port: 9528,
  kind: 'HTTP', method: 'GET', path: '', status: 200, durMs: 0, reqLen: 0, respLen: 0,
}, o)); }

/* contoh A — aliran asli run 16:38 (teks persis CONTOH-LOG.md) */
e({ time: '2026-11-30 16:38:12.100', port: 9527, bagian: 'SISTEM', icon: '🧾',
    msg: 'setting_BS_Android.bin — loginServer http://127.0.0.1 · loginPort 9528 · loginWebPort 5050' });
e({ time: '2026-11-30 16:38:12.200', port: 9527, bagian: 'SISTEM', icon: '🐞',
    msg: 'com_db_local.bin — {}' });
e({ time: '2026-11-30 16:38:12.300', port: 9528, kind: 'CLIENT', method: 'resource',
    bagian: 'SISTEM', icon: '📥', msg: 'base.version — 110', durMs: 1 });
e({ time: '2026-11-30 16:38:13.000', port: 9530, bagian: 'SDK-SERVER', icon: '🌐',
    msg: 'system/init — result true', durMs: 3 });
e({ time: '2026-11-30 16:38:13.100', port: 9530, bagian: 'SDK-SERVER', icon: '🔑',
    msg: 'user/ckRegVistor — uid 1795772300555 · authToken', durMs: 2 });
e({ time: '2026-11-30 16:38:13.200', port: 5050, bagian: 'LOGIN-SERVER', icon: '🌐',
    msg: 'loginchecknative — code 0 · userid 1795772300555', durMs: 4 });
e({ time: '2026-11-30 16:38:13.300', port: 9528, kind: 'CLIENT', method: 'meta',
    bagian: 'SISTEM', icon: '🔗', msg: 'sid <sid> · lang zh-CN · EgretNative' });
e({ time: '2026-11-30 16:38:13.400', port: 9528, kind: 'CLIENT', method: 'resource',
    bagian: 'SISTEM', icon: '📜', msg: 'loadSingleScript egret.min_777039fc.js — 63 ms', durMs: 63 });
e({ time: '2026-11-30 16:38:14.000', port: 9528, bagian: 'LOGIN-SERVER', icon: '📡',
    msg: 'socket.io EIO=3 · polling · sid <eio-1>', durMs: 1 });
e({ time: '2026-11-30 16:38:14.100', port: 9528, kind: 'WS', method: 'WS',
    bagian: 'LOGIN-SERVER', icon: '📡', msg: 'websocket upgrade', durMs: 0 });
e({ time: '2026-11-30 16:38:14.200', port: 9528, kind: 'WS', method: 'WS',
    bagian: 'LOGIN-SERVER', icon: '📡', msg: '2probe → 3probe', durMs: 0 });
e({ time: '2026-11-30 16:38:14.300', port: 9528, bagian: 'LOGIN-SERVER', icon: '📡',
    msg: '420["handler.process",{type:"User",action:"GetServerList",userId:"1795772300555",channel:"quick"}]',
    durMs: 2 });
e({ time: '2026-11-30 16:38:14.400', port: 9528, bagian: 'LOGIN-SERVER', icon: '📡',
    msg: '430 ret 0 — serverList[1] · history[0]', durMs: 1 });
e({ time: '2026-11-30 16:38:14.500', port: 9528, bagian: 'LOGIN-SERVER', icon: '📡',
    msg: '421 SaveHistory — no ack', durMs: 1 });
e({ time: '2026-11-30 16:38:14.600', port: 9528, bagian: 'LOGIN-SERVER', icon: '📡',
    msg: '5 — websocket upgrade selesai', durMs: 0 });
e({ time: '2026-11-30 16:38:14.700', port: 9528, bagian: 'MAIN-SERVER', icon: '🕹️',
    msg: 'socket ke-2 · serverItem.url · sid <eio-2>', durMs: 1 });
e({ time: '2026-11-30 16:38:14.800', port: 9528, kind: 'WS', method: 'WS',
    bagian: 'MAIN-SERVER', icon: '🕹️', msg: 'websocket upgrade', durMs: 0 });
e({ time: '2026-11-30 16:38:14.900', port: 9528, kind: 'WATCH', method: 'WAIT0',
    bagian: 'MAIN-SERVER', icon: '⏳', msg: '网络已连接，等待验证 · 0 s' });
e({ time: '2026-11-30 16:38:15.000', port: 9528, kind: 'CLIENT', method: 'beat',
    bagian: 'MAIN-SERVER', icon: '💤', msg: '网络已连接，等待验证' });
e({ time: '2026-11-30 16:38:19.900', port: 9528, kind: 'WATCH', method: 'WAIT',
    bagian: 'MAIN-SERVER', icon: '⏳', msg: '网络已连接，等待验证 · 5 s' });
e({ time: '2026-11-30 16:38:24.000', port: 9528, bagian: 'MAIN-SERVER', icon: '🌐',
    msg: 'polling GET — timeout 10 s · 0 data', durMs: 10025 });
e({ time: '2026-11-30 16:38:24.900', port: 9528, kind: 'WATCH', method: 'TARGET',
    bagian: 'MAIN-SERVER', icon: '🎯', msg: 'verify — tidak terjadi' });
e({ time: '2026-11-30 16:38:24.950', port: 4000, kind: 'WATCH', method: 'NOTE',
    bagian: 'SISTEM', icon: '🧠', msg: '4000 · 10 s tanpa verify · clientStartGame tidak berjalan' });
/* contoh B — 🚫 port tidak ada */
e({ time: '2026-11-30 16:39:10.000', port: 9528, kind: 'CLIENT', method: 'xhr',
    bagian: 'MAIN-SERVER', icon: '🚫',
    msg: '5099 — tidak di-bind · port hidup: 4000 · 9527 · 9528 · 5050 · 5051 · 9530' });
/* contoh D — 🛑 pipa log mati */
e({ time: '2026-11-30 16:40:20.000', port: 9528, kind: 'WATCH', method: 'N2',
    bagian: 'MAIN-SERVER', icon: '🛑', msg: 'pipa log mati — 3 s · 4000' });
/* contoh E — error kata asli main.min */
e({ time: '2026-11-30 16:41:10.000', port: 5051, bagian: 'MAIN-SERVER', icon: '🕹️',
    msg: 'TSSocketErrorType.Timeout → showReconnectionLoading' });
e({ time: '2026-11-30 16:41:11.000', port: 5051, kind: 'CLIENT', method: 'console.error',
    bagian: 'MAIN-SERVER', icon: '💥', msg: '登录出错', level: 'ERROR' });
/* baris arsip LAMA (fallback — tanpa bagian/icon/msg) */
e({ time: '2026-11-30 15:00:01.000', port: 4000, kind: 'BOOT', method: 'BOOT',
    path: 'mini-server up; logger port 4000 (pola lama — fallback)' });

const got = textLines(E);

/* ---- GOLDEN — teks persis (HH:MM [ BAGIAN ] icon pesan) ---- */
const G = [];
G.push('16:38 [ SISTEM ] 🧾 setting_BS_Android.bin — loginServer http://127.0.0.1 · loginPort 9528 · loginWebPort 5050');
G.push('16:38 [ SISTEM ] 🐞 com_db_local.bin — {}');
G.push('16:38 [ SISTEM ] 📥 base.version — 110');
G.push('16:38 [ SDK-SERVER ] 🌐 system/init — result true');
G.push('16:38 [ SDK-SERVER ] 🔑 user/ckRegVistor — uid 1795772300555 · authToken');
G.push('16:38 [ LOGIN-SERVER ] 🌐 loginchecknative — code 0 · userid 1795772300555');
G.push('16:38 [ SISTEM ] 🔗 sid <sid> · lang zh-CN · EgretNative');
G.push('16:38 [ SISTEM ] 📜 loadSingleScript egret.min_777039fc.js — 63 ms');
G.push('16:38 [ LOGIN-SERVER ] 📡 socket.io EIO=3 · polling · sid <eio-1>');
G.push('16:38 [ LOGIN-SERVER ] 📡 websocket upgrade');
G.push('16:38 [ LOGIN-SERVER ] 📡 2probe → 3probe');
G.push('16:38 [ LOGIN-SERVER ] 📡 420["handler.process",{type:"User",action:"GetServerList",userId:"1795772300555",channel:"quick"}]');
G.push('16:38 [ LOGIN-SERVER ] 📡 430 ret 0 — serverList[1] · history[0]');
G.push('16:38 [ LOGIN-SERVER ] 📡 421 SaveHistory — no ack');
G.push('16:38 [ LOGIN-SERVER ] 📡 5 — websocket upgrade selesai');
G.push('16:38 [ MAIN-SERVER ] 🕹️ socket ke-2 · serverItem.url · sid <eio-2>');
G.push('16:38 [ MAIN-SERVER ] 🕹️ websocket upgrade');
G.push('16:38 [ MAIN-SERVER ] ⏳ 网络已连接，等待验证 · 0 s');
G.push('16:38 [ MAIN-SERVER ] 💤 网络已连接，等待验证');
G.push('16:38 [ MAIN-SERVER ] ⏳ 网络已连接，等待验证 · 5 s');
G.push('16:38 [ MAIN-SERVER ] 🌐 polling GET — timeout 10 s · 0 data');
G.push('16:38 [ MAIN-SERVER ] 🎯 verify — tidak terjadi');
G.push('16:38 [ SISTEM ] 🧠 4000 · 10 s tanpa verify · clientStartGame tidak berjalan');
G.push('16:39 [ MAIN-SERVER ] 🚫 5099 — tidak di-bind · port hidup: 4000 · 9527 · 9528 · 5050 · 5051 · 9530');
G.push('16:40 [ MAIN-SERVER ] 🛑 pipa log mati — 3 s · 4000');
G.push('16:41 [ MAIN-SERVER ] 🕹️ TSSocketErrorType.Timeout → showReconnectionLoading');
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
console.log('===== FORMATTER v29: ' + G.length + ' golden, ' + got.length + ' render, ' + bad + ' beda =====');
if (bad === 0) { console.log('SAMA TEKS-PER-TEKS'); process.exit(0); }
process.exit(1);
