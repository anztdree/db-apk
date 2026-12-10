/*
  STUB LoggerHandler APK 1.0.0 (port 4000) — uji monitor r10.7.
  Fixture = PERSIS paste owner 2026-12-10 18:21 (kasus "itu error masih
  gk mau di analisis????"): EXITINFO CRASH · client.* · 404 bs/* ×5 ·
  polling GetServerList/SaveHistory TANPA sub (uji fallback preview →
  fakta sesi GSVSID) · LoginAnnounce no-ack (uji dedupe rincian) ·
  polling noop '1:6' · verify challenge · enterGame template kosong
  1758 B (uji baris 'GetServerList had serverId=1') + WARN LAMBAT +
  [ERR] console + CFGW corrupted (uji fallback generik).
  HANYA UJI — folder .tests tidak masuk device.
*/
import { readFileSync } from 'fs';
import { join } from 'path';

const MON = '/home/z/db-apk-github/release-mod/server/monitor';
const PORT = 4000;

const file = (n) => readFileSync(join(MON, n), 'utf8');

const T = '2026-12-10T';
let seq = 0;
const E = [];
function e(o) { seq += 1; E.push(Object.assign({ seq: seq }, o)); }

const UA = 'host=127.0.0.1:5050; accept-encoding=deflate, gzip; accept=*/*; user-agent=Mozilla/5.0 (Linux; Android 12; itel S665L Build/SP1A.210812.016) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/61.0.2883.95 Mobile Safari/537.36 EgretNative';

const SID1 = 'BybsjOZ5EJ1jrDk9pLP9';   // login-server polling/WS
const SID2 = 'oYVNdfwz9152yWKY41Qp';   // main-server polling/WS

/* body transport len-prefixed (EIO=3) — pembangun fixture */
const LP = (body) => body.length + ':' + body;

/* 1. EXITINFO — sesi sebelumnya CRASH (paste owner persis) */
e({ time: T + '18:21:10.166', port: 4000, bagian: 'SISTEM', kind: 'EXIT',
    method: 'EXITINFO', path: 'previous session ended: reason=CRASH time=2026-12-10 10:54:35.335',
    status: 0, durMs: 0, reqLen: 0, respLen: 0,
    msg: 'previous session ended: reason=CRASH time=2026-12-10 10:54:35.335',
    extra: 'desc=crash abnormal=true', error: 'abnormal exit: CRASH' });

/* 2-3. client.* — sesi WebView (INFO) */
e({ time: T + '18:21:17.615', port: 5050, bagian: 'SISTEM', kind: 'CLIENT',
    method: 'meta', status: 0, durMs: 0,
    msg: 'sid <sid>', sub: ['sid=' + SID1] });
e({ time: T + '18:21:17.616', port: 5050, bagian: 'SISTEM', kind: 'CLIENT',
    method: 'ei', status: 0, durMs: 0,
    msg: 'console wrap: log ok · info ok · warn ok · error ok · debug ok — window.console replaced with a new object (original functions saved)' });
e({ time: T + '18:21:17.616', port: 5050, bagian: 'SISTEM', kind: 'CLIENT',
    method: 'console.log', status: 0, durMs: 0, msg: 'onHtmlLoaded' });
e({ time: T + '18:21:17.617', port: 5050, bagian: 'SISTEM', kind: 'CLIENT',
    method: 'lifecycle', status: 0, durMs: 0, msg: 'lifecycle DOMContentLoaded' });
e({ time: T + '18:21:17.619', port: 5050, bagian: 'SISTEM', kind: 'CLIENT',
    method: 'script', status: 0, durMs: 0,
    msg: 'loadSingleScript egret.min_d9413192.js — done 99 ms · 100 ms' });
e({ time: T + '18:21:17.619', port: 5050, bagian: 'SISTEM', kind: 'CLIENT',
    method: 'ei', status: 0, durMs: 0, msg: 'ExternalInterface hook installed (egret present)' });

