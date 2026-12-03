#!/usr/bin/env python3
# REBUILD RAW-COPY v37 — pola terdokumentasi (REBUILD-PATTERN.md, warisan v26..v36).
#
# ISI v37 (commit Bagian 37 — peta port baru oke owner + monitor site ke android/data):
#   1. PETA PORT BARU (kamus main.min.js terverifikasi biner):
#      LOGGER 4000 (fallback 4001) · CONFIG-BIN 9527 · CONFIG-SERVER 5050
#      (config bin url+update) · LOGIN-SERVER 5051 (loginPort+loginWebPort)
#      · MAIN-SERVER 5052 (serverItem.url) · CHAT-SERVER 5053 (chaturl)
#      · DUNGEON-SERVER 5054 (dungeonurl) · SDK-SERVER 9530 (QHinfo).
#      9528 (CDN lama) MATI — semua kawat menunjuk port baru.
#   2. MONITOR SITE KE ANDROID/DATA (arahan owner): index.html + monitor.css +
#      monitor.js disisipkan ke assets/server_root/monitor/ → ekstraksi
#      rekursif otomatis ke Android/data/com.db.local/server/monitor/ —
#      Logger 4000 disk-first, fallback embedded.
#   3. Dashboard v37: banner 8 server + panel KAWAT (/wire) + tag per port.
#
# Base = APK v36 SIGNED (sha256 de97e3dd…, 202.728.414 B) — rantai terbukti
# jalan di device (pola v26..v36: base signed sebelumnya + dex baru + re-sign).
# v37 mengganti SATU entri (classes2.dex) dan MENAMBAH TIGA entri
# (assets/server_root/monitor/*) — sisanya byte-per-byte IDENTIK.
#
# Invariant lineage yang TETAP diverifikasi:
#   - classes.dex = airplane v19 byte-identik (6.697.176 B, sha 62803bb1…)
#   - QHinfo = http://127.0.0.1:9530 (proven)
#   - resources.arsc STORED; entri kontrak assets lengkap
import struct, zlib, sys, hashlib, os, zipfile

BASE = '/tmp/v37/base_v36.apk'            # APK v36 signed dari LFS (sha cocok)
DEX2 = '/tmp/v37/dexout/classes2.dex'     # classes2.dex (login+game server v37)
MON  = '/home/z/db-apk/monitor-site'      # sumber monitor site (3 file)
OUT  = '/tmp/v37/v37_unsigned.apk'

def sha(b): return hashlib.sha256(b).hexdigest()

base = open(BASE, 'rb').read()
dex2 = open(DEX2, 'rb').read()
assert sha(base) == 'de97e3dd056c5f53c1f60e52ffcb3805b54d557ff06aa0fe80b647b55bdfa7b5', \
    'base BUKAN APK v36 signed: ' + sha(base)
print('sanity: base APK v36 OK — %d B' % len(base))

# ---- kontrak dex v37 (gate kedua setelah patch_marker_v37.py) ----
assert dex2[:4] == b'dex\n', 'bukan dex'
assert dex2.count(b'v37') == 4, 'marker v37 salah count: %d' % dex2.count(b'v37')
for ban in (b'v18', b'v19', b'v20', b'v21', b'v22', b'v23', b'v24', b'v25',
            b'v26', b'v27', b'v28', b'v29', b'v30', b'v31', b'v32', b'v33',
            b'v34', b'v35', b'v36', b'v19'):
    assert ban not in dex2, 'marker lama masih ada di dex v37: ' + ban
assert b'9528' not in dex2, 'CDN lama 9528 masih ada di dex v37'
for m in (b'MOD-LOCALSERVER v37', b'>v37<', b'handler.process',
          b'DragonBall Local', b'LOGIN-SERVER', b'login-server',
          b'history.sqlite', b'SaveUserEnterInfo',
          b'server.ndjson', b'level":"ERROR', b'404 MISSING: ',
          b'#CONFIG-BIN 9527 : AKTIF', b'#CONFIG-SERVER 5050 : AKTIF',
          b'#LOGIN-SERVER 5051 : AKTIF', b'#MAIN-SERVER 5052 : AKTIF',
          b'#CHAT-SERVER 5053 : AKTIF', b'#DUNGEON-SERVER 5054 : AKTIF',
          b'#SDK-SERVER 9530 : AKTIF',
          b'<span class=bt>CONFIG-SERVER</span> <span class=bp>5050</span>',
          b'<span class=bt>LOGIN-SERVER</span> <span class=bp>5051</span>',
          b'<span class=bt>MAIN-SERVER</span> <span class=bp>5052</span>',
          b'<span class=bt>CHAT-SERVER</span> <span class=bp>5053</span>',
          b'<span class=bt>DUNGEON-SERVER</span> <span class=bp>5054</span>',
          b'/wire', b'function renderWire', b'PORT HIDUP:',
          b'monitor site = android/data/server/monitor/',
          b'monitor/monitor.js tidak ada di android/data',
          b'/monitor.css', b'/monitor.js',
          b'serverItem url\xe2\x86\x92', b'loginPort', b'loginWebPort',
          b'/log/client', b'__dbClientCapture', b'CLIENT',
          b'server.ndjson', b'404 MISSING: ', b'abnormal exit: ',
          b'antre polling', b'WS langsung', b'upgrade selesai',
          b'__listenerport', b'console wrap: ', b'__dbCap', b'__dbIo',
          b'jembatan game terpasang', b'42["verify","', b'TeaCrypt',
          b'MainServerConfig', b'MainServerSeeds', b'enterGame',
          b'dungeon-server', b'chat-server', b'serverItem.url',
          b'websocket upgrade selesai',
          ):
    assert m in dex2, 'kontrak v37 hilang: %r' % m[:60]
