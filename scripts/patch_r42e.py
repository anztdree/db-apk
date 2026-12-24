#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""patch_r42e.py — perbaikan hasil uji r42:
   1. enterGame.js: curMainTask=[ → curMainTask:[ (format contoh owner pakai colon)
   2. WIRE 4 file: baris sukses user.enterGame DILEWATI (entlog kaya pemiliknya —
      tanpa baris tipis dobel); clientsCount disconnect dikurangi 1 (socket penutup
      masih terhitung di engine); pemetaan reason disconnect socket.io.
   3. Lexicon corpus penuh = contoh owner (owner_corpus_r42.txt)."""
import io

BASE = '/home/z/my-project/REBULD-apk/server/'

def patch(path, pairs):
    with io.open(BASE + path, 'r', encoding='utf-8') as f:
        src = f.read()
    for old, new in pairs:
        n = src.count(old)
        if n != 1:
            raise SystemExit('GAGAL [%s] kemunculan=%d:\n%s' % (path, n, old))
        src = src.replace(old, new)
    with io.open(BASE + path, 'w', encoding='utf-8') as f:
        f.write(src)
    print('OK %-32s %d replace' % (path, len(pairs)))

patch('main-server/user/enterGame.js', [
    ("' · curMainTask=[' + taskKeys.join(',')",
     "' · curMainTask=[' + taskKeys.join(',')".replace('=[', ':[')),
])

DISC_OLD = ("        LOG('server disconnect reason · id:' + s.id + ' · session:' + (Date.now() - since) + 'ms · clientsCount:' + io.engine.clientsCount + ' — ' + (reason === 'transport close' || reason === 'transport error' ? 'client close socket · server ready for next connect' : 'socket close · server ready for next connect')); /* r42: \"server disconnect reason\" verbatim main.min.js (format contoh owner) */")
DISC_NEW = ("        LOG('server disconnect reason · id:' + s.id + ' · session:' + (Date.now() - since) + 'ms · clientsCount:' + Math.max(0, io.engine.clientsCount - 1) + ' — ' + (reason === 'client namespace disconnect' || reason === 'transport close' ? 'client close socket · server ready for next connect' : reason === 'transport error' ? 'connection fail · server ready for next connect' : reason === 'ping timeout' ? 'ping timeout · server ready for next connect' : 'server disconnect · server ready for next connect')); /* r42: \"server disconnect reason\" verbatim main.min.js (format contoh owner); clientsCount-1 = socket penutup masih terhitung engine */")

SKIP_OLD = ("          LOG(__pk + ' SUCCESS!!! · userId:' + __u + ' · ' + __ms + 'ms' + note + (TAILP[__pk] ? ' — ' + TAILP[__pk] : ''));\n          if (__pk === 'teamDungeonTeam.startBattle')")
SKIP_NEW = ("          if (__pk !== 'user.enterGame') LOG(__pk + ' SUCCESS!!! · userId:' + __u + ' · ' + __ms + 'ms' + note + (TAILP[__pk] ? ' — ' + TAILP[__pk] : '')); /* r42: enterGame = baris kaya entlog sendiri — tanpa baris tipis dobel */\n          if (__pk === 'teamDungeonTeam.startBattle')")

for f in ['login-server/index.js', 'main-server/index.js', 'chat-server/index.js', 'dungeon-server/index.js']:
    patch(f, [(DISC_OLD, DISC_NEW), (SKIP_OLD, SKIP_NEW)])
