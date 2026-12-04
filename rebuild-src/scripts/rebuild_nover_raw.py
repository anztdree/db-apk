#!/usr/bin/env python3
# REBUILD RAW-COPY NATURAL (tanpa label versi) — pola REBUILD-PATTERN.md penuh.
#
# Direktif owner: "kalau sudah paham rebuild.. baik apk atau logger mohon
# jangan pakai versi . kita butuh nuansa Natural" — dex TANPA penanda versi
# (span ver dihapus, banner/BOOT/crash cukup MOD-LOCALSERVER), nama artefak
# dan versi APK TETAP 1.0.0 (versionName/versionCode manifest tidak disentuh).
#
# ISI rebuild ini (readme ## 95):
#   1. classes2.dex BARU — error internal TIDAK senyap (LoggerCore.internalError
#      + 5 titik catch mencetak), monitor site tanpa versi, kontrak marker
#      diperbarui (teks watcher capture v6).
#   2. assets/server_root/monitor/* DIGANTI dengan monitor-site/ repo
#      (7 panel — STREAM KAWAT KAMUS ACTION DUNIA SEHAT ARSIP, tanpa versi).
#   3. Entri lain byte-per-byte IDENTIK (pola raw-copy terbukti).
#
# Base = APK 1.0.0 SIGNED natural ## 95 (blob LFS release-mod/
# db-local(MOD-LOCALSERVER-1.0.0).apk, sha256 7b2f2964…) — rantai terbukti
# jalan di device. Round ini (## 96): log satu alur tanpa tag, tanpa baris
# pemburu 🎯/🧠, tanpa port 9527/9530 di log, bahasa log Inggris.
import struct, zlib, sys, hashlib, os, zipfile

BASE = '/tmp/nover/base_1000.apk'   # blob LFS 1.0.0 (sha diverifikasi di bawah)
DEX2 = '/tmp/nover/dexout/classes2.dex'
MON  = '/home/z/db-apk/monitor-site'
OUT  = '/tmp/nover/unsigned.apk'

def sha(b): return hashlib.sha256(b).hexdigest()

base = open(BASE, 'rb').read()
assert sha(base) == '7b2f29648ee725ca0c6cc63b41d3e581a3ff94010ebf75a0c65184fb38508f86', \
    'base BUKAN APK natural ## 95 signed: ' + sha(base)
print('sanity: base APK natural ## 95 OK — %d B' % len(base))

dex2 = open(DEX2, 'rb').read()
assert dex2[:4] == b'dex\n', 'bukan dex'
# ---- kontrak dex natural (gate kedua setelah patch_marker_nover.py) ----
for ban in tuple(bytes('v%d' % n, 'ascii') for n in range(18, 38)):
    assert ban not in dex2, 'penanda versi masih ada di dex: ' + ban
assert b'id=ver>' not in dex2 and b'MOD-LOCALSERVER v' not in dex2, 'versi masih ada di dex'
assert dex2.count(b'MOD-LOCALSERVER') == 3, 'MOD-LOCALSERVER harus 3: %d' % dex2.count(b'MOD-LOCALSERVER')
assert b'9528' not in dex2, 'CDN lama 9528 masih ada di dex'
assert b'#CONFIG-BIN' not in dex2 and b'#SDK-SERVER' not in dex2, 'banner port internal masih ada'
assert b'\xf0\x9f\x8e\xaf' not in dex2, '🎯 watcher masih ada di dex'
assert b'\xf0\x9f\xa7\xa0' not in dex2, '🧠 brain masih ada di dex'
assert b'AKTIF' not in dex2, 'AKTIF masih ada di dex (harus UP)'
assert b'scheduleEnterGameWatcher' not in dex2, 'watcher enterGame masih ada'
assert b'kirim' not in dex2 and b'terima' not in dex2, 'bahasa log masih Indonesia (kirim/terima)'
for m in (b'MOD-LOCALSERVER', b'handler.process',
          b'DragonBall Local', b'LOGIN-SERVER', b'login-server',
          b'history.sqlite', b'SaveUserEnterInfo',
          b'server.ndjson', b'level":"ERROR', b'404 MISSING: ',
          b'abnormal exit: ', b'polling queue', b'ws direct',
          b'upgrade complete', b'__listenerport',
          b'#CONFIG-SERVER 5050 : UP', b'#LOGIN-SERVER 5051 : UP',
          b'#MAIN-SERVER 5052 : UP', b'#CHAT-SERVER 5053 : UP',
          b'#DUNGEON-SERVER 5054 : UP', b'#LOGGER ',
          b'<span class=bt>CONFIG-SERVER</span> <span class=bp>5050</span>',
          b'<span class=bt>LOGIN-SERVER</span> <span class=bp>5051</span>',
          b'<span class=bt>MAIN-SERVER</span> <span class=bp>5052</span>',
          b'<span class=bt>CHAT-SERVER</span> <span class=bp>5053</span>',
          b'<span class=bt>DUNGEON-SERVER</span> <span class=bp>5054</span>',
          b'/wire', b'function renderWire', b'LIVE PORTS:',
          b'monitor site = android/data/server/monitor/',
          b'monitor/monitor.js missing in android/data',
          b'/monitor.css', b'/monitor.js',
          b'serverItem url\xe2\x86\x92', b'loginPort', b'loginWebPort',
          b'/log/client', b'__dbClientCapture', b'CLIENT',
          b'console wrap: ', b'__dbCap', b'__dbIo',
          b'callback registered \xc2\xb7 executed',
          b'CALLBACK NOT REGISTERED (active ids: ',
          b'internal error \xe2\x80\x94 ',
          b'ClientCapture.inject \xe2\x80\x94 page served WITHOUT capture',
          b'challenge verify \xe2\x80\x94 push 42["verify"] failed',
          b'jembatan', b'42["verify","', b'TeaCrypt',
          b'MainServerConfig', b'MainServerSeeds', b'enterGame',
          b'dungeon-server', b'chat-server', b'serverItem.url',
          b'websocket upgrade complete',
          b'saveUserData enter', b'saveUserData done',
          b'game bridge installed',
          ):
    assert m in dex2, 'kontrak natural hilang: %r' % m[:60]
