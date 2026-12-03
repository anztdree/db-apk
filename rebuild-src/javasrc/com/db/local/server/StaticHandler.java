package com.db.local.server;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.Socket;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/**
 * Listener 9527 (CONFIG-BIN — setting_BS_Android.bin, mirror
 * configus.sjmobilegame.com:443) dan 5050 (CONFIG-SERVER — kawat config bin
 * `url`+`update`: index-native.html + bs/upgrade + resource, mirror
 * dragonh5cdn.popoh5.com:443) — file statis dari docroot server/.
 * Khusus 9527: /bs/db/android/*.bin dilayani LANGSUNG dari assets (fallback cepat,
 * anti-race dengan ekstraksi pertama) dan log menyertakan JSON ter-decode pasca-XOR
 * "DragonBall" (readme 15.6/16.6).
 * v37 — NORMALISASI PORT CONFIG BIN: file dari APK/device lama menunjuk 9528
 * (url/update/loginPort) dan 5050 (loginWebPort) — saat menyaji .bin di 9527,
 * kunci url/update/loginPort/loginWebPort ditata ulang ke konstanta aktif
 * (5050/5050/5051/5051) dan hasilnya DITULIS KEMBALI ke disk (edit live
 * android/data — tanpa rebuild, satu sumber kebenaran = konstanta LoggerCore).
 * URL non-127.0.0.1 tidak disentuh (maksud owner dihormati).
 * v4 (Bagian 19) — ANTI-RACE EKSTRAKSI TOTAL (akar popup "Server base.version is
 * Not Exist" — smali LaunchActivity memetakan HTTP 404 → string "404" lalu popup):
 * SEMUA file yang belum terekstrak ke server/ dilayani LANGSUNG dari assets
 * (fallback generik: disk dulu → assets). Dua listener kini punya AssetsSource.
 * Log v3 (Bagian 18): teks (js/json/html/…) preview s.d. 2048 B; file biner DILOG
 * KOMPAK "[bin N B]" + respCT (ribuan file resource tidak membanjiri buffer dengan
 * hex — metadata ukuran/status/durasi tetap utuh, arsip NDJSON disk tetap lengkap);
 * Content-Type respons dicatat di extra (diagnosis MIME WebView); HEAD tanpa body.
 */
public final class StaticHandler implements HttpWorker.Handler {
    private final File docroot;
    private final AssetsSource assets;   // null di desktop test
    private final CountDownLatch readyEarly;
    private final int xorLogPort;        // PORT_CONFIG bila log decode, -1 bila tidak

    /** sumber asset Android (diabstraksi agar bisa dites di desktop) */
    public interface AssetsSource {
        /** kembalikan isi file asset "server_root/<rel>" atau null */
        byte[] read(String rel);
    }

    public StaticHandler(File docroot, AssetsSource assets, CountDownLatch readyEarly, int xorLogPort) {
        this.docroot = docroot;
        this.assets = assets;
        this.readyEarly = readyEarly;
        this.xorLogPort = xorLogPort;
    }

