#!/usr/bin/env python3
# PATCH MARKER DEX v29 — classes2.dex LOGIN-SERVER (pola v20..v28 — rumus spec
# DEX + verifikasi struktur penuh, warisan fix force-close v25).
#
# ARAHAN OWNER (kontrol penuh lewat CONTOH LOG — dokumen CONTOH-LOG.md, teks
# diverifikasi VERBATIM di js/main.min_777039fc.js 4,9 MB dari APK):
#   1. "SDK - SERVER , LOGIN - SERVER, MAIN - SERVER, CHAT - SERVER,
#      DUNGEON - SERVER . SELEBIHNYA NAMANYA LOG SESUAI DENGAN KAMUS
#      MAIN.MIN.JS" → ENAM TAG: 5 di atas + SISTEM (kata owner: "[ INDEX-NATIVE ]
#      manifest STARTGAME UPGRADE SETTING BS ITU SEMUA MASUKNYA DI [ SISTEM ]").
#   2. FORMAT BARIS = `HH:MM [ BAGIAN ] icon pesan` — tag di SETIAP baris,
#      SATU garis waktu kronologis, TANPA blok per server (kata owner:
#      "kenyataan gak akan mgkin log bisa urut sesuai server ituu").
#   3. PORT hanya di BANNER paling atas, SEKALI.
#   4. IKON = 25 ikon sistem game tutup (kontrol owner: "emoji ya bahasa
#      sistem game nya dong") — field `icon` NDJSON.
#   5. TEKS = kata main.min.js / index-native.html / wire asli + ANGKA —
#      NOL kalimat karangan; sid TIDAK PERNAH di teks (owner: "GANTI TEKS
#      PENGGANTI LAIN" → msg pakai <eio-1>/<eio-2>/<sid>).
#   6. ANTI-SENYAP 3 LAPIS: 💤 denyut 1 dtk (client) · ⏳ naik 5 s/10 s ·
#      🛑 pipa log mati dari 4000 (N2, batas 3 dtk bagi sid berdenyut).
#   7. 4 CACAT CAPTURE DIPERBAIKI: ① hook XHR tidak lagi melompati
#      /socket.io ② flush worker diberi x.timeout=8000 + x.onloadend
#      (inflight TIDAK PERNAH nyangkut) ③ worker XHR gagal status 0 ×2 =
#      ALIH-KENDALI ke main thread (r:'takeover') ④ denyut 1 dtk.
#
# RUMUS HEADER DEX (spec — warisan v23/v25..v28, dipertahankan):
#   signature (SHA-1)  @ offset 12..32, dihitung atas d[32:] s/d akhir file
#   checksum (adler32) @ offset 8..12,  dihitung atas d[12:] s/d akhir file
# VERIFIKASI STRUKTUR (warisan v25 — wajib): checksum+signature self-check,
# header magic/file_size/header_size/endian_tag, map_list di-parse PENUH
# (entri berakhir TEPAT di EOF, offset naik, section header dalam batas).
#
# MARKER (4 "v19" di sumber, rotasi konteks): SEMUA → v29 (formatter =
# APK — satu nomor versi, tanpa sub-versi formatter).
import struct, sys, hashlib, zlib

IN  = sys.argv[1] if len(sys.argv) > 1 else '/tmp/v29/dexout/classes.dex'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/v29/dexout/classes2.dex'

d = bytearray(open(IN, 'rb').read())
assert d[:4] == b'dex\n', 'bukan dex'
n = d.count(b'v19')
assert n == 4, 'v19 count %d != 4 — dex base tidak sesuai' % n
for ban in (b'v18', b'v20', b'v21', b'v22', b'v23', b'v24', b'v25', b'v26',
            b'v27', b'v28', b'v29'):
    assert ban not in d, ban.decode() + ' ada di base? (sumber harus netral)'

# rotasi: dashboard ver + banner + starter + crashhook → SEMUA v29
assert d.count(b'id=ver>v19<') == 1, 'span ver v19 tidak unik'
assert d.count(b'MOD-LOCALSERVER v19</div>') == 1, 'banner v19 tidak unik'
d = d.replace(b'id=ver>v19<', b'id=ver>v29<')
d = d.replace(b'MOD-LOCALSERVER v19</div>', b'MOD-LOCALSERVER v29</div>')
assert d.count(b'v19') == 2, 'sisa v19 harus 2 (starter + crashhook): %d' % d.count(b'v19')
d = d.replace(b'v19', b'v29')
assert d.count(b'v29') == 4 and b'v19' not in d and b'v20' not in d

