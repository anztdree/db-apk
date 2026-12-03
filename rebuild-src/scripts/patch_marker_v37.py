#!/usr/bin/env python3
# PATCH MARKER DEX v37 — classes2.dex LOGIN+GAME SERVER (pola v20..v36).
#
# PERUBAHAN MEKANISME v37 (commit Bagian 37 — dashboard menulis v37 langsung):
#   Sumber Java kini HARDCODE versi di SEMUA 4 titik user-visible
#   (dashboard ver span + banner + starter BOOT + crash header).
#   Jadi patch_marker v37 TIDAK lagi memutar byte — tugasnya:
#     1. GATE KONTRAK STRING  — fitur wajib harus ada di dex; ada yang
#        hilang = build BERHENTI (bukan di device owner).
#     2. DAFTAR TERLARANG    — penanda versi lama + banner port lama
#        (ekosistem v36: 9528/5050-LOGIN/5051-MAIN) TIDAK BOLEH ada.
#     3. VERIFIKASI STRUKTUR — header dex sesuai SPEC (checksum adler32
#        @8..12 atas d[12:], signature SHA-1 @12..32 atas d[32:]),
#        map_list di-parse PENUH sampai EOF (warisan v25; pelajaran v24).
#
# PETA PORT BARU v37 (arahan owner, kamus main.min.js — Bagian 37):
#   LOGGER 4000 (fallback 4001) · CONFIG-BIN 9527 · CONFIG-SERVER 5050
#   (config bin url+update) · LOGIN-SERVER 5051 (loginPort + loginWebPort)
#   · MAIN-SERVER 5052 (serverItem.url) · CHAT-SERVER 5053 (chaturl)
#   · DUNGEON-SERVER 5054 (dungeonurl) · SDK-SERVER 9530 (QHinfo).
#   9528 (CDN lama) MATI — string 9528 TERLARANG di dex.
#
# MONITOR SITE KE ANDROID/DATA (arahan owner):
#   index.html + monitor.css + monitor.js hidup di
#   android/data/com.db.local/server/monitor/ — Logger 4000 disk-first,
#   fallback embedded; 3 file disisipkan ke assets/server_root/monitor/
#   oleh rebuild_v37_raw.py.
import struct, sys, hashlib, zlib

IN  = sys.argv[1] if len(sys.argv) > 1 else '/tmp/v37/dexout/classes.dex'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/v37/dexout/classes2.dex'

d = open(IN, 'rb').read()
assert d[:4] == b'dex\n', 'bukan dex'

# ---- 1. penanda versi ----
assert d.count(b'v37') == 4, 'v37 harus 4 (ver span + banner + starter + crash): %d' % d.count(b'v37')
for ban in (b'v18', b'v19', b'v20', b'v21', b'v22', b'v23', b'v24', b'v25',
            b'v26', b'v27', b'v28', b'v29', b'v30', b'v31', b'v32', b'v33',
            b'v34', b'v35', b'v36'):
    assert ban not in d, 'marker lama masih ada di dex v37: ' + ban
assert b'id=ver>v37<' in d, 'span ver v37 hilang'
assert b'MOD-LOCALSERVER v37' in d, 'banner v37 hilang'

