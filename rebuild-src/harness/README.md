# Harness v31 — uji kontrak fase gameserver di desktop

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
javac -encoding UTF-8 -source 8 -target 8 -d /tmp/v31/classes \
      javasrc stubs harness  (HarnessMain)
java -cp /tmp/v31/harness:/tmp/v31/classes HarnessMain /tmp/v31/root /tmp/v31/docroot &
bun harness/client.mjs     # 8/8 PASS
```

Yang diuji (8 cek):
1. login ACK GetServerList (routing by event → gerbang login-server/)
2. login ACK SaveHistory
3. login upgrade '5' selesai (dulu macet — poll 0 B membunuh client)
4. game upgrade '5' selesai
5. challenge verify 42["verify",<uuid>] diterima (+200 ms setelah '5')
6. jawaban XXTEA JS diterima decrypt Java → ACK {"ret":0} (lintas bahasa)
7. enterGame seed {} = NO ACK (batas jujur fase gameServer)
8. poll release = "1:6" <5 s (bukan 0 B)
