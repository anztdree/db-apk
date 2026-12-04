#!/usr/bin/env python3
"""Smoke NATURAL — peta port + tanpa label versi (readme ## 95, layout merged = device)."""
import json, urllib.request, time, sys

PASS=[]; FAIL=[]
def check(name, ok, det=""):
    (PASS if ok else FAIL).append(name)
    print(("PASS " if ok else "FAIL ") + name + ("  · " + str(det)[:150] if det and not ok else ""))

def get(url, timeout=8):
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r: return r.status, r.read()
    except urllib.error.HTTPError as e: return e.code, e.read()
    except Exception as e: return -1, str(e).encode()

def sockio_open(port):
    st, bd = get("http://127.0.0.1:%d/socket.io/?EIO=3&transport=polling&t=s37" % port)
    return st, bd.decode("utf-8", "replace")

def sid_of(open_body):
    i = open_body.find('"sid":"'); return open_body[i+7:open_body.find('"', i+7)]

def post_pkt(port, sid, packets):
    body = "".join("%d:%s" % (len(p.encode('utf-8')), p) for p in packets).encode()
    req = urllib.request.Request(
        "http://127.0.0.1:%d/socket.io/?EIO=3&transport=polling&t=s37&sid=%s" % (port, sid),
        data=body, method="POST")
    with urllib.request.urlopen(req, timeout=8) as r: return r.status

def poll(port, sid, timeout=10):
    deadline = time.time() + timeout
    out_all=[]
    while time.time() < deadline:
        st, bd = get("http://127.0.0.1:%d/socket.io/?EIO=3&transport=polling&t=s37&sid=%s" % (port, sid), timeout=3)
        if st == 200 and bd:
            s = bd.decode('utf-8','replace'); i=0
            while i < len(s):
                j = s.find(':', i)
                if j < 0: break
                try: n=int(s[i:j])
                except: break
                out_all.append(s[j+1:j+1+n]); i = j+1+n
            return out_all
    return out_all

# 1. bind — port statis 200/404, port socket.io 200/400 (= listener hidup)
for port, nama in [(9527,"CONFIG-BIN"),(5050,"CONFIG-SERVER"),(5051,"LOGIN-SERVER"),
                   (5052,"MAIN-SERVER"),(5053,"CHAT-SERVER"),(5054,"DUNGEON-SERVER"),
                   (9530,"SDK-SERVER"),(4000,"LOGGER")]:
    st, _ = get("http://127.0.0.1:%d/" % port)
    ok = st in (200, 400, 404)
    check("bind %d %s" % (port, nama), ok, st)

# 2. chain 5050 socket.io (origin halaman)
st, bd = sockio_open(5050)
check("chain 5050 socket.io open + frame 40", st == 200 and '"sid":"' in bd and ":40" in bd)

# 3. LOGIN 5051: open + GetServerList ACK
st, obd = sockio_open(5051)
sid = sid_of(obd)
check("5051 LOGIN open", st == 200 and len(sid) == 20, sid)
post_pkt(5051, sid, ["40"])
pkt = '421["handler.process",{"type":"user","action":"GetServerList","userId":"u1"}]'
post_pkt(5051, sid, [pkt])
frames = poll(5051, sid)
gsl = next((f for f in frames if "serverList" in f), None)
check("GetServerList ACK di 5051", gsl is not None, frames[:2])
check("serverItem url→5052", gsl and "127.0.0.1:5052" in gsl, (gsl or "")[:120])
check("chaturl 5053 + dungeonurl 5054 di ACK",
      gsl and "127.0.0.1:5053" in gsl and "127.0.0.1:5054" in gsl)
check("ACK tanpa port lama 9528/5050", gsl and "9528" not in gsl and "5050" not in gsl)

# 4. MAIN 5052: registChat ACK → _chatServerUrl 5053
st, obd = sockio_open(5052)
sid2 = sid_of(obd)
check("5052 MAIN open", st == 200 and len(sid2) == 20, sid2)
post_pkt(5052, sid2, ["40"])
reg = '421["handler.process",{"type":"user","action":"registChat","userId":"u1"}]'
post_pkt(5052, sid2, [reg])
frames = poll(5052, sid2)
regack = next((f for f in frames if f.startswith("431[")), None)
check("registChat ACK _chatServerUrl→5053",
      regack is not None and "_chatServerUrl" in regack and "127.0.0.1:5053" in regack,
      (regack or str(frames[:1]))[:150])

