package com.db.local.server;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.Socket;
import java.util.ArrayList;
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
 *   GET /                    → console HTML live (poll incremental)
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
            status = 200;
            h = HttpWorker.baseHeaders("text/html; charset=utf-8");
            body = HttpWorker.text(dashboardHtml());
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
        int portIdx = 5;
        if (portFilter == LoggerCore.PORT_CONFIG) portIdx = 0;
        else if (portFilter == LoggerCore.PORT_CDN) portIdx = 1;
        else if (portFilter == LoggerCore.PORT_LOGIN) portIdx = 2;
        else if (portFilter == LoggerCore.PORT_SDK) portIdx = 3;
        else if (portFilter == LoggerCore.PORT_LOGGER) portIdx = 4;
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

    private String dashboardHtml() {
        StringBuilder b = new StringBuilder(36000);
        b.append("<!DOCTYPE html><html><head><meta charset='utf-8'>\n")
         .append("<meta name='viewport' content='width=device-width,initial-scale=1'>\n")
         .append("<title>DB LOCAL SERVER — server log</title>\n")
         .append("<style>\n")
         .append("*{box-sizing:border-box}\n")
         .append("html,body{height:100%}\n")
         .append("body{font-family:'Inter','Segoe UI',system-ui,-apple-system,sans-serif;background:#04070c;color:#dce6f1;margin:0;font-size:13px;line-height:1.6;display:flex;flex-direction:column;user-select:text;-webkit-user-select:text}\n")
         .append("body::before{content:'';position:fixed;inset:0;pointer-events:none;z-index:0;background:radial-gradient(640px 320px at 10% -8%,rgba(61,220,132,.07),transparent 60%),radial-gradient(700px 340px at 96% -10%,rgba(79,195,221,.05),transparent 60%)}\n")
         .append(".ic{width:14px;height:14px;flex:none;display:inline-block;vertical-align:-2.5px}\n")
         .append("#hdr{position:relative;z-index:2;padding:10px 18px;background:rgba(8,14,22,.92);border-bottom:1px solid #16222f;box-shadow:0 6px 24px rgba(0,0,0,.4)}\n")
         .append("#hdr::after{content:'';position:absolute;left:0;right:0;bottom:-1px;height:1px;background:linear-gradient(90deg,transparent,rgba(61,220,132,.5),transparent)}\n")
         .append("#l1{display:flex;align-items:center;gap:10px;flex-wrap:wrap}\n")
         .append("#logo{width:40px;height:40px;border-radius:11px;display:inline-flex;align-items:center;justify-content:center;color:#3ddc84;background:linear-gradient(145deg,#0b2416,#071409);border:1px solid #1f5c37;box-shadow:0 0 16px rgba(61,220,132,.35),inset 0 0 10px rgba(61,220,132,.12);flex:none}\n")
         .append("#logo .ic{width:22px;height:22px;vertical-align:0}\n")
         .append("#dot{width:9px;height:9px;border-radius:50%;background:#3ddc84;box-shadow:0 0 10px rgba(61,220,132,.9);animation:pl 2.4s ease-in-out infinite;flex:none}\n")
         .append("@keyframes pl{50%{opacity:.55}}\n")
         .append("#title{font-weight:800;font-size:15.5px;letter-spacing:.8px;background:linear-gradient(90deg,#f2f8fd,#8fe6b0);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}\n")
         .append("#ver{background:linear-gradient(180deg,#0b2416,#071409);border:1px solid #1f5c37;color:#7ee2a8;border-radius:7px;padding:2px 10px;font-size:11px;font-weight:800;letter-spacing:.6px;box-shadow:0 0 10px rgba(61,220,132,.3)}\n")
         .append("#versub{color:#5d7183;font-size:11.5px}\n")
         .append("#sp{flex:1}\n")
         .append(".ib{width:34px;height:34px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;background:#0b1420;border:1px solid #1c2a3a;color:#93a5b8;cursor:pointer;transition:border-color .18s,background .18s,color .18s,transform .18s,box-shadow .18s;padding:0;font-family:inherit}\n")
         .append(".ib .ic{width:16px;height:16px;vertical-align:0}\n")
         .append(".ib:hover{border-color:#2e4358;color:#dce6f1;background:#101c2a;transform:translateY(-1px);box-shadow:0 4px 12px rgba(0,0,0,.4)}\n")
         .append(".ib.on{border-color:#1f5c37;color:#3ddc84;background:#08150d;box-shadow:0 0 12px rgba(61,220,132,.25)}\n")
         .append(".ib.erron{border-color:#5c2630;color:#ff8484;background:#150b0e;box-shadow:0 0 12px rgba(255,93,93,.22)}\n")
         .append("#qwrap{display:inline-flex;align-items:center;gap:7px;background:#0b1420;border:1px solid #1c2a3a;border-radius:9px;padding:6px 11px;color:#7e919f;transition:border-color .18s}\n")
         .append("#qwrap:focus-within{border-color:#1f5c37}\n")
         .append("#qwrap .ic{width:14px;height:14px;color:#4fc3dd}\n")
         .append("input{background:transparent;color:#dce6f1;border:none;outline:none;font-family:inherit;font-size:12px;min-width:110px;max-width:220px}\n")
         .append("input::placeholder{color:#44586a}\n")
         .append("#crashbn{position:relative;z-index:1;display:none;padding:11px 18px;border-bottom:1px solid #4a262c;background:#130a0c}\n")
         .append("#crashbn .ch{color:#ff5d5d;font-weight:800;font-size:12px;display:inline-flex;align-items:center;gap:7px}\n")
         .append("#crashbn .cd{color:#9fb2c4;font-size:11.5px;margin-top:3px}\n")
         .append("#crashbn pre{margin:7px 0 4px;padding:10px;background:#070b11;border:1px solid #2a1a1e;border-radius:8px;max-height:180px;overflow:auto;white-space:pre-wrap;word-break:break-word;font-size:11px;color:#d8c2bf}\n")
         .append("#notices{position:relative;z-index:1;padding:0 18px}\n")
         .append(".nt{font-size:11.5px;padding:3px 0;display:flex;align-items:baseline;gap:7px}\n")
         .append(".nt .ic{width:13px;height:13px;position:relative;top:1.5px}\n")
         .append(".nt-w{color:#ffb454}.nt-e{color:#ff5d5d}\n")
         .append("#stream{position:relative;z-index:1;flex:1;overflow-y:auto;padding:14px 18px 18px}\n")
         .append("#stream::-webkit-scrollbar{width:10px;height:10px}\n")
         .append("#stream::-webkit-scrollbar-track{background:transparent}\n")
         .append("#stream::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#223143,#16212e);border-radius:6px;border:2px solid #04070c}\n")
         .append("#banner{display:flex;gap:13px;align-items:center;border:1px solid #1f5c37;border-radius:12px;background:linear-gradient(180deg,#0a1410,#081009);box-shadow:0 0 26px rgba(61,220,132,.14);padding:12px 18px;margin:0 0 12px}\n")
         .append("#blogo{width:42px;height:42px;border-radius:11px;display:inline-flex;align-items:center;justify-content:center;color:#3ddc84;background:linear-gradient(145deg,#0b2416,#071409);border:1px solid #1f5c37;flex:none}\n")
         .append("#blogo .ic{width:23px;height:23px;vertical-align:0}\n")
         .append("#banner .b1{font-weight:800;font-size:13.5px;color:#a9efc6;letter-spacing:.4px}\n")
         .append("#banner .bl{color:#63a97f;font-size:11.5px;margin-top:2px;display:flex;align-items:center;gap:7px}\n")
         .append("#banner .bl .ic{width:13px;height:13px;color:#3ddc84}\n")
         .append(".ln{position:relative;background:linear-gradient(180deg,#0a121b,#091017);border:1px solid #131f2b;border-left:3px solid #2a3a4c;border-radius:9px;padding:8px 12px 8px 13px;margin-bottom:8px;animation:fadein .2s ease-out;transition:border-color .15s,box-shadow .15s}\n")
         .append("@keyframes fadein{from{opacity:0;transform:translateY(3px)}}\n")
         .append(".ln:hover{border-color:#223142;box-shadow:0 3px 14px rgba(0,0,0,.35)}\n")
         .append(".ln.g{border-left-color:#3ddc84}\n")
         .append(".ln.r{border-left-color:#ff5d5d;background:linear-gradient(180deg,#150b0e,#100a0c);border-color:#3a2026}\n")
         .append(".ev{color:#dce6f1;font-family:'JetBrains Mono','Roboto Mono',Menlo,Consolas,'Droid Sans Mono',monospace;font-size:12.5px;white-space:pre-wrap;word-break:break-word}\n")
         .append(".ev .tm{color:#55677a;font-weight:600}\n")
         .append(".ev .pt{color:#4fc3dd;font-weight:800}\n")
         .append(".ev .etag{color:#ff5d5d;font-weight:800}\n")
         .append(".ev.r{color:#ffb3b3}\n")
         .append(".ev .st200{color:#93a5b8}\n")
         .append(".ev .st101{color:#4fc3dd;font-weight:800}\n")
         .append(".ev .st404{color:#ff5d5d;font-weight:800}\n")
         .append(".ev .f404{color:#ff8484}\n")
         .append(".dtl{margin-top:6px;display:flex;flex-direction:column;gap:3px;max-height:420px;overflow-y:auto}\n")
         .append(".dtl::-webkit-scrollbar{width:8px;height:8px}\n")
         .append(".dtl::-webkit-scrollbar-thumb{background:#223143;border-radius:5px}\n")
         .append(".dl{font-family:'JetBrains Mono','Roboto Mono',Menlo,Consolas,'Droid Sans Mono',monospace;font-size:11.5px;color:#93a7b9;white-space:pre-wrap;word-break:break-word;border-left:2px solid #1b2836;padding:1px 0 1px 8px;margin-left:2px}\n")
         .append("#cursor{display:inline-block;width:8px;height:14px;background:#3ddc84;vertical-align:-2px;animation:bl 1.1s step-end infinite;box-shadow:0 0 8px rgba(61,220,132,.6)}\n")
         .append("@keyframes bl{50%{opacity:0}}\n")
         .append("#pausemark{color:#64778a;font-style:italic}\n")
         .append("#ftr{position:relative;z-index:2;padding:9px 18px;border-top:1px solid #16222f;background:rgba(8,14,22,.94);display:flex;gap:8px;align-items:center;box-shadow:0 -6px 24px rgba(0,0,0,.4)}\n")
         .append("#sum{color:#64778a;font-size:11.5px;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n")
         .append("#sum b{color:#cfe0ef;font-weight:700}\n")
         .append("@media(max-width:680px){#stream{padding:10px 10px 14px}#hdr{padding:9px 12px}#ftr{padding:8px 12px}#notices{padding:0 12px}#versub{display:none}.ln{padding:7px 8px 7px 10px;border-radius:8px}.ev{font-size:12px}#banner{padding:10px 13px}input{min-width:70px;max-width:150px}}\n")
         .append("</style></head><body>\n")

         .append("<div id=hdr><div id=l1>")
         .append("<span id=logo><span data-ic=flame></span></span><span id=dot></span>")
         .append("<span id=title>DB LOCAL SERVER</span><span id=ver>v19</span><span id=versub>· raw server log · com.db.local</span>")
         .append("<span id=sp></span>")
         .append("<label id=qwrap><span data-ic=search></span><input id=q placeholder='cari…'></label>")
         .append("<button id=errf class=ib title='Filter: tampil warn/error saja'></button>")
         .append("<button id=copy class=ib title='Salin log — tempel ke chat dev'></button>")
         .append("<button id=pause class=ib title='Jeda / lanjut pembaruan otomatis'></button>")
         .append("</div></div>\n")

         .append("<div id=crashbn></div>\n")
         .append("<div id=notices></div>\n")
         .append("<div id=stream>")
         .append("<div id=banner><span id=blogo><span data-ic=flame></span></span><div><div class=b1>DB LOCAL SERVER · com.db.local · MOD-LOCALSERVER v19</div><div class=bl><span data-ic=terminal></span>raw server log — http://127.0.0.1:4000 — satu alur · kata server apa adanya · nama file · ×N pengulangan · frame digabung · nol narasi</div></div></div>\n")
         .append("<div id=tb></div><div id=tail><span id=pausemark></span><span id=cursor> </span></div></div>\n")

         .append("<div id=ftr><span id=sum>…</span></div>\n")

         .append("<script>\n")
         .append(Js())
         .append("</script>\n")
         .append("</body></html>");
        return b.toString();
    }

    /* ============ v29 — FORMATTER v20 FORMAT v7 ERUDA-TIRU (Bagian 85) ============
     * Fungsi murni textLines(list) = PERSIS yang dipakai dashboard live (satu
     * mesin render: pushEntry) — salin + uji smoke + verify_formatter_v29.js
     * memakai fungsi yang sama. NOL kalimat karangan: semua teks berasal dari
     * entri NDJSON (R16); penggabungan hanya MENGGABUNG, bukan mengarang
     * (R26/R27/R28). */

    private static String Js() {
        StringBuilder s = new StringBuilder(28000);
        s.append("var S={since:0,q:'',auto:true,err:false};\n")
         .append("var ENT={},MAXC=3000,pollN=0,LASTSUM='',CRASHLATEST='',lastDrop=-1;\n")
         .append("var SEEN={},BBUF=[],BUP=false,BOOTCARD={},COPYL={};\n")
         /* ---- buffer merge v20 (R26/R27/R28) — persisten antar poll live ---- */
         .append("var PEND={},PENDORD=0,CHATB=[],SCRBN=[],EXTB=[],SEEDB=[],XKEY={},XIDX={};\n")
         .append("function $(id){return document.getElementById(id)}\n")
         .append("function esc(x){return (x==null?'':''+x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}\n")
         /* ---- REGISTRY ICON SVG (chrome UI — ikon tombol, NOL emoji di tombol) ---- */
         .append("function svg(p){return '<svg class=\"ic\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">'+p+'</svg>'}\n")
         .append("var IC={};\n")
         .append("IC.flame=svg(\"<path d='M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z'/>\");\n")
         .append("IC.server=svg(\"<rect x='2' y='2' width='20' height='8' rx='2' ry='2'/><rect x='2' y='14' width='20' height='8' rx='2' ry='2'/><line x1='6' y1='6' x2='6.01' y2='6'/><line x1='6' y1='18' x2='6.01' y2='18'/>\");\n")
         .append("IC.settings=svg(\"<circle cx='12' cy='12' r='3'/><path d='M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z'/>\");\n")
         .append("IC.globe=svg(\"<circle cx='12' cy='12' r='10'/><line x1='2' y1='12' x2='22' y2='12'/><path d='M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z'/>\");\n")
         .append("IC.shield=svg(\"<path d='M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'/>\");\n")
         .append("IC.gamepad=svg(\"<line x1='6' y1='11' x2='10' y2='11'/><line x1='8' y1='9' x2='8' y2='13'/><line x1='15' y1='12' x2='15.01' y2='12'/><line x1='18' y1='10' x2='18.01' y2='10'/><path d='M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z'/>\");\n")
         .append("IC.card=svg(\"<rect x='1' y='4' width='22' height='16' rx='2' ry='2'/><line x1='1' y1='10' x2='23' y2='10'/>\");\n")
         .append("IC.radio=svg(\"<circle cx='12' cy='12' r='2'/><path d='M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14'/>\");\n")
         .append("IC.clock=svg(\"<circle cx='12' cy='12' r='10'/><polyline points='12 6 12 12 16 14'/>\");\n")
         .append("IC.hash=svg(\"<line x1='4' y1='9' x2='20' y2='9'/><line x1='4' y1='15' x2='20' y2='15'/><line x1='10' y1='3' x2='8' y2='21'/><line x1='16' y1='3' x2='14' y2='21'/>\");\n")
         .append("IC.archive=svg(\"<polyline points='21 8 21 21 3 21 3 8'/><rect x='1' y='3' width='22' height='5'/><line x1='10' y1='12' x2='14' y2='12'/>\");\n")
         .append("IC.layers=svg(\"<polygon points='12 2 2 7 12 12 22 7 12 2'/><polyline points='2 17 12 22 22 17'/><polyline points='2 12 12 17 22 12'/>\");\n")
         .append("IC.activity=svg(\"<polyline points='22 12 18 12 15 21 9 3 6 12 2 12'/>\");\n")
         .append("IC.warn=svg(\"<path d='M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z'/><line x1='12' y1='9' x2='12' y2='13'/><line x1='12' y1='17' x2='12.01' y2='17'/>\");\n")
         .append("IC.x=svg(\"<circle cx='12' cy='12' r='10'/><line x1='15' y1='9' x2='9' y2='15'/><line x1='9' y1='9' x2='15' y2='15'/>\");\n")
         .append("IC.check=svg(\"<path d='M22 11.08V12a10 10 0 1 1-5.93-9.14'/><polyline points='22 4 12 14.01 9 11.01'/>\");\n")
         .append("IC.search=svg(\"<circle cx='11' cy='11' r='8'/><line x1='21' y1='21' x2='16.65' y2='16.65'/>\");\n")
         .append("IC.pause=svg(\"<rect x='6' y='4' width='4' height='16' rx='1'/><rect x='14' y='4' width='4' height='16' rx='1'/>\");\n")
         .append("IC.play=svg(\"<polygon points='5 3 19 12 5 21 5 3'/>\");\n")
         .append("IC.trash=svg(\"<polyline points='3 6 5 6 21 6'/><path d='M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'/><line x1='10' y1='11' x2='10' y2='17'/><line x1='14' y1='11' x2='14' y2='17'/>\");\n")
         .append("IC.copy=svg(\"<rect x='9' y='9' width='13' height='13' rx='2' ry='2'/><path d='M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'/>\");\n")
         .append("IC.download=svg(\"<path d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'/><polyline points='7 10 12 15 17 10'/><line x1='12' y1='15' x2='12' y2='3'/>\");\n")
         .append("IC.terminal=svg(\"<polyline points='4 17 10 11 4 5'/><line x1='12' y1='19' x2='20' y2='19'/>\");\n")
         .append("IC.tag=svg(\"<path d='M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.83z'/><line x1='7' y1='7' x2='7.01' y2='7'/>\");\n")
         .append("IC.corner=svg(\"<polyline points='15 10 20 15 15 20'/><path d='M4 4v7a4 4 0 0 0 4 4h12'/>\");\n")
         .append("IC.up=svg(\"<circle cx='12' cy='12' r='10'/><polyline points='16 12 12 8 8 12'/><line x1='12' y1='16' x2='12' y2='8'/>\");\n")
         .append("IC.down=svg(\"<circle cx='12' cy='12' r='10'/><polyline points='8 12 12 16 16 12'/><line x1='12' y1='8' x2='12' y2='16'/>\");\n")
         .append("IC.cpu=svg(\"<rect x='4' y='4' width='16' height='16' rx='2' ry='2'/><rect x='9' y='9' width='6' height='6'/><line x1='9' y1='1' x2='9' y2='4'/><line x1='15' y1='1' x2='15' y2='4'/><line x1='9' y1='20' x2='9' y2='23'/><line x1='15' y1='20' x2='15' y2='23'/><line x1='20' y1='9' x2='23' y2='9'/><line x1='20' y1='14' x2='23' y2='14'/><line x1='1' y1='9' x2='4' y2='9'/><line x1='1' y1='14' x2='4' y2='14'/>\");\n")
         .append("IC.octagon=svg(\"<polygon points='7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2'/><line x1='12' y1='8' x2='12' y2='12'/><line x1='12' y1='16' x2='12.01' y2='16'/>\");\n")
         .append("IC.info=svg(\"<circle cx='12' cy='12' r='10'/><line x1='12' y1='16' x2='12' y2='12'/><line x1='12' y1='8' x2='12.01' y2='8'/>\");\n")
         .append("IC.chev=svg(\"<polyline points='6 9 12 15 18 9'/>\");\n")
         .append("function ic(n){return IC[n]||IC.check}\n")
         .append("function paintIcons(){var all=document.querySelectorAll('[data-ic]');\n")
         .append(" for(var i=0;i<all.length;i++)all[i].innerHTML=ic(all[i].getAttribute('data-ic'));\n")
         .append(" $('pause').innerHTML=ic(S.auto?'pause':'play');\n")
         .append(" $('errf').innerHTML=ic('octagon');\n")
         .append(" $('copy').innerHTML=ic('copy')}\n")
         /* ---- emoji peta (identitas server DI BARIS KEJADIANNYA) ---- */
         .append("function emojiOf(e){\n")
         .append(" var k=e.kind||'',m=e.method||'',p=''+(e.path||''),x=''+(e.extra||'');\n")
         .append(" if(k=='WATCH')return m=='N2'?'\\uD83D\\uDED1':'\\u23F3';\n")
         .append(" if(k=='CLIENT')return '\\uD83D\\uDCDC';\n")
         .append(" if(k=='CRASH')return '\\uD83D\\uDC1E';\n")
         .append(" if(e.port==9527)return '\\uD83E\\uDDFE';\n")
         .append(" if(e.port==9530)return '\\uD83D\\uDCF2';\n")
         .append(" if(e.port==5050)return '\\uD83D\\uDD11';\n")
         .append(" if(e.port==5051)return '\\uD83D\\uDD79';\n")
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
         /* ---- ukuran desimal (19385098 B → 19.4 MB — pola 81.3) ---- */
         .append("function fmtB(n){n=n||0;if(n>=1e6)return (n/1e6).toFixed(1)+' MB';if(n>=1000)return (n/1000).toFixed(1)+' KB';return n+' B'}\n")
         .append("function maskTok(v){return (''+v).replace(/\\b[0-9a-f]{32}\\b/g,function(m){return m.slice(0,6)+'…'+m.slice(-4)})}\n")
         /* ---- R25: nama file = host 127.0.0.1 dibuang, query acak dibuang ---- */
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
         /* ---- R28: label frame transport engine.io (bukan cerita) ---- */
         .append("function isWsData(e){\n")
         .append(" if((e.kind||'')!='WS')return false;\n")
         .append(" var rq=''+(e.reqPreview||''),rp=''+(e.respPreview||'');\n")
         .append(" return rq.charAt(0)=='4'||rp.charAt(0)=='4'}\n")
         .append("function engineLabel(e){\n")
         .append(" var k=e.kind||'',m=e.method||'',x=''+(e.extra||'');\n")
         .append(" if((e.status||0)==101)return 'upgrade WS 101';\n")
         .append(" if(k=='WS'){\n")
         .append("  if(x.indexOf('upgrade selesai')>=0||x.indexOf('client disconnect (41)')>=0)return null;\n")
         .append("  var rq=''+(e.reqPreview||''),rp=''+(e.respPreview||'');\n")
         .append("  if(rq.charAt(0)=='4'||rp.charAt(0)=='4')return null;\n")
         .append("  var n=(e.reqLen||0)||(e.respLen||0)||0;\n")
         .append("  return n>0?('WS '+n+' B'):null}\n")
         .append(" if(m=='POST'){var n2=e.respLen||0;return n2>0?('POST '+n2+' B'):null}\n")
         .append(" if(m=='GET'){\n")
         .append("  var rl=e.respLen||0;\n")
         .append("  if(rl<=0)return null;\n")
         .append("  if((e.respPreview||'')=='2:6')return 'noop '+rl+' B';\n")
         .append("  if(x.indexOf('open sid=')==0)return 'open '+rl+' B';\n")
         .append("  return 'GET '+rl+' B'}\n")
         .append(" return null}\n")
         .append("function engineTail(e){\n")
         .append(" var x=''+(e.extra||'');\n")
         .append(" if(x.indexOf('upgrade selesai')>=0)return 'upgrade selesai';\n")
         .append(" if(x.indexOf('client disconnect (41)')>=0)return 'client disconnect (41)';\n")
         .append(" return null}\n")
         /* ---- koma/titik-koma → ' · ' di luar kurung (fakta tetap utuh) ---- */
         .append("function factSep(s){var out=[],d=0,cur='';\n")
         .append(" for(var i=0;i<s.length;i++){var c=s.charAt(i);\n")
         .append("  if(c=='(')d++;\n")
         .append("  if(c==')')d=d>0?d-1:0;\n")
         .append("  if((c==','||c==';')&&d==0){var t=cur.trim();if(t)out.push(t);cur=''}\n")
         .append("  else cur+=c}\n")
         .append(" var t2=cur.trim();if(t2)out.push(t2);\n")
         .append(" return out.join(' · ')}\n")
         /* ---- baris tunggal (R16: kata server apa adanya) ---- */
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
         .append("  if(k=='WS'&&m=='WS'){\n")
         .append("   var ev=eventOf(e);\n")
         .append("   if(ev)return 'WS EVENT (no ack): '+ev.pkt;\n")
         .append("   var lp=''+p,cl=null;\n")
         .append("   if(lp.indexOf(' close')>0)cl='close';\n")
         .append("   if(lp.indexOf(' berakhir')>0)cl='berakhir';\n")
         .append("   var sz=(e.respLen||0)||(e.reqLen||0)||0;\n")
         .append("   var t='WS sid='+sidOf(e)+(cl?' '+cl:' → '+(e.status||0));\n")
         .append("   if(!cl&&sz>0)t+=' · '+fmtB(sz);\n")
         .append("   return t}\n")
         .append("  return (m||'GET')+' '+p+' → '+(e.status||0)+' · '+(e.durMs||0)+' ms'}\n")
         .append(" var lc=loginchkOf(e);\n")
         .append(" var file=lc?lc.file:normQ(p);\n")
         .append(" var t=(m||'GET')+' '+file+' → '+(e.status||0)+' · '+(e.durMs||0)+' ms';\n")
         .append(" if(k!='WS'||(e.respLen||0)>0)t+=' · '+fmtB(e.respLen||0);\n")
         .append(" return t}\n")
         .append("function lineHead(e){\n")
         .append(" var t=(''+(e.time||'')).substring(11);\n")
         .append(" var lv=(e.level||'')=='ERROR'?' ERROR':'';\n")
         .append(" return t+' '+emojiOf(e)+lv+' '+e.port+' '}\n")
         /* ---- ↳ detail (R25: param sisanya; R29: fakta sesi) ---- */
         .append("function detailsOf(e){\n")
         .append(" var k=e.kind||'',m=e.method||'',p=''+(e.path||''),x=''+(e.extra||'');\n")
         .append(" if(k=='WATCH'||k=='BOOT'||k=='SYS'||k=='EXTRACT'||k=='CRASH')return [];\n")
         .append(" var out=[],extra=maskTok(e.extra||'');\n")
         .append(" if(k=='CLIENT'){\n")
         .append("  if(e.reqPreview)out.push(['request: '+e.reqPreview]);\n")
         .append("  if(e.respPreview)out.push(['response: '+e.respPreview]);\n")
         .append("  if(e.stack)out.push(['stack: '+e.stack]);\n")
         .append("  if(extra)out.push(['sid: '+extra]);\n")
         .append("  return out}\n")
         .append(" if(isSockio(e)){\n")
         .append("  if(x.indexOf('long-poll timeout')==0){\n")
         .append("   var i=x.indexOf(' — sesi ');\n")
         .append("   if(i>0)out.push([factSep(x.slice(i+3))]);\n")
         .append("   return out}\n")
         .append("  if(k=='WS'&&m=='WS'){\n")
         .append("   var ev=eventOf(e);\n")
         .append("   if(ev){if(ev.dt)out.push([ev.dt]);return out}\n")
         .append("   var lp=''+p;\n")
         .append("   if(lp.indexOf(' close')>0||lp.indexOf(' berakhir')>0){\n")
         .append("    var i2=x.indexOf(': sesi ');\n")
         .append("    if(i2>0)out.push([factSep(x.slice(i2+2))]);\n")
         .append("    else if(x)out.push([x]);\n")
         .append("    return out}\n")
         .append("   return out}\n")
         .append("  if(x)out.push([x]);\n")
         .append("  return out}\n")
         .append(" var lc=loginchkOf(e);\n")
         .append(" if(lc){if(lc.rest)out.push([lc.rest]);return out}\n")
         .append(" if((e.status||0)>=400)return [];\n")
         .append(" if(extra.indexOf(' | DECODED-XOR: ')>=0){\n")
         .append("  var i3=extra.indexOf(' | DECODED-XOR: '),head=extra.substring(0,i3),\n")
         .append("      payload=extra.substring(i3+' | DECODED-XOR: '.length);\n")
         .append("  if(payload.indexOf('\\n')>=0){\n")
         .append("   if(head)out.push([head]);\n")
         .append("   var blk=['DECODED-XOR:'],ls=payload.split('\\n');\n")
         .append("   for(var j2=0;j2<ls.length;j2++)blk.push('      '+ls[j2]);\n")
         .append("   out.push(blk);\n")
         .append("  }else{\n")
         .append("   out.push([(head?head+' | DECODED-XOR: ':'DECODED-XOR: ')+payload])\n")
         .append("  }\n")
         .append("  return out}\n")
         .append(" return out}\n")
         /* ---- item = hasil render satu baris (+↳) — dipakai DOM & salin ---- */
         .append("function itemOf(e,main,dtls){\n")
         .append(" var err=(e.level||'')=='ERROR';\n")
         .append(" var d=[];\n")
         .append(" if(dtls!=null){for(var i=0;i<dtls.length;i++)d.push(dtls[i])}\n")
         .append(" else{var dd=detailsOf(e);for(var j=0;j<dd.length;j++){for(var q=0;q<dd[j].length;q++)d.push(dd[j][q])}}\n")
         .append(" return {seq:e.seq,time:(''+(e.time||'')).substring(11),port:e.port,\n")
         .append("  emoji:emojiOf(e),err:err,main:main||mainText(e),dtls:d}}\n")
         .append("function itemLines(it){\n")
         .append(" var out=[headOf(it)+it.main];\n")
         .append(" for(var i=0;i<it.dtls.length;i++)out.push('↳ '+it.dtls[i]);\n")
         .append(" return out}\n")
         .append("function headOf(it){\n")
         .append(" return it.time+' '+it.emoji+(it.err?' ERROR':'')+' '+it.port+' '}\n")
         .append("function itemHtml(it){\n")
         .append(" var st=''+(it.st||'');\n")
         .append(" var h='<div class=\"ev'+(it.err?' r':'')+'\"><span class=tm>'+esc(it.time)+'</span> <span>'+it.emoji+'</span>';\n")
         .append(" if(it.err)h+=' <span class=etag>ERROR</span>';\n")
         .append(" h+=' <span class=pt>'+it.port+'</span> '+esc(it.main)+'</div>';\n")
         .append(" if(it.dtls.length){h+='<div class=dtl>';\n")
         .append("  for(var j=0;j<it.dtls.length;j++)h+='<div class=dl>'+esc(it.dtls[j])+'</div>';\n")
         .append("  h+='</div>'}\n")
         .append(" return h}\n")
         /* ---- R26: ×N — kunci pengulangan identik ---- */
         .append("function xkey(e){\n")
         .append(" if((e.kind||'')!='HTTP')return null;\n")
         .append(" if(isSockio(e))return null;\n")
         .append(" if((''+(e.path||'')).indexOf('/loginchecknative')>=0)return null;\n")
         .append(" var st=e.status||0;\n")
         .append(" if(st<200||st>=400)return null;\n")
         .append(" if((e.respLen||0)<=0)return null;\n")
         .append(" return e.port+'|'+normQ(e.path)+'|'+st+'|'+(e.respLen||0)}\n")
         .append("function msRange(ms){\n")
         .append(" var mn=ms[0],mx=ms[0],same=true;\n")
         .append(" for(var i=1;i<ms.length;i++){if(ms[i]<mn)mn=ms[i];if(ms[i]>mx)mx=ms[i];if(ms[i]!=ms[0])same=false}\n")
         .append(" return same?(mn+' ms'):(mn+'–'+mx+' ms')}\n")
         .append("function xMain(base,n,ms){\n")
         .append(" var i=base.indexOf(' → ');\n")
         .append(" if(i<0)return base;\n")
         .append(" var head=base.slice(0,i),rest=base.slice(i+3);\n")
         .append(" var st=rest.split(' ')[0];\n")
         .append(" var sz='';var ps=rest.split(' · ');\n")
         .append(" for(var q=1;q<ps.length;q++){if(/ B$| KB$| MB$/.test(ps[q]))sz=ps[q]}\n")
         .append(" return head+' ×'+n+' → '+st+' · '+sz+' · '+msRange(ms)}\n")
         /* ---- boot = 1 baris \"up\" milik server + ↳ detail (R18) ---- */
         .append("function isBootish(e){var k=e.kind||'';return k=='BOOT'||k=='SYS'||k=='EXTRACT'}\n")
         .append("function isBootUp(e){return (e.kind||'')=='BOOT'&&(''+(e.path||'')).indexOf('mini-server up')==0}\n")
         /* ---- MESIN RENDER SATU (pushEntry) — dipakai batch (textLines) & live ---- */
         .append("function pushEntry(e,emit){\n")
         .append(" if(!BUP&&isBootish(e)){\n")
         .append("  if(isBootUp(e)){\n")
         .append("   var dt=[];\n")
         .append("   for(var j=0;j<BBUF.length;j++){\n")
         .append("    var bit=itemOf(BBUF[j]);dt.push(headOf(bit)+bit.main)}\n")
         .append("   var it=itemOf(e,null,dt);COPYL[e.seq]=itemLines(it);emit(it);\n")
         .append("   BBUF=[];BUP=true;return}\n")
         .append("  BBUF.push(e);return}\n")
         .append(" if((e.kind||'')=='BOOT'||(e.kind||'')=='SYS'||(e.kind||'')=='EXTRACT'){\n")
         .append("  var pth=''+(e.path||'');\n")
         .append("  if((e.kind||'')=='EXTRACT'){flushPendStale(emit,e.time);flushChat(emit);flushScr(emit);flushSeed(emit);EXTB.push(e);return}\n")
         .append("  if(pth.indexOf('SDK-CONFIG seed:')==0){flushPendStale(emit,e.time);flushChat(emit);flushScr(emit);flushExt(emit);SEEDB.push(e);return}\n")
         .append("  flushPendStale(emit,e.time);flushChat(emit);flushScr(emit);flushExt(emit);flushSeed(emit);\n")
         .append("  var it2=itemOf(e);COPYL[e.seq]=itemLines(it2);emit(it2);return}\n")
         .append(" if((e.kind||'')=='CLIENT'){\n")
         .append("  var m=e.method||'';\n")
         .append("  if(m=='console.log'||m=='lifecycle'){flushPendStale(emit,e.time);flushScr(emit);flushExt(emit);flushSeed(emit);CHATB.push(e);return}\n")
         .append("  if(m=='script'){flushPendStale(emit,e.time);flushChat(emit);flushExt(emit);flushSeed(emit);SCRBN.push(e);return}\n")
         .append("  flushPendStale(emit,e.time);flushChat(emit);flushScr(emit);flushExt(emit);flushSeed(emit);\n")
         .append("  var it3=itemOf(e);COPYL[e.seq]=itemLines(it3);emit(it3);return}\n")
         .append(" if(isSockio(e)){\n")
         .append("  var lab=engineLabel(e);\n")
         .append("  if(lab!=null||((e.kind||'')=='WS'&&engineTail(e))){\n")
         .append("   flushChat(emit);flushScr(emit);flushExt(emit);flushSeed(emit);\n")
         .append("   var sid=sidOf(e)||('?');\n")
         .append("   var pd=PEND[sid];\n")
         .append("   if(!pd){pd={parts:[],tail:null,seqs:[],lastT:(''+(e.time||'')).substring(11),lastE:e,ord:++PENDORD};PEND[sid]=pd}\n")
         .append("   if(lab!=null)pd.parts.push(lab);\n")
         .append("   var tl=engineTail(e);\n")
         .append("   if(tl)pd.tail=tl;\n")
         .append("   pd.seqs.push(e.seq);pd.lastT=(''+(e.time||'')).substring(11);pd.lastE=e;\n")
         .append("   return}\n")
         .append("  flushPendSid(emit,sidOf(e)||('?'));\n")
         .append("  flushChat(emit);flushScr(emit);flushExt(emit);flushSeed(emit);\n")
         .append("  var it4=itemOf(e);COPYL[e.seq]=itemLines(it4);emit(it4);return}\n")
         .append(" flushPendStale(emit,e.time);flushChat(emit);flushScr(emit);flushExt(emit);flushSeed(emit);\n")
         .append(" var xk=xkey(e);\n")
         .append(" if(xk){\n")
         .append("  var g=XKEY[xk];\n")
         .append("  if(g){g.n++;g.ms.push(e.durMs||0);\n")
         .append("   var it5={seq:g.seq,time:g.time,port:g.port,emoji:g.emoji,err:false,\n")
         .append("    main:xMain(g.main,g.n,g.ms),dtls:[]};\n")
         .append("   COPYL[g.seq]=itemLines(it5);emit(it5,true);return}\n")
         .append("  var it6=itemOf(e,null,[]);XKEY[xk]={seq:e.seq,n:1,ms:[e.durMs||0],time:it6.time,\n")
         .append("   port:it6.port,emoji:it6.emoji,main:it6.main};\n")
         .append("  COPYL[e.seq]=itemLines(it6);emit(it6);return}\n")
         .append(" var it7=itemOf(e);COPYL[e.seq]=itemLines(it7);emit(it7)}\n")
         .append("function flushPendSid(emit,sid){\n")
         .append(" var pd=PEND[sid];if(!pd)return;\n")
         .append(" var pe=pd.lastE;\n")
         .append(" var main='socket.io sid='+sid+(pd.parts.length?' — '+pd.parts.join(' · '):'')+(pd.tail?' — '+pd.tail:'');\n")
         .append(" var it={seq:pd.seqs[0],time:pd.lastT,port:pe.port,emoji:'\\uD83D\\uDD11',\n")
         .append("  err:false,main:main,dtls:[]};\n")
         .append(" COPYL[pd.seqs[0]]=itemLines(it);\n")
         .append(" for(var j=0;j<pd.seqs.length;j++)COPYL[pd.seqs[j]]=COPYL[pd.seqs[0]];\n")
         .append(" delete PEND[sid];\n")
         .append(" emit(it)}\n")
         .append("function flushPend(emit){\n")
         .append(" var ks=[];for(var k in PEND)ks.push(k);\n")
         .append(" ks.sort(function(a,b){return PEND[a].ord-PEND[b].ord});\n")
         .append(" for(var i=0;i<ks.length;i++)flushPendSid(emit,ks[i])}\n")
         /* batas detik: pend sesi yang menunggu frame di detik SELESAI di-flush
          * (R28) — frame sesi lain di detik yang sama tetap lanjut menggabung */
         .append("function flushPendStale(emit,t){\n")
         .append(" var mmss=(''+(t||'')).substring(3,8);\n")
         .append(" var ks=[];for(var k in PEND)ks.push(k);\n")
         .append(" ks.sort(function(a,b){return PEND[a].ord-PEND[b].ord});\n")
         .append(" for(var i=0;i<ks.length;i++){\n")
         .append("  if(PEND[ks[i]].lastT.substring(3,8)!=mmss)flushPendSid(emit,ks[i])}}\n")
         .append("function flushChat(emit){\n")
         .append(" if(!CHATB.length)return;\n")
         .append(" var tx=[];for(var i=0;i<CHATB.length;i++)tx.push(''+CHATB[i].path);\n")
         .append(" var it={seq:CHATB[0].seq,time:(''+(CHATB[0].time||'')).substring(11),\n")
         .append("  port:CHATB[0].port,emoji:'\\uD83D\\uDCDC',err:false,\n")
         .append("  main:'CLIENT '+tx.join(' · '),dtls:[]};\n")
         .append(" COPYL[CHATB[0].seq]=itemLines(it);\n")
         .append(" for(var j=0;j<CHATB.length;j++)COPYL[CHATB[j].seq]=COPYL[CHATB[0].seq];\n")
         .append(" CHATB=[];emit(it)}\n")
         .append("function flushScr(emit){\n")
         .append(" if(!SCRBN.length)return;\n")
         .append(" var tx=[];for(var i=0;i<SCRBN.length;i++){\n")
         .append("  var t=''+SCRBN[i].path;\n")
         .append("  if(t.indexOf('script mulai: ')==0)t=t.slice('script mulai: '.length);\n")
         .append("  var d=SCRBN[i].durMs;\n")
         .append("  tx.push(t+(d!=null&&d>=0?(' '+d+' ms'):''))}\n")
         .append(" var it={seq:SCRBN[0].seq,time:(''+(SCRBN[0].time||'')).substring(11),\n")
         .append("  port:SCRBN[0].port,emoji:'\\uD83D\\uDCDC',err:false,\n")
         .append("  main:'CLIENT script ×'+SCRBN.length+' — '+tx.join(' · '),dtls:[]};\n")
         .append(" COPYL[SCRBN[0].seq]=itemLines(it);\n")
         .append(" for(var j=0;j<SCRBN.length;j++)COPYL[SCRBN[j].seq]=COPYL[SCRBN[0].seq];\n")
         .append(" SCRBN=[];emit(it)}\n")
         .append("function flushExt(emit){\n")
         .append(" if(!EXTB.length)return;\n")
         .append(" var tx=[];for(var i=0;i<EXTB.length;i++)tx.push(''+EXTB[i].path);\n")
         .append(" var it={seq:EXTB[0].seq,time:(''+(EXTB[0].time||'')).substring(11),\n")
         .append("  port:EXTB[0].port,emoji:'\\uD83E\\uDDE9',err:false,\n")
         .append("  main:tx.join(' · '),dtls:[]};\n")
         .append(" COPYL[EXTB[0].seq]=itemLines(it);\n")
         .append(" for(var j=0;j<EXTB.length;j++)COPYL[EXTB[j].seq]=COPYL[EXTB[0].seq];\n")
         .append(" EXTB=[];emit(it)}\n")
         .append("function flushSeed(emit){\n")
         .append(" if(!SEEDB.length)return;\n")
         .append(" var tx=[];for(var i=0;i<SEEDB.length;i++){\n")
         .append("  var t=''+SEEDB[i].path;\n")
         .append("  if(t.indexOf('SDK-CONFIG seed: ')==0)t=t.slice('SDK-CONFIG seed: '.length);\n")
         .append("  tx.push(t)}\n")
         .append(" var it={seq:SEEDB[0].seq,time:(''+(SEEDB[0].time||'')).substring(11),\n")
         .append("  port:SEEDB[0].port,emoji:'\\uD83D\\uDCF2',err:false,\n")
         .append("  main:'SDK-CONFIG seed ×'+SEEDB.length+' — '+tx.join(' · '),dtls:[]};\n")
         .append(" COPYL[SEEDB[0].seq]=itemLines(it);\n")
         .append(" for(var j=0;j<SEEDB.length;j++)COPYL[SEEDB[j].seq]=COPYL[SEEDB[0].seq];\n")
         .append(" SEEDB=[];emit(it)}\n")
         .append("function flushAll(emit){flushPend(emit);flushChat(emit);flushScr(emit);flushExt(emit);flushSeed(emit)}\n")
         /* ---- entryLines/isDup (kompat salin baris tunggal) ---- */
         .append("function normPath(p){return (''+p).replace(/[?&](rnd|v)=[^&]*/g,'')}\n")
         .append("function dupKey(e){\n")
         .append(" var k=e.kind||'';\n")
         .append(" if(k!='HTTP'&&k!='WS')return null;\n")
         .append(" if((e.status||0)>=400)return null;\n")
         .append(" var pv=e.respPreview;if(!pv)return null;\n")
         .append(" return e.port+' '+normPath(e.path)+' '+(e.respLen||0)+' '+pv}\n")
         .append("function isDup(e){var k=dupKey(e);if(k==null)return false;\n")
         .append(" if(SEEN[k])return true;SEEN[k]=1;return false}\n")
         .append("function entryLines(e,dup){\n")
         .append(" var it=itemOf(e);\n")
         .append(" var out=[headOf(it)+it.main];\n")
         .append(" if(dup)return out;\n")
         .append(" for(var i=0;i<it.dtls.length;i++)out.push('↳ '+it.dtls[i]);\n")
         .append(" return out}\n")
         /* ---- textLines murni — batch penuh (salin + uji verify) ---- */
         .append("function textLines(list){\n")
         .append(" PEND={};PENDORD=0;CHATB=[];SCRBN=[];EXTB=[];SEEDB=[];XKEY={};XIDX={};\n")
         .append(" var out=[];\n")
         .append(" function emit(it,upd){\n")
         .append("  var lines=itemLines(it);\n")
         .append("  if(upd&&it.seq!=null&&XIDX[it.seq]!=null){out[XIDX[it.seq]]=lines[0];return}\n")
         .append("  if(it.seq!=null)XIDX[it.seq]=out.length;\n")
         .append("  for(var j=0;j<lines.length;j++)out.push(lines[j])}\n")
         .append(" for(var i=0;i<list.length;i++)pushEntry(list[i],emit);\n")
         .append(" flushAll(emit);\n")
         .append(" return out}\n")
         /* ---- DOM render — mesin render yang sama (R15 satu alur) ---- */
         .append("function emitItem(it,upd){\n")
         .append(" var tb=$('tb');\n")
         .append(" var ex=upd?tb.querySelector('[data-seq=\"'+it.seq+'\"]'):null;\n")
         .append(" if(ex){ex.innerHTML=itemHtml(it);return}\n")
         .append(" var div=document.createElement('div');\n")
         .append(" div.className='ln'+(it.err?' r':'');\n")
         .append(" div.setAttribute('data-seq',it.seq);\n")
         .append(" div.innerHTML=itemHtml(it);\n")
         .append(" tb.appendChild(div)}\n")
         .append("function append(list){var tb=$('tb'),sc=$('stream');\n")
         .append(" var pin=sc.scrollTop+sc.clientHeight>=sc.scrollHeight-60;\n")
         .append(" function emitA(it,upd){emitItem(it,upd);if(!upd)LASTSUM=headOf(it)+it.main}\n")
         .append(" for(var i=0;i<list.length;i++){\n")
         .append("  var e=list[i];ENT[e.seq]=e;\n")
         .append("  pushEntry(e,emitA);\n")
         .append(" }\n")
         .append(" flushAll(emitA);\n")
         .append(" var rs=tb.children;var over=rs.length-MAXC;\n")
         .append(" for(var j2=0;j2<over;j2++)tb.removeChild(rs[0]);\n")
         .append(" applyFilter();\n")
         .append(" if(LASTSUM)$('sum').innerHTML='<b>terakhir penting:</b> '+esc(LASTSUM);\n")
         .append(" if(pin)sc.scrollTop=sc.scrollHeight}\n")
         .append("function plainText(e){var it=itemOf(e);return headOf(it)+it.main}\n")
         /* ---- filter & salin (teks = PERSIS teks render — pola 81.3) ---- */
         .append("function isBad(e){\n")
         .append(" if((e.level||'')=='ERROR')return true;\n")
         .append(" if((e.kind||'')=='CRASH')return true;\n")
         .append(" if((e.kind||'')=='CLIENT'){\n")
         .append("  if((e.error||'').length)return true;\n")
         .append("  var m=e.method||'',p=''+(e.path||'');\n")
         .append("  if(m=='longtask'||m.indexOf('warn')>=0)return true;\n")
         .append("  if(m=='watchdog'&&p.indexOf('tidak merespons')>=0)return true;\n")
         .append(" }\n")
         .append(" return false}\n")
         .append("function pass(e){\n")
         .append(" if(S.err&&!isBad(e))return false;\n")
         .append(" if(S.q){var t=((e.method||'')+' '+(e.path||'')+' '+(e.reqPreview||'')+' '+(e.respPreview||'')+' '+(e.extra||'')+' '+(e.error||'')+' '+(e.stack||'')).toLowerCase();if(t.indexOf(S.q)<0)return false}\n")
         .append(" return true}\n")
         .append("function applyFilter(){var rs=$('tb').children;\n")
         .append(" for(var i=0;i<rs.length;i++){var e=ENT[rs[i].getAttribute('data-seq')];\n")
         .append("  rs[i].style.display=(e&&!pass(e))?'none':''}}\n")
         .append("function copyLines(e){\n")
         .append(" if(COPYL[e.seq])return COPYL[e.seq];\n")
         .append(" return entryLines(e,isDup(e))}\n")
         .append("function renderCrash(){fetch('/crash').then(function(r){return r.json()}).then(function(j){\n")
         .append(" var w=$('crashbn');if(!j||!j.latest){w.style.display='none';w.innerHTML='';return}\n")
         .append(" if(j.latest.name==CRASHLATEST&&w.style.display=='block')return;\n")
         .append(" CRASHLATEST=j.latest.name;var t=j.latest.text||'';\n")
         .append(" w.innerHTML='<div class=ch>'+ic('octagon')+' CRASH — '+esc(j.latest.name)+' ('+Math.round(j.latest.bytes/1024)+' KB)</div><div class=cd>crash Java di proses game — laporan mentah:</div><pre>'+esc(t)+'</pre>';\n")
         .append(" w.style.display='block'}).catch(function(){})}\n")
         .append("function flashSum(msg){$('sum').innerHTML='<b>'+esc(msg)+'</b>';\n")
         .append(" setTimeout(function(){if(LASTSUM)$('sum').innerHTML='<b>terakhir penting:</b> '+esc(LASTSUM)},4000)}\n")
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
         .append("function note(c2,icon,txt){var d=document.createElement('div');d.className='nt '+c2;d.innerHTML=ic(icon)+'<span>'+txt+'</span>';$('notices').appendChild(d)}\n")
         .append("function url(){return '/logs?mode=all&limit=1000&since='+S.since}\n")
         .append("function poll(){\n")
         .append(" if(!S.auto){setTimeout(poll,500);return}\n")
         .append(" fetch(url()).then(function(r){return r.json()}).then(function(j){\n")
         .append("  if(j.gap&&j.entries.length)note('nt-w','warn','GAP: sebagian entri tidak muat di memori — arsip disk tetap utuh');\n")
         .append("  if(j.entries.length){append(j.entries);S.since=j.seqNewest}\n")
         .append("  var tot=(j.droppedGlobal||0)+(j.droppedPort||0);\n")
         .append("  if(tot>0&&tot!==lastDrop){lastDrop=tot;note('nt-e','x','buffer penuh: '+tot+' entri terbuang — arsip disk tetap utuh')}\n")
         .append("  pollN++;if(pollN%3==0)renderCrash();\n")
         .append("  setTimeout(poll,1200);\n")
         .append(" }).catch(function(){setTimeout(poll,3000)})}\n")
         .append("document.title='DB LOCAL SERVER :'+location.port;\n")
         .append("paintIcons();renderCrash();poll();\n");
        return s.toString();
    }
}
