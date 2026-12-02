/* Verifikasi E2E CAPTURE v4 — JEMBATAN GAME + LOG_CLEAN OFF (v33).
 * Arahan owner (log device v30, 2 Des 2026):
 *   "nah lo jelas jelas yaaa disini visual game ada error tapi log sampah
 *    anda jelasss Goblok gak cetak log error"
 * Dua luka yang diuji di browser sungguhan (Playwright):
 *  1. LOG_CLEAN OFF — index-native.html produksi menulis
 *     window["Log_Clean"] = true (MEMATIKAN Logger.showInfoLog/serverDebugLog
 *     di main.min_777039fc.js — "server disconnect reason"/"socket error"/
 *     "跳转" tidak pernah sampai console). v33 membalik flag SAAT PENYAJIAN:
 *     halaman yang disajikan HARUS berisi Log_Clean"] = false + baris
 *     SISTEM 🐞 "Log_Clean=false — logger game diaktifkan" di log.
 *  2. JEMBATAN — runtime native tidak menembakkan window.onerror untuk
 *     exception di callback socket.io. v33 membungkus sendToServer/
 *     connectToServer/listenNotify + rantai enterGame (TSUIController/
 *     UserDataParser/OverScene). Diuji dengan kelas tiruan persis struktur
 *     main.min_777039fc.js: ACK enterGame diproses → loginSuccessCallBack
 *     THROW (baca null.chapterLoading — bentuk nyata OverSceneViewData)
 *     → baris 💥 jserror "ACK callback user/enterGame — …" DENGAN STACK
 *     WAJIB ada + baris 🧠 trace '→ user/enterGame · N B' dan
 *     '← ACK user/enterGame ret=0'.
 * Jaring pengaman: exception ACK tanpa baris jserror = FAIL — error harus
 * selalu TERLIHAT (bukan lagi log sampah tanpa error). */
const { chromium } = require('/home/z/node_modules/playwright');
const http = require('http');
const fs = require('fs');

