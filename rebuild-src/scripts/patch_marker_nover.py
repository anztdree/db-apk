#!/usr/bin/env python3
# PATCH MARKER DEX — NUANSA NATURAL TANPA LABEL VERSI (arahan owner persis:
#   "kalau sudah paham rebuild.. baik apk atau logger mohon jangan pakai versi
#    . kita butuh nuansa Natural").
#
# Round log-natural (readme ## 96, komplain owner uji device):
#   1. LOG GAK ADA PEMISAHAN  — TIDAK ada tag [ BAGIAN ] di render, TIDAK ada
#      tab/panel di monitor site; baris = `HH:MM icon pesan` (field bagian
#      tetap ada di NDJSON sebagai metadata, render tidak menampilkannya).
#   2. LOG MUNCUL APA YANG TERJADI — TIDAK ada baris pemburu/penafsir:
#      watcher 🎯 pasca-ACK enterGame DIHAPUS SELURUHNYA (scheduleEnterGameWatcher/
#      enterGameWatchFire/watchLine), watchdog N1/N2 + WAIT/WAIT0/TARGET/NOTE
#      DIHAPUS, dekori 🧠 (brain) DIHAPUS dari semua jalur (challenge verify,
#      LoginAck, poll GET, migrasi). Yang tersisa = fakta server sendiri.
#   3. PORT INTERNAL 9527/9530 TIDAK ADA DI LOG — banner bind untuk dua port
#      itu tidak pernah dicetak (internal listener tetap jalan); /wire dan
#      LIVE PORTS melewatkannya; QHinfo (kawat client) tetap utuh.
#   4. BAHASA LOG = INGGRIS — kosakata Mandarin HANYA string main.min.js
#      (网络已连接，等待验证 via capture console; 跳转 tidak dipalsukan).
#   5. ERROR TIDAK SENYAP — LoggerCore.internalError + scanError latch tetap.
#
# KONTRAK MEKANISME:
#   1. GATE KONTRAK STRING  — fitur wajib harus ada di dex; ada yang
#      hilang = build BERHENTI (bukan di device owner).
#   2. TERLARANG            — penanda versi v18..v37, span ver, banner
#      #CONFIG-BIN/#SDK-SERVER, string watcher 🎯/🧠, kata Indonesia di
#      teks log (terima/kirim/AKTIF/berisi/...).
#   3. VERIFIKASI STRUKTUR  — header dex sesuai SPEC (adler32 @8, SHA-1
#      @12, file_size, header_size, endian_tag, map_list sampai EOF).
#
# PETA PORT (kamus main.min.js — TIDAK berubah):
#   LOGGER 4000 (fallback 4001) · CONFIG 5050 · LOGIN 5051 · MAIN 5052
#   · CHAT 5053 · DUNGEON 5054. Internal (tidak diumumkan): 9527/9530.
#   9528 MATI — terlarang.
import struct, sys, hashlib, zlib

IN  = sys.argv[1] if len(sys.argv) > 1 else '/tmp/nover/dexout/classes.dex'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/nover/dexout/classes2.dex'

d = open(IN, 'rb').read()
assert d[:4] == b'dex\n', 'bukan dex'

# ---- 1. TERLARANG: penanda versi + span ver + banner ber-versi ----
for ban in (b'v18', b'v19', b'v20', b'v21', b'v22', b'v23', b'v24', b'v25',
            b'v26', b'v27', b'v28', b'v29', b'v30', b'v31', b'v32', b'v33',
            b'v34', b'v35', b'v36', b'v37'):
    assert ban not in d, 'penanda versi masih ada di dex (harus natural): ' + ban
assert b'id=ver>' not in d, 'span ver masih ada di dashboard (harus natural)'
assert b'MOD-LOCALSERVER v' not in d, 'banner/BOOT/crash masih membawa versi'
assert d.count(b'MOD-LOCALSERVER') == 3, \
    'MOD-LOCALSERVER harus 3 (banner + BOOT + crash): %d' % d.count(b'MOD-LOCALSERVER')