# D8 dedup: konstanta ' : UP' = 6 instansi (5 banner + default)
assert dex2.count(b' : UP') == 6, 'UP bannerOf harus 6 (dedup D8): %d' % dex2.count(b' : UP')
assert dex2.count(b'>UP</span>') == 6, 'UP dashboard harus 6: %d' % dex2.count(b'>UP</span>')
print('dex2 %d B (natural — TANPA versi: error tak senyap + capture v6 + monitor)' % len(dex2))

# ---- verifikasi struktur dex (jaga-jaga kedua) ----
def u32(buf, off): return struct.unpack_from('<I', buf, off)[0]
assert u32(dex2, 8) == (zlib.adler32(dex2[12:]) & 0xFFFFFFFF), 'adler32 header tidak sah'
assert dex2[12:32] == hashlib.sha1(dex2[32:]).digest(), 'SHA1 signature tidak sah'
map_off = u32(dex2, 52)
nmap = u32(dex2, map_off)
assert map_off + 4 + nmap * 12 == len(dex2), 'map tidak berakhir di EOF'
for i in range(nmap):
    off = u32(dex2, map_off + 4 + i * 12 + 8)
    assert 0 <= off < len(dex2), 'map offset di luar file (entri %d)' % i
print('verifikasi dex terpasang: checksum+signature sah, map %d entri < EOF' % nmap)

# ---- parse EOCD ----
eocd_i = base.rfind(b'PK\x05\x06')
assert eocd_i >= 0, 'EOCD tidak ditemukan'
(disk, cdisk, n_disk, n_tot, cd_size, cd_off, clen) = struct.unpack_from('<HHHHIIH', base, eocd_i + 4)
assert disk == 0 and cdisk == 0 and n_disk == n_tot, 'EOCD multi-disk?'
assert eocd_i + 22 + clen == len(base), 'ada comment/dataran setelah EOCD'
print('EOCD: %d entri, CD @ %d (%d B)' % (n_tot, cd_off, cd_size))

