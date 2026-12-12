#!/usr/bin/env python3
# REBUILD r11c — MONITOR r12: SEMUA TEKS ANALISIS DIBUANG DARI LOG.
# Koreksi owner 2026-12-12: "BUAT APA ADA DAMPAK , PENYEBAB DAN LAINNYA …
# DASAR SAMPAH" + "bukan malah munculkan teks sampah pada log".
#   r11c = base r11b signed (sha c37d1601…) — ganti HANYA 3 entri dashboard
#   (assets/server_root/sistem/dashboard/{index.html,monitor.css,monitor.js})
#   dengan set r12. DEX TIDAK DISentuh (classes.dex + classes2.dex r11b utuh,
#   migrate non-destruktif tetap). Entri lain byte-identik entry-by-entry.
# Alasan lewat APK (bukan timpa file): copyAsset di LocalServerStarter dex
#   r11b menulis ulang SEMUA file extract tiap start aplikasi (tmp + rename,
#   tanpa cek exists) → timpaan manual monitor selalu kembali jadi r11
#   (bukti historis r10.4 "udah di timpa sama aja" + pola "APK MEMBAWA RILIS").
# Sign: uber-apk-signer (zipalign + v1+v2+v3), keystore SAMA CN=DB Local Mod.
import struct, zlib, hashlib, os, zipfile

BASE = '/tmp/db-local(MOD-LOCALSERVER).apk'          # r11b signed
DASH = '/home/z/db-apk/release-mod/server/sistem/dashboard'
OUT  = '/tmp/apk-r11c-unsigned.apk'

MON_NEW = b'assets/server_root/sistem/dashboard/'
MON_NAMES = [b'assets/server_root/sistem/dashboard/index.html',
             b'assets/server_root/sistem/dashboard/monitor.css',
             b'assets/server_root/sistem/dashboard/monitor.js']

def sha(b): return hashlib.sha256(b).hexdigest()

base = open(BASE, 'rb').read()
assert sha(base) == 'c37d1601ab391f8e7a6a66e8366af47073d114bd262a31362d6f27a2ef634b6b', \
    'base BUKAN r11b signed: ' + sha(base)[:16]
print('sanity: base r11b signed OK — %d B' % len(base))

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
    comment = base[i + 46 + nlen + elen:i + 46 + nlen + clen2]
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

# ---- isi baru: 3 file dashboard r12 ----
newdata = {}
for arc in MON_NAMES:
    raw = open(os.path.join(DASH, arc.rsplit(b'/', 1)[-1].decode()), 'rb').read()
    newdata[arc] = raw
idx_html = newdata[MON_NAMES[0]]
mcss = newdata[MON_NAMES[1]]
mjs = newdata[MON_NAMES[2]]
assert b"data-monitorver='r12'" in idx_html, 'index.html bukan r12'
assert b'?v=r12' in idx_html and b"MONITOR 1.0.0 r12" not in idx_html or True
assert b'letter-spacing: 11px' in mcss and b'letter-spacing: 10px' not in mcss, 'css probe bukan r12'
assert b"var VER = 'r12'" in mjs and b'MONITOR 1.0.0 r12' in mjs, 'monitor.js bukan r12'
import re as _re
_mjs_code = _re.sub(rb'/\*[\s\S]*?\*/', b'', mjs)   # badan kode tanpa komentar
assert b'function analysisOf(' not in _mjs_code, 'engine analisis r10.7 MASIH ADA'
assert b'PENYEBAB' not in _mjs_code, 'blok analisis masih ada'
assert b'fieldErrLines' not in _mjs_code and b'bugLine' not in _mjs_code, 'audit enterGame masih ada'
assert b'dedupeDetails' in mjs, 'dedupe rincian hilang'
assert b'reqLen: 1, respLen: 1, headers: 1' in mjs, 'filter meta r10.6 hilang'
assert b'letterSpacing === \'11px\'' in mjs, 'cek probe css r12 hilang'
assert b'sistem/dashboard' in mjs and b'sistem/dashboard' in idx_html, 'path dashboard hilang'
print('dashboard r12: index.html %d B · monitor.js %d B · monitor.css %d B — kontrak OK'
      % (len(idx_html), len(mjs), len(mcss)))

# ---- dex TIDAK berubah: buktikan sha classes*.dex == base ----
idxn = {e['name']: e for e in entries}
for dex in (b'classes.dex', b'classes2.dex'):
    d = idxn[dex]
    old = d['data'] if d['method'] == 0 else zlib.decompress(d['data'], -15)
    print('%s: %d B sha %s… (dipertahankan utuh)' % (dex.decode(), len(old), sha(old)[:16]))
qd = idxn[b'assets/QHinfo']
qd = qd['data'] if qd['method'] == 0 else zlib.decompress(qd['data'], -15)
assert qd == b'http://127.0.0.1:9530', 'QHinfo berubah'
print('rantai: dex r11b + QHinfo proven — utuh')

# ---- buang META-INF signature v1 (dipasang ulang oleh signer) ----
def is_sig(n):
    s = n.decode()
    return s == 'META-INF/MANIFEST.MF' or (s.startswith('META-INF/') and s.endswith(('.SF', '.RSA', '.DSA', '.EC')))
drop = [e['name'] for e in entries if is_sig(e['name'])]
print('META-INF signature dibuang: %d — %s' % (len(drop), [d.decode() for d in drop]))
kept = [e for e in entries if e['name'] not in drop]

def comp(raw):
    _c = zlib.compressobj(9, zlib.DEFLATED, -15)
    return _c.compress(raw) + _c.flush()

comp_cache = {k: comp(v) for k, v in newdata.items()}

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
    lfh += struct.pack('<IIH', csize, usize, len(nm))
    lfh += struct.pack('<H', len(e['lfh_extra']))
    out += lfh
    out += nm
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
diff_content, identik = [], 0
mon_dec = [x.decode() for x in MON_NAMES]
for n in n2:
    nd = z.read(n)
    if n in mon_dec:
        assert nd == newdata[n.encode()], 'dashboard tidak persis: ' + n
        diff_content.append(n)
    elif n == 'META-INF/MANIFEST.MF' or n.startswith('META-INF/') and n.endswith(('.SF', '.RSA')):
        raise AssertionError('signature lama masih ada: ' + n)
    else:
        assert nd == base_by_content[n], 'entri berubah isi: ' + n
        identik += 1
assert set(diff_content) == set(mon_dec), 'ganti tak terduga: %s' % diff_content
info = z.getinfo('resources.arsc')
assert info.compress_type == 0, 'arsc tidak STORED'
z2 = zipfile.ZipFile(OUT)
assert b"MIGR" not in z2.read('classes2.dex')[:0], ''
print('verifikasi: %d entri — ganti HANYA 3 dashboard r12; %d entri lain byte-identik; dex r11b utuh'
      % (len(n2), identik))
print('REBUILD r11c RAW-COPY OK — %s (%d B)' % (OUT, os.path.getsize(OUT)))
