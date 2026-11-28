#!/usr/bin/env python3
# PATCH MARKER DEX v29 — classes2.dex LOGIN-SERVER (pola v20..v28 — rumus spec
# DEX + verifikasi struktur penuh, warisan fix force-close v25).
#
# ARAHAN OWNER (28 Nov 2026, kata-kata persis):
#   "anda ini emang anjing !! log yg saya kirim itu log yg dari hasil anda !
#    saya tanya di game sedang loading sedangkan log anda kek tai begitu
#    jelas gk dia itu lagi loading itu ngapain !! suruh rombak log malah kek
#    tai hasilnya sama jeleknya !! gk ada yg berubah total .!!"
#   (lanjutan KESALAHAN 8 Bagian 85: "INI LOG HARUS NATURAL BUKAN DI DIKTE!!")
# → v29 = IMPLEMENTASI FORMAT v7 ERUDA-TIRU (85.5, oke implisit "suruh
#   rombak log"):
#   1. R29 DITKTE DIHAPUS DARI DEX: SocketIoHandler — ekor "pola socket GAME:
#      client menunggu event 'verify' dari server (fase gameserver belum
#      dibangun) — loading macet di sini" di long-poll timeout + ekor
#      "koneksi ke-2 setelah login dijawab = pola socket GAME — ..." di open.
#      Yang tersisa = fakta ukuran server sendiri (umur/diterima/dikirim/
#      upgrade WS + N1/N2 yang sudah disetujui Bagian 76–81).
#   2. R25–R28 + R30: formatter v20 eruda-tiru di LoggerHandler (nama file,
#      ×N pengulangan, chatter digabung, frame engine.io per sesi digabung,
#      status berwarna) — NOL narasi formatter.
#
# RUMUS HEADER DEX (spec — warisan v23/v25..v28, dipertahankan):
#   signature (SHA-1)  @ offset 12..32, dihitung atas d[32:] s/d akhir file
#   checksum (adler32) @ offset 8..12,  dihitung atas d[12:] s/d akhir file
# VERIFIKASI STRUKTUR (warisan v25 — wajib): checksum+signature self-check,
# header magic/file_size/header_size/endian_tag, map_list di-parse PENUH
# (17 entri berakhir TEPAT di EOF, offset naik, elemen tetap dicek,
# map_list 0x1000 penutup), section header dalam batas. Gagal = sys.exit.
#
# MARKER (4 "v19" di sumber, rotasi KONTEKS — bukan count-saja):
#   LoggerHandler <span id=ver>v19</span>          → v20 (formatter v20)
#   LoggerHandler banner ...MOD-LOCALSERVER v19</div> → v20 (formatter v20)
#   LocalServerStarter ...MOD-LOCALSERVER v19 — serverRoot=  → v29 (APK)
#   CrashHook      MOD-LOCALSERVER v19 — CRASH REPORT        → v29 (APK)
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

# rotasi KONTEKS: dashboard = formatter v20; server (BOOT/crash) = APK v29
assert d.count(b'id=ver>v19<') == 1, 'span ver v19 tidak unik'
assert d.count(b'MOD-LOCALSERVER v19</div>') == 1, 'banner v19 tidak unik'
d = d.replace(b'id=ver>v19<', b'id=ver>v20<')
d = d.replace(b'MOD-LOCALSERVER v19</div>', b'MOD-LOCALSERVER v20</div>')
assert d.count(b'v19') == 2, 'sisa v19 harus 2 (starter + crashhook): %d' % d.count(b'v19')
d = d.replace(b'v19', b'v29')
assert d.count(b'v29') == 2 and d.count(b'v20') == 2 and b'v19' not in d