# ---- 2. kontrak warisan (login-server v20..v27, capture v24, dll) ----
for m in (b'MOD-LOCALSERVER v37', b'handler.process',
          b'DragonBall Local', b'LOGIN-SERVER', b'login-server',
          b'history.sqlite', b'SaveUserEnterInfo',
          b'server.ndjson', b'level":"ERROR', b'404 MISSING: ',
          b'abnormal exit: ', b'antre polling', b'WS langsung',
          b'upgrade selesai', b'__listenerport',
          b"tidak pernah mengirim '5'",
          b'berisi: ', b'serverlist SAMPAI ke client',
          b'WS berakhir (EOF/koneksi putus tanpa close frame)',
          b'WS close dari client',
          b'/log/client', b'__dbClientCapture', b'CLIENT',
          b'console.error dari halaman game',
          b'window.onerror dari halaman game',
          b'capture client terinjeksi (script ',
          b'__dbSid',
          b'device halaman game: ua=',
          b'resource sweep dibatasi 3000',
          b'longtask',
          b'setTimeout(tick,400)',
          b'__dbWorkerReady',
          b'workerMain',
          b'watchdog main thread tidak merespons ~',
          b'watchdog main thread pulih setelah beku ~',
          b'watchdog main thread belum pernah merespons ~',
          b'beat 1 dtk berhenti',
          b'kejadian terakhir: ',
          b"m=='watchdog'",
          b'script mulai: ',
          b'media mulai: ',
          b'MutationObserver',
          b'ExternalInterface call ',
          b'ExternalInterface addCallback ',
          b'ExternalInterface hook terpasang',
          b"'request: '+e.reqPreview",
          b"'('+workerMain.toString()+')()'",
          b"k=='WATCH'", b"m=='N2'",
          b'client bisu ', b'watchdog-n1-n2', b'mini-server up',
          b'"bagian":"', b'"icon":"', b'"msg":"',
          b'SISTEM', b'SDK-SERVER', b'MAIN-SERVER', b'CHAT-SERVER',
          b'DUNGEON-SERVER', b'<eio-', b'serverItem.url',
          b'websocket upgrade', b'loadSingleScript', b'pipa log mati',
          b'tidak di-bind', b'tidak terjadi', b'tanpa verify',
          b'clientStartGame tidak berjalan',
          b"cap('beat',null,'",
          b'x.timeout=8000', b'x.onloadend', b"r:'takeover'",
          b'__dbWorkerTakeover',
          b'function pushEntry', b'function normQ', b'function factSep',
          b'function itemLines', b'GET socket.io polling sid=',
          b'function bagianOf', b'function mainOf',
          b'function textLines', b'function emojiOf', b'function copyLines',
          b'entryLines(e,isDup(e))',
          b'/socket.io/?EIO=3&transport=polling',
          b'pollUrl', b'pollTail', b'wireFrames',
          b'WS \xc2\xb7 ', b' B) ', b'terima', b'kirim',
          b'websocket upgrade selesai',
          b'function detailHtml', b'detailHtml(it.seq)',
          b'.ev .sub{', b"(''+it.main).split('\\n')",
          b'\xe2\x86\x92 noop 6 (client lanjut poll / selesai upgrade)',
          b'migrasi antre polling',
          b'42["verify","',
          b'challenge verify',
          b'verification',
          b'TeaCrypt',
          b'MainServerConfig',
          b'clientStartGame \xe2\x86\x92 enterGame',
          b'jawaban verify cocok',
          b'challenge ulang',
          b'main-server',
          b'MAIN-SERVER seed: ',
          b'enterGame',
          b'MainServerSeeds',
          b'dungeon-server', b'chat-server',
          b'DUNGEON-SERVER seed: ', b'CHAT-SERVER seed: ',
          b'teamDungeonTeam',
          b'dirFor', b'resolveAck', b'typeOf',
          b'dataFile', b'server0Time', b'serverTime segar',
          b'di luar inventaris', b'TANPA rebuild',
          b'.json kosong {} = DIAM', b'corrupted: ',
          b'jembatan game terpasang',
          b'function repErr', b'function wrapSend', b'function wrapConnect',
          b'function wrapNotify', b'ACK callback ', b'Notify handler',
          b'__dbBr=true', b"cap('trace',null,",
          b'saveUserData masuk', b'saveUserData selesai',
          b'loginSuccessCallBack selesai',
          b'connectToServer ',
          b'Log_Clean"] = true', b'Log_Clean"] = false',
          b'console wrap: ',
          b'console wrap lolos self-test',
          b'console wrap GAGAL self-test',
          b'console capture self-test',
          b'window.console diganti objek baru',
          b'__dbConSelf', b'__dbCap',
          b'io trap terpasang',
          b'io trap gagal dipasang',
          b'socket.io Manager.onpacket', b'socket.io Socket.onevent',
          b'Manager.onpacket ok', b'Socket.onevent ok',
          b'__dbIo', b'repErrIo', b'function wrapIo',
          b'jembatan game BELUM terpasang',
          b'SEBAGIAN',
          b'clientGameEvents', b'saveUserEnterInfoAt',
          b'scheduleEnterGameWatcher', b'enterGameWatchFire',
          b'console game: +', b'console game TIDAK mengalir',
          b'reportToLoginEnterInfo \xe2\x80\x94 tidak pernah terkirim',
          b'\xe8\xb7\xb3\xe8\xbd\xac \xe2\x80\x94 tidak terjadi',
          b' s setelah ACK enterGame ret 0',
          b' : AKTIF',
          ):
    assert m in d, 'kontrak warisan hilang di dex v37: %r' % m[:60]

