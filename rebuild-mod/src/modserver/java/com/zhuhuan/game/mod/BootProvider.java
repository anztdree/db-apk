package com.zhuhuan.game.mod;

import android.content.ContentProvider;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.os.FileUtils;
import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Enumeration;
import java.util.zip.CRC32;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/**
 * MESIN (R3) — penyala otomatis di proses :modserver.
 * ContentProvider dinyatakan di manifest dengan android:process=":modserver":
 * Android memuat provider SEBELUM Application.onCreate, sehingga Node menyala
 * secepat mungkin (FASE 0 langkah 0). Tanpa port/URL/versi/logika game.
 *
 * Tugas persis 4 (R3): 1) pasang bundel mesin ke internal 2) ekstrak seed bila perlu
 * (validasi CRC + zip-slip guard) 3) tulis pointer.js 4) jalankan Node (watchdog ringan).
 */
public final class BootProvider extends ContentProvider {

    private static final String SEED_ASSET = "modseed.zip";
    private static final String SEED_VERSION = "v4.0.0-20261216";

    @Override
    public boolean onCreate() {
        Context c = getContext();
        Thread t = new Thread(new Runnable() { public void run() { bootLoop(getContext()); } });
        t.setName("modserver-boot");
        t.setPriority(Thread.NORM_PRIORITY - 1);
        t.start();
        // layanan penjaga proses (START_STICKY) di proses yang sama
        try { c.startService(new Intent(c, ModServerService.class)); } catch (Exception e) { status(c, "startService gagal: " + e); }
        return true;
    }

    /** Watchdog ringan: node mati → coba lagi (maks 5), tulis status tiap siklus. */
    private void bootLoop(Context c) {
        int max = 5;
        for (int i = 1; i <= max; i++) {
            try {
                setup(c);
                File pointer = new File(c.getFilesDir(), "modserver/pointer.js");
                status(c, "boot ke-" + i + " → node " + SEED_VERSION);
                int rc = NodeGlue.startNodeWithArguments(
                        new String[]{"node", pointer.getAbsolutePath()}, true);
                status(c, "node exit rc=" + rc + " (percobaan " + i + "/" + max + ")");
            } catch (Throwable e) {
                status(c, "BOOT GAGAL (percobaan " + i + "/" + max + "): " + e);
            }
            if (i < max) { try { Thread.sleep(2000); } catch (InterruptedException ie) { return; } }
        }
        status(c, "watchdog berhenti setelah " + max + " percobaan");
    }

    private void setup(Context c) throws Exception {
        File internal = c.getFilesDir();
        File modserver = new File(internal, "modserver");

        // 1) pasang bundel mesin (selalu diperbarui tiap boot — mesin selalu baru, R3)
        copyAssetTree(c, "modserver/", modserver);

        // 2) ekstrak seed bila otak belum ada / versi seed lebih baru (jangan menimpa otak owner)
        File ext = c.getExternalFilesDir(null);
        File base = ext != null ? ext.getParentFile() : internal; // Android/data/com.db.local (atau internal saat fallback)
        File serverDir = new File(base, "server");
        File versionFile = new File(serverDir, "VERSION");
        boolean needSeed = true;
        if (versionFile.exists()) {
            String cur = readText(versionFile).trim();
            needSeed = !SEED_VERSION.equals(cur) && !isSeedNewer(cur, SEED_VERSION);
        }
        if (needSeed) {
            File zip = new File(internal, SEED_ASSET);
            copyAsset(c, SEED_ASSET, zip);
            extractZip(zip, base); // akar zip = server/ saja (R4) + zip-slip guard
            writeText(versionFile, SEED_VERSION);
            status(c, "seed diekstrak → " + serverDir + " (" + SEED_VERSION + ")");
        }

        // 3) tulis pointer.js (path absolut otak + internal)
        File tpl = new File(modserver, "pointer.template");
        String pointer = readText(tpl)
                .replace("__OTAK__", serverDir.getAbsolutePath())
                .replace("__INTERNAL__", modserver.getAbsolutePath());
        writeText(new File(modserver, "pointer.js"), pointer);
    }

