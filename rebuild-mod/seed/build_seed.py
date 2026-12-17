#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build_seed.py — rakit OTAK (server/) dari bukti terverifikasi + zip jadi modseed.zip.
Sumber 1:1: api_endpoints.json (522), arsip-cdn-live (bootstrap), live-extract (js),
arsip-cdn/base.zip (4 js lama), probe (field respons). ATURAN R4/R5/R6/R7/R8/R10/R15.
Output: db-apk-work/rebuild/{seed/server, modseed.zip, modserver/, libs/, report.json}"""
import json, os, shutil, sys, zipfile, hashlib

sys.path.insert(0, '/home/z/my-project/scripts')
import seed_templates as T
import seed_actions as A

WORK = '/home/z/my-project/db-apk-work'
OUT = os.path.join(WORK, 'rebuild')
SEED = os.path.join(OUT, 'seed')
SERVER = os.path.join(SEED, 'server')
CDN = os.path.join(WORK, 'arsip-cdn-live')
LIVE_JS = os.path.join(WORK, 'live-extract', 'js')
BASE_ZIP = os.path.join(WORK, 'arsip-cdn', 'base.zip')
MODSRC = '/home/z/my-project/scripts/modserver'
DEPS = '/home/z/my-project/scripts/build-dl/npm-deps/deps.js'
SEED_VERSION = 'v4.0.0-20261216'

rep = {'files': 0}

def mkdirp(d):
    os.makedirs(d, exist_ok=True)

def w(rel, content, bin=False):
    p = os.path.join(SERVER, rel)
    mkdirp(os.path.dirname(p))
    mode = 'wb' if bin else 'w'
    with open(p, mode, **({} if bin else {'encoding': 'utf-8', 'newline': '\n'})) as f:
        f.write(content)
    rep['files'] += 1

def cp(src, rel):
    p = os.path.join(SERVER, rel)
    mkdirp(os.path.dirname(p))
    shutil.copy2(src, p)
    rep['files'] += 1

def wrap_component(body):
    """ubah template level-modul jadi module.exports = function(env){...}"""
    body = body.replace('var CFGD = __CFGD__;  // konfigurasi komponen ini (dari config.json via boot)',
                        'var CFGD = env.config; // konfigurasi komponen ini (dari config.json via boot)')
    body = body.replace('var LOGDIR = __LOGDIR__;', 'var LOGDIR = env.LOGDIR;')
    body = body.replace('var CFGD = __CFGD__;', 'var CFGD = env.config;')
    body = body.replace('var LOGDIR = __LOGDIR__;', 'var LOGDIR = env.LOGDIR;')
    body = body.replace('__CFGD__', 'env.config').replace('__LOGDIR__', 'env.LOGDIR')
    body = body.replace('__LOGUTIL__', T.LOGUTIL_JS)  # LOG — tiap komponen menulis berkasnya sendiri
    return "module.exports = function (env) {\n" + body + "\n};\n"

def stub_file(type_, action):
    return A.STUB_JS.replace('__TYPE__', type_).replace('__ACTION__', action)

def sha256(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()

# ============================================================ 1. kamus endpoint
ep = json.load(open(os.path.join(WORK, 'referensi', 'api_endpoints.json'), encoding='utf-8'))['endpoint']
total = sum(len(v) for v in ep.values())
assert total == 522, f'total endpoint {total} != 522'
assert set(ep['User']) == {'loginGame', 'GetServerList', 'LoginAnnounce', 'SaveHistory', 'SaveLanguage', 'SaveUserEnterInfo'}
assert len(ep['chat']) == 5 and len(ep['teamDungeonTeam']) == 12 and len(ep['teamDungeonGame']) == 19
main_types = [m for m in ep if m not in ('User', 'chat', 'teamDungeonTeam', 'teamDungeonGame')]
main_actions = sum(len(ep[m]) for m in main_types) + len(ep['teamDungeonGame'])
assert main_actions == 499, f'main {main_actions} != 499'
print(f'[1] kamus 522 OK — main={main_actions} (60 type) login={len(ep["User"])} chat={len(ep["chat"])} dungeon={len(ep["teamDungeonTeam"])}')

# ============================================================ 2. config.json + VERSION
CFG = {
    "debug": {"aktif": True, "port": 4000, "host": "0.0.0.0", "token": ""},
    "server": {"aktif": True, "port": 9000, "host": "127.0.0.1"},
    "login-server": {"aktif": True, "port": 9001, "host": "127.0.0.1", "hotAction": True},
    "main-server": {"aktif": True, "port": 9002, "host": "127.0.0.1", "hotAction": True},
    "chat-server": {"aktif": True, "port": 9003, "host": "127.0.0.1", "hotAction": True},
    "dungeon-server": {"aktif": True, "port": 9004, "host": "127.0.0.1", "hotAction": True},
    "log-server": {"aktif": True, "port": 9005, "host": "127.0.0.1"},
    "sdk-server": {"aktif": True, "port": None, "catatan": "port asli belum ada bukti — jangan mengarang (R7)"}
}
mkdirp(SERVER)
w('config.json', json.dumps(CFG, indent=2, ensure_ascii=False) + '\n')
w('VERSION', SEED_VERSION + '\n')
w('index-native.js', T.BOOT_JS.lstrip('\n'))  # shebang harus di baris 1
w('debug/log/.gitkeep', '')
w('data/userData/.gitkeep', '')

# ============================================================ 3. lapisan data + log util inline
w('data/store.js', A.STORE_JS)

# util log inline (dipakai wrapper komponen) — bagian dari blok komponen
LOGUTIL = T.LOGUTIL_JS.replace('__COMP__', "'+__COMP__+'")

# ============================================================ 4. komponen socket
def component(name, verify, extra='', footer=''):
    body = T.COMPONENT_JS.replace('__NAME__', name).replace('__VERIFY__', 'true' if verify else 'false')
    body = body.replace('__EXTRA__', extra).replace('__FOOTER__', footer)
    wire = T.WIRE_JS.replace('__TEA__', T.TEA_JS)  # WIRE + TEA verbatim — R10 (disalin, bukan require)
    return wrap_component(wire + body)

w('login-server/index.js', component('login-server', False))
w('main-server/index.js', component('main-server', True))
w('chat-server/index.js', component('chat-server', True, footer=T.CHAT_FOOTER))
w('dungeon-server/index.js', component('dungeon-server', True, extra=T.DUNGEON_EXTRA))
w('log-server/index.js', wrap_component(T.LOGSERVER_JS))
w('debug/index.js', wrap_component(T.DEBUG_JS))
w('debug/panel.html', T.PANEL_HTML)
w('sdk-server/index.js', T.SDK_JS)

# serverItem.js + history.js (login-server)
w('login-server/serverItem.js', r"""'use strict';
/* serverItem.js — daftar server otak (sumber tunggal GetServerList).
   urlInner memakai pola asli port+10 (bukti probe 2115/2115 live, 16 Des). */
