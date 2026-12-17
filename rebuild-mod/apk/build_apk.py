#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build_apk.py — rakit APK mod dari APK asli, ZIP-PRESISI (R14, metode v3.0 §7.1):
  1) apktool decode → AndroidManifest.xml TEKS (dex & res tidak di-rebuild)
  2) patch teks manifest (+provider+service :modserver) & config_BS.properties (EntryPoint → 127.0.0.1:9000)
  3) aapt package -M (link ke arsc ASLI via -I original.apk) → AndroidManifest.xml BINARY baru
  4) zip-presisi: salin SEMUA entri asli byte-identik, kecuali manifest & config_BS (diganti);
     entri baru: assets/modserver/*, assets/modseed.zip, lib/*/libnode+libmodserver, classes2.dex
  5) zipalign + sign (uber-apk-signer, v1+v2+v3)
Tidak pernah menyentuh: libegret.so, libgavesec.so, runtime-dex.jar, bundle game, resources.arsc"""
import base64, hashlib, json, os, shutil, subprocess, sys, zipfile

DL = '/home/z/my-project/scripts/build-dl'
WORK = '/home/z/my-project/db-apk-work'
OUT = os.path.join(WORK, 'rebuild')
APK = os.path.join(WORK, 'db-local(Original-DO NOT DELETE!).apk')
APKTOOL = os.path.join(DL, 'apktool', 'apktool_3.0.3.jar')
SIGNER = os.path.join(DL, 'signer', 'uber-apk-signer-1.3.0.jar')
AAPT = os.path.join(DL, 'aapt', 'x', 'android-13', 'aapt')
AAPT_LIB = os.path.join(DL, 'aapt', 'x', 'android-13', 'lib64')
KS = os.path.join(OUT, 'keystore', 'mod.keystore')
BUILD = os.path.join(OUT, 'apk-work')
STAGE = os.path.join(OUT, 'apk-stage')
FINAL_NAME = 'DB-Mod-fondasi-v4.0.0-20261217.apk'
env_aapt = dict(os.environ, LD_LIBRARY_PATH=AAPT_LIB)

def run(cmd, desc, env=None):
    print(f'--- {desc}')
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True, env=env)
    out = (r.stdout + r.stderr).strip()
    for l in out.splitlines()[-6:]: print('   ', l)
    if r.returncode != 0:
        print(f'!!! GAGAL ({desc}) rc={r.returncode}')
        sys.exit(1)

def patch_props(path):
    b64 = base64.b64encode(b'http://127.0.0.1:9000/bs/db/android').decode()
    src = open(path, encoding='utf-8').read()
    out, n = [], 0
    for line in src.splitlines():
        if line.startswith('EntryPoint1=') or line.startswith('EntryPoint1_debug='):
            out.append(f'{line.split("=")[0]}={b64}'); n += 1
        else:
            out.append(line)
    assert n == 2, f'patch EntryPoint count {n} != 2'
    open(path, 'w', encoding='utf-8', newline='\n').write('\n'.join(out) + '\n')
    print(f'--- config_BS.properties: EntryPoint1(+_debug) → 127.0.0.1:9000 (n={n})')
    return '\n'.join(out) + '\n'

def patch_manifest(path):
    s = open(path, encoding='utf-8').read()
    assert '</application>' in s and 'com.zhuhuan.game.mod' not in s, 'manifest tak terduga'
    ins = ('        <provider android:name="com.zhuhuan.game.mod.BootProvider" '
           'android:authorities="com.db.local.mod.boot" android:exported="false" '
           'android:process=":modserver" android:initOrder="101"/>\n'
           '        <service android:name="com.zhuhuan.game.mod.ModServerService" '
           'android:exported="false" android:process=":modserver"/>\n')
    s = s.replace('</application>', ins + '    </application>')
    open(path, 'w', encoding='utf-8', newline='\n').write(s)
    print('--- manifest: +BootProvider(initOrder=101) + ModServerService (:modserver)')
    return s

# 0. keystore (sekali)
os.makedirs(os.path.dirname(KS), exist_ok=True)
if not os.path.exists(KS):
    run(f'keytool -genkeypair -v -keystore "{KS}" -alias mod -keyalg RSA -keysize 2048 '
        f'-validity 10950 -storepass dbmod2026 -keypass dbmod2026 -dname "CN=DB Mod, OU=mod, O=owner, C=ID"',
        'keystore self-signed (pass: dbmod2026)')

# 1. decode (hanya untuk TEKS manifest; res/dex tidak ikut di-rebuild)
if os.path.exists(BUILD): shutil.rmtree(BUILD)
run(f'java -jar "{APKTOOL}" d -s -f -o "{BUILD}" "{APK}"', 'apktool decode (-s; untuk teks manifest)')

# 2. patch
props_txt = patch_props(os.path.join(BUILD, 'assets', 'config_BS.properties'))
man_txt = patch_manifest(os.path.join(BUILD, 'AndroidManifest.xml'))

# 3. kompil manifest binary via aapt — link ke resource table ASLI (-I APK asli)
os.makedirs(STAGE, exist_ok=True)
manifest_apk = os.path.join(STAGE, 'manifest-only.apk')
AJ = os.path.join(DL, 'platform', 'android-13', 'android.jar')
run(f'"{AAPT}" package -M "{os.path.join(BUILD, "AndroidManifest.xml")}" '
    f'-I "{AJ}" -I "{APK}" -F "{manifest_apk}" -f --auto-add-overlay',
    'aapt package manifest (link framework + arsc asli)', env_aapt)
man_bin = None
with zipfile.ZipFile(manifest_apk) as z:
    man_bin = z.read('AndroidManifest.xml')
assert man_bin[:4] == b'\x03\x00\x08\x00' or man_bin[:2] == b'\x03\x00', 'bukan binary AXML'
print(f'--- AndroidManifest.xml binary baru: {len(man_bin):,} B')

# 4. zip-presisi
new_entries = {}
new_entries['AndroidManifest.xml'] = man_bin
new_entries['assets/config_BS.properties'] = props_txt.encode('utf-8')
with zipfile.ZipFile(OUT and os.path.join(OUT, 'modseed.zip')) as z: pass
new_entries['assets/modseed.zip'] = open(os.path.join(OUT, 'modseed.zip'), 'rb').read()
for f in ('deps.js', 'shim.js', 'pointer.template'):
    new_entries[f'assets/modserver/{f}'] = open(os.path.join(OUT, 'modserver', f), 'rb').read()
for abi in ('arm64-v8a', 'armeabi-v7a'):
    for so in ('libnode.so', 'libmodserver.so'):
        new_entries[f'lib/{abi}/{so}'] = open(os.path.join(OUT, 'libs', abi, so), 'rb').read()
new_entries['classes2.dex'] = open(os.path.join(DL, 'dex-out', 'classes2.dex'), 'rb').read()

staged = os.path.join(STAGE, 'mod-unsigned.apk')
zo = zipfile.ZipFile(APK)
with zipfile.ZipFile(staged, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    replaced, copied = [], 0
    for info in zo.infolist():
        if info.filename.startswith('META-INF/'):
            continue  # tanda tangan lama dibuang — akan di-sign ulang
        if info.filename in new_entries:
            data = new_entries.pop(info.filename)
            zi = zipfile.ZipInfo(info.filename, date_time=info.date_time)
            zi.compress_type = zipfile.ZIP_DEFLATED
            zi.external_attr = info.external_attr
            z.writestr(zi, data)
            replaced.append(info.filename)
        else:
            z.writestr(info, zo.read(info.filename)); copied += 1
    for name in sorted(new_entries):
        zi = zipfile.ZipInfo(name, date_time=(2026, 12, 17, 0, 0, 0))
        zi.compress_type = zipfile.ZIP_DEFLATED
        z.writestr(zi, new_entries[name])
print(f'--- zip-presisi: {copied} entri asli diutuhkan, {len(replaced)} diganti, +{len(new_entries)} entri baru')
assert set(replaced) == {'AndroidManifest.xml', 'assets/config_BS.properties'}

# 5. zipalign + sign
run(f'java -jar "{SIGNER}" -a "{staged}" -o "{STAGE}" --ks "{KS}" --ksPass dbmod2026 '
    f'--ksAlias mod --ksKeyPass dbmod2026 --allowResign', 'zipalign + sign v1+v2+v3')

# 6. final + verifikasi
final = os.path.join(STAGE, FINAL_NAME)
cand = [f for f in os.listdir(STAGE) if f.endswith('.apk') and 'aligned' in f and 'debug' not in f]
assert cand, 'hasil sign tidak ketemu'
shutil.copy2(os.path.join(STAGE, cand[0]), final)

zm = zipfile.ZipFile(final)
nm = set(zm.namelist())
zo_names = set(i.filename for i in zo.infolist())
added = sorted(n for n in nm - zo_names if not n.startswith('META-INF/'))
removed = sorted(n for n in zo_names - nm if not n.startswith('META-INF/'))
report = {'final': final, 'bytes': os.path.getsize(final),
          'sha256': hashlib.sha256(open(final, 'rb').read()).hexdigest(),
          'added': added, 'removed_meta_inf_only': set(removed) <= {i.filename for i in zo.infolist() if i.filename.startswith('META-INF/')},
          'removed': removed, 'replaced': replaced}
for u in ('lib/arm64-v8a/libegret.so', 'lib/arm64-v8a/libgavesec.so',
          'lib/armeabi-v7a/libegret.so', 'lib/armeabi-v7a/libgavesec.so', 'classes.dex'):
    def h(z):
        x = hashlib.sha256()
        with z.open(u) as f:
            for b in iter(lambda: f.read(1 << 20), b''): x.update(b)
        return x.hexdigest()
    report[u] = 'IDENTIK' if h(zo) == h(zm) else 'BERUBAH!!!'
# EntryPoint terverifikasi
props_now = zm.read('assets/config_BS.properties').decode()
ep = [l for l in props_now.splitlines() if l.startswith('EntryPoint1=')]
report['entrypoint1_decoded'] = base64.b64decode(ep[0].split('=', 1)[1]).decode()
json.dump(report, open(os.path.join(OUT, 'apk-report.json'), 'w', encoding='utf-8'), indent=1)
print('=== APK MOD SIAP ===')
print('file  :', report['final'])
print('size  :', f"{report['bytes']:,} B")
print('sha256:', report['sha256'])
print('added :', added)
print('replaced:', replaced)
for u in report:
    if u.endswith('.so') or u == 'classes.dex': print('  ', u, '=', report[u])
print('EntryPoint1 =', report['entrypoint1_decoded'])
