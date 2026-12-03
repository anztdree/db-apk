#!/usr/bin/env python3
# PATCH MARKER DEX v36 — classes2.dex LOGIN+GAME SERVER (pola v20..v35).
#
# ARAHAN OWNER (3 Des 2026 — log device v35 masih SENYAP di titik mati):
#   "itu loading berhenti dari visual saya !! reverse engineering jelas
#    silent error !! tapi log sama aja kayak tai !!"
#   → CAPTURE v5 — ANTI-SENYAP (pelajaran device v35: nol baris console,
#     nol baris jembatan, TANPA satu baris penjelas):
#     1. console v5 — window.console DIGANTI objek baru (asli disimpan),
#        status per metode dilaporkan, SELF-TEST 1 dtk — GAGAL = terlihat.
#     2. IO TRAP — exception handler ACK/Notify tertangkap di level
#        socket.io (Manager.onpacket + Socket.onevent) → 💥 + STACK PENUH
#        → rethrow (perilaku game tidak diubah). TIDAK tergantung global
#        game, TIDAK tergantung console.
#     3. jembatan v4 + laporan status (BELUM terpasang 10 dtk = terlihat;
#        SEBAGIAN bila target tidak global).
#     4. WATCHER 🎯 pasca-ACK enterGame (server): 跳转 tidak terjadi +
#        reportToLoginEnterInfo tidak terkirim + status aliran console.
#   → BANNER KECIL PER SERVER di STREAM (bukan hanya dashboard):
#     #CONFIG-SERVER 9527 : AKTIF · #LOGIN-SERVER 9528 · 5050 : AKTIF ·
#     #MAIN-SERVER 5051 : AKTIF · #SDK-SERVER 9530 : AKTIF · #LOGGER 4000.
#
# RUMUS HEADER DEX (spec — warisan v23/v25..v35):
#   signature (SHA-1)  @ offset 12..32, dihitung atas d[32:] s/d akhir file
#   checksum (adler32) @ offset 8..12,  dihitung atas d[12:] s/d akhir file
# VERIFIKASI STRUKTUR (warisan v25 — wajib): checksum+signature self-check,
# header magic/file_size/header_size/endian_tag, map_list di-parse PENUH
# (entri berakhir TEPAT di EOF, offset naik, section header dalam batas).
#
# MARKER (4 "v19" di sumber, rotasi konteks): SEMUA → v36.
import struct, sys, hashlib, zlib

IN  = sys.argv[1] if len(sys.argv) > 1 else '/tmp/v36/dexout/classes.dex'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/v36/dexout/classes2.dex'

d = bytearray(open(IN, 'rb').read())
assert d[:4] == b'dex\n', 'bukan dex'
n = d.count(b'v19')
assert n == 4, 'v19 count %d != 4 — dex base tidak sesuai' % n
for ban in (b'v18', b'v20', b'v21', b'v22', b'v23', b'v24', b'v25', b'v26',
            b'v27', b'v28', b'v29', b'v30', b'v31', b'v32', b'v33', b'v34',
            b'v35', b'v36'):
    assert ban not in d, ban.decode() + ' ada di base? (sumber harus netral)'

# rotasi: dashboard ver + banner + starter + crashhook → SEMUA v36
assert d.count(b'id=ver>v19<') == 1, 'span ver v19 tidak unik'
assert d.count(b'MOD-LOCALSERVER v19</div>') == 1, 'banner v19 tidak unik'
d = d.replace(b'id=ver>v19<', b'id=ver>v36<')
d = d.replace(b'MOD-LOCALSERVER v19</div>', b'MOD-LOCALSERVER v36</div>')
assert d.count(b'v19') == 2, 'sisa v19 harus 2 (starter + crashhook): %d' % d.count(b'v19')
d = d.replace(b'v19', b'v36')
assert d.count(b'v36') == 4
for ban in (b'v18', b'v19', b'v20', b'v21', b'v22', b'v23', b'v24', b'v25',
            b'v26', b'v27', b'v28', b'v29', b'v30', b'v31', b'v32', b'v33',
            b'v34', b'v35'):
    assert ban not in d, 'marker lama masih ada di dex v36: ' + ban.decode()

