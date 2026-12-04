# RELEASE 1.0.0 — BUILD FINAL

Keputusan owner: ini build terakhir, tidak ada rebuild lagi —
versi berhenti di **1.0.0**.

> CATATAN ROTASI BLOB (4 Des 2026 — readme ## 95): dengan oke owner
> ("kalau sudah paham rebuild.. baik apk atau logger mohon jangan pakai
> versi . kita butuh nuansa Natural") APK 1.0.0 DI-REBUILD dengan pola
> REBUILD-PATTERN penuh — NAMA file, versionName, dan versionCode TETAP
> SAMA; blob LFS dirotasi:
> - Ukuran : 202.749.144 B (sebelumnya 202.740.952 B)
> - sha256 : `7b2f29648ee725ca0c6cc63b41d3e581a3ff94010ebf75a0c65184fb38508f86`
>   (sebelumnya `7542869f…`)
> - Isi dex : TANPA label versi (span `id=ver` dihapus; banner/BOOT/crash
>   cukup MOD-LOCALSERVER) + error internal TIDAK senyap
>   (LoggerCore.internalError) + capture v6 + userState 47 kunci + monitor
>   7 panel natural; kontrak marker diperbarui (3 kontrak stale era
>   v36/v37 diperbaiki ke teks capture v6). Suite uji hijau penuh
>   302/302 (readme ## 95.5).

## Artefak

- File : `release-mod/db-local(MOD-LOCALSERVER-1.0.0).apk`
- Asal : build v37 (blob LFS sama, hanya diganti nama — oid LFS tidak berubah)
- Ukuran : 202.740.952 B
- sha256 : `7542869ff5fd3f8d7f63dc648864cc694303b9c3d203b3cf9eefe85ff8426714`
- Tanda tangan : v1 + v2 + v3 verified — keystore `dblocalmod` SAMA
  (CN=DB Local Mod, exp 2056) → install-over v36 aman
- Base : APK v36 signed (sha `de97e3dd…`, dari LFS) — beda HANYA
  `classes2.dex` (ganti) + 3 entri BARU `assets/server_root/monitor/`
  (`index.html` 2.379 B, `monitor.css` 6.078 B, `monitor.js` 14.727 B);
  `classes.dex` airplane v19 byte-identik; `QHinfo` = 127.0.0.1:9530 utuh.

## Isi rilis

- Peta port final (kamus main.min.js, terverifikasi biner — Bagian 37):
  - `4000` LOGGER dashboard (fallback `4001`)
  - `9527` CONFIG-BIN
  - `5050` CONFIG-SERVER (config bin url + update)
  - `5051` LOGIN-SERVER (`loginPort` DAN `loginWebPort` = 5051)
  - `5052` MAIN-SERVER (`serverItem.url`)
  - `5053` CHAT-SERVER (`serverItem.chaturl` = registChat `_chatServerUrl`)
  - `5054` DUNGEON-SERVER (`serverItem.dungeonurl` / `myTeamServerSocketUrl`)
  - `9530` SDK-SERVER
- Monitor site 3 file DISK-FIRST: `Android/data/com.db.local/server/monitor/`
  (ekstraksi otomatis dari APK; fallback embedded bila folder hilang).
- Capture v5 (console wrap + self-test, io trap Manager.onpacket/Socket.onevent
  dengan stack, rethrow 1:1) + jembatan game + watcher pasca-ACK enterGame.
- Normalisasi edit-live android/data (config bin XOR `DragonBall`:
  url/update/loginPort/loginWebPort + serversetting loginserver saat boot;
  URL non-127.0.0.1 dihormati).

## Versi

- Penamaan rilis: **1.0.0** (FINAL — tidak ada rebuild lagi).
- Marker internal di dex tetap `v37` (4 titik) — sengaja TIDAK diubah
  karena tidak ada rebuild; tidak ada dua arti: `v37` = `1.0.0`.

## Uji

- Smoke desktop `verify_peta37.py` : 35/35 PASS (bukti
  `verify-artifacts/build_v37_20261203.txt`).
- E2E browser : banner 8 server kamus main.min.js, panel KAWAT
  loginPort=5051 loginWebPort=5051, PORT HIDUP 8 port, stream HH:MM tanpa
  detik, 0 console error, 390px no-overflow.
- **Sisa langkah: UJI DEVICE OWNER** — install APK, login, masuk game.
