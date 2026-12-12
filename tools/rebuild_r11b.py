#!/usr/bin/env python3
# REBUILD r11b — FIX "error network" tanpa mengubah struktur yang disetujui owner.
# Akar masalah: migrate() r11 MENGHAPUS bs/ (2750 file) lalu bergantung ekstraksi
#   APK menulis ulang sambil server sudah melayani game — jendela kosong di disk.
# r11b: migrate() NON-DESTRUKTIF (isi bs/ di-RENAME ke sistem/ seketika; monitor
#   ke sistem/dashboard; sdk ke sdk-server; log ke sistem/logs dgn 1 jenis file)
#   — ekstraksi APK kemudian hanya menimpa byte-identik + menambah dashboard.
# Pola raw-copy rebuild_r11.py: base r10.6 signed (sha 006bfd79…), entri lain
#   byte-identik, sign uber-apk-signer (zipalign + v1+v2+v3).
import struct, zlib, hashlib, os, zipfile

BASE = '/tmp/mod.apk'
DASH = '/home/z/db-apk/release-mod/server/sistem/dashboard'
DEX2 = '/home/z/work/r11fix/classes2-r11b.dex'
OUT  = '/tmp/apk-r11b-unsigned.apk'

BS_OLD = b'assets/server_root/bs/'
BS_NEW = b'assets/server_root/sistem/'
MON_OLD = b'assets/server_root/monitor/'
MON_NEW = b'assets/server_root/sistem/dashboard/'
MON_NAMES = [b'assets/server_root/monitor/index.html',
             b'assets/server_root/monitor/monitor.css',
             b'assets/server_root/monitor/monitor.js']

def sha(b): return hashlib.sha256(b).hexdigest()

base = open(BASE, 'rb').read()
assert sha(base) == '006bfd797786d4b2c56c5d144cb8d0d5e84db170ad4976dad8537ff711db7c9f', \
    'base BUKAN r10.6 signed: ' + sha(base)[:16]
print('sanity: base r10.6 signed OK — %d B' % len(base))

eocd_i = base.rfind(b'PK\x05\x06')
(disk, cdisk, n_disk, n_tot, cd_size, cd_off, clen) = struct.unpack_from('<HHHHIIH', base, eocd_i + 4)
assert disk == 0 and cdisk == 0 and n_disk == n_tot, 'EOCD multi-disk?'
assert eocd_i + 22 + clen == len(base), 'comment setelah EOCD'

entries = []
i = cd_off
for _ in range(n_tot):
    sig, = struct.unpack_from('<I', base, i)
    assert sig == 0x02014b50, 'CD sig rusak'
    (vmade, vneed, flags, method, mtime, mdate, crc, csize, usize,
     nlen, elen, clen2, dstart, iattr, eattr, loff) = struct.unpack_from('<HHHHHHIIIHHHHHII', base, i + 4)
    name = base[i + 46:i + 46 + nlen]
    extra = base[i + 46 + nlen:i + 46 + nlen + elen]
    comment = base[i + 46 + nlen + elen:i + 46 + nlen + elen + clen2]
    lfh_sig, = struct.unpack_from('<I', base, loff)
    assert lfh_sig == 0x04034b50, 'LFH sig rusak'
    lvneed, lflags, lmethod, lmtime, ldate, lcrc, lcsize, lusize, lnlen, lelen = \
        struct.unpack_from('<HHHHHIIIHH', base, loff + 4)
    assert lflags == flags and lmethod == method, 'LFH/CD mismatch: ' + name.decode()
    dstart_abs = loff + 30 + lnlen + lelen
    if (flags & 0x8):
        nxt = [x for x in (base.find(b'PK\x03\x04', dstart_abs),
                           base.find(b'PK\x01\x02', dstart_abs)) if x > 0]
        data = base[dstart_abs:min(nxt)]
    else:
        data = base[dstart_abs:dstart_abs + csize]
    entries.append(dict(name=name, vmade=vmade, vneed=vneed, flags=flags, method=method,
                        mtime=mtime, mdate=mdate, crc=crc, csize=csize, usize=usize,
                        iattr=iattr, eattr=eattr,
                        lfh_extra=base[loff + 30 + lnlen:loff + 30 + lnlen + lelen],
                        cd_extra=extra, cd_comment=comment, data=data))
    i += 46 + nlen + elen + clen2
assert i == cd_off + cd_size
print('entri terbaca: %d (deflate=%d stored=%d)' % (len(entries),
      sum(1 for e in entries if e['method'] == 8), sum(1 for e in entries if e['method'] == 0)))

