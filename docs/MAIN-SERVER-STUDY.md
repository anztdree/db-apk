# MAIN-SERVER BEDAH — dari bukti, bukan dari pola lama

> Sumber bukti (semua offset verbatim):
> - `main.min_777039fc.js` — 4.9 MB, diambil LANGSUNG dari live CDN 2 Des 2026:
>   `https://dragonh5cdn.popoh5.com/bs/js/main.min_777039fc.js` (file PERSIS yang
>   diload index-native.html APK kita — hash sama).
> - Live wire capture 25 Nov 2026 (`live-capture-login-*.txt`) + `getserverlist-ack-LIVE-20261126.txt`.
> - `game-verify-LIVE-20261126.txt` — handshake verify XXTEA server game asli.
> - Status live 2 Des 2026: LOGIN :610 HIDUP, GAME :8041 HIDUP, CDN HIDUP, SDK HIDUP.
>   `loginchecknative` asli (:510) = `{"code":500,"msg":"no sdk"}` utk token palsu;
>   `registerVisitor` asli = `30001 "Produk ini tidak ada"` (DB produk kosong —
>   konfirmasi ulang 2 Des). KONSEKUENSI JUJUR: enterGame sukses dgn token baru
>   TIDAK MUNGKIN direkam dari live → isi `saveUserData` tidak punya oracle live;
>   yang PUNYA oracle = BENTUK/BENTANG datanya (parser client di bawah).

## 1. DISPATCHER GAME SOCKET — `processHandler` (offset 772976)

```js
.processHandler=function(e,t,n,o){        // e=req {type,action,...} t=onOk n=onErr o=flag
  var a=setTimeout(function(){ts.openWindow("LoadingPanel",{parent:"Tips"})},600),
      r=setTimeout(function(){a&&(clearTimeout(a),ts.closeWindow("LoadingPanel"),
        ts.normalErrorMsg(ToolCommon.getLanguageWithEditor("TSUIController","id10")))},1e4);
  var i=function(e){
    0===e.ret → var i=e.data;
      e.compress&&(i=LZString.decompressFromUTF16(i)),
      e.serverTime&&ServerTime.getInstance().updateServerTime(e.serverTime,e.server0Time),
      "70001"==i → ts.reportBattlleLog()
      else s=JSON.parse(i); t&&t(s)
    else → "38"==e.ret&&TSBrowser.executeFunction("reload");
           "22"==e.ret&&ts.reportBattlleLog();
           o?l():ErrorHandler.ShowErrorTips(e.ret,l)
  };
  this.mainClient.sendToServer(e,i)
}
```

FAKTA KUNCI (semua dari baris di atas):
| # | Fakta | Konsekuensi |
|---|---|---|
| 1 | ACK `ret` HARUS number `0` (`0===e.ret`) | envelope `{"ret":0,...}` |
| 2 | `data` = STRING JSON; `compress` truthy → LZString UTF16 decompress dulu | data besar bisa dikirim ter-compress |
| 3 | `serverTime`+`server0Time` dibaca di SEMUA ACK game (bukan cuma enterGame) | envelope server game wajib pembawa waktu |
| 4 | `ret:"38"` → reload halaman | ret 38 = pintu tolak (dibuktikan live — plan §2.6) |
| 5 | **TIMEOUT 10 detik (1e4) → error toast id10** + LoadingPanel 600 ms | ACK tak datang = toast, BUKAN crash, BUKAN reconnect |
| 6 | dungeon/chat pakai varian TANPA timeout/loading (`processHandlerWithDungeon/Chat`) | silent aman di sana |

## 2. TRANSPORT — `sendToServer` / `listenNotify` / `connectWithSocket` (offset 30727–31170)

```js
sendToServer=function(e,t){this.socket&&this.socket.emit("handler.process",e,t)}   // emit-with-ack
listenNotify=function(e){this.socket&&this.socket.on("Notify",e)}                  // event "Notify"
connectWithSocket: io.connect(url,{reconnectionAttempts:10});
  on connect → verifyEnable ? socketOnVerify(ok) : ok()    // verify XXTEA = milik mainClient
```

- Permintaan = `42<id>["handler.process",{type,action,...}]`, ACK = `43<id>[{envelope}]`.
- Push server = `42["Notify",{ret:"SUCCESS",data:"<json>",compress?}]` (consumer §6).
- Reconnect: 10 percobaan; verify dipakai ulang tiap connect.

