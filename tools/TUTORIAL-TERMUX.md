# TUTORIAL TERMUX — DOWNLOADER RESOURCE DARI WEB ASLI

> Sumber download = **WEB ASLI GAME** `https://dragonh5cdn.popoh5.com/bs/`
> (yang di-mirror APK — bukti readme: field `url` di `setting_BS_Android.bin`).
> Path download PERSIS mengikuti `default.res.json` + `default.res-en.json`:
> setiap url di manifest diambil satu per satu dari `<web asli>resource/<url>`
> dan disimpan **sesuai struktur foldernya** — tinggal pindah ke game.

---

## 1. SEKALI SAJA — PERSIAPAN TERMUX

Buka **Termux**, ketik satu per satu:

```bash
termux-setup-storage      # muncul popup izin → pilih IZINKAN
pkg install python -y
curl -L -o download_res.py "https://raw.githubusercontent.com/anztdree/db-apk/main/tools/download_res.py"
```

Selesai. Python bawaan saja — NOL `pip install`. NOL git clone.
(Mau update script nanti? Jalankan ulang baris `curl` itu saja.)

---

## 2. TIAP MAU DOWNLOAD — SATU PERINTAH

```bash
termux-wake-lock
python3 ~/download_res.py --from-server --out /sdcard/Download/db-res
```

Yang terjadi:

- Manifest TERBARU diambil dari web asli:
  `default.res.json` (CN 13.347) + `default.res-en.json` (EN 13.345) = **15.685 file unik**
- Download otomatis sesuai folder manifest — hasil di
  `Download/db-res/bs/resource/assets/image/...` (persis struktur server game)
- Status tiap file: `OK` berhasil · `SKIP` sudah ada (resume) · `MISS` 404 · `FAIL` jaringan
- **Putus / Termux mati? Jalankan perintah yang sama lagi** — lanjut dari posisi
  terakhir otomatis. Mau ulang dari nol: tambah `--force`.
- Durasi ± 20–60 menit · ruang kosong minimal 1 GB · jangan tutup Termux.

Hasil tes nyata (script diuji langsung ke web asli): manifest 200 · 12/12 file
pertama OK · file yang 404 di server lain (`hero_skinDebris` EN, `zhandoupiaozi`
EN, `icon_516`, `genki_blockThrough_r`) di web asli SEMUA 200 — web asli punya
LENGKAP.

---

## 3. PINDAHKAN HASIL KE GAME

1. File manager (yang biasa dipakai menimpa file monitor) → `Download/db-res/`
2. Pindahkan folder **`bs`** ke `Android/data/com.db.local/server/`
   → jadi `Android/data/com.db.local/server/bs/`
3. Ditanya gabungkan → **GABUNGKAN** (jangan "keep both"). Ditanya timpa → timpa
   saja (manifest web asli lebih baru dari manifest APK dan semua rujukannya
   sudah ter-download).
4. Struktur akhir: `Android/data/com.db.local/server/bs/resource/assets/...`
5. **Start ulang game** → cek monitor `127.0.0.1:4000` → `ERROR system.http 404` turun.

---

## 4. OPSI (kalau perlu)

| Opsi | Arti |
|---|---|
| `--limit N` | tes kecil N file pertama |
| `--check` | tanpa download — hitung + tulis `missing.txt` saja |
| `--force` | download ulang semua |
| `--en-only` / `--cn-only` | hanya manifest EN / hanya CN |
| `--workers N` | thread paralel (default 8 — internet lemah: `--workers 3`) |
| `--base URL` | paksa server lain (default otomatis web asli dulu, lalu 3 fallback) |

Contoh tes 10 file:

```bash
python3 ~/download_res.py --from-server --limit 10 --out /sdcard/Download/db-res
```

Laporan ada di `Download/db-res/`: `report.txt` (ringkasan) · `downloaded.txt` ·
`missing.txt` (404 — di web asli harusnya kosong) · `failed.txt` (jalankan lagi
perintah sama untuk retry).
