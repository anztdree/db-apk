import io

BASE = '/home/z/my-project/REBULD-apk/server/'

ICON_OLD = io.open('/home/z/my-project/scripts/.icon_old.txt', encoding='utf-8').read()
ICON_NEW = io.open('/home/z/my-project/scripts/.icon_new.txt', encoding='utf-8').read()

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
    ("rpt.on('error', function (e) { if (!__rptReady) LOGE(':' + RPORT + ' listen failed: ' + e.message); });",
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

print('Bagian c selesai.')