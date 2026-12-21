# mesin-smali/ — SUMBER MESIN (classes2.dex) yang dipulihkan

Sumber Java modern tidak lagi tersisa (hanya classes2.dex terkompilasi di APK).
Mulai ronde-18 sumber mesin hidup di sini sebagai **smali** (hasil baksmali) —
dari sini mesin bisa ditambal/dibangun ulang:

- `com/zhuhuan/game/mod/*.smali` — 9 kelas: BootProvider, ModServerService, NodeGlue,
  ModProbe, ModGateCheck, ModCrashHandler, FallbackHttp (+ inner classes)
- `ronde18-diff-bedah.txt` — diff bedah r18: HANYA 11 string jalur log yang diubah
  (server/debug/log/* → server/sistem/debug/log/log.txt) + label fallback —
  tidak ada logika lain yang tersentuh.

Alur tambal r18: `apktool d --no-res` (wrapper: classes2.dex+manifest+arsc) →
edit 11 const-string → `apktool b` → ambil classes2.dex → verify (diff baksmali).
Skrip: `/home/z/my-project/scripts/ronde18_smali.py` (dapat dijalankan ulang).