    /** ekstrak zip dengan validasi CRC penuh + guard zip-slip (R3). */
    private static void extractZip(File zip, File baseDir) throws Exception {
        ZipFile zf = new ZipFile(zip);
        try {
            Enumeration<? extends ZipEntry> en = zf.entries();
            byte[] buf = new byte[65536];
            while (en.hasMoreElements()) {
                ZipEntry e = en.nextElement();
                File out = new File(baseDir, e.getName());
                String canonical = out.getCanonicalPath();
                if (!canonical.startsWith(baseDir.getCanonicalPath() + File.separator)) {
                    throw new SecurityException("zip-slip: " + e.getName());
                }
                if (e.isDirectory()) { out.mkdirs(); continue; }
                File parent = out.getParentFile();
                if (parent != null) parent.mkdirs();
                InputStream in = zf.getInputStream(e);
                CRC32 crc = new CRC32();
                long total = 0;
                OutputStream os = new BufferedOutputStream(new FileOutputStream(out));
                try {
                    int n;
                    while ((n = in.read(buf)) > 0) { os.write(buf, 0, n); crc.update(buf, 0, n); total += n; }
                } finally { os.close(); in.close(); }
                if (total != e.getSize() || crc.getValue() != e.getCrc()) {
                    throw new IllegalStateException("CRC gagal: " + e.getName());
                }
                if (e.getTime() > 0) out.setLastModified(e.getTime());
            }
        } finally { zf.close(); }
    }

    private static void copyAssetTree(Context c, String assetDir, File target) throws Exception {
        String[] list = c.getAssets().list(assetDir);
        if (list.length == 0) return;
        target.mkdirs();
        for (String name : list) {
            String sub = assetDir + name;
            File out = new File(target, name);
            if (subHas(c, sub)) copyAssetTree(c, sub + "/", out);
            else copyAsset(c, sub, out);
        }
    }
    private static boolean subHas(Context c, String path) {
        try { return c.getAssets().list(path).length > 0; } catch (Exception e) { return false; }
    }
    private static void copyAsset(Context c, String asset, File out) throws Exception {
        out.getParentFile().mkdirs();
        InputStream in = c.getAssets().open(asset);
        OutputStream os = new BufferedOutputStream(new FileOutputStream(out));
        byte[] buf = new byte[65536];
        try { int n; while ((n = in.read(buf)) > 0) os.write(buf, 0, n); }
        finally { os.close(); in.close(); }
    }
    private static String readText(File f) throws Exception {
        java.io.FileInputStream in = new java.io.FileInputStream(f);
        try {
            java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[4096]; int n;
            while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
            return new String(b.toByteArray(), "UTF-8");
        } finally { in.close(); }
    }
    private static void writeText(File f, String s) throws Exception {
        f.getParentFile().mkdirs();
        FileOutputStream os = new FileOutputStream(f);
        try { os.write(s.getBytes("UTF-8")); } finally { os.close(); }
    }
    /** v4.0.0-20261216 vs v4.0.0-…: bandingkan bagian tanggal saja (seed berikutnya = tanggal makin baru). */
    private static boolean isSeedNewer(String current, String seed) {
        try {
            String[] a = current.split("-");
            String[] b = seed.split("-");
            if (a.length < 3 || b.length < 3) return true;
            return Long.parseLong(b[2]) > Long.parseLong(a[2]);
        } catch (NumberFormatException e) { return true; }
    }

    private static void status(Context c, String msg) {
        try {
            File ext = c.getExternalFilesDir(null);
            File base = ext != null ? ext.getParentFile() : c.getFilesDir();
            File f = new File(base, "server/debug/log/modserver.txt");
            f.getParentFile().mkdirs();
            FileOutputStream os = new FileOutputStream(f, true);
            try { os.write(("[" + new java.util.Date() + "] " + msg + "\n").getBytes("UTF-8")); }
            finally { os.close(); }
        } catch (Exception ignored) { }
    }

    // — wajib override; provider ini tidak melayani data —
    @Override public Cursor query(Uri uri, String[] p, String s, String[] a, String o) { return null; }
    @Override public String getType(Uri uri) { return null; }
    @Override public Uri insert(Uri uri, android.content.ContentValues v) { return null; }
    @Override public int delete(Uri uri, String s, String[] a) { return 0; }
    @Override public int update(Uri uri, android.content.ContentValues v, String s, String[] a) { return 0; }
    @Override public Bundle call(String method, String arg, Bundle extras) { return null; }
}