# ---- parse central directory → daftar entri raw ----
entries = []
i = cd_off
for _ in range(n_tot):
    sig, = struct.unpack_from('<I', base, i)
    assert sig == 0x02014b50, 'CD sig rusak di %d' % i
    (vmade, vneed, flags, method, mtime, mdate, crc, csize, usize,
     nlen, elen, clen2, dstart, iattr, eattr, loff) = struct.unpack_from('<HHHHHHIIIHHHHHII', base, i + 4)
    name = base[i + 46:i + 46 + nlen]
    extra = base[i + 46 + nlen:i + 46 + nlen + elen]
    comment = base[i + 46 + nlen + elen:i + 46 + nlen + elen + clen2]
    lfh_sig, = struct.unpack_from('<I', base, loff)
    assert lfh_sig == 0x04034b50, 'LFH sig rusak di %d' % loff
    lvneed, lflags, lmethod, lmtime, ldate, lcrc, lcsize, lusize, lnlen, lelen = \
        struct.unpack_from('<HHHHHIIIHH', base, loff + 4)
    assert lflags == flags and lmethod == method, 'LFH/CD flags-method beda: %r' % name
    assert (lflags & 0x8) == 0, 'data descriptor tidak didukung skrip ini: %r' % name
    lfh_fixed = base[loff:loff + 30]
    lfh_name  = base[loff + 30:loff + 30 + lnlen]
    lfh_extra = base[loff + 30 + lnlen:loff + 30 + lnlen + lelen]
    data = base[loff + 30 + lnlen + lelen:loff + 30 + lnlen + lelen + csize]
    assert name == lfh_name, 'nama LFH/CD beda: %r' % name
    entries.append(dict(name=name, vmade=vmade, vneed=vneed, flags=flags, method=method,
                        mtime=mtime, mdate=mdate, crc=crc, csize=csize, usize=usize,
                        iattr=iattr, eattr=eattr, lfh_fixed=bytearray(lfh_fixed),
                        lfh_extra=lfh_extra, cd_extra=extra, cd_comment=comment, data=data))
    i += 46 + nlen + elen + clen2
assert i == cd_off + cd_size, 'CD tidak habis tepat'

names = [e['name'].decode() for e in entries]
print('entri terbaca: %d (deflate=%d stored=%d)' % (
    len(entries),
    sum(1 for e in entries if e['method'] == 8),
    sum(1 for e in entries if e['method'] == 0)))

# ---- sanity kontrak rantai ----
for must in ('classes.dex', 'classes2.dex', 'assets/QHinfo',
             'assets/config_BS.properties',
             'assets/server_root/bs/resource/properties/clientversion.json',
             'assets/server_root/bs/upgrade/all.zip',
             'assets/server_root/bs/resource/properties/serversetting.json'):
    assert must in names, 'entri kontrak hilang: ' + must
idx = {e['name'].decode(): e for e in entries}
qh = idx['assets/QHinfo']
qd = qh['data'] if qh['method'] == 0 else zlib.decompress(qh['data'], -15)
assert qd == b'http://127.0.0.1:9530', 'QHinfo berubah!'
d1 = idx['classes.dex']
old_dex1 = d1['data'] if d1['method'] == 0 else zlib.decompress(d1['data'], -15)
# classes.dex TETAP: airplane patch v19 (8 unit) — sha + ukuran + byte patch
assert len(old_dex1) == 6697176, 'classes.dex harus 6.697.176 B (patch identik ukuran)'
assert sha(old_dex1) == '62803bb1592b378da3ebf2664795f538193b6b84a302b44ee247d7e5c1fcc8b4', \
    'classes.dex bukan airplane v19: ' + sha(old_dex1)
assert old_dex1[0x5e8180:0x5e8184] == bytes([0x28, 0x02, 0x00, 0x00]), 'patch v19 gerbang SDK init hilang'
assert old_dex1[0x5d2438:0x5d243c] == bytes([0x28, 0x02, 0x00, 0x00]), 'patch v19 gerbang HWLoginActivity hilang'
print('sanity: QHinfo proven — classes.dex airplane v19 dipertahankan byte-identik (%d B)' % len(old_dex1))

# monitor site: base 1.0.0 SUDAH punya 3 entri — DIGANTI isi baru (7 panel, natural)
MON_NAMES = ['assets/server_root/monitor/index.html',
             'assets/server_root/monitor/monitor.css',
             'assets/server_root/monitor/monitor.js']
MON_FILES = [(mn, MON + '/' + mn.rsplit('/', 1)[-1]) for mn in MON_NAMES]
for arc, p in MON_FILES:
    assert os.path.getsize(p) > 0, 'monitor kosong: ' + p
    assert arc in names, 'entri monitor tidak ada di base: ' + arc
midx = open(MON_FILES[0][1], 'rb').read()
assert b'src="/monitor.js"' in midx and b'id="p-stream"' in midx, \
    'index.html monitor tidak sesuai kontrak (satu stream tanpa tab)'
assert b'data-p=' not in midx and b'<nav' not in midx, \
    'monitor index masih membawa tab/panel (harus satu stream)'
