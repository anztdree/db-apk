#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""readme_r52.py — tambah poin-35 (ronde-52) + section 7.60 di README.md."""
import io

F = '/home/z/my-project/README.md'
src = io.open(F, encoding='utf-8').read()

POIN35 = """35. **Status ronde-52 (24 Des, ke-36x)**: **"ITU ENTERGAME MASIH TERPOTONG!!! JANGAN ADA YG DI POTONG!!"** + **"DATA HARUS JELAS!! HARUS NATURAL!! AGAR TAU APA YG SEDANG ERROR APA YG SEDANG BUG!! KITA INI SEDANG REVERSE ENGINEERING MBOK YA JANGAN TERLALU GOBLOO LAH!! SERVER MENGIRIM APA KE KITA ITU PENTING!!"** + **"(tabel data GetServerList) LIST - OBJECT 12!! PERJELAS!! BISA DI BACA APA KAYA GITU"** — DUA PERBAIKAN: (1) ISI PENUH RESPON SERVER enterGame MASUK LOG (screenshot owner ?v=R51 membuktikan tabel 14 baris utuh s.d. __ver:28 — yang "terpotong" itu ISI-nya: respons 12-14KB dari server hanya tampil sebagai ringkasan `data:79/79 · 13.9KB`): baris ketiga baru `data:{...JSON UTUH...}` ditambahkan ke entlog enterGame — semua field jawaban server (user, heros, curMainTask, items, hangup, teamServerHttpUrl, dst. s.d. 80 field) kini ada di log; (2) LABEL META DIHAPUS — pohon `(objek · 4)`/`(list · 1)`/`[0]` ganti BARIS PATH UTUH: jsonTree → jsonRows, satu baris = satu fakta `data.serverList[0].url = http://127.0.0.1:9002`, `data.errorCode = 0` — TANPA label sampah, TANPA baris [i] kosong, semua isi tampil penuh; TERVERIFIKASI DOM: entri enterGame = 577 baris k:v (s.d. data.myTeamServerSocketUrl=http://127.0.0.1:9004), GetServerList = data.errorCode + data.serverList[0].url, nol JSON mentah; cap /console 200000 → 2000000 karakter (log enterGame kini ~15KB/baris tidak boleh membuang entri lama); kunci cache ?v=R51 → ?v=R52. UJI test_r42.js **83 PASS · 0 FAIL** — test DITULIS ULANG dari dump log asli env r52 (recycle sandbox ke-3 menghapus scripts/; env 624 file + test + traffic dipulihkan dari git 7497115, kode r52 di-overlay): EXP 42.01-42.39 dari baris log ASLI + guard 49.01/49.03 nol ekor + 50.01-50.02 payload + 51.01-51.03 panel + BARU 52.01-52.07 (data JSON penuh di log, jsonRows path utuh, tanpa label meta, tanpa jsonTree lama, cap 2M, cache R52). VISUAL ?v=R52: enterGame 577 baris data penuh rapi, GetServerList path utuh, desktop tanpa overflow; CSS pengaman overflow-wrap utk kunci path panjang di HP. FILE r52: 3 — main-server/user/enterGame.js (L3 data JSON utuh + kontrak/size rename) + sistem/debug/panel.html (jsonRows path utuh + CSS ksub + overflow-wrap) + sistem/debug/index.js (cap 2M + cache R52) + README — replace manual + restart (URL buka otomatis ke ?v=R52). Salinan owner 9 file di download/upload-REBULD-server (lokal, di luar repo). README: poin-35, 7.60. VERSION tetap v4.9.4-20261221."""

SEC60 = """### 7.60 RONDE-52 — ISI RESPON SERVER enterGame MASUK LOG UTUH, LABEL META DIGANTI PATH UTUH (24 Des)

**Dasar**: screenshot owner (?v=R51) membuktikan tabel enterGame 14 baris utuh s.d. `__ver:28` — jadi yang dimaksud "masih terpotong" bukan baris tabel, melainkan ISI respons server: log hanya menampilkan ringkasan `data:79/79 · 13.9KB`, padahal server mengirim ~12-14KB data game (80 field). Untuk reverse engineering, apa yang server kirim adalah fakta utama — kini baris ketiga `data:{JSON utuh}` masuk entlog enterGame, dan panel merender seluruh isinya sebagai baris path utuh (`data.serverList[0].url`, `data.curMainTask.6001._targetCount`) tanpa label meta `(objek · n)`/`(list · n)`/`[0]` yang sebelumnya justru bikin tidak terbaca.

Test dipulihkan dari recycle sandbox ketiga: env 624 file + traffic + test diambil dari git 7497115, kode r52 di-overlay, test ditulis ulang dengan EXP dari dump log asli (83 PASS · 0 FAIL). Cap karakter /console dinaikkan 200000 → 2000000 agar entri enterGame berukuran besar tidak pernah membuang entri lain. Kunci cache `?v=R52`.

"""

if '35. **Status ronde-52' not in src:
    for line in src.split('\n'):
        if line.startswith('34. **Status ronde-51'):
            src = src.replace(line, line + '\n' + POIN35, 1)
            break

if '### 7.60 RONDE-52' not in src:
    src = src.replace('### 7.58 RONDE-51', SEC60 + '### 7.58 RONDE-51', 1)

io.open(F, 'w', encoding='utf-8').write(src)
print('README diperbarui: poin-35 + 7.60')
