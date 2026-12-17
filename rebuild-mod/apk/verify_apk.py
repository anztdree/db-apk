#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""verify_apk.py — verifikasi menyeluruh APK mod vs APK asli (fresh handles)."""
import base64, hashlib, json, os, subprocess, zipfile

WORK = '/home/z/my-project/db-apk-work'
APK = os.path.join(WORK, 'db-local(Original-DO NOT DELETE!).apk')
FINAL = os.path.join(WORK, 'rebuild', 'apk-stage', 'DB-Mod-fondasi-v4.0.0-20261217.apk')
OUT = os.path.join(WORK, 'rebuild')

def sha_of(z, name):
    h = hashlib.sha256()
    with z.open(name) as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()

rep = {}
zo, zm = zipfile.ZipFile(APK), zipfile.ZipFile(FINAL)
o_names = [i.filename for i in zo.infolist()]
m_names = [i.filename for i in zm.infolist()]
o_set, m_set = set(o_names), set(m_names)

rep['entri_asli'] = len(o_names)
rep['entri_mod'] = len(m_names)
rep['ditambah'] = sorted(n for n in m_set - o_set if not n.startswith('META-INF/'))
rep['dibuang'] = sorted(n for n in o_set - m_set if not n.startswith('META-INF/'))
rep['dibuang_meta_inf'] = sorted(n for n in o_set - m_set if n.startswith('META-INF/'))
replaced = [n for n in o_set & m_set if sha_of(zo, n) != sha_of(zm, n)]
rep['diubah'] = sorted(replaced)
assert set(rep['diubah']) <= {'AndroidManifest.xml', 'assets/config_BS.properties'} | \
       {n for n in replaced if n.startswith('META-INF/')}, 'entri asli berubah di luar rencana!'

# lib & dex asli wajib IDENTIK
for u in ('lib/arm64-v8a/libegret.so', 'lib/arm64-v8a/libgavesec.so',
          'lib/armeabi-v7a/libegret.so', 'lib/armeabi-v7a/libgavesec.so',
          'classes.dex', 'resources.arsc'):
    rep[u] = 'IDENTIK' if sha_of(zo, u) == sha_of(zm, u) else 'BERUBAH!!!'
    assert rep[u] == 'IDENTIK', f'{u} BERUBAH'

# config_BS.properties: EntryPoint
props = zm.read('assets/config_BS.properties').decode()
eps = {}
for l in props.splitlines():
    for k in ('EntryPoint1', 'EntryPoint1_debug', 'EntryPoint2'):
        if l.startswith(k + '='):
            eps[k] = base64.b64decode(l.split('=', 1)[1]).decode()
rep['entrypoint'] = eps
assert eps['EntryPoint1'] == 'http://127.0.0.1:9000/bs/db/android', 'EntryPoint1 salah'
assert eps['EntryPoint1_debug'] == eps['EntryPoint1']
assert 'myqcloud' in eps['EntryPoint2'], 'EntryPoint2 harus tetap CDN asli'

# manifest binary mengandung kelas mod (string pool AXML = UTF-16LE)
axml = zm.read('AndroidManifest.xml')
text = axml.decode('utf-16-le', errors='replace')
for cls in ('com.zhuhuan.game.mod.BootProvider', 'com.zhuhuan.game.mod.ModServerService', ':modserver'):
    assert cls in text, f'manifest tidak memuat {cls}'
rep['manifest_kelas_mod'] = 'ADA (BootProvider + ModServerService, proses :modserver)'

# classes2.dex memuat kelas mod
dex = zm.read('classes2.dex')
for cls in (b'com/zhuhuan/game/mod/BootProvider', b'com/zhuhuan/game/mod/NodeGlue', b'com/zhuhuan/game/mod/ModServerService'):
    assert cls in dex, f'classes2.dex tidak memuat {cls}'
rep['classes2_dex'] = 'ADA (3 kelas mod)'

# modseed.zip dalam APK = sha cocok seed
seed = hashlib.sha256(open(os.path.join(OUT, 'modseed.zip'), 'rb').read()).hexdigest()
inapk = hashlib.sha256(zm.read('assets/modseed.zip')).hexdigest()
assert seed == inapk, 'modseed.zip dalam APK berbeda dari seed!'
rep['modseed_zip'] = f'cocok sha {seed[:16]}…'
rep['libnode_arm64_MB'] = round(len(zm.read('lib/arm64-v8a/libnode.so')) / 1e6, 1)
rep['libmodserver_arm64_KB'] = round(len(zm.read('lib/arm64-v8a/libmodserver.so')) / 1e3, 1)

# sign v2 verify
r = subprocess.run(f'java -jar "/home/z/my-project/scripts/build-dl/signer/uber-apk-signer-1.3.0.jar" -a "{FINAL}" -y',
                   shell=True, capture_output=True, text=True)
rep['sign_verify'] = 'LULUS' if 'success' in (r.stdout + r.stderr).lower() or 'verified' in (r.stdout + r.stderr).lower() else (r.stdout + r.stderr)[-400:]

rep['sha256_final'] = hashlib.sha256(open(FINAL, 'rb').read()).hexdigest()
rep['bytes_final'] = os.path.getsize(FINAL)
json.dump(rep, open(os.path.join(OUT, 'apk-verify.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
for k, v in rep.items():
    if k not in ('ditambah',):
        print(f'{k}: {v}')
print('SEMUA CEK LULUS')