# ---- 3. kontrak v37 — PETA PORT BARU (kamus main.min.js) ----
for m in (
    # banner HTML dashboard (span, 8 server port baru):
    b'<span class=bt>CONFIG-BIN</span> <span class=bp>9527</span>',
    b'<span class=bt>CONFIG-SERVER</span> <span class=bp>5050</span>',
    b'<span class=bt>LOGIN-SERVER</span> <span class=bp>5051</span>',
    b'<span class=bt>MAIN-SERVER</span> <span class=bp>5052</span>',
    b'<span class=bt>CHAT-SERVER</span> <span class=bp>5053</span>',
    b'<span class=bt>DUNGEON-SERVER</span> <span class=bp>5054</span>',
    b'<span class=bt>SDK-SERVER</span> <span class=bp>9530</span>',
    b'<span class=bt>LOGGER</span> <span class=bp>4000</span>',
    # banner kecil STREAM (format owner, 8 server):
    b'#CONFIG-BIN 9527 : AKTIF',
    b'#CONFIG-SERVER 5050 : AKTIF',
    b'#LOGIN-SERVER 5051 : AKTIF',
    b'#MAIN-SERVER 5052 : AKTIF',
    b'#CHAT-SERVER 5053 : AKTIF',
    b'#DUNGEON-SERVER 5054 : AKTIF',
    b'#SDK-SERVER 9530 : AKTIF',
    b'#LOGGER ',   # dinamis: "#LOGGER " + port + " : AKTIF" (fallback 4000/4001)
    # penjelas kamus per server:
    b'CONFIG-SERVER url+update: index-native.html + bs/upgrade',
    b'loginClient socket.io v2.1.2 EIO=3 + loginchecknative (loginPort + loginWebPort = 5051)',
    b'mainClient socket.io v2.1.2 EIO=3 (serverItem.url)',
    b'chatClient socket.io v2.1.2 EIO=3 (serverItem.chaturl)',
    b'dungeonClient socket.io v2.1.2 EIO=3 (serverItem.dungeonurl)',
    b'setting_BS_Android.bin (mirror configus',
    # panel KAWAT (GET /wire):
    b'/wire',
    b'function renderWire(){fetch(\'/wire\')',
    b"var h='',K=j.kamus,order=['CONFIG-BIN','CONFIG-SERVER','LOGIN-SERVER','MAIN-SERVER','CHAT-SERVER','DUNGEON-SE",
    b'"kamus":{"CONFIG-SERVER":{"port":5050',
    b'"CONFIG-BIN":{"port":9527,"kawat":"assets config_BS.properties (AP',
    b'"LOGIN-SERVER":{"port":5051,"kawat":"loginClient (TSSocketClient login-server)',
    b'"MAIN-SERVER":{"port":5052,"kawat":"mainClient (TSSocketClient main-server)',
    b'"CHAT-SERVER":{"port":5053,"kawat":"chatClient (TSSocketClient chat-server)',
    b'"DUNGEON-SERVER":{"port":5054,"kawat":"dungeonClient (TSSocketClient dungeon-server)',
    b'"SDK-SERVER":{"port":9530,"kawat":"assets QHinfo (APK)"',
    b'PORT HIDUP:',
    b'<span class=wok>PORT HIDUP:</span>',
    # tag baris per port:
    b"if(e.port==5051)return 'LOGIN-SERVER';",
    b"if(e.port==5052)return 'MAIN-SERVER';",
    b"if(e.port==5053)return 'CHAT-SERVER';",
    b"if(e.port==5054)return 'DUNGEON-SERVER';",
    b"if(e.port==9530)return 'SDK-SERVER';",
    b"var BG={'SISTEM':'#8fa3b8','SDK-SERVER':'#e0b34d','LOGIN-SERVER':'#59d98c','MAIN-SERVER':'#4fc3dd','CHAT-SERVE",
    # monitor site ke android/data (arahan owner):
    b'monitor site = android/data/server/monitor/',
    b'monitor = android/data/server/monitor/',
    b'/monitor.css',
    b'/monitor.js',
    b'monitor/monitor.js tidak ada di android/data',
    b'monitor/monitor.css tidak ada di android/data',
    b'monitorFile',
    b'monitor.css', b'monitor.js',
    # seed port baru:
    b'serverItem url\xe2\x86\x92',
    b'loginPort', b'loginWebPort',
    ):
    assert m in d, 'kontrak v37 hilang: %r' % m[:70]

