# TUTORIAL TERMUX — DOWNLOADER RESOURCE (default.res.json + default.res-en.json)

> Alat: `tools/download_res.py` — ambil SEMUA file yang terdaftar di manifest
> resource game (CN + EN) langsung dari server original, simpan **sesuai struktur
> foldernya**: `bs/resource/assets/image/...` — tinggal pindah ke game, NOL
> atur-atur manual.

---

## 0. YANG PERLU KAMU TAHUN DULU (fakta sudah diuji)

| Fakta | Nilai |
|---|---|
| Server original (HIDUP, dicek) | `http://dragon.sjmobilegame.com:82/lzceshi/` |
| Manifest CN | `resource/default.res.json` — 13.274 resources |
| Manifest EN | `resource/default.res-en.json` — 13.120 resources |
| TOTAL unik yang di-download | **15.388 file** (png 11.689 · json 3.067 · jpg 462 · fnt 117 · mp3 53) |
| Struktur hasil | `<folder-hasil>/bs/resource/...` — PERSIS struktur server game |
| Resume | Otomatis — jalankan perintah yang sama lagi, file yang sudah ada di-SKIP |
| Ukuran total | Ratusan MB → siapkan ruang kosong minimal 1 GB |
| Waktu | ± 20–60 menit (tergantung internet) |

Hasil uji nyata (tes 300 file pertama): **187 OK · 98 MISS (404) · 0 FAIL**.
Yang 404 semuanya path `assets/image/en/...` = varian EN yang memang tidak
disediakan server original (game memakai varian CN-nya) — itu NORMAL, bukan
kegagalan download. Daftar lengkapnya ada di `missing.txt`.

---

## 1. SEKALI SAJA — PERSIAPAN TERMUX

Buka **Termux** (versi F-Droid), ketik satu per satu:

```bash
# 1) Izin akses penyimpanan → muncul popup → pilih IZINKAN
termux-setup-storage

# 2) Pasang Python + Git
pkg update -y && pkg install python git -y

# 3) Ambil script dari GitHub
git clone https://github.com/anztdree/db-apk.git

# 4) Masuk ke folder script
cd db-apk/tools
```

Selesai. Python yang dipakai hanya bawaan (stdlib) — NOL `pip install`.

---

## 2. SETIAP MAU DOWNLOAD — UPDATE DULU

```bash
cd ~/db-apk && git pull
cd tools
```

(Wajib supaya script-nya selalu versi terbaru.)

---

## 3. MATIKAN TIDUR TERMUX (biar download panjang tidak berhenti)

```bash
termux-wake-lock
```

(Jangan tutup app Termux-nya saat download berjalan.)

---

## 4. UJI COBA KECIL DULU — 10 FILE (bukti jalan)

```bash
python3 download_res.py --from-server --limit 10 --out /sdcard/Download/db-res
```

Hasil yang benar kira-kira begini:

```
[..] manifest TERBARU diambil dari server: http://dragon.sjmobilegame.com:82/lzceshi/
[..] manifest termuat: resource/default.res-en.json (13120 resources) · resource/default.res.json (13274 resources)
[..] mulai download 10 file · 8 thread ...
[..] OK      1/10   2.1 KB  assets/image/...
[..] LAPORAN DOWNLOADER RESOURCE ...
```

Kalau sudah muncul `LAPORAN ... OK (terunduh)`: N file → server hidup, script
jalan. Lanjut langkah 5.

Kalau malah `TIDAK BISA ambil manifest dari server` → internet mati / server
pindah → lihat bagian 8.

---

## 5. DOWNLOAD PENUH — SEMUA 15.388 FILE

```bash
python3 download_res.py --from-server --out /sdcard/Download/db-res
```

Yang terjadi:

- Folder terbentuk **otomatis sesuai foldernya** di
  `Download/db-res/bs/resource/assets/image/...` — persis seperti di server.
- Tiap file cetak satu baris status:
  - `OK`   = berhasil di-download
  - `SKIP` = file sudah ada (resume — tidak di-download ulang)
  - `MISS` = 404, file memang tidak ada di server original (normal, lihat bagian 7)
  - `FAIL` = gagal jaringan (jalankan lagi perintah yang sama untuk retry)
- **Kena putus / termux mati / internet drop?** Jalankan PERINTAH YANG SAMA
  lagi — otomatis lanjut dari posisi terakhir (yang sudah ada di-SKIP).
- Mau mulai dari nol? Hapus folder `db-res` di Download, atau tambah `--force`
  di belakang perintah (download ulang SEMUA).

Di akhir muncul LAPORAN + laporan tertulis di:

