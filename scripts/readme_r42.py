#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""readme_r42.py — tambah poin-25 (ronde-42) + section 7.49 di README.md."""
import io

F = '/home/z/my-project/README.md'
src = io.open(F, encoding='utf-8').read()

POIN25 = """25. **Status ronde-42 (23 Des, ke-26x)**: **"sudah saya rombak total bukan dari kode anda, anda bisa hapus semua direktori anda lalu clone ulang .. dan mohon fokus lagi ke bagian penyempurnaan logger. rencananya setiap server punya log sistem sendiri tapi tetap pada 1 website di port 4000"** + **CONTOH LOG LENGKAP 25 BARIS** ("contoh log sesuai gamenya itu sendiri dari main min.js") — contoh itu jadi SPESIFIKASI FORMAT BARU. **KLONE ULANG**: seluruh direktori kerja dihapus, repo di-clone fresh dari origin/main (3483eff r41) — kode dasar = rombakan owner r29-r41, TIDAK ada yang dibawa dari sesi lama. **(1) FORMAT BARU PERSIS CONTOH** — tiap entri: `EMOJI [ LABEL ] pesan · k:v · k:v · SUCCESS!!!|FAILED!!! — ekor sebab-akibat`; **kategori per-server** (log sistem sendiri, satu aliran di :4000): `process` (host, label `[ SISTEM ]` — tag lama `game` diganti) + `resource` (:9000) + 5 server + `debug`; kata contoh owner terverifikasi verbatim main.min.js: `serverurl:` `setting.loginserver:` `server disconnect reason` `ShowErrorTips` + pola `########` log battle klien. **(2) BARIS BARU per contoh**: server start `🚀 [ SISTEM ] server start SUCCESS!!! · VERSION:… · pid:… · MOD_TZOFF:… · serverurl:http://127.0.0.1:9000 · setting.loginserver:http://127.0.0.1:9001`; monitor `⚙️ [ SISTEM ] post error : console.error · stderr · uncaughtException · unhandledRejection — catch every error · full detail prints in the same line`; resource online `✅ [ resource ] game file server :9000 online SUCCESS!!! · serve all client game files at /bs/ · …`; GET 200 `📄 [ resource ] GET … · 200 · Nms · SUCCESS!!! — setting file send to client`; 404 `⚠️ … · FAILED!!! — no file in server · client request asset fail`; online 5 server `🎫 [ login-server ] online · serverurl:… · verify:false (login check off) · ready: User.GetServerList + … — first socket every game client open` (main/chat/dungeon/sdk dgn ready masing-masing + ekor contoh); connect `🔌 … connect id:… · socket open · session start`; loginchecknative `🎫 … SUCCESS!!! · user:… · uid:… · code:0 · Nms — web login check done · client get session`; GetServerList `🎫 … SUCCESS!!! · userId:1001 · Nms — server list send to client`; enterGame `⚔️ … user.enterGame SUCCESS!!! · userId:1001 · Nms · newUser:… · hero:[1205 lvl3] · curMainTask:[6001→10102] · level:1 — player enter game` (baris tipis WIRE untuk enterGame DIHAPUS — entlog kaya pemiliknya, tanpa entri dobel; L2 rincian kontrak field/data/KB tetap ada); rpc umum `⚔️ … backpack.plus SUCCESS!!! · userId:1001 · Nms` (chat 💬 `chat.login … — client join room · channel message ready` / `chat.sendMsg … — message send to channel`; dungeon `— dungeon today map send to client` dll); TANPA handler `🚨 … friend.friendServerAction FAILED!!! · userId:1001 · ret:5 · ERROR_INVALID_COMMAND · ShowErrorTips · Nms — no handler in server · client show error tips` (SATU entri pertama dari logger handler.process dgn ms terukur — makeDispatch hanya menandai `__MISSFRESH`; ulangan = baris dim); battle `⚔️ … ########BattleStart#########<epoch> · teamDungeonTeam · userId:1001 — dungeon battle start · team ready` + `########BattleEnd#########<epoch> · SUCCESS!!! · … — battle end · result send to client` (hook WIRE pada startBattle/queryBattleRecord, socket + httpReqHandler); disconnect `🔌 … server disconnect reason · id:… · session:Nms · clientsCount:0 — client close socket · server ready for next connect` (reason socket.io dipetakan: client namespace disconnect/transport close → client close; transport error → connection fail; ping timeout → ping timeout; clientsCount-1 = socket penutup masih terhitung engine); verify `🎫 … verify ret:0 SUCCESS!!! · id:… — security clear · request open` / `🚨 ret:2 FAILED!!!`. **(3) PANEL ?v=R42**: kategori `process` (biru) & `resource` (teal) berwarna, ikon 🛠️/📄 masuk parser (RE2/COMPRE/REN), klasifikasi rpc/net dari pesan SETELAH label `[ … ]`, tab Network parse format baru (`rpc · user.enterGame · u1001 · ret 0 · 2ms`), RINCIAN memecah pasangan `k:v`. **(4) UJI scripts/test_r42.js 81 PASS · 0 FAIL** (41 asersi format + 4 format-lama-hilang + regresi r35/r40 log.txt=Ekspor-saja + lexicon LOLOS 0 — corpus = main.min.js + 25 baris contoh owner + nama errorDefine) + visual browser 390px (chip ALL 40 / ERROR 2, entri 🚨 merah + RINCIAN ter-expand utuh, tab Network & System terisi, tanpa overflow). **FILE r42: 9** — `index-native.js` + 4× `index.js` WIRE + `main-server/user/enterGame.js` + `sdk-server/index.js` + `sistem/debug/index.js` + `sistem/debug/panel.html`. Rincian di 7.49.
"""