    @Override
    public boolean handle(HttpWorker.Request req, OutputStream out, Socket sock) throws IOException {
        long t0 = System.currentTimeMillis();
        LoggerCore.Entry e = new LoggerCore.Entry();
        e.port = req.header("__listenerport") != null
                ? Integer.parseInt(req.header("__listenerport")) : LoggerCore.PORT_CONFIG;
        e.method = req.method;
        e.path = SocketIoHandler.fullUrl(req, e.port);   // v17: URL PENUH — tanpa pangkas
        e.reqLen = req.body.length;
        e.headers = req.headersStr;
        if (req.body.length > 0) e.reqPreview = preview(req.body);
        boolean head = req.isHead();

        if ("OPTIONS".equals(req.method)) {
            Map<String, String> h = HttpWorker.baseHeaders("text/plain; charset=utf-8");
            h.put("Access-Control-Allow-Origin", "*");
            h.put("Access-Control-Allow-Methods", "GET, HEAD, POST, OPTIONS");
            h.put("Access-Control-Allow-Headers", req.header("access-control-request-headers") != null
                    ? req.header("access-control-request-headers") : "*");
            byte[] empty = new byte[0];
            HttpWorker.writeResponse(out, 204, "No Content", h, empty);
            e.status = 204; e.durMs = System.currentTimeMillis() - t0;
            LoggerCore.log(e);
            return true;
        }
        if (!"GET".equals(req.method) && !"HEAD".equals(req.method)) {
            byte[] b = HttpWorker.text("method not allowed");
            HttpWorker.writeResponse(out, 405, "Method Not Allowed",
                    HttpWorker.baseHeaders("text/plain; charset=utf-8"), b);
            e.status = 405; e.respLen = b.length; e.durMs = System.currentTimeMillis() - t0;
            LoggerCore.log(e);
            return true;
        }

        // anti-race: tunggu ekstraksi tahap awal (db/ + html + manifest + js) maks 60 s
        if (readyEarly != null) {
            try {
                if (!readyEarly.await(60, TimeUnit.SECONDS) && !exists(resolve(req.path))) {
                    // lanjut; kalau file tetap tidak ada akan 404 di bawah (ter-log)
                }
            } catch (InterruptedException ie) {
                Thread.currentThread().interrupt();
            }
        }

        byte[] data = null;
        String fromAssets = null;

        // FAST PATH 9527: bin config langsung dari assets (sebelum ekstraksi selesai)
        if (assets != null && req.path.startsWith("/bs/db/android/")
                && req.path.endsWith(".bin")) {
            data = assets.read("server_root" + req.path);
            if (data != null) fromAssets = "fast";   // fast-path 9527 (selalu assets dulu)
        }

        File f = resolve(req.path);
        if (data == null) {
            if (f != null && f.isFile() && safe(f)) {
                data = readAll(f);
            }
        }

        // v37 — NORMALISASI PORT: config bin menunjuk 127.0.0.1 → pastikan
        // url/update/loginPort/loginWebPort = konstanta aktif (peta baru).
        // Hasil ditulis kembali ke disk (edit live) — device lama tidak stuck.
        if (data != null && e.port == LoggerCore.PORT_CONFIG_BIN
                && req.path.endsWith(".bin")) {
            data = normalizeConfigBin(data, f);
        }
        // v37 — serversetting.json: kunci `loginserver` (fallback loginClient
        // di main.min.js) → LOGIN-SERVER 5051 bila menunjuk 127.0.0.1 — pola
        // yang sama: edit live android/data, satu sumber kebenaran = konstanta.
        if (data != null && req.path.endsWith("/serversetting.json")) {
            data = normalizeServersetting(data, f);
        }

        // v4 (Bagian 19): fallback generik — file belum terekstrak? ambil dari assets.
        // Membunuh seluruh race ekstraksi (base.version/resource.version/upgrade.json/
        // size.json/all.zip/html/js — apa pun yang diminta saat ekstraksi masih jalan).
        if (data == null && assets != null) {
            byte[] ad = assets.read("server_root" + req.path);
            if (ad != null && ad.length > 0) {
                data = ad;
                fromAssets = "race";   // file belum terekstrak → anti-race 19.1
            }
        }

        if (data == null) {
            // v22 LOG NATURAL (Bagian 70 — arahan owner kata-kata persis:
            // "JANGAN PERNAH KASIHS PLACEHOLDER !! KALAU ERROR YA ERROR !! ...
            // BIAR JELAS KITA ITU KURANGNYA DIMANAAA"):
            //   - 404 TETAP 404 — TIDAK PERNAH ada placeholder/pengganti;
            //   - field error menjelaskan KURANGNYA DI MANA dengan fakta sumber:
            //     tidak ada di server/ (disk) dan (di device) tidak ada juga di
            //     APK (assets) → file itu memang tidak pernah ada di mana pun;
            //   - level ERROR otomatis di NDJSON (LoggerCore.toJson status>=400).
            byte[] b = HttpWorker.text("404 not found: " + req.path);
            Map<String, String> h = HttpWorker.baseHeaders("text/plain; charset=utf-8");
            HttpWorker.writeResponse(out, 404, "Not Found", h, b);
            e.status = 404;
            e.respLen = b.length;
            e.error = "404 MISSING: " + req.path + " — tidak ada di server/"
                    + (assets != null ? " dan tidak ada di APK (assets)" : "");
            e.respPreview = "404 not found: " + req.path;
            // v29 — contoh A: `📥 404 denglujiemianxuanzhejiemiannew21_png`
            e.bagian = LoggerCore.B_SISTEM;
            e.icon = iconOf(e.port, req.path);
            e.msg = "404 " + baseName(req.path);
            e.durMs = System.currentTimeMillis() - t0;
            LoggerCore.log(e);
            return true;
        }

        String ct = JsonUtil.contentType(req.path);
        // Bagian 72 CAPTURE CLIENT — halaman HTML dilayani DENGAN script capture
        // (injeksi serve-time, memori; file di disk/assets byte-identik — bs/
        // tidak tersentuh). Halaman game dari server kita = satu-satunya saksi
        // aktivitas loading sisi client (js/resource dilayani shell EgretNative
        // dari lokal — tidak pernah sampai ke listener HTTP; console.* hanya
        // ada di WebView). Arahan owner: "kalau loading ya dia itu loading
        // apa ! lihat log eruda sebagai contoh goblok !!"
        byte[] respData = data;
        boolean injected = false;
        if (ct.startsWith("text/html")) {
            byte[] inj = ClientCapture.inject(data);
            if (inj != data) { respData = inj; injected = true; }
        }
        Map<String, String> h = HttpWorker.baseHeaders(ct);
        h.put("Cache-Control", "no-store");
        h.put("Access-Control-Allow-Origin", "*");
        HttpWorker.writeResponse(out, 200, "OK", h, respData, head);

        e.status = 200;
        e.respLen = respData.length;
        e.durMs = System.currentTimeMillis() - t0;
        StringBuilder extra = new StringBuilder(64);
        if (fromAssets != null) extra.append("src=assets | ");   // v14 — tanpa label karangan
        extra.append("respCT=").append(ct);
        if (injected) extra.append(" | capture client terinjeksi (script ").append(respData.length - data.length).append(" B)");
        if (head) extra.append(" (HEAD, no body)");

        if (e.port == LoggerCore.PORT_CONFIG && req.path.endsWith(".bin")) {
            // khusus 9527 (16.6): log menyertakan JSON config TER-DECODE pasca-XOR DragonBall —
            // v14: pretty-print 2 spasi (rapi), cap 1200 char dengan penanda byte sisa
            String decodedJson = JsonUtil.pretty(decodeXor(data), 1200);
            e.extra = extra.append(" | DECODED-XOR: ").append(decodedJson).toString();
            e.respPreview = "[xor " + data.length + " B — decoded in data]";
        } else if (isTextType(ct)) {
            e.extra = extra.toString();
            int n = Math.min(respData.length, LoggerCore.STATIC_TEXT_PREVIEW);
            e.respPreview = new String(respData, 0, n, java.nio.charset.StandardCharsets.UTF_8);
            if (respData.length > n) e.respPreview += "…[+" + (respData.length - n) + "B]";
        } else {
            // biner (png/jpg/zip/mp3/…) — kompakt, tetap lengkap di disk (NDJSON)
            e.extra = extra.toString();
            e.respPreview = "[bin " + respData.length + " B]";
        }
        // v29 — tag/ikon/teks baris (kontrol owner CONTOH LOG):
        // `🧾 setting_BS_Android.bin — loginServer http://127.0.0.1 · loginPort 9528 …`
        // `📥 all.zip — 19385098 B · 171 ms` · `📄 index-native.html — 28 KB`
        // `📥 base.version — 110` (isi file kecil) — kata/angka apa adanya
        tagRow(e, req, data, respData, e.durMs);
        LoggerCore.log(e);
        return true;
    }

