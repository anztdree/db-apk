#!/usr/bin/env python3
"""dedup_bs.py — hitung file SUPERSEDED di server_root/bs (cermin CDN) dari APK 1.0.0.

Prinsip (KONSERVATIF — tidak menebak konsumen dinamis):
  KEEP  = manifest.json (initial+game) + default.res.json (resources[].url/name
          + subkeys sheet) + default.thm.json + gameEui.json + index-native.html
          + seluruh upgrade/** + db/** + resource/properties/** + root json/html
  HAPUS = file varian-hash <base>_<8hex><ext> yang SAUDARANYA ada di KEEP
          (duplicated variant), sisanya hanya DILAPORKAN (tidak dihapus).
Output: paket-perbaikan/bs-dedup/{DELETE-LIST.txt,dedup.sh,README-DEDUP.md}
        + verify-artifacts/dedup_bs_1.0.0.txt (bukti)
Usage: python3 tools/dedup_bs.py [path-pointer-apk]
"""
import base64, io, json, os, re, struct, sys, urllib.request, zlib, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
POINTER = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
    ROOT, 'release-mod', 'db-local(MOD-LOCALSERVER-1.0.0).apk')
CRED = '/home/z/.secrets/db-apk-credentials.txt'

pat = open(CRED).read()
PAT = re.search(r'pat:\s*(\S+)', pat).group(1)

def lfs_href(oid, size):
    req = urllib.request.Request(
        'https://github.com/anztdree/db-apk.git/info/lfs/objects/batch',
        data=json.dumps({'objects': [{'oid': oid, 'size': size}],
                         'operation': 'download'}).encode(), method='POST')
    req.add_header('Authorization', 'Basic ' + base64.b64encode(
        ('x-access-token:' + PAT).encode()).decode())
    req.add_header('Accept', 'application/vnd.git-lfs+json')
    req.add_header('Content-Type', 'application/vnd.git-lfs+json')
    with urllib.request.urlopen(req, timeout=60) as r:
        j = json.loads(r.read())
    return j['objects'][0]['actions']['download']['href']

oid = size = None
for l in open(POINTER).read().strip().splitlines():
    l = l.strip()
    if l.startswith('oid sha256:'): oid = l[len('oid sha256:'):]
    elif l.startswith('size '): size = int(l[len('size '):])
assert oid and size, 'pointer tidak terbaca'
URL = lfs_href(oid, size)
print('APK', size, 'B — href siap (tanpa unduh penuh, Range saja)')

def rng(a, b):
    r = urllib.request.Request(URL, headers={'Range': 'bytes=%d-%d' % (a, b)})
    with urllib.request.urlopen(r, timeout=180) as h:
        return h.read()

def head_len():
    r = urllib.request.Request(URL, method='HEAD')
    with urllib.request.urlopen(r, timeout=60) as h:
        return int(h.headers['Content-Length'])

total = head_len()
tail = rng(max(0, total - 65557), total - 1)
i = tail.rfind(b'PK\x05\x06')
_, _, _, _, ntotal, cdsize, cdoff, _ = struct.unpack('<IHHHHIIH', tail[i:i+22])
cd = rng(cdoff, cdoff + cdsize - 1)
ents, p = [], 0
while p + 46 <= len(cd) and cd[p:p+4] == b'PK\x01\x02':
    (sig, vmade, vneed, flag, method, mt, md, crc, csize, usize,
     nlen, elen, clen, dstart, iattr, eattr, loff) = struct.unpack('<IHHHHHHIIIHHHHHII', cd[p:p+46])
    name = cd[p+46:p+46+nlen].decode('utf-8', 'replace')
    ents.append((name, method, csize, usize, loff))
    p += 46 + nlen + elen + clen
print('entri zip total:', len(ents))

def read_entry(name, method, csize, usize, loff):
    lh = rng(loff, loff + 29)
    sig, vneed, flag, meth, mt, md, crc, csize_l, usize_l, nlen, elen = struct.unpack('<IHHHHHIIIHH', lh)
    assert sig == 0x04034b50, 'local header salah utk %s' % name
    data_off = loff + 30 + nlen + elen
    blob = rng(data_off, data_off + csize_l - 1)
    return blob if meth == 0 else zlib.decompress(blob, -15)