# ---- isi baru: 3 file dashboard r11 + classes2.dex r11b ----
newdata = {}
for arc in MON_NAMES:
    nm = arc.rsplit(b'/', 1)[-1].decode()
    raw = open(os.path.join(DASH, nm), 'rb').read()
    newdata[MON_NEW + arc[len(MON_OLD):]] = raw
idx_html = newdata[MON_NEW + MON_NAMES[0][len(MON_OLD):]]
mcss = newdata[MON_NEW + MON_NAMES[1][len(MON_OLD):]]
mjs = newdata[MON_NEW + MON_NAMES[2][len(MON_OLD):]]
assert b"data-monitorver='r11'" in idx_html, 'index.html bukan r11'
assert b"var VER = 'r11'" in mjs and b'MONITOR 1.0.0 r11' in mjs, 'monitor.js bukan r11'
assert b'function analysisOf(' in mjs and b'dedupeDetails' in mjs, 'engine analisis r10.7 hilang'
assert b'GetServerList had serverId=' in mjs, 'korelasi GSVSID hilang'
assert b'letter-spacing: 10px' in mcss, 'monitor.css probe hilang'
assert b'reqLen: 1, respLen: 1, headers: 1' in mjs, 'filter meta r10.6 hilang'
assert b'sistem/dashboard' in mjs and b'sistem/dashboard' in idx_html, 'path dashboard baru hilang'
print('dashboard r11: index.html %d B · monitor.js %d B · monitor.css %d B — kontrak OK'
      % (len(idx_html), len(mjs), len(mcss)))

dex2 = open(DEX2, 'rb').read()
assert dex2[:4] == b'dex\n', 'bukan dex'
assert dex2.count(b'MOD-LOCALSERVER') == 3, 'MOD-LOCALSERVER harus 3'
assert dex2.count(b'server.ndjson') == 0 and dex2.count(b'.ndjson') == 1, 'ndjson kontrak'
for must in (b'sistem/logs', b'sistem/dashboard', b'sdk-server', b'server.log.json',
             b'server_root/sistem/', b'getCacheDir'):
    assert dex2.count(must) >= 1, 'string dex hilang: ' + must
# kontrak r11b: migrasi non-destruktif — marker index-native.html + renameTo di migrate
assert dex2.count(b'index-native.html') >= 2, 'marker migrate hilang'
print('classes2.dex r11b: %d B — kontrak sistem/logs+dashboard+sdk-server+migrate non-destruktif OK'
      % len(dex2))

# ---- rantai lama: classes.dex airplane v19 + QHinfo utuh ----
idxn = {e['name']: e for e in entries}
d1 = idxn[b'classes.dex']
old = d1['data'] if d1['method'] == 0 else zlib.decompress(d1['data'], -15)
assert len(old) == 6697176 and sha(old) == '62803bb1592b378da3ebf2664795f538193b6b84a302b44ee247d7e5c1fcc8b4', \
    'classes.dex bukan airplane v19'
qd = idxn[b'assets/QHinfo']
qd = qd['data'] if qd['method'] == 0 else zlib.decompress(qd['data'], -15)
assert qd == b'http://127.0.0.1:9530', 'QHinfo berubah'
print('rantai: classes.dex airplane v19 + QHinfo proven — utuh')

# ---- buang META-INF signature v1 ----
def is_sig(n):
    s = n.decode()
    return s == 'META-INF/MANIFEST.MF' or (s.startswith('META-INF/') and s.endswith(('.SF', '.RSA', '.DSA', '.EC')))
drop = [e['name'] for e in entries if is_sig(e['name'])]
print('META-INF signature dibuang: %d — %s' % (len(drop), [d.decode() for d in drop]))
kept = [e for e in entries if e['name'] not in drop]

# ---- peta rename ----
n_bs = 0
for e in kept:
    nm = e['name']
    if nm.startswith(BS_OLD):
        e['newname'] = BS_NEW + nm[len(BS_OLD):]
        n_bs += 1
    elif nm in MON_NAMES:
        e['newname'] = MON_NEW + nm[len(MON_OLD):]
    else:
        e['newname'] = nm
assert n_bs == 2750, 'bs entries: %d (harap 2750)' % n_bs
assert sum(1 for e in kept if e['newname'].startswith(MON_NEW)) == 3
assert not any(e['newname'].startswith(BS_OLD) or e['newname'].startswith(MON_OLD) for e in kept)
newnames = [e['newname'] for e in kept]
assert len(set(newnames)) == len(newnames), 'nama tabrakan setelah rename'
print('rename: %d entri bs -> sistem, 3 entri monitor -> sistem/dashboard' % n_bs)

def comp(raw):
    _c = zlib.compressobj(9, zlib.DEFLATED, -15)
    return _c.compress(raw) + _c.flush()

