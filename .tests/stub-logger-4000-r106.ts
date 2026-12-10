/*
  STUB LoggerHandler APK 1.0.0 (port 4000) — uji monitor r10.6.
  Fixture = PERSIS paste owner 2026-12-10 (kasus "teks sampah status,
  reqLen respLen dan lainnya"): EXIT CRASH/SIGNALED · 404 bs/* dgn
  headers · WS LoginAnnounce no-ack · WS enterGame template kosong.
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

/* 1. EXITINFO — sesi sebelumnya CRASH */
e({ time: T + '16:16:41.767', port: 4000, bagian: 'SISTEM', kind: 'EXIT',
    method: 'EXITINFO', path: 'previous session ended: reason=CRASH time=2026-12-10 10:54:35.335',
    status: 0, durMs: 0, reqLen: 0, respLen: 0,
    msg: 'previous session ended: reason=CRASH time=2026-12-10 10:54:35.335',
    extra: 'desc=crash abnormal=true', error: 'abnormal exit: CRASH' });
/* 2. EXITINFO — sesi sebelumnya SIGNALED */
e({ time: T + '16:16:41.770', port: 4000, bagian: 'SISTEM', kind: 'EXIT',
    method: 'EXITINFO', path: 'previous session ended: reason=SIGNALED time=2026-12-09 16:34:09.370',
    status: 0, durMs: 0, reqLen: 0, respLen: 0,
    msg: 'previous session ended: reason=SIGNALED time=2026-12-09 16:34:09.370',
    extra: 'desc= abnormal=true', error: 'abnormal exit: SIGNALED' });

/* 3-4. HTTP 404 bs/* — headers penuh (teks sampah di rincian r10.5) */
e({ time: T + '16:16:54.248', port: 5050, bagian: 'SISTEM', kind: 'HTTP', method: 'GET',
    path: 'http://127.0.0.1:5050/bs/denglujiemianxuanzhejiemiannew21_png',
    status: 404, durMs: 1, reqLen: 0, respLen: 55, headers: UA,
    msg: '404 denglujiemianxuanzhejiemiannew21_png',
    respPreview: '404 not found: /bs/denglujiemianxuanzhejiemiannew21_png',
    error: '404 MISSING: /bs/denglujiemianxuanzhejiemiannew21_png — not under server/ and not in the APK (assets)' });
e({ time: T + '16:16:54.260', port: 5050, bagian: 'SISTEM', kind: 'HTTP', method: 'GET',
    path: 'http://127.0.0.1:5050/bs/Instagram_png',
    status: 404, durMs: 1, reqLen: 0, respLen: 32, headers: UA,
    msg: '404 Instagram_png',
    respPreview: '404 not found: /bs/Instagram_png',
    error: '404 MISSING: /bs/Instagram_png — not under server/ and not in the APK (assets)' });

/* 5. WS LoginAnnounce — EVENT (no ack) */
const LA_FRAME = '422["handler.process",{"type":"User","action":"LoginAnnounce"}]';
e({ time: T + '16:16:55.841', port: 5051, bagian: 'LOGIN-SERVER', kind: 'WS',
    method: 'WS', path: 'http://127.0.0.1:5051/socket.io/?EIO=3&transport=websocket&sid=FhpyS1jWN230upgFU2TX',
    status: 200, durMs: 0, reqLen: 63, respLen: 0,
    msg: 'WS · send (63 B) ' + LA_FRAME,
    extra: 'EVENT (no ack): ' + LA_FRAME + ' | login-server: LoginAnnounce.json empty {} — no reply',
    error: 'login-server: LoginAnnounce.json = {} · empty announce file · no reply' });

