package com.db.local.server;

import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.Map;
import java.util.concurrent.CountDownLatch;

/**
 * Inti mini-server: SATU proses, 8 listener, SEMUA bind 127.0.0.1 — v37 peta
 * port baru (arahan owner, kamus main.min.js — lihat LoggerCore):
 *   9527 → StaticHandler CONFIG-BIN (setting_BS_Android.bin, mirror configus…:443)
 *   5050 → StaticHandler CONFIG-SERVER (config bin `url`+`update`: index-native.html
 *          + bs/upgrade — cermin dragonh5cdn…:443) + chain /socket.io/ login
 *          + /log/client capture — pola v3 terbukti: socket.io login dijawab DI
 *          ORIGIN HALAMAN, kini origin halaman = 5050 (kawat url pindah)
 *   5051 → SocketIoHandler LOGIN-SERVER (loginClient — TSSocketClient
 *          "login-server"; URL dari native getLoginServer = loginServer +
 *          loginPort; config bin loginPort + loginWebPort = 5051 via
 *          normalisasi StaticHandler) + /loginchecknative native
 *   5052 → SocketIoHandler MAIN-SERVER (mainClient — serverItem.url ACK)
 *   5053 → SocketIoHandler CHAT-SERVER (chatClient — serverItem.chaturl/
 *          registChat _chatServerUrl)
 *   5054 → SocketIoHandler DUNGEON-SERVER (dungeonClient — serverItem.dungeonurl/
 *          myTeamServerSocketUrl)
 *   9530 → SdkHandler (API SDK t4game, mirror qsdk…:80)
 *   4000 → LoggerHandler (fallback 4001) — dashboard debug; index monitor dari
 *          android/data/server/monitor/ (file live), fallback embedded
 * 9528 MATI — semua kawat yang menunjuknya (config bin url/update/loginPort,
 * serverList url, serversetting loginserver) diganti port baru.
 * Murni java.* (tanpa import android.*) agar bisa diuji di desktop JVM sebelum
 * di-dex ke classes2.dex.
 */
public final class ServerCore {

    public static final class StartResult {
        public final int loggerPort;
        public final boolean loggerFallback;
        public StartResult(int loggerPort, boolean loggerFallback) {
            this.loggerPort = loggerPort; this.loggerFallback = loggerFallback;
        }
    }