# ---- kontrak warisan login-server (v20..v27) ----
for m in (b'MOD-LOCALSERVER v36', b'>v36<', b'handler.process',
          b'DragonBall Local', b'LOGIN-SERVER', b'login-server',
          b'history.sqlite', b'SaveUserEnterInfo',
          b'server.ndjson', b'level":"ERROR', b'404 MISSING: ',
          b'abnormal exit: ', b'antre polling', b'WS langsung',
          b'upgrade selesai', b'__listenerport',
          b"tidak pernah mengirim '5'",
          b'berisi: ', b'serverlist SAMPAI ke client',
          b'WS berakhir (EOF/koneksi putus tanpa close frame)',
          b'WS close dari client'):
    assert m in d, 'kontrak lama hilang: %s' % m.decode()

# ---- kontrak v24 (capture client) ----
for m in (b'/log/client',
          b'__dbClientCapture',
          b'CLIENT',
          b'console.error dari halaman game',
          b'window.onerror dari halaman game',
          b'unhandledrejection dari halaman game',
          b'capture client terinjeksi (script ',
          b'batch log client tidak valid',
          b'script halaman game gagal dimuat di client',
          b'XHR halaman game gagal/4xx di client'):
    assert m in d, 'kontrak v24 hilang: %s' % m.decode()

# ---- kontrak v26 (capture v2 + fix fatal console) ----
for m in (b'__dbSid',
          b'device halaman game: ua=',
          b'resource sweep dibatasi 3000',
          b'halaman hidup',
          b'longtask',
          b'lifecycle DOMContentLoaded',
          b'console.timeEnd ',
          b'console.group',
          b'PerformanceObserver',
          b"m=='longtask'",
          b'stack:',
          b'"stack":"',
          b'navigator.sendBeacon',
          b'visibilitychange',
          b'setTimeout(tick,400)'):
    assert m in d, 'kontrak v26 hilang: %s' % m.decode()

# ---- kontrak v27 (capture v3: worker watchdog + script-start + ei) ----
for m in (b'__dbWorkerReady',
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
          b"'('+workerMain.toString()+')()'"):
    assert m in d, 'kontrak v27 hilang: %s' % m.decode()

# ---- kontrak v28 (N1 + N2 watchdog — fakta server sendiri) ----
for m in (b"k=='WATCH'",
          b"m=='N2'",
          b" dtk \xe2\x80\x94 client tidak mengirim '5' \xe2\x80\x94 upgrade websocket tidak selesai",
          b'client bisu ',
          b' dtk \xe2\x80\x94 batch terakhir sid ',
          b' \xe2\x80\x94 worker beat mati',
          b'watchdog-n1-n2',
          b'mini-server up',
          b"function textLines",
          b"function emojiOf"):
    assert m in d, 'kontrak v28 hilang: %s' % m.decode()

# ---- kontrak v29 — FORMAT CONTROL OWNER ----
for m in (b'"bagian":"', b'"icon":"', b'"msg":"',
          b'SISTEM', b'SDK-SERVER', b'LOGIN-SERVER', b'MAIN-SERVER',
          b'CHAT-SERVER', b'DUNGEON-SERVER',
          b'>SDK-SERVER</span>', b'>LOGIN-SERVER</span>', b'>MAIN-SERVER</span>',
          b'>CHAT-SERVER</span>', b'>DUNGEON-SERVER</span>',
          b'com.db.local \xc2\xb7 natural \xc2\xb7 MOD-LOCALSERVER v36',
          b'loginchecknative ',
          b'430 ret 0 ',
          b'431 ret 0 ',
          b'<eio-',
          b'serverItem.url',
          b'websocket upgrade',
          b'2probe',
          b'loadSingleScript',
          b'pipa log mati',
          b'tidak di-bind',
          b'tidak terjadi',
          b'tanpa verify', b'clientStartGame tidak berjalan',
          b"cap('beat',null,'",
          '\u7f51\u7edc\u5df2\u8fde\u63a5\uff0c\u7b49\u5f85\u9a8c\u8bc1'.encode('utf-8'),
          b"x.timeout=8000", b"x.onloadend",
          b"r:'takeover'", b'__dbWorkerTakeover',
          b'function bagianOf', b'function mainOf',
          b"function copyLines", b'entryLines(e,isDup(e))'):
    assert m in d, 'kontrak v29 hilang: %r' % m