function getJSON(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let d = '';
      res.on('data', (c) => { d += c; });
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
    }).on('error', reject);
  });
}
function getText(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let d = '';
      res.on('data', (c) => { d += c; });
      res.on('end', () => resolve(d));
    }).on('error', reject);
  });
}
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 500, height: 800 } });
  let pass = 0, fail = 0;
  const check = (name, cond, info) => {
    if (cond) { pass++; console.log('PASS ' + name); }
    else { fail++; console.log('FAIL ' + name + (info ? '  | ' + String(info).slice(0, 240) : '')); }
  };
  const mineRows = async () => {
    const rows = await getJSON('http://127.0.0.1:4000/logs?mode=port&port=9528&limit=1500');
    const cl = (rows.entries || []).filter((e) => e.kind === 'CLIENT');
    return cl.filter((e) => (e.extra || '') === 'sid=' + sid);
  };
  const waitRow = async (pred, timeoutMs, label) => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeoutMs) {
      const mine = await mineRows();
      const hit = mine.filter(pred);
      if (hit.length) return hit;
      await sleep(800);
    }
    console.log('  (timeout ' + label + ')');
    return [];
  };
  const waitSys = async (pred, timeoutMs, label) => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeoutMs) {
      const rows = await getJSON('http://127.0.0.1:4000/logs?mode=port&port=9528&limit=300');
      const hit = (rows.entries || []).filter(pred);
      if (hit.length) return hit;
      await sleep(800);
    }
    console.log('  (timeout ' + label + ')');
    return [];
  };

  console.log('step: buka halaman uji (kelas game tiruan + Log_Clean=true)...');
  await page.goto('http://127.0.0.1:9528/bs/index-native.html?uji=e2e-v33',
    { waitUntil: 'load', timeout: 30000 });
  const capOn = await page.evaluate(() => window.__dbClientCapture === true);
  check('e2e33-capture-terpasang', capOn, 'window.__dbClientCapture');
  const sid = await page.evaluate(() => sessionStorage.getItem('__dbSid') || '(kosong)');
  check('e2e33-sid-dibuat', /^s-/.test(sid), sid);

  // ---- 1) LOG_CLEAN OFF — halaman yang DITERIMA client harus berisi false ----
  const served = await getText('http://127.0.0.1:9528/bs/index-native.html?uji=e2e-v33-cek');
  check('e2e33-logclean-flip-di-halaman', served.indexOf('Log_Clean"] = false') >= 0
    && served.indexOf('Log_Clean"] = true') < 0, 'flag produksi masih true di halaman tersaji');
  check('e2e33-capture-terinjeksi-di-halaman', served.indexOf('__dbClientCapture') >= 0
    && served.indexOf('jembatan game terpasang') >= 0, 'script capture/jembatan tidak di-injeksi');
  const lcRow = await waitSys((e) => (e.msg || '').indexOf('Log_Clean=false') >= 0
    && (e.msg || '').indexOf('logger game diaktifkan') >= 0, 15000, 'baris Log_Clean');
  check('e2e33-baris-logclean-off', lcRow.length > 0, 'tidak ada baris SISTEM Log_Clean=false');
  const valClean = await page.evaluate(() => window.Log_Clean);
  check('e2e33-logclean-nilai-page', valClean === false, 'window.Log_Clean=' + valClean);

  // ---- 2) JEMBATAN TERPASANG pada 3 prototype TSSocketClient ----
  let wr = false;
  for (let i = 0; i < 20 && !wr; i++) {
    wr = await page.evaluate(() =>
      window.TSSocketClient && window.TSSocketClient.prototype
      && window.TSSocketClient.prototype.sendToServer
      && window.TSSocketClient.prototype.sendToServer.__dbBr === true);
    if (!wr) await sleep(300);
  }
  check('e2e33-bridge-sendtoserver-terpasang', wr, 'sendToServer tidak terbungkus');
  const brC = await page.evaluate(() =>
    window.TSSocketClient.prototype.connectToServer.__dbBr === true
    && window.TSSocketClient.prototype.listenNotify.__dbBr === true
    && typeof window.ts.runScene === 'function'
    && window.ts.runScene.__dbBr === true);
  check('e2e33-bridge-connect-notify-terpasang', brC, 'connectToServer/listenNotify/runScene tidak terbungkus');
  const brU = await page.evaluate(() =>
    typeof window.UserDataParser.saveUserData === 'function'
    && window.UserDataParser.saveUserData.__dbBr === true);
  check('e2e33-bridge-saveuserdata-terpasang', brU, 'UserDataParser.saveUserData tidak terbungkus');
  const brRow = await waitRow((e) => e.method === 'ei'
    && String(e.path || '').indexOf('jembatan game terpasang') >= 0, 15000, 'baris jembatan');
  check('e2e33-baris-jembatan-terpasang', brRow.length > 0,
    JSON.stringify(brRow[0] || {}).slice(0, 160));

  // ---- 3) EXCEPTION ACK — PERSIS bentuk device: ACK enterGame →
  //         loginSuccessCallBack → baca null.chapterLoading → THROW ----
  console.log('step: trigger ACK enterGame → loginSuccessCallBack THROW...');
  await page.evaluate(() => {
    // simulasi processHandler main.min: sendToServer(req, cb) → cb(envelope).
    // Trigger via setTimeout — batas callback WS nyata (socket.io memanggil
    // ack callback dari event loop, BUKAN dari frame pemanggil).
    setTimeout(() => {
      window.__mainClient = new TSSocketClient();
      window.__mainClient.serverName = 'MAIN-SERVER';
      window.__mainClient.sendToServer(
        { type: 'user', action: 'enterGame', loginToken: 'uji33', userId: '33',
          serverId: 1, version: '1.0', language: 'en', gameVersion: '202109150935' },
        function (ack) {
          // rantai nyata: JSON.parse(data) → loginSuccessCallBack → THROW
          const data = JSON.parse(ack.data);
          window.ts.loginSuccessCallBack(data);
        });
    }, 0);
  });
  await sleep(400);   // biarkan callback async jalan + cap() masuk buffer
  // jejak kirim → trace '→ user/enterGame · N B'
  const trSend = await waitRow((e) => e.method === 'trace'
    && String(e.path || '').indexOf('\u2192 user/enterGame') >= 0, 15000, 'trace kirim');
  check('e2e33-trace-kirim-entergame', trSend.length > 0
    && / \u00b7 \d+ B$/.test(String(trSend[0].path)), JSON.stringify(trSend[0] || {}).slice(0, 200));
  // jejak ACK → trace '← ACK user/enterGame ret=0 · data N char'
  const trAck = await waitRow((e) => e.method === 'trace'
    && String(e.path || '').indexOf('\u2190 ACK user/enterGame') >= 0, 15000, 'trace ACK');
  check('e2e33-trace-ack-entergame', trAck.length > 0
    && String(trAck[0].path).indexOf('ret=0') >= 0
    && String(trAck[0].path).indexOf('data ') >= 0,
    JSON.stringify(trAck[0] || {}).slice(0, 200));
  // 💥 jserror — stack WAJIB
  const je = await waitRow((e) => e.method === 'jserror'
    && String(e.path || '').indexOf('ACK callback user/enterGame') >= 0, 15000, 'jserror ACK');
  check('e2e33-jserror-ack-tercetak', je.length > 0,
    'exception ACK tidak tercetak — log sampah lagi');
  check('e2e33-jserror-pesan-throws', je.length > 0
    && /chapterLoading/.test(String(je[0].path)),
    JSON.stringify(je[0] || {}).slice(0, 240));
  const stack = (je[0] && je[0].stack) || '';
  check('e2e33-jserror-stack-ada', stack.length > 0 && stack.indexOf('loginSuccessCallBack') >= 0,
    'stack kosong/tanpa bingkai: ' + String(stack).slice(0, 120));
  check('e2e33-jserror-level-error', je.length > 0 && je[0].error === 'window.onerror dari halaman game',
    JSON.stringify({ err: je[0] && je[0].error }).slice(0, 160));

  // ---- 4) exception sync di saveUserData (rethrow = perilaku 1:1) ----
  await page.evaluate(() => {
    try { window.UserDataParser.saveUserData(null); }
    catch (e) { window.__rethrown = (e && e.message) || 'k'; }
  });
  const je2 = await waitRow((e) => e.method === 'jserror'
    && String(e.path || '').indexOf('saveUserData') >= 0, 15000, 'jserror saveUserData');
  check('e2e33-jserror-saveuserdata', je2.length > 0 && (je2[0].stack || '').length > 0,
    JSON.stringify(je2[0] || {}).slice(0, 200));
  const reth = await page.evaluate(() => window.__rethrown || '');
  check('e2e33-rethrow-perilaku-1-1', reth.length > 0, 'rethrow hilang — perilaku berubah?');

  // ---- 4b) jejak rantai: saveUserData masuk (trace pre) ----
  const trSud = await waitRow((e) => e.method === 'trace'
    && String(e.path || '').indexOf('saveUserData masuk') >= 0, 15000, 'trace saveUserData');
  check('e2e33-trace-saveuserdata-masuk', trSud.length > 0,
    JSON.stringify(trSud[0] || {}).slice(0, 160));

  // ---- 5) console.log game (Log_Clean=false) → baris 🐞 ----
  await page.evaluate(() => {
    console.log('[Logger] server disconnect reason transport close MAIN-SERVER');
  });
  const cl = await waitRow((e) => e.method === 'console.log'
    && String(e.path || '').indexOf('server disconnect reason') >= 0, 15000, 'console.log game');
  check('e2e33-console-log-game-mengalir', cl.length > 0,
    'console.log game tidak tertangkap (Log_Clean?)');

  await browser.close();
  console.log('===== E2E CAPTURE v4 JEMBATAN: ' + pass + ' PASS, ' + fail + ' FAIL =====');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('FATAL: ' + (e && e.message)); process.exit(2); });
