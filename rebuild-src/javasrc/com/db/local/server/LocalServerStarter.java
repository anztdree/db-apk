package com.db.local.server;

import android.content.Context;
import android.content.res.AssetManager;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.CountDownLatch;

/**
 * Titik masuk mini-server di APK modifikasi — dipanggil dari
 * Application.onCreate (patch smali com/zhuhuan/game/Application.smali)
 * SEBELUM jalur boot downloader config jalan (peta 16.5).
 *
 * - ekstraksi assets/server_root/**  →  Android/data/com.db.local/server/**
 *   (root SEBELAH files/, fakta 13.1; files/ milik client — TIDAK disentuh)
 *   urutan ekstraksi: db/ → file kecil root → js/ → resource/ → upgrade/;
 *   latch readyEarly dilepas setelah js/ selesai (anti-blokir boot CONFIG 5050)
 * - 9527 melayani /bs/db/android/*.bin LANGSUNG dari assets (anti-race boot)
 * - 8 listener bind 127.0.0.1 (peta port baru v37, kamus main.min.js):
 *   9527 CONFIG-BIN · 5050 CONFIG-SERVER · 5051 LOGIN-SERVER · 5052 MAIN-SERVER
 *   · 5053 CHAT-SERVER · 5054 DUNGEON-SERVER · 9530 SDK · 4000 LOGGER (fallback 4001)
 * - v3 (Bagian 18): DiskWriter NDJSON diinisialisasi PALING AWAL — semua entry
 *   (BOOT/EXTRACT/bind/HTTP/WS) tertulis di <serverRoot>/logs/ dari detik pertama
 * - SEMUA exception ditelan (dilaporkan ke logger) — jangan pernah crash app
 * - v17: CrashHook (crash luar server terekam) + OverlayFixer (izin overlay —
 *   kandidat utama crash 'setelah sdk selesai LOADING': dialog auto-login
 *   SDK memakai window TYPE_APPLICATION_OVERLAY tanpa cek izin)
 * - v18: ExitInfo (cara sesi SEBELUMNYA mati — CRASH/ANR/native, API 30+)
 *   + SessionReset.autoGuard (putus siklus crash auto-login TANPA izin:
 *   overlay OFF + crash + sesi ada -> sesi SDK dihapus -> game buka UI
 *   LOGIN MANUAL yang terbukti aman) + panel tombol RESET SESI SDK
 */
public final class LocalServerStarter {
    private static volatile boolean started = false;

    private LocalServerStarter() {}

