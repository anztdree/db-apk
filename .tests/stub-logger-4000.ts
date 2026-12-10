/*
  STUB LoggerHandler APK 1.0.0 (port 4000) — untuk uji monitor r10.4.
  Meniru persis rute dex terpasang:
    GET /            → monitor/index.html
    GET /monitor.js  → monitor/monitor.js
    GET /monitor.css → monitor/monitor.css
    GET /logs?mode=all&limit=N&since=SEQ
    GET /stats /health /download (+?latest=1)
  Entri palsu menutup semua jenis baris: HTTP 200 · HTTP 404 · WS open +
  event + ack · [ERR] dgn stack · request LAMBAT · respons KOSONG ·
  enterGame template kosong (5 field) · GetServerList ack serverList.
  HANYA UJI — tidak ikut di-bundle; folder .tests tidak masuk device.
*/
import { readFileSync } from 'fs';
import { join } from 'path';

const MON = '/home/z/db-apk-github/release-mod/server/monitor';
const PORT = 4000;

const file = (n) => readFileSync(join(MON, n), 'utf8');

const T = '2026-12-10T';
let seq = 100;

const E = [];
function e(o) { seq += 1; E.push(Object.assign({ seq: seq, ts: 1765340000000 + seq }, o)); }

/* HTTP biasa — dulu cuma satu baris (akar keluhan klik); kini rincian penuh */
e({ time: T + '08:13:59.100', port: 5050, bagian: 'SISTEM', kind: 'HTTP', method: 'GET',
    path: '/bs/default.res.json?v=0.9.7', status: 200, durMs: 12, reqLen: 0, respLen: 8412,
    icon: '🌐', msg: '' });
/* request LAMBAT → WARN dari fakta ukur */
e({ time: T + '08:14:00.300', port: 5052, bagian: 'LOGIN-SERVER', kind: 'HTTP', method: 'POST',
    path: '/loginchecknative', status: 200, durMs: 5321, reqLen: 214, respLen: 1180,
    icon: '📡', msg: '' });
/* respons 200 KOSONG → WARN */
e({ time: T + '08:14:01.100', port: 5050, bagian: 'SISTEM', kind: 'HTTP', method: 'GET',
    path: '/bs/assets/config/lang.json', status: 200, durMs: 8, reqLen: 0, respLen: 0,
    icon: '🌐', msg: '' });
/* 404 file json → ERROR */
e({ time: T + '08:14:02.000', port: 5050, bagian: 'SISTEM', kind: 'HTTP', method: 'GET',
    path: '/bs/assets/image/zh_cn/btn_start.png', status: 404, durMs: 5, reqLen: 0, respLen: 0,
    icon: '🌐', msg: '' });
/* WS open + event + ack GetServerList — decode kawat r8 */
e({ time: T + '08:14:03.000', port: 5052, bagian: 'LOGIN-SERVER', kind: 'WS',
    icon: '📡', msg: 'WS · send (96 B) 0{"sid":"lvFVbNnLzqkOqJwrXOQPaFz3r0vYQxPI","upgrades":["websocket"],"pingInterval":25000,"pingTimeout":60000} · recv (2 B) 40',
    reqPreview: 'GET /socket.io/?EIO=3&transport=websocket&sid=lvFVbNnLzqkOqJwrXOQPaFz3r0vYQxPI HTTP/1.1', status: 101 });
e({ time: T + '08:14:03.400', port: 5052, bagian: 'LOGIN-SERVER', kind: 'WS', sid: 'lvFVbNnLzqkOqJwrXOQPaFz3r0vYQxPI',
    icon: '🕹', msg: 'WS · send (122 B) 420["handler.process",{"type":"User.GetServerList","args":{"userId":"a1b2c3d4e5f6a7b8c9d0e5f6a7b8c9d0"}}] · recv (617 B) 430[{"type":"User.GetServerList","data":{"ret":0,"serverList":[{"serverId":1,"name":"DragonBall Local","url":"http://127.0.0.1:5050","chat":"http://127.0.0.1:5053","dungeon":"http://127.0.0.1:5054","status":1}],"todayLoginCount":3}}]',
    sub: ['send 122:420["handler.process",{"type":"User.GetServerList","args":{"userId":"a1b2c3d4e5f6a7b8c9d0e5f6a7b8c9d0"}}]',
          'recv 617:430[{"type":"User.GetServerList","data":{"ret":0,"serverList":[{"serverId":1,"name":"DragonBall Local","url":"http://127.0.0.1:5050","chat":"http://127.0.0.1:5053","dungeon":"http://127.0.0.1:5054","status":1}],"todayLoginCount":3}}]'] });