BS = 'assets/server_root/bs/'
bs = [e for e in ents if e[0].startswith(BS)]
print('entri server_root/bs:', len(bs))

# --- fetch file jalan ---
want = ['manifest.json', 'resource/default.res.json', 'resource/default.thm.json',
        'resource/gameEui.json', 'resource/default.res-en.json',
        'index-native.html', 'clientversion.json',
        'base.version', 'resource.version', 'upgrade.json', 'size.json']
got = {}
for w in want:
    hits = [e for e in bs if e[0] == BS + w]
    if hits:
        got[w] = read_entry(hits[0][0], hits[0][1], hits[0][2], hits[0][3], hits[0][4])
        print('-', w, len(got[w]), 'B')

# --- keep-set ---
keep = set()
for f in got:
    keep.add(f)                      # SEMUA file yang berhasil diambil = dijaga

ROOT_PROTECT = {'index-native.html', 'index.html', 'manifest.json',
                'clientversion.json', 'base.version', 'resource.version',
                'upgrade.json', 'size.json'}

def js_names(blob):
    try:
        j = json.loads(blob.decode('utf-8'))
    except Exception as e:
        print('!! gagal parse', e); return []
    out = []
    for key in ('initial', 'game'):
        for v in j.get(key, []) if isinstance(j, dict) else []:
            out.append(v if isinstance(v, str) else v.get('url', ''))
    return out

if 'manifest.json' in got:
    for n in js_names(got['manifest.json']):
        if n: keep.add(n)

res_urls = []
if 'resource/default.res.json' in got:
    try:
        rj = json.loads(got['resource/default.res.json'].decode('utf-8'))
        for r in rj.get('resources', []):
            u = r.get('url') or r.get('name')
            if u:
                u = u.split('?')[0]          # sufiks ?v=<hash> dihapus — path nyata
                if u:
                    keep.add(u)              # bentuk apa adanya
                    if not u.startswith('resource/'):
                        keep.add('resource/' + u)  # url relatif ke folder resource/
                    res_urls.append(u)
    except Exception as e:
        print('!! gagal parse default.res.json', e)

# --- klasifikasi entri bs ---
# varian-hash: 8-hex di mana pun, 7-hex (penamaan lama) HANYA di js/
VAR8 = re.compile(r'^(?P<base>.+)_(?P<h>[0-9a-f]{8})(?P<ext>\.\w+)$')
VAR7 = re.compile(r'^(?P<base>.+)_(?P<h>[0-9a-f]{7})(?P<ext>\.\w+)$')
def varian(d, f):
    m = VAR8.match(f)
    if m: return m
    if d == 'js':
        m = VAR7.match(f)
        if m: return m
    return None
groups = collections.defaultdict(list)   # (dir, base, ext) -> [(path,usize)]
plain = []                                # non-varian
for (name, method, csize, usize, loff) in bs:
    rel = name[len(BS):]
    d, f = os.path.split(rel)
    m = varian(d, f)
    if m: groups[(d, m.group('base'), m.group('ext'))].append((rel, usize))
    else: plain.append(rel)

KEEP_PREFIX = ('upgrade/', 'db/', 'resource/properties/')
def protected(rel):
    d = rel.split('/')[0] if '/' in rel else ''
    return rel.startswith(KEEP_PREFIX) or rel in keep \
        or rel in ROOT_PROTECT or (d == 'resource' and rel in keep)

delete, keep_variant, unreferenced = [], [], []
for gkey, members in sorted(groups.items()):
    refs = [r for (r, sz) in members if r in keep or protected(r)]
    if len(refs) == 1:
        for (r, sz) in members:
            if r != refs[0]: delete.append((r, sz))
            else: keep_variant.append(r)
    elif len(refs) == 0:
        if len(members) > 1:
            # semua varian unreferenced → kandidat kuat, tapi konservatif:
            # hanya laporkan, tidak dihapus otomatis
            unreferenced += [r for (r, sz) in members]
        else:
            unreferenced += [r for (r, sz) in members]
    else:
        keep_variant += [r for (r, sz) in members]

for r in plain:
    if not protected(r): unreferenced.append(r)

