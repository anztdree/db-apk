# DEDUP server/bs — FILE DUPLIKAT

## Akar masalah

`server_root/bs` = cermin CDN. CDN lama mengumpulkan SEMUA versi file
js bernama `<nama>_<hash>.js` — tiap update game menambah varian baru
TANPA menghapus varian lama. Ekstraksi boot menyalin SEMUA (2759 file) —
termasuk varian mati. Yang JALAN hanya yang dirujuk `manifest.json`
(7 js initial + 8 js game, termasuk `js/main.min_777039fc.js` — bukan
`main.min_243021c9.js` yang lama).

## Yang aman dihapus (9 file — 4.0 MB)

Aturan: kelompok `(folder, nama-dasar, ekstensi)` sama, TEPAT SATU
anggota dirujuk `manifest.json` — saudara lainnya = versi mati:

- `js/main.min_243021c9.js` (3.5 MB) — digantikan `main.min_777039fc.js`
- `js/blockmessage.min_2765670c.js` · `js/egret.min_c0995c8d.js` ·
  `js/egret.web.min_8b24518b.js` · `js/eui.min_6ad06931.js` ·
  `js/game.min_37dfd018.js` · `js/lz-string.min_29cb8e16.js` ·
  `js/md5.min_e712757.js` · `js/socket.io.min_2e0501e.js`

`DELETE-LIST.txt` = daftar persis. `dedup.sh` = PINDAH ke `.trash-bs/`
(bukan rm) — jalankan via adb:

```
adb push dedup.sh /data/local/tmp/dedup.sh
adb shell sh /data/local/tmp/dedup.sh
```

Periksa game tetap jalan; kalau bersih berhari-hari, kosongkan
`Android/data/com.db.local/.trash-bs/`. Catatan: install fresh akan
ekstraksi ulang semua varian (ekstraksi di dex) — jalankan dedup.sh lagi.

## Yang TIDAK dihapus otomatis (1117 file — dilaporkan)

`LAPORAN-UNREFERENCED.txt` — tidak dirujuk `manifest.json`/`default.res.json`,
tapi konsumen dinamis mungkin ada:

| folder | file | ukuran | dugaan |
|---|---|---|---|
| resource/json | 249 | 17.6 MB | data statis dimuat runtime (study: SUDAH LENGKAP — jangan hapus sembarangan) |
| resource/assets | 859 | 13.1 MB | versi lama — mungkin dinamis |
| resource/language | 8 | 1.4 MB | ganti bahasa (default.res-en.json ikut dijaga) |

Keputusan hapus per folder = milik owner, satu blok satu uji.
Sumber analisis: `tools/dedup_bs.py` (LFS Range, tanpa unduh penuh) —
bukti `verify-artifacts/dedup_bs_1.0.0.txt`.
