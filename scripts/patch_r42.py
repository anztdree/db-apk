#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""patch_r42.py — FORMAT LOG BARU (contoh owner ronde-42).

Contoh owner:
  process       🚀 [ SISTEM ] server start SUCCESS!!! · VERSION:v4.9.4-20261221 · pid:7725 · ...
  resource      ✅ [ resource ] game file server :9000 online SUCCESS!!! · ...
  login-server  🎫 [ login-server ] online · serverurl:http://127.0.0.1:9001 · verify:false (login check off) · ready: ... — first socket every game client open
  main-server   ⚔️ [ main-server ] user.enterGame SUCCESS!!! · userId:1001 · 45ms · ... — player enter game
  main-server   🚨 [ main-server ] friend.friendServerAction FAILED!!! · userId:1001 · ret:5 · ERROR_INVALID_COMMAND · ShowErrorTips · 1ms — no handler in server · client show error tips
  dungeon       ⚔️ [ dungeon-server ] ########BattleStart#########<epoch> · teamDungeonTeam · userId:1001 — dungeon battle start · team ready

Perubahan:
  1. Kategori baru: 'process' (host/SISTEM) + 'resource' (:9000) — tag lama 'game' untuk host diganti.
  2. Body ber-label: "IKON [ LABEL ] pesan" (LABEL = SISTEM/resource/nama server).
  3. Marker SUCCESS!!! / FAILED!!! + pasangan k:v + ekor " — sebab-akibat".
  4. rpc tanpa handler: SATU entri 🚨 FAILED!!! pertama (dengan ms, dari logger handler.process);
     ulangan = baris dim. makeDispatch tidak menulis lagi (hanya menandai __MISSFRESH).
  5. BattleStart/BattleEnd (format contoh owner) di dungeon-server saat startBattle /
     queryBattleRecord sukses (socket + httpReqHandler).
  6. Panel: kategori process/resource berwarna, ikon 🛠️/📄, klasifikasi rpc/net dari pesan
     setelah label, Network tab parse format baru, kunci cache ?v=R42.
"""
import sys, io

BASE = '/home/z/my-project/REBULD-apk/server/'

def patch(path, pairs, optional=()):
    with io.open(BASE + path, 'r', encoding='utf-8') as f:
        src = f.read()
    applied, skipped = 0, []
    for old, new in pairs:
        n = src.count(old)
        if n == 0:
            if old in optional:
                skipped.append(old[:60]); continue
            raise SystemExit('GAGAL [%s] tidak ditemukan (%d):\n---\n%s\n---' % (path, n, old))
        if n > 1:
            raise SystemExit('GAGAL [%s] %d kemunculan (harus 1):\n---\n%s\n---' % (path, n, old))
        src = src.replace(old, new)
        applied += 1
    with io.open(BASE + path, 'w', encoding='utf-8') as f:
        f.write(src)
    print('OK %-32s %d replace%s' % (path, applied, (' · skip ' + str(len(skipped))) if skipped else ''))

# ---------------------------------------------------------------- ikon baru (7 file)
ICON_OLD = """function ICON(line, sev, tag) {
  if (sev === 'ERROR') return /\\[onerror\\]|\\[unhandledrejection\\]|\\[console\\.error\\]|js-error full/.test(line) ? '🐞' : '🚨'; /* r36: 🚨 error gaya r31, 🐞 bug klien */
  if (sev === 'WARN') return '⚠️';
  if (/^handler\\.process/.test(line)) return '⚔️';
  if (/^httpReqHandler/.test(line)) return '📨';
  if (/client loading|^http |^GET |^POST /.test(line)) return '🌐';
  if (/^connect/.test(line)) return '🔌';
  if (/^disconnect/.test(line)) return '🔌';
  if (/verify/.test(line)) return '🎫';
  if (/stub-arsip/.test(line)) return '🧹';
  if (/^VERSION=/.test(line)) return '🚀'; /* header proses = start */
  if (/:90\\d\\d · /.test(line)) return '✅'; /* layanan :900x naik */
  if (/online|ready|listen/.test(line)) return '✅';
  if (/start/i.test(line)) return '🚀';
  if (/busy|wait|retry/i.test(line)) return '⏳';
  return { 'chat-server': '💬', 'dungeon-server': '🏰', 'sdk-server': '🛰️', 'login-server': '🎫' }[tag] || '⚙️';
}"""

ICON_NEW = """/* r42 — IKON dari ISI PESAN (format contoh owner: "🚀 [ SISTEM ] server start SUCCESS!!! · …",
   "🎫 [ login-server ] online · …", "⚔️ [ main-server ] user.enterGame SUCCESS!!! · …").
   Marker SUCCESS!!!/FAILED!!! = keluarga rpc → ikon per server; keputusan r34 tetap. */