    /* ===== v29 — pembentuk baris file (ikon 25-set + msg) ===== */

    /** nama file terakhir (tanpa query) — teks baris memakai NAMA FILE. */
    static String baseName(String path) {
        String t = path == null ? "" : path;
        int i = t.indexOf('?');
        if (i >= 0) t = t.substring(0, i);
        i = t.lastIndexOf('/');
        return i >= 0 ? t.substring(i + 1) : t;
    }

    /** ikon baris file — 25 ikon sistem game (kontrol owner, contoh A):
     *  🧾 config/data · 📥 download · 📄 html/manifest · 📜 script js ·
     *  📥 res (png/mp3/…) · 🌐 lainnya. */
    static String iconOf(int port, String path) {
        String p = path == null ? "" : path.toLowerCase();
        String b = baseName(p);
        if (b.endsWith(".bin")) return "\uD83E\uDDFE";            // 🧾 config bin
        if (b.endsWith(".json")) {
            if (b.contains("manifest")) return "\uD83D\uDCC4";    // 📄 manifest.json
            return "\uD83E\uDDFE";                                // 🧾 json config
        }
        if (b.endsWith(".zip") || b.endsWith(".mp4")) return "\uD83D\uDCE5";   // 📥
        if (b.endsWith(".html") || b.endsWith(".htm")) return "\uD83D\uDCC4";  // 📄
        if (b.endsWith(".js")) return "\uD83D\uDCDC";             // 📜
        if (b.endsWith(".properties") || b.endsWith(".xml")) return "\uD83E\uDDFE";   // 🧾 config
        if (b.endsWith(".png") || b.endsWith(".jpg") || b.endsWith(".jpeg")
                || b.endsWith(".gif") || b.endsWith(".webp") || b.endsWith(".mp3")
                || b.endsWith(".thm") || b.endsWith(".css")) return "\uD83D\uDCE5";  // 📥 res
        return port == LoggerCore.PORT_CONFIG ? "\uD83E\uDDFE" : "\uD83D\uDCE5";
    }

