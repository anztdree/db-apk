#!/usr/bin/env python3
# REBUILD RAW-COPY v36 — pola terdokumentasi (REBUILD-PATTERN.md, warisan v26..v35).
# IMPLEMENTASI (3 Des 2026 — log device v35 SENYAP di titik mati):
#   CAPTURE v5 — ANTI-SENYAP:
#     1. console v5 — window.console diganti objek baru + status + self-test.
#     2. IO TRAP — exception handler ACK/Notify (Manager.onpacket +
#        Socket.onevent) → 💥 + stack penuh → rethrow (perilaku sama).
#     3. Jembatan v4 + laporan status (BELUM terpasang 10 dtk / SEBAGIAN).
#     4. WATCHER 🎯 pasca-ACK enterGame: 跳转 — tidak terjadi +
#        reportToLoginEnterInfo — tidak pernah terkirim + status console.
#   BANNER KECIL PER SERVER di STREAM: #CONFIG-SERVER 9527 : AKTIF dst.
#
# Base = APK v35 SIGNED (sha256 30a14bc6…, 202.724.318 B) — rantai terbukti
# jalan di device (pola v26..v35: base signed sebelumnya + dex baru + re-sign).
# Invariant lineage yang TETAP diverifikasi:
#   - classes.dex = airplane v19 byte-identik (6.697.176 B, sha 62803bb1…)
#   - QHinfo = http://127.0.0.1:9530 (proven)
#   - resources.arsc STORED; entri kontrak assets lengkap
#
# METODE: SEMUA entri disalin byte-per-byte (metode/flags/extra dipertahankan).
# v36 mengganti SATU entri: classes2.dex = dex login+game server v36
# (patch_marker_v36.py: rumus spec DEX + verifikasi struktur penuh + kontrak
# v29..v36 + kontrak warisan v20..v35).
import struct, zlib, sys, hashlib, os, zipfile

BASE = '/tmp/v36/base_v35.apk'          # APK v35 signed dari LFS (fetch_lfs.py, sha cocok)
DEX2 = '/tmp/v36/dexout/classes2.dex'   # classes2.dex (login+game server v36)
OUT  = '/tmp/v36/v36_unsigned.apk'

def sha(b): return hashlib.sha256(b).hexdigest()

base = open(BASE, 'rb').read()
dex2 = open(DEX2, 'rb').read()
assert sha(base) == '30a14bc63b4da8f968857f37388ce527f9ee7afcee74f33a1d3e05fb75c44916', \
    'base BUKAN APK v35 signed: ' + sha(base)
print('sanity: base APK v35 OK — %d B' % len(base))

# ---- kontrak dex ----
assert dex2[:4] == b'dex\n', 'bukan dex'
assert dex2.count(b'v36') == 4, 'marker v36 salah count'
for ban in (b'v18', b'v19', b'v20', b'v21', b'v22', b'v23', b'v24', b'v25',
            b'v26', b'v27', b'v28', b'v29', b'v30', b'v31', b'v32', b'v33',
            b'v34', b'v35'):
    assert ban not in dex2, 'marker lama masih ada di dex v36: ' + ban
