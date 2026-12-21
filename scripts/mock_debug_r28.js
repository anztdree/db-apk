#!/usr/bin/env node
/* mock_debug_r28.js — server mock uji panel debug r28 (gaya Eruda) di browser.
   Menyajikan panel.html ASLI dari REBULD-apk + endpoint /console /status /config
   dengan log CONTOH NYATA (baris enterGame r28 asli dari test run). */
'use strict';
const HTTP = require('http');
const FS = require('fs');
const P = require('path');
const PANEL = FS.readFileSync('/home/z/my-project/REBULD-apk/server/sistem/debug/panel.html', 'utf8');
const LINES = [
  '[20:41:02] 🚀 [boot]\n╔═ ENGINE v4.9.4-20261221 · node v24 · boot 0.8s\n╚═ port 9000-9004 siap',
  '[20:41:03] 🎫 [login-server]\n🔌 verifikasi klien OK (XXTEA "verification")',
  '[20:41:05] 🐞 [main-server]\n📡 rpc loginGame · user=902997420651 → ret 0 · 12ms',
  '[20:41:06] 🐞 [main-server]\n📡 rpc SaveHistory · user=902997420651 → ret 0 · 3ms',
  '[20:41:07] 🐞 [main-server]\n📤 enterGame user=902997420651 · 12.4KB · 80 field (produksi 79+1 lokal) · kontrak=79/79 · bentuk=OK semua · nilai-baru=OK (produksi verbatim) · urutan=OK · hero=[1205 lvl3] · task=[6001→10102] · lvl=1 · zeni=10000 · permata=1000 · formasi=0 slot · lesson=10101 · AKUN BARU (bentuk produksi 1:1)',
  '[20:41:08] 🐞 [main-server]\n📡 rpc enterGame · user=902997420651 → ret 0 · 28ms',
  '[20:41:09] 🐞 [dungeon-server]\n🌐 GET /bs/team/todayMaps → 200 · 2ms',
  '[20:42:11] 🐞 [main-server]\n⚠️ [WARN] hangup gain: state pemain 777 di luar jendela (dilewati)',
  '[20:43:16] 🐞 [client-java]\n🚨 [ERROR] client js-error: TypeError: Cannot read property _curLess of undefined\n    at LessonView.update (main.min.js:1:482911)\n    at e.invoke (egret.min.js:1:120344)\nclient js-error (full): {"type":"TypeError","stack":"..."}',
  '[20:44:02] 🐞 [main-server]\n📡 rpc setTeam · user=902997420651 → ret 0 · 5ms'
];
HTTP.createServer(function (req, res) {
  const u = new URL(req.url, 'http://x');
  function json(o) { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); }
  if (u.pathname === '/') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(PANEL); return; }
  if (u.pathname === '/console') {
    let q = (u.searchParams.get('q') || '').toLowerCase();
    let lines = LINES.filter(l => !q || l.toLowerCase().includes(q));
    if (u.searchParams.get('fmt') === 'pretty') { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end(lines.join('\n')); return; }
    json({ lines: lines });
    return;
  }
  if (u.pathname === '/status') {
    json({ version: 'v4.9.4-20261221 · r28', uptimeSec: 3847, memMB: 61, node: 'v24', pid: 1337,
      ports: [':9000', ':9001', ':9002', ':9003', ':4000'], alive: {},
      errorCount: 1, warnCount: 1, stats: { http: 128, httpErr: 0, clientErr: 1 },
      lastError: '[20:43:16] client js-error: TypeError: Cannot read property _curLess of undefined\n    at LessonView.update (main.min.js:1:482911)' });
    return;
  }
  if (u.pathname === '/config') {
    if (req.method === 'POST') { let b = ''; req.on('data', c => b += c); req.on('end', () => json({ ok: true })); return; }
    json({ config: { port: { engine: 9000, login: 9001, main: 9002, chat: 9003, dungeon: 9004 }, 'dungeon-server': { port: 9004 } } });
    return;
  }
  if (u.pathname === '/restart') { json({ ok: true }); return; }
  res.writeHead(404); res.end();
}).listen(4100, () => console.log('mock debug :4100'));