    /** ukuran gaya contoh: <100000 B → "N KB", selainnya "N B" mentah. */
    private static String sizeOf(long n) {
        if (n > 0 && n < 100000) return (n / 1024) + " KB";
        return n + " B";
    }

    /** isi baris msg — untuk .bin 9527: kunci config asli (contoh A/F). */
    private static void tagRow(LoggerCore.Entry e, HttpWorker.Request req,
                               byte[] raw, byte[] respData, long durMs) {
        e.bagian = LoggerCore.B_SISTEM;
        e.icon = iconOf(e.port, req.path);
        String name = baseName(req.path);
        // khusus 9527 .bin — kunci config TER-DECODE (contoh A baris 1;
        // contoh F: field hilang = ❓ loginPort)
        if (e.port == LoggerCore.PORT_CONFIG && name.endsWith(".bin")) {
            String dec;
            try { dec = decodeXor(raw); }
            catch (Throwable t) { dec = null; }
            LinkedHashMap<String, String> m = null;
            try { m = LoginServerConfig.mapTop(dec); } catch (Throwable t) { m = null; }
            if (m == null) { e.msg = name + " \u2014 \u2753 loginPort"; return; }
            String ls = m.get("loginServer");
            String lp = m.get("loginPort");
            String lw = m.get("loginWebPort");
            if (lp == null || lp.isEmpty()) { e.msg = name + " \u2014 \u2753 loginPort"; return; }
            StringBuilder b = new StringBuilder(160);
            b.append(name).append(" \u2014 loginServer ").append(ls == null ? "\u2753 loginServer" : ls)
             .append(" \u00b7 loginPort ").append(lp);
            if (lw != null && !lw.isEmpty()) b.append(" \u00b7 loginWebPort ").append(lw);
            e.msg = b.toString();
            return;
        }
        // file teks sangat kecil (base.version/resource.version) — isi = msg
        if (raw != null && raw.length <= 64 && isTextType(
                JsonUtil.contentType(req.path))) {
            String c = new String(raw, 0, raw.length,
                    java.nio.charset.StandardCharsets.UTF_8).trim();
            if (!c.isEmpty() && c.indexOf('\n') < 0 && c.length() <= 40) {
                e.msg = name + " \u2014 " + c;
                return;
            }
        }
        String msg = name + " \u2014 " + sizeOf(respData == null ? 0 : respData.length);
        if (durMs >= 50) msg += " \u00b7 " + durMs + " ms";
        e.msg = msg;
    }

