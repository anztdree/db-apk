#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""patch_r42b.py — bagian 2: index-native.js (kategori process/resource),
sdk-server, sistem/debug/index.js, main-server/user/enterGame.js."""
import io

BASE = '/home/z/my-project/REBULD-apk/server/'

def patch(path, pairs, optional=()):
    with io.open(BASE + path, 'r', encoding='utf-8') as f:
        src = f.read()
    applied = 0
    for old, new in pairs:
        n = src.count(old)
        if n == 0:
            if old in optional:
                print('  skip [%s] %s' % (path, old[:56])); continue
            raise SystemExit('GAGAL [%s] tidak ditemukan:\n---\n%s\n---' % (path, old))
        if n > 1:
            raise SystemExit('GAGAL [%s] %d kemunculan:\n---\n%s\n---' % (path, n, old))
        src = src.replace(old, new)
        applied += 1
    with io.open(BASE + path, 'w', encoding='utf-8') as f:
        f.write(src)
    print('OK %-32s %d replace' % (path, applied))

# ================================================================ index-native.js
ICON_OLD = open('/home/z/my-project/scripts/.icon_old.txt', encoding='utf-8').read()
ICON_NEW = open('/home/z/my-project/scripts/.icon_new.txt', encoding='utf-8').read()

patch('index-native.js', [
    (ICON_OLD, ICON_NEW),
    # emit ber-label
    ("""function emit(tag, line) { // r36: judul "[HH:MM:SS] IKON [tag][SEV]" — gaya r31 pulang (IKON DI JUDUL) + ikon semantik tetap di pesan (r34)
  var m = /^(\\[ERROR\\] |\\[WARN\\] |\\[V\\] )/.exec(line), sev = m ? m[1].trim() : '';
  if (m) { if (sev === '[V]') sev = ''; line = line.slice(m[1].length); } // [V] dilepas (keputusan r17)
  var ic = ICON(line, sev === '[ERROR]' ? 'ERROR' : sev === '[WARN]' ? 'WARN' : '', tag); /* r36fix: sekali, sebelum prepend */
  line = ic + ' ' + line;
  console.log("[" + tag + "]" + (sev ? sev : '') + "\\n" + line);
  memlog("[" + ts() + "] " + ic + " [" + tag + "]" + (sev ? sev : '') + "\\n" + line + "\\n"); /* r35: memori · r36: ikon di judul */
}""",
     """function emit(tag, line, label) { // r42: body ber-label "IKON [ LABEL ] pesan" — LABEL = SISTEM (proses host) / resource / nama komponen (format contoh owner)
  var m = /^(\\[ERROR\\] |\\[WARN\\] |\\[V\\] )/.exec(line), sev = m ? m[1].trim() : '';
  if (m) { if (sev === '[V]') sev = ''; line = line.slice(m[1].length); } // [V] dilepas (keputusan r17)
  var ic = ICON(line, sev === '[ERROR]' ? 'ERROR' : sev === '[WARN]' ? 'WARN' : '', tag);
  line = ic + ' [ ' + (label || (tag === 'process' ? 'SISTEM' : tag)) + ' ] ' + line;
  console.log("[" + tag + "]" + (sev ? sev : '') + "\\n" + line);
  memlog("[" + ts() + "] " + ic + " [" + tag + "]" + (sev ? sev : '') + "\\n" + line + "\\n");
}"""),
    # bootlog -> tag process / SISTEM
    ("""function bootlog(m) {
  var isErr = /FATAL|error|failed/.test(m);
  emit('game', (isErr ? '[ERROR] ' : '') + m); /* r37: tag 'game' (asli, 16 di main.min.js; probe: 'game :9000') — [boot] dihapus */
  if (isErr) global.MODSTATS.err++; // R18: [ERROR] sudah tercatat di log.txt (satu file)
}
function bootlogV(m) { emit('game', '[V] ' + m); } /* r37: game */
function bootlogW(m) { global.MODSTATS.warn++; emit('game', '[WARN] ' + m); } /* r37: game */""",
     """function bootlog(m) { /* r42: tag 'process' (kategori contoh owner) — body label [ SISTEM ] */
  var isErr = /FATAL|error|failed/i.test(m);
  emit('process', (isErr ? '[ERROR] ' : '') + m, 'SISTEM');
  if (isErr) global.MODSTATS.err++;
}
function bootlogV(m) { emit('process', '[V] ' + m, 'SISTEM'); }
function bootlogW(m) { global.MODSTATS.warn++; emit('process', '[WARN] ' + m, 'SISTEM'); }"""),
    # exit
    ("process.on('exit', function (code) { memlog(\"[\" + ts() + \"] [game]\\nexit code=\" + code + \"\\n\"); }); /* r37 */",
     "process.on('exit', function (code) { memlog(\"[\" + ts() + \"] ⚙️ [process]\\n⚙️ [ SISTEM ] exit code:\" + code + \" — node stop\\n\"); });"),
    # uncaughtException / unhandledRejection / SIGTERM / SIGINT
    ("  bootlog('uncaughtException · node stop · process.exit(1) · 1200ms\\n' + st); /* r41 */",
     "  bootlog('uncaughtException FAILED!!! · ' + ((e && e.message) || '') + ' — node stop · process.exit(1) · 1200ms\\n' + st);"),
    ("  bootlog('unhandledRejection\\n' + String((r && r.stack) || r)); /* r35: stack PENUH, tanpa potongan */",
     "  bootlog('unhandledRejection FAILED!!!\\n' + String((r && r.stack) || r)); /* stack PENUH, tanpa potongan */"),
    ("process.on('SIGTERM', function () { bootlog('SIGTERM · node stop · process.exit(0)'); process.exit(0); }); /* r41 */",
     "process.on('SIGTERM', function () { bootlog('SIGTERM — node stop · process.exit(0)'); process.exit(0); });"),
    ("process.on('SIGINT', function () { bootlog('SIGINT · node stop · process.exit(0)'); process.exit(0); }); /* r41 */",
     "process.on('SIGINT', function () { bootlog('SIGINT — node stop · process.exit(0)'); process.exit(0); });"),
    # server start
    ("""bootlog("server start · VERSION=" + FS.readFileSync(P.join(__dirname, 'VERSION'), 'utf8').trim()
  + " · pid=" + process.pid + " · MOD_TZOFF=" + (process.env.MOD_TZOFF || '0')
  + "\\ngame files at /bs/ · panel web console :4000 · 5 server + report open next"); /* r41: rencana boot dijelaskan */""",
     """bootlog("server start SUCCESS!!! · VERSION:" + FS.readFileSync(P.join(__dirname, 'VERSION'), 'utf8').trim()
  + " · pid:" + process.pid + " · MOD_TZOFF:" + (process.env.MOD_TZOFF || '0')
  + " · serverurl:http://" + ((CFG.server && CFG.server.host) || '127.0.0.1') + ':' + ((CFG.server && CFG.server.port) || 9000)
  + " · setting.loginserver:http://" + ((CFG['login-server'] && CFG['login-server'].host) || '127.0.0.1') + ':' + ((CFG['login-server'] && CFG['login-server'].port) || 9001)); /* r42: format contoh owner (serverurl + setting.loginserver verbatim main.min.js) */"""),
    # monitor
    ('bootlogV("process · console.error · stderr · uncaughtException · unhandledRejection\\ncatch every error · full detail prints in the same line"); /* r35 INFO; r41: perilaku monitor dijelaskan (owner: baris jangan minimalis) */',
     'bootlogV("post error : console.error · stderr · uncaughtException · unhandledRejection — catch every error · full detail prints in the same line"); /* r42: format contoh owner */'),
    # old log migration
    ("    bootlog('old log server/debug/log → sistem/debug/log/log.txt'); /* r37: kaya (old 69 di bundle) */",
     "    bootlog('old log server/debug/log — log moved to sistem/debug/log/log.txt');"),
    # stub-arsip
    ("    bootlog('stub-arsip ' + moved + ' · ' + det + ' · ret=5 ERROR_INVALID_COMMAND');",
     "    bootlog('stub-arsip SUCCESS!!! · moved:' + moved + ' · ' + det + ' — stub moved to stub-arsip · endpoint answer ret:5');"),
    # harvest
    ("      bootlog('harvest.pack ' + made + ' pack files → sistem/'); /* r37: kaya (pack 12 · files 1) */",
     "      bootlog('harvest.pack SUCCESS!!! · pack files:' + made + ' — resource extract done · game files ready');"),
    # :9000 request logging
    ("""      var line = req.method + ' ' + url + ' → ' + res.statusCode + ' · ' + ms + 'ms';
      if (res.statusCode >= 400) {
        global.MODSTATS.httpErr++;
        if (url.indexOf('/bs/') === 0) { // R29: catat 404 terakhir (nama resource → waktu) untuk dedup gema klien di :9005 — satu kejadian = satu entri
          global.__404RECENT = global.__404RECENT || {};
          global.__404RECENT[url.slice(4)] = Date.now();
        }
        bootlogW(line + ' · no file in server · client request asset fail'); /* r41: arti 4xx dijelaskan */
      }
      else if (gate) bootlog('client loading · ' + line);
      else if (ms >= 2000) bootlog('client loading · ' + line + ' · 2000ms+');""",
     """      var line = req.method + ' ' + url + ' · ' + res.statusCode + ' · ' + ms + 'ms';
      if (res.statusCode >= 400) {
        global.MODSTATS.httpErr++;
        if (url.indexOf('/bs/') === 0) { // R29: catat 404 terakhir (nama resource → waktu) untuk dedup gema klien di :9005 — satu kejadian = satu entri
          global.__404RECENT = global.__404RECENT || {};
          global.__404RECENT[url.slice(4)] = Date.now();
        }
        emit('resource', '[WARN] ' + line + ' · FAILED!!! — no file in server · client request asset fail', 'resource'); /* r42: format contoh owner */
      }
      else if (gate) emit('resource', line + ' · SUCCESS!!! — ' + (url.indexOf('setting_BS_Android.bin') >= 0 ? 'setting file send to client'
        : url.indexOf('serversetting.json') >= 0 ? 'server setting send to client'
        : url.indexOf('.version') >= 0 ? 'version file send to client' : 'game client start page'), 'resource'); /* r42 */
      else if (ms >= 2000) emit('resource', line + ' · SUCCESS!!! — client loading · 2000ms+', 'resource'); /* r42 */"""),
    # :9000 clientError + listen failed + online
    ("  bootSrv.on('clientError', function (e, sock) { bootlog(':9000 clientError: ' + ((e && e.message) || e)); try { sock.end('400'); } catch (x) { } });",
     "  bootSrv.on('clientError', function (e, sock) { emit('resource', '[ERROR] clientError FAILED!!! · ' + ((e && e.message) || e) + ' — request broken', 'resource'); try { sock.end('400'); } catch (x) { } });"),
    ("  bootSrv.on('error', function (e) { bootlog(\":9000 listen failed: \" + e.message); });",
     "  bootSrv.on('error', function (e) { emit('resource', '[ERROR] game file server :9000 listen FAILED!!! · ' + e.message + ' — resource server not online', 'resource'); });"),
    ("""  bootSrv.listen(CFG.server.port, CFG.server.host || '127.0.0.1', function () {
    bootlog(":9000 online · game files at /bs/\\ngame files serve · index-native.html + upgrade + resource"); /* r36 kaya -> r41: baris kedua = isi host (owner: jangan minimalis) */
  });""",
     """  bootSrv.listen(CFG.server.port, CFG.server.host || '127.0.0.1', function () {
    emit('resource', 'game file server :9000 online SUCCESS!!! · serve all client game files at /bs/ · index-native.html + upgrade + resource ready', 'resource'); /* r42: format contoh owner */
  });"""),
])

# ================================================================ sdk-server/index.js
patch('sdk-server/index.js', [
    (ICON_OLD, ICON_NEW),
    ("""  function LOG(line) { // R19: ikon 🛰️ + sub-judul rata kiri + SATU file log.txt
    var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000),
        t = ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2);
    var ic = ICON(line, '', __COMP__); /* r36fix: sekali, sebelum prepend */
    line = ic + ' ' + line; /* ikon semantik di pesan */
    console.log("[" + __COMP__ + "]\\n" + line);
    memlog("[" + t + "] " + ic + " [" + __COMP__ + "]\\n" + line + "\\n"); /* r35: memori · r36: ikon judul */
  }""",
     """  function LOG(line) { // r42: body ber-label "[ sdk-server ]" — format contoh owner
    var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000),
        t = ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2);
    var isErr = /\\bERROR\\b|FATAL|Uncaught|exception|failed|error/i.test(line);
    var ic = ICON(line, isErr ? 'ERROR' : '', __COMP__);
    line = ic + ' [ ' + __COMP__ + ' ] ' + line;
    console.log("[" + __COMP__ + "]" + (isErr ? "[ERROR]" : "") + "\\n" + line);
    memlog("[" + t + "] " + ic + " [" + __COMP__ + "]" + (isErr ? "[ERROR]" : "") + "\\n" + line + "\\n");
    if (isErr && global.MODSTATS) global.MODSTATS.err++;
  }
  function LOGE(line) { /* r42: error eksplisit 🚨/🐞 */
    var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000),
        t = ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2);
    var ic = ICON(line, 'ERROR', __COMP__);
    line = ic + ' [ ' + __COMP__ + ' ] ' + line;
    console.log("[" + __COMP__ + "][ERROR]\\n" + line);
    memlog("[" + t + "] " + ic + " [" + __COMP__ + "][ERROR]\\n" + line + "\\n");
    if (global.MODSTATS) global.MODSTATS.err++;
  }"""),
    ("        if (f.indexOf(__dirname + P.sep) !== 0) { LOG('http 404 ' + url + ' · no file at path'); res.writeHead(404); return res.end('404'); } /* r41 */",
     "        if (f.indexOf(__dirname + P.sep) !== 0) { LOG('http ' + req.method + ' ' + url + ' · 404 · FAILED!!! — no file at path · request fail'); res.writeHead(404); return res.end('404'); }"),
    ("        if (!FS.existsSync(f)) { LOG('http ' + url + ' · 200 · result=true · data={} · empty answer'); return send(res, {}); } /* r41: jawaban kosong dijelaskan */",
     "        if (!FS.existsSync(f)) { req.__sdkEmpty = true; return send(res, {}); } /* r42: satu entri di res.on(finish) — tanpa entri dobel */"),
    ("        bootlog('sdk-server error ' + ((req && req.url) || '?') + ': ' + ((e && e.message) || e));",
     "        LOGE('sdk-server error FAILED!!! · url:' + ((req && req.url) || '?') + ' · ' + ((e && e.message) || e) + ' — request fail');"),
    ("      LOG('http ' + req.method + ' ' + (req.url || '?') + ' · ' + res.statusCode + ' · ' + (Date.now() - t0) + 'ms' + (res.statusCode >= 400 ? ' · request fail' : '')); /* r41: gagal ditandai */",
     "      LOG('http ' + req.method + ' ' + (req.url || '?') + ' · ' + res.statusCode + ' · ' + (Date.now() - t0) + 'ms · ' + (res.statusCode >= 400 ? 'FAILED!!! — request fail' : 'SUCCESS!!!' + (req.__sdkEmpty ? ' · data:{} — sdk stub · empty answer' : '')));"),
    ("    LOG('sdk-server online on :' + c.port + ' · http /v1/* · sdk · channel\\nsystem/init + getNotice + autoLogin · channel login answer'); /* r37 kaya -> r41: baris kedua = endpoint nyata */",
     "    LOG('online · http /v1/* · no socket · ready: system/init + getNotice + autoLogin — channel login + notice answer'); /* r42: format contoh owner */"),
    ("""    LOG('sdk config · loginTypes=' + JSON.stringify((c.answer && c.answer.loginTypes) || ['1']) + /* r37: kaya (config 39) */
        ' · uid=' + ((c.answer && c.answer.user && c.answer.user.uid) || '?') + '\\nanswer from config · login types ready'); /* r41: baris kedua */""",
     "    LOG('sdk config SUCCESS!!! · loginTypes:' + JSON.stringify((c.answer && c.answer.loginTypes) || ['1']) +\n        ' · uid:' + ((c.answer && c.answer.user && c.answer.user.uid) || '?') + ' — answer from config · login types ready'); /* r42 */"),
])

# ================================================================ sistem/debug/index.js
patch('sistem/debug/index.js', [
    (ICON_OLD, ICON_NEW),
    ("""function LOG(line) { // R19: judul + pesan rata kiri; R34: ikon emoji di depan pesan
  var isErr = ERRRE.test(line), isWarn = !isErr && WARNRE.test(line);
  var ic = ICON(line, isErr ? 'ERROR' : isWarn ? 'WARN' : '', __COMP__); /* r36fix: sekali */
  line = ic + ' ' + line;""",
     """function LOG(line, label) { // R19: judul + pesan rata kiri; r42: body ber-label "[ LABEL ]" (format contoh owner)
  var isErr = ERRRE.test(line), isWarn = !isErr && WARNRE.test(line);
  var ic = ICON(line, isErr ? 'ERROR' : isWarn ? 'WARN' : '', __COMP__); /* r36fix: sekali */
  line = ic + ' [ ' + (label || __COMP__) + ' ] ' + line;"""),
    ("""function LOGV(line) { // [V] dilepas (r17) · ikon r34 di depan pesan
  var ic = ICON(line, '', __COMP__);
  line = ic + ' ' + line;""",
     """function LOGV(line, label) { // [V] dilepas (r17) · ikon r34 di depan pesan
  var ic = ICON(line, '', __COMP__);
  line = ic + ' [ ' + (label || __COMP__) + ' ] ' + line;"""),
    ("function LOGE(line) { S.err++; var ic = ICON(line, 'ERROR', __COMP__); line = ic + ' ' + line; console.log(\"[\" + __COMP__ + \"][ERROR]\\n\" + line); memlog(\"[\" + ts() + \"] \" + ic + \" [\" + __COMP__ + \"][ERROR]\\n\" + line + \"\\n\"); } /* r36: ikon judul (sekali) */",
     "function LOGE(line, label) { S.err++; var ic = ICON(line, 'ERROR', __COMP__); line = ic + ' [ ' + (label || __COMP__) + ' ] ' + line; console.log(\"[\" + __COMP__ + \"][ERROR]\\n\" + line); memlog(\"[\" + ts() + \"] \" + ic + \" [\" + __COMP__ + \"][ERROR]\\n\" + line + \"\\n\"); }"),
    # regex ikon: + 🛠️ 📄
    ("var COMPRE = /^\\[\\d{2}:\\d{2}:\\d{2}\\] (?:🚀|🎫|⚔️|💬|🏰|🐞|🛰️|☕|⚙️|🔧|🚨|⚠️|🧹|✅|🌐|❌|📨|🔌|⏳|▸|⚠|-)? ?\\[([a-z-]+)\\]/u; // R19 ikon; r36: + ✅🌐❌📨🔌⏳ (judul ber-ikon pulang)",
     "var COMPRE = /^\\[\\d{2}:\\d{2}:\\d{2}\\] (?:🚀|🎫|⚔️|💬|🏰|🐞|🛰️|☕|⚙️|🔧|🚨|⚠️|🧹|✅|🌐|❌|📨|🔌|⏳|🛠️|📄|▸|⚠|-)? ?\\[([a-z-]+)\\]/u; // R19 ikon; r36 + ✅🌐❌📨🔌⏳; r42 + 🛠️📄"),
    ("  if (/^\\[\\d{2}:\\d{2}:\\d{2}\\] (?:🚀|🎫|⚔️|💬|🏰|🐞|🛰️|☕|⚙️|🔧|🚨|⚠️|🧹|✅|🌐|❌|📨|🔌|⏳)? ?\\[[a-z-]+\\]/u.test(l) && l.indexOf('\\n') >= 0) return l; // r36: judul ber-ikon (gaya r31 pulang) / r32 tanpa ikon — sudah 2 baris",
     "  if (/^\\[\\d{2}:\\d{2}:\\d{2}\\] (?:🚀|🎫|⚔️|💬|🏰|🐞|🛰️|☕|⚙️|🔧|🚨|⚠️|🧹|✅|🌐|❌|📨|🔌|⏳|🛠️|📄)? ?\\[[a-z-]+\\]/u.test(l) && l.indexOf('\\n') >= 0) return l; // judul ber-ikon — sudah 2 baris"),
    ("      var REN = /^\\[(\\d{2}:\\d{2}:\\d{2})\\] ((?:🚀|🎫|⚔️|💬|🏰|🐞|🛰️|☕|⚙️|🔧|🚨|⚠️) ?)?\\[([a-z-]+)\\](\\[ERROR\\]|\\[WARN\\])? ?\\n?([\\s\\S]*)$/u;",
     "      var REN = /^\\[(\\d{2}:\\d{2}:\\d{2})\\] ((?:🚀|🎫|⚔️|💬|🏰|🐞|🛰️|☕|⚙️|🔧|🚨|⚠️|🛠️|📄) ?)?\\[([a-z-]+)\\](\\[ERROR\\]|\\[WARN\\])? ?\\n?([\\s\\S]*)$/u;"),
    # kunci cache R42
    ("      res.writeHead(302, { Location: '/?v=R40', 'Cache-Control': 'no-store, max-age=0' }); return res.end();",
     "      res.writeHead(302, { Location: '/?v=R42', 'Cache-Control': 'no-store, max-age=0' }); return res.end();"),
    # config save / error
    ("        LOG('config save · ' + Object.keys(obj).length + ' section · process restart to apply'); /* r37 kaya -> r41 */",
     "        LOG('config save SUCCESS!!! · section:' + Object.keys(obj).length + ' — process restart to apply'); /* r42 */"),
    ("        LOGE('config error: ' + ((e && e.message) || e));",
     "        LOGE('config save FAILED!!! · ' + ((e && e.message) || e) + ' — config rejected to keep services alive');"),
    # restart
    ("    LOG('restart · process.exit(0) · node stop · wait 2000ms · start again'); /* r37 kaya -> r41: urutan jelas */",
     "    LOG('restart SUCCESS!!! · node stop · wait 2000ms · start again'); /* r42 */"),
    # panel bind
    ("""    LOG("debug online on :" + CFGD.port + " · console · report" + (CFGD.token ? " · token" : "") + "\\npanel web console · log + config + restart"); /* r37 kaya -> r41: isi panel disebut */""",
     """    LOG("debug online · :" + CFGD.port + " · folder debug" + (CFGD.token ? " · token" : "") + " — 5 server report log here · log save in folder debug", 'SISTEM'); /* r42: format contoh owner */"""),
    ("    LOGV(\"debug :\" + CFGD.port + \" EADDRINUSE · port used by previous process · wait 2000ms · Retry \" + __panelTries); /* r37 kaya -> r41: sebab EADDRINUSE dijelaskan */",
     "    LOGV(\"debug :\" + CFGD.port + \" EADDRINUSE · port used by previous process · wait 2000ms · Retry \" + __panelTries, 'SISTEM');"),
    ("    LOGE('debug listen failed: ' + e.message);",
     "    LOGE('debug listen FAILED!!! · ' + e.message + ' — panel web console not online', 'SISTEM');"),
    # report receiver
    ("  rpt.on('error', function (e) { if (!__rptReady) LOGE(':' + RPORT + ' listen failed: ' + e.message); });",
     "  rpt.on('error', function (e) { if (!__rptReady) LOGE('debug report :' + RPORT + ' listen FAILED!!! · ' + e.message + ' — client report fail'); });"),
    ("  LOGV(\"debug online on :\" + RPORT + \" · http client report\\nreceive game client error → panel log\"); /* r37 kaya -> r41: alur laporan dijelaskan */",
     "  LOGV(\"debug online · :\" + RPORT + \" · http client report — receive game client error → panel log\", 'SISTEM'); /* r42 */"),
    # js-error
    ("""          LOGE('[' + kind + '] ' + msg + (src ? ' @ ' + src.split('/').pop() : '') +
            (stack ? '\\n' + stack : '') + '\\njs-error full: ' + body);""",
     """          LOGE('js-error FAILED!!! · kind:' + kind + ' · ' + msg + (src ? ' @ ' + src.split('/').pop() : '') +
            (stack ? '\\n' + stack : '') + '\\njs-error full: ' + body);"""),
    # client report
    ("      LOG('client report ' + req.url + ' · ' + body.length + 'B · from game client'); /* r41 */",
     "      LOG('client report SUCCESS!!! · url:' + req.url + ' · bytes:' + body.length + ' — from game client');"),
    ("      LOGV('client report ' + req.url + ' · ' + body.length + 'B · from game client'); /* r41 */",
     "      LOGV('client report SUCCESS!!! · url:' + req.url + ' · bytes:' + body.length + ' — from game client');"),
])

# ================================================================ main-server/user/enterGame.js
patch('main-server/user/enterGame.js', [
    ("  var out = ic + ' ' + flat;",
     "  var out = ic + ' [ main-server ] ' + flat; /* r42: label body — format contoh owner */"),
    ("""  entlog('user.enterGame · userId=' + userId + ' · result.ret:0 · ' + (Date.now() - t0) + 'ms · OK · ' + (bytes / 1024).toFixed(1) + 'KB · ' +
    'field=' + Object.keys(r).length + ' · data=' + (79 - missing.length) + '/79' + /* r40: RAPI 2 baris TANPA debug internal (owner: "kenapa log.txt ada debug log? .. ini tidak rapi!!") — L1 status format handler.process WIRE, L2 data; detail kontrak hanya di baris WARN terpisah */
    ' · ERROR_TYPE=' + bad.length + ' · ERROR_INVALID=' + fvBad.length + ' · ERROR_STATE_ERROR=' + orderBad.length +
    '\\nnewUser=' + (r.newUser ? 'true' : 'false') +
    ' · hero=[' + heroDesc.join(', ') + ']' +
    ' · curMainTask=[' + taskKeys.join(',') + (st.curMainTask[String(MAIN_TASK_FIRST)] ? '→' + st.curMainTask[String(MAIN_TASK_FIRST)]._targetCount : '') + ']' +
    ' · level=' + (lvl === undefined ? '?' : lvl) +
    ' · item.102=' + (st.totalProps._items['102'] || {})._num +
    ' · item.131=' + (st.totalProps._items['131'] || {})._num +
    ' · lastTeam=' + Object.keys(st.lastTeam._lastTeamInfo || {}).length +
    ' · hangup._curLess=' + st.hangup._curLess +
    ' · __ver=28', false);""",
     """  /* r42 — FORMAT CONTOH OWNER: "⚔️ [ main-server ] user.enterGame SUCCESS!!! · userId:1001 ·
     45ms · newUser:false · hero:[1205 lvl1] · curMainTask:[6001→10102] · level:1 — player enter
     game" — L1 persis contoh; L2 rincian kontrak tetap ada (owner r40: rincian jangan dipotong);
     kontrak error = baris ⚠️ terpisah di bawah. */
  entlog('user.enterGame SUCCESS!!! · userId:' + userId + ' · ' + (Date.now() - t0) + 'ms' +
    ' · newUser:' + (r.newUser ? 'true' : 'false') +
    ' · hero:[' + heroDesc.join(', ') + ']' +
    ' · curMainTask=[' + taskKeys.join(',') + (st.curMainTask[String(MAIN_TASK_FIRST)] ? '→' + st.curMainTask[String(MAIN_TASK_FIRST)]._targetCount : '') + ']' +
    ' · level:' + (lvl === undefined ? '?' : lvl) +
    ' — player enter game' +
    '\\nfield:' + Object.keys(r).length + ' · data:' + (79 - missing.length) + '/79 · ' + (bytes / 1024).toFixed(1) + 'KB' +
    ' · item.102:' + (st.totalProps._items['102'] || {})._num +
    ' · item.131:' + (st.totalProps._items['131'] || {})._num +
    ' · lastTeam:' + Object.keys(st.lastTeam._lastTeamInfo || {}).length +
    ' · hangup._curLess:' + st.hangup._curLess +
    ' · __ver:28', false);"""),
    ("    entlog('user.enterGame ERROR_DATA_NO_FIND: ' + missing.join(', '), true);",
     "    entlog('user.enterGame ERROR_DATA_NO_FIND · ' + missing.join(', ') + ' — enterGame 79 field check · client data fail', true);"),
    ("    entlog('user.enterGame ERROR_TYPE: ' + bad.slice(0, 12).map(consumerHint).join(' | ') + (bad.length > 12 ? ' | … +' + (bad.length - 12) : ''), true);",
     "    entlog('user.enterGame ERROR_TYPE · ' + bad.slice(0, 12).map(consumerHint).join(' | ') + (bad.length > 12 ? ' | … +' + (bad.length - 12) : '') + ' — enterGame data type check · client data fail', true);"),
    ("    entlog('user.enterGame ERROR_INVALID: ' + fvBad.join(' | '), true);",
     "    entlog('user.enterGame ERROR_INVALID · ' + fvBad.join(' | ') + ' — enterGame value check · client data fail', true);"),
    ("    entlog('user.enterGame ERROR_STATE_ERROR: ' + orderBad.join(', '), true);",
     "    entlog('user.enterGame ERROR_STATE_ERROR · ' + orderBad.join(', ') + ' — enterGame field order check · client data fail', true);"),
])

print('Bagian 2 selesai.')
