/* Verifikasi E2E CAPTURE v6 — LUBANG DISPATCH ACK DITUTUP (v38, Bagian 93).
 * Fakta device v33..v37: ACK enterGame ret 0 sampai ke game, lalu rantai
 * client gugur SENYAP — 0 event, 0 penjelas. Akar lubang: dispatch ACK
 * `43<id>` lewat Socket.onack — bila callback TIDAK terdaftar di
 * socket.acks, socket.io 2.1.2 DIAM TOTAL (tidak throw, tidak log). Dulu
 * io trap hanya membungkus Manager.onpacket + Socket.onevent — lubang itu
 * tidak tertutup. Capture v6 menambah 3 trap (semua rethrow — perilaku
 * game tidak berubah):
 *   Socket.onack        → "← onack 43<id> — callback terdaftar · dijalankan"
 *                          / "— CALLBACK TIDAK TERDAFTAR (ids aktif: …)"
 *   Socket.onconnect    → "← socket connect <uri> · transport <nama>"
 *   Socket.ondisconnect → "← socket disconnect <uri> — <reason> (auto-
 *                          reconnect ≤10 — kontrak connectWithSocket)"
 * Diuji di browser sungguhan (Playwright) dengan io tiruan ber-prototipe
 * socket.io 2.1.2 — sembilan kasus:
 *  1. io trap terpasang 5 hook (status baris lengkap).
 *  2. onack dengan callback TERDAFTAR → baris "callback terdaftar · dijalankan".
 *  3. PERILAKU TIDAK BERUBAH — callback terdaftar tetap DIJALANKAN (hitungan).
 *  4. onack TANPA callback → baris "CALLBACK TIDAK TERDAFTAR (ids aktif: …)"
 *     — dulu kejadian ini SENYAP TOTAL (akar '0 event').
 *  5. onconnect → "socket connect <uri> · transport <nama>".
 *  6. ondisconnect → "socket disconnect <uri> — <reason> (auto-reconnect ≤10)".
 *  7. Exception di DALAM callback ACK → 💥 "socket.io Socket.onack — <pesan>"
 *     DENGAN STACK + di-RETHROW (perilaku game tetap alami errornya).
 *  8. Rantai lengkap terlihat: emit sendToServer → ACK → onack (urutan seq).
 *  9. Regresi v36 tetap: console wrap + self-test + jembatan game terpasang.
 * Jaring pengaman: diagnostik yang gagal HARUS meninggalkan baris. */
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
    else { fail++; console.log('FAIL ' + name + (info ? '  | ' + String(info).slice(0, 300) : '')); }
  };
  const allClient = async () => {
    const rows = await getJSON('http://127.0.0.1:4000/logs?mode=port&port=5050&limit=4000');
    return (rows.entries || []).filter((e) => e.kind === 'CLIENT');
  };
  const waitRow = async (pred, timeoutMs, label) => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeoutMs) {
      const mine = (await allClient()).filter(pred);
      if (mine.length) return mine;
      await sleep(600);
    }
    console.log('  (timeout ' + label + ')');
    return [];
  };
  const txtOf = (e) => String((e && (e.path || e.msg || e.extra)) || '');

  // ===== halaman uji (kelas game + io tiruan prototipe socket.io 2.1.2) =====
  console.log('step: buka halaman uji v38 (io tiruan onack/onconnect/ondisconnect)...');
  await page.goto('http://127.0.0.1:5050/bs/index-native.html?uji=e2e-v38',
    { waitUntil: 'load', timeout: 30000 });
  const capOn = await page.evaluate(() => window.__dbClientCapture === true);
  check('e2e38-capture-terpasang', capOn, 'window.__dbClientCapture');

  // ---- 1) io trap 5 hook ----
  const ioRow = await waitRow((e) => e.method === 'ei'
    && txtOf(e).indexOf('io trap terpasang') >= 0, 20000, 'baris io trap');
  check('e2e38-io-trap-5-hook', ioRow.length > 0
    && txtOf(ioRow[0]).indexOf('Manager.onpacket ok') >= 0
    && txtOf(ioRow[0]).indexOf('Socket.onevent ok') >= 0
    && txtOf(ioRow[0]).indexOf('Socket.onack ok') >= 0
    && txtOf(ioRow[0]).indexOf('Socket.onconnect ok') >= 0
    && txtOf(ioRow[0]).indexOf('Socket.ondisconnect ok') >= 0
    && txtOf(ioRow[0]).indexOf('dispatch ACK 43') >= 0,
    ioRow[0] ? txtOf(ioRow[0]) : 'tidak ada');

  // ---- 2/3) onack callback TERDAFTAR → baris + perilaku tetap jalan ----
  await page.evaluate(() => {
    const s = window.__dbUjiSocket;
    s.acks[7] = function () { window.__dbUjiCalled++; };
    s.onack({ type: 'ack', id: 7 });
  });
  const ackOk = await waitRow((e) => e.method === 'trace'
    && txtOf(e).indexOf('\u2190 onack 437') >= 0
    && txtOf(e).indexOf('callback terdaftar') >= 0, 15000, 'onack terdaftar');
  check('e2e38-onack-terdaftar-baris', ackOk.length > 0
    && txtOf(ackOk[0]).indexOf('\u2190 onack 437') >= 0
    && txtOf(ackOk[0]).indexOf('callback terdaftar \u00b7 dijalankan') >= 0,
    ackOk[0] ? txtOf(ackOk[0]) : 'tidak ada');
  const called = await page.evaluate(() => window.__dbUjiCalled);
  check('e2e38-perilaku-tidak-berubah-callback-tetap-jalan', called === 1,
    '__dbUjiCalled=' + called + ' (harus 1)');

  // ---- 4) onack TANPA callback → fakta yang dulu SENYAP TOTAL ----
  await page.evaluate(() => {
    const s2 = { acks: {}, io: window.__dbUjiSocket.io };
    window.io.Socket.prototype.onack.call(s2, { type: 'ack', id: 9 });
  });
  const ackMiss = await waitRow((e) => e.method === 'trace'
    && txtOf(e).indexOf('CALLBACK TIDAK TERDAFTAR') >= 0, 15000, 'onack tanpa callback');
  check('e2e38-onack-tanpa-callback-terlihat', ackMiss.length > 0
    && txtOf(ackMiss[0]).indexOf('\u2190 onack 439') >= 0
    && txtOf(ackMiss[0]).indexOf('CALLBACK TIDAK TERDAFTAR (ids aktif: kosong)') >= 0
    && txtOf(ackMiss[0]).indexOf('server jawab, callback client tidak pernah jalan') >= 0,
    ackMiss[0] ? txtOf(ackMiss[0]) : 'tidak ada');

  // ---- 5) onconnect ----
  await page.evaluate(() => {
    window.io.Socket.prototype.onconnect.call(window.__dbUjiSocket);
  });
  const conRow = await waitRow((e) => e.method === 'trace'
    && txtOf(e).indexOf('\u2190 socket connect') >= 0, 15000, 'onconnect');
  check('e2e38-onconnect-terlihat', conRow.length > 0
    && txtOf(conRow[0]).indexOf('127.0.0.1:5052') >= 0
    && txtOf(conRow[0]).indexOf('transport websocket') >= 0,
    conRow[0] ? txtOf(conRow[0]) : 'tidak ada');

  // ---- 6) ondisconnect ----
  await page.evaluate(() => {
    window.io.Socket.prototype.ondisconnect.call(window.__dbUjiSocket, 'transport close');
  });
  const disRow = await waitRow((e) => e.method === 'trace'
    && txtOf(e).indexOf('\u2190 socket disconnect') >= 0, 15000, 'ondisconnect');
  check('e2e38-ondisconnect-terlihat', disRow.length > 0
    && txtOf(disRow[0]).indexOf('127.0.0.1:5052') >= 0
    && txtOf(disRow[0]).indexOf('transport close') >= 0
    && txtOf(disRow[0]).indexOf('auto-reconnect') >= 0,
    disRow[0] ? txtOf(disRow[0]) : 'tidak ada');

  // ---- 7) exception di dalam callback ACK → 💥 + stack + rethrow ----
  const threw = await page.evaluate(() => {
    const s = window.__dbUjiSocket;
    s.acks[11] = function () { throw new Error('uji-throw-onack'); };
    try { s.onack({ type: 'ack', id: 11 }); return false; }
    catch (e) { return String(e.message) === 'uji-throw-onack'; }
  });
  check('e2e38-exception-di-rethrow', threw === true, 'error harus rethrow apa adanya');
  const throwRow = await waitRow((e) => (e.level || '') === 'ERROR'
    && txtOf(e).indexOf('socket.io Socket.onack') >= 0
    && txtOf(e).indexOf('uji-throw-onack') >= 0, 15000, 'jserror onack');
  check('e2e38-exception-terlihat-dengan-konteks', throwRow.length > 0
    && txtOf(throwRow[0]).indexOf('socket.io Socket.onack \u2014 uji-throw-onack') >= 0
    && !!String(throwRow[0].stack || '').length,
    throwRow[0] ? (txtOf(throwRow[0]) + ' stack=' + String(throwRow[0].stack || '').slice(0, 80)) : 'tidak ada');

  // ---- 8) rantai: sendToServer → ACK → onack (semua trace ada) ----
  // halaman uji tidak memanggil sendToServer sendiri — gerakkan di sini:
  await page.evaluate(() => {
    const c = new TSSocketClient();
    c.sendToServer({ type: 'user', action: 'enterGame', loginToken: 'uji',
      userId: '1796107722884', serverId: 1, version: '1.0', language: 'in',
      gameVersion: 'uji' }, function () {});
  });
  const chainSend = await waitRow((e) => e.method === 'trace'
    && txtOf(e).indexOf('\u2192 user/enterGame') >= 0, 15000, 'trace sendToServer');
  const chainAck = await waitRow((e) => e.method === 'trace'
    && txtOf(e).indexOf('\u2190 ACK user/enterGame ret=0') >= 0, 15000, 'trace ACK');
  check('e2e38-rantai-send-ack-onack', chainSend.length > 0 && chainAck.length > 0
    && (chainAck[0].seq > chainSend[0].seq),
    'send=' + chainSend.length + ' ack=' + chainAck.length);

  // ---- 9) regresi v36: console wrap + jembatan ----
  const selfRow = await waitRow((e) => e.method === 'ei'
    && txtOf(e).indexOf('console wrap lolos self-test') >= 0, 15000, 'self-test console');
  check('e2e38-regresi-console-self-test', selfRow.length > 0,
    selfRow[0] ? txtOf(selfRow[0]) : 'tidak ada');
  const bridgeRow = await waitRow((e) => e.method === 'ei'
    && txtOf(e).indexOf('jembatan game terpasang') >= 0, 15000, 'jembatan');
  check('e2e38-regresi-jembatan-terpasang', bridgeRow.length > 0
    && txtOf(bridgeRow[0]).indexOf('TSSocketClient.sendToServer') >= 0
    && txtOf(bridgeRow[0]).indexOf('UserDataParser') >= 0,
    bridgeRow[0] ? txtOf(bridgeRow[0]) : 'tidak ada');

  console.log('\n===== CAPTURE v6 E2E: %d PASS, %d FAIL =====', pass, fail);
  await browser.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