# ---- kontrak v30 — POLLING SEMUA LINE + TANPA KLIK ----
for m in (b'/socket.io/?EIO=3&transport=polling',
          b'pollUrl', b'pollTail', b'wireFrames',
          b'WS \xc2\xb7 ',
          b' B) ',
          b'terima', b'kirim',
          b'websocket upgrade selesai',
          b' \xc2\xb7 serverItem url\xe2\x86\x92',
          b'rTAE3GWBZvtdg9eBjnAq',
          b'function detailHtml',
          b'detailHtml(it.seq)',
          b'.ev .sub{',
          b"(''+it.main).split('\\n')"):
    assert m in d, 'kontrak v30 hilang: %r' % m

# ---- kontrak v35 — BANNER DASHBOARD (format owner) ----
AKTIF = b' : <span class=bp>AKTIF</span>'
for m in (
        b'#<span class=bt>SISTEM</span> <span class=bp>9527 \xc2\xb7 9528 \xc2\xb7 4000</span>' + AKTIF,
        b'#<span class=bt>SDK-SERVER</span> <span class=bp>9530</span>' + AKTIF,
        b'#<span class=bt>LOGIN-SERVER</span> <span class=bp>9528 \xc2\xb7 5050</span>' + AKTIF,
        b'#<span class=bt>MAIN-SERVER</span> <span class=bp>5051 \xe2\x86\x92 9528</span>' + AKTIF,
        b'#<span class=bt>CHAT-SERVER</span> <span class=bp>chatInner</span>' + AKTIF,
        b'#<span class=bt>DUNGEON-SERVER</span> <span class=bp>dungeonClient</span>' + AKTIF,
        ):
    assert m in d, 'kontrak v35 banner hilang: %r' % m
# emoji v35 — identitas per server + set rapi
# (dex = MUTF-8: karakter astral U+1Fxxx tersimpan sebagai pasangan surrogate)
for m in (b'\xed\xa0\xbd\xed\xb2\xac',        # 💬 U+1F4AC CHAT-SERVER
          b'\xe2\x9a\x94\xef\xb8\x8f',  # ⚔️ U+2694 U+FE0F DUNGEON-SERVER
          b'\xed\xa0\xbd\xed\xb3\xa1',        # 📡 U+1F4E1 LOGIN-SERVER
          b'\xed\xa0\xbd\xed\xb5\xb9\xef\xb8\x8f',  # 🕹️ U+1F579 U+FE0F MAIN-SERVER
          b'\xed\xa0\xbd\xed\xb3\xa5'):       # 📥 U+1F4E5 resource/res
    assert m in d, 'kontrak v35 emoji hilang: %r' % m

# ---- kontrak v31 — FASE GAMESERVER (verify + fix upgrade WS) ----
for m in (
        b'\xe2\x86\x92 noop 6 (client lanjut poll / selesai upgrade)',
        b'noop 6 (upgrade selesai \xe2\x80\x94 transport pindah WS)',
        b'poll tanpa payload',
        b'migrasi antre polling',
        b'42["verify","',
        b'challenge verify',
        b'verification',
        b'TeaCrypt',
        b'MainServerConfig',
        b'verify ret 0 \xe2\x80\x94 onOk client',
        b'clientStartGame \xe2\x86\x92 enterGame',
        b'jawaban verify cocok',
        b'challenge ulang',
        b'jawaban verify \xe2\x80\x94 tidak ada',
        b'main-server',
        b'MAIN-SERVER seed: ',
        b'enterGame',
        ):
    assert m in d, 'kontrak v31 hilang: %r' % m

