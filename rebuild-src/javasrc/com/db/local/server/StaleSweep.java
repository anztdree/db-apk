package com.db.local.server;

import java.io.File;
import java.io.FileInputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * dedup server/bs — BOOT sweep akar keluhan owner (uji device):
 * "main.min.js jadi ada 2 !! dan lainnya" — folder android/data/
 * com.db.local/server/bs/js/ memuat SAUDARA VARIAN yang mati, mis.
 * js/main.min_777039fc.js (AKTIF, dirujuk manifest.json) berdampingan
 * dengan js/main.min_243021c9.js (varian lama CDN yang tidak pernah
 * diload). Ekstraksi boot dahulu hanya MENAMBAH file (tidak pernah
 * menghapus) — varian mati menumpuk di android/data selamanya, di
 * instalan lama maupun instalan baru (assets APK asli memang membawa
 * keduanya).
 *
 * ATURAN HAPUS (satu aturan, dari bedah dedup 1.0.0 — DELETE-LIST):
 *   kelompok (folder, nama-dasar, ekstensi) sama — <base>_<hash>.js
 *   dengan hash Egret 6..10 hex (fakta js/: 83a6a5d · 2e0501e · 57ea9db7)
 *   — dan TEPAT SATU anggota dirujuk manifest.json → saudara lainnya
 *   = versi mati, DIHAPUS dari disk.
 *   - kelompok TANPA anggota dirujuk (0) → TIDAK disentuh (konsumen
 *     dinamis mungkin ada — promise.min_83a6a5d.js dsb).
 *   - kelompok dengan 2+ anggota dirujuk → TIDAK disentuh.
 *   - folder lain (resource/ upgrade/ ...) TIDAK disentuh — keputusan
 *     hapus per folder = milik owner, satu blok satu uji.
 *   - sisa tulis-setengah (*.extracting.tmp — jaga-jaga proses dimatikan
 *     paksa di tengah ekstraksi) ikut dihapus di seluruh bs/.
 *
 * Sumber kebenaran = manifest.json DI DISK (file yang benar-benar diload
 * index-native — edit live android/data tetap dihormati). Satu baris log
 * SYS saat ada yang dihapus: `stale files removed: N — daftar nama`;
 * tidak ada yang dihapus = TIDAK ada baris (log hanya kejadian nyata).
 */
public final class StaleSweep {

    /** varian ber-hash: <base>_<hash6-10 hex>.js */
    private static final Pattern HASHED = Pattern.compile("^(.+)_[0-9a-fA-F]{6,10}\\.js$");
    /** referensi js di manifest.json — bentuk "js/<nama>.js" */
    private static final Pattern JSREF = Pattern.compile("js/[A-Za-z0-9_./-]+\\.js");
    /** sisa tulis-setengah ekstraksi (copyAsset menulis ke nama sementara) */
    private static final String TMP_SUFFIX = ".extracting.tmp";

    private StaleSweep() {}

    /**
     * sweep folder bs di disk. Kembalian = daftar path relatif-bs yang
     * dihapus (urut nama — log stabil). Tidak pernah melempar.
     */
    public static List<String> prune(File bsDir) {
        List<String> gone = new ArrayList<String>();
        try {
            if (bsDir == null || !bsDir.isDirectory()) return gone;
            File manifest = new File(bsDir, "manifest.json");
            if (!manifest.isFile()) return gone;
            String mtext = readAll(manifest);
            if (mtext == null) return gone;
            Set<String> refs = new HashSet<String>();
            Matcher rm = JSREF.matcher(mtext);
            while (rm.find()) refs.add(rm.group());

            File jsDir = new File(bsDir, "js");
            if (jsDir.isDirectory()) {
                Map<String, List<File>> groups = new LinkedHashMap<String, List<File>>();
                File[] files = jsDir.listFiles();
                if (files != null) {
                    for (File f : files) {
                        if (!f.isFile()) continue;
                        Matcher hm = HASHED.matcher(f.getName());
                        if (!hm.matches()) continue;
                        String key = hm.group(1);
                        List<File> l = groups.get(key);
                        if (l == null) {
                            l = new ArrayList<File>();
                            groups.put(key, l);
                        }
                        l.add(f);
                    }
                }
                for (Map.Entry<String, List<File>> en : groups.entrySet()) {
                    List<File> members = en.getValue();
                    if (members.size() < 2) continue;
                    List<File> alive = new ArrayList<File>();
                    for (File f : members) {
                        if (refs.contains("js/" + f.getName())) alive.add(f);
                    }
                    if (alive.size() != 1) continue;   // aturan: TEPAT SATU dirujuk
                    for (File f : members) {
                        if (alive.contains(f)) continue;
                        if (f.delete()) gone.add("js/" + f.getName());
                    }
                }
            }
            sweepTmp(bsDir, bsDir, gone);
            if (!gone.isEmpty()) {
                Collections.sort(gone);
                StringBuilder sb = new StringBuilder("stale files removed: ")
                        .append(gone.size()).append(" \u2014 ");
                for (int i = 0; i < gone.size(); i++) {
                    if (i > 0) sb.append(", ");
                    sb.append(gone.get(i));
                }
                Db.log(sb.toString());
            }
        } catch (Throwable t) {
            Db.log("stale sweep failed \u2014 " + t);
        }
        return gone;
    }

    /** hapus *.extracting.tmp di seluruh pohon bs (rekursif, jaga-jaga). */
    private static void sweepTmp(File root, File dir, List<String> gone) {
        File[] a = dir.listFiles();
        if (a == null) return;
        for (File f : a) {
            if (f.isDirectory()) {
                sweepTmp(root, f, gone);
            } else if (f.getName().endsWith(TMP_SUFFIX) && f.delete()) {
                String p = f.getAbsolutePath()
                        .substring(root.getAbsolutePath().length() + 1);
                gone.add(p);
            }
        }
    }

    private static String readAll(File f) {
        FileInputStream in = null;
        try {
            byte[] buf = new byte[(int) f.length()];
            in = new FileInputStream(f);
            int off = 0;
            while (off < buf.length) {
                int r = in.read(buf, off, buf.length - off);
                if (r < 0) break;
                off += r;
            }
            return new String(buf, 0, off, java.nio.charset.StandardCharsets.UTF_8);
        } catch (Throwable t) {
            return null;
        } finally {
            if (in != null) try { in.close(); } catch (Exception ignored) {}
        }
    }
}