# ---- 2. TERLARANG round log-natural ----
for ban in (
    b'9528',                      # CDN lama MATI
    b'#CONFIG-BIN',               # banner port internal
    b'#SDK-SERVER',               # banner port internal
    b'AKTIF',                     # bahasa log = Inggris (UP)
    b'scheduleEnterGameWatcher',  # watcher 🎯 DIHAPUS
    b'enterGameWatchFire',
    b'\xf0\x9f\x8e\xaf',          # 🎯
    b'\xf0\x9f\xa7\xa0',          # 🧠
    b'baris main.min.js "\xe8\xb7\xb3\xe8\xbd\xac"',
    b'tidak pernah terkirim',
    b'console game tidak mengalir',
    b'console game: +',
    b'request client sejak ACK',
    b'WS sesi game: ',
    b'kontrak main.min \xc2\xa73.2',
    b'clientStartGame tidak berjalan',
    b'verify \xe2\x80\x94 tidak terjadi',
    b'jawaban verify \xe2\x80\x94 tidak ada',
    b'tanpa verify',
    b'clientGameEvents',          # counter watcher
    b'saveUserEnterInfoAt',
    b'clientStartGame \xe2\x86\x92 enterGame',
    b'serverTime segar',
    b"callback terdaftar",
    b'CALLBACK TIDAK TERDAFTAR',
    b'kirim',                     # bahasa log = send/recv
    b'terima',
    b'berisi: ',
    b'tidak di-bind',
    b'port hidup',
    b'PORT HIDUP:',
    b'berakhir',
    b'sesi ',
    b' berakhir ',
    b'\xe2\x80\x94 dikirim',
    b'\xe2\x86\x92 dikirim',
    b'antre polling',
    b'WS langsung',
    b'upgrade selesai',
    b'migrasi upgrade',
    b'migrasi antre polling',
    b'pipa log mati',
    b'client bisu',
    b'watchdog-n1-n2',
    b'watchdogScan',
    b'startWatchdog',
    b'challenge ulang',
    b'jawaban verify cocok',
    b'berisi',
    b'\xe5\xbe\x85\xe9\xaa\x8c\xe8\xaf\x81 \xc2\xb7',   # 等待验证 · (baris sintetis ⏳)
    b'kosong {} = DIAM',
    b' = DIAM',
    b'di luar inventaris',
    b'TANPA rebuild',
    b'dataFile hilang/rusak',
    b'tanpa ackId',
    b'tidak ada file yang bisa dijawab',
    b'dibaca ulang',
    b'capture client terinjeksi',
    b'device halaman game: ua=',
    b'console.error dari halaman game',
    b'window.onerror dari halaman game',
    b'jembatan game terpasang',
    b'jembatan game BELUM',
    b'SEBAGIAN',
    b'script mulai: ',
    b'media mulai: ',
    b'script halaman game gagal',
    b'kejadian error dari halaman game',
    b'dari halaman game',
    b'saveUserData masuk',
    b'saveUserData selesai',
    b'loginSuccessCallBack selesai',
    b'watchdog main thread tidak merespons',
    b'beat 1 dtk berhenti',
    b'kejadian terakhir: ',
    b'io trap terpasang',
    b'io trap gagal dipasang',
    b'io trap BELUM lengkap',
    b'ExternalInterface hook terpasang',
    b'tidak merespons',
    b'pulse 1',
    b'APK ber-versi',
    b"'kosong'",
    b'(meta gagal)',
    b'LAMBAT/macet',
    b'halaman hidup',
    b'kedalaman ',
    b'GAGAL self-test',
    b'lolos self-test',
    b'window.console diganti objek baru',
    b'menempel di console lama',
    b'ids aktif',
    b'server jawab',
    b'resource sweep dibatasi',
    b'arsip disk tetap jalan',
    b'tidak global',
    b'405 method not allowed \xe2\x80\x94 endpoint ini',
    b'batch terlalu besar',
    b'bukan JSON batch',
    b'batch log client tidak valid',
    b'melewati batas',
    b'hanya POST',
    b'tidak bisa dibangun',
    b'bukan ack-request',
    b'tidak ada ke-7',
    b'action di luar inventaris',
    b'bukan angka',
    b'LOGIN-HISTORY tidak tersedia',
    b'normalisasi',
    b'beberapa bagian',
    b'pemisahan',
    b'404 denglu',
    b'enterGameResponse',
    b'serverListJson',
    b'routeEvent',
):
    assert ban not in d, 'string terlarang masih ada di dex: %r' % ban[:70]