## 3. ENTERGAME — permintaan + konsumen ACK

### 3.1 Permintaan (offset 792983 `clientEnterGame`)

```js
{type:"user", action:"enterGame", loginToken, userId, serverId:Number(serverItem.serverId),
 version:"1.0", language:ToolCommon.getLanguage(), gameVersion:getClientVer()}
```

### 3.2 Konsumen ACK (offset 792983 onOk + 797424 `loginSuccessCallBack`)

```js
onOk(t):  // t = HASIL JSON.parse(data) — langsung objek user-state
  ts.fromReconnect ? (UserDataParser.saveUserData(t), ts.refreshNodeResource())
                   : loginSuccessCallBack(t)          // → saveUserData(e), e.newUser (opsional, analytics)
  reportToLoginEnterInfo()                            // → SaveUserEnterInfo ke socket LOGIN → destroy login
  ts.chatData={}; ts.chatJoinRecord({_record:t.broadcastRecord})   // broadcastRecord OPSIONAL
  ts.chatInterval=setInterval(registChat,3000)
```

- `loginSuccessCallBack(e)` = `UserDataParser.saveUserData(e)` + analytics + `ts.runScene("OverScene",FIRSTENTER)`.
- **TIDAK ADA kunci lain dari envelope untuk jalur masuk** — semua ada di `data`.

## 4. KONTRAK DATA — `UserDataParser.saveUserData` (offset 804633–815384)

Urutan pemanggilan (verbatim):
```js
ts.currency=e.currency, setUserInfo(e), setOnHook(e), setSummon(e), setBackpack(e),
setSign(e), setEquip(e), setCounterpart(e), setTeamTechnology(e), setTeamTraining(e),
SuperSkillSingleton.initSuperSkill(e.superSkill),
e.heroSkin&&setSkinData(e.heroSkin), HerosManager.readByData(e.heros),
SummonSingleton.setSummomLogList(e), setTeam(e), setMainTask(e), setSignIn(e), ...
```

### 4.1 WAJIB (absen = JS lempar exception) — kerangka minimum (seed `data/userState.json`)

| Kunci | Kenapa wajib | Bentuk minimum AMAN |
|---|---|---|
| `user` | `n=e.user; t.userId=n._id` (812402) | objek: `{"_id":"","_pwd":"","_nickName":"","_headImage":"","_lastLoginTime":0,"_createTime":0,"_bulletinVersions":"","_oriServerId":0}` |
| `hangup` | `n=e.hangup; t.lastSection=n._curLess` | objek (sub-key assignment semua) |
| `summon` | `n=e.summon; t.energy=n._energy` | objek; `_summonTimes:{}` (for..in undefined aman) |
| `totalProps` | `n=e.totalProps._items` | `{"_items":{}}` |
| `currency` | `ts.currency=e.currency` | number |
| `superSkill` | `initSuperSkill: n<e.length` (142715) | ARRAY, `[]` aman |
| `heros` | `readByData: n=e._heros` (1333523) | `{"_heros":{}}` |
| `scheduleInfo` | `AllRefreshCount.initData(e.scheduleInfo)` (285109) | objek `{}` aman |
| `curMainTask` | `setMianTask: Object.keys(e).length` (420394) | objek, `{}` aman → task kosong |

### 4.2 OPSIONAL (guard `if(e.x)` / `void 0!=`) — isi milik owner

`imprint`, `checkin`, `userGuild`, `userGuildPub`, `guildLevel`, `guildTreasureMatchRet`,
`dungeon`, `teamTraining`, `heroSkin`, `heroImageVersion`, `superImageVersion`,
`cellgameHaveSetHero`, `giftInfo{}`, `monthCard`, `recharge`, `timesInfo`,
`userDownloadReward`, `YouTuberRecruit`, `userYouTuberRecruit`, `timeMachine`,
`_arenaTeam`, `_arenaSuper`, `timeBonusInfo`, `onlineBulletin`, `karinStartTime`,
`karinEndTime`, `serverVersion`, `serverOpenDate`, `lastTeam`, `training`, `warInfo`,
`userWar`, `serverId`, `headEffect`, `userBallWar`, `ballWarState`, `ballBroadcast`,
`ballWarInfo`, `guildActivePoints`, `enableShowQQ`…`showQQUrl`, `hideHeroes`,
`channelSpecial{}`, `expedition`, `timeTrial`, `timeTrialNextOpenTime`, `retrieve`,
`battleMedal`, `shopNewHeroes`, `teamDungeon*`, `templeLess`, `myTeamServerSocketUrl`,
`questionnaires`, `resonance`, `fastTeam`, `forbiddenChat`, `littleGame`,
`globalWarBuff*`, `broadcastRecord`, `summonLog`, `clickSystem{}`, `guide`, `guildName`,
`vipLog`, `cardLog`, `dragonEquiped`, `newUser` (analytics).