/* 4-8. HTTP 404 bs/* — PERSIS paste owner (error + response) */
const MISS = (n) => ({
  time: T + '18:21:21.' + (899 + 0), port: 5050, bagian: 'SISTEM', kind: 'HTTP',
  method: 'GET', path: 'http://127.0.0.1:5050/bs/' + n,
  status: 404, durMs: 1, reqLen: 0, respLen: 55, headers: UA,
  msg: '404 ' + n,
  respPreview: '404 not found: /bs/' + n,
  error: '404 MISSING: /bs/' + n + ' — not under server/ and not in the APK (assets)' });
e(MISS('denglujiemianxuanzhejiemiannew21_png'));
e(MISS('Instagram_png'));
e(MISS('Telegram_png'));
e(MISS('Discord_png'));
e(MISS('Logo18+Full_png'));

/* 9. login.socket polling GET open — TANPA sub (uji fallback preview) */
const OPEN1 = '0{"sid":"' + SID1 + '","upgrades":["websocket"],"pingInterval":25000,"pingTimeout":5000}';
e({ time: T + '18:21:21.950', port: 5051, bagian: 'LOGIN-SERVER', kind: 'HTTP', method: 'GET',
    path: 'http://127.0.0.1:5051/socket.io/?EIO=3&transport=polling&t=Q9VhxiK',
    status: 200, durMs: 1, reqLen: 0, respLen: OPEN1.length + 4, headers: UA,
    respPreview: LP(OPEN1) + '2:40' });

/* 10. login.socket POST GetServerList — TANPA sub; extra = teks ACK logger */
const GSVSEND = '420["handler.process",{"type":"User","action":"GetServerList","userId":"1796807686620","subChannel":"","channel":"quick"}]';
const GSVLIST = { serverList: [{
  serverId: '1', url: 'http://127.0.0.1:5052', 'new': true, hot: false,
  name: 'DragonBall Local', online: true, openDate: '2026-11-26T00:00:00.000Z',
  offlineReason: '', merge: false, mergeTo: '', chaturl: 'http://127.0.0.1:5053',
  dungeonurl: 'http://127.0.0.1:5054', worldRoomId: '', guildRoomId: '',
  teamChatRoomId: '', teamDungeonChatRoom: '' }], history: [] };
const GSVACK = '430[' + JSON.stringify({ ret: 0, data: JSON.stringify(GSVLIST) }) + ']';
e({ time: T + '18:21:22.007', port: 5051, bagian: 'LOGIN-SERVER', kind: 'HTTP', method: 'POST',
    path: 'http://127.0.0.1:5051/socket.io/?EIO=3&transport=polling&t=Q9VhxjJ&sid=' + SID1,
    status: 200, durMs: 2, reqLen: GSVSEND.length, respLen: 2, headers: UA,
    reqPreview: LP(GSVSEND), respPreview: 'ok',
    extra: 'ACK 430 — GetServerList (file GetServerList.json re-read) | frame: 430[{"ret":0,"data":"{\\"serverList\\":[…]}"}] ACK sent: polling queue' });

/* 11. login.socket GET ack GetServerList — TANPA sub (uji GSVSID) */
e({ time: T + '18:21:22.010', port: 5051, bagian: 'LOGIN-SERVER', kind: 'HTTP', method: 'GET',
    path: 'http://127.0.0.1:5051/socket.io/?EIO=3&transport=polling&t=Q9VhxjL&sid=' + SID1,
    status: 200, durMs: 1, reqLen: 0, respLen: GSVACK.length, headers: UA,
    respPreview: LP(GSVACK) });

/* 12-13. SaveHistory POST + GET ack (polling, tanpa sub) */
const SHSEND = '421["handler.process",{"type":"User","action":"SaveHistory","accountToken":"1796807686620","channelCode":"quick","serverId":"1","securityCode":"c84f5d1111111111111111111111ea01","subChannel":"","version":"1.0"}]';
const SHACK = '431[' + JSON.stringify({ ret: 0, data: JSON.stringify({ todayLoginCount: 1 }) }) + ']';
e({ time: T + '18:21:22.303', port: 5051, bagian: 'LOGIN-SERVER', kind: 'HTTP', method: 'POST',
    path: 'http://127.0.0.1:5051/socket.io/?EIO=3&transport=polling&t=Q9Vhxnx&sid=' + SID1,
    status: 200, durMs: 1, reqLen: SHSEND.length, respLen: 2, headers: UA,
    reqPreview: LP(SHSEND), respPreview: 'ok' });