# ---- 3. kontrak warisan (login-server, capture, monitor, peta port) ----
for m in (b'MOD-LOCALSERVER', b'handler.process',
          b'DragonBall Local', b'LOGIN-SERVER', b'login-server',
          b'history.sqlite', b'SaveUserEnterInfo',
          b'server.ndjson', b'level":"ERROR', b'404 MISSING: ',
          b'abnormal exit: ', b'polling queue', b'ws direct',
          b'websocket upgrade complete', b'__listenerport',
          b"'5' never received",
          b'WS ended (EOF / connection lost without close frame)',
          b'WS close from client',
          b'/log/client', b'__dbClientCapture', b'CLIENT',
          b'console.error from the game page',
          b'window.onerror from the game page',
          b'__dbSid',
          b'game page device: ua=',
          b'longtask',
          b'setTimeout(tick,400)',
          b'__dbWorkerReady',
          b'workerMain',
          b'watchdog main thread not responding ~',
          b'watchdog main thread recovered after freeze ~',
          b'watchdog main thread never responded ~',
          b'last event: ',
          b"m=='watchdog'",
          b'script start: ',
          b'media start: ',
          b'MutationObserver',
          b'ExternalInterface call ',
          b'ExternalInterface addCallback ',
          b'ExternalInterface hook installed',
          b"'request: '+e.reqPreview",
          b"'('+workerMain.toString()+')()'",
          b"k=='WATCH'", b"m=='N2'",
          b'"bagian":"', b'"icon":"', b'"msg":"',
          b'SISTEM', b'SDK-SERVER', b'MAIN-SERVER', b'CHAT-SERVER',
          b'DUNGEON-SERVER', b'<eio-', b'serverItem.url',
          b'websocket upgrade', b'loadSingleScript',
          b"'request: '", b'recv', b'send',
          b'function pushEntry', b'function normQ', b'function factSep',
          b'function itemLines', b'GET socket.io polling sid=',
          b'function bagianOf', b'function mainOf',
          b'function textLines', b'function emojiOf', b'function copyLines',
          b'entryLines(e,isDup(e))',
          b'/socket.io/?EIO=3&transport=polling',
          b'pollUrl', b'pollTail', b'wireFrames',
          b'WS \xc2\xb7 ', b' B) ',
          b'function detailHtml', b'detailHtml(it.seq)',
          b'.ev .sub{', b"(''+it.main).split('\\n')",
          b'ms without data \xe2\x86\x92 noop 6',
          b'noop 6 (upgrade complete \xe2\x80\x94 transport moved to WS)',
          b'polling queue migrated to WS on \'5\'',
          b'42["verify","',
          b'challenge verify',
          b'verification',
          b'TeaCrypt',
          b'MainServerConfig',
          b'challenge again',
          b'main-server',
          b'MAIN-SERVER seed: ',
          b'enterGame',
          b'MainServerSeeds',
          b'dungeon-server', b'chat-server',
          b'DUNGEON-SERVER seed: ', b'CHAT-SERVER seed: ',
          b'teamDungeonTeam',
          b'dirFor', b'resolveAck', b'typeOf',
          b'dataFile', b'server0Time',
          b'outside inventory', b'no rebuild',
          b'.json empty {} \xe2\x80\x94 no reply',
          b'corrupted: ',
          b'game bridge installed',
          b'function repErr', b'function wrapSend', b'function wrapConnect',
          b'function wrapNotify', b'ACK callback ', b'Notify handler',
          b'__dbBr=true', b"cap('trace',null,",
          b'saveUserData enter', b'saveUserData done',
          b'loginSuccessCallBack done',
          b'connectToServer ',
          b'Log_Clean"] = true', b'Log_Clean"] = false',
          b'console wrap: ',
          b'console wrap passed self-test',
          b'console wrap FAILED self-test',
          b'console capture self-test',
          b'window.console replaced with a new object',
          b'__dbConSelf', b'__dbCap',
          b'io trap installed',
          b'io trap install failed',
          b'socket.io Manager.onpacket', b'socket.io Socket.onevent',
          b'Manager.onpacket ok', b'Socket.onevent ok',
          b'__dbIo', b'repErrIo', b'function wrapIo',
          b'game bridge NOT installed after 10s',
          b'PARTIAL (other targets not global',
          b'callback registered \xc2\xb7 executed',
          b'CALLBACK NOT REGISTERED (active ids: ',
          b'auto-reconnect \xe2\x89\xa410',
          b'connectWithSocket contract',
          b'io trap incomplete after 10s',
          b'io trap install failed',
          b'meta failed',
          b'1s beat stopped',
          b'resource sweep capped at 3000',
          b'page alive',
          ):
    assert m in d, 'kontrak warisan hilang di dex: %r' % m[:70]