- `equip`/`weapon`/`genki` (setEquip → `EquipInfoManager.readByData` 1265279) — SEMUA guarded.
- SIMPULAN: kerangka wajib 9 kunci; SISANYA konten dunia milik owner — satu blok
  satu fitur, diisi lewat FILE, tanpa menyentuh kode.

## 5. REGISTCHAT — kontrak penuh (offset 795252)

```js
req : {type:"user",action:"registChat",userId,version:"1.0"}   // tiap 3 dtk
ACK : n._success
  truthy → serverItem.chaturl=n._chatServerUrl, worldRoomId=n._worldRoomId,
           guildRoomId=n._guildRoomId, teamDungeonChatRoom=n._teamDungeonChatRoom,
           teamChatRoomId=n._teamChatRoom
           → clearInterval(chatInterval); clientStartChat(!1,record)
  falsy  → chatConnectCount++; >15 → clearInterval
```

- registChat LEWAT processHandler → LoadingPanel 600 ms + toast id10 10 dtk
  BERLAKU JUGA. Tanpa ACK = toast id10 berulang tiap 3 dtk → WAJIB dijawab.
- ACK `_success:false` = berhenti sendiri TANPA toast (ret 0, callback jalan).
- Lanjut chat: `{type:"chat",action:"login",userId,serverId,version}` ke `chaturl`.

## 6. NOTIFY — push channel (offset 788287)

```js
on "Notify": "SUCCESS"==t.ret → data (LZString) → JSON.parse
  o.action=="Kickout" → destroy main+chat + runScene("Login") + toast id8
  lainnya → ts.notifyData(o) + node.notify(o) (+ MailPanel/FriendMailInfo/activity)
```

- Tanpa push = client diam tenang. `Notify` = satu-satunya jalur server
  MENGARAHKAN client (kick, broadcast, mail, dsb).

## 7. SERVERTIME — SEMANTIK PERSIS (offset 892761)

```js
updateServerTime(t,n){ _ts=t; _offTime=60*(new Date).getTimezoneOffset()*1e3-n }
getServerLocalDate = new Date(_ts+_offTime)
```

- `serverTime` t = epoch ms server.
- `server0Time` n = `60*getTimezoneOffset(server)*1000` — konvensi getTimezoneOffset
  TERBALIK: UTC → `0`; UTC+8 → `-28800000`; UTC+7 → `-25200000`.
  (Uji: client Jakarta -420 → `_offTime=-25,2jt-n`; server UTC+8 n=-28,8jt →
  `_offTime=+3,6jt` → tampilan UTC+8. BENAR.)

## 8. BUKTI LIVE YANG SUDAH TEREKAM (arsip repo)

| Bukti | Isi |
|---|---|
| `game-verify-LIVE-20261126.txt` | server game asli kirim `42["verify","<uuid>"]`; jawaban `420["verify",<TEA b64 key "verification">]` |
| `getserverlist-ack-LIVE-20261126.txt` | ACK `43<id>[{"ret":0,"data":"{serverList:[...]}"}]` utuh 618 ribu char |
| `live-capture-login-20261125-174027.txt` | 5 action login socket verbatim + ACK-nya |
| plan §2.6 | `enterGame` loginToken kosong ke server asli → `431[{"ret":38}]` TANPA data |
| 2 Des 2026 | live 4 server hidup; loginchecknative asli "no sdk"; registerVisitor asli 30001 → saveUserData asli TIDAK bisa direkam (batas jujur) |

## 9. JAWABAN "RATUSAN HANDLER GIMANA CARA KERJANYA"