module.exports = {
  list: function () {
    var cfg = require('../config.json');
    var main = cfg['main-server'] || { port: 9002 };
    return [{
      serverId: '1',
      url: 'http://127.0.0.1:' + main.port,
      new: false, hot: true,
      name: 'Server Mod 1',
      online: true,
      openDate: new Date().toISOString(),
      offlineReason: '',
      merge: false, mergeTo: '',
      urlInner: 'http://127.0.0.1:' + (main.port + 10),
      chatInner: ''
    }];
  }
};
""")
w('login-server/history.js', r"""'use strict';
/* history.js — catatan server terakhir per user (server/data/userData/<id>.history.json) */
var store = require('../data/store.js');
module.exports = {
  get: function (userId) {
    var u = store.load(userId);
    return (u && u.history) || null;
  },
  set: function (userId, serverId) {
    var u = store.load(userId) || store.create(userId, {});
    u.history = String(serverId);
    return store.save(u);
  }
};
""")

# ============================================================ 5. action files
# 5a. login-server/User — 6 action (4 real + 3 save)
w('login-server/User/loginGame.js', A.LOGIN_GAME_JS)
w('login-server/User/GetServerList.js', A.GET_SERVER_LIST_JS.replace(
    "module.exports = function (msg, ctx) {\n  var cfg = ctx && ctx.allConfig || {};\n  var main = cfg['main-server'] || { port: 9002 };",
    "module.exports = function (msg, ctx) {\n  var items = require('../serverItem.js').list();"))
# sederhanakan: tulis ulang GetServerList agar memakai serverItem
w('login-server/User/GetServerList.js', r"""'use strict';
/* User.GetServerList — FASE 2 #14. Entri 1:1 probe live 16 Des (2115 server asli;
   mod = 1 server). urlInner = pola asli port+10. */