e({ time: T + '18:21:22.306', port: 5051, bagian: 'LOGIN-SERVER', kind: 'HTTP', method: 'GET',
    path: 'http://127.0.0.1:5051/socket.io/?EIO=3&transport=polling&t=Q9Vhxny&sid=' + SID1,
    status: 200, durMs: 0, reqLen: 0, respLen: SHACK.length, headers: UA,
    respPreview: LP(SHACK) });

/* 14. login.socket upgrade complete (noop 6 di extra) */
e({ time: T + '18:21:22.521', port: 5051, bagian: 'LOGIN-SERVER', kind: 'WS', method: 'WS',
    path: 'http://127.0.0.1:5051/socket.io/?EIO=3&transport=websocket&sid=' + SID1,
    status: 200, durMs: 0, reqLen: 1, respLen: 0,
    msg: 'WS · send (1 B) 5 — websocket upgrade complete',
    extra: 'upgrade complete — 0 queued moved to WS + noop 6 sid=' + SID1 });

/* 15. main.socket polling GET open — TANPA sub */
const OPEN2 = '0{"sid":"' + SID2 + '","upgrades":["websocket"],"pingInterval":25000,"pingTimeout":60000}';
e({ time: T + '18:21:22.525', port: 5052, bagian: 'MAIN-SERVER', kind: 'HTTP', method: 'GET',
    path: 'http://127.0.0.1:5052/socket.io/?EIO=3&transport=polling&t=Q9VhxrM',
    status: 200, durMs: 1, reqLen: 0, respLen: OPEN2.length + 4, headers: UA,
    respPreview: LP(OPEN2) + '2:40',
    extra: 'open sid=' + SID2 + ' — other live sessions: 1 → sid=' + SID1 + ' (age 0s, received 4 packets (events: GetServerList,SaveHistory), sent 3, ws upgrade done)' });

/* 16. login.socket WS LoginAnnounce — EVENT (no ack) PERSIS paste owner */
const LA_FRAME = '422["handler.process",{"type":"User","action":"LoginAnnounce"}]';
e({ time: T + '18:21:22.526', port: 5051, bagian: 'LOGIN-SERVER', kind: 'WS',
    method: 'WS', path: 'http://127.0.0.1:5051/socket.io/?EIO=3&transport=websocket&sid=' + SID1,
    status: 200, durMs: 0, reqLen: 63, respLen: 0,
    msg: 'WS · send (63 B) ' + LA_FRAME,
    extra: 'EVENT (no ack): ' + LA_FRAME + ' | login-server: LoginAnnounce.json empty {} — no reply',
    error: 'login-server: LoginAnnounce.json = {} · empty announce file · no reply' });

/* 17. main.socket ws upgrade */
e({ time: T + '18:21:22.561', port: 5052, bagian: 'MAIN-SERVER', kind: 'WS', method: 'WS',
    path: 'http://127.0.0.1:5052/socket.io/?EIO=3&transport=websocket&sid=' + SID2,
    status: 200, durMs: 0, reqLen: 0, respLen: 0, msg: 'WS websocket upgrade' });

/* 18. main.socket probe ping/pong (WS) */
e({ time: T + '18:21:22.568', port: 5052, bagian: 'MAIN-SERVER', kind: 'WS', method: 'WS',
    path: 'http://127.0.0.1:5052/socket.io/?EIO=3&transport=websocket&sid=' + SID2,
    status: 200, durMs: 0, reqLen: 6, respLen: 6,
    msg: 'WS · send (6 B) 2probe · recv (6 B) 3probe' });

/* 19. main.socket polling GET hold — noop '1:6' (uji frame noop r10.7) */
e({ time: T + '18:21:22.571', port: 5052, bagian: 'MAIN-SERVER', kind: 'HTTP', method: 'GET',
    path: 'http://127.0.0.1:5052/socket.io/?EIO=3&transport=polling&t=Q9Vhxry&sid=' + SID2,
    status: 200, durMs: 12, reqLen: 0, respLen: 3, headers: UA,
    respPreview: '1:6',
    extra: 'hold 11 ms without data → noop 6 — session <eio-2>: age 0s, received 1 packets (probe only — zero events from client), sent 0, ws upgrade not (' + "'5' never received)" });