for m in (b'MOD-LOCALSERVER v36', b'>v36<', b'handler.process',
          b'DragonBall Local', b'LOGIN-SERVER', b'login-server',
          b'history.sqlite', b'SaveUserEnterInfo',
          b'server.ndjson', b'level":"ERROR', b'404 MISSING: ',
          b'abnormal exit: ', b'antre polling', b'WS langsung',
          b'upgrade selesai', b'__listenerport',
          b"tidak pernah mengirim '5'",
          b'berisi: ', b'serverlist SAMPAI ke client',
          b'WS berakhir (EOF/koneksi putus tanpa close frame)',
          b'WS close dari client',
          b'/log/client', b'__dbClientCapture', b'CLIENT',
          b'console.error dari halaman game',
          b'window.onerror dari halaman game',
          b'capture client terinjeksi (script ',
          b'__dbSid',
          b'device halaman game: ua=',
          b'resource sweep dibatasi 3000',
          b'longtask',
          b'setTimeout(tick,400)',
          b'__dbWorkerReady',
          b'workerMain',
          b'watchdog main thread tidak merespons ~',
          b'watchdog main thread pulih setelah beku ~',
          b'watchdog main thread belum pernah merespons ~',
          b'beat 1 dtk berhenti',
          b'kejadian terakhir: ',
          b"m=='watchdog'",
          b'script mulai: ',
          b'media mulai: ',
          b'MutationObserver',
          b'ExternalInterface call ',
          b'ExternalInterface addCallback ',
          b'ExternalInterface hook terpasang',
          b"'request: '+e.reqPreview",
          b"'('+workerMain.toString()+')()'",
          # kontrak v28 — N1/N2 watchdog
          b"k=='WATCH'", b"m=='N2'",
          b" dtk \xe2\x80\x94 client tidak mengirim '5' \xe2\x80\x94 upgrade websocket tidak selesai",
          b'client bisu ', b' dtk \xe2\x80\x94 batch terakhir sid ', b' \xe2\x80\x94 worker beat mati',
          b'watchdog-n1-n2', b'mini-server up',
          # kontrak v29 — FORMAT CONTROL OWNER
          b'"bagian":"', b'"icon":"', b'"msg":"',
          b'SISTEM', b'SDK-SERVER', b'MAIN-SERVER', b'CHAT-SERVER',
          b'DUNGEON-SERVER', b'>SDK-SERVER</span>', b'>LOGIN-SERVER</span>',
          b'<eio-', b'serverItem.url',
          b'websocket upgrade', b'loadSingleScript', b'pipa log mati',
          b'tidak di-bind', b'tidak terjadi', b'tanpa verify',
          b'clientStartGame tidak berjalan',
          b"cap('beat',null,'",
          '\u7f51\u7edc\u5df2\u8fde\u63a5\uff0c\u7b49\u5f85\u9a8c\u8bc1'.encode('utf-8'),
          b'x.timeout=8000', b'x.onloadend', b"r:'takeover'",
          b'__dbWorkerTakeover',
          b'function pushEntry', b'function normQ', b'function factSep',
          b'function itemLines', b'GET socket.io polling sid=',
          b'function bagianOf', b'function mainOf',
          b'function textLines', b'function emojiOf', b'function copyLines',
          b'entryLines(e,isDup(e))',
          # kontrak v30 — polling semua line + TANPA klik
          b'/socket.io/?EIO=3&transport=polling',
          b'pollUrl', b'pollTail', b'wireFrames',
          b'WS \xc2\xb7 ', b' B) ', b'terima', b'kirim',
          b'websocket upgrade selesai',
          b' \xc2\xb7 serverItem url\xe2\x86\x92',
          b'rTAE3GWBZvtdg9eBjnAq',
          b'function detailHtml', b'detailHtml(it.seq)',
          b'.ev .sub{', b"(''+it.main).split('\\n')",
          # kontrak v31 — FASE GAMESERVER (verify XXTEA + fix upgrade WS)
          b'\xe2\x86\x92 noop 6 (client lanjut poll / selesai upgrade)',
          b'noop 6 (upgrade selesai \xe2\x80\x94 transport pindah WS)',
          b'migrasi antre polling',
          b'42["verify","',
          b'challenge verify',
          b'verification',
          b'TeaCrypt',
          b'MainServerConfig',
          b'verify ret 0 \xe2\x80\x94 onOk client',
          b'clientStartGame \xe2\x86\x92 enterGame',
          b'jawaban verify cocok',
          b'challenge ulang',
          b'jawaban verify \xe2\x80\x94 tidak ada',
          b'main-server',
          b'MAIN-SERVER seed: ',
          b'enterGame',
          # kontrak v32 — CONFIG SATU TEMPAT + RUTE ASLI
          b'MainServerSeeds',
          b'dungeon-server', b'chat-server',
          b'DUNGEON-SERVER seed: ', b'CHAT-SERVER seed: ',
          b'teamDungeonTeam',
          b'dirFor', b'resolveAck', b'typeOf',
          b'dataFile', b'server0Time', b'serverTime segar',
          b'di luar inventaris', b'TANPA rebuild',
          b'.json kosong {} = DIAM', b'corrupted: ',
          # kontrak v33 — JEMBATAN GAME (capture v4) + LOG_CLEAN OFF
          b'jembatan game terpasang',
          b'function repErr', b'function wrapSend', b'function wrapConnect',
          b'function wrapNotify', b'ACK callback ', b'Notify handler',
          b'__dbBr=true', b"cap('trace',null,",
          b'saveUserData masuk', b'saveUserData selesai',
          b'loginSuccessCallBack selesai',
          b'connectToServer ',
          b'Log_Clean"] = true', b'Log_Clean"] = false',
          'Log_Clean=false \u2014 logger game diaktifkan'.encode('utf-8'),
          # kontrak v35 — BANNER DASHBOARD (format owner)
          b'#<span class=bt>SISTEM</span> <span class=bp>9527 \xc2\xb7 9528 \xc2\xb7 4000</span> : <span class=bp>AKTIF</span>',
          b'#<span class=bt>SDK-SERVER</span> <span class=bp>9530</span> : <span class=bp>AKTIF</span>',
          b'#<span class=bt>LOGIN-SERVER</span> <span class=bp>9528 \xc2\xb7 5050</span> : <span class=bp>AKTIF</span>',
          b'#<span class=bt>MAIN-SERVER</span> <span class=bp>5051 \xe2\x86\x92 9528</span> : <span class=bp>AKTIF</span>',
          b'#<span class=bt>CHAT-SERVER</span> <span class=bp>chatInner</span> : <span class=bp>AKTIF</span>',
          b'#<span class=bt>DUNGEON-SERVER</span> <span class=bp>dungeonClient</span> : <span class=bp>AKTIF</span>',
          b'\xed\xa0\xbd\xed\xb2\xac',                 # 💬 CHAT-SERVER
          b'\xe2\x9a\x94\xef\xb8\x8f',                 # ⚔️ DUNGEON-SERVER
          # kontrak v36 — CAPTURE v5 ANTI-SENYAP + WATCHER 🎯 + BANNER STREAM
          b'console wrap: ',
          b'console wrap lolos self-test',
          b'console wrap GAGAL self-test',
          b'console capture self-test',
          b'window.console diganti objek baru',
          b'__dbConSelf', b'__dbCap',
          b'io trap terpasang',
          b'io trap gagal dipasang',
          b'socket.io Manager.onpacket', b'socket.io Socket.onevent',
          b'Manager.onpacket ok', b'Socket.onevent ok',
          b'__dbIo', b'repErrIo', b'function wrapIo',
          b'jembatan game BELUM terpasang',
          b'SEBAGIAN',
          b'clientGameEvents', b'saveUserEnterInfoAt',
          b'scheduleEnterGameWatcher', b'enterGameWatchFire',
          b'console game: +', b'console game TIDAK mengalir',
          b'reportToLoginEnterInfo \xe2\x80\x94 tidak pernah terkirim',
          b'\xe8\xb7\xb3\xe8\xbd\xac \xe2\x80\x94 tidak terjadi',
          b' s setelah ACK enterGame ret 0',
          b'#CONFIG-SERVER 9527 : AKTIF',
          b'#LOGIN-SERVER 9528 : AKTIF',
          b'#LOGIN-SERVER 5050 : AKTIF',
          b'#MAIN-SERVER 5051 : AKTIF',
          b'#SDK-SERVER 9530 : AKTIF',
          b' : AKTIF',
          b'\xed\xa0\xbc\xed\xbe\xaf',                 # 🎯 watcher
          b'\xed\xa0\xbd\xed\xb2\xa5',                 # 💥 exception
          b'\xed\xa0\xbd\xed\xb3\xb2',                 # 📲 ei
          ):
    assert m in dex2, 'marker v36 hilang: %r' % m