comp_cache = {b'classes2.dex': comp(dex2)}
for k, raw in newdata.items():
    comp_cache[k] = comp(raw)

out = bytearray()
newoffs = []
for e in kept:
    newoffs.append(len(out))
    nm = e['newname']
    if nm == b'classes2.dex':
        data = comp_cache[b'classes2.dex']
        crc, usize = zlib.crc32(dex2) & 0xFFFFFFFF, len(dex2)
        csize = len(data)
    elif nm in newdata:
        data = comp_cache[nm]
        crc, usize = zlib.crc32(newdata[nm]) & 0xFFFFFFFF, len(newdata[nm])
        csize = len(data)
    else:
        data = e['data']
        crc, csize, usize = e['crc'], e['csize'], e['usize']
    lfh = bytearray()
    lfh += b'PK\x03\x04'
    lfh += struct.pack('<HHH', e['vneed'], e['flags'] & ~0x8, e['method'])
    lfh += struct.pack('<HHI', e['mtime'], e['mdate'], crc)
    lfh += struct.pack('<IIH', csize, usize, len(nm))
    lfh += struct.pack('<H', len(e['lfh_extra']))
    out += lfh
    out += nm
    out += e['lfh_extra']
    out += data

cd_start = len(out)
for k, e in enumerate(kept):
    nm = e['newname']
    if nm == b'classes2.dex':
        crc = zlib.crc32(dex2) & 0xFFFFFFFF
        csize, usize = len(comp_cache[b'classes2.dex']), len(dex2)
    elif nm in newdata:
        crc = zlib.crc32(newdata[nm]) & 0xFFFFFFFF
        csize, usize = len(comp_cache[nm]), len(newdata[nm])
    else:
        crc, csize, usize = e['crc'], e['csize'], e['usize']
    rec = struct.pack('<IHHHHHHIIIHHHHHII', 0x02014b50, e['vmade'], e['vneed'],
                      e['flags'] & ~0x8, e['method'], e['mtime'], e['mdate'],
                      crc, csize, usize, len(nm), len(e['cd_extra']),
                      len(e['cd_comment']), 0, e['iattr'], e['eattr'], newoffs[k])
    out += rec + nm + e['cd_extra'] + e['cd_comment']
cd_size = len(out) - cd_start
out += struct.pack('<IHHHHIIH', 0x06054b50, 0, 0, len(kept), len(kept), cd_size, cd_start, 0)

open(OUT, 'wb').write(out)
print('tulis: %s — %d B' % (OUT, len(out)))

# ---- verifikasi entry-by-entry (isi ter-decompress) ----
z = zipfile.ZipFile(OUT)
zb = zipfile.ZipFile(BASE)
n2 = z.namelist()
assert len(n2) == len(kept) == len(entries) - len(drop), 'jumlah entri salah'
base_by_content = {}
for n in zb.namelist():
    base_by_content[n] = zb.read(n)
rename_map = {e['newname'].decode(): e['name'].decode() for e in kept if e['newname'] != e['name']}
mon_new_names = [MON_NEW + n[len(MON_OLD):] for n in MON_NAMES]
diff_content, identik = [], 0
mon_dec = [x.decode() for x in mon_new_names]
for n in n2:
    nd = z.read(n)
    if n == 'classes2.dex':
        assert nd == dex2
        diff_content.append(n)
    elif n in mon_dec:
        arc = MON_NEW + MON_NAMES[mon_dec.index(n)][len(MON_OLD):]
        assert nd == newdata[arc], 'dashboard tidak persis: ' + n
        diff_content.append(n)
    elif n == 'META-INF/MANIFEST.MF' or n.startswith('META-INF/') and n.endswith(('.SF', '.RSA')):
        raise AssertionError('signature lama masih ada: ' + n)
    else:
        bn = rename_map.get(n, n)
        assert nd == base_by_content[bn], 'entri berubah isi: %s (base %s)' % (n, bn)
        identik += 1
assert set(diff_content) == set(['classes2.dex'] + [x.decode() for x in mon_new_names]), \
    'ganti tak terduga: %s' % diff_content
assert 'assets/server_root/sistem/dashboard/index.html' in n2
assert 'assets/server_root/monitor/index.html' not in n2
assert not any(n.startswith('assets/server_root/bs/') for n in n2)
info = z.getinfo('resources.arsc')
assert info.compress_type == 0, 'arsc tidak STORED'
print('verifikasi: %d entri — ganti HANYA classes2.dex + 3 dashboard r11; %d entri lain byte-identik'
      % (len(n2), identik))
print('REBUILD r11b RAW-COPY OK — %s (%d B)' % (OUT, os.path.getsize(OUT)))