1. Permukaan protokol client TELAH DIEKSTRAK SEMUA dari main.min_777039fc.js:
   **main-server 495 action unik (61 type) + dungeon-server 7 + chat-server 5 +
   login-server 6 (terverifikasi live) = 513; 12 send-site dinamis main-server.**
   Peta lengkap + kunci ACK per action: `docs/MAIN-SERVER-ACTION-MAP.md`.
2. Dispatcher client (§1): action tanpa ACK = toast id10 setelah 10 dtk, TANPA
   crash, TANPA putus. Maka SEMUA file seed = `{}` (DIAM) — kecuali 2 yang
   memblokir boot:
   - `user/enterGame.json` — envelope + `dataFile:"data/userState.json"` (§3–§4)
   - `user/registChat.json` — `_success:false` (§5: berhenti retry TANPA toast)
3. Pola kerja = SATU mesin file-ACK generik untuk SEMUA 507 action (folder = type,
   file = action, PERSIS wire):
   - file ADA berisi `{}` → DIAM (seed default)
   - file ADA berisi JSON tanpa `ret` → `43<id>[{ret:0,data:"<stringify>"}]`
   - file ADA berisi JSON dengan `ret` → dikirim PERSIS (owner kontrol penuh)
   - `dataFile` → diisi stringi `data/userState.json` + serverTime/server0Time segar
   - file TIDAK ADA (incl. 12 site dinamis) → DIAM + log wire verbatim → owner
     tinggal buat file `<type>/<action>.json` baru — NOL baris kode, TANPA rebuild
4. **LOKASI CONFIG = SATU TEMPAT (disepakati owner): SEMUA di
   `android/data/com.db.local/server/` — TIDAK di assets APK.** Peta 508 seed =
   `MainServerSeeds.java`; ditulis SAAT BOOT oleh `MainServerConfig.ensure()`
   (file SUDAH ADA tidak pernah ditimpa; rusak = reseed + WARN — pola login-server).
5. Satu-satunya logika yang dikode: resolver envelope enterGame (dataFile +
   serverTime/server0Time §4/§7) + perbaikan rute action (bug tercatat:
   `eventRaw(ep.event)` mengirim `"handler.process"` bukan `action` dari
   paket) — **DIPERBAIKI + DIPASANG di v32** (readme Bagian 90): gameProcessAck
   mem-parse `(type,action)` dari teks paket → `dirFor(type)` →
   `eventRaw(dir,type,action)` → `resolveAck` (dataFile / ret PERSIS / wrap
   satu bentuk + serverTime segar). Logika gameplay TIDAK dikode — dunia
   hidup dari isi file.

## 10. LUBANG CAPTURE "0 EVENT" — DISPATCH ACK `43<id>` (Bagian 93, capture v6)

Fakta device v33..v37 (1.0.0): ACK enterGame ret 0 (687 B) SAMPAI ke game —
lalu rantai client gugur SENYAP: baris natural `跳转` tidak tercetak,
SaveUserEnterInfo tidak pernah dikirim, console game 0 event, TANPA SATU
baris penjelas. Arahan owner (persis): "log gak catat jelas artinya
kesalahan dalam penulisan kode. seharusnya log tidak seperti itu!! log itu
aktif dan menangkap jelas".

### 10.1 Akar lubang (socket.io-client 2.1.2, lib/socket.js)

Dispatch ACK lewat `Socket.prototype.onack(packet)` →
`this.acks[packet.id].apply(...)`. Bila callback TIDAK terdaftar di
`socket.acks` (id tidak cocok / socket ganti instans — misal sesi
reconnect), fungsi tidak ada → socket.io DIAM TOTAL: tidak throw, tidak
log, tidak ada satu baris pun. io trap lama (Manager.onpacket +
Socket.onevent — v36) hanya menangkap EXCEPTION — lubang ini tidak
tertutup. Inilah satu-satunya skenario "packet sampai, nol jejak" yang
cocok dengan semua fakta device.

### 10.2 CAPTURE v6 (ClientCapture.java) — 3 trap baru, semua rethrow apa adanya