# ---- 4. kontrak round log-natural (ENGLISH + TANPA TAG + TANPA 9527/9530) ----
for m in (
    # v99 — banner bind "#X : UP" DIHAPUS SELURUHNYA dari log (arahan owner:
    # "hilangkan seluruh log yg dari Java") — pindah ke TERLARANG di bawah.
    b'LOGGER</span> <span class=bp>4000</span>',
    b' bind FAILED (port in use?)',
    b'internal listener',
    # error internal tetap tidak senyap:
    b'internal error \xe2\x80\x94 ',
    b'ClientCapture.inject \xe2\x80\x94 page served WITHOUT capture',
    b'challenge verify \xe2\x80\x94 push 42["verify"] failed',
    b'invalid __listenerport header: ',
    b'serveLoop port ',
    b'scanError',
    b'internalError',
    # render TANPA tag bagian:
    b" return it.time+' '+it.icon+' '}",
    # poll/WS bahasa Inggris:
    b'other live sessions: ',
    b'poll without payload \xe2\x80\x94 session ',
    b'client has not started the WS probe',
    b'client never sent \'5\' \xe2\x80\x94 WS upgrade not completed',
    b'hold ', b' ms without data',
    b'age ', b's, received ', b' packets', b'(events: ', b', sent ',
    b', ws upgrade ', b'done', b"not ('5' never received)",
    b'EVENT (no ack): ',
    b'game transport-only',
    b'event outside inventory (not verify/handler.process)',
    b'EVENT (no ack) \xe2\x80\x94 event outside inventory',
    b'verify answer ok \xe2\x86\x92 ACK 43',
    b'ACK sent: ',
    b'ACK 43',
    b'verify answer ok',
    b'answer without ackId/argument',
    b'answer is not valid base64 XXTEA',
    b'decrypt \xe2\x89\xa0 challenge',
    b'verify \xe2\x80\x94 ',
    b'challenge again',
    b'ACK sent: ',
    b'verify challenge sid=',
    b'404 not found: ',
    b'not under server/',
    b'and not in the APK (assets)',
    b'client capture injected (script ',
    b'LOGIN-SERVER seed ready (5 event files): ',
    b'MAIN-SERVER seed ready (1 event file): ',
    b'MAIN-SERVER seed: ', b'DUNGEON-SERVER seed: ', b'CHAT-SERVER seed: ',
    b'previous session ended: reason=',
    b'EXIT entry failed to write: ',
    b'Log_Clean=false \xe2\x80\x94 game logger enabled',
    b'/wire',
    b'function renderWire(){fetch(\'/wire\')',
    b"var h='',K=j.kamus,order=['CONFIG-SERVER','LOGIN-SERVER','MAIN-SERVER','CHAT-SERVER','DUNGEON-SERVER','LOGGER'];",
    b'"kamus":{"CONFIG-SERVER":{"port":5050',
    b'"LOGIN-SERVER":{"port":5051,"kawat":"loginClient (TSSocketClient login-server)',
    b'"MAIN-SERVER":{"port":5052,"kawat":"mainClient (TSSocketClient main-server)',
    b'"CHAT-SERVER":{"port":5053,"kawat":"chatClient (TSSocketClient chat-server)',
    b'"DUNGEON-SERVER":{"port":5054,"kawat":"dungeonClient (TSSocketClient dungeon-server)',
    b'LIVE PORTS:',
    b'<span class=wok>LIVE PORTS:</span>',
    b'monitor site = android/data/server/monitor/',
    b'monitor = android/data/server/monitor/',
    b'/monitor.css',
    b'/monitor.js',
    b'monitor/monitor.js missing in android/data',
    b'monitor/monitor.css missing in android/data',
    b'monitorFile',
    b'monitor.css', b'monitor.js',
    b'com.db.local \xc2\xb7 natural \xc2\xb7 MOD-LOCALSERVER',
    b'config bin url+update (read by native Java)',
    b'serverItem url\xe2\x86\x92',
    b'loginPort', b'loginWebPort',
    b' \xe2\x80\x94 loginServer ',
    b'last:',
    b'copy failed \xe2\x80\x94 use the /download archive',
    b'empty \xe2\x80\x94 no lines pass the filter',
    b'copied ', b' lines \xe2\x80\x94 paste into the dev chat',
    b'ERROR filter on \xe2\x80\x94 showing errors only',
    b'ERROR filter off \xe2\x80\x94 showing all',
    b'paused \xe2\x80\x94 auto update stopped',
    b'GAP: some entries did not fit in memory',
    b'buffer full: ',
    b'entries dropped \xe2\x80\x94 the disk archive stays complete',
    b'java crash in the game process \xe2\x80\x94 raw report:',
    b'invalid client log batch \xe2\x80\x94 ',
    b'client capture batch ',
    b' B exceeds the 262144 B limit',
    b'413 batch too large (max 262144 B)',
    b'400 body is not a valid JSON batch: ',
    b'error event from the game page',
    b'game page XHR failed/4xx on the client',
    b'(empty meta)',
    b'game page device: ua=',
    b'events: unexpected separator',
    b'batch object: unexpected separator',
    b'meta: unexpected separator',
    b'event: unexpected separator',
    b'JSON ended unexpectedly',
    b"expected '", b'expected boolean', b'expected \'"\' (JSON string)',
    b'invalid \\u escape',
    b'SELFTEST FAILED',
    b'SDK-SERVER',  # tag NDJSON metadata (tidak pernah dicetak di log)
    ):
    assert m in d, 'kontrak log-natural hilang: %r' % m[:70]