    public static void start(final Context ctx) {
        if (started) return;
        started = true;
        try {
            final File extBase = ctx.getExternalFilesDir(null);
            final File base = extBase != null ? extBase.getParentFile() : null;
            final File serverRoot = new File(base != null ? base : ctx.getFilesDir(), "server");
            LoggerCore.serverRootPath = serverRoot.getAbsolutePath();

            // v3: arsip NDJSON siap SEBELUM apapun jalan
            DiskWriter.init(new File(serverRoot, "logs"));
            logBoot("BOOT", "LocalServerStarter.start (Application.onCreate) — MOD-LOCALSERVER — serverRoot=" + serverRoot);

            // v18: cara sesi SEBELUMNYA mati (CRASH/ANR/native — ApplicationExitInfo)
            ExitInfo.logPrevious(ctx);

            // v17: penangkap crash — SEMUA crash Java proses ini (termasuk kode
            // SDK/game asli) terekam ke logs/crash-*.txt + banner dashboard.
            // Jawaban diagnosis "setelah sdk selesai LOADING force close":
            // crash terjadi di kode SDK (classes.dex, forbidden zone) pada jalur
            // auto-login sesi tersimpan — tanpa HTTP berikutnya, logger HTTP
            // buta; hook ini yang membuatnya TERLIHAT.
            CrashHook.install();

            // v17: context utk OverlayFixer + cek izin overlay di boot
            OverlayFixer.ctx = ctx;
            OverlayFixer.checkAndLog();

            // v18: auto-guard — putus siklus crash auto-login TANPA izin apa pun
            // (overlay OFF + crash terekam + sesi ada -> sesi SDK dihapus ->
            // game berikutnya LOGIN MANUAL — jalur yang terbukti aman di device)
            SessionReset.autoGuard(ctx);
            // Bagian 30: DB = sdk/data/ — dibuka di boot supaya migrasi lokasi
            // lama (server/data/ v13/v14 -> sdk/data/) selesai SEBELUM listener
            // mana pun melayani request.
            try {
                Db d0 = Db.open(serverRoot.getAbsolutePath());
                logBoot("BOOT", "DB ready: backend=" + d0.backend() + " dir=sdk/data");
            } catch (Throwable t) {
                logBoot("BOOT", "DB open failed: " + t);
            }

            // Bagian 67 — login-server SELF-SEED 5 file event (oke owner:
            // "implementasi dengan ini") — L2: tepat setelah Db.open supaya
            // tree lengkap terlihat sejak detik pertama dan event pertama
            // dijamin punya file jawabannya. File ada (termasuk kosong {} =
            // DIAM) dihormati — seed TIDAK menimpa. Tanpa logs/ di dalamnya
            // (oke owner: log global jadi 1 — NDJSON <serverRoot>/logs/ yang
            // sudah ada).
            try {
                LoginServerConfig.ensure();
                logBoot("BOOT", "LOGIN-SERVER seed ready (5 event files): "
                        + LoginServerConfig.dir());
            } catch (Throwable t) {
                logBoot("BOOT", "LOGIN-SERVER seed failed: " + t);
            }

            // v31 — FASE GAMESERVER: seed main-server/ (ACK-GATE listener
            // game — 1 event = 1 file, pola PERSIS login-server). enterGame.json
            // = {} (DIAM — batas jujur; isi nyata ACK enterGame TIDAK pernah
            // ada di repo, tidak dikarang — owner isi file ini kelak).
            try {
                MainServerConfig.ensure();
                logBoot("BOOT", "MAIN-SERVER seed ready (1 event file): "
                        + MainServerConfig.dir());
            } catch (Throwable t) {
                logBoot("BOOT", "MAIN-SERVER seed failed: " + t);
            }

            final CountDownLatch readyEarly = new CountDownLatch(1);
            final Thread extractor = new Thread(() -> {
                try {
                    long n = extractRec(ctx.getAssets(), "server_root", serverRoot, readyEarly, 0, 0);
                    LoggerCore.extracted = true;
                    LoggerCore.extractedFiles = n;
                    logBoot("EXTRACT", "extract done: " + n + " files -> " + serverRoot);
                    // dedup server/bs — akar keluhan owner "main.min.js jadi ada 2
                    // !! dan lainnya": ekstraksi dulu hanya MENAMBAH file, varian
                    // js mati (aturan manifest — StaleSweep) menumpuk di
                    // android/data. Sweep = fakta hapus, satu baris log bila ada.
                    StaleSweep.prune(new File(serverRoot, "bs"));
                    readyEarly.countDown(); // jaga-jaga bila folder js/ tidak ditemukan
                } catch (Throwable t) {
                    logBoot("EXTRACT", "extract failed: " + t);
                    readyEarly.countDown();
                }
            }, "server-extract");
            extractor.setDaemon(true);
            extractor.start();

            final StaticHandler.AssetsSource assets = rel -> {
                try {
                    InputStream in = ctx.getAssets().open(rel);
                    try {
                        java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream();
                        byte[] buf = new byte[8192];
                        int r;
                        while ((r = in.read(buf)) > 0) b.write(buf, 0, r);
                        return b.toByteArray();
                    } finally {
                        in.close();
                    }
                } catch (IOException ioe) {
                    return null;
                }
            };

            ServerCore.StartResult res = ServerCore.start(serverRoot, assets, readyEarly);
            logBoot("BOOT", "mini-server up; logger port " + res.loggerPort
                    + (res.loggerFallback ? " (fallback)" : "") + "; NDJSON archive: "
                    + new File(serverRoot, "logs"));
        } catch (Throwable t) {
            logBoot("BOOT", "start failed: " + t);
        }
    }

    private static void logBoot(String kind, String msg) {
        // v99 — arahan owner "hilangkan seluruh log yg dari Java": baris boot
        // sukses = DIAM. Yang tersisa = kegagalan nyata (failed) saja.
        if (msg.indexOf("failed") < 0) return;
        LoggerCore.Entry e = new LoggerCore.Entry();
        e.port = LoggerCore.PORT_LOGGER;
        e.kind = kind;
        e.method = kind;
        e.path = msg;
        e.status = 0;
        // v29 — contoh A: BOOT = 🚀 · EXTRACT = 🧩 · SISTEM
        e.bagian = LoggerCore.B_SISTEM;
        if ("EXTRACT".equals(kind)) {
            e.icon = "\uD83E\uDDE9";   // 🧩
            // `🧩 extract server_root/bs — 2759 files` (contoh A)
            if (msg.startsWith("extract ") && msg.endsWith(")")) {
                int i = msg.indexOf(" done (");
                if (i > 0) {
                    e.msg = msg.substring(0, i) + " \u2014 "
                            + msg.substring(i + 7, msg.length() - 1) + " files";
                }
            }
        } else {
            e.icon = "\uD83D\uDE80";   // 🚀
        }
        LoggerCore.log(e);
    }