/* enterGame template kosong — ERROR PER FIELD (r9/r10) */
e({ time: T + '08:14:04.200', port: 5052, bagian: 'LOGIN-SERVER', kind: 'WS', sid: 'lvFVbNnLzqkOqJwrXOQPaFz3r0vYQxPI', level: 'ERROR',
    icon: '🕹', msg: 'main.user.enterGame — TEMPLATE KOSONG (5 field salah config):\nerror _id: kosong "" — harusnya uid\nerror _nickName: default "Player" — harusnya nick asli\nerror serverId: 0 — harusnya serverId GetServerList (#1) "DragonBall Local"\nerror heros: kosong {"_heros":{}} — harusnya data hero\nerror backpack: kosong [] — harusnya item backpack\nenterGame bug — empty template · account data not used in enterGame response',
    sub: ['send 98:420["handler.process",{"type":"User.enterGame","args":{"userId":"a1b2c3d4e5f6a7b8c9d0e5f6a7b8c9d0","serverId":1}}]',
          'recv 1758:430[{"type":"User.enterGame","data":{"_id":"","_nickName":"Player","serverId":0,"heros":{"_heros":{}},"backpack":[]}}]',
          'DECODED-XOR: url=http://127.0.0.1:5050\nDECODED-XOR: loginServer=http://127.0.0.1:5052\nDECODED-XOR: loginPort=5052\nDECODED-XOR: update=http://127.0.0.1:5050/bs/update.json'] });
/* [ERR] gaya eruda — konteks + headline + stack penuh */
e({ time: T + '08:14:05.000', port: 5050, bagian: 'SISTEM', kind: 'HTTP', level: 'ERROR',
    icon: '🧠', msg: "[ERR] logger-test | TypeError: Cannot read properties of undefined (reading 'ret')\n    at Handler.process (http://127.0.0.1:5050/bs/js/main.min_777039fc.js:798574:13)\n    at Socket.emit (http://127.0.0.1:5050/bs/js/main.min_777039fc.js:12055:19)",
    error: "TypeError: Cannot read properties of undefined (reading 'ret')" });
/* MAIN socket CHAT */
e({ time: T + '08:14:06.000', port: 5053, bagian: 'CHAT-SERVER', kind: 'WS', sid: 'lvFVbNnLzqkOqJwrXOQPaFz3r0vYQxPI',
    icon: '💬', msg: 'WS · recv (2 B) 40 · send (48 B) 420["chat.process",{"type":"Chat.enter","args":{"channel":"world"}}]' });

const logsJson = (limit, since) => {
  const list = E.filter((x) => x.seq > since).slice(0, limit);
  return JSON.stringify({
    mode: 'all', count: list.length, gap: false,
    droppedGlobal: 0, droppedPort: 0,
    seqOldest: list.length ? list[0].seq : 0,
    seqNewest: list.length ? list[list.length - 1].seq : since,
    disk: { files: 1, bytes: 58123, oldest: 'logs-2026-12-10.json' },
    order: 'kronologis naik (lama → baru)',
    entries: list,
  });
};

Bun.serve({
  port: PORT,
  async fetch(req) {
    const u = new URL(req.url);
    const p = u.pathname;
    const H = (ct) => ({
      'Content-Type': ct + '; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
    });
    if (p === '/' || p === '') return new Response(file('index.html'), { status: 200, headers: H('text/html') });
    if (p === '/monitor.js') return new Response(file('monitor.js'), { status: 200, headers: H('application/javascript') });
    if (p === '/monitor.css') return new Response(file('monitor.css'), { status: 200, headers: H('text/css') });
    if (p === '/logs') {
      const limit = Math.min(parseInt(u.searchParams.get('limit') || '500', 10) || 500, 1000);
      const since = parseInt(u.searchParams.get('since') || '0', 10) || 0;
      return new Response(logsJson(limit, since), { status: 200, headers: H('application/json') });
    }
    if (p === '/stats') return new Response(JSON.stringify({
      listener: { port: 4000, up: true, since: '2026-12-10T08:00:00' },
      perPort: {
        '5050': { entries: 214, dropped: 0 }, '5051': { entries: 12, dropped: 0 },
        '5052': { entries: 38, dropped: 0 }, '5053': { entries: 7, dropped: 0 },
        '5054': { entries: 0, dropped: 0 }, '4000': { entries: 0, dropped: 0 },
      },
      droppedGlobal: 0, bufferCap: 4000, diskArchive: { files: 1, bytes: 58123 },
    }, null, 2), { status: 200, headers: H('application/json') });
    if (p === '/health') return new Response(JSON.stringify({
      bind: { '4000': 'ok', '4001': 'tidak dipakai' },
      extraction: { serverRoot: 'Android/data/com.db.local/server', monitor: '3 file', config: 'ok' },
      disk: { freeMB: 28411, logsDir: 'ok' },
    }, null, 2), { status: 200, headers: H('application/json') });
    if (p === '/download') {
      if (u.searchParams.get('latest')) return new Response('{"archive":"stub"}', { status: 200, headers: H('application/json') });
      return new Response(JSON.stringify({
        dir: 'server/logs', files: [
          { name: 'logs-2026-12-10T08.json', bytes: 58123, entries: 271 },
          { name: 'logs-2026-12-10T07.json', bytes: 41220, entries: 190 },
          { name: 'logs-2026-12-09.json', bytes: 190144, entries: 901 },
        ], total: 3, bytes: 289487,
      }, null, 2), { status: 200, headers: H('application/json') });
    }
    return new Response('{"error":"gunakan / , /stats , /health , /logs , /download"}', { status: 404, headers: H('application/json') });
  },
});
console.log('STUB LoggerHandler 4000 UP — monitor r10.4 dari ' + MON);
