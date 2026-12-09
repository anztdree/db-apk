# TUTORIAL TERMUX — DOWNLOADER RESOURCE (bash + curl, TANPA python)

> Sumber download = **WEB ASLI GAME** `https://dragonh5cdn.popoh5.com/bs/`
> (yang di-mirror APK — bukti readme: field `url` di `setting_BS_Android.bin`).
> Path download PERSIS mengikuti `default.res.json` + `default.res-en.json`:
> setiap url di manifest diambil satu per satu dari `<web asli>resource/<url>`
> dan disimpan **sesuai struktur foldernya** — folder dibuat otomatis.
>
> Versi ini **bash + curl saja** — curl sudah ada bawaan Termux,
> **NOL `pkg install` apa pun**.
>
> Anti korup: tiap file di-download ke `<file>.part` dulu — baru jadi file
> final kalau transfer benar-benar utuh (curl exit 0) + ukuran > 0 + bukan
> halaman HTML. Auto retry 3x per file. Resume otomatis.

---

## 1. SEKALI SAJA — AMBIL SCRIPT

```bash
curl -L -o download_res.sh "https://raw.githubusercontent.com/anztdree/db-apk/main/tools/download_res.sh"
```

(Mau update script nanti? Jalankan ulang baris itu saja.)

## 2. MASUK FOLDER MANIFEST KAMU

Contoh folder kamu yang ada `default.res.json` + `default.res-en.json`:

```bash
cd ~/downloads/db
```

## 3. DOWNLOAD PENUH — SATU PERINTAH

```bash
bash ~/download_res.sh
```

- Hasil di folder yang sama: `bs/resource/assets/image/...` — sesuai folder
  manifest, dibuat otomatis
- Target: **15.685 file** (manifest EN 13.345 + CN 13.347, union unik)
- Tiap file: `OK` berhasil · `SKIP` sudah ada & terverifikasi utuh (tidak
  disentuh) · `REPAIR` file korup ketemu & dibetulkan · `MISS` 404/HTML ·
  `FAIL` jaringan (otomatis di-pass berikutnya)
- **Re-run = melanjutkan + cek yang belum terdownload, BUKAN download ulang:**
  tiap file yang sudah ada diverifikasi ukurannya ke server TANPA download —
  cocok = `SKIP` (tidak disentuh sama sekali), beda / 0 byte / isi HTML =
  korup → `REPAIR` (di-download ulang file itu saja sampai sempurna)
- **WAJIB SEMPURNA:** script otomatis menjalankan pass tambahan (maks 4)
  selama masih ada yang miss/fail — semua file di manifest wajib masuk
- Anti korup saat download: ke `<file>.part` dulu — jadi file final HANYA
  kalau transfer benar-benar utuh; terpotong dibuang, dicoba lagi
- **Putus / Termux mati? Jalankan perintah yang sama lagi** — resume otomatis
- Mau benar-benar download ulang SEMUA: tambah `--force` (hati-hati)
- Durasi ± 20–60 menit · jangan tutup Termux (opsional: `termux-wake-lock`)
- Mau taruh hasil di folder lain: `bash ~/download_res.sh --out /sdcard/Download/db-res`

## 4. PINDAHKAN HASIL KE GAME

1. File manager → `downloads/db/` → pindahkan folder **`bs`** ke
   `Android/data/com.db.local/server/`
2. Ditanya gabungkan → **GABUNGKAN** (jangan "keep both"); ditanya timpa →
   timpa saja (manifest web asli lebih baru dan rujukannya sudah lengkap)
3. Struktur akhir: `Android/data/com.db.local/server/bs/resource/assets/...`
4. **Start ulang game** → monitor `127.0.0.1:4000` → `ERROR system.http 404` turun

## 5. OPSI

| Opsi | Arti |
|---|---|
| `--limit N` | tes kecil N file pertama |
| `--force` | download ulang semua |
| `--out DIR` | folder hasil (default `./bs` di folder manifest) |
| `--workers N` | paralel (default 8 — internet lemah: `--workers 3`) |
| `--base URL` | paksa server lain |
| `--manifest f1 f2` | manifest lain |

Laporan: `bs/progress.log` · `bs/missing.txt` (404) · `bs/failed.txt`
(jaringan — jalankan lagi = resume).
