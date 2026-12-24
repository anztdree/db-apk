#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""readme_r56.py — tambah poin-39 (ronde-56) + section 7.64 di README.md."""
import io

F = '/home/z/my-project/README.md'
src = io.open(F, encoding='utf-8').read()

POIN39 = """39. **Status ronde-56 (24 Des, ke-40x)**: **"nah looo suruh bikin sdk yg bener malah banyak ngauwrnya.."** + **"itu lagi : chmod 644 atau salin ulang: /storage/... data:null}"** + **"di bawah tabel ngapain masih ada teks seperti ini lagi terulang !!"** — dari log HP 21:23: (A) req decoded r55 **TERBUKTI JALAN DI HP** (init/getNotice/registerVisitor/getUserInfo = `req:{"sv":"v2","sign":"…","data":{…JSON klien…}}` — bukan blob %0A lagi); (B) **AKAR EACCES KETEMU**: file salinan manual di HP bukan milik app — open = EACCES **dan** chmod = EPERM (r55 hanya chmod → gagal); overwrite file lama tetap terbaca (bukti: index.js r55 jalan di HP) → r56 router **MEMASANG ULANG filenya**: tangkap EACCES → chmod 0644 → bila EPERM → hapus file asing (unlink via izin tulis folder milik app) → tulis ulang dari **sumber terverifikasi yang dibawa router** (REGISTERUSER_SRC = byte-identik dengan file endpoint hasil test r53 — terverifikasi test 56.02) → chmod 0644 → require ulang → log `🛠️ registerUser.js dipasang ulang oleh server SUCCESS!!! · file dibuat baru milik app mode 0644` — **bukan stub: file di disk tetap satu-satunya implementasi**, endpoint tetap 1 panggilan = 1 file; (C) **TEKS TERULANG DI BAWAH TABEL DIHAPUS**: pesan gagal r55 membawa ekor `— betulkan: chmod 644 … atau salin ulang` yang dirender `.ktail` DI BAWAH tabel k:v (terverifikasi DOM) → pesan gagal kini TANPA ekor (semua token jadi baris k:v — DOM: tail-gagal=0 · rows=6) + panel menolak ekor yang isinya persis sudah ada di tabel; (D) kontrak registerUser tetap tidak diubah. UJI test_r42.js **105 PASS · 0 FAIL** — +4 asersi r56 (56.01 installer, 56.02 sumber terembed byte-identik dengan file disk, 56.03 dedup ekor panel, 56.04 pesan gagal tanpa "betulkan: chmod 644") — asersi r55 dipulihkan setelah recycle sandbox menghapus folder scripts (dipulihkan dari git 078d346 + 31 file kurasi REBULD disalin ke env + node_modules reinstall). FILE r56: 2 — sdk-server/index.js (installer + pesan bersih) + sistem/debug/panel.html (dedup ekor). Salinan owner 115 file dibangun ulang. README: poin-39, 7.64. VERSION tetap v4.9.4-20261221."""

SEC64 = """### 7.64 RONDE-56 — INSTALLER ENDPOINT (FILE SALINAN TIDAK MILIK APP) + TANPA TEKS TERULANG DI BAWAH TABEL (24 Des)

Log HP membuktikan decode req r55 bekerja; sisa masalah = file endpoint yang di-copy manual ke HP bukan milik app: tidak terbaca (EACCES) dan tidak bisa di-chmod (EPERM), sehingga r55 pun gagal. Router kini memasang ulang file endpoint dari sumber terverifikasi yang dibawanya (byte-identik dengan file hasil test), menulisnya sebagai file milik app mode 0644, lalu memuatnya — file di disk tetap satu-satunya implementasi, jadi bukan stub dan tidak melanggar 1 panggilan = 1 file. Teks instruksi yang terulang di bawah tabel panel hilang: pesan gagal kini tanpa ekor (semua token masuk tabel k:v) dan panel menolak ekor yang duplikat isi tabel. Uji 105 PASS · 0 FAIL.

"""

if '39. **Status ronde-56' not in src:
    for line in src.split('\n'):
        if line.startswith('38. **Status ronde-55'):
            src = src.replace(line, line + '\n' + POIN39, 1)
            break

if '### 7.64 RONDE-56' not in src:
    src = src.replace('### 7.63 RONDE-55', SEC64 + '### 7.63 RONDE-55', 1)

io.open(F, 'w', encoding='utf-8').write(src)
print('README diperbarui: poin-39 + 7.64')