SEC49 = """### 7.49 RONDE-42 — FORMAT LOG BARU PERSIS CONTOH OWNER: KATEGORI PER-SERVER, SUCCESS!!!/FAILED!!!, SATU WEBSITE :4000 (23 Des)

**Dasar**: clone ulang fresh dari origin/main (r41) — kode dasar = rombakan owner. Spesifikasi = 25 baris contoh owner verbatim (disimpan `scripts/owner_corpus_r42.txt`, dipakai corpus lexicon). Perubahan inti 3 hal: **(a) body ber-label** `EMOJI [ LABEL ] pesan` — LABEL = SISTEM/resource/nama server; kategori = tag judul (`[process]`/`[resource]`/`[login-server]`/…) sehingga panel menampilkan chip kategori per entri (log sistem per-server, satu aliran di :4000 — r28 "2 chip ALL/ERROR" TIDAK berubah). **(b) marker + pasangan + ekor**: `SUCCESS!!!`/`FAILED!!!` + `k:v` + ` — sebab-akibat` di SEMUA penulis (emit/LOG/LOGE/LOGW/LOGV ×6 file + entlog enterGame + sdk). **(c) dedup + battle**: ret:5 = satu entri 🚨 pertama (ms terukur di logger handler.process, `__MISSFRESH` dari makeDispatch; ulangan baris dim + MODSTATS.missing) — menggantikan pasangan entri r30; BattleStart/BattleEnd hook WIRE (dungeon, socket + httpReqHandler); enterGame TANPA baris tipis WIRE (entlog kaya pemiliknya). Panel: ?v=R42, kategori process/resource berwarna, ikon 🛠️📄, klasifikasi dari pesan setelah label, Network parse format baru. Uji **81 PASS · 0 FAIL** + lexicon LOLOS 0 + visual 390px. Catatan: battle-line contoh owner (`########BattleStart#########<epoch>`) = pola log battle klien (main.min.js `Logger.serverDebugLog("########开始战斗了#########"+Date.now())`); hook menyala saat rpc battle sukses — action dungeon r15 yang masih stub tetap dikarantina r30 (ret:5 jujur), hook hidup begitu action diimplement.

"""

# poin-25 setelah poin-24
anchor = None
for line in src.split('\n'):
    if line.startswith('24. **Status ronde-41'):
        anchor = line
        break
if anchor is None:
    raise SystemExit('poin-24 tidak ditemukan')
if '25. **Status ronde-42' in src:
    print('poin-25 sudah ada — skip')
else:
    src = src.replace(anchor, anchor + '\n' + POIN25.rstrip('\n'), 1)

# section 7.49 sebelum 7.48
if '### 7.49 RONDE-42' not in src:
    src = src.replace('### 7.48 RONDE-41', SEC49 + '### 7.48 RONDE-41', 1)

io.open(F, 'w', encoding='utf-8').write(src)
print('README diperbarui: poin-25 + 7.49')