# ---- 5. TERLARANG lain (bug rute lama + banner/ekosistem port lama) ----
for ban in (
    # v99 — NARASI SELF SERVER DIHAPUS DARI DEX (arahan owner persis:
    #   "hilangkan seluruh log yg dari Java! Karena semua log wajib pakai
    #    monitoring website!" + CrashHook "lebih dari sampah di pajang
    #    paling atas gak ada fungsi"): string yang call-site-nya sudah
    #   DIHAPUS dari source TIDAK BOLEH ada lagi di dex:
    b' : UP',                                    # banner bind — hapus total
    b'CrashHook installed \xe2\x80\x94 java crashes captured',
    b'default uncaught handler replaced by third party',
    b'overlay permission OFF \xe2\x80\x94 game does not use overlay',
    b'Overlay permission OFF (normal \xe2\x80\x94 info, not an error)',
    b'session auto-resets, then MANUAL LOGIN.',
    b'DB-BACKEND ',
    b'LOCATION-MIGRATION done',
    b'normalize ports: url+update',
    b'normalize loginserver',
    b'loginchecknative \xe2\x80\x94 code 0',
    b'overlay settings page opened',
    b'result true',
    b'#CONFIG-SERVER 9527 : UP',
    b'#LOGIN-SERVER 9528 : UP',
    b'#LOGIN-SERVER 5050 : UP',
    b'#MAIN-SERVER 5051 : UP',
    b'#CHAT-SERVER chatInner', b'#DUNGEON-SERVER dungeonClient',
    b'9528 \xc2\xb7 5050', b'5051 \xe2\x86\x92 9528',
    b'id=bsid', b'function togDetail',
    b'(5051 siap)',
    b'(1 event: enterGame)', b'batas fase gameServer', b'eventRaw(ep.event)',
    b'long-poll timeout 10 dtk tanpa data', b'pola socket GAME',
    b'gameserver belum dibangun',
    b"menunggu event 'verify' dari server",
    b'loading macet di sini',
    b'koneksi ke-2 setelah login dijawab',
    b'socket.io EIO=3 \xc2\xb7 polling',
    b'polling GET \xe2\x80\x94 timeout 10 s',
    b'2probe \xe2\x86\x92 3probe', b'41 \xe2\x80\x94 client disconnect',
    b'function xMain', b'function engineLabel',
    b"icon:'check}}\n",
    b'exit-history.ndjson',
    b'atlas \xc2\xa7', b'LOGIN-SERVER-PLAN.md', b' \xe2\x80\x94 Bagian ',
    b'owner edit \xe2\x80\x94 seed tidak menimpa', b'\xc2\xa72.5',
    b'MAIN-SERVER-STUDY',
    b'chatInner', b'urlInner',
    b'CONFIG-BIN 9527',
    b'SDK-SERVER 9530',
    b'9530 : ',
    b'9527 : ',
):
    assert ban not in d, 'string terlarang masih ada di dex: %r' % ban[:60]