assert dex2.count(b'AKTIF') == 16, 'AKTIF harus 16: %d' % dex2.count(b'AKTIF')
print('dex2 %d B (login+game server v37 — PETA PORT BARU + MONITOR KE ANDROID/DATA)' % len(dex2))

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

# monitor site: base v36 BELUM punya folder ini — tambah 3 entri baru
MON_NAMES = ['assets/server_root/monitor/index.html',
             'assets/server_root/monitor/monitor.css',
             'assets/server_root/monitor/monitor.js']
for mn in MON_NAMES:
    assert mn not in names, 'entri monitor sudah ada di base?! ' + mn
MON_FILES = [('assets/server_root/monitor/index.html', MON + '/index.html'),
             ('assets/server_root/monitor/monitor.css', MON + '/monitor.css'),
             ('assets/server_root/monitor/monitor.js', MON + '/monitor.js')]
for _, p in MON_FILES:
    assert os.path.getsize(p) > 0, 'monitor kosong: ' + p
midx = open(MON_FILES[0][1], 'rb').read()
assert b'src="/monitor.js"' in midx and b'v37' in midx, 'index.html monitor tidak sesuai kontrak'
mcss = open(MON_FILES[1][1], 'rb').read()
assert b'box-sizing' in mcss, 'monitor.css tidak sesuai kontrak'
mjs = open(MON_FILES[2][1], 'rb').read()
assert b'renderWire' in mjs, 'monitor.js tidak sesuai kontrak'
print('monitor site 3 file siap: index.html %d B · monitor.css %d B · monitor.js %d B'
      % (len(midx), len(mcss), len(mjs)))

# ---- bangun zip baru ----
def comp(raw):
    _c = zlib.compressobj(9, zlib.DEFLATED, -15)
    return _c.compress(raw) + _c.flush()

newdata = {b'classes2.dex': (dex2, zlib.crc32(dex2) & 0xFFFFFFFF, len(dex2))}
comp_cache = {k: comp(v[0]) for k, v in newdata.items()}
# entri tambahan (monitor) — DEFLATE, DOS time tetap 2026-12-03 12:00
MTIME, MDATE = 0x6000, ((2026 - 1980) << 9) | (12 << 5) | 3
add_entries = []
for arc, p in MON_FILES:
    raw = open(p, 'rb').read()
    add_entries.append(dict(name=arc.encode(), vmade=20, vneed=20, flags=0, method=8,
                            mtime=MTIME, mdate=MDATE, crc=zlib.crc32(raw) & 0xFFFFFFFF,
                            data=comp(raw), usize=len(raw),
                            iattr=0, eattr=0, cd_extra=b'', cd_comment=b''))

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
for ae in add_entries:
    newoffs.append(len(out))
    lfh = struct.pack('<IHHHHHIIIHH', 0x04034b50, ae['vneed'], ae['flags'], ae['method'],
                      ae['mtime'], ae['mdate'], ae['crc'], len(ae['data']), ae['usize'],
                      len(ae['name']), 0)
    out += lfh + ae['name'] + ae['data']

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
for k, ae in enumerate(add_entries):
    off = newoffs[len(entries) + k]
    rec = struct.pack('<IHHHHHHIIIHHHHHII', 0x02014b50, ae['vmade'], ae['vneed'], ae['flags'],
                      ae['method'], ae['mtime'], ae['mdate'],
                      ae['crc'], len(ae['data']), ae['usize'],
                      len(ae['name']), 0, 0, 0, ae['iattr'], ae['eattr'], off)
    out += rec + ae['name']
cd_size = len(out) - cd_start
total = len(entries) + len(add_entries)
out += struct.pack('<IHHHHIIH', 0x06054b50, 0, 0, total, total, cd_size, cd_start, 0)

open(OUT, 'wb').write(out)
print('tulis: %s — %d B' % (OUT, len(out)))

# ---- verifikasi ulang zip baru ----
z = zipfile.ZipFile(OUT)
n2 = z.namelist()
assert len(n2) == total, 'jumlah entri berubah'
diff, added = [], []
zb = zipfile.ZipFile(BASE)
for e in entries:
    n = e['name'].decode()
    if n == 'classes2.dex':
        assert z.read(n) == dex2, 'dex2 baru tidak persis'
        diff.append(n)
    else:
        if z.read(n) != zb.read(n):
            raise AssertionError('entri berubah: ' + n)
base_names = set(e['name'].decode() for e in entries)
for n in n2:
    if n not in base_names:
        added.append(n)
        arc = 'assets/server_root/monitor/' + n.rsplit('/', 1)[-1]
        assert n == arc and z.read(n) == open(dict((a, p) for a, p in MON_FILES)[n], 'rb').read(), \
            'entri monitor tidak persis: ' + n
assert sorted(added) == sorted(MON_NAMES), 'entri tambahan salah: %s' % added
info = z.getinfo('resources.arsc')
assert info.compress_type == 0, 'arsc tidak STORED!'
print('verifikasi: %d entri, ganti %s, tambah %d monitor (META-INF ikut base — diganti re-sign)'
      % (len(n2), diff, len(added)))
assert diff == ['classes2.dex'], 'entri ganti tak terduga: %s' % diff
d8 = sum(1 for x in z.infolist() if x.compress_type == 8)
d0 = sum(1 for x in z.infolist() if x.compress_type == 0)
print('metode: %d deflate + %d stored' % (d8, d0))
print('REBUILD RAW-COPY v37 OK — %s (%d B)' % (OUT, os.path.getsize(OUT)))
print('sha256 classes2.dex v37:', sha(dex2))