# rincian per folder (2 segmen) utk laporan
perfolder = collections.defaultdict(lambda: [0, 0])
for r in unreferenced:
    seg = '/'.join(r.split('/')[:2]) if '/' in r else r
    seg = seg.rsplit('/', 1)[0] if seg.endswith('/') else seg
    sz = 0
    for (name, method, csize, usize, loff) in bs:
        if name == BS + r: sz = usize; break
    perfolder[seg][0] += 1
    perfolder[seg][1] += sz

def freed(items): return sum(sz for (_, sz) in items)

out_dir = os.path.join(ROOT, 'paket-perbaikan', 'bs-dedup')
os.makedirs(out_dir, exist_ok=True)
with open(os.path.join(out_dir, 'DELETE-LIST.txt'), 'w') as f:
    f.write('# File SUPERSEDED di server/bs — saudara varian-hash yang dirujuk manifest\n')
    f.write('# HAPUS ATURAN: (dir, base, ext) sama; TEPAT SATU anggota dirujuk manifest/res\n')
    for (r, sz) in sorted(delete):
        f.write('%s\t%d\n' % (r, sz))

with open(os.path.join(out_dir, 'dedup.sh'), 'w') as f:
    f.write('#!/system/bin/sh\n')
    f.write('# PINDAH (bukan rm) file superseded ke .trash-bs — periksa dulu, hapus trash belakangan\n')
    f.write('B=/storage/emulated/0/Android/data/com.db.local/server/bs\n')
    f.write('T=$B/../.trash-bs\nmkdir -p $T\n')
    for (r, sz) in sorted(delete):
        f.write('mv "$B/%s" "$T/%s"\n' % (r, r.replace('/', '_')))

with open(os.path.join(out_dir, 'LAPORAN-UNREFERENCED.txt'), 'w') as f:
    f.write('File bs TIDAK dirujuk manifest.json/default.res.json — TIDAK dihapus otomatis.\n')
    f.write('Konsumen dinamis mungkin ada (resource/json, resource/language dimuat runtime).\n\n')
    f.write('== RINGKASAN PER FOLDER ==\n')
    for seg, (n, mb) in sorted(perfolder.items(), key=lambda kv: -kv[1][1]):
        f.write('%-40s %5d file  %8.1f MB\n' % (seg, n, mb / 1048576))
    f.write('\n== DAFTAR PENUH ==\n')
    for r in sorted(unreferenced):
        f.write(r + '\n')

proof = os.path.join(ROOT, 'verify-artifacts', 'dedup_bs_1.0.0.txt')
with open(proof, 'w') as f:
    f.write('DEDUP server_root/bs — sumber: APK 1.0.0 (oid %s…) via LFS Range (tanpa unduh penuh)\n' % oid[:16])
    f.write('entri bs: %d · manifest.json: %s · default.res.json: %s\n' % (
        len(bs), 'OK' if 'manifest.json' in got else 'TIDAK ADA',
        'OK' if 'resource/default.res.json' in got else 'TIDAK ADA'))
    f.write('varian-hash grup : %d\n' % len(groups))
    f.write('HAPUS (superseded, saudara dirujuk): %d file — %d MB\n' % (len(delete), freed(delete)//1048576))
    for (r, sz) in sorted(delete):
        f.write('  - %s (%d KB)\n' % (r, sz // 1024))
    f.write('KEEP varian yang dirujuk        : %d file\n' % len(keep_variant))
    f.write('TIDAK DIRUJUK tapi TIDAK dihapus (konservatif — konsumen dinamis mungkin): %d file\n' % len(unreferenced))
    f.write('rincian per folder (terbesar dulu):\n')
    for seg, (n, mb) in sorted(perfolder.items(), key=lambda kv: -kv[1][1])[:12]:
        f.write('  %-40s %5d file  %8.1f MB\n' % (seg, n, mb / 1048576))
    f.write('output: paket-perbaikan/bs-dedup/{DELETE-LIST.txt,dedup.sh,LAPORAN-UNREFERENCED.txt}\n')

print('HAPUS:', len(delete), 'file —', freed(delete)//1048576, 'MB')
print('KEEP varian dirujuk:', len(keep_variant))
print('unreferenced (dilaporkan, tidak dihapus):', len(unreferenced))
print('bukti:', proof)