# 5. CHAT 5053 & DUNGEON 5054 open
st, bd = sockio_open(5053); check("5053 CHAT open", st == 200 and '"sid":"' in bd)
st, bd = sockio_open(5054); check("5054 DUNGEON open", st == 200 and '"sid":"' in bd)

# 6. config bin normalisasi via 9527 (file lama menunjuk 9528/5050)
st, bd = get("http://127.0.0.1:9527/bs/db/android/setting_BS_Android.bin")
key = b"DragonBall"
dec = bytes(b ^ key[i % len(key)] for i, b in enumerate(bd)).decode()
j = json.loads(dec)
check("config bin url→5050", j.get("url","").startswith("http://127.0.0.1:5050/"), j.get("url"))
check("config bin update→5050", j.get("update","").startswith("http://127.0.0.1:5050/"), j.get("update"))
check("config bin loginPort=5051 + loginWebPort=5051",
      j.get("loginPort") == 5051 and j.get("loginWebPort") == 5051, (j.get("loginPort"), j.get("loginWebPort")))
check("config bin path+query utuh", j.get("url","").endswith("/bs/index-native.html?v=202109150935"))
disk = json.loads(bytes(b ^ key[i % len(key)] for i, b in enumerate(
    open("/tmp/nover/merged/bs/db/android/setting_BS_Android.bin","rb").read())).decode())
check("file disk ikut ternormalisasi (edit live android/data)",
      disk.get("loginPort") == 5051 and disk.get("url","").startswith("http://127.0.0.1:5050/"))

# 7. /wire kamus kawat
st, bd = get("http://127.0.0.1:4000/wire")
wj = json.loads(bd); k = wj["kamus"]
check("/wire LOGIN loginPort=5051 & loginWebPort=5051",
      k["LOGIN-SERVER"]["nilai"]["loginPort"] == "5051"
      and k["LOGIN-SERVER"]["nilai"]["loginWebPort"] == "5051",
      k["LOGIN-SERVER"]["nilai"])
check("/wire MAIN url=5052", "127.0.0.1:5052" in k["MAIN-SERVER"]["nilai"]["url"],
      k["MAIN-SERVER"]["nilai"])
check("/wire CHAT chaturl=5053", "127.0.0.1:5053" in k["CHAT-SERVER"]["nilai"]["chaturl"],
      k["CHAT-SERVER"]["nilai"])
check("/wire DUNGEON dungeonurl=5054", "127.0.0.1:5054" in k["DUNGEON-SERVER"]["nilai"]["dungeonurl"],
      k["DUNGEON-SERVER"]["nilai"])
check("/wire serversetting.loginserver=5051",
      "127.0.0.1:5051" in k["LOGIN-SERVER"]["nilai"].get("serversetting.loginserver",""),
      k["LOGIN-SERVER"]["nilai"].get("serversetting.loginserver"))
check("/wire binds >= 6 (tanpa port internal)", len(wj["binds"]) >= 6, wj["binds"])

# 8. monitor site dari disk (android/data/server/monitor/)
st, bd = get("http://127.0.0.1:4000/")
check("/ → monitor/index.html dari disk", st == 200 and b'src="/monitor.js"' in bd and b'id="p-stream"' in bd and b"v37" not in bd)
st, bd = get("http://127.0.0.1:4000/monitor.css")
check("/monitor.css dari disk", st == 200 and b"box-sizing" in bd)
st, bd = get("http://127.0.0.1:4000/monitor.js")
check("/monitor.js dari disk", st == 200 and b"emitItem" in bd)

# 9. fallback embedded: pindahkan monitor/ → pastikan embedded tetap hidup
import shutil, os
shutil.move("/tmp/nover/merged/monitor", "/tmp/nover/merged/monitor_bak")
st, bd = get("http://127.0.0.1:4000/")
check("fallback embedded dashboard (tanpa monitor/)", st == 200 and b'MOD-LOCALSERVER' in bd and b'id=ver>' not in bd and b"/monitor.js'" not in bd)
shutil.move("/tmp/nover/merged/monitor_bak", "/tmp/nover/merged/monitor")
st, bd = get("http://127.0.0.1:4000/")
check("monitor disk kembali setelah restore", st == 200 and b'src="/monitor.js"' in bd)

# 10. banner v37 di embedded + wire panel
st, bd = get("http://127.0.0.1:4000/wire")
check("/wire JSON valid (regol kembali)", json.loads(bd)["kamus"]["LOGGER"]["port"] == 4000)

print("\n=== NATURAL SMOKE: %d PASS · %d FAIL ===" % (len(PASS), len(FAIL)))
if FAIL: print("GAGAL:", ", ".join(FAIL))
sys.exit(1 if FAIL else 0)