| File | Isi |
|---|---|
| `Download/db-res/report.txt` | ringkasan lengkap |
| `Download/db-res/downloaded.txt` | daftar yang sukses |
| `Download/db-res/missing.txt` | daftar 404 (tidak ada di server) |
| `Download/db-res/failed.txt` | daftar gagal jaringan |
| `Download/db-res/download.log` | log mentah per file |

---

## 6. PINDAHKAN HASILNYA KE GAME

Hasil download berupa **satu folder `bs`** di `Download/db-res/bs`. Ini
struktur yang SAMA dengan server game — tinggal digabung:

1. Buka **file manager** yang biasa kamu pakai untuk menimpa file monitor
   (yang bisa masuk `Android/data`).
2. Masuk `Download/db-res/` → ada folder **`bs`**.
3. **PINDAHKAN** folder `bs` ke `Android/data/com.db.local/server/`
   → jadi `Android/data/com.db.local/server/bs/`.
4. Kalau muncul pilihan **"Gabungkan / Merge"** → pilih itu. Kalau ditanya
   menimpa file → **timpa saja** (manifest server lebih baru: 13.274 vs 7.844
   di APK, dan semua file yang dia rujuk sudah lengkap ter-download).
   JANGAN pilih "keep both" (nanti jadi `bs (1)` — salah tempat).
5. Struktur akhir yang benar:
   `Android/data/com.db.local/server/bs/resource/assets/image/...`
6. **Start ulang app game** → resource yang tadinya 404 sekarang dilayani
   lokal. Cek di monitor `127.0.0.1:4000` — `ERROR system.http 404` turun.

> Catatan: tidak harus pindah semua sekaligus. Boleh pindah per sub-folder
> (`bs/resource/assets/...`) kalau ruang terbatas — script resume jalan lagi
> kapan pun kamu mau menambah sisanya.

---

## 7. KENAPA ADA MISS (404)? — NORMAL

Server original tidak menyediakan SEMUA varian EN. Dari tes nyata, yang 404
semuanya di bawah `assets/image/en/...` (contoh: animasi skin EN
`zhandoupiaozi...`, `hero_skinDebris_*` EN, ikon EN tertentu) — game sendiri
yang memakai varian CN-nya. File-file ini TIDAK BISA di-download dari mana pun
karena memang tidak pernah ada di server. Biarkan — bukan bug script.

---

## 8. KALAU SERVER UTAMA MATI / GANTI

Script otomatis mencoba 3 base (satu-satu): `dragon.sjmobilegame.com:82/lzceshi/`
→ `configus.sjmobilegame.com/bs/` → `configus-...myqcloud.com/bs/`. Kalau ketiganya
mati dan muncul `TIDAK BISA ambil manifest dari server`:

```bash
# paksa pakai base lain (contoh):
python3 download_res.py --from-server --base https://configus-1257066086.cos.na-siliconvalley.myqcloud.com/bs/ --out /sdcard/Download/db-res
```

---

## 9. DAFTAR OPSI LENGKAP

| Opsi | Arti |
|---|---|
| `--from-server` | **wajib** — manifest TERBARU diambil langsung dari server live (13.274 entry, lebih baru dari manifest APK 7.844) |
| `--out DIR` | folder hasil (di tutorial: `/sdcard/Download/db-res`) |
| `--limit N` | uji coba N file pertama |
| `--check` | TANPA download — hanya hitung + tulis `missing.txt` |
| `--force` | download ulang walau file sudah ada |
| `--en-only` / `--cn-only` | hanya manifest EN / hanya CN |
| `--workers N` | jumlah thread (default 8 — internet lemah: `--workers 3`) |
| `--base URL` | override server (boleh diulang untuk beberapa base) |
| `--include-native` | ikutkan `default_native.res[-en].json` (jalur mergeui) |
| `--include-wx` | ikutkan `default_wx.res[-en].json` (jalur Weixin) |

Contoh campuran yang sering berguna:

```bash
# lihat saja apa yang hilang, tanpa download:
python3 download_res.py --from-server --out /sdcard/Download/db-res --check

# internet lambat, download ulang paksa, hanya EN:
python3 download_res.py --from-server --en-only --workers 3 --force --out /sdcard/Download/db-res
```

---

## 10. RINGKASAN SEKALI LIKAT

```bash
# SEKALI SAJA:
termux-setup-storage
pkg update -y && pkg install python git -y
git clone https://github.com/anztdree/db-apk.git

# TIAP MAU DOWNLOAD:
cd ~/db-apk && git pull && cd tools
termux-wake-lock
python3 download_res.py --from-server --limit 10 --out /sdcard/Download/db-res   # tes 10
python3 download_res.py --from-server --out /sdcard/Download/db-res              # penuh

# SETELAH SELESAI: file manager → Download/db-res/bs → PINDAH (merge) ke
# Android/data/com.db.local/server/ → start ulang game → cek monitor 404 turun.
```