# ---- kontrak v32 — CONFIG SATU TEMPAT + RUTE ACTION ASLI ----
for m in (
        b'MainServerSeeds',
        b'dungeon-server',
        b'chat-server',
        b'DUNGEON-SERVER seed: ',
        b'CHAT-SERVER seed: ',
        b'teamDungeonTeam',
        b'dirFor',
        b'resolveAck',
        b'typeOf',
        b'dataFile',
        b'server0Time',
        b'serverTime segar',
        b'di luar inventaris',
        b'TANPA rebuild',
        b'.json kosong {} = DIAM',
        b'corrupted: ',
        ):
    assert m in d, 'kontrak v32 hilang: %r' % m

# ---- kontrak v33 — JEMBATAN GAME (capture v4) + LOG_CLEAN OFF ----
for m in (
        b'jembatan game terpasang',
        b'function repErr', b'function br(', b'function wrapSend',
        b'function wrapConnect', b'function wrapNotify',
        b'ACK callback ', b'Notify handler', b'onConnect ',
        b'__dbBr=true',
        b'\\u2192 ', b'\\u2190 ACK ',
        b"cap('trace',null,",
        b'saveUserData masuk', b'saveUserData selesai',
        b'loginSuccessCallBack selesai',
        b'clientEnterGame \\u2014 kirim enterGame',
        b'connectToServer ', b'registChat tick',
        b'OverScene.initAll', b'OverScene.goHome \\u2014 RES.loadGroup firstEnter',
        b'Log_Clean"] = true', b'Log_Clean"] = false',
        'Log_Clean=false \u2014 logger game diaktifkan'.encode('utf-8'),
        ):
    assert m in d, 'kontrak v33 hilang: %r' % m

# ---- kontrak v36 BARU — CAPTURE v5 ANTI-SENYAP + WATCHER 🎯 + BANNER STREAM ----
for m in (
        # console v5 — ganti window.console + status + self-test
        b'console wrap: ',
        b'console wrap lolos self-test',
        b'console wrap GAGAL self-test',
        b'console capture self-test',
        b'window.console diganti objek baru',
        b'ASLI', b'__dbConSelf', b'__dbCap',
        # io trap — jaring exception ACK/Notify level socket.io
        b'io trap terpasang',
        b'io trap gagal dipasang',
        b'socket.io Manager.onpacket', b'socket.io Socket.onevent',
        b'Manager.onpacket ok', b'Socket.onevent ok',
        b'__dbIo', b'repErrIo', b'function wrapIo',
        # jembatan v4 + laporan status
        b'jembatan game BELUM terpasang',
        b'SEBAGIAN',
        # watcher 🎯 pasca-ACK enterGame
        b'clientGameEvents', b'saveUserEnterInfoAt',
        b'scheduleEnterGameWatcher', b'enterGameWatchFire',
        b'console game: +', b'console game TIDAK mengalir',
        b'reportToLoginEnterInfo \xe2\x80\x94 tidak pernah terkirim',
        b'\xe8\xb7\xb3\xe8\xbd\xac \xe2\x80\x94 tidak terjadi',   # 跳转 — tidak terjadi
        b' s setelah ACK enterGame ret 0',
        # banner kecil per server — STREAM (bukan hanya dashboard)
        b'#CONFIG-SERVER 9527 : AKTIF',
        b'#LOGIN-SERVER 9528 : AKTIF',
        b'#LOGIN-SERVER 5050 : AKTIF',
        b'#MAIN-SERVER 5051 : AKTIF',
        b'#SDK-SERVER 9530 : AKTIF',
        b' : AKTIF',
        ):
    assert m in d, 'kontrak v36 hilang: %r' % m
