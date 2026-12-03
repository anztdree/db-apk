/* Verifikasi E2E CAPTURE v5 — ANTI-SENYAP (v36).
 * Pelajaran device v35 (log owner 3 Des 2026): nol baris console, nol baris
 * jembatan — diagnostik GAGAL SENYAP tanpa satu baris penjelas.
 * Enam luka yang diuji di browser sungguhan (Playwright):
 *  1. CONSOLE v5 — window.console DIGANTI objek baru (fungsi asli disimpan):
 *     status per metode dilaporkan ("console wrap: log ok · …") + SELF-TEST
 *     1 dtk ("console wrap lolos self-test") — GAGAL = baris ERROR.
 *  2. IO TRAP — window.io di-SET belakangan (socket.io.min) → setter
 *     defineProperty membungkus Manager.onpacket + Socket.onevent
 *     ("io trap terpasang — Manager.onpacket ok · Socket.onevent ok").
 *  3. IO TRAP MENANGKAP — exception di DALAM handler packet → baris 💥
 *     jserror "socket.io Manager.onpacket — <pesan>" DENGAN STACK + error
 *     di-RETHROW apa adanya (perilaku game tidak berubah).
 *  4. JEMBATAN PENUH — semua kelas global → "jembatan game terpasang —
 *     TSSocketClient.sendToServer · TSUIController · UserDataParser ·
 *     OverScene (exception ACK/Notify kini terlihat)".
 *  5. JEMBATAN SEBAGIAN — hanya TSSocketClient → "— SEBAGIAN (target lain
 *     tidak global — lapisan 💥 io trap tetap hidup)".
 *  6. JEMBATAN BELUM — tanpa kelas game → setelah 10 dtk baris WARN
 *     "jembatan game BELUM terpasang 10 dtk — TSSocketClient=undefined …".
 * Jaring pengaman: diagnostik yang gagal HARUS meninggalkan baris —
 * kesenyapan bukan lagi pilihan. */
const { chromium } = require('/home/z/node_modules/playwright');
const http = require('http');