/* 20. main.socket upgrade complete */
e({ time: T + '18:21:22.605', port: 5052, bagian: 'MAIN-SERVER', kind: 'WS', method: 'WS',
    path: 'http://127.0.0.1:5052/socket.io/?EIO=3&transport=websocket&sid=' + SID2,
    status: 200, durMs: 0, reqLen: 1, respLen: 0,
    msg: 'WS · send (1 B) 5 — websocket upgrade complete',
    extra: 'upgrade complete — 0 queued moved to WS + noop 6 sid=' + SID2 });

/* 21. main.verify recv challenge (WS) */
e({ time: T + '18:21:22.806', port: 5052, bagian: 'MAIN-SERVER', kind: 'WS', method: 'WS',
    path: 'http://127.0.0.1:5052/socket.io/?EIO=3&transport=websocket&sid=' + SID2,
    status: 200, durMs: 0, reqLen: 0, respLen: 51,
    msg: 'WS · recv (51 B) 42["verify","d0844083-bc41-4e5a-b098-18d414f758ed"]',
    extra: 'verify challenge sid=' + SID2 + ' sent: ws direct' });

/* 22. main.verify send + ack (WS) */
e({ time: T + '18:21:22.823', port: 5052, bagian: 'MAIN-SERVER', kind: 'WS', method: 'WS',
    path: 'http://127.0.0.1:5052/socket.io/?EIO=3&transport=websocket&sid=' + SID2,
    status: 200, durMs: 0, reqLen: 64, respLen: 14,
    msg: 'WS · send (64 B) 420["verify","3E8I0MWPDXfsin36k/mGKe5cp5NBx4GvZ1BF6q5bvNrPaV6U"] · recv (14 B) 430[{"ret":0}]',
    extra: 'verify answer ok → ACK 430 [{"ret":0}] sent: ws direct' });

/* 23. enterGame — template kosong PERSIS paste owner (data JSON penuh) */
const INNER = {"user":{"_id":"","_pwd":"","_nickName":"Player","_headImage":"","_lastLoginTime":0,"_createTime":0,"_bulletinVersions":"","_oriServerId":0},"hangup":{"_curLess":0,"_maxPassLesson":0,"_haveGotChapterReward":[],"_maxPassChapter":0,"_clickGlobalWarBuffTag":0,"_buyFund":0,"_haveGotFundReward":[]},"summon":{"_energy":0,"_wishList":[],"_wishVersion":0,"_canCommonFreeTime":0,"_canSuperFreeTime":0,"_summonTimes":{}},"totalProps":{"_items":{}},"backpackLevel":0,"currency":0,"superSkill":[],"heros":{"_heros":{}},"scheduleInfo":{},"curMainTask":{},"backpack":[],"sign":[],"signIn":[],"equip":[],"counterpart":[],"teamTechnology":[],"teamTraining":[],"team":[],"mainTask":[],"giftInfo":{"_fristRecharge":0,"_haveGotVipRewrd":[],"_buyVipGiftCount":0,"_onlineGift":[],"_gotBSAddToHomeReward":[],"_clickHonghuUrlTime":0},"clickSystem":{"_clickSys":[]},"channelSpecial":{},"userDownloadReward":{"_isClick":0,"_haveGotDlReward":[],"_isBind":0,"_haveGotBindReward":[]},"YouTuberRecruit":{"_hidden":0},"lastTeam":{"_lastTeamInfo":{}},"ballWarInfo":{"topMsg":"","point":0,"signed":0,"fieldId":0},"serverId":0,"myTeamServerSocketUrl":"","guildName":"","serverVersion":"","serverOpenDate":"","enableShowQQ":0,"showQQ":"","showQQVip":"","showQQImg1":"","showQQImg2":"","showQQUrl":"","globalWarBuffTag":0,"globalWarLastRank":0,"globalWarBuffEndTime":0,"karinStartTime":0,"karinEndTime":0,"heroImageVersion":0,"superImageVersion":0,"teamDungeonOpenTime":0,"timeTrialNextOpenTime":0,"guildActivePoints":0};
const SEND = '421["handler.process",{"type":"user","action":"enterGame","loginToken":"c84f5d1111111111111111111111ea01","userId":"1796807686620","serverId":1,"version":"1.0","language":"en","gameVersion":"202109150935"}]';
const ACK  = '431[' + JSON.stringify({ ret: 0, data: JSON.stringify(INNER), serverTime: 1796901682877, server0Time: 0 }) + ']';
e({ time: T + '18:21:22.878', port: 5052, bagian: 'MAIN-SERVER', kind: 'WS',
    method: 'WS', path: 'http://127.0.0.1:5052/socket.io/?EIO=3&transport=websocket&sid=' + SID2,
    status: 200, durMs: 0, reqLen: 206, respLen: 1758,
    msg: 'WS · send (' + SEND.length + ' B) ' + SEND + ' · recv (' + ACK.length + ' B) ' + ACK });