    /** ekstraksi rekursif; latch dilepas setelah folder js/ pada bs/ selesai;
     *  v3: milestone per folder top-level di-log (kind EXTRACT) */
    static long extractRec(AssetManager am, String assetPath, File targetDir,
                           CountDownLatch early, long count, int depth) throws IOException {
        String[] list;
        try {
            list = am.list(assetPath);
        } catch (IOException ioe) {
            return count;
        }
        if (list == null || list.length == 0) {
            copyAsset(am, assetPath, targetDir);
            return count + 1;
        }
        if (!targetDir.exists()) targetDir.mkdirs();
        List<String> sorted = new ArrayList<>();
        Collections.addAll(sorted, list);
        Collections.sort(sorted, (a, b) -> rank(a) - rank(b));
        long before = count;
        for (String name : sorted) {
            String childAsset = assetPath + "/" + name;
            File childTarget = new File(targetDir, name);
            String[] sub;
            try {
                sub = am.list(childAsset);
            } catch (IOException ioe) {
                sub = null;
            }
            if (sub != null && sub.length > 0) {
                count = extractRec(am, childAsset, childTarget, early, count, depth + 1);
            } else {
                copyAsset(am, childAsset, childTarget);
                count++;
            }
        }
        if (depth == 1) {
            logBoot("EXTRACT", "extract " + assetPath + " done (" + (count - before) + " files)");
        }
        if ("js".equals(targetDir.getName()) && "bs".equals(targetDir.getParentFile().getName())) {
            early.countDown();
        }
        return count;
    }

    private static int rank(String name) {
        // v4 (Bagian 19): upgrade/ DINAIKKAN ke rank 3 (sebelum resource/) —
        // base.version/resource.version/upgrade.json/size.json tersedia paling awal;
        // resource/ (3.239 file) paling akhir karena paling lama
        if ("db".equals(name)) return 0;
        if ("index-native.html".equals(name) || "manifest.json".equals(name)
                || "index.html".equals(name) || "manifest_ts.json".equals(name)
                || "base.version".equals(name) || "resource.version".equals(name)) return 1;
        if ("js".equals(name)) return 2;
        if ("upgrade".equals(name)) return 3;
        if ("resource".equals(name)) return 4;
        return 5;
    }

    private static void copyAsset(AssetManager am, String assetPath, File target) {
        InputStream in = null;
        OutputStream out = null;
        File tmp = new File(target.getParentFile(), target.getName() + ".extracting.tmp");
        try {
            File parent = target.getParentFile();
            if (parent != null && !parent.exists()) parent.mkdirs();
            in = am.open(assetPath);
            // v4 (Bagian 19): tulis ke nama sementara lalu RENAME ATOMIK — file yang
            // sudah tampak di server/ dijamin UTUH (tidak ada yang dilayani setengah)
            out = new FileOutputStream(tmp);
            byte[] buf = new byte[65536];
            int r;
            while ((r = in.read(buf)) > 0) out.write(buf, 0, r);
            out.flush();
            out.close(); out = null;
            if (!tmp.renameTo(target)) {
                // rename gagal (target ada?) — salin byte manual (java.io murni,
                // java.nio.file = API 26+ dilarang demi minSdk 21)
                java.io.FileInputStream fin = new java.io.FileInputStream(tmp);
                try {
                    java.io.FileOutputStream fout = new java.io.FileOutputStream(target);
                    try {
                        byte[] buf2 = new byte[65536];
                        int r2;
                        while ((r2 = fin.read(buf2)) > 0) fout.write(buf2, 0, r2);
                    } finally {
                        fout.close();
                    }
                } finally {
                    fin.close();
                }
                tmp.delete();
            }
        } catch (IOException ioe) {
            LoggerCore.Entry e = new LoggerCore.Entry();
            e.port = LoggerCore.PORT_LOGGER;
            e.kind = "EXTRACT";
            e.method = "EXTRACT";
            e.path = assetPath;
            e.status = 500;
            e.error = String.valueOf(ioe);
            LoggerCore.log(e);
        } finally {
            try { if (in != null) in.close(); } catch (IOException ignored) {}
            try { if (out != null) out.close(); } catch (IOException ignored) {}
            if (tmp.exists()) tmp.delete();
        }
    }
}