# v99 — bannerOf DIHAPUS dari source → ' : UP' = 0 di dex (banner bind hilang
# seluruhnya dari log); dashboard embedded tetap 6 '>UP</span>'
assert d.count(b' : UP') == 0, 'banner bind UP masih ada di dex: %d' % d.count(b' : UP')
assert d.count(b'>UP</span>') == 6, 'UP dashboard harus 6: %d' % d.count(b'>UP</span>')

# ---- 6. verifikasi struktur dex (spec — warisan v25) ----
def u32(buf, off): return struct.unpack_from('<I', buf, off)[0]
assert u32(d, 8) == (zlib.adler32(d[12:]) & 0xFFFFFFFF), 'adler32 header tidak sah'
assert d[12:32] == hashlib.sha1(d[32:]).digest(), 'SHA1 signature tidak sah'
assert u32(d, 32) == len(d), 'file_size header != ukuran file'
assert u32(d, 36) == 112, 'header_size != 112'
assert u32(d, 40) == 0x12345678, 'endian_tag salah'
map_off = u32(d, 52)
nmap = u32(d, map_off)
assert map_off + 4 + nmap * 12 == len(d), 'map tidak berakhir di EOF'
prev = -1
for i in range(nmap):
    typ, unused, sz, off = struct.unpack_from('<HHII', d, map_off + 4 + i * 12)
    assert off > prev or i == 0, 'map offset turun (entri %d)' % i
    assert 0 <= off < len(d), 'map offset di luar file (entri %d)' % i
    prev = off
print('dex natural %d B — kontrak penuh + TANPA versi + TANPA tag/🎯/🧠 + TANPA 9527/9530 di log + struktur sah (map %d entri)' % (len(d), nmap))

# ---- 7. tulis keluaran (byte-identik — TIDAK ada operasi tulis) ----
open(OUT, 'wb').write(d)
print('patch_marker_nover OK — %s (tanpa rotasi byte; gate kontrak + struktur saja)' % OUT)
