/* Verifikasi E2E dashboard NATURAL (readme ## 95) — monitor site 7 panel
 * dari disk (android/data pola: serverRoot/monitor/) di Chromium nyata.
 * Direktif owner: "baik apk atau logger mohon jangan pakai versi . kita
 * butuh nuansa Natural" — diuji:
 *  1. TIDAK ADA span versi (#ver) di header + teks "v37"/"v36"… tidak ada.
 *  2. Banner b1 = "com.db.local · natural · MOD-LOCALSERVER" (tanpa versi).
 *  3. 7 panel: STREAM KAWAT KAMUS ACTION DUNIA SEHAT ARSIP.
 *  4. STREAM mengalir (baris boot + banner : AKTIF tercetak).
 *  5. KAWAT: nilai live (loginPort=5051, url=5052, PORT HIDUP).
 *  6. KAMUS panel berisi kosakata main.min.js (serverDebugLog/跳转).
 *  7. NOL pageerror (sintaks monitor.js sah).
 *  8. 390px: tanpa overflow horizontal.
 * Keluaran: screenshot desktop + mobile (bukti sesi). */
const { chromium } = require('/home/z/node_modules/playwright');

const PASS = [], FAIL = [];
function check(name, ok, det) {
  (ok ? PASS : FAIL).push(name);
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (det && !ok ? '  · ' + String(det).slice(0, 160) : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });

  await page.goto('http://127.0.0.1:4000/', { waitUntil: 'load', timeout: 30000 });
  await sleep(1500);

  const hdr = await page.evaluate(() => ({
    title: (document.getElementById('title') || {}).textContent || '',
    ver: document.getElementById('ver'),
    versub: (document.getElementById('versub') || {}).textContent || '',
    b1: (document.querySelector('#banner .b1') || {}).textContent || '',
    tabs: [...document.querySelectorAll('#tabs .tab')].map((t) => (t.dataset.p || '')),
    bodyVer: /v3[0-9]\b/.test(document.body.innerText),
  }));
  check('judul DB LOCAL SERVER', hdr.title === 'DB LOCAL SERVER', hdr.title);
  check('tanpa span versi (#ver dihapus)', hdr.ver === null, 'ver=' + hdr.ver);
  check('tanpa teks vNN di halaman', !hdr.bodyVer, 'body masih menyebut vNN');
  check('versub tanpa versi', hdr.versub.indexOf('v3') < 0, hdr.versub);
  const bodyTxt = await page.evaluate(() => document.body.innerText || '');
  // (readme ## 95) TIDAK ADA bentuk ber-versi di mana pun: "MOD-LOCALSERVER v…",
  // ">vNN<", "capture vN", "monitor vN" — nuansa natural penuh.
  check('tidak ada label versi di mana pun (natural)',
        /MOD-LOCALSERVER v[0-9]/.test(bodyTxt) === false
        && /\bv[0-9]{1,3}\b/.test(bodyTxt) === false,
        bodyTxt.slice(0, 100));
  check('7 panel', hdr.tabs.join(',') === 'stream,chain,kamus,action,dunia,sehat,arsip', hdr.tabs.join(','));

  // STREAM mengalir — baris boot + banner : AKTIF
  await sleep(800);
  const stream = await page.evaluate(() => ({
    n: document.querySelectorAll('#tb .ln, #p-stream .ln').length,
    teks: (document.getElementById('tb') || document.querySelector('#p-stream') || {}).textContent || '',
  }));
  check('stream baris tercetak', stream.n > 0, '#tb=' + stream.n);
  check('banner : AKTIF mengalir di stream', stream.teks.indexOf(': AKTIF') >= 0, 'tidak ada ": AKTIF"');

  // KAWAT — panel chain
  await page.click('#tabs .tab[data-p="chain"]');
  await sleep(1200);
  const chain = await page.evaluate(() => {
    const p = document.getElementById('p-chain') || document.body;
    return p.innerText || '';
  });
  check('KAWAT loginPort=5051 + url=5052',
        chain.indexOf('5051') >= 0 && chain.indexOf('5052') >= 0, chain.slice(0, 120));

  // KAMUS — kosakata main.min.js
  await page.click('#tabs .tab[data-p="kamus"]');
  await sleep(600);
  const kamus = await page.evaluate(() => {
    const p = document.getElementById('p-kamus') || document.body;
    return p.innerText || '';
  });
  check('KAMUS kosakata main.min.js (serverDebugLog/handler.process)',
        kamus.indexOf('serverDebugLog') >= 0 || kamus.indexOf('handler.process') >= 0,
        kamus.slice(0, 120));

  await page.screenshot({ path: '/tmp/nover/shot_dash_desktop.png', fullPage: false });

  // mobile 390px — tanpa overflow horizontal
  const m = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await m.goto('http://127.0.0.1:4000/', { waitUntil: 'load', timeout: 30000 });
  await sleep(1200);
  const ov = await m.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  check('390px tanpa overflow horizontal', !ov, 'scrollWidth>clientWidth');
  await m.screenshot({ path: '/tmp/nover/shot_dash_mobile.png' });

  check('NOL pageerror/console.error', errors.length === 0, errors.join(' | ').slice(0, 300));

  console.log('\n===== DASH NATURAL E2E: %d PASS · %d FAIL ====='.replace('%d', PASS.length).replace('%d', FAIL.length));
  if (FAIL.length) console.log('GAGAL: ' + FAIL.join(', '));
  await browser.close();
  process.exit(FAIL.length ? 1 : 0);
})().catch((e) => { console.error('FATAL: ' + e.message); process.exit(1); });