var SVRICO = { 'login-server': '🎫', 'main-server': '⚔️', 'chat-server': '💬', 'dungeon-server': '⚔️',
  'sdk-server': '🛰️', 'debug': '🛠️', 'process': '⚙️', 'resource': '📄' };
function ICON(line, sev, tag) {
  if (sev === 'ERROR') return /\\[onerror\\]|\\[unhandledrejection\\]|\\[console\\.error\\]|js-error full/.test(line) ? '🐞' : '🚨';
  if (sev === 'WARN') return '⚠️';
  if (/^server start/.test(line)) return '🚀';
  if (/^post error/.test(line)) return '⚙️';
  if (/^stub-arsip|harvest\\.pack/.test(line)) return '🧹';
  if (/^debug online/.test(line)) return '🛠️';
  if (/^game file server/.test(line)) return '✅';
  if (/^GET |^POST /.test(line)) return '📄';
  if (/^http /.test(line)) return '🌐';
  if (/^connect /.test(line) || /^server disconnect/.test(line) || /^disconnect/.test(line)) return '🔌';
  if (/^loginchecknative|^verify /.test(line)) return '🎫';
  if (/^online /.test(line)) return '🎫';
  if (/^########Battle/.test(line)) return '⚔️';
  if (/ SUCCESS!!!| FAILED!!!/.test(line)) return SVRICO[tag] || '⚙️';
  if (/wait|Retry/.test(line)) return '⏳';
  if (/^exit |^SIGTERM|^SIGINT/.test(line)) return '⚙️';
  return SVRICO[tag] || '⚙️';
}"""

# ---------------------------------------------------------------- 4 WIRE
def wire(name, tails, u_line, online_new, extra=()):
    pairs = [
        (ICON_OLD, ICON_NEW),
        # label body LOG/LOGE/LOGW/LOGV
        ("  var ic = ICON(line, isErr ? 'ERROR' : '', __COMP__); /* r36fix: sekali, sebelum prepend */\n  line = ic + ' ' + line; /* R34: ikon semantik di pesan */",
         "  var ic = ICON(line, isErr ? 'ERROR' : '', __COMP__); /* r36fix: sekali, sebelum prepend */\n  line = ic + ' [ ' + __COMP__ + ' ] ' + line; /* r42: label body — format contoh owner \"🎫 [ login-server ] …\" */"),
        ("function LOGE(line) { // error eksplisit — 🐞/🚨 di judul (r36 gaya r31) + ikon semantik di pesan\n  var ic = ICON(line, 'ERROR', __COMP__);\n  line = ic + ' ' + line;",
         "function LOGE(line) { // error eksplisit — 🐞/🚨 di judul (r36 gaya r31) + ikon semantik di pesan\n  var ic = ICON(line, 'ERROR', __COMP__);\n  line = ic + ' [ ' + __COMP__ + ' ] ' + line;"),
        ("function LOGW(line) { // peringatan — ⚠️ di judul (r36 gaya r31) + di pesan\n  var ic = ICON(line, 'WARN', __COMP__);\n  line = ic + ' ' + line;",
         "function LOGW(line) { // peringatan — ⚠️ di judul (r36 gaya r31) + di pesan\n  var ic = ICON(line, 'WARN', __COMP__);\n  line = ic + ' [ ' + __COMP__ + ' ] ' + line;"),
        ("function LOGV(line) { // verbose — [V] dilepas (r17) · ikon r34 di depan pesan\n  var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000), ts = (\"0\" + d.getUTCHours()).slice(-2) + \":\" + (\"0\" + d.getUTCMinutes()).slice(-2) + \":\" + (\"0\" + d.getUTCSeconds()).slice(-2);\n  var ic = ICON(line, '', __COMP__);\n  line = ic + ' ' + line;",
         "function LOGV(line) { // verbose — [V] dilepas (r17) · ikon r34 di depan pesan\n  var off = parseInt(process.env.MOD_TZOFF || '0', 10), d = new Date(Date.now() + off * 60000), ts = (\"0\" + d.getUTCHours()).slice(-2) + \":\" + (\"0\" + d.getUTCMinutes()).slice(-2) + \":\" + (\"0\" + d.getUTCSeconds()).slice(-2);\n  var ic = ICON(line, '', __COMP__);\n  line = ic + ' [ ' + __COMP__ + ' ] ' + line;"),
        # makeDispatch: tandai miss baru (logger handler.process yang mencetak)
        ("""        if (!global.__MISSSEEN[key]) {
          global.__MISSSEEN[key] = true;
          LOGE('type=' + type + ' action=' + action + ' ret=5 ERROR_INVALID_COMMAND · ShowErrorTips');
        }""",
         """        if (!global.__MISSSEEN[key]) {
          global.__MISSSEEN[key] = true;
          global.__MISSFRESH = key; /* r42: entri 🚨 FAILED!!! pertama dicetak logger handler.process (dengan ms) — bukan di sini */
        }"""),
        # TAILP per server
        ("  function pkt(msg) { return (msg && msg.type) + \".\" + (msg && msg.action); }",
         "  function pkt(msg) { return (msg && msg.type) + \".\" + (msg && msg.action); }\n"
         "  /* r42 — ekor per rpc (format contoh owner: \"— server list send to client\") —\n"
         "     kata dari contoh owner + main.min.js; per server (blok WIRE tetap salinan). */\n"
         "  var TAILP = " + tails + ";"),
        # clientError + connection_error
        ("    hs.on('clientError', function (e, sk) { LOGE('http clientError · request broken: ' + ((e && e.message) || e)); /* r41: sebab jelas */ try { sk.end('400'); } catch (x) { } });",
         "    hs.on('clientError', function (e, sk) { LOGE('clientError FAILED!!! · ' + ((e && e.message) || e) + ' — request broken'); try { sk.end('400'); } catch (x) { } });"),
        ("      LOGE('engine.io connection_error code=' + err.code + ' · ' + err.message + (err.context ? ' · ' + JSON.stringify(err.context).slice(0, 160) : ''));",
         "      LOGE('engine.io connection_error FAILED!!! · code:' + err.code + ' · ' + err.message + (err.context ? ' · ' + JSON.stringify(err.context).slice(0, 160) : '') + ' — engine.io fail · client not connected');"),
        # connect
        ("      LOG('connect id=' + s.id + ' · socket open · clientsCount=' + io.engine.clientsCount + (opts.verify ? ' · verify on' : ' · verify=false') + ' · session start'); /* r41: kaya — owner: baris log jangan minimalis */",
         "      LOG('connect id:' + s.id + ' · socket open · session start'); /* r42: format contoh owner — clientsCount di baris disconnect */"),
        # verify
        ("          if (ok) { if (global.MODSTATS) global.MODSTATS.verifyOk++; LOG('verify ret=0 id=' + s.id + ' · security clear · request open'); /* r41: arti ret=0 dijelaskan */ }",
         "          if (ok) { if (global.MODSTATS) global.MODSTATS.verifyOk++; LOG('verify ret:0 SUCCESS!!! · id:' + s.id + ' — security clear · request open'); }"),
        ("          else { if (global.MODSTATS) global.MODSTATS.verifyFail++; LOGE('verify ret=2 id=' + s.id + ' · security check FAILED · disconnect now'); /* r41: sebab + akibat */ s.disconnect(true); }",
         "          else { if (global.MODSTATS) global.MODSTATS.verifyFail++; LOGE('verify ret:2 FAILED!!! · id:' + s.id + ' — security check FAILED · disconnect now'); s.disconnect(true); }"),
        # handler.process catch
        ("          LOGE('handler.process error ' + pkt(msg) + ': ' + ((e && e.stack) || e));",
         "          LOGE(pkt(msg) + ' FAILED!!! · handler error · ' + ((e && e.message) || e) + '\\n' + ((e && e.stack) || e));"),
        # handler.process logger
        (u_line + "\n        if (errc > 0 && resp.ret !== 5) LOGW('handler.process ' + pkt(msg) + ' · userId=' + __u + ' · result.ret:' + resp.ret + ' · errorCode:' + errc + ' · ' + (Date.now() - t0) + 'ms' + note);\n        else LOGV('handler.process ' + pkt(msg) + ' · userId=' + __u + ' · result.ret:' + resp.ret + ' · ' + (Date.now() - t0) + 'ms' + note + (resp.ret === 5 ? ' · ERROR_INVALID_COMMAND' : ''));",
         u_line + "\n"
         "        var __ms = Date.now() - t0, __pk = pkt(msg);\n"
         "        /* r42 — FORMAT BARIS = contoh owner (\"⚔️ [ main-server ] user.enterGame SUCCESS!!! ·\n"
         "           userId:1001 · 45ms — player enter game\" / \"🚨 [ main-server ] friend.friendServerAction\n"
         "           FAILED!!! · userId:1001 · ret:5 · ERROR_INVALID_COMMAND · ShowErrorTips · 1ms — no\n"
         "           handler in server · client show error tips\") — panggilan pertama tanpa handler = entri\n"
         "           🚨 (waktu diukur logger); ulangan = baris dim (MODSTATS.missing tetap dihitung). */\n"
         "        if (resp.ret === 5) {\n"
         "          if (global.__MISSFRESH === __pk) {\n"
         "            global.__MISSFRESH = null;\n"
         "            LOGE(__pk + ' FAILED!!! · userId:' + __u + ' · ret:5 · ERROR_INVALID_COMMAND · ShowErrorTips · ' + __ms + 'ms — no handler in server · client show error tips');\n"
         "          } else {\n"
         "            LOGV(__pk + ' · userId:' + __u + ' · ret:5 · ERROR_INVALID_COMMAND · ' + __ms + 'ms — no handler in server');\n"
         "          }\n"
         "        } else if (errc > 0) {\n"
         "          LOGW(__pk + ' FAILED!!! · userId:' + __u + ' · ret:' + resp.ret + ' · errorCode:' + errc + ' · ' + __ms + 'ms' + note + ' — client show error tips');\n"
         "        } else {\n"
         "          LOG(__pk + ' SUCCESS!!! · userId:' + __u + ' · ' + __ms + 'ms' + note + (TAILP[__pk] ? ' — ' + TAILP[__pk] : ''));\n"
         "          if (__pk === 'teamDungeonTeam.startBattle') LOG('########BattleStart#########' + Date.now() + ' · teamDungeonTeam · userId:' + __u + ' — dungeon battle start · team ready'); /* r42: contoh owner */\n"
         "          if (__pk === 'teamDungeonTeam.queryBattleRecord') LOG('########BattleEnd#########' + Date.now() + ' · SUCCESS!!! · userId:' + __u + ' — battle end · result send to client'); /* r42: contoh owner */\n"
         "        }"),
        # disconnect + socket error
        ("""      s.on('disconnect', function () {
        if (global.MODSTATS && global.MODSTATS.conn > 0) global.MODSTATS.conn--;
        var dur = Math.floor((Date.now() - since) / 1000);
        LOG('disconnect id=' + s.id + ' · session ' + (Date.now() - since) + 'ms · clientsCount=' + io.engine.clientsCount + ' · socket close'); /* r41: lama sesi + akhir jelas */
      });
      s.on('error', function (e) { LOGE('socket error id=' + s.id + ' · connection fail: ' + e); /* r41: label sebab */ });""",
         """      s.on('disconnect', function (reason) {
        if (global.MODSTATS && global.MODSTATS.conn > 0) global.MODSTATS.conn--;
        LOG('server disconnect reason · id:' + s.id + ' · session:' + (Date.now() - since) + 'ms · clientsCount:' + io.engine.clientsCount + ' — ' + (reason === 'transport close' || reason === 'transport error' ? 'client close socket · server ready for next connect' : 'socket close · server ready for next connect')); /* r42: "server disconnect reason" verbatim main.min.js (format contoh owner) */
      });
      s.on('error', function (e) { LOGE('socket error FAILED!!! · id:' + s.id + ' · ' + e + ' — connection fail'); });"""),
        # attachHttp
        ("      if (path !== '/' && path !== '') { LOGV('http 404 ' + req.method + ' ' + path + ' · no file at path · request fail'); /* r41: arti 404 */ res.writeHead(404); return res.end('404'); }",
         "      if (path !== '/' && path !== '') { LOGV('http ' + req.method + ' ' + path + ' · 404 · FAILED!!! — no file at path · request fail'); res.writeHead(404); return res.end('404'); }"),
        ("""        if (global.MODSTATS) global.MODSTATS.http++;
        var ecH; try { ecH = JSON.parse(resp.data).errorCode; } catch (e) { }
        LOG('httpReqHandler ' + (payload ? pkt(payload) : '') + ' · result.ret:' + resp.ret + ' · ' + (Date.now() - t0) + 'ms' +
          (resp.ret === 5 ? ' · ERROR_INVALID_COMMAND' : ecH > 0 ? ' · errorCode:' + ecH : ''));""",
         """        if (global.MODSTATS) global.MODSTATS.http++;
        var ecH; try { ecH = JSON.parse(resp.data).errorCode; } catch (e) { }
        var __pk2 = payload ? pkt(payload) : '', __u2 = (payload && (payload.userId || payload.uid || payload.accountToken)) || '-', __ms2 = Date.now() - t0;
        if (resp.ret === 5) {
          if (global.__MISSFRESH === __pk2) {
            global.__MISSFRESH = null;
            LOGE(__pk2 + ' FAILED!!! · userId:' + __u2 + ' · ret:5 · ERROR_INVALID_COMMAND · ShowErrorTips · ' + __ms2 + 'ms — no handler in server · client show error tips');
          } else {
            LOGV(__pk2 + ' · userId:' + __u2 + ' · ret:5 · ERROR_INVALID_COMMAND · ' + __ms2 + 'ms — no handler in server');
          }
        } else if (ecH > 0) {
          LOGW(__pk2 + ' FAILED!!! · userId:' + __u2 + ' · ret:' + resp.ret + ' · errorCode:' + ecH + ' · ' + __ms2 + 'ms — client show error tips');
        } else {
          LOG(__pk2 + ' SUCCESS!!! · userId:' + __u2 + ' · ' + __ms2 + 'ms' + (TAILP[__pk2] ? ' — ' + TAILP[__pk2] : ''));
          if (__pk2 === 'teamDungeonTeam.startBattle') LOG('########BattleStart#########' + Date.now() + ' · teamDungeonTeam · userId:' + __u2 + ' — dungeon battle start · team ready');
          if (__pk2 === 'teamDungeonTeam.queryBattleRecord') LOG('########BattleEnd#########' + Date.now() + ' · SUCCESS!!! · userId:' + __u2 + ' — battle end · result send to client');
        }"""),
        # online baris komponen
        online_new,
    ]
    pairs.extend(extra)
    patch(name, pairs)

U_LOGIN = "        var __u = (msg && (msg.userId || msg.uid || msg.accountToken)) || '-';"
U_STD = "        var __u = (msg && (msg.userId || msg.uid)) || '-';"

wire('login-server/index.js',
     "{ 'User.GetServerList': 'server list send to client', 'User.LoginAnnounce': 'login announce send to client', 'User.SaveHistory': 'login history save' }",
     U_LOGIN,
     ("W.attach(hs, { name: 'login-server', verify: false, dispatch: dispatch });\nhs.on('error', function (e) { LOGE('login-server listen failed: ' + e.message); });\nhs.listen(CFGD.port, CFGD.host || '127.0.0.1', function () {\n  LOG('login-server online on :' + CFGD.port + ' · verify=false · login · serverList\\nserverList + LoginAnnounce + SaveHistory + loginchecknative · first socket of game'); /* r37 kaya -> r41: baris kedua = daftar tugas nyata (owner: jangan minimalis) */\n});",
      "W.attach(hs, { name: 'login-server', verify: false, dispatch: dispatch });\nhs.on('error', function (e) { LOGE('login-server listen FAILED!!! · ' + e.message + ' — login server not online'); });\nhs.listen(CFGD.port, CFGD.host || '127.0.0.1', function () {\n  LOG('online · serverurl:http://' + (CFGD.host || '127.0.0.1') + ':' + CFGD.port + ' · verify:false (login check off) · ready: User.GetServerList + User.LoginAnnounce + User.SaveHistory + loginchecknative — first socket every game client open'); /* r42: format contoh owner */\n});"),
     extra=[
        # loginchecknative
        ("    var body = { code: 0, msg: '', osType: 'Android',",
         "    var t0w = Date.now();\n    var body = { code: 0, msg: '', osType: 'Android',"),
        ("    LOG('loginchecknative user=' + (q.username || '?') + ' uid=' + (q.uid || '?') + ' · 200 code:0 · web login check done'); /* r41: arti code:0 */",
         "    LOG('loginchecknative SUCCESS!!! · user:' + (q.username || '?') + ' · uid:' + (q.uid || '?') + ' · code:0 · ' + (Date.now() - t0w) + 'ms — web login check done · client get session'); /* r42: format contoh owner */"),
        ("  if (u !== '/favicon.ico') LOG('http ' + req.method + ' ' + u + ' · 404');",
         "  if (u !== '/favicon.ico') LOGV('http ' + req.method + ' ' + u + ' · 404 · FAILED!!! — no file at path · request fail');"),
     ])

wire('main-server/index.js',
     "{} /* main-server: baris sukses polos — persis contoh owner (backpack.plus · teamInfo · market) */",
     U_STD,
     ("W.attach(hs, { name: 'main-server', verify: true, dispatch: dispatch });\nhs.on('error', function (e) { LOGE('main-server listen failed: ' + e.message); });\nhs.listen(CFGD.port, CFGD.host || '127.0.0.1', function () {\n  LOG('main-server online on :' + CFGD.port + ' · verify=true · user.enterGame · backpack.plus\\nuser.enterGame + backpack + friend + hero + team + battle · every user request start here'); /* r37 kaya -> r41: baris kedua = wilayah rpc nyata */\n});",
      "W.attach(hs, { name: 'main-server', verify: true, dispatch: dispatch });\nhs.on('error', function (e) { LOGE('main-server listen FAILED!!! · ' + e.message + ' — main server not online'); });\nhs.listen(CFGD.port, CFGD.host || '127.0.0.1', function () {\n  LOG('online · serverurl:http://' + (CFGD.host || '127.0.0.1') + ':' + CFGD.port + ' · verify:true (login check on) · ready: user.enterGame + backpack.plus + friend + hero + teamInfo + market — every user request start here'); /* r42: format contoh owner */\n});"),
     extra=[
        ("var hs = HTTP.createServer(function (req, res) { if (hs._httpHandled) return; LOGV('🌐 http ' + req.method + ' ' + (req.url || '/') + ' → 404 · no file at path'); /* r41: arti 404 */ res.writeHead(404); res.end(); });",
         "var hs = HTTP.createServer(function (req, res) { if (hs._httpHandled) return; LOGV('http ' + req.method + ' ' + (req.url || '/') + ' · 404 · FAILED!!! — no file at path · request fail'); res.writeHead(404); res.end(); });"),
     ])

wire('chat-server/index.js',
     "{ 'chat.login': 'client join room · channel message ready', 'joinRoom': 'client join room · channel message ready', 'sendMsg': 'message send to channel', 'getRecord': 'chat record send to client' }",
     U_STD,
     ("W.attach(hs, { name: 'chat-server', verify: true, dispatch: dispatch });\nhs.on('error', function (e) { LOGE('chat-server listen failed: ' + e.message); });\nhs.listen(CFGD.port, CFGD.host || '127.0.0.1', function () {\n  LOG('chat-server online on :' + CFGD.port + ' · verify=true · chat.login · sendMsg\\nchat.login + joinRoom + sendMsg · room + channel message'); /* r37 kaya -> r41: baris kedua = wilayah rpc nyata */\n});",
      "W.attach(hs, { name: 'chat-server', verify: true, dispatch: dispatch });\nhs.on('error', function (e) { LOGE('chat-server listen FAILED!!! · ' + e.message + ' — chat server not online'); });\nhs.listen(CFGD.port, CFGD.host || '127.0.0.1', function () {\n  LOG('online · serverurl:http://' + (CFGD.host || '127.0.0.1') + ':' + CFGD.port + ' · verify:true (login check on) · ready: chat.login + joinRoom + sendMsg — room + channel message socket'); /* r42: format contoh owner */\n});"),
     )

wire('dungeon-server/index.js',
     "{ 'teamDungeonTeam.startBattle': 'dungeon battle request open · team data send', 'teamDungeonTeam.clientConnect': 'dungeon client connect · team ready', 'teamDungeonTeam.queryTodayMap': 'dungeon today map send to client', 'teamDungeonTeam.queryRobot': 'dungeon robot team send to client', 'teamDungeonTeam.queryHistoryMap': 'dungeon history map send to client', 'teamDungeonTeam.queryUserTeam': 'dungeon team data send to client', 'teamDungeonTeam.queryBattleRecord': 'battle record send to client' }",
     U_STD,
     ("W.attach(hs, { name: 'dungeon-server', verify: true, dispatch: dispatch });\nhs.on('error', function (e) { LOGE('dungeon-server listen failed: ' + e.message); });\nhs.listen(CFGD.port, CFGD.host || '127.0.0.1', function () {\n  LOG('dungeon-server online on :' + CFGD.port + ' · verify=true · teamDungeonTeam\\nteamDungeonTeam + teamDungeonGame · dungeon battle request from game'); /* r37 kaya -> r41: baris kedua = wilayah rpc nyata */\n});",
      "W.attach(hs, { name: 'dungeon-server', verify: true, dispatch: dispatch });\nhs.on('error', function (e) { LOGE('dungeon-server listen FAILED!!! · ' + e.message + ' — dungeon server not online'); });\nhs.listen(CFGD.port, CFGD.host || '127.0.0.1', function () {\n  LOG('online · serverurl:http://' + (CFGD.host || '127.0.0.1') + ':' + CFGD.port + ' · verify:true (login check on) · ready: teamDungeonTeam + teamDungeonGame — dungeon battle request from game client'); /* r42: format contoh owner */\n});"),
     extra=[
        ("var hs = HTTP.createServer(function (req, res) { if (hs._httpHandled) return; LOGV('🌐 http ' + req.method + ' ' + (req.url || '/') + ' → 404 · no file at path'); /* r41: arti 404 */ res.writeHead(404); res.end(); });",
         "var hs = HTTP.createServer(function (req, res) { if (hs._httpHandled) return; LOGV('http ' + req.method + ' ' + (req.url || '/') + ' · 404 · FAILED!!! — no file at path · request fail'); res.writeHead(404); res.end(); });"),
     ])

print('WIRE selesai.')