    private static boolean isTextType(String ct) {
        return ct.startsWith("text/") || ct.contains("javascript")
                || ct.contains("json") || ct.contains("xml") || ct.contains("svg");
    }

    private File resolve(String urlPath) {
        String p = urlPath;
        int qi = p.indexOf('?');
        if (qi >= 0) p = p.substring(0, qi);
        while (p.startsWith("/")) p = p.substring(1);
        if (p.isEmpty()) p = "index-native.html";
        return new File(docroot, p);
    }

    private boolean exists(File f) { return f != null && f.isFile(); }

    /** cegah path traversal keluar docroot */
    private boolean safe(File f) {
        try {
            String root = docroot.getCanonicalPath() + File.separator;
            return f.getCanonicalPath().startsWith(root);
        } catch (IOException ioe) {
            return false;
        }
    }

    private static byte[] readAll(File f) throws IOException {
        FileInputStream in = new FileInputStream(f);
        try {
            byte[] buf = new byte[(int) Math.min(f.length(), Integer.MAX_VALUE - 8)];
            int off = 0;
            while (off < buf.length) {
                int r = in.read(buf, off, buf.length - off);
                if (r < 0) break;
                off += r;
            }
            if (off != buf.length) {
                byte[] out = new byte[off];
                System.arraycopy(buf, 0, out, 0, off);
                return out;
            }
            return buf;
        } finally {
            in.close();
        }
    }

    /** XOR kunci "DragonBall" — port literal LaunchActivity.java:60 (fakta 5.2).
     *  XOR simetris — juga dipakai encodeXor. */
    public static String decodeXor(byte[] data) {
        byte[] key = "DragonBall".getBytes();
        byte[] out = new byte[data.length];
        for (int i = 0; i < data.length; i++) out[i] = (byte) (data[i] ^ key[i % key.length]);
        return new String(out, java.nio.charset.StandardCharsets.UTF_8);
    }

    public static byte[] encodeXor(String s) {
        byte[] src = s.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        byte[] key = "DragonBall".getBytes();
        byte[] out = new byte[src.length];
        for (int i = 0; i < src.length; i++) out[i] = (byte) (src[i] ^ key[i % key.length]);
        return out;
    }

    /* ===== v37 — NORMALISASI SERVERSETTING.JSON =====
     * Kunci `loginserver` = fallback loginClient (main.min.js:
     * RES.getResByUrl("resource/properties/serversetting.json") →
     * loginClient.connectToServer(n.loginserver)) — file cermin CDN lama
     * menunjuk 9528 → ditata ulang ke LOGIN-SERVER (PORT_LOGIN) bila
     * menunjuk 127.0.0.1; tulis kembali ke disk (edit live). Kunci lain
     * (requireSDK dll.) utuh. TIDAK PERNAH throw. */
    /** v37 — normalisasi serversetting.json SAAT BOOT (pola device: file live
     *  di android/data harus menunjuk LOGIN-SERVER sebelum request pertama —
     *  /wire dan kawat game membaca nilai baru sejak detik pertama). */
    static void normalizeServersettingBoot(File docroot) {
        try {
            if (docroot == null) return;
            File f = new File(new File(new File(new File(docroot, "bs"), "resource"),
                    "properties"), "serversetting.json");
            if (!f.isFile()) return;
            normalizeServersetting(readAll(f), f);
        } catch (Throwable ignored) {}
    }