function getJSON(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let d = '';
      res.on('data', (c) => { d += c; });
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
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
    else { fail++; console.log('FAIL ' + name + (info ? '  | ' + String(info).slice(0, 260) : '')); }
  };
  const allClient = async () => {
    const rows = await getJSON('http://127.0.0.1:4000/logs?mode=port&port=9528&limit=3000');
    return (rows.entries || []).filter((e) => e.kind === 'CLIENT');
  };
  const waitRow = async (pred, timeoutMs, label) => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeoutMs) {
      const mine = (await allClient()).filter(pred);
      if (mine.length) return mine;
      await sleep(700);
    }
    console.log('  (timeout ' + label + ')');
    return [];
  };

  // ============ FASE A — halaman LENGKAP (kelas game + io tiruan) ============
  console.log('step: buka halaman lengkap (kelas game tiruan + Log_Clean=true + io tiruan)...');
  await page.goto('http://127.0.0.1:9528/bs/index-native.html?uji=e2e-v36',
    { waitUntil: 'load', timeout: 30000 });
  const capOn = await page.evaluate(() => window.__dbClientCapture === true);
  check('e2e36-capture-terpasang', capOn, 'window.__dbClientCapture');

  // ---- 1) console v5: window.console DIGANTI + status + self-test ----
  const conReplaced = await page.evaluate(() =>
    !!(window.console && window.console.log && window.console.log.__dbCap === true
       && window.console.error && window.console.error.__dbCap === true));
  check('e2e36-console-diganti-objek-baru', conReplaced, 'console.log tidak ber-marker __dbCap');
  const stRow = await waitRow((e) => e.method === 'ei'
    && String(e.path || '').indexOf('console wrap: ') >= 0, 15000, 'baris console wrap');
  check('e2e36-baris-console-wrap-status', stRow.length > 0
    && String(stRow[0].path).indexOf('log ok') >= 0
    && String(stRow[0].path).indexOf('error ok') >= 0
    && String(stRow[0].path).indexOf('window.console diganti objek baru') >= 0,
    JSON.stringify(stRow[0] || {}).slice(0, 220));
  const selfRow = await waitRow((e) => e.method === 'ei'
    && String(e.path || '').indexOf('console wrap lolos self-test') >= 0, 15000, 'baris self-test');
  check('e2e36-baris-console-selftest-lolos', selfRow.length > 0,
    JSON.stringify(selfRow[0] || {}).slice(0, 220));
  // console.log game (Log_Clean=false) → baris 🐞 console.log
  await page.evaluate(() => {
    console.log('[Logger] result.ret:0');
  });
  const cl = await waitRow((e) => e.method === 'console.log'
    && String(e.path || '').indexOf('result.ret:0') >= 0, 15000, 'console.log game');
  check('e2e36-console-log-game-mengalir', cl.length > 0, 'console.log game tidak tertangkap');
  const ce = await waitRow((e) => e.method === 'console.error'
    && String(e.path || '').indexOf('uji-console-error') >= 0, 15000, 'console.error');
  check('e2e36-console-error-mengalir', ce.length > 0, 'console.error tidak tertangkap');

  // ---- 2) io trap terpasang otomatis saat window.io di-SET ----
  const ioRow = await waitRow((e) => e.method === 'ei'
    && String(e.path || '').indexOf('io trap terpasang') >= 0, 15000, 'baris io trap');
  check('e2e36-baris-io-trap-terpasang', ioRow.length > 0
    && String(ioRow[0].path).indexOf('Manager.onpacket ok') >= 0
    && String(ioRow[0].path).indexOf('Socket.onevent ok') >= 0,
    JSON.stringify(ioRow[0] || {}).slice(0, 220));

  // ---- 3) exception di DALAM handler packet → 💥 + stack + rethrow ----
  console.log('step: trigger Manager.onpacket THROW (bentuk device: handler gugur)...');
  const rethrown = await page.evaluate(() => {
    try {
      const m = new io.Manager();
      m.onpacket({ __handler: function () {
        var o = null; o.boom();          // TypeError persis bentuk device
      } });
      return '';
    } catch (e) { return (e && e.message) || 'k'; }
  });
  check('e2e36-io-trap-rethrow-perilaku-1-1', rethrown.indexOf('boom') >= 0,
    'rethrow hilang — perilaku berubah? rethrown=' + rethrown);
  const ioJe = await waitRow((e) => e.method === 'jserror'
    && String(e.path || '').indexOf('socket.io Manager.onpacket') >= 0, 15000, 'jserror io trap');
  check('e2e36-io-trap-jserror-tercetak', ioJe.length > 0,
    'exception handler packet tidak tercetak — senyap lagi');
  check('e2e36-io-trap-jserror-pesan-boom', ioJe.length > 0
    && /boom/.test(String(ioJe[0].path)),
    JSON.stringify(ioJe[0] || {}).slice(0, 240));
  const ioStack = (ioJe[0] && ioJe[0].stack) || '';
  check('e2e36-io-trap-stack-ada', ioStack.length > 0 && ioStack.indexOf('onpacket') >= 0,
    'stack kosong/tanpa bingkai: ' + String(ioStack).slice(0, 140));

  // ---- 4) jembatan PENUH (semua kelas global) ----
  const brRow = await waitRow((e) => e.method === 'ei'
    && String(e.path || '').indexOf('jembatan game terpasang') >= 0, 15000, 'baris jembatan');
  check('e2e36-baris-jembatan-penuh', brRow.length > 0
    && String(brRow[0].path).indexOf('TSSocketClient.sendToServer') >= 0
    && String(brRow[0].path).indexOf('TSUIController') >= 0
    && String(brRow[0].path).indexOf('UserDataParser') >= 0
    && String(brRow[0].path).indexOf('SEBAGIAN') < 0,
    JSON.stringify(brRow[0] || {}).slice(0, 240));
  const wr = await page.evaluate(() =>
    window.TSSocketClient && window.TSSocketClient.prototype.sendToServer
    && window.TSSocketClient.prototype.sendToServer.__dbBr === true);
  check('e2e36-bridge-sendtoserver-terpasang', wr, 'sendToServer tidak terbungkus');

  // ---- 4b) exception ACK via jembatan (regresi bentuk device) ----
  await page.evaluate(() => {
    setTimeout(() => {
      window.__mainClient = new TSSocketClient();
      window.__mainClient.serverName = 'MAIN-SERVER';
      window.__mainClient.sendToServer(
        { type: 'user', action: 'enterGame', loginToken: 'uji36', userId: '36',
          serverId: 1, version: '1.0', language: 'en', gameVersion: '202109150935' },
        function (ack) {
          const data = JSON.parse(ack.data);
          window.ts.loginSuccessCallBack(data);   // THROW (overSceneViewData null)
        });
    }, 0);
  });
  const ackJe = await waitRow((e) => e.method === 'jserror'
    && String(e.path || '').indexOf('ACK callback user/enterGame') >= 0, 15000, 'jserror ACK');
  check('e2e36-jserror-ack-tercetak', ackJe.length > 0
    && /chapterLoading/.test(String(ackJe[0].path))
    && String((ackJe[0] && ackJe[0].stack) || '').indexOf('loginSuccessCallBack') >= 0,
    JSON.stringify(ackJe[0] || {}).slice(0, 260));

  // ============ FASE B — halaman MINIMAL (jembatan SEBAGIAN) ============
  console.log('step: buka halaman minimal (hanya TSSocketClient)...');
  await page.goto('http://127.0.0.1:9528/bs/index-minimal.html?uji=e2e-v36-min',
    { waitUntil: 'load', timeout: 30000 });
  const brMin = await waitRow((e) => e.method === 'ei'
    && String(e.path || '').indexOf('jembatan game terpasang') >= 0
    && String(e.path || '').indexOf('SEBAGIAN') >= 0, 20000, 'baris jembatan SEBAGIAN');
  check('e2e36-baris-jembatan-sebagian', brMin.length > 0
    && String(brMin[0].path).indexOf('TSSocketClient.sendToServer') >= 0
    && String(brMin[0].path).indexOf('io trap tetap hidup') >= 0,
    JSON.stringify(brMin[0] || {}).slice(0, 260));

  // ============ FASE C — halaman KOSONG (jembatan BELUM — laporan 10 dtk) ============
  console.log('step: buka halaman kosong (tanpa kelas game — tunggu laporan 10 dtk)...');
  await page.goto('http://127.0.0.1:9528/bs/index-kosong.html?uji=e2e-v36-ksg',
    { waitUntil: 'load', timeout: 30000 });
  const brBelum = await waitRow((e) => e.method === 'ei'
    && String(e.path || '').indexOf('jembatan game BELUM terpasang 10 dtk') >= 0,
    25000, 'baris jembatan BELUM');
  check('e2e36-baris-jembatan-belum-terlihat', brBelum.length > 0
    && String(brBelum[0].path).indexOf('TSSocketClient=undefined') >= 0
    && brBelum[0].error == null,
    JSON.stringify(brBelum[0] || {}).slice(0, 300));

  await browser.close();
  console.log('===== E2E CAPTURE v5 ANTI-SENYAP: ' + pass + ' PASS, ' + fail + ' FAIL =====');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('FATAL: ' + (e && e.message)); process.exit(2); });
