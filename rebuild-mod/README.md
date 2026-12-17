# rebuild-mod/ — Sistem Build APK Mod (v4.0)

Sistem build lengkap untuk menghasilkan APK mod dari APK asli — **zip-presisi** (R14):
klien game 100% asli byte-identik, hanya MESIN yang ditambah/diganti. Dokumen utama:
[`README.md`](../README.md) Bagian 7 (metode + hasil verifikasi) dan Bagian 9 (struktur repo).

```
rebuild-mod/
├── src/modserver/   ← MESIN: native-lib.cpp, 3 kelas Java, shim.js, pointer.template,
│                      deps.js (socket.io@2.5.1 + lz-string@1.5.0 via esbuild),
│                      compile_native.sh / compile_java.sh / build_deps.sh, libs/*.so (2 ABI)
├── seed/            ← GENERATOR OTAK: build_seed.py + seed_templates.py + seed_actions.py +
│                      smoke_test.js + api_endpoints.json (522 endpoint, basis 1:1)
│                      (hasil jadi = folder server/ di akar repo — 565 file, bisa dilihat owner)
├── apk/             ← build_apk.py (zip-presisi), verify_apk.py (20 cek), build_dl.sh
│                      (pengunduh toolchain), report.json + apk-verify.json (hasil build 17 Des)
└── keystore/        ← mod.keystore — kunci sign mod (pass: dbmod2026, alias mod,
                       RSA-2048, berlaku s.d. 2056)
```

## Urutan pipeline rebuild

| # | Langkah | Perintah | Hasil |
|---|---|---|---|
| 1 | Toolchain (sekali) | `bash apk/build_dl.sh` → ke `build-dl/` sandbox | apktool 3.0.3, ecj, d8/r8, NDK r26d, aapt r33, uber-apk-signer, libnode 18.20.4 |
| 2 | Bundle deps Node | `bash src/modserver/build_deps.sh` | `deps.js` (socket.io-client 2.5.1 + lz-string 1.5.0) |
| 3 | Compile MESIN native | `bash src/modserver/compile_native.sh` | `libs/{arm64-v8a,armeabi-v7a}/libmodserver.so` (dlsym `node::Start`) |
| 4 | Compile MESIN Java | `bash src/modserver/compile_java.sh` | `classes2.dex` (NodeGlue + BootProvider + ModServerService, ecj→d8) |
| 5 | Rakit OTAK | `python3 seed/build_seed.py` | `seed/server/**` → `modseed.zip` (akar `server/` saja, CRC + zip-slip guard) |
| 6 | Rakit APK | `python3 apk/build_apk.py` | apktool decode → patch manifest+config_BS → aapt → zip-presisi → zipalign → **sign v1+v2+v3** |
| 7 | Verifikasi | `python3 apk/verify_apk.py` | 20 cek: entri zip, byte-identik, EntryPoint, manifest, dex, seed sha, sign — wajib `SEMUA CEK LULUS` |

## Aturan yang tidak boleh dilanggar saat rebuild

1. **R14 — zip-presisi**: JANGAN daur-ulang pohon apktool; salin entri zip asli byte-per-byte, ganti hanya `AndroidManifest.xml` + `assets/config_BS.properties`.
2. **TIDAK disentuh**: `libegret.so`, `libgavesec.so`, `runtime-dex.jar`, bundle game, `resources.arsc`, `classes.dex` (auto-start lewat `<provider>`, bukan patch smali).
3. **R7/R10**: OTAK hanya di `modseed.zip` (`server/`); WIRE disalin ke `index.js` tiap komponen — tanpa modul bersama.
4. **Keystore**: ganti keystore = signature beda = **wajib uninstall dulu** di HP sebelum install APK baru.
5. Artefak besar (APK asli, arsip CDN, live-extract) hidup di workspace sandbox `db-apk-work/` — regenerabel selama CDN hidup (`apk/build_dl.sh` + `scripts/refresh_cdn.sh`).