    /**
     * @param docroot        folder server/ hasil ekstraksi (isi = bs/…)
     * @param assets         sumber asset fallback (null pada desktop) untuk 9527
     * @param readyEarly     latch ekstraksi tahap awal (db/ + html + manifest + js)
     */
    public static StartResult start(final java.io.File docroot,
                                    final StaticHandler.AssetsSource assets,
                                    final CountDownLatch readyEarly) {
        // CONFIG-BIN 9527 — setting_BS_Android.bin (anti-race: assets dulu) +
        // v37 NORMALISASI PORT: file dari APK/device lama menunjuk 9528/5050
        // → saat menyaji, kunci url/update/loginPort/loginWebPort ditata ulang
        // ke konstanta aktif (edit live android/data — StaticHandler)
        final StaticHandler configBinHandler = new StaticHandler(docroot, assets, null,
                LoggerCore.PORT_CONFIG_BIN);
        // CONFIG-SERVER 5050 — kawat config bin url+update (halaman + upgrade +
        // resource). Chain: /log/client → capture, /socket.io/ → LOGIN-SERVER
        // (origin halaman — pola v3 terbukti di 6 log device).
        final StaticHandler staticHandler = new StaticHandler(docroot, assets, readyEarly,
                LoggerCore.PORT_CONFIG);
        // Bagian 72 CAPTURE CLIENT — penerima event halaman game (console/js
        // error/pemuatan script & media/XHR yang TIDAK PERNAH sampai ke
        // listener HTTP karena dijawab shell EgretNative dari penyimpanan
        // lokal). Arahan owner: "kalau loading ya dia itu loading apa !
        // lihat log eruda sebagai contoh goblok !!"
        // v37 — serversetting.json live di android/data ditata ulang saat BOOT
        // (loginserver → LOGIN-SERVER 5051) — kawat benar sejak detik pertama
        StaticHandler.normalizeServersettingBoot(docroot);
        final ClientLogHandler clientLog = new ClientLogHandler();
        final SdkHandler sdk = new SdkHandler();
        // v37 — SATU handler per peran (kamus main.min.js: TSSocketClient):
        //   LOGIN-SERVER 5051 (verifyEnable=false — BEDAH: loginClient hanya
        //   kirim 6 event atlas) · MAIN 5052 / CHAT 5053 / DUNGEON 5054
        //   (verifyEnable=true — verify challenge + ACK file).
        // Chain /socket.io/ di 5050 memakai handler LOGIN yang sama — pola v3
        // (origin halaman) tetap hidup di samping listener 5051 penuh.
        final SocketIoHandler login = new SocketIoHandler(LoggerCore.B_LOGIN, false);
        final SocketIoHandler game  = new SocketIoHandler(LoggerCore.B_MAIN, true);
        final SocketIoHandler chat  = new SocketIoHandler(LoggerCore.B_CHAT, true);
        final SocketIoHandler dungeon = new SocketIoHandler(LoggerCore.B_DUNGEON, true);

        int loggerPort = LoggerCore.PORT_LOGGER;
        boolean fallback = false;
        ServerSocket loggerSock = tryBind(LoggerCore.PORT_LOGGER);
        if (loggerSock == null) {
            loggerSock = tryBind(LoggerCore.PORT_FALLBACK);
            fallback = true;
            loggerPort = LoggerCore.PORT_FALLBACK;
        }
        final int fLoggerPort = loggerPort;
        final ServerSocket fLoggerSock = loggerSock;
        final LoggerHandler fLoggerHandler = new LoggerHandler(fLoggerPort);

        // v3 FIX STUCK (Bagian 69) — chain path-based di ORIGIN HALAMAN: kini
        // origin halaman = 5050 (kawat config bin `url`) → chain pindah ke 5050.
        // Alasan tetap: satu-satunya host:port yang runtime XHR Egret bukti
        // tercapai = origin halaman (semua request JS di 6 log device = origin
        // halaman); socket.io client mengirim URL absolut — tercapai baik bila
        // runtime menghormati URL absolut MAUPUN bila ia memaksa origin halaman.
        // Listener LOGIN-SERVER 5051 penuh tetap hidup (kawat loginPort +
        // loginWebPort = 5051) — dua-duanya dijawab, tidak ada yang stuck.
        final HttpWorker.Handler configChain = (req, out, sock) -> {
            String p = (req.path == null || req.path.isEmpty()) ? req.rawPath : req.path;
            if (p != null && p.startsWith("/log/client")) {
                return clientLog.handle(req, out, sock);
            }
            if (p != null && (p.startsWith("/socket.io/") || p.startsWith("/socket.io?"))) {
                return login.handle(req, out, sock);
            }
            return staticHandler.handle(req, out, sock);
        };
        bindAndServe(LoggerCore.PORT_CONFIG_BIN, configBinHandler, "CONFIG-BIN setting_BS_Android.bin (mirror configus…:443)");
        bindAndServe(LoggerCore.PORT_CONFIG, configChain, "CONFIG-SERVER url+update: index-native.html + bs/upgrade + chain socket.io login + /log/client (mirror dragonh5cdn…:443)");
        bindAndServe(LoggerCore.PORT_LOGIN, login, "LOGIN-SERVER loginClient socket.io v2.1.2 EIO=3 + loginchecknative (loginPort + loginWebPort = 5051)");
        bindAndServe(LoggerCore.PORT_MAIN, game, "MAIN-SERVER mainClient socket.io v2.1.2 EIO=3 (serverItem.url)");
        bindAndServe(LoggerCore.PORT_CHAT, chat, "CHAT-SERVER chatClient socket.io v2.1.2 EIO=3 (serverItem.chaturl)");
        bindAndServe(LoggerCore.PORT_DUNGEON, dungeon, "DUNGEON-SERVER dungeonClient socket.io v2.1.2 EIO=3 (serverItem.dungeonurl)");
        bindAndServe(LoggerCore.PORT_SDK, sdk, "API SDK t4game (mirror qsdk.t4game.com:80)");

        LoggerCore.fallbackLogger = fallback;
        if (fLoggerSock != null) {
            Thread t = new Thread(() -> serveLoop(fLoggerSock, fLoggerHandler, fLoggerPort),
                    "logger-" + fLoggerPort);
            t.setDaemon(true);
            t.start();
            LoggerCore.BINDS.put(String.valueOf(fLoggerPort),
                    "logger 2-mode" + (fallback ? " (fallback)" : "") + " — OK");
        } else {
            LoggerCore.BINDS.put("4000", "bind FAILED (4000 and 4001 both busy)");
        }
        logBinds();
        LoggerCore.startWatchdog();   // v28: N1 sesi diam + N2 batch client bisu
        return new StartResult(loggerPort, fallback);
    }