module.exports = function (msg, ctx) {
  var items = require('../serverItem.js').list();
  return W.ok({ errorCode: 0, serverList: items });
};
""")
w('login-server/User/LoginAnnounce.js', A.LOGIN_ANNOUNCE_JS)
for nm in ('SaveHistory', 'SaveLanguage', 'SaveUserEnterInfo'):
    w('login-server/User/%s.js' % nm, A.SAVE_ACTIONS_JS.replace('__SAVE_NAME__', nm.lower()))
assert set(ep['User']) == {'loginGame', 'GetServerList', 'LoginAnnounce', 'SaveHistory', 'SaveLanguage', 'SaveUserEnterInfo'}

# 5b. main-server — 60 type (499 action): user 2 real, sisanya stub (R15)
impl = {'user': {'enterGame': A.ENTER_GAME_JS, 'registChat': A.REGIST_CHAT_JS}}
stub_count = 0
for m in main_types + ['teamDungeonGame']:
    for act in ep[m]:
        if m in impl and act in impl[m]:
            w('main-server/%s/%s.js' % (m, act), impl[m][act])
        else:
            w('main-server/%s/%s.js' % (m, act), stub_file(m, act)); stub_count += 1

# 5c. chat-server/chat — 5 action (satu handler dengan switch action)
for act in ep['chat']:
    w('chat-server/chat/%s.js' % act, A.CHAT_ACTIONS_JS)

# 5d. dungeon-server/teamDungeonTeam — 12 action (stub; queryTodayMap/queryUserTeam real ringan menyusul M6)
for act in ep['teamDungeonTeam']:
    w('dungeon-server/teamDungeonTeam/%s.js' % act, stub_file('teamDungeonTeam', act))

print(f'[2] komponen + action: stub={stub_count}, real=loginGame,GetServerList,LoginAnnounce,3xSave,enterGame,registChat,chat5')

# ============================================================ 6. sistem/ — salinan CDN 1:1 + patch titik-titik
SYS = os.path.join(SERVER, 'sistem')
def syscopy(src, rel):
    p = os.path.join(SYS, rel)
    mkdirp(os.path.dirname(p))
    shutil.copy2(src, p)
    rep['files'] += 1

# 6a. db/android — setting.json dimodif lalu XOR "DragonBall" → bin
mkdirp(os.path.join(SYS, 'db', 'android'))
setj = json.load(open(os.path.join(CDN, 'db', 'android', 'setting_BS_Android.json'), encoding='utf-8'))
setj['url'] = 'http://127.0.0.1:9000/bs/index-native.html?v=202109150935'
setj['update'] = 'http://127.0.0.1:9000/bs/upgrade'
setj['loginServer'] = 'http://127.0.0.1'
setj['loginPort'] = 9001
setj_txt = json.dumps(setj, indent='\t', ensure_ascii=False)
open(os.path.join(SYS, 'db', 'android', 'setting_BS_Android.json'), 'w', encoding='utf-8').write(setj_txt)
raw = setj_txt.encode('utf-8'); key = b'DragonBall'
enc = bytes(b ^ key[i % len(key)] for i, b in enumerate(raw))
open(os.path.join(SYS, 'db', 'android', 'setting_BS_Android.bin'), 'wb').write(enc)
rep['files'] += 2
print('[3] setting_BS_Android.bin dikonstruksi (XOR DragonBall) — url/update/loginServer → lokal')

# 6b. index-native.html — varian R9 (3 penggantian, terhitung)
html = open(os.path.join(CDN, 'index-native.html'), encoding='utf-8').read()
subs = [('window["Log_Clean"] = true;', 'window["Log_Clean"] = false;'),
        ('window["debug"] = false;', 'window["debug"] = true;'),
        ('"http://log.sjflaregame.com:10000/error/battle/client"', '"http://127.0.0.1:9005/error/battle/client"')]
for a, b in subs:
    assert html.count(a) == 1, f'varian: {a} hitungan {html.count(a)}'
    html = html.replace(a, b)
open(os.path.join(SYS, 'index-native.html'), 'w', encoding='utf-8', newline='\n').write(html)
rep['files'] += 1

# 6c. manifest.json + js 15 (11 live + 4 base.zip)
syscopy(os.path.join(CDN, 'manifest.json'), 'manifest.json')
manifest = json.load(open(os.path.join(CDN, 'manifest.json'), encoding='utf-8'))
names = [n.split('/')[-1] for n in manifest['initial'] + manifest['game']]
assert len(names) == 15
for n in names:
    src = os.path.join(LIVE_JS, n)
    if os.path.exists(src): cp(src, 'sistem/js/' + n)
missing = [n for n in names if not os.path.exists(os.path.join(LIVE_JS, n))]
with zipfile.ZipFile(BASE_ZIP) as z:
    znames = z.namelist()
    for n in missing:
        hit = [zn for zn in znames if zn.endswith('/' + n) or zn == n]
        assert hit, f'{n} tidak ada di base.zip'
        p = os.path.join(SYS, 'js', n)
        mkdirp(os.path.dirname(p))
        open(p, 'wb').write(z.read(hit[0]))
        rep['files'] += 1
got = sorted(os.listdir(os.path.join(SYS, 'js')))
assert len(got) == 15, f'js {len(got)} != 15'
print(f'[4] sistem/js 15/15 (live 11 + base.zip {len(missing)}: {missing})')

# 6d. resource/properties — serversetting dimodif + clientversion 1:1
mkdirp(os.path.join(SYS, 'resource', 'properties'))
open(os.path.join(SYS, 'resource', 'properties', 'serversetting.json'), 'w', encoding='utf-8').write(
    json.dumps({"loginserver": "http://127.0.0.1:9001", "requireSDK": False}, indent=1) + '\n')
syscopy(os.path.join(CDN, 'resource', 'properties', 'clientversion.json'), 'resource/properties/clientversion.json')

# 6e. upgrade — rantai 11220 → all.zip → patch (4.5 v3.0)
UP = os.path.join(CDN, 'upgrade')
for f in ('base.version', 'resource.version', 'upgrade.json', 'size.json', 'all.zip'):
    syscopy(os.path.join(UP, f), 'upgrade/' + f)
syscopy(os.path.join(WORK, 'arsip-cdn', '11390_11391.zip'), 'upgrade/11390_11391.zip')  # patch hanya di arsip LFS
print('[5] upgrade/ = base.version, resource.version, upgrade.json, size.json, all.zip, 11390_11391.zip')

# ============================================================ 7. zip → modseed.zip + bundel mesin
mp = os.path.join(OUT, 'modseed.zip')
with zipfile.ZipFile(mp, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for root, dirs, files in os.walk(SEED):
        for f in sorted(files):
            full = os.path.join(root, f)
            if f == '.gitkeep': continue
            z.write(full, os.path.relpath(full, SEED))
rep['modseed_zip'] = {'bytes': os.path.getsize(mp), 'sha256': sha256(mp)}

MOD_OUT = os.path.join(OUT, 'modserver')
mkdirp(MOD_OUT)
shutil.copy2(DEPS, os.path.join(MOD_OUT, 'deps.js'))
shutil.copy2(os.path.join(MODSRC, 'shim.js'), os.path.join(MOD_OUT, 'shim.js'))
shutil.copy2(os.path.join(MODSRC, 'pointer.template'), os.path.join(MOD_OUT, 'pointer.template'))
LIB_OUT = os.path.join(OUT, 'libs')
for abi in ('arm64-v8a', 'armeabi-v7a'):
    mkdirp(os.path.join(LIB_OUT, abi))
    shutil.copy2(os.path.join(MODSRC, 'libs', abi, 'libmodserver.so'), os.path.join(LIB_OUT, abi, 'libmodserver.so'))
    shutil.copy2(f'/home/z/my-project/scripts/build-dl/npm-rn/x/package/android/libnode/bin/{abi}/libnode.so',
                 os.path.join(LIB_OUT, abi, 'libnode.so'))
rep['files'] += 7

# ============================================================ 8. report
rep['seed_version'] = SEED_VERSION
rep['endpoint'] = {'total': total, 'main': main_actions, 'login': len(ep['User']), 'chat': len(ep['chat']), 'dungeon': len(ep['teamDungeonTeam']), 'stub': stub_count}
rep['modseed_zip_files'] = sum(1 for _ in zipfile.ZipFile(mp).namelist())
json.dump(rep, open(os.path.join(OUT, 'report.json'), 'w', encoding='utf-8'), indent=1)
print(f"[6] modseed.zip: {rep['modseed_zip']['bytes']:,} B — sha256 {rep['modseed_zip']['sha256'][:16]}… — {rep['modseed_zip_files']} entri")
print(f"[7] SELESAI: {rep['files']} file di seed+modserver+libs → {OUT}")
