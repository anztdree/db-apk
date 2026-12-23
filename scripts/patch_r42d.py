#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""patch_r42d.py — panel.html: kategori process/resource, ikon 🛠️/📄,
klasifikasi rpc/net dari pesan setelah label, Network parse format baru."""
import io

F = '/home/z/my-project/REBULD-apk/server/sistem/debug/panel.html'
src = io.open(F, encoding='utf-8').read()

pairs = [
# 1. CC warna kategori baru
("""var CC={'engine':'#4f8cff','game':'#4f8cff','login-server':'#ffb020','main-server':'#2dd4a8', /* r37: boot keluar, game masuk */
        'chat-server':'#b48cff','dungeon-server':'#ff8a3d','sdk-server':'#7dd3fc','debug':'#ff7eb0',
        'engine-java':'#8a93a6','client-java':'#b48cff'};""",
 """var CC={'engine':'#4f8cff','game':'#4f8cff','process':'#4f8cff','resource':'#22d3ee','login-server':'#ffb020','main-server':'#2dd4a8', /* r42: + process/resource (kategori contoh owner) */
        'chat-server':'#b48cff','dungeon-server':'#ff8a3d','sdk-server':'#7dd3fc','debug':'#ff7eb0',
        'engine-java':'#8a93a6','client-java':'#b48cff'};"""),
# 2. RE2 + 🛠️ 📄
("var RE2=new RegExp('^\\\\[(\\\\d{2}:\\\\d{2}:\\\\d{2})\\\\] (🚀|🎫|⚔️|💬|🏰|🐞|🛰️|☕|⚙️|🔧|🚨|⚠️|🧹|✅|🌐|❌|📨|🔌|⏳) \\\\[([a-z-]+)\\\\](\\\\[ERROR\\\\]|\\\\[WARN\\\\])? ?\\\\n?([\\\\s\\\\S]*)$','u'); /* r36: + ✅🌐❌📨🔌⏳ — judul ber-ikon pulang */",
 "var RE2=new RegExp('^\\\\[(\\\\d{2}:\\\\d{2}:\\\\d{2})\\\\] (🚀|🎫|⚔️|💬|🏰|🐞|🛰️|☕|⚙️|🔧|🚨|⚠️|🧹|✅|🌐|❌|📨|🔌|⏳|🛠️|📄) \\\\[([a-z-]+)\\\\](\\\\[ERROR\\\\]|\\\\[WARN\\\\])? ?\\\\n?([\\\\s\\\\S]*)$','u'); /* r42: + 🛠️📄 — ikon baru process/resource/debug */"),
# 3. isErr + 🚨
("function isErr(s){return /❌|\\[ERROR\\]|crashed|GAGAL|FATAL/i.test(s);}",
 "function isErr(s){return /🚨|❌|\\[ERROR\\]|crashed|GAGAL|FATAL/i.test(s);}"),
# 4. klasifikasi sev/lv dari pesan setelah label
("""  var isEcho=false; /* r32: baris gema ↳ dihapus — gema 404 kini teks ASLI klien, INFO */
  var isE=!isEcho&&(tag==='[ERROR]'||isErr(body)),isW=!isEcho&&!isE&&(tag==='[WARN]'||isWarn(body));
  /* r34: ikon emoji kini di depan pesan — klasifikasi rpc/net memakai ^(hingga 5 unit ikon+spasi) */
  var sev=isE?'err':isW?'warn':/^.{0,5}(handler\\.process|httpReqHandler)/.test(body)?'rpc':/^.{0,5}http /.test(body)?'net':'log';
  var lv=sev==='err'?'×':sev==='warn'?'!':/^.{0,5}(handler\\.process|httpReqHandler)/.test(body)?'→':/^.{0,5}http /.test(body)?'⇅':'›';""",
 """  var isEcho=false; /* r32: baris gema ↳ dihapus — gema 404 kini teks ASLI klien, INFO */
  var isE=!isEcho&&(tag==='[ERROR]'||isErr(body)),isW=!isEcho&&!isE&&(tag==='[WARN]'||isWarn(body));
  /* r42: body ber-label "[ label ]" (format contoh owner) — klasifikasi rpc/net dari PESAN setelah label */
  var lm=/ \\[ [^\\]]+ \\] /.exec(body);var msg=lm?body.slice(lm.index+lm[0].length):body;
  var sev=isE?'err':isW?'warn':/^GET |^POST |^http /.test(msg)?'net':/ SUCCESS!!!| FAILED!!!/.test(msg)||/^connect |^server disconnect|^verify /.test(msg)?'rpc':'log';
  var lv=sev==='err'?'×':sev==='warn'?'!':sev==='net'?'⇅':sev==='rpc'?'→':'›';"""),
# 5. loadNet — parse format rpc baru
("""      var rr=/^handler\\.process (\\S+) · userId=(\\S+) · result\\.ret:(\\d+) · (\\d+)ms/.exec(b);
      var rh=/^httpReqHandler (\\S+) · result\\.ret:(\\d+) · (\\d+)ms(.*)$/.exec(b);
      if(rr){
        var miss=/ERROR_INVALID_COMMAND/.test(b);
        rows.push({t:t,m:'handler.process',rpc:true,p:esc(rr[1])+' · u'+esc(rr[2]),s:miss?5:+rr[3],ms:rr[4]});
      } else if(rh){
        var miss2=/ERROR_INVALID_COMMAND/.test(rh[4]||'');
        rows.push({t:t,m:'httpReqHandler',rpc:true,p:esc(rh[1]),s:miss2?5:+rh[2],ms:rh[3]});
      }""",
 """      var lm2=/ \\[ [^\\]]+ \\] /.exec(b);var mm=lm2?b.slice(lm2.index+lm2[0].length):b; /* r42: pesan setelah label */
      var rn=/^([\\w.]+) (?:SUCCESS|FAILED)!!!/.exec(mm);
      if(rn){
        var rum=/ · (?:userId:|user:|uid:)([^\\s·]+)/.exec(mm);
        var rret=/ · (?:ret|code):(\\d+)/.exec(mm);
        var rms=/ · (\\d+)ms/.exec(mm);
        var miss=/FAILED!!!/.test(mm)&&/ret:5/.test(mm);
        rows.push({t:t,m:'rpc',rpc:true,p:esc(rn[1])+(rum&&rum[1]!=='-'?' · u'+esc(rum[1]):''),s:miss?5:(rret?+rret[1]:0),ms:rms?rms[1]:'0'});
      }"""),
]

applied = 0
for old, new in pairs:
    n = src.count(old)
    if n != 1:
        raise SystemExit('GAGAL panel.html kemunculan=%d:\n---\n%s\n---' % (n, old))
    src = src.replace(old, new); applied += 1
io.open(F, 'w', encoding='utf-8').write(src)
print('OK panel.html %d replace' % applied)