    static byte[] normalizeServersetting(byte[] raw, File diskFile) {
        try {
            LinkedHashMap<String, String> m = LoginServerConfig.mapTop(
                    new String(raw, java.nio.charset.StandardCharsets.UTF_8));
            if (m == null) return raw;
            String ls = m.get("loginserver");
            String nLs = reHost(ls, LoggerCore.PORT_LOGIN);
            if (nLs == null || nLs.equals(ls)) return raw;
            m.put("loginserver", nLs);
            String json = reserialize(m);
            if (json == null) return raw;
            byte[] out = json.getBytes(java.nio.charset.StandardCharsets.UTF_8);
            if (diskFile != null && diskFile.isFile()) {
                writeFileAtomic(diskFile, out);
            }
            LoggerCore.Entry e = new LoggerCore.Entry();
            e.port = LoggerCore.PORT_CONFIG;
            e.kind = "SYS";
            e.method = "NORMALIZE";
            e.status = 0;
            e.bagian = LoggerCore.B_SISTEM;
            e.icon = "\uD83E\uDDFE";   // 🧾
            e.msg = "serversetting.json — normalisasi loginserver\u2192"
                    + LoggerCore.PORT_LOGIN;
            e.durMs = 0;
            LoggerCore.log(e);
            return out;
        } catch (Throwable t) {
            return raw;
        }
    }

    /* ===== v37 — NORMALISASI PORT CONFIG BIN (peta baru, satu sumber kebenaran
     * = konstanta LoggerCore; kawat dibaca native Java — main.min.js TIDAK
     * membaca kunci-kunci ini, getLoginServer datang dari native) =====
     *   url    → ganti host:port 127.0.0.1:<lama> → 127.0.0.1:<PORT_CONFIG>
     *   update → idem (PATH dan query file dipertahankan persis)
     *   loginPort    → PORT_LOGIN (loginClient — URL native getLoginServer)
     *   loginWebPort → PORT_LOGIN (loginchecknative native HttpURLConnection)
     * URL yang TIDAK menunjuk 127.0.0.1 tidak disentuh (maksud owner dihormati).
     * Hasil ditulis kembali atomik ke disk (file di android/data — edit live);
     * log banner SYS sekali saat ada perubahan (request berikutnya: file disk
     * sudah cocok → tanpa log). TIDAK PERNAH throw — gagal = kirim apa adanya. */
    static byte[] normalizeConfigBin(byte[] raw, File diskFile) {
        try {
            LinkedHashMap<String, String> m = LoginServerConfig.mapTop(decodeXor(raw));
            if (m == null) return raw;   // bukan JSON — kirim apa adanya
            boolean changed = false;
            String url = m.get("url");
            String upd = m.get("update");
            String nUrl = reHost(url, LoggerCore.PORT_CONFIG);
            String nUpd = reHost(upd, LoggerCore.PORT_CONFIG);
            if (nUrl != null && !nUrl.equals(url)) { m.put("url", nUrl); changed = true; }
            if (nUpd != null && !nUpd.equals(upd)) { m.put("update", nUpd); changed = true; }
            String want = String.valueOf(LoggerCore.PORT_LOGIN);
            String lp = trimOf(m.get("loginPort"));
            String lw = trimOf(m.get("loginWebPort"));
            if (!want.equals(lp)) { m.put("loginPort", want); changed = true; }
            if (!want.equals(lw)) { m.put("loginWebPort", want); changed = true; }
            if (!changed) return raw;
            String json = reserialize(m);
            if (json == null) return raw;
            byte[] out = encodeXor(json);
            if (diskFile != null && diskFile.isFile()) {
                writeFileAtomic(diskFile, out);
            }
            LoggerCore.Entry e = new LoggerCore.Entry();
            e.port = LoggerCore.PORT_CONFIG_BIN;
            e.kind = "SYS";
            e.method = "NORMALIZE";
            e.status = 0;
            e.bagian = LoggerCore.B_SISTEM;
            e.icon = "\uD83E\uDDFE";   // 🧾
            e.msg = "setting_BS_Android.bin — normalisasi port: url+update\u2192"
                    + LoggerCore.PORT_CONFIG + " \u00b7 loginPort " + LoggerCore.PORT_LOGIN
                    + " \u00b7 loginWebPort " + LoggerCore.PORT_LOGIN;
            e.durMs = 0;
            LoggerCore.log(e);
            return out;
        } catch (Throwable t) {
            return raw;   // jangan pernah gagalkan penyajian config bin
        }
    }

