package com.db.local.server;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.Socket;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Listener 4000 (fallback 4001 bila bind gagal) — logger/monitoring port 4000.
 *
 * CONSOLE v29 — FORMATTER v20 FORMAT v7 ERUDA-TIRU (Bagian 85, kata owner:
 * "INI LOG HARUS NATURAL BUKAN DI DIKTE!!" + "CONTOHLAH ITU ERUDA KALAU DIA
 * ITU GIMANA LOG NYA!!"). Evolusi console v13..v28 (semua arahan lama tetap):
 * raw server log, rincian LANGSUNG tampil tanpa klik, NOL referensi internal,
 * tombol tetap 4 (cari, filter error, salin, jeda).
 * FORMAT v5 (tetap): R15 SATU ALUR NOL TAB; identitas server DI BARIS
 * KEJADIANNYA (emoji peta + port); R16 TEKS = KATA SERVER NOL PARAFRASE;
 * R18 BOOT = 1 baris "up" + ↳ detail; tag ERROR merah HANYA dari field
 * `level` LoggerCore; N3/N4/N5/R19 dicabut (Bagian 83).
 * FORMAT v7 TAMBAHAN (R25–R30 Bagian 85 — prinsip eruda, "bukan jiplak tapi
 * tiru"):
 *  1. R25 BARIS NETWORK = NAMA FILE: host 127.0.0.1 TIDAK dicetak ulang
 *     (port sudah di chip), query acak dibuang (?rnd=, ?v=0.…, t= engine.io);
     yang DITINGGAL karena bermakna: host luar penuh, ?v= versi nyata
 *     (all.zip?v=11011390, index-native.html?v=202109150935), sid= sesi.
 *  2. R26 PENGULANGAN IDENTIK = ×N (path+status+size sama → SATU baris,
 *     rentang ms "2–3 ms"; kartu live di-update di tempat, pola console
 *     browser "repeated").
 *  3. R27 CHATTER SEJENIS BERURUTAN = SATU BARIS, ISI APA ADANYA (nama·angka
 *     entri asli, NOL kata baru): script load, seed, lifecycle, extract.
 *  4. R28 FRAME ENGINE.IO per sesi digabung SATU baris di detik selesai
 *     ("open 103 B · upgrade WS 101 · POST 2 B · GET 448 B · noop 6 B —
 *     upgrade selesai"); paket bermakna tetap baris sendiri (EVENT 42,
 *     ACK WS).
 *  5. R29 (dex v29) DITKTE DIHAPUS DARI SUMBER: ekor narasi "pola socket
 *     GAME … loading macet di sini" tidak pernah dikirim lagi — yang tampil
 *     fakta ukuran server sendiri (umur/diterima/dikirim/upgrade WS).
 *  6. R30 TAMPILAN: kolom monospace; status berwarna (200 abu · 101 biru ·
 *     404 MERAH + nama file merah); SATU ALUR TETAP (R15); ↳ terbuka (R13);
 *     SALIN = PERSIS teks render; ERROR merah HANYA dari field level.
 *  7. NOL narasi formatter: tidak ada kalimat analisis karangan — yang tampil
 *     cuma fakta entri NDJSON (eruda tidak pernah menulis kalimat analisis).
 * Routing:
 *   GET /                    → monitor site dari android/data/server/monitor/
 *                              (index.html — file LIVE, owner edit tanpa rebuild);
 *                              file belum ada → dashboard embedded fallback
 *   GET /monitor.css         → css monitor dari disk (fallback: tidak ada = 404 —
 *                              embedded tak butuh file terpisah)
 *   GET /monitor.js          → js monitor dari disk (fallback: tidak ada = 404)
 *   GET /wire                → JSON kamus kawat RE (config bin + serverList +
 *                              serversetting vs konstanta port — jawab
 *                              "sampai mana dan apa kurang" untuk KAWAT)
 *   GET /stats               → JSON counter per port + dropped + status disk NDJSON
 *   GET /health              → JSON status bind + ekstraksi + disk
 *   GET /logs?mode=all|port&port=P&limit=N&since=SEQ
 *                            → mode ALL/PORT, kronologis naik, INCREMENTAL via since
 *   GET /download            → JSON daftar file arsip NDJSON
 *   GET /download?latest=1   → unduh file arsip terbaru
 *   GET /download?file=NAME  → unduh file arsip tertentu (nama tervalidasi)
 *   GET /crash               → daftar + isi laporan crash terbaru
 * Request milik logger TIDAK disimpan ke buffer (countSelf saja — anti-pollution).
 */
public final class LoggerHandler implements HttpWorker.Handler {
    private final int port;

    public LoggerHandler(int port) { this.port = port; }

    @Override
    public boolean handle(HttpWorker.Request req, OutputStream out, Socket sock) throws IOException {
        long t0 = System.currentTimeMillis();
        String p = req.path;
        Map<String, String> h;
        byte[] body;
        int status;

        if ("/".equals(p) || "".equals(p)) {
            // v37 — MONITOR SITE DARI DISK (android/data/server/monitor/) —
            // arahan owner: "index html dan kawannya dari debug monitor ini
            // pindah ke android/data". File disk diutamakan (edit live tanpa
            // rebuild dex); file belum ada → embedded fallback (dex tetap jalan).
            byte[] mf = monitorFile("index.html");
            status = 200;
            if (mf != null) {
                h = HttpWorker.baseHeaders("text/html; charset=utf-8");
                body = mf;
            } else {
                h = HttpWorker.baseHeaders("text/html; charset=utf-8");
                body = HttpWorker.text(dashboardHtml());
            }
        } else if ("/monitor.css".equals(p)) {
            byte[] mf = monitorFile("monitor.css");
            if (mf == null) {
                status = 404;
                h = HttpWorker.baseHeaders("application/json");
                body = HttpWorker.text("{\"error\":\"monitor/monitor.css tidak ada di android/data — embedded fallback tidak butuh file ini\"}");
            } else {
                status = 200;
                h = HttpWorker.baseHeaders("text/css; charset=utf-8");
                body = mf;
            }
        } else if ("/monitor.js".equals(p)) {
            byte[] mf = monitorFile("monitor.js");
            if (mf == null) {
                status = 404;
                h = HttpWorker.baseHeaders("application/json");
                body = HttpWorker.text("{\"error\":\"monitor/monitor.js tidak ada di android/data — embedded fallback tidak butuh file ini\"}");
            } else {
                status = 200;
                h = HttpWorker.baseHeaders("text/javascript; charset=utf-8");
                body = mf;
            }
        } else if ("/wire".equals(p)) {
            status = 200;
            h = HttpWorker.baseHeaders("application/json");
            body = HttpWorker.text(wireJson());
        } else if ("/stats".equals(p)) {
            status = 200;
            h = HttpWorker.baseHeaders("application/json");
            body = HttpWorker.text(LoggerCore.statsJson());
        } else if ("/health".equals(p)) {
            status = 200;
            h = HttpWorker.baseHeaders("application/json");
            body = HttpWorker.text(LoggerCore.healthJson());
        } else if ("/logs".equals(p)) {
            int[] lim = {200};        // limit
            long[] since = {0};
            int[] portFilter = {0};
            parseLogsParams(req, lim, since, portFilter);
            status = 200;
            h = HttpWorker.baseHeaders("application/json");
            body = HttpWorker.text(logsJson(lim[0], since[0], portFilter[0]));
        } else if ("/download".equals(p)) {
            return handleDownload(req, out, t0);
        } else if ("/crash".equals(p)) {
            // v17 — daftar + isi laporan crash terbaru (banner merah console)
            status = 200;
            h = HttpWorker.baseHeaders("application/json");
            body = HttpWorker.text(crashJson());
        } else {
            status = 404;
            h = HttpWorker.baseHeaders("application/json");
            body = HttpWorker.text("{\"error\":\"gunakan / , /stats , /health , /logs?mode=all|port&port=..&limit=N&since=SEQ , /download , /crash\"}");
        }

        h.put("Access-Control-Allow-Origin", "*");
        HttpWorker.writeResponse(out, status, status == 200 || status == 400 ? "OK" : "Not Found",
                h, body, req.isHead());
        // anti-pollution (Bagian 18): request logger hanya counter, TIDAK masuk buffer
        LoggerCore.countSelf(port, req.body.length, body.length, status >= 400);
        return true;
    }

    private boolean handleDownload(HttpWorker.Request req, OutputStream out, long t0) throws IOException {
        Map<String, String> h = HttpWorker.baseHeaders("application/json");
        h.put("Access-Control-Allow-Origin", "*");
        byte[] body;
        int status;
        if (req.q("latest") != null) {
            File f = DiskWriter.newestFile();
            if (f == null) { status = 404; body = HttpWorker.text("{\"error\":\"belum ada arsip\"}"); }
            else return serveFile(f, out, t0, req);
        } else if (req.q("file") != null) {
            File f = DiskWriter.fileByName(req.q("file"));
            if (f == null) { status = 404; body = HttpWorker.text("{\"error\":\"file tidak ditemukan\"}"); }
            else return serveFile(f, out, t0, req);
        } else {
            status = 200;
            body = HttpWorker.text(DiskWriter.listJson());
        }
        HttpWorker.writeResponse(out, status, status == 200 ? "OK" : "Not Found", h, body, req.isHead());
        LoggerCore.countSelf(port, req.body.length, body.length, status >= 400);
        return true;
    }

    private boolean serveFile(File f, OutputStream out, long t0, HttpWorker.Request req) throws IOException {
        Map<String, String> h = HttpWorker.baseHeaders("application/x-ndjson");
        h.put("Access-Control-Allow-Origin", "*");
        h.put("Content-Disposition", "attachment; filename=\"" + f.getName() + "\"");
        h.remove("Connection");
        h.put("Connection", "close");
        byte[] buf = new byte[(int) Math.min(f.length(), Integer.MAX_VALUE - 8)];
        FileInputStream in = new FileInputStream(f);
        try {
            int off = 0;
            while (off < buf.length) {
                int r = in.read(buf, off, buf.length - off);
                if (r < 0) break;
                off += r;
            }
            byte[] data = (off == buf.length) ? buf : java.util.Arrays.copyOf(buf, off);
            HttpWorker.writeResponse(out, 200, "OK", h, data, false);
            LoggerCore.countSelf(port, req.body.length, data.length, false);
        } finally {
            in.close();
        }
        return false; // Connection: close — tutup koneksi
    }

    /* ===== v37 — MONITOR SITE DARI ANDROID/DATA (arahan owner: "index html
     * dan kawannya dari debug monitor ini pindah ke android/data") =====
     * File hidup di <serverRoot>/monitor/ (index.html · monitor.css ·
     * monitor.js) — owner edit live TANPA rebuild dex. Sumber file = folder
     * monitor-site/ repo (disisipkan ke assets/server_root/monitor/ di build
     * APK mod → ekstraksi otomatis ke android/data). Dex hanya menyaji dari
     * disk; embedded dashboardHtml() tetap ada sebagai fallback bila folder
     * belum ada (dex baru di device lama). Nama file TIDAK dari input user
     * (dipanggil dengan konstanta) — bebas path traversal. */
    private byte[] monitorFile(String name) {
        try {
            String root = LoggerCore.serverRootPath;
            if (root == null || root.isEmpty()) return null;
            File f = new File(new File(root, "monitor"), name);
            if (!f.isFile()) return null;
            return readAll(f);
        } catch (Throwable t) {
            return null;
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

    /* ===== v37 — KAMUS KAWAT (panel RE "sampai mana dan apa kurang" untuk
     * KAWAT — sumber: file LIVE di android/data vs konstanta dex) =====
     * main.min.js TSSocketClient (terverifikasi biner — Bagian 93.4):
     *   loginClient   → native getLoginServer() = loginServer + loginPort
     *                   (fallback serversetting.json loginserver)
     *   mainClient    → serverItem.url (ACK GetServerList)
     *   chatClient    → serverItem.chaturl (diisi ACK registChat _chatServerUrl)
     *   dungeonClient → serverItem.dungeonurl (ditimpa ACK enterGame
     *                   myTeamServerSocketUrl bila ada)
     * loginWebPort/loginPort = kunci NATIVE (tidak dibaca main.min.js) — kini
     * dua-duanya 5051 = LOGIN-SERVER, kebingungan nama hilang. */
    private String wireJson() {
        StringBuilder b = new StringBuilder(1024);
        b.append("{\"kamus\":{");
        // config bin (file live di disk) — sumber url/update/loginPort/loginWebPort
        LinkedHashMap<String, String> cfg = configBinLive();
        b.append("\"CONFIG-SERVER\":{\"port\":").append(LoggerCore.PORT_CONFIG)
         .append(",\"kawat\":\"config bin url+update (dibaca native Java)\",\"nilai\":{\"url\":\"")
         .append(JsonUtil.esc(strOf(cfg, "url")))
         .append("\",\"update\":\"").append(JsonUtil.esc(strOf(cfg, "update")))
         .append("\"}}");
        b.append(",\"LOGIN-SERVER\":{\"port\":").append(LoggerCore.PORT_LOGIN)
         .append(",\"kawat\":\"loginClient (TSSocketClient login-server) = native getLoginServer loginServer+loginPort; loginchecknative native = loginServer+loginWebPort\",\"nilai\":{\"loginServer\":\"")
         .append(JsonUtil.esc(strOf(cfg, "loginServer")))
         .append("\",\"loginPort\":\"").append(JsonUtil.esc(strOf(cfg, "loginPort")))
         .append("\",\"loginWebPort\":\"").append(JsonUtil.esc(strOf(cfg, "loginWebPort")))
         .append("\",\"serversetting.loginserver\":\"").append(JsonUtil.esc(serversettingLoginserver()))
         .append("\"}}");
        LinkedHashMap<String, String> si = serverItemLive();
        b.append(",\"MAIN-SERVER\":{\"port\":").append(LoggerCore.PORT_MAIN)
         .append(",\"kawat\":\"mainClient (TSSocketClient main-server) — serverItem.url ACK GetServerList\",\"nilai\":{\"url\":\"")
         .append(JsonUtil.esc(strOf(si, "url")))
         .append("\"}}");
        b.append(",\"CHAT-SERVER\":{\"port\":").append(LoggerCore.PORT_CHAT)
         .append(",\"kawat\":\"chatClient (TSSocketClient chat-server) — serverItem.chaturl = ACK registChat _chatServerUrl\",\"nilai\":{\"chaturl\":\"")
         .append(JsonUtil.esc(strOf(si, "chaturl")))
         .append("\"}}");
        b.append(",\"DUNGEON-SERVER\":{\"port\":").append(LoggerCore.PORT_DUNGEON)
         .append(",\"kawat\":\"dungeonClient (TSSocketClient dungeon-server) — serverItem.dungeonurl; ditimpa ACK enterGame myTeamServerSocketUrl\",\"nilai\":{\"dungeonurl\":\"")
         .append(JsonUtil.esc(strOf(si, "dungeonurl")))
         .append("\"}}");
        b.append(",\"CONFIG-BIN\":{\"port\":").append(LoggerCore.PORT_CONFIG_BIN)
         .append(",\"kawat\":\"assets config_BS.properties (APK) → setting_BS_Android.bin\",\"nilai\":{}}");
        b.append(",\"SDK-SERVER\":{\"port\":").append(LoggerCore.PORT_SDK)
         .append(",\"kawat\":\"assets QHinfo (APK)\",\"nilai\":{}}");
        b.append(",\"LOGGER\":{\"port\":").append(LoggerCore.PORT_LOGGER)
         .append(",\"kawat\":\"dashboard debug (fallback 4001) — monitor site = android/data/server/monitor/\",\"nilai\":{}}");
        b.append("},\"binds\":{");
        boolean first = true;
        synchronized (LoggerCore.BINDS) {
            for (Map.Entry<String, String> en : LoggerCore.BINDS.entrySet()) {
                if (!first) b.append(',');
                first = false;
                b.append('"').append(JsonUtil.esc(en.getKey())).append("\":\"")
                 .append(JsonUtil.esc(en.getValue())).append('"');
            }
        }
        b.append("}}");
        return b.toString();
    }

    /** config bin LIVE (disk) — decode XOR; file tidak ada → map kosong. */
    private LinkedHashMap<String, String> configBinLive() {
        try {
            String root = LoggerCore.serverRootPath;
            File f = new File(new File(new File(new File(root, "bs"), "db"), "android"),
                    "setting_BS_Android.bin");
            if (!f.isFile()) return new LinkedHashMap<>();
            LinkedHashMap<String, String> m = LoginServerConfig.mapTop(
                    StaticHandler.decodeXor(readAll(f)));
            return m == null ? new LinkedHashMap<>() : m;
        } catch (Throwable t) {
            return new LinkedHashMap<>();
        }
    }

    /** serversetting.json LIVE — kunci loginserver (fallback loginClient). */
    private String serversettingLoginserver() {
        try {
            String root = LoggerCore.serverRootPath;
            File f = new File(new File(new File(new File(root, "bs"), "resource"),
                    "properties"), "serversetting.json");
            if (!f.isFile()) return "";
            LinkedHashMap<String, String> m = LoginServerConfig.mapTop(
                    new String(readAll(f), java.nio.charset.StandardCharsets.UTF_8));
            return m == null ? "" : (m.get("loginserver") == null ? "" : m.get("loginserver"));
        } catch (Throwable t) {
            return "";
        }
    }

    /** serverItem LIVE dari login-server/GetServerList.json — url/chaturl/
     *  dungeonurl (pencarian substring pertama — bentuk file owner bebas). */
    private LinkedHashMap<String, String> serverItemLive() {
        LinkedHashMap<String, String> out = new LinkedHashMap<>();
        try {
            String root = LoggerCore.serverRootPath;
            File f = new File(new File(root, "login-server"), "GetServerList.json");
            if (!f.isFile()) return out;
            String s = new String(readAll(f), java.nio.charset.StandardCharsets.UTF_8);
            for (String k : new String[]{"url", "chaturl", "dungeonurl"}) {
                java.util.regex.Matcher m = java.util.regex.Pattern
                        .compile("\"" + k + "\"\\s*:\\s*\"([^\"]*)\"").matcher(s);
                if (m.find()) out.put(k, m.group(1));
            }
        } catch (Throwable ignored) {}
        return out;
    }

    private static String strOf(LinkedHashMap<String, String> m, String k) {
        if (m == null) return "";
        String v = m.get(k);
        return v == null ? "" : v;
    }

    private void parseLogsParams(HttpWorker.Request req, int[] lim, long[] since, int[] portFilter) {
        lim[0] = 500;
        try {
            if (req.q("limit") != null) lim[0] = Integer.parseInt(req.q("limit"));
        } catch (NumberFormatException nfe) { lim[0] = 500; }
        lim[0] = Math.max(0, Math.min(lim[0], LoggerCore.GLOBAL_CAP));
        try {
            if (req.q("since") != null) since[0] = Long.parseLong(req.q("since"));
        } catch (NumberFormatException nfe) { since[0] = 0; }
        try {
            if (req.q("port") != null) portFilter[0] = Integer.parseInt(req.q("port"));
        } catch (NumberFormatException nfe) { portFilter[0] = 0; }
    }

    private String logsJson(int limit, long since, int portFilter) {
        String mode = "all";
        ArrayList<LoggerCore.Entry> list;
        long oldest = 0;
        long dropped = LoggerCore.droppedGlobal;
        int portIdx = 7;   // v37: slot LOGGER (default bila port tidak dikenal)
        if (portFilter == LoggerCore.PORT_CONFIG_BIN) portIdx = 0;
        else if (portFilter == LoggerCore.PORT_CONFIG) portIdx = 1;
        else if (portFilter == LoggerCore.PORT_LOGIN) portIdx = 2;
        else if (portFilter == LoggerCore.PORT_MAIN) portIdx = 3;
        else if (portFilter == LoggerCore.PORT_CHAT) portIdx = 4;
        else if (portFilter == LoggerCore.PORT_DUNGEON) portIdx = 5;
        else if (portFilter == LoggerCore.PORT_SDK) portIdx = 6;
        else if (portFilter == LoggerCore.PORT_LOGGER) portIdx = 7;
        if (portFilter != 0) {
            mode = "port";
            list = LoggerCore.latestPort(portFilter, limit, since);
            oldest = LoggerCore.oldestPortSeq(portFilter);
            dropped = LoggerCore.droppedPort[portIdx];
        } else {
            list = LoggerCore.latestGlobal(limit, since);
            oldest = LoggerCore.oldestGlobalSeq();
        }
        // gap ALL  : ada entri global sebelum oldest yang tidak terlihat client
        // gap PORT : hanya bila ring buffer port itu pernah meluap (droppedPort>0)
        boolean gap = portFilter != 0
                ? LoggerCore.droppedPort[portIdx] > 0 && oldest > 0 && oldest > since + 1
                : oldest > 0 && oldest > since + 1;
        long seqOldest = list.isEmpty() ? 0 : list.get(0).seq;
        long seqNewest = list.isEmpty() ? since : list.get(list.size() - 1).seq;
        StringBuilder b = new StringBuilder(96 + list.size() * 320);
        b.append("{\"mode\":\"").append(mode).append('"');
        if (portFilter > 0) b.append(",\"port\":").append(portFilter);
        b.append(",\"count\":").append(list.size())
         .append(",\"gap\":").append(gap)
         .append(",\"droppedGlobal\":").append(LoggerCore.droppedGlobal)
         .append(",\"droppedPort\":").append(dropped)
         .append(",\"seqOldest\":").append(seqOldest)
         .append(",\"seqNewest\":").append(seqNewest)
         .append(",\"disk\":").append(DiskWriter.statsJson())
         .append(",\"order\":\"kronologis naik (lama → baru)\",\"entries\":[");
        for (int i = 0; i < list.size(); i++) {
            if (i > 0) b.append(',');
            b.append(list.get(i).toJson());
        }
        b.append("]}");
        return b.toString();
    }

    /**
     * JSON laporan crash: daftar file crash-*.txt di logs/ + isi file
     * terbaru (cap 30000 karakter). Dipakai banner CRASH console.
     */
    private String crashJson() {
        StringBuilder b = new StringBuilder(512);
        b.append("{\"dir\":\"");
        File dir = new File(LoggerCore.serverRootPath, "logs");
        b.append(JsonUtil.esc(dir.getAbsolutePath())).append("\",\"files\":[");
        File newest = null;
        java.util.ArrayList<String> names = new java.util.ArrayList<>();
        File[] fs = dir.listFiles();
        if (fs != null) {
            for (File f : fs) {
                String n = f.getName();
                if (f.isFile() && n.startsWith("crash-") && n.endsWith(".txt")) {
                    names.add(n);
                    if (newest == null || n.compareTo(newest.getName()) > 0) newest = f;
                }
            }
            java.util.Collections.sort(names);
        }
        for (int i = 0; i < names.size(); i++) {
            if (i > 0) b.append(',');
            b.append('"').append(JsonUtil.esc(names.get(i))).append('"');
        }
        b.append("],\"latest\":");
        if (newest == null) {
            b.append("null");
        } else {
            String txt = readTextCap(newest, 30000);
            b.append("{\"name\":\"").append(JsonUtil.esc(newest.getName()))
             .append("\",\"bytes\":").append(newest.length())
             .append(",\"text\":\"").append(JsonUtil.esc(txt)).append("\"}");
        }
        b.append('}');
        return b.toString();
    }

    private static String readTextCap(File f, int cap) {
        try {
            java.io.FileInputStream in = new java.io.FileInputStream(f);
            try {
                int n = (int) Math.min(f.length(), cap);
                byte[] buf = new byte[n];
                int off = 0;
                while (off < n) {
                    int r = in.read(buf, off, n - off);
                    if (r < 0) break;
                    off += r;
                }
                return new String(buf, 0, off, java.nio.charset.StandardCharsets.UTF_8);
            } finally {
                in.close();
            }
        } catch (Throwable t) {
            return "(read failed: " + t + ")";
        }
    }

    /* ======================================================================
     * CONSOLE v30 — FORMAT BARIS CONTROL OWNER (CONTOH LOG):
     *     HH:MM [ BAGIAN ] icon pesan
     * BANNER v30 = SATU BARIS PER SERVER (kata owner: "pisahkan tiap server
     * pakai banner agar jelas") — font diperkecil ("UKURAN FONT DI PERKECIL
     * !!"), garis batas per baris kartu .ln jelas ("GARIS BATAS PERLINE
     * JEELAAAASSS"), detail fakta LANGSUNG tampil tanpa klik ("JANGAN
     * PERNAH KLIK UNTUK DETAIL WAJIB RINCI DETAIL LANGSUNG TANPA KLIK !!!").
     * ENAM TAG per baris: SISTEM · SDK-SERVER · LOGIN-SERVER · MAIN-SERVER ·
     * CHAT-SERVER · DUNGEON-SERVER — SATU garis waktu kronologis, TANPA blok
     * per server (kenyataan: baris lintas server berseling — kata owner:
     * "kenyataan gak akan mgkin log bisa urut sesuai server").
     * PORT hanya di BANNER paling atas, SEKALI (kata owner persis).
     * IKON = 25 ikon sistem game (tutup) dari field `icon` NDJSON — dashboard
     * TIDAK menebak. TEKS = field `msg` NDJSON apa adanya (kata server +
     * kamus main.min.js); baris arsip LAMA (tanpa msg) memakai render lawas
     * (mainText/emojiOf — tetap ada di bawah sebagai FALLBACK).
     * NOL penggabungan (×N/chatter/frame digabung dicabut), NOL kalimat
     * karangan. Toolbar tetap: cari, filter error, salin (= teks render),
     * jeda. Baris diklik = detail fakta (extra/preview/stack).
     * ====================================================================== */

    private String dashboardHtml() {
        StringBuilder b = new StringBuilder(30000);
        b.append("<!DOCTYPE html><html><head><meta charset='utf-8'>\n")
         .append("<meta name='viewport' content='width=device-width,initial-scale=1'>\n")
         .append("<title>DB LOCAL SERVER — server log</title>\n")
         .append("<style>\n")
         .append("*{box-sizing:border-box}\n")
         .append("html,body{height:100%}\n")
         .append("body{font-family:'Inter','Segoe UI',system-ui,-apple-system,sans-serif;background:#04070c;color:#dce6f1;margin:0;font-size:12px;line-height:1.55;display:flex;flex-direction:column;user-select:text;-webkit-user-select:text}\n")
         .append("body::before{content:'';position:fixed;inset:0;pointer-events:none;z-index:0;background:radial-gradient(640px 320px at 10% -8%,rgba(61,220,132,.07),transparent 60%),radial-gradient(700px 340px at 96% -10%,rgba(79,195,221,.05),transparent 60%)}\n")
         .append(".ic{width:14px;height:14px;flex:none;display:inline-block;vertical-align:-2.5px}\n")
         .append("#hdr{position:relative;z-index:2;padding:10px 18px;background:rgba(8,14,22,.92);border-bottom:1px solid #16222f;box-shadow:0 6px 24px rgba(0,0,0,.4)}\n")
         .append("#hdr::after{content:'';position:absolute;left:0;right:0;bottom:-1px;height:1px;background:linear-gradient(90deg,transparent,rgba(61,220,132,.5),transparent)}\n")
         .append("#l1{display:flex;align-items:center;gap:10px;flex-wrap:wrap}\n")
         .append("#logo{width:40px;height:40px;border-radius:11px;display:inline-flex;align-items:center;justify-content:center;color:#3ddc84;background:linear-gradient(145deg,#0b2416,#071409);border:1px solid #1f5c37;box-shadow:0 0 16px rgba(61,220,132,.35),inset 0 0 10px rgba(61,220,132,.12);flex:none}\n")
         .append("#logo .ic{width:22px;height:22px;vertical-align:0}\n")
         .append("#dot{width:9px;height:9px;border-radius:50%;background:#3ddc84;box-shadow:0 0 10px rgba(61,220,132,.9);animation:pl 2.4s ease-in-out infinite;flex:none}\n")
         .append("@keyframes pl{50%{opacity:.35}}\n")
         .append("#title{font-weight:800;font-size:15px;letter-spacing:.4px}\n")
         .append("#ver{font-family:monospace;color:#3ddc84;border:1px solid #1f5c37;border-radius:7px;padding:1px 8px;font-size:12px}\n")
         .append("#versub{color:#55677a;font-size:11.5px}\n")
         .append("#sp{flex:1}\n")
         .append("#qwrap{display:inline-flex;align-items:center;gap:6px;color:#55677a}\n")
         .append("input{background:#0a121b;border:1px solid #1b2836;color:#dce6f1;border-radius:8px;padding:6px 10px;font-size:12.5px;min-width:120px;max-width:220px;outline:none}\n")
         .append("input:focus{border-color:#2a5c40}\n")
         .append("button.ib{width:34px;height:34px;border-radius:9px;border:1px solid #1b2836;background:#0a121b;color:#93a7b9;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0}\n")
         .append("button.ib:hover{border-color:#2a5c40;color:#cfe0ef}\n")
         .append("button.ib.erron{border-color:#ff5d5d;color:#ff5d5d;background:#150b0e}\n")
         .append("#stream{position:relative;z-index:1;flex:1;overflow-y:auto;padding:14px 18px 20px}\n")
         .append("#stream::-webkit-scrollbar{width:10px}\n")
         .append("#stream::-webkit-scrollbar-track{background:transparent}\n")
         .append("#stream::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#223143,#16212e);border-radius:6px;border:2px solid #04070c}\n")
         .append("#banner{border:1px solid #1f5c37;border-radius:10px;background:linear-gradient(180deg,#0a1410,#081009);box-shadow:0 0 26px rgba(61,220,132,.14);padding:9px 14px;margin:0 0 10px;font-family:'JetBrains Mono','Roboto Mono',Menlo,Consolas,'Droid Sans Mono',monospace;font-size:11px;line-height:1.7;white-space:pre-wrap;word-break:break-word}\n")
         .append("#banner .b1{font-weight:800;font-size:12px;color:#a9efc6}\n")
         .append("#banner .b2{color:#7f97ac}\n")
         .append("#banner .bt{color:#cfe0ef}\n")
         .append("#banner .bp{color:#3ddc84}\n")
         .append("#banner .bi{color:#55677a}\n")
         .append("#wire{margin-top:6px;border-top:1px dashed #1f3d2b;padding-top:6px;font-size:10px;line-height:1.8}\n")
         .append("#wire .wl{white-space:pre-wrap}\n")
         .append("#wire .wok{color:#3ddc84}\n")
         .append("#wire .wna{color:#55677a}\n")
         .append("#wire .wk{color:#cfe0ef}\n")
         .append(".ln{position:relative;background:linear-gradient(180deg,#0a121b,#091017);border:1px solid #1e2d3d;border-left:3px solid #2a3a4c;border-radius:7px;padding:5px 10px 5px 11px;margin-bottom:5px;transition:border-color .15s}\n")
         .append(".ln:hover{border-color:#223142}\n")
         .append(".ln.dim{opacity:.55}\n")
         .append(".ln.g{border-left-color:#3ddc84}\n")
         .append(".ln.r{border-left-color:#ff5d5d;background:linear-gradient(180deg,#150b0e,#100a0c);border-color:#3a2026}\n")
         .append(".ln.y{border-left-color:#e0b34d}\n")
         .append(".ev{color:#dce6f1;font-family:'JetBrains Mono','Roboto Mono',Menlo,Consolas,'Droid Sans Mono',monospace;font-size:11.5px;white-space:pre-wrap;word-break:break-word}\n")
         .append(".ev .tm{color:#55677a;font-weight:600}\n")
         .append(".ev .bg{font-weight:800}\n")
         .append(".ev .em{color:#e8f0f8}\n")
         .append(".ev .sub{display:block;color:#93a7b9;font-size:10.5px;line-height:1.5;border-left:2px solid #223143;padding-left:8px;margin:3px 0 0 12px}\n")
         .append(".ev.r{color:#ffb3b3}\n")
         .append(".ev.r .em{color:#ffd3d3}\n")
         .append(".dtl{margin-top:6px;display:flex;flex-direction:column;gap:3px;max-height:420px;overflow-y:auto}\n")
         .append(".dtl::-webkit-scrollbar{width:8px;height:8px}\n")
         .append(".dtl::-webkit-scrollbar-thumb{background:#223143;border-radius:5px}\n")
         .append(".dl{font-family:'JetBrains Mono','Roboto Mono',Menlo,Consolas,'Droid Sans Mono',monospace;font-size:10.5px;color:#93a7b9;white-space:pre-wrap;word-break:break-word;border-left:2px solid #1b2836;padding:1px 0 1px 8px;margin-left:2px}\n")
         .append("#cursor{display:inline-block;width:8px;height:14px;background:#3ddc84;vertical-align:-2px;animation:bl 1.1s step-end infinite;box-shadow:0 0 8px rgba(61,220,132,.6)}\n")
         .append("@keyframes bl{50%{opacity:0}}\n")
         .append("#pausemark{color:#64778a;font-style:italic}\n")
         .append("#crashbn .ch{color:#ff5d5d;font-weight:800;padding:10px 18px 0}\n")
         .append("#crashbn .cd{color:#c98a8a;padding:2px 18px;font-size:12px}\n")
         .append("#crashbn pre{color:#e8b8b8;background:#120a0c;margin:4px 18px 10px;padding:10px;border:1px solid #3a2026;border-radius:8px;max-height:300px;overflow:auto;font-size:11.5px;white-space:pre-wrap}\n")
         .append(".nt{margin:0 18px 8px;padding:8px 12px;border-radius:9px;font-size:12px;border:1px solid}\n")
         .append(".nt-w{border-color:#5c4a1f;background:#141008;color:#e0c98a}\n")
         .append(".nt-e{border-color:#3a2026;background:#150b0e;color:#ff8484}\n")
         .append("#ftr{position:relative;z-index:2;padding:9px 18px;border-top:1px solid #16222f;background:rgba(8,14,22,.94);display:flex;gap:8px;align-items:center;box-shadow:0 -6px 24px rgba(0,0,0,.4)}\n")
         .append("#sum{color:#64778a;font-size:10.5px;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n")
         .append("#sum b{color:#cfe0ef;font-weight:700}\n")
         .append("@media(max-width:680px){#stream{padding:10px 10px 14px}#hdr{padding:9px 12px}#ftr{padding:8px 12px}#versub{display:none}.ln{padding:4px 8px;border-radius:7px}.ev{font-size:10.5px}.ev .sub{font-size:9.5px;margin-left:8px}#banner{padding:8px 11px;font-size:10px}#banner .b1{font-size:11px}input{min-width:70px;max-width:150px}}\n")
         .append("</style></head><body>\n")

         .append("<div id=hdr><div id=l1>")
         .append("<span id=logo><span data-ic=flame></span></span><span id=dot></span>")
         .append("<span id=title>DB LOCAL SERVER</span><span id=ver>v37</span><span id=versub>· com.db.local · kamus main.min.js · monitor = android/data/server/monitor/</span>")
         .append("<span id=sp></span>")
         .append("<label id=qwrap><span data-ic=search></span><input id=q placeholder='cari…'></label>")
         .append("<button id=errf class=ib title='Filter: tampil warn/error saja'></button>")
         .append("<button id=copy class=ib title='Salin log — tempel ke chat dev'></button>")
         .append("<button id=pause class=ib title='Jeda / lanjut pembaruan otomatis'></button>")
         .append("</div></div>\n")

         .append("<div id=crashbn></div>\n")
         .append("<div id=notices></div>\n")
         .append("<div id=stream>")
         // BANNER v37 — KAMUS MAIN.MIN.JS (peta port baru arahan owner):
        //   #CONFIG-BIN 9527 : AKTIF       (setting_BS_Android.bin)
        //   #CONFIG-SERVER 5050 : AKTIF    (config bin url+update: halaman + upgrade)
        //   #LOGIN-SERVER 5051 : AKTIF     (loginClient — loginPort + loginWebPort)
        //   #MAIN-SERVER 5052 : AKTIF      (mainClient — serverItem.url)
        //   #CHAT-SERVER 5053 : AKTIF      (chatClient — serverItem.chaturl)
        //   #DUNGEON-SERVER 5054 : AKTIF   (dungeonClient — serverItem.dungeonurl)
        //   #SDK-SERVER 9530 : AKTIF       (QHinfo)
        //   #LOGGER 4000 : AKTIF           (monitor site = android/data/server/monitor/)
        .append("<div id=banner><div class=b1>🚀 com.db.local · natural · MOD-LOCALSERVER v37</div><div class=b2>"
            + "#<span class=bt>CONFIG-BIN</span> <span class=bp>9527</span> : <span class=bp>AKTIF</span> <span class=bi>setting_BS_Android.bin</span>\n"
            + "#<span class=bt>CONFIG-SERVER</span> <span class=bp>5050</span> : <span class=bp>AKTIF</span> <span class=bi>config bin url+update · halaman + upgrade</span>\n"
            + "#<span class=bt>LOGIN-SERVER</span> <span class=bp>5051</span> : <span class=bp>AKTIF</span> <span class=bi>loginClient · loginPort + loginWebPort = 5051</span>\n"
            + "#<span class=bt>MAIN-SERVER</span> <span class=bp>5052</span> : <span class=bp>AKTIF</span> <span class=bi>mainClient · serverItem.url</span>\n"
            + "#<span class=bt>CHAT-SERVER</span> <span class=bp>5053</span> : <span class=bp>AKTIF</span> <span class=bi>chatClient · serverItem.chaturl</span>\n"
            + "#<span class=bt>DUNGEON-SERVER</span> <span class=bp>5054</span> : <span class=bp>AKTIF</span> <span class=bi>dungeonClient · serverItem.dungeonurl</span>\n"
            + "#<span class=bt>SDK-SERVER</span> <span class=bp>9530</span> : <span class=bp>AKTIF</span> <span class=bi>QHinfo</span>\n"
            + "#<span class=bt>LOGGER</span> <span class=bp>4000</span> : <span class=bp>AKTIF</span> <span class=bi>monitor site = android/data/server/monitor/</span>"
            + "</div><div id=wire class=b2></div></div>\n")
        .append("<div id=tb></div><div id=tail><span id=pausemark></span><span id=cursor> </span></div></div>\n")

         .append("<div id=ftr><span id=sum>…</span></div>\n")

         .append("<script>\n")
         .append(Js())
         .append("</script>\n")
         .append("</body></html>");
        return b.toString();
    }

    /* ============ v29 — MESIN RENDER SATU (format control owner) ============
     * Fungsi murni textLines(list) = PERSIS yang dipakai dashboard live
     * (pushEntry/emitItem) — salin (copyLines) + uji smoke +
     * verify_formatter_v29.js memakai fungsi yang sama. Baris = field NDJSON
     * (bagian/icon/msg) apa adanya; baris arsip lama = fallback lawas
     * (bagianOf/emojiOf/mainText). NOL penggabungan, NOL narasi. */

    private static String Js() {
        StringBuilder s = new StringBuilder(20000);
        s.append("var S={since:0,q:'',auto:true,err:false};\n")
         .append("var ENT={},MAXC=3000,pollN=0,LASTSUM='',CRASHLATEST='',lastDrop=-1;\n")
         .append("var SEEN={},COPYL={};\n")
         .append("function $(id){return document.getElementById(id)}\n")
         .append("function esc(x){return (x==null?'':''+x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}\n")
         /* ---- REGISTRY ICON SVG (chrome UI — ikon tombol, NOL emoji di tombol) ---- */
         .append("function svg(p){return '<svg class=\"ic\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">'+p+'</svg>'}\n")
         .append("var IC={};\n")
         .append("IC.flame=svg(\"<path d='M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z'/>\");\n")
         .append("IC.octagon=svg(\"<polygon points='7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2'/><line x1='12' y1='8' x2='12' y2='12'/><line x1='12' y1='16' x2='12.01' y2='16'/>\");\n")
         .append("IC.search=svg(\"<circle cx='11' cy='11' r='8'/><line x1='21' y1='21' x2='16.65' y2='16.65'/>\");\n")
         .append("IC.pause=svg(\"<rect x='6' y='4' width='4' height='16' rx='1'/><rect x='14' y='4' width='4' height='16' rx='1'/>\");\n")
         .append("IC.play=svg(\"<polygon points='5 3 19 12 5 21 5 3'/>\");\n")
         .append("IC.copy=svg(\"<rect x='9' y='9' width='13' height='13' rx='2' ry='2'/><path d='M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'/>\");\n")
         .append("function ic(n){return IC[n]||IC.octagon}\n")
         .append("function paintIcons(){var all=document.querySelectorAll('[data-ic]');\n")
         .append(" for(var i=0;i<all.length;i++)all[i].innerHTML=ic(all[i].getAttribute('data-ic'));\n")
         .append(" $('pause').innerHTML=ic(S.auto?'pause':'play');\n")
         .append(" $('errf').innerHTML=ic('octagon');\n")
         .append(" $('copy').innerHTML=ic('copy')}\n")
         /* ---- ENAM TAG — WARNA (identitas bagian DI BARISNYA) ---- */
         .append("var BG={'SISTEM':'#8fa3b8','SDK-SERVER':'#e0b34d','LOGIN-SERVER':'#59d98c','MAIN-SERVER':'#4fc3dd','CHAT-SERVER':'#c792ea','DUNGEON-SERVER':'#f2994a'};\n")
         .append("function bagOf(e){\n")
         .append(" if(e.bagian)return e.bagian;\n")
         .append(" return bagianOf(e)}\n")
         .append("function bagianOf(e){\n")
         .append(" if(e.port==9530)return 'SDK-SERVER';\n")
         .append(" if(e.port==5051)return 'LOGIN-SERVER';\n")
         .append(" if(e.port==5052)return 'MAIN-SERVER';\n")
         .append(" if(e.port==5053)return 'CHAT-SERVER';\n")
         .append(" if(e.port==5054)return 'DUNGEON-SERVER';\n")
         .append(" return 'SISTEM'}\n")
         .append("function iconOf(e){return e.icon?e.icon:emojiOf(e)}\n")
         .append("function mainOf(e){return (e.msg!=null&&e.msg!=='')?e.msg:mainText(e)}\n")
         .append("function fmtB(n){n=n||0;if(n>=1e6)return (n/1e6).toFixed(1)+' MB';if(n>=1000)return (n/1000).toFixed(1)+' KB';return n+' B'}\n")
         .append("function maskTok(v){return (''+v).replace(/\\b[0-9a-f]{32}\\b/g,function(m){return m.slice(0,6)+'…'+m.slice(-4)})}\n")
         .append("function normQ(raw){\n")
         .append(" var s=''+(raw||''),qi=s.indexOf('?'),base=s,q='';\n")
         .append(" if(qi>=0){base=s.slice(0,qi);q=s.slice(qi+1)}\n")
         .append(" base=base.replace(/^https?:\\/\\/127\\.0\\.0\\.1(:\\d+)?/,'').replace(/^https?:\\/\\//,'');\n")
         .append(" if(base.charAt(0)=='/')base=base.slice(1);\n")
         .append(" if(q){var keep=[],ps=q.split('&');\n")
         .append("  for(var i=0;i<ps.length;i++){var kv=ps[i];if(!kv)continue;\n")
         .append("   var k=kv.split('=')[0],v=kv.split('=').slice(1).join('=');\n")
         .append("   if(k=='rnd')continue;\n")
         .append("   if(k=='v'&&/^0\\./.test(v))continue;\n")
         .append("   if(k=='t')continue;\n")
         .append("   keep.push(kv)}\n")
         .append("  q=keep.join('&')}\n")
         .append(" return q?base+'?'+q:base}\n")
         .append("function sidOf(e){\n")
         .append(" var m=(''+(e.path||'')).match(/[?&]sid=([^&]+)/);if(m)return m[1];\n")
         .append(" var x=''+(e.extra||'');\n")
         .append(" m=x.match(/(?:open|ws upgrade) sid=([A-Za-z0-9]+)/)||x.match(/\\bsid=([A-Za-z0-9]+)/);\n")
         .append(" return m?m[1]:null}\n")
         .append("function isSockio(e){return (''+(e.path||'')).indexOf('/socket.io/')>=0}\n")
         .append("function loginchkOf(e){\n")
         .append(" var p=''+(e.path||''),i=p.indexOf('?');\n")
         .append(" if(i<0||p.indexOf('/loginchecknative')<0)return null;\n")
         .append(" var ps=p.slice(i+1).split('&'),km=[],rest=[];\n")
         .append(" for(var j=0;j<ps.length;j++){var kv=ps[j],k=kv.split('=')[0];\n")
         .append("  if(k=='uid'||k=='username')km.push(kv);\n")
         .append("  else if(k=='token'){var v=kv.split('=').slice(1).join('=');\n")
         .append("   km.push('token='+(v.length>10?v.slice(0,6)+'…'+v.slice(-4):v))}\n")
         .append("  else rest.push(kv)}\n")
         .append(" return {file:'loginchecknative?'+km.join('&'),rest:rest.join('&')}}\n")
         .append("function eventOf(e){\n")
         .append(" var x=''+(e.extra||'');\n")
         .append(" if(x.indexOf('EVENT (no ack): ')!=0)return null;\n")
         .append(" var p=x.slice('EVENT (no ack): '.length),i=p.indexOf(' | ');\n")
         .append(" var pk=i>0?p.slice(0,i):p,dt=null;\n")
         .append(" if(i>0){dt=p.slice(i+3);\n")
         .append("  var j=dt.lastIndexOf(' (');\n")
         .append("  if(j>0&&dt.charAt(dt.length-1)==')')dt=dt.slice(0,j)}\n")
         .append(" return {pkt:pk,dt:dt}}\n")
         /* ---- FALLBACK baris arsip LAMA (tanpa msg) — kata server apa adanya ---- */
         .append("function emojiOf(e){\n")
         .append(" var k=e.kind||'',m=e.method||'',p=''+(e.path||''),x=''+(e.extra||'');\n")
         .append(" if(k=='WATCH')return m=='N2'?'\\uD83D\\uDED1':'\\u23F3';\n")
         .append(" if(k=='CLIENT')return '\\uD83D\\uDC1E';\n")
         .append(" if(k=='CRASH')return '\\uD83D\\uDC1E';\n")
         .append(" if(e.port==9527)return '\\uD83E\\uDDFE';\n")
         .append(" if(e.port==9530)return '\\uD83D\\uDCF2';\n")
         .append(" if(e.port==5051)return '\\uD83D\\uDD11';\n")
         .append(" if(e.port==5052)return '\\uD83D\\uDD79\\uFE0F';\n")
         .append(" if(e.port==5053)return '\\uD83D\\uDCAC';\n")
         .append(" if(e.port==5054)return '\\u2694\\uFE0F';\n")
         .append(" if(e.port==4000){\n")
         .append("  if(k=='EXTRACT')return '\\uD83E\\uDDE9';\n")
         .append("  if(m=='CRASHHOOK'||p.indexOf('CrashHook')==0)return '\\uD83D\\uDC1E';\n")
         .append("  if(m=='OVERLAY')return '\\uD83D\\uDCF1';\n")
         .append("  if(m=='BIND')return '\\uD83C\\uDF10';\n")
         .append("  return '\\uD83D\\uDE80'}\n")
         .append(" if(x.indexOf('long-poll timeout')==0)return '\\u23F3';\n")
         .append(" if(k=='WS')return '\\uD83C\\uDF10';\n")
         .append(" if(p.indexOf('socket.io')==0)return '\\uD83D\\uDD11';\n")
         .append(" if(p.indexOf('/socket.io/')>=0)return '\\uD83D\\uDD11';\n")
         .append(" if(/\\.(zip|mp3|png|jpg|jpeg|gif|webp|mp4)(\\?|$)/.test(p))return '\\uD83D\\uDCE5';\n")
         .append(" if(p.indexOf('/bs/upgrade/')>=0)return '\\uD83C\\uDF10';\n")
         .append(" if(/\\.html?(\\?|$)/.test(p)||p.indexOf('manifest.json')>=0)return '\\uD83D\\uDCC4';\n")
         .append(" if(p.indexOf('/bs/resource/properties/')>=0)return '\\uD83D\\uDDBC\\uFE0F';\n")
         .append(" return '\\uD83D\\uDCE5'}\n")
         .append("function mainText(e){\n")
         .append(" var k=e.kind||'',m=e.method||'',p=''+(e.path||''),x=''+(e.extra||'');\n")
         .append(" if(k=='WATCH'||k=='BOOT'||k=='EXTRACT'||k=='LOGCAT')return p;\n")
         .append(" if(k=='SYS')return (m=='BIND'?'BIND ':'')+p;\n")
         .append(" if(k=='CRASH')return 'CRASH '+p;\n")
         .append(" if(k=='CLIENT')return 'CLIENT '+(m||'event')+' — '+p;\n")
         .append(" if(isSockio(e)){\n")
         .append("  if(x.indexOf('long-poll timeout')==0){\n")
         .append("   var cut=x.indexOf(' tanpa data');\n")
         .append("   var tail=cut>0?x.slice(0,cut):x;\n")
         .append("   return 'GET socket.io polling sid='+sidOf(e)+' → '+(e.status||0)+' · '+(e.durMs||0)+' ms · '+fmtB(e.respLen||0)+' — '+tail}\n")
         .append("  return (m||'GET')+' '+p+' → '+(e.status||0)+' · '+(e.durMs||0)+' ms'}\n")
         .append(" var lc=loginchkOf(e);\n")
         .append(" var file=lc?lc.file:normQ(p);\n")
         .append(" var t=(m||'GET')+' '+file+' → '+(e.status||0)+' · '+(e.durMs||0)+' ms';\n")
         .append(" if(k!='WS'||(e.respLen||0)>0)t+=' · '+fmtB(e.respLen||0);\n")
         .append(" return t}\n")
         .append("function factSep(s){var out=[],d=0,cur='';\n")
         .append(" for(var i=0;i<s.length;i++){var c=s.charAt(i);\n")
         .append("  if(c=='(')d++;\n")
         .append("  if(c==')')d=d>0?d-1:0;\n")
         .append("  if((c==','||c==';')&&d==0){var t=cur.trim();if(t)out.push(t);cur=''}\n")
         .append("  else cur+=c}\n")
         .append(" var t2=cur.trim();if(t2)out.push(t2);\n")
         .append(" return out.join(' · ')}\n")
         /* ---- detail fakta — v30: LANGSUNG TAMPIL, TANPA KLIK (control owner:
            "JANGAN PERNAH KLIK UNTUK DETAIL WAJIB RINCI DETAIL LANGSUNG TANPA
            KLIK !!!"). Baris baru (dengan msg) sudah membawa detail inline
            (frame kirim/terima + 🧠) — yang tersisa di sini hanya stack;
            baris arsip LAMA (tanpa msg) tetap pakai request/response/extra. */
         .append("function detailsOf(e){\n")
         .append(" var out=[];\n")
         .append(" if(e.msg!=null&&e.msg!==''){\n")
         .append("  if(e.stack)out.push('stack: '+e.stack);\n")
         .append("  return out}\n")
         .append(" var extra=maskTok(e.extra||'');\n")
         .append(" if(e.reqPreview)out.push('request: '+e.reqPreview);\n")
         .append(" if(e.respPreview)out.push('response: '+e.respPreview);\n")
         .append(" if(e.stack)out.push('stack: '+e.stack);\n")
         .append(" if(extra&&extra.indexOf('DECODED-XOR')<0)out.push(extra);\n")
         .append(" else if(extra.indexOf(' | DECODED-XOR: ')>=0){\n")
         .append("  var i3=extra.indexOf(' | DECODED-XOR: '),hd=extra.substring(0,i3);\n")
         .append("  if(hd)out.push(hd);\n")
         .append("  var ls=extra.substring(i3+' | DECODED-XOR: '.length).split('\\n');\n")
         .append("  for(var j=0;j<ls.length;j++)out.push('DECODED-XOR: '+ls[j])}\n")
         .append(" else if(extra)out.push(extra);\n")
         .append(" return out}\n")
         /* ---- BARIS = HH:MM [ BAGIAN ] icon pesan (control owner) ----
            msg multi-baris (frame kirim/terima + 🧠) = sub-baris beraksen. */
         .append("function hhmm(e){return (''+(e.time||'')).substring(11,16)}\n")
         .append("function lineHead(it){\n")
         .append(" return it.time+' [ '+it.bagian+' ] '+it.icon+' '}\n")
         .append("function itemOf(e){\n")
         .append(" var err=(e.level||'')=='ERROR';\n")
         .append(" var icon=iconOf(e),bag=bagOf(e);\n")
         .append(" var dim=(icon=='\\uD83D\\uDCA4'||icon=='\\uD83E\\uDDE0');\n")
         .append(" var warn=(icon=='\\u23F3');\n")
         .append(" return {seq:e.seq,time:hhmm(e),bagian:bag,icon:icon,err:err,dim:dim,warn:warn,\n")
         .append("  main:mainOf(e)}}\n")
         .append("function itemLines(it){\n")
         .append(" var out=[lineHead(it)+it.main];\n")
         .append(" return out}\n")
         .append("function itemHtml(it){\n")
         .append(" var ls=(''+it.main).split('\\n');\n")
         .append(" var h='<div class=\"ev'+(it.err?' r':'')+'\"><span class=tm>'+esc(it.time)+'</span> <span class=bg style=\"color:'+(BG[it.bagian]||'#8fa3b8')+'\">['+esc(it.bagian)+']</span> <span class=em>'+it.icon+'</span> <span class=em>'+esc(ls[0])+'</span>';\n")
         .append(" for(var i=1;i<ls.length;i++)h+='<div class=sub>'+esc(ls[i])+'</div>';\n")
         .append(" return h}\n")
         .append("function pushEntry(e,emit){\n")
         .append(" var it=itemOf(e);COPYL[e.seq]=itemLines(it);emit(it)}\n")
         .append("function entryLines(e,dup){\n")
         .append(" var it=itemOf(e);\n")
         .append(" var out=[lineHead(it)+it.main];\n")
         .append(" return out}\n")
         .append("function normPath(p){return (''+p).replace(/[?&](rnd|v)=[^&]*/g,'')}\n")
         .append("function dupKey(e){\n")
         .append(" var k=e.kind||'';\n")
         .append(" if(k!='HTTP'&&k!='WS')return null;\n")
         .append(" if((e.status||0)>=400)return null;\n")
         .append(" var pv=e.respPreview;if(!pv)return null;\n")
         .append(" return e.port+' '+normPath(e.path)+' '+(e.respLen||0)+' '+pv}\n")
         .append("function isDup(e){var k=dupKey(e);if(k==null)return false;\n")
         .append(" if(SEEN[k])return true;SEEN[k]=1;return false}\n")
         .append("function copyLines(e){\n")
         .append(" if(COPYL[e.seq])return COPYL[e.seq];\n")
         .append(" return entryLines(e,isDup(e))}\n")
         .append("function textLines(list){\n")
         .append(" var out=[];\n")
         .append(" for(var i=0;i<list.length;i++){\n")
         .append("  var ls=itemLines(itemOf(list[i]));\n")
         .append("  for(var j=0;j<ls.length;j++)out.push(ls[j])}\n")
         .append(" return out}\n")
         /* ---- DOM render — detail fakta LANGSUNG tampil di bawah baris
            (v30 — TANPA KLIK), garis batas per baris = kartu .ln ---- */
         .append("function emitItem(it){\n")
         .append(" var tb=$('tb');\n")
         .append(" var div=document.createElement('div');\n")
         .append(" div.className='ln'+(it.err?' r':'')+(it.dim?' dim':'')+(it.warn?' y':'');\n")
         .append(" div.setAttribute('data-seq',it.seq);\n")
         .append(" div.innerHTML=itemHtml(it)+detailHtml(it.seq);\n")
         .append(" tb.appendChild(div)}\n")
         .append("function detailHtml(seq){\n")
         .append(" var e=ENT[seq];if(!e)return '';\n")
         .append(" var ds=detailsOf(e);if(!ds.length)return '';\n")
         .append(" var w='<div class=dtl>';\n")
         .append(" for(var i=0;i<ds.length;i++){w+='<div class=dl>'+esc(ds[i])+'</div>'}\n")
         .append(" return w+'</div>'}\n")
         .append("function append(list){var tb=$('tb'),sc=$('stream');\n")
         .append(" var pin=sc.scrollTop+sc.clientHeight>=sc.scrollHeight-60;\n")
         .append(" function emitA(it){emitItem(it);LASTSUM=lineHead(it)+it.main}\n")
         .append(" for(var i=0;i<list.length;i++){\n")
         .append("  var e=list[i];ENT[e.seq]=e;\n")
         .append("  pushEntry(e,emitA);\n")
         .append(" }\n")
         .append(" var rs=tb.children;var over=rs.length-MAXC;\n")
         .append(" for(var j2=0;j2<over;j2++)tb.removeChild(rs[0]);\n")
         .append(" applyFilter();\n")
         .append(" if(LASTSUM)$('sum').innerHTML='<b>terakhir:</b> '+esc(LASTSUM);\n")
         .append(" if(pin)sc.scrollTop=sc.scrollHeight}\n")
         .append("function plainText(e){var it=itemOf(e);return lineHead(it)+it.main}\n")
         /* ---- filter & salin (teks = PERSIS teks render) ---- */
         .append("function isBad(e){\n")
         .append(" if((e.level||'')=='ERROR')return true;\n")
         .append(" if((e.kind||'')=='CRASH')return true;\n")
         .append(" if((e.kind||'')=='WATCH'&&(e.method||'')=='N2')return true;\n")
         .append(" if((e.kind||'')=='CLIENT'){\n")
         .append("  if((e.error||'').length)return true;\n")
         .append("  var m=e.method||'',p=''+(e.path||'');\n")
         .append("  if(m=='longtask'||m.indexOf('warn')>=0)return true;\n")
         .append("  if(m=='watchdog'&&p.indexOf('tidak merespons')>=0)return true;\n")
         .append(" }\n")
         .append(" return false}\n")
         .append("function pass(e){\n")
         .append(" if(S.err&&!isBad(e))return false;\n")
         .append(" if(S.q){var t=((e.msg||'')+' '+(e.bagian||'')+' '+(e.method||'')+' '+(e.path||'')+' '+(e.reqPreview||'')+' '+(e.respPreview||'')+' '+(e.extra||'')+' '+(e.error||'')+' '+(e.stack||'')).toLowerCase();if(t.indexOf(S.q)<0)return false}\n")
         .append(" return true}\n")
         .append("function applyFilter(){var rs=$('tb').children;\n")
         .append(" for(var i=0;i<rs.length;i++){var e=ENT[rs[i].getAttribute('data-seq')];\n")
         .append("  rs[i].style.display=(e&&!pass(e))?'none':''}}\n")
         .append("function renderCrash(){fetch('/crash').then(function(r){return r.json()}).then(function(j){\n")
         .append(" var w=$('crashbn');if(!j||!j.latest){w.style.display='none';w.innerHTML='';return}\n")
         .append(" if(j.latest.name==CRASHLATEST&&w.style.display=='block')return;\n")
         .append(" CRASHLATEST=j.latest.name;var t=j.latest.text||'';\n")
         .append(" w.innerHTML='<div class=ch>'+ic('octagon')+' 💥 CRASH — '+esc(j.latest.name)+' ('+Math.round(j.latest.bytes/1024)+' KB)</div><div class=cd>crash Java di proses game — laporan mentah:</div><pre>'+esc(t)+'</pre>';\n")
         .append(" w.style.display='block'}).catch(function(){})}\n")
         .append("function flashSum(msg){$('sum').innerHTML='<b>'+esc(msg)+'</b>';\n")
         .append(" setTimeout(function(){if(LASTSUM)$('sum').innerHTML='<b>terakhir:</b> '+esc(LASTSUM)},4000)}\n")
         .append("function fallbackCopy(txt,done){\n")
         .append(" var ta=document.createElement('textarea');ta.value=txt;\n")
         .append(" ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);\n")
         .append(" ta.focus();ta.select();\n")
         .append(" try{if(document.execCommand('copy'))done();else flashSum('gagal salin — pakai /download arsip')}\n")
         .append(" catch(e){flashSum('gagal salin — pakai /download arsip')}\n")
         .append(" document.body.removeChild(ta)}\n")
         .append("function doCopy(){var rows=$('tb').children,out=[],n=0;\n")
         .append(" for(var i=0;i<rows.length;i++){var e=ENT[rows[i].getAttribute('data-seq')];\n")
         .append("  if(e&&pass(e)){var ls=copyLines(e);for(var j=0;j<ls.length;j++)out.push(ls[j]);n++}}\n")
         .append(" if(!out.length){flashSum('kosong — tidak ada baris yang lolos filter');return}\n")
         .append(" var txt=out.join('\\n');\n")
         .append(" var done=function(){flashSum('tersalin '+n+' baris — tempel ke chat dev')};\n")
         .append(" if(navigator.clipboard&&navigator.clipboard.writeText){\n")
         .append("  navigator.clipboard.writeText(txt).then(done,function(){fallbackCopy(txt,done)})}\n")
         .append(" else fallbackCopy(txt,done)}\n")
         .append("$('q').oninput=function(){S.q=$('q').value.toLowerCase();applyFilter()};\n")
         .append("$('errf').onclick=function(){S.err=!S.err;\n")
         .append(" $('errf').classList.toggle('erron',S.err);applyFilter();\n")
         .append(" flashSum(S.err?'filter ERROR aktif — tampil error saja':'filter ERROR mati — tampil semua')};\n")
         .append("$('copy').onclick=doCopy;\n")
         .append("$('pause').onclick=function(){S.auto=!S.auto;\n")
         .append(" $('pause').innerHTML=ic(S.auto?'pause':'play');\n")
         .append(" $('cursor').style.display=S.auto?'inline-block':'none';\n")
         .append(" $('pausemark').textContent=S.auto?'':'jeda — pembaruan otomatis berhenti'};\n")
         .append("function note(c2,icon,txt){var d=document.createElement('div');d.className='nt '+c2;d.innerHTML=ic(icon)+'<span> '+txt+'</span>';$('notices').appendChild(d)}\n")
         .append("function renderWire(){fetch('/wire').then(function(r){return r.json()}).then(function(j){\n")
         .append(" var w=$('wire');if(!j||!j.kamus){w.innerHTML='';return}\n")
         .append(" var h='',K=j.kamus,order=['CONFIG-BIN','CONFIG-SERVER','LOGIN-SERVER','MAIN-SERVER','CHAT-SERVER','DUNGEON-SERVER','SDK-SERVER','LOGGER'];\n")
         .append(" for(var i=0;i<order.length;i++){var k=order[i],st=K[k];if(!st)continue;\n")
         .append("  h+='<div class=wl><span class=wk>#'+k+'</span> <span class=wna>'+st.port+'</span> — ';\n")
         .append("  var nv=[],vals=st.nilai||{};\n")
         .append("  for(var vk in vals){var vv=(''+vals[vk]).split('http://').join('');\n")
         .append("   nv.push(vk+'='+((vv.length>28)?vv.slice(0,26)+'…':vv))}\n")
         .append("  h+=(nv.length?nv.join(' · '):'—')+'</div>'}\n")
         .append(" var up=[],bs=j.binds||{};\n")
         .append(" for(var bk in bs)if(String(bs[bk]).indexOf('OK')>=0)up.push(bk);\n")
         .append(" h+='<div class=wl><span class=wok>PORT HIDUP:</span> '+(up.join(' · ')||'-')+'</div>';\n")
         .append(" w.innerHTML=h}).catch(function(){})}\n")
         .append("function url(){return '/logs?mode=all&limit=1000&since='+S.since}\n")
         .append("function poll(){\n")
         .append(" if(!S.auto){setTimeout(poll,500);return}\n")
         .append(" fetch(url()).then(function(r){return r.json()}).then(function(j){\n")
         .append("  if(j.gap&&j.entries.length)note('nt-w','octagon','GAP: sebagian entri tidak muat di memori — arsip disk tetap utuh');\n")
         .append("  if(j.entries.length){append(j.entries);S.since=j.seqNewest}\n")
         .append("  var tot=(j.droppedGlobal||0)+(j.droppedPort||0);\n")
         .append("  if(tot>0&&tot!==lastDrop){lastDrop=tot;note('nt-e','octagon','buffer penuh: '+tot+' entri terbuang — arsip disk tetap utuh')}\n")
         .append("  pollN++;if(pollN%3==0)renderCrash();if(pollN%8==1)renderWire();\n")
         .append("  setTimeout(poll,1200);\n")
         .append(" }).catch(function(){setTimeout(poll,3000)})}\n")
         .append("document.title='DB LOCAL SERVER :'+location.port;\n")
         .append("paintIcons();renderCrash();renderWire();poll();\n");
        return s.toString();
    }
}