/* 6. WS enterGame — template kosong PERSIS paste owner (data JSON penuh) */
const INNER = {"user":{"_id":"","_pwd":"","_nickName":"Player","_headImage":"","_lastLoginTime":0,"_createTime":0,"_bulletinVersions":"","_oriServerId":0},"hangup":{"_curLess":0,"_maxPassLesson":0,"_haveGotChapterReward":[],"_maxPassChapter":0,"_clickGlobalWarBuffTag":0,"_buyFund":0,"_haveGotFundReward":[]},"summon":{"_energy":0,"_wishList":[],"_wishVersion":0,"_canCommonFreeTime":0,"_canSuperFreeTime":0,"_summonTimes":{}},"totalProps":{"_items":{}},"backpackLevel":0,"currency":0,"superSkill":[],"heros":{"_heros":{}},"scheduleInfo":{},"curMainTask":{},"backpack":[],"sign":[],"signIn":[],"equip":[],"counterpart":[],"teamTechnology":[],"teamTraining":[],"team":[],"mainTask":[],"giftInfo":{"_fristRecharge":0,"_haveGotVipRewrd":[],"_buyVipGiftCount":0,"_onlineGift":[],"_gotBSAddToHomeReward":[],"_clickHonghuUrlTime":0},"clickSystem":{"_clickSys":[]},"channelSpecial":{},"userDownloadReward":{"_isClick":0,"_haveGotDlReward":[],"_isBind":0,"_haveGotBindReward":[]},"YouTuberRecruit":{"_hidden":0},"lastTeam":{"_lastTeamInfo":{}},"ballWarInfo":{"topMsg":"","point":0,"signed":0,"fieldId":0},"serverId":0,"myTeamServerSocketUrl":"","guildName":"","serverVersion":"","serverOpenDate":"","enableShowQQ":0,"showQQ":"","showQQVip":"","showQQImg1":"","showQQImg2":"","showQQUrl":"","globalWarBuffTag":0,"globalWarLastRank":0,"globalWarBuffEndTime":0,"karinStartTime":0,"karinEndTime":0,"heroImageVersion":0,"superImageVersion":0,"teamDungeonOpenTime":0,"timeTrialNextOpenTime":0,"guildActivePoints":0};
const SEND = '421["handler.process",{"type":"user","action":"enterGame","loginToken":"c84f5d1111111111111111111111ea01","userId":"1796807686620","serverId":1,"version":"1.0","language":"en","gameVersion":"202109150935"}]';
const ACK  = '431[' + JSON.stringify({ ret: 0, data: JSON.stringify(INNER), serverTime: 1796894215160, server0Time: 0 }) + ']';
e({ time: T + '16:16:55.160', port: 5052, bagian: 'MAIN-SERVER', kind: 'WS',
    method: 'WS', path: 'http://127.0.0.1:5052/socket.io/?EIO=3&transport=websocket&sid=c7EGZg7Ug6cmsbMimA5H',
    status: 200, durMs: 0, reqLen: 206, respLen: 1758,
    msg: 'WS · send (' + SEND.length + ' B) ' + SEND + ' · recv (' + ACK.length + ' B) ' + ACK });

/* 7. WS open GetServerList — korelasi serverId (decode r8) */
e({ time: T + '16:16:54.900', port: 5052, bagian: 'LOGIN-SERVER', kind: 'WS',
    icon: '📡', sid: 'c7EGZg7Ug6cmsbMimA5H',
    msg: 'WS · recv (96 B) 0{"sid":"c7EGZg7Ug6cmsbMimA5H","upgrades":["websocket"],"pingInterval":25000,"pingTimeout":60000} · recv (2 B) 40' });
e({ time: T + '16:16:54.950', port: 5052, bagian: 'LOGIN-SERVER', kind: 'WS',
    icon: '📡', sid: 'c7EGZg7Ug6cmsbMimA5H',
    msg: 'WS · send (116 B) 420["handler.process",{"type":"User","action":"GetServerList","args":{"userId":"1796807686620"}}] · recv (204 B) 430[{"ret":0,"serverList":[{"serverId":1,"name":"DragonBall Local","url":"http://127.0.0.1:5050","chat":"http://127.0.0.1:5053","dungeon":"http://127.0.0.1:5054","status":1}],"todayLoginCount":3}]' });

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
      listener: { port: 4000, up: true, since: '2026-12-10T16:00:00' },
      perPort: {
        '5050': { entries: 214, dropped: 0 }, '5051': { entries: 12, dropped: 0 },
        '5052': { entries: 38, dropped: 0 }, '5053': { entries: 7, dropped: 0 },
        '5054': { entries: 0, dropped: 0 }, '4000': { entries: 2, dropped: 0 },
      },
      droppedGlobal: 0, bufferCap: 4000, diskArchive: { files: 1, bytes: 58123 },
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
console.log('STUB r10.6 UP di :' + PORT);