# ---- kontrak login-server (warisan v20..v27 — tetap wajib di v29) ----
for m in (b'MOD-LOCALSERVER v29', b'>v20<', b'handler.process',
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

# ---- kontrak v24 (capture client — Bagian 72, tetap wajib di v29) ----
# catatan v29: ekor dikte 'pola socket GAME: client menunggu event ' +
# 'loading macet di sini' DIHAPUS dari dex (R29) — pindah ke daftar DILARANG.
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

# ---- kontrak v26 (capture v2 + fix fatal console — tetap wajib di v29) ----
for m in (b'__dbSid',                             # sid sesi halaman
          b'device halaman game: ua=',            # baris CLIENT meta
          b'resource sweep dibatasi 3000',        # sweep resource timing
          b'halaman hidup',                       # heartbeat FPS
          b'longtask',                            # UI macet >50 ms
          b'lifecycle DOMContentLoaded',          # lifecycle
          b'console.timeEnd ',                    # console lengkap
          b'console.group',                       # kedalaman group
          b'PerformanceObserver',                 # longtask observer
          b"m=='longtask'",                       # badge WARN longtask
          b'stack:',                              # sub-baris stack dashboard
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
          b"m=='watchdog'",                            # badge WARN watchdog (isBad)
          b'script mulai: ',                           # MutationObserver mulai
          b'media mulai: ',                            # MutationObserver media
          b'MutationObserver',                         # mekanisme script-start
          b'ExternalInterface call ',                  # saksi jembatan native
          b'ExternalInterface addCallback ',           # callback terdaftar
          b'ExternalInterface hook terpasang',         # hook terpasang (egret ada)
          b"'request: '+e.reqPreview",                 # detail CLIENT v3 (formatter)
          # catatan v29: penanda komentar 'CLIENT v3' di JS dashboard tidak
          # lagi diwajibkan — formatter v20 menulis ulang blok render; fitur
          # detail CLIENT dijaga oleh kontrak "'request: '+e.reqPreview".
          b"'('+workerMain.toString()+')()'"):         # pembentukan worker Blob
    assert m in d, 'kontrak v27 hilang: %s' % m.decode()

# ---- kontrak v28 (N1 + N2 watchdog — fakta server sendiri, tetap di v29) ----
for m in (b"k=='WATCH'",                                # kind watchdog (formatter)
          b"m=='N2'",                                   # N2 batch client bisu
          b" dtk \xe2\x80\x94 client tidak mengirim '5' \xe2\x80\x94 upgrade websocket tidak selesai",
          b'client bisu ',                              # N2 teks
          b' dtk \xe2\x80\x94 batch terakhir sid ',
          b' \xe2\x80\x94 worker beat mati',
          b'watchdog-n1-n2',                            # nama thread
          b'mini-server up',                            # formatter: pengelompok boot (R18)
          b"function textLines",                        # formatter murni (uji smoke)
          b"function emojiOf"):                         # peta emoji (chip port)
    assert m in d, 'kontrak v28 hilang: %s' % m.decode()

# ---- kontrak v29 BARU (formatter v20 eruda-tiru + R29) ----
for m in (b'function pushEntry',                       # mesin render satu
          b'function normQ',                           # R25 nama file
          b'function engineLabel',                     # R28 label frame
          b'function factSep',                         # fakta sesi → ' · '
          b'function itemLines',                       # baris + ↳
          b'function xMain',                           # R26 ×N
          b'GET socket.io polling sid=',               # baris long-poll hang
          b'socket.io sid=',                           # baris gabungan sesi
          b'upgrade WS 101',                           # label upgrade
          b'noop ',                                    # label noop 6
          b'CLIENT script \xc3\x97',                   # R27 chatter script (×)
          b'SDK-CONFIG seed \xc3\x97',                 # R27 chatter seed (×)
          b'WS EVENT (no ack): ',                      # paket bermakna (kata dex)
          b"function copyLines",                       # salin = teks render
          b'entryLines(e,isDup(e))'):                  # kompat salin (needle v63)
    assert m in d, 'kontrak v29 hilang: %s' % m.decode()

# ---- R29: DITKTE DILARANG di dex v29 ----
for ban in (b'pola socket GAME',
            b'gameserver belum dibangun',
            b"menunggu event 'verify' dari server",
            b'loading macet di sini',
            b'koneksi ke-2 setelah login dijawab'):
    assert ban not in d, 'dikte masih ada di dex v29: %s' % ban.decode()

# ---- FIX FATAL bersyarat: kutip penutup console TIDAK BOLEH berbentuk rusak ----
assert b"icon:'check}}\n" not in d, "console rusak (kutip tak ditutup) MASIH ADA — v29 menolak"

# ---- bersih teks (81.2): rujukan internal DIHAPUS dari kata server ----
for ban in (b'atlas \xc2\xa7',                 # "atlas §" di TEKS (komentar Java tidak masuk dex)
            b'LOGIN-SERVER-PLAN.md',
            b' \xe2\x80\x94 Bagian 21',        # " — Bagian 21"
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
# 3) map_list di-parse PENUH — layout map_item YANG BENAR:
#      ushort type; ushort unused; uint size(=jumlah item); uint offset;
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
print('PATCH OK (v29 — rumus spec + verifikasi struktur penuh): %s -> %s (%d B)' % (IN, OUT, len(d)))
print('  checksum 0x%08x | sha1 %s | map %d entri berakhir tepat di EOF' % (
    u32(8), hashlib.sha1(bytes(d[32:])).hexdigest()[:16] + '…', nmap))
print('sha256 classes2.dex v29: %s' % hashlib.sha256(bytes(d)).hexdigest())