assert b'9527' not in midx and b'9530' not in midx, 'port internal masih ada di monitor index'
assert b'v37' not in midx and b'id="ver"' not in midx, 'monitor index masih membawa versi'
mcss = open(MON_FILES[1][1], 'rb').read()
assert b'box-sizing' in mcss and b'#tabs' not in mcss, 'monitor.css tidak sesuai kontrak (tanpa tab)'
mjs = open(MON_FILES[2][1], 'rb').read()
assert b'emitItem' in mjs and b'/logs?mode=all' in mjs, 'monitor.js tidak sesuai kontrak'
assert b'renderWire' not in mjs and b'data-p' not in mjs, 'monitor.js masih membawa panel/tab'
assert b'9527' not in mjs and b'9530' not in mjs, 'port internal masih ada di monitor.js'
assert b'v37' not in mjs and b'MONITOR v' not in mjs, 'monitor.js masih membawa versi'
print('monitor site 3 file DIGANTI (natural): index.html %d B · monitor.css %d B · monitor.js %d B'
      % (len(midx), len(mcss), len(mjs)))

# ---- bangun zip baru ----
def comp(raw):
    _c = zlib.compressobj(9, zlib.DEFLATED, -15)
    return _c.compress(raw) + _c.flush()

newdata = {b'classes2.dex': (dex2, zlib.crc32(dex2) & 0xFFFFFFFF, len(dex2))}
for arc, p in MON_FILES:
    raw = open(p, 'rb').read()
    newdata[arc.encode()] = (raw, zlib.crc32(raw) & 0xFFFFFFFF, len(raw))
comp_cache = {}
for k, (raw, _, _) in newdata.items():
    comp_cache[k] = comp(raw)

out = bytearray()
newoffs = []
for e in entries:
    newoffs.append(len(out))
    nm = e['name']
    if nm in newdata:
        assert e['method'] == 8, '%s base bukan DEFLATED — metode harus dipertahankan' % nm.decode()
        data = comp_cache[nm]
        crc, usize = newdata[nm][1], newdata[nm][2]
        csize = len(data)
    else:
        data = e['data']
        crc, csize, usize = e['crc'], e['csize'], e['usize']
    lfh = bytearray(e['lfh_fixed'])
    struct.pack_into('<III', lfh, 14, crc, csize, usize)
    out += lfh
    out += e['name']
    out += e['lfh_extra']
    out += data

cd_start = len(out)
for k, e in enumerate(entries):
    nm = e['name']
    if nm in newdata:
        crc, csize, usize = newdata[nm][1], len(comp_cache[nm]), newdata[nm][2]
    else:
        crc, csize, usize = e['crc'], e['csize'], e['usize']
    rec = struct.pack('<IHHHHHHIIIHHHHHII', 0x02014b50, e['vmade'], e['vneed'], e['flags'],
                      e['method'], e['mtime'], e['mdate'],
                      crc, csize, usize,
                      len(e['name']), len(e['cd_extra']), len(e['cd_comment']),
                      0, e['iattr'], e['eattr'], newoffs[k])
    out += rec + e['name'] + e['cd_extra'] + e['cd_comment']
cd_size = len(out) - cd_start
out += struct.pack('<IHHHHIIH', 0x06054b50, 0, 0, len(entries), len(entries), cd_size, cd_start, 0)

open(OUT, 'wb').write(out)
print('tulis: %s — %d B' % (OUT, len(out)))

# ---- verifikasi ulang zip baru ----
z = zipfile.ZipFile(OUT)
n2 = z.namelist()
assert len(n2) == len(entries), 'jumlah entri berubah'
diff = []
zb = zipfile.ZipFile(BASE)
for e in entries:
    n = e['name'].decode()
    if e['name'] in newdata:   # kunci bytes (e['name'] asli dari zip)
        assert z.read(n) == newdata[e['name']][0], 'entri baru tidak persis: ' + n
        diff.append(n)
    else:
        if z.read(n) != zb.read(n):
            raise AssertionError('entri berubah: ' + n)
assert sorted(diff) == sorted(['classes2.dex'] + MON_NAMES), 'entri ganti tak terduga: %s' % diff
info = z.getinfo('resources.arsc')
assert info.compress_type == 0, 'arsc tidak STORED!'
print('verifikasi: %d entri, ganti %s (META-INF ikut base — diganti re-sign)'
      % (len(n2), sorted(diff)))
d8 = sum(1 for x in z.infolist() if x.compress_type == 8)
d0 = sum(1 for x in z.infolist() if x.compress_type == 0)
print('metode: %d deflate + %d stored' % (d8, d0))
print('REBUILD RAW-COPY NATURAL OK — %s (%d B)' % (OUT, os.path.getsize(OUT)))
print('sha256 classes2.dex natural:', sha(dex2))