    private static String trimOf(String s) {
        return s == null ? "" : s.trim();
    }

    /** ganti host:port pada URL http://127.0.0.1:<port>/… → 127.0.0.1:<port>
     *  (path + query dipertahankan). URL non-127.0.0.1 / kosong = null (tidak
     *  disentuh). */
    static String reHost(String url, int port) {
        if (url == null) return null;
        String t = url.trim();
        if (!t.startsWith("http://127.0.0.1:")) return null;
        int i = "http://127.0.0.1:".length();
        while (i < t.length() && t.charAt(i) >= '0' && t.charAt(i) <= '9') i++;
        return "http://127.0.0.1:" + port + t.substring(i);
    }

    /** serial ulang map config (urutan kunci dipertahankan — mapTop verbatim).
     *  angka/bool/null = literal, lainnya string. */
    private static String reserialize(LinkedHashMap<String, String> m) {
        try {
            StringBuilder b = new StringBuilder(m.size() * 24 + 16);
            b.append('{');
            boolean first = true;
            for (Map.Entry<String, String> en : m.entrySet()) {
                if (!first) b.append(',');
                first = false;
                b.append('"').append(JsonUtil.esc(en.getKey())).append("\":");
                String v = en.getValue();
                if (v == null) v = "";
                String t = v.trim();
                if (t.matches("-?\\d+(\\.\\d+)?") || "true".equals(t)
                        || "false".equals(t) || "null".equals(t)) {
                    b.append(t);
                } else {
                    b.append('"').append(JsonUtil.esc(v)).append('"');
                }
            }
            b.append('}');
            return b.toString();
        } catch (Throwable t) {
            return null;
        }
    }

    private static void writeFileAtomic(File f, byte[] data) {
        FileOutputStream fo = null;
        try {
            File tmp = new File(f.getAbsolutePath() + ".norm.tmp");
            fo = new FileOutputStream(tmp);
            fo.write(data);
            fo.flush();
            fo.getFD().sync();
            fo.close();
            fo = null;
            if (!tmp.renameTo(f)) tmp.delete();
        } catch (Throwable t) {
            if (fo != null) try { fo.close(); } catch (Exception ignored) {}
        }
    }

    /** preview body request: teks apa adanya (cap BODY_PREVIEW_MAX), biner kompakt */
    static String preview(byte[] data) {
        int n = Math.min(data.length, LoggerCore.BODY_PREVIEW_MAX);
        boolean binary = false;
        for (int i = 0; i < n; i++) {
            int c = data[i] & 0xff;
            if (c == 0 || (c < 0x09) || (c > 0x0d && c < 0x20 && c != 0x1b)) { binary = true; break; }
        }
        if (binary) {
            return "[bin " + data.length + " B] " + hex(data, Math.min(n, 64));
        }
        StringBuilder b = new StringBuilder(n);
        b.append(new String(data, 0, n, java.nio.charset.StandardCharsets.UTF_8));
        if (data.length > n) b.append("…[+").append(data.length - n).append("B]");
        return b.toString();
    }

    static String hex(byte[] data, int n) {
        StringBuilder b = new StringBuilder(n * 2);
        for (int i = 0; i < n; i++) {
            b.append(String.format("%02x", data[i] & 0xff));
        }
        return b.toString();
    }
}