assert dex2.count(b'AKTIF') == 12, 'AKTIF harus 12 (6 dashboard + 6 stream): %d' % dex2.count(b'AKTIF')
# ---- banned: bug rute lama + dikte + payload kosong + banner/emoji lama ----
for ban in (b'v18', b'v19', b'v33', b'v34', b'v35',
            b'\xf0\x9f\x8e\xae', b'\xf0\x9f\x96\xbc', b'\xf0\x9f\x95\x94',  # 🎮🖼🕔 (UTF-8 4B)
            b'\xed\xa0\xbc\xed\xbe\xae', b'\xed\xa0\xbd\xed\xb6\xbc', b'\xed\xa0\xbd\xed\xb5\x94',  # versi MUTF-8
            b'</span> loginchecknative', b'(5051 siap)',
            b'(1 event: enterGame)', b'batas fase gameServer', b'eventRaw(ep.event)',
            b'long-poll timeout 10 dtk tanpa data',
            b'pola socket GAME',
            b'gameserver belum dibangun',
            b"menunggu event 'verify' dari server",
            b'loading macet di sini',
            b'koneksi ke-2 setelah login dijawab',
            b'function togDetail', b'id=bsid',
            b'socket.io EIO=3 \xc2\xb7 polling',
            b'polling GET \xe2\x80\x94 timeout 10 s',
            b'2probe \xe2\x86\x92 3probe',
            b'41 \xe2\x80\x94 client disconnect',
            b'function xMain', b'function engineLabel',
            b"icon:'check}}\n",
            b'exit-history.ndjson',
            b'serverListJson', b'enterGameResponse', b'routeEvent', b'ACK: 43',
            b'atlas \xc2\xa7', b'LOGIN-SERVER-PLAN.md', b' \xe2\x80\x94 Bagian ',
            b'owner edit \xe2\x80\x94 seed tidak menimpa', b'\xc2\xa72.5',
            b'MAIN-SERVER-STUDY'):
    assert ban not in dex2, 'string terlarang masih ada di dex v36: %r' % ban