# AKTIF: 6 dashboard (spans) + 6 stream (CONFIG, LOGIN 9528, LOGIN 5050,
# MAIN 5051, SDK 9530, + literal " : AKTIF" bersama #LOGGER/generic) = 12
assert d.count(b'AKTIF') == 12, 'AKTIF harus 12 (6 dashboard + 6 stream): %d' % d.count(b'AKTIF')
# emoji v36 — 🎯 (watcher) · 💥 (io trap/self-test gagal) · 📲 (ei)
for m in (b'\xed\xa0\xbc\xed\xbe\xaf',        # 🎯 U+1F3AF watcher
          b'\xed\xa0\xbd\xed\xb2\xa5',        # 💥 U+1F4A5 exception/self-test gagal
          b'\xed\xa0\xbd\xed\xb3\xb2'):       # 📲 U+1F4F2 ExternalInterface
    assert m in d, 'kontrak v36 emoji hilang: %r' % m

# ---- terlarang di dex v36 ----
for ban in (b'v19', b'v33', b'v34', b'v35',
            b'Log_Clean"] = true"',
            # banner lama v30 — diganti format #<SERVER> : AKTIF
            b'</span> loginchecknative',
            b'(5051 siap)',
            b'</span> config \xc2\xb7 <span class=bp>9528</span>',
            # emoji lama yang dirapikan v35
            b'\xed\xa0\xbc\xed\xbe\xae',            # 🎮 U+1F3AE → 🕹️
            b'\xed\xa0\xbd\xed\xb6\xbc\xef\xb8\x8f',  # 🖼️ U+1F5BC U+FE0F → 📥
            b'\xed\xa0\xbd\xed\xb5\x94',            # 🕔 U+1F554 → 🕹️
            # bug/wording fase lama (warisan)
            b'(1 event: enterGame)', b'batas fase gameServer', b'eventRaw(ep.event)',
            b'long-poll timeout 10 dtk tanpa data',
            b'function togDetail', b'id=bsid',
            b'socket.io EIO=3 \xc2\xb7 polling',
            b'polling GET \xe2\x80\x94 timeout 10 s',
            b'2probe \xe2\x86\x92 3probe',
            b'41 \xe2\x80\x94 client disconnect',
            b'function xMain', b'function engineLabel',
            b"icon:'check}}\n",
            b'exit-history.ndjson',
            b'serverListJson', b'enterGameResponse', b'routeEvent', b'ACK: 43',
            b'atlas \xc2\xa7', b'LOGIN-SERVER-PLAN.md', b' \xe2\x80\x94 Bagian ',
            b'owner edit \xe2\x80\x94 seed tidak menimpa', b'\xc2\xa72.5',
            b'MAIN-SERVER-STUDY'):
    assert ban not in d, 'string terlarang masih ada di dex v36: %r' % ban

# ---- FIX FATAL bersyarat: kutip penutup console TIDAK BOLEH berbentuk rusak ----
assert b"icon:'check}}\n" not in d, "console rusak (kutip tak ditutup) MASIH ADA — v32 menolak"

# ======================================================================
# HEADER DEX — RUMUS SPEC (warisan v23/v25..v35)
# ======================================================================
d[12:32] = hashlib.sha1(bytes(d[32:])).digest()
d[8:12]  = struct.pack('<I', zlib.adler32(bytes(d[12:])) & 0xFFFFFFFF)

# ======================================================================
# VERIFIKASI STRUKTUR DEX (warisan v25) — cermin DexFileVerifier ART.
# ======================================================================
def u32(off): return struct.unpack_from('<I', d, off)[0]