/* 24. WARN LAMBAT — request ≥ 5 s (uji analisis WARN) */
e({ time: T + '18:21:30.101', port: 5050, bagian: 'SISTEM', kind: 'HTTP', method: 'GET',
    path: 'http://127.0.0.1:5050/bs/resource/properties/setting_BS_Android.bin',
    status: 200, durMs: 5321, reqLen: 0, respLen: 1234, headers: UA,
    respPreview: '(binary 1234 B)' });

/* 25. [ERR] console client dgn stack (uji analisis headline) */
e({ time: T + '18:21:31.500', port: 5050, bagian: 'SISTEM', kind: 'CLIENT', level: 'ERROR',
    method: 'error', status: 0, durMs: 0,
    msg: '[ERR] TypeError: Cannot read property "data" of null',
    stack: 'at GameMediator.update (http://127.0.0.1:5050/bs/js/main.min_777039fc.js:798574:13)\nat egret.Event.emit (egret.min_d9413192.js:1234:56)' });

/* 26. ERROR generik CFGW (uji fallback generik menyebut pemicu) */
e({ time: T + '18:21:32.700', port: 5051, bagian: 'SDK-SERVER', kind: 'SYS', level: 'ERROR',
    method: 'CFG', path: 'sdk-config read', status: 0, durMs: 0,
    msg: 'SDK-CONFIG corrupted — cannot parse setting sdk_config.json' });

const logsJson = (limit, since) => {
  const list = E.filter((x) => x.seq > since).slice(0, limit);
  return JSON.stringify({
    mode: 'all', count: list.length, gap: false,
    droppedGlobal: 0, droppedPort: 0,
    seqOldest: list.length ? list[0].seq : 0,
    seqNewest: list.length ? list[list.length - 1].seq : since,
    disk: { files: 1, bytes: 73411, oldest: 'logs-2026-12-10.json' },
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
      listener: { port: 4000, up: true, since: '2026-12-10T18:00:00' },
      perPort: {
        '5050': { entries: 214, dropped: 0 }, '5051': { entries: 12, dropped: 0 },
        '5052': { entries: 38, dropped: 0 }, '5053': { entries: 7, dropped: 0 },
        '5054': { entries: 0, dropped: 0 }, '4000': { entries: 2, dropped: 0 },
      },
      droppedGlobal: 0, bufferCap: 4000, diskArchive: { files: 1, bytes: 73411 },
    }, null, 2), { status: 200, headers: H('application/json') });
    if (p === '/health') return new Response(JSON.stringify({
      bind: { '4000': 'ok', '4001': 'tidak dipakai' },
      extraction: { serverRoot: 'Android/data/com.db.local/server', monitor: '3 file', config: 'ok' },
      disk: { freeMB: 28411, logsDir: 'ok' },
    }, null, 2), { status: 200, headers: H('application/json') });
    if (p === '/download') return new Response(JSON.stringify({ dir: 'server/logs', files: [], total: 0 }, null, 2), { status: 200, headers: H('application/json') });
    return new Response('{"error":"stub"}', { status: 404, headers: H('application/json') });
  },
});
console.log('STUB r10.7 UP di :' + PORT);