# ---- kontrak warisan login-server (v20..v27) ----
for m in (b'MOD-LOCALSERVER v29', b'>v29<', b'handler.process',
          b'DragonBall Local', b'LOGIN-SERVER', b'login-server',
          b'history.sqlite', b'SaveUserEnterInfo',
          b'server.ndjson', b'level":"ERROR', b'404 MISSING: ',
          b'abnormal exit: ', b'antre polling', b'WS langsung',
          b'upgrade selesai', b'__listenerport',
          b'long-poll timeout 10 dtk tanpa data',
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
for m in (b'__dbSid',                             # sid sesi halaman
          b'device halaman game: ua=',            # baris CLIENT meta
          b'resource sweep dibatasi 3000',        # sweep resource timing
          b'halaman hidup',                       # heartbeat FPS
          b'longtask',                            # UI macet >50 ms
          b'lifecycle DOMContentLoaded',          # lifecycle
          b'console.timeEnd ',                    # console lengkap
          b'console.group',                       # kedalaman group
          b'PerformanceObserver',                 # longtask observer
          b"m=='longtask'",                       # isBad longtask
          b'stack:',                              # detail stack (klik baris)
          b'"stack":"',                           # NDJSON field stack
          b'navigator.sendBeacon',                # flush terakhir
          b'visibilitychange',
          b'setTimeout(tick,400)'):               # loop tick backoff capture v2
    assert m in d, 'kontrak v26 hilang: %s' % m.decode()

# ---- kontrak v27 (capture v3: worker watchdog + script-start + ei) ----
for m in (b'__dbWorkerReady',                          # tanda worker siap di window
          b'workerMain',                               # sumber worker (toString)
          b'watchdog main thread tidak merespons ~',   # WARN saat main thread beku
          b'watchdog main thread pulih setelah beku ~',# INFO pemulihan
          b'watchdog main thread belum pernah merespons ~',  # beku sejak awal
          b'beat 1 dtk berhenti',                      # fakta sinyal beku
          b'kejadian terakhir: ',                      # label aktivitas terakhir
          b"m=='watchdog'",                            # isBad watchdog
          b'script mulai: ',                           # MutationObserver mulai
          b'media mulai: ',                            # MutationObserver media
          b'MutationObserver',                         # mekanisme script-start
          b'ExternalInterface call ',                  # saksi jembatan native
          b'ExternalInterface addCallback ',           # callback terdaftar
          b'ExternalInterface hook terpasang',         # hook terpasang (egret ada)
          b"'request: '+e.reqPreview",                 # detail CLIENT (klik)
          b"'('+workerMain.toString()+')()'"):         # pembentukan worker Blob
    assert m in d, 'kontrak v27 hilang: %s' % m.decode()

# ---- kontrak v28 (N1 + N2 watchdog — fakta server sendiri) ----
for m in (b"k=='WATCH'",                                # emojiOf legacy
          b"m=='N2'",
          b" dtk \xe2\x80\x94 client tidak mengirim '5' \xe2\x80\x94 upgrade websocket tidak selesai",
          b'client bisu ',                              # N2 teks lawas (tanpa denyut)
          b' dtk \xe2\x80\x94 batch terakhir sid ',
          b' \xe2\x80\x94 worker beat mati',
          b'watchdog-n1-n2',                            # nama thread
          b'mini-server up',
          b"function textLines",                        # formatter murni (uji smoke)
          b"function emojiOf"):                         # fallback ikon baris lama
    assert m in d, 'kontrak v28 hilang: %s' % m.decode()

# ---- kontrak v29 BARU — FORMAT CONTROL OWNER ----
# (a) NDJSON: field tag/ikon/teks baris (LoggerCore.toJson)
for m in (b'"bagian":"', b'"icon":"', b'"msg":"',
          # (b) ENAM TAG (LoggerCore konstanta + dashboard banner)
          b'SISTEM', b'SDK-SERVER', b'LOGIN-SERVER', b'MAIN-SERVER',
          b'CHAT-SERVER', b'DUNGEON-SERVER',
          b'>SDK-SERVER</span>', b'>LOGIN-SERVER</span>', b'>MAIN-SERVER</span>',
          b'>CHAT-SERVER</span>', b'>DUNGEON-SERVER</span>',
          b'com.db.local \xc2\xb7 natural \xc2\xb7 MOD-LOCALSERVER v29',
          # (c) teks baris — kamus wire + main.min.js (msg)
          b'loginchecknative ',                       # + code 0 · userid
          b'430 ret 0 ',                              # ACK GetServerList
          b'431 ret 0 ',                              # ACK SaveHistory
          b'<eio-',                                   # pengganti sid mentah di msg
          b'socket.io EIO=3',                         # open sesi login
          b'serverItem.url',                          # open sesi game (main.min.js)
          b'websocket upgrade',                       # baris 101
          b'2probe',                                  # probe verbatim
          b'timeout 10 s',                            # polling GET hening
          b'loadSingleScript',                        # loader index-native.html
          b'pipa log mati',                           # N2 berdenyut — 🛑 dari 4000
          b'tidak di-bind',                           # 🚫 port tidak ada (contoh B)
          b'tidak terjadi',                           # 🎯 verify — tidak terjadi
          b'tanpa verify', b'clientStartGame tidak berjalan',   # 🧠 catatan 4000
          # (d) anti-senyap 3 lapis — denyut 1 dtk + eskalasi + takeover
          b"cap('beat',null,'",                       # denyut (teks verbatim di bawah)
          '\u7f51\u7edc\u5df2\u8fde\u63a5\uff0c\u7b49\u5f85\u9a8c\u8bc1'.encode('utf-8'),
          b"x.timeout=8000", b"x.onloadend",          # ② flush worker tak nyangkut
          b"r:'takeover'", b'__dbWorkerTakeover',     # ③ alih-kendali worker→main
          # (e) dashboard — render baris bersih + detail fakta diklik
          b'function togDetail', b'function bagianOf', b'function mainOf',
          b"function copyLines", b'entryLines(e,isDup(e))'):
    assert m in d, 'kontrak v29 hilang: %r' % m

# ---- R29 + v29: DILARANG di dex ----
for ban in (b'pola socket GAME',
            b'gameserver belum dibangun',
            b"menunggu event 'verify' dari server",
            b'loading macet di sini',
            b'koneksi ke-2 setelah login dijawab',
            # formatter v20 (×N/gabung) dicabut — baris = SATU kejadian, apa adanya
            b'function xMain', b'function engineLabel', b'CLIENT script \xc3\x97',
            b'SDK-CONFIG seed \xc3\x97', b'WS EVENT (no ack): ',
            # sid mentah TIDAK PERNAH di teks baris (kontrak msg) — v29 melarang
            # pola lama "sid=" + sid di msg watcher (teks N2 lama):
            b'batch terakhir sid s-'):
    assert ban not in d, 'string terlarang masih ada di dex v29: %r' % ban

# ---- FIX FATAL bersyarat: kutip penutup console TIDAK BOLEH berbentuk rusak ----
assert b"icon:'check}}\n" not in d, "console rusak (kutip tak ditutup) MASIH ADA — v29 menolak"

# ---- bersih teks (81.2): rujukan internal DIHAPUS dari kata server ----
for ban in (b'atlas \xc2\xa7',
            b'LOGIN-SERVER-PLAN.md',
            b' \xe2\x80\x94 Bagian 21',
            b'owner edit \xe2\x80\x94 seed tidak menimpa'):
    assert ban not in d, 'rujukan internal masih ada di teks log: %s' % ban.decode()

# ---- terlarang (fabrikasi lama v18 + baris ANALYSIS yang dicabut Bagian 83) ----
for m in (b'serverListJson', b'enterGameResponse', b'routeEvent', b'"ACK: 43'):
    assert m not in d, 'fabrikasi lama terdeteksi: %s' % m.decode()

# ======================================================================
# HEADER DEX — RUMUS SPEC (warisan v23/v25..v28):
#   SHA-1   @12..32 atas d[32:]        — BUKAN ekor file
#   adler32 @8..12  atas d[12:]        — rentang PENUH s/d akhir file
# dilarang keras menulis APAPUN setelah offset header — 20 byte terakhir
# dex adalah ekor map_list (pelajaran force-close v24).
# ======================================================================
d[12:32] = hashlib.sha1(bytes(d[32:])).digest()
d[8:12]  = struct.pack('<I', zlib.adler32(bytes(d[12:])) & 0xFFFFFFFF)

# ======================================================================
# VERIFIKASI STRUKTUR DEX (warisan v25) — cermin DexFileVerifier ART.
# Kegagalan APAPUN = sys.exit(1) — dex cacat tidak pernah sampai ke APK.
# ======================================================================
def u32(off): return struct.unpack_from('<I', d, off)[0]

size = len(d)
# 1) checksum & signature SAH (dihitung ulang dari file final)
assert u32(8) == (zlib.adler32(bytes(d[12:])) & 0xFFFFFFFF), 'adler32 header tidak sah'
assert bytes(d[12:32]) == hashlib.sha1(bytes(d[32:])).digest(), 'SHA1 signature tidak sah'
# 2) header
assert bytes(d[:8]) == b'dex\n035\x00', 'magic dex bukan 035'
assert u32(32) == size, 'file_size != ukuran file'
assert u32(36) == 0x70, 'header_size != 0x70'
assert u32(40) == 0x12345678, 'endian_tag tidak sah'
# 3) map_list di-parse PENUH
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
print('PATCH OK (v29 — format control owner: 6 tag + 25 ikon + anti-senyap 3 lapis): %s -> %s (%d B)' % (IN, OUT, len(d)))
print('  checksum 0x%08x | sha1 %s | map %d entri berakhir tepat di EOF' % (
    u32(8), hashlib.sha1(bytes(d[32:])).hexdigest()[:16] + '…', nmap))
print('sha256 classes2.dex v29: %s' % hashlib.sha256(bytes(d)).hexdigest())
