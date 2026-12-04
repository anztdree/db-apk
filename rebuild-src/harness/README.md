# Harness v32 — uji mesin file-ACK game penuh di desktop

Dua bagian:
- `HarnessMain.java` — boot ServerCore lengkap di JVM desktop (pola SmokeMain:
  LoggerCore.serverRootPath + DiskWriter.init + LoginServerConfig.ensure() +
  MainServerConfig.ensure() + ServerCore.start).
- `client.mjs` — client tiruan **engine.io-client 3.2.1 semantik
  baris-per-baris** (sumber asli dibaca dari unpkg; bukan tebakan):
  polling long-poll, WS probe 2probe/3probe, pause-gating '5', parser payload
  persis engine.io-parser 2.1 (payload kosong = parser error — inilah akar
  '5' tidak pernah terkirim di v30), socket.io emit/ack, event "verify",
  XXTEA encrypt port Python yang DITERIMA server asli (kontrak live).

Jalankan:
```
javac -encoding UTF-8 -source 8 -target 8 -d /tmp/v32/classes \
      javasrc stubs harness  (HarnessMain)
java -cp /tmp/v32/harness:/tmp/v32/classes HarnessMain /tmp/v32/root /tmp/v32/docroot &
bun harness/client.mjs /tmp/v32/root    # 17/17 PASS
```

Yang diuji (17 cek):
1. login ACK GetServerList (routing by event → gerbang login-server/)
2. login ACK SaveHistory
3. login upgrade '5' selesai (dulu macet — poll 0 B membunuh client)
4. game upgrade '5' selesai
5. challenge verify 42["verify",<uuid>] diterima (+200 ms setelah '5')
6. jawaban XXTEA JS diterima decrypt Java → ACK {"ret":0} (lintas bahasa)
7. enterGame ACK DITERIMA — envelope dataFile di-resolve (bug eventRaw(ep.event)
   tercatat STUDY §9.5 diperbaiki di v32)
8. envelope enterGame ret = number 0 PERSIS (0===e.ret — fakta §1.1)
9. data = stringi userState — 9 kunci WAJIB saveUserData ada (§4.1)
10. serverTime segar (number >1e12) + server0Time 0 di ENVELOPE (fakta §1.3)
11. dataFile TIDAK bocor ke client (sudah jadi data)
12. registChat ACK ret 0 + data {"_success":false} — berhenti sendiri TANPA
    toast (§5 — wrap generik isi file tanpa ret)
13. rute DUNGEON type=teamDungeonTeam → folder dungeon-server/ (file ditulis
    owner-style → dibaca ulang per event)
14. action tanpa file = NO ACK (toast id10 setelah 10 dtk — TANPA crash §1.5)
15. chat/login.json seed {} = DIAM (aturan file kosong)
16. idle poll release = "1:6" <5 s (bukan 0 B)
17. (dari sesi 1) upgrade login tak macet — antre polling dimigrasi ke WS
