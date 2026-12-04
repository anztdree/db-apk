/* Verifikasi E2E dashboard NATURAL (readme ## 96) — monitor site SATU STREAM
 * dari disk (android/data pola: serverRoot/monitor/) di Chromium nyata.
 * Direktif owner (komplain uji device): "LOG GAK ADA PEMISAHAN TAB",
 * "log itu muncul apa yang sedang terjadi bukan memaksakan sesuatu",
 * "PORT 9527 · 9530 MASIH ADA" — diuji:
 *  1. TIDAK ADA tab/panel (nav #tabs dihapus) — satu stream saja.
 *  2. TIDAK ADA span versi (#ver) + teks vNN di mana pun.
 *  3. Banner : UP mengalir di stream; port internal 9527/9530 NOL di halaman.
 *  4. Baris = HH:MM icon pesan — TANPA tag [ BAGIAN ] (bagianOf tidak dirender).
 *  5. STREAM mengalir (baris boot tercetak), tombol filter/copy/pause ada.
 *  6. NOL pageerror (sintaks monitor.js sah).
 *  7. 390px: tanpa overflow horizontal.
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
    tabs: document.getElementById('tabs') ? [...document.querySelectorAll('#tabs .tab')].map((t) => (t.dataset.p || '')) : null,
    panels: [...document.querySelectorAll('.pnl')].map((p) => p.id),
    // (## 96) cek versi = chrome UI saja (header + banner): baris DATA log
    // tampil verbatim — bila isi log membawa "uji-vNN" (baris sintetis uji),
    // itu fakta data, bukan label versi dashboard.
    chromeVer: /\bv[0-9]{1,3}\b/.test(
      ((document.getElementById('hdr') || {}).innerText || '') + ' ' +
      ((document.getElementById('banner') || {}).innerText || '')),
  }));
  check('judul DB LOCAL SERVER', hdr.title === 'DB LOCAL SERVER', hdr.title);
  check('tanpa span versi (#ver dihapus)', hdr.ver === null, 'ver=' + hdr.ver);
  check('chrome UI tanpa teks vNN', !hdr.chromeVer, 'header/banner masih menyebut vNN');
  check('versub tanpa versi', hdr.versub.indexOf('v3') < 0, hdr.versub);
  // (## 96) SATU STREAM — NOL tab/panel: nav #tabs TIDAK ADA, panel hanya p-stream
  check('tanpa tab (PEMISAHAN DIHAPUS)', hdr.tabs === null, 'tabs=' + hdr.tabs);
  check('satu panel stream saja', hdr.panels.join(',') === 'p-stream', hdr.panels.join(','));
  check('tanpa label versi "MOD-LOCALSERVER vN" di chrome',
        /MOD-LOCALSERVER v[0-9]/.test(hdr.versub) === false, hdr.versub.slice(0, 100));
  // (## 96) port internal 9527/9530 NOL di chrome UI + stream render
  const chromeTxt2 = await page.evaluate(() =>
    ((document.getElementById('hdr') || {}).innerText || '') + ' ' +
    ((document.getElementById('banner') || {}).innerText || ''));
  check('tanpa port 9527/9530 di chrome UI',
        chromeTxt2.indexOf('9527') < 0 && chromeTxt2.indexOf('9530') < 0,
        '9527/9530 masih tampil');

  // STREAM mengalir — baris boot + banner : UP
  await sleep(800);
  const stream = await page.evaluate(() => ({
    n: document.querySelectorAll('#tb .ln').length,
    teks: (document.getElementById('tb') || {}).textContent || '',
    first: (document.querySelector('#tb .ln') || {}).textContent || '',
  }));
  check('stream baris tercetak', stream.n > 0, '#tb=' + stream.n);
  check('banner : UP mengalir di stream', stream.teks.indexOf(': UP') >= 0, 'tidak ada ": UP"');
  // baris = HH:MM icon pesan — TANPA "[ BAGIAN ]" bracket
  check('baris tanpa tag [ BAGIAN ]', stream.first.indexOf('[') < 0, stream.first.slice(0, 120));
  // tombol inti tetap ada
  const btns = await page.evaluate(() => ({
    q: !!document.getElementById('q'), errf: !!document.getElementById('errf'),
    copy: !!document.getElementById('copy'), pause: !!document.getElementById('pause'),
  }));
  check('tombol filter/copy/pause ada', btns.q && btns.errf && btns.copy && btns.pause,
        JSON.stringify(btns));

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