print('dex2 %d B (login+game server v36 — CAPTURE v5 ANTI-SENYAP + WATCHER 🎯 + BANNER STREAM)' % len(dex2))

# ---- VERIFIKASI STRUKTUR DEX di dalam rantai rebuild (jaga-jaga kedua) ----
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

# ---- bangun zip baru ----
def comp(raw):
    _c = zlib.compressobj(9, zlib.DEFLATED, -15)
    return _c.compress(raw) + _c.flush()

newdata = {b'classes2.dex': (dex2, zlib.crc32(dex2) & 0xFFFFFFFF, len(dex2))}
comp_cache = {k: comp(v[0]) for k, v in newdata.items()}

out = bytearray()
newoffs = []
for e in entries:
    newoffs.append(len(out))
    nm = e['name']
    if nm in newdata:
        assert e['method'] == 8, '%s base bukan DEFLATED — metode harus dipertahankan' % nm.decode()
        raw = newdata[nm][0]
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
    if n == 'classes2.dex':
        assert z.read(n) == dex2, 'dex2 baru tidak persis'
        diff.append(n)
    else:
        if z.read(n) != zb.read(n):
            raise AssertionError('entri berubah: ' + n)
info = z.getinfo('resources.arsc')
assert info.compress_type == 0, 'arsc tidak STORED!'
k = names.index('resources.arsc')
lo = newoffs[k]
lnlen, = struct.unpack_from('<H', out, lo + 26)
lelen, = struct.unpack_from('<H', out, lo + 28)
data_off = lo + 30 + lnlen + lelen
print('verifikasi: %d entri, beda HANYA %s (META-INF ikut base — diganti re-sign)' % (len(n2), diff))
assert diff == ['classes2.dex'], 'entri berubah tak terduga: %s' % diff
print('resources.arsc: STORED, data_off=%d (%s — final oleh zipalign)'
      % (data_off, 'aligned-4 OK' if data_off % 4 == 0 else 'pre-zipalign, fixed nanti'))
d8 = sum(1 for x in z.infolist() if x.compress_type == 8)
d0 = sum(1 for x in z.infolist() if x.compress_type == 0)
print('metode: %d deflate + %d stored' % (d8, d0))
print('REBUILD RAW-COPY v36 OK — %s (%d B)' % (OUT, os.path.getsize(OUT)))
print('sha256 classes2.dex v36:', sha(dex2))
