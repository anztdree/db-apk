#!/usr/bin/env python3
# REBUILD APK r10.7 — pola r10.6 (raw-copy zip, base r10.6 signed):
# ganti HANYA 3 entri assets/server_root/monitor/* dgn isi repo r10.7,
# buang META-INF signature v1 lama, sisanya byte-identik (isi terverifikasi
# entry-by-entry). Sign berikutnya oleh uber-apk-signer (zipalign + v1+v2+v3).
# Owner: "itu error masih gk mau di analisis????" → analisis di tiap ERROR/WARN.
import struct, zlib, hashlib, os, zipfile

BASE = '/tmp/apk-r106-signed.apk'
MON  = '/home/z/db-apk-github/release-mod/server/monitor'
OUT  = '/tmp/apk-r107-unsigned.apk'

MON_NAMES = ['assets/server_root/monitor/index.html',
             'assets/server_root/monitor/monitor.css',
             'assets/server_root/monitor/monitor.js']

def sha(b): return hashlib.sha256(b).hexdigest()

base = open(BASE, 'rb').read()
print('sanity: base r10.6 signed — %d B, sha256 %s' % (len(base), sha(base)[:16]))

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
    # data utk entri dgn/tanpa data descriptor (CD = sumber kebenaran):
    dstart_abs = loff + 30 + lnlen + lelen
    if (flags & 0x8):
        nxt = [x for x in (base.find(b'PK\x03\x04', dstart_abs),
                           base.find(b'PK\x01\x02', dstart_abs)) if x > 0]
        data = base[dstart_abs:min(nxt)]
        print('catatan: entri dgn data descriptor — data dipulihkan via scan sig: ' + name.decode())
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

# monitor r10.7 — byte-identik dgn repo; kontrak versi + analisis + rincian bersih
newdata = {}
for arc in MON_NAMES:
    raw = open(os.path.join(MON, arc.rsplit('/', 1)[-1]), 'rb').read()
    newdata[arc.encode()] = raw
idx_html = newdata[b'assets/server_root/monitor/index.html']
mjs = newdata[b'assets/server_root/monitor/monitor.js']
mcss = newdata[b'assets/server_root/monitor/monitor.css']
assert b"data-monitorver='r10.7'" in idx_html, 'index.html bukan r10.7'
assert b'MONITOR 1.0.0 r10.7' in mjs and b"var VER = 'r10.7'" in mjs, 'monitor.js bukan r10.7'
assert b'function analysisOf(' in mjs and b'dedupeDetails' in mjs and b'analysis: PENYEBAB' in mjs, 'engine analisis r10.7 hilang'
assert b'GetServerList had serverId=' in mjs, 'korelasi GSVSID r10.7 hilang'
assert b'letter-spacing: 10px' in mcss, 'monitor.css probe hilang'
assert b"var FLD = ['port', 'bagian'" not in mjs, 'blok FLD r10.3 kembali'
assert b'reqLen: 1, respLen: 1, headers: 1' in mjs, 'filter meta r10.6 hilang'
print('monitor r10.7: index.html %d B · monitor.js %d B · monitor.css %d B — kontrak analisis+rincian-bersih OK'
      % (len(idx_html), len(mjs), len(mcss)))
# rantai: classes.dex airplane v19 utuh, QHinfo utuh
idxn = {e['name'].decode(): e for e in entries}
d1 = idxn['classes.dex']
old = d1['data'] if d1['method'] == 0 else zlib.decompress(d1['data'], -15)
assert len(old) == 6697176 and sha(old) == '62803bb1592b378da3ebf2664795f538193b6b84a302b44ee247d7e5c1fcc8b4', \
    'classes.dex bukan airplane v19'
qd = idxn['assets/QHinfo']
qd = qd['data'] if qd['method'] == 0 else zlib.decompress(qd['data'], -15)
assert qd == b'http://127.0.0.1:9530', 'QHinfo berubah'
print('rantai: classes.dex airplane v19 + QHinfo proven — utuh')

# buang META-INF signature v1 lama (MANIFEST.MF/*.SF/*.RSA/*.DSA/*.EC)
def is_sig(n):
    s = n.decode()
    return s == 'META-INF/MANIFEST.MF' or (s.startswith('META-INF/') and s.endswith(('.SF', '.RSA', '.DSA', '.EC')))
drop = [e['name'] for e in entries if is_sig(e['name'])]
print('META-INF signature dibuang: %d entri — %s' % (len(drop), [d.decode() for d in drop]))
kept = [e for e in entries if e['name'] not in drop]

def comp(raw):
    _c = zlib.compressobj(9, zlib.DEFLATED, -15)
    return _c.compress(raw) + _c.flush()

comp_cache = {}
for k, raw in newdata.items():
    e = idxn[k.decode()]
    assert e['method'] == 8, '%s base bukan DEFLATED' % k.decode()
    comp_cache[k] = comp(raw)

out = bytearray()
newoffs = []
for e in kept:
    newoffs.append(len(out))
    nm = e['name']
    if nm in newdata:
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
    lfh += struct.pack('<IIH', csize, usize, len(e['name']))
    lfh += struct.pack('<H', len(e['lfh_extra']))
    out += lfh
    out += e['name']
    out += e['lfh_extra']
    out += data

cd_start = len(out)
for k, e in enumerate(kept):
    nm = e['name']
    if nm in newdata:
        crc = zlib.crc32(newdata[nm]) & 0xFFFFFFFF
        csize, usize = len(comp_cache[nm]), len(newdata[nm])
    else:
        crc, csize, usize = e['crc'], e['csize'], e['usize']
    rec = struct.pack('<IHHHHHHIIIHHHHHII', 0x02014b50, e['vmade'], e['vneed'],
                      e['flags'] & ~0x8, e['method'], e['mtime'], e['mdate'],
                      crc, csize, usize, len(e['name']), len(e['cd_extra']),
                      len(e['cd_comment']), 0, e['iattr'], e['eattr'], newoffs[k])
    out += rec + e['name'] + e['cd_extra'] + e['cd_comment']
cd_size = len(out) - cd_start
out += struct.pack('<IHHHHIIH', 0x06054b50, 0, 0, len(kept), len(kept), cd_size, cd_start, 0)

open(OUT, 'wb').write(out)
print('tulis: %s — %d B' % (OUT, len(out)))

# verifikasi entry-by-entry (ISI ter-decompress): HANYA 3 entri monitor berubah
z = zipfile.ZipFile(OUT)
zb = zipfile.ZipFile(BASE)
n2 = z.namelist()
diff = []
for n in n2:
    if n.encode() in newdata:
        assert z.read(n) == newdata[n.encode()], 'entri baru tidak persis: ' + n
        diff.append(n)
    else:
        assert z.read(n) == zb.read(n), 'entri berubah: ' + n
assert sorted(diff) == sorted(MON_NAMES), 'ganti tak terduga: %s' % diff
info = z.getinfo('resources.arsc')
assert info.compress_type == 0, 'arsc tidak STORED'
print('verifikasi: %d entri (base %d, sig lama %d dibuang) — isi ganti HANYA %s'
      % (len(n2), len(entries), len(drop), sorted(diff)))
print('REBUILD r10.7 RAW-COPY OK — %s (%d B)' % (OUT, os.path.getsize(OUT)))