| Trap | Baris log | Fakta yang ditutup |
|---|---|---|
| `Socket.onack` | `← onack 43<id> — callback terdaftar · dijalankan` ATAU `— CALLBACK TIDAK TERDAFTAR (ids aktif: …) — server jawab, callback client tidak pernah jalan` | dispatch ACK `43<id>` — dulu senyap total (akar "0 event") |
| `Socket.onconnect` | `← socket connect <uri> · transport <nama>` | siklus (re)connect kini terlihat |
| `Socket.ondisconnect` | `← socket disconnect <uri> — <reason> (auto-reconnect ≤10 — kontrak connectWithSocket)` | alasan putus + loop reconnect |

Rantai ACK kini lengkap per mata rantai (id terlihat dua sisi):
1. client `→ user/enterGame · N B` (jembatan sendToServer — v4)
2. server `42<id> terima` / `ACK 43<id> — <type>/<action> → dikirim: WS` (SocketIoHandler — sudah ada)
3. client `← onack 43<id> — callback terdaftar · dijalankan` (BARU v6) atau `— CALLBACK TIDAK TERDAFTAR (ids aktif: …)` (BARU v6)
4. client `← ACK user/enterGame ret=0 · data N char` (jembatan sendToServer — v4)
5. `💥 ACK callback user/enterGame — <pesan> + stack` bila callback throw (v4)

### 10.3 WATCHER 🎯 pasca-ACK (SocketIoHandler.java) — 3 → 5 fakta

Ditembakkan 6 s setelah ACK enterGame bila SaveUserEnterInfo belum
terlihat (kondisi selesai = diam, perilaku v36 dipertahankan). Lima baris
— fakta server sendiri + KUTIPAN baris natural main.min.js yang HILANG
(sumbernya ditulis, bukan karangan):
1. `baris main.min.js "跳转" (Logger.serverDebugLog sebelum runScene OverScene) — tidak tercetak`
2. `SaveUserEnterInfo ke login — tidak pernah terkirim (kontrak main.min §3.2: wajib setelah ACK ret 0)`
3. `request client sejak ACK: N` — 0 = registChat tiap 3 dtk tidak pernah muncul → rantai client mati SEBELUM chatInterval (+ action baru bila ada)
4. `console game: +N event sejak ACK` — 0 = console game tidak mengalir
5. `WS sesi game: masih terbuka / ditutup · frame terakhir client N s lalu · total frame masuk/keluar N/N`

### 10.4 Kebenaran log bahasa (per komplain owner)

String Mandarin di stream (`网络已连接，等待验证`, `跳转`, `重连`) =
Logger.showInfoLog/serverDebugLog main.min_777039fc.js PERSIS — mengalir
sejak Log_Clean=false (inject serve-time; file APK tidak diubah). Bukan
log tambahan. Baris meta server yang mengutip baris game kini MENYEBUT
sumbernya ("baris main.min.js …") supaya tidak terbaca sebagai log karangan.

### 10.5 Uji desktop (sandbox, kelas hasil kompilasi fresh)

- javac 21.0.13: 45 kelas, nol error.
- harness client.mjs: 16/16 PASS (BASE/WS 9528→5052 peta port baru;
  ekspektasi registChat diperbarui ke kamus §5 era Bagian 37:
  `_success:true` + `_chatServerUrl` 127.0.0.1:5053 — pemicu
  clientStartChat).
- verify_capture_v38.js (BARU, Chromium nyata): 12/12 PASS — status io
  trap 5 hook; onack terdaftar (baris + callback TETAP dijalankan =
  perilaku tidak berubah); onack tanpa callback (fakta yang dulu senyap);
  onconnect/ondisconnect; exception di dalam callback ACK = 💥 + stack +
  RETHROW 1:1; rantai send→ACK→onack berurutan seq; regresi console
  self-test + jembatan game.
- run_smoke.py: 78 cek pertama 0 FAIL (3 ekspektasi dashboard stale
  v19→v37 diperbarui; stderr server kini tertangkap /tmp). Bagian
  setelahnya = kontrak 9528 (CDN lama) era v33 — digantikan
  verify_peta37.py; tidak dijalankan lagi.
- verify_peta37.py bagian 1-5 PASS di harness (bind 8 port, chain 5050,
  login ACK 5051, registChat 5052→5053, chat/dungeon open). Bagian 6+
  membutuhkan setting_BS_Android.bin dari assets APK (jalur sesi build
  /tmp/v37/merged) — normalisasi bin TIDAK disentuh di Bagian 93.