# ---- 4. TERLARANG (bug rute lama + banner/ekosistem port lama) ----
for ban in (
    # penanda versi lama:
    b'v18', b'v19', b'v20', b'v21', b'v22', b'v23', b'v24', b'v25',
    b'v26', b'v27', b'v28', b'v29', b'v30', b'v31', b'v32', b'v33',
    b'v34', b'v35', b'v36',
    # emoji 4-byte versi MUTF-8 lama:
    b'\xf0\x9f\x8e\xae', b'\xf0\x9f\x96\xbc', b'\xf0\x9f\x95\x94',
    b'\xed\xa0\xbc\xed\xbe\xae', b'\xed\xa0\xbd\xed\xb6\xbc', b'\xed\xa0\xbd\xed\xb5\x94',
    # CDN lama 9528 MATI di v37:
    b'9528',
    # banner/ekosistem port lama v36:
    b'#CONFIG-SERVER 9527 : AKTIF',
    b'#LOGIN-SERVER 9528 : AKTIF',
    b'#LOGIN-SERVER 5050 : AKTIF',
    b'#MAIN-SERVER 5051 : AKTIF',
    b'#CHAT-SERVER chatInner', b'#DUNGEON-SERVER dungeonClient',
    b'9528 \xc2\xb7 5050', b'5051 \xe2\x86\x92 9528',
    b'id=bsid', b'function togDetail',
    b'</span> loginchecknative', b'(5051 siap)',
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
    b'serverListJson', b'enterGameResponse', b'routeEvent', b'ACK: 43',
    b'atlas \xc2\xa7', b'LOGIN-SERVER-PLAN.md', b' \xe2\x80\x94 Bagian ',
    b'owner edit \xe2\x80\x94 seed tidak menimpa', b'\xc2\xa72.5',
    b'MAIN-SERVER-STUDY',
    b'chatInner', b'urlInner',
    ):
    assert ban not in d, 'string terlarang masih ada di dex v37: %r' % ban[:60]

# AKTIF: 8 dashboard + 8 stream = 16
assert d.count(b'AKTIF') == 16, 'AKTIF harus 16 (8 dashboard + 8 stream): %d' % d.count(b'AKTIF')

# ---- 5. verifikasi struktur dex (spec — warisan v25) ----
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
print('dex v37 %d B — kontrak penuh + TERLARANG bersih + struktur sah (map %d entri)' % (len(d), nmap))

# ---- 6. tulis keluaran (byte-identik — TIDAK ada operasi tulis) ----
open(OUT, 'wb').write(d)
print('patch_marker_v37 OK — %s (tanpa rotasi byte; gate kontrak + struktur saja)' % OUT)