    /** v3: hasil bind ikut masuk log (kind SYS) — kelihatan di dashboard & disk.
     *  v36 — BANNER KECIL PER SERVER di stream (arahan owner):
     *  `#SDK-SERVER 9530 : AKTIF` · `#LOGIN-SERVER 5051 : AKTIF` · dst —
     *  satu baris kecil per server, 🚀 satu emoji; detail mirror tetap utuh
     *  di path NDJSON (arsip disk), stream hanya banner. */
    private static void logBinds() {
        synchronized (LoggerCore.BINDS) {
            for (Map.Entry<String, String> en : LoggerCore.BINDS.entrySet()) {
                LoggerCore.Entry e = new LoggerCore.Entry();
                e.port = LoggerCore.PORT_LOGGER;
                e.kind = "SYS";
                e.method = "BIND";
                e.path = "port " + en.getKey() + " — " + en.getValue();
                e.status = en.getValue().contains("OK") ? 0 : 500;
                // v29/v36 — bind OK = 🚀 banner kecil `#<SERVER> <PORT> : AKTIF`;
                // bind GAGAL = 🚫 <port> — tidak di-bind · port hidup: …
                e.bagian = LoggerCore.B_SISTEM;
                if (e.status == 0) {
                    e.icon = "\uD83D\uDE80";   // 🚀
                    e.msg = bannerOf(en.getKey());
                } else {
                    e.icon = "\uD83D\uDEAB";   // 🚫
                    e.msg = en.getKey() + " \u2014 tidak di-bind \u00b7 port hidup: " + aliveList();
                }
                LoggerCore.log(e);
            }
        }
    }

    /** v37 — teks banner kecil per server (kamus main.min.js, arahan owner:
     *  "#SDK-SERVER <PORT> : AKTIF / #LOGIN-SERVER <PORT> : AKTIF / DAN
     *  SETERUSNYA SETIAP SERVER DI KASIH BANNER KECIL"). Port tidak dikenal →
     *  ikut format yang sama. */
    private static String bannerOf(String port) {
        if ("4000".equals(port) || "4001".equals(port))
            return "#LOGGER " + port + " : AKTIF";
        if ("9527".equals(port)) return "#CONFIG-BIN 9527 : AKTIF";
        if ("5050".equals(port)) return "#CONFIG-SERVER 5050 : AKTIF";
        if ("5051".equals(port)) return "#LOGIN-SERVER 5051 : AKTIF";
        if ("5052".equals(port)) return "#MAIN-SERVER 5052 : AKTIF";
        if ("5053".equals(port)) return "#CHAT-SERVER 5053 : AKTIF";
        if ("5054".equals(port)) return "#DUNGEON-SERVER 5054 : AKTIF";
        if ("9530".equals(port)) return "#SDK-SERVER 9530 : AKTIF";
        return "#" + port + " : AKTIF";
    }

    /** daftar port yang benar-benar hidup — untuk baris 🚫 (contoh B). */
    private static String aliveList() {
        StringBuilder b = new StringBuilder(64);
        for (int p : new int[]{LoggerCore.PORT_LOGGER, LoggerCore.PORT_CONFIG_BIN,
                LoggerCore.PORT_CONFIG, LoggerCore.PORT_LOGIN, LoggerCore.PORT_MAIN,
                LoggerCore.PORT_CHAT, LoggerCore.PORT_DUNGEON, LoggerCore.PORT_SDK}) {
            String k = String.valueOf(p);
            String v = LoggerCore.BINDS.get(k);
            if (v == null || !v.contains("OK")) continue;
            if (b.length() > 0) b.append(" \u00b7 ");
            b.append(k);
        }
        return b.length() > 0 ? b.toString() : "-";
    }

    private static void bindAndServe(int port, HttpWorker.Handler handler, String label) {
        ServerSocket ss = tryBind(port);
        if (ss == null) {
            LoggerCore.BINDS.put(String.valueOf(port), label + " — bind FAILED (port in use?)");
            return;
        }
        Thread t = new Thread(() -> serveLoop(ss, handler, port), "listener-" + port);
        t.setDaemon(true);
        t.start();
        LoggerCore.BINDS.put(String.valueOf(port), label + " — OK");
    }

    private static ServerSocket tryBind(int port) {
        try {
            ServerSocket ss = new ServerSocket();
            ss.setReuseAddress(true);
            ss.bind(new InetSocketAddress(InetAddress.getByName("127.0.0.1"), port), 64);
            return ss;
        } catch (IOException ioe) {
            return null;
        }
    }

    private static void serveLoop(final ServerSocket ss, final HttpWorker.Handler handler, final int port) {
        while (true) {
            try {
                final Socket sock = ss.accept();
                sock.setTcpNoDelay(true);
                Thread w = new Thread(() -> new HttpWorker(sock, handler, port).run(), "conn-" + port);
                w.setDaemon(true);
                w.start();
            } catch (IOException ioe) {
                LoggerCore.BINDS.put(String.valueOf(port),
                        "serveLoop stopped: " + ioe.getMessage());
                break;
            } catch (Throwable t) {
                // error YA ERROR — listener TETAP hidup, tapi penyebabnya dicetak
                // (latch 10 dtk — anti-banjir,LoggerCore.scanError)
                LoggerCore.scanError("serveLoop port " + port + " — koneksi gagal (listener tetap hidup)", t);
            }
        }
    }
}