size = len(d)
assert u32(8) == (zlib.adler32(bytes(d[12:])) & 0xFFFFFFFF), 'adler32 header tidak sah'
assert bytes(d[12:32]) == hashlib.sha1(bytes(d[32:])).digest(), 'SHA1 signature tidak sah'
assert bytes(d[:8]) == b'dex\n035\x00', 'magic dex bukan 035'
assert u32(32) == size, 'file_size != ukuran file'
assert u32(36) == 0x70, 'header_size != 0x70'
assert u32(40) == 0x12345678, 'endian_tag tidak sah'
map_off = u32(52)
assert 0x70 <= map_off < size, 'map_off di luar file'
nmap = u32(map_off)
assert map_off + 4 + nmap * 12 == size, \
    'map_list tidak berakhir TEPAT di EOF (map_off=%d entri=%d akhir=%d size=%d)' \
    % (map_off, nmap, map_off + 4 + nmap * 12, size)
VALID = {0x0000, 0x0001, 0x0002, 0x0003, 0x0004, 0x0005, 0x0006,
         0x1000, 0x1001, 0x1002, 0x1003,
         0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006}
ELEM = {0x0000: 0, 0x0001: 4, 0x0002: 4, 0x0003: 12, 0x0004: 8,
        0x0005: 8, 0x0006: 32, 0x1001: 0, 0x1002: 4, 0x1003: 4,
        0x2000: 0, 0x2001: 0, 0x2002: 0, 0x2003: 0, 0x2004: 0,
        0x2005: 0, 0x2006: 0}
items = []
for i in range(nmap):
    e = map_off + 4 + i * 12
    typ    = struct.unpack_from('<H', d, e)[0]
    unused = struct.unpack_from('<H', d, e + 2)[0]
    cnt    = u32(e + 4)
    off    = u32(e + 8)
    assert unused == 0, 'map_item.unused != 0 (entri %d)' % i
    assert typ in VALID, 'tipe map tidak sah: 0x%04x (entri %d)' % (typ, i)
    assert 0 <= off < size, 'offset map di luar file: tipe 0x%04x off %d' % (typ, i)
    items.append((off, cnt, typ, i))
items.sort()
assert items[0][2] == 0x0000 and items[0][0] == 0 and items[0][1] == 1, \
    'map tidak diawali header section'
for a, b in zip(items, items[1:]):
    assert a[0] < b[0], 'offset map tidak naik: 0x%04x @%d lalu 0x%04x @%d' % (a[2], a[0], b[2], b[0])
    ea = ELEM.get(a[2], 0)
    if ea:
        assert a[0] + a[1] * ea <= b[0], \
            'section 0x%04x (off %d cnt %d) menimpa section 0x%04x' % (a[2], a[0], a[1], b[2])
assert items[-1][2] == 0x1000 and items[-1][0] == map_off and items[-1][1] == 1, \
    'map_list bukan section penutup (ditemukan tipe 0x%04x)' % items[-1][2]
sec = [(56, 60, 'string_ids', 4), (64, 68, 'type_ids', 4),
       (72, 76, 'proto_ids', 12), (80, 84, 'field_ids', 8),
       (88, 92, 'method_ids', 8), (96, 100, 'class_defs', 32)]
for sz_field, off_field, name, esz in sec:
    cnt = u32(sz_field)
    off = u32(off_field)
    assert cnt == 0 or (0x70 <= off and off + cnt * esz <= size), \
        'section %s di luar file (off=%d cnt=%d)' % (name, off, cnt)

import os
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'wb').write(bytes(d))
print('PATCH OK (v36 — capture v5 anti-senyap + io trap + watcher 🎯 + banner stream): %s -> %s (%d B)' % (IN, OUT, len(d)))
print('  checksum 0x%08x | sha1 %s | map %d entri berakhir tepat di EOF' % (
    u32(8), hashlib.sha1(bytes(d[32:])).hexdigest()[:16] + '…', nmap))
print('sha256 classes2.dex v36: %s' % hashlib.sha256(bytes(d)).hexdigest())
