#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""readme_r53.py — tambah poin-36 (ronde-53) + section 7.61 di README.md."""
import io

F = '/home/z/my-project/README.md'
src = io.open(F, encoding='utf-8').read()

POIN36 = """36. **Status ronde-53 (24 Des, ke-37x)**: **"enterGame yg di kerjakan semua tidak di verifikasi. noh bagian sdk dan beberapa di login-server masih mentah!!"** + **"Karena enterGame itu panjang.. Cap /console 200.000 → 2.000.000 karakter ini ngapain di batasin pula!!! sudah di bilang jangan di potong. ada show hide khusus enterGame!! karena data sangat panjang!!!"** + **"untuk tombol copy yaa hanya layar yg saya klik aktif misal saya klik login-server yaa yg di copy itu"** + **"sekalian juga SDK di perbaiki!! registrasi error check network!!"** — EMPAT PERBAIKAN: (1) AKAR REGISTRASI KETEMU: endpoint `/v1/user/registerUser` TIDAK PERNAH ADA — fallback router menjawab `data:{}` kosong, parser SDK Java gagal, klien menampilkan error check network; endpoint BARU sdk-server/v1/user/registerUser.js dibuat dengan kontrak registerVisitor yang terverifikasi di disk ({result:true, data:"<JSON string>"} berisi authToken + userData{uid, username, displayUid, token, isGuest, openType, isNewUser, isTrash}, nilai dari config.json → answer.user); (2) SDK + LOGIN-SERVER TIDAK MENTAH LAGI: router sdk kini mencatat payload klien (`req:{...}` compact) + jawaban server UTUH (`data:{"result":true,...}`) di tiap baris http — req dan data di-stash (req.__sdkReq / res.__body) saat handler jalan; login-server SUCCESS tanpa data kini tetap menulis `data:{}` (baris tipis hilang); TERVERIFIKASI DOM: entri registerUser = 7 baris (200, ms, SUCCESS, req:{uid,channel}, data penuh s.d. authToken/userData); (3) CAP /console DIHAPUS TOTAL (owner: "ngapain di batasin pula!!!" + "jangan di potong"): allLines dan penggabung baris kedua `return out.length > max ? out.slice(-max) : out` → `return out` — NOL batasan karakter di jalur /console + muat panel n=200000 (di atas ceiling memlog 20000 entri); show/hide KHUSUS enterGame: baris data respons (563 baris path utuh) dibungkus `.dtoggle` + `.dwrap` — TAMPIL penuh secara default, satu klik sembunyikan, satu klik tampilkan lagi (label jelas: "▾ DATA RESPONS SERVER · 563 baris — klik untuk sembunyikan"); TERVERIFIKASI DOM: toggle sembunyi=true → tampil kembali=true ×563 baris; (4) TOMBOL COPY = HANYA YANG AKTIF: Copy kini menyalin HANYA entri yang tampil di layar — chip login-server aktif → hanya login-server; ERROR → hanya error (SRC = ALL.filter(visible), toast menyebut jumlah + filter aktif). SERVER MIRROR PENUH: seluruh 618 file server (handler + endpoint sdk + config + main.min) kini ada di REBULD-apk/server dan di salinan owner download/upload-REBULD-server — file endpoint tidak akan hilang lagi saat replace manual. UJI test_r42.js **92 PASS · 0 FAIL** — +9 asersi (52.06b cap DIHAPUS, 53.01 registerUser.js ADA + kontrak, 53.02 sdk log req+data, 53.03 login data:{}, 53.04 dtoggle + copy filter, 53.05 muat n=200000, 53.06-53.07 baris registerUser UTUH di log) + traffic baru POST /v1/user/registerUser. Kunci cache ?v=R53. FILE r53: 5 — sdk-server/v1/user/registerUser.js (BARU) + sdk-server/index.js (req+data masuk log) + login-server/index.js (data:{}) + sistem/debug/index.js (cap dihapus + cache) + sistem/debug/panel.html (dtoggle/dwrap + copy filter + n=200000) + README + mirror server penuh. Salinan owner 618 file di download/upload-REBULD-server. README: poin-36, 7.61. VERSION tetap v4.9.4-20261221."""

SEC61 = """### 7.61 RONDE-53 — ENDPOINT REGISTERUSER (AKAR "CHECK NETWORK"), SDK/LOGIN TIDAK MENTAH LAGI, CAP DIHAPUS, SHOW/HIDE ENTERGAME, COPY IKUT FILTER AKTIF (24 Des)

Akar error registrasi: URL `/v1/user/registerUser` yang dipanggil SDK Java tidak memiliki file endpoint — router menjawab `data:{}` kosong dan parser SDK gagal sampai klien menampilkan "check network". Endpoint baru mengikuti kontrak registerVisitor yang terverifikasi di disk. Router sdk sekarang mencatat payload klien dan jawaban server utuh di log, login-server menulis `data:{}` untuk jawaban tanpa data, cap karakter /console dihapus sepenuhnya (dua fungsi penggabung baris kini `return out` tanpa slice), data respons enterGame (563 baris path utuh) dapat show/hide khusus yang tampil penuh secara default, dan tombol Copy menyalin hanya entri yang sedang aktif ditampilkan oleh filter. Seluruh 618 file server dimirror ke repo dan salinan owner agar file endpoint tidak pernah hilang lagi saat replace manual. Uji 92 PASS · 0 FAIL; kunci cache `?v=R53`.

"""

if '36. **Status ronde-53' not in src:
    for line in src.split('\n'):
        if line.startswith('35. **Status ronde-52'):
            src = src.replace(line, line + '\n' + POIN36, 1)
            break

if '### 7.61 RONDE-53' not in src:
    src = src.replace('### 7.60 RONDE-52', SEC61 + '### 7.60 RONDE-52', 1)

io.open(F, 'w', encoding='utf-8').write(src)
print('README diperbarui: poin-36 + 7.61')
