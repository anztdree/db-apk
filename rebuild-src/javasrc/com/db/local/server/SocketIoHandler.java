package com.db.local.server;

import java.io.BufferedInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayDeque;
import java.util.HashMap;

import java.util.Map;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;

/**
 * Listener 5051 (LOGIN-SERVER) · 5052 (MAIN-SERVER) · 5053 (CHAT-SERVER) ·
 * 5054 (DUNGEON-SERVER) — socket.io v2.1.2 (EIO=3); chain /socket.io/ di 5050
 * memakai handler LOGIN-SERVER yang sama (origin halaman — pola v3).
 *
 * v37 — LISTENER PER PERAN (kamus main.min.js TSSocketClient, arahan owner
 * peta port baru):
 *   5051 LOGIN-SERVER  (loginClient — TSSocketClient "login-server";
 *        verifyEnable=false — hanya 6 event atlas) + /loginchecknative native
 *   5052 MAIN-SERVER   (mainClient — serverItem.url; verifyEnable=true)
 *   5053 CHAT-SERVER   (chatClient — serverItem.chaturl; verifyEnable=true)
 *   5054 DUNGEON-SERVER (dungeonClient — serverItem.dungeonurl; verifyEnable=true)
 *   + chain /socket.io/ di 5050 (origin halaman — pola v3 terbukti) memakai
 *     handler LOGIN yang sama.
 * Routing event tetap BY EVENT (verify / 6 event atlas → LoginAck; lainnya →
 * ACK-GATE main-server/dungeon-server/chat-server per dirFor) — listener mana
 * pun menerima, jawaban SAMA. role sesi = peran LISTENER (bukan lagi urutan
 * sesi di satu listener).
 *
 * Basis polling/WS 1:1 capture live server asli (Bagian 17, logs backup):
 *   - open: 96 char JSON sid 20 + pingInterval 25000 + pingTimeout 5000, 103 byte
 *   - POST → "ok" text/html; GET long-poll hold; sid unknown → 400 code:1; close → 1
 *   - WS upgrade 101, ping 0x9 → pong 0xA
 *
 * v18 — TRANSPORT ONLY, NOL ACK EVENT (arahan owner, kata-kata persis):
 *   "muncul serverlist harusnya itu sudah bagian dari loginserver yg belum
 *    kita buat , artinya anda tidak memisahkan tugas sebagai mana mestinya..
 *    SDK ya fokus di SDK bukan mlah ngurusin loginserver walaupun itu emang
 *    terkait . dan loginserver pun belum kita rencanakan lebih lanjut ."
 *   Kesalahan 2 v17: listener ini menjawab ACK `User/GetServerList` dengan
 *   serverList fabrikasi ("DragonBall Local") — ITU PEKERJAAN LOGIN SERVER
 *   yang belum diberi rencana. v18: SEMUA ACK event bisnis DIHAPUS
 *   (routeEvent/GameData/ack dihapus). Listener kini murni TRANSPORT:
 *   - engine.io handshake/open/poll/WS upgrade/probe/ping-pong/close —
 *     1:1 capture live server asli (Bagian 17) — transport, bukan loginServer.
 *   - /loginchecknative tetap (glue SDK native: pursetruechild/feedtonight/
 *     singersmooth.onLoginFinished — getInt("code")==0 → WebView lanjut) —
 *     SCOPE SDK, bukan loginServer.
 *   - Setiap frame event `42…` handler.process dicatat VERBATIM PENUH (nol
 *     pangkas) di logger dengan penanda "EVENT (no ack) ... loginServer scope
 *     — not implemented (plan only)" — NOL balasan. Callback JS tidak pernah
 *     dipanggil; game berhenti sebelum layar server list — batas wajar
 *     selama loginServer belum dibangun. Data verbatim ini = bahan perencanaan
 *     login server (docs/LOGIN-SERVER-PLAN.md).
 *
 * LOGIN (5050) — sisa scope SDK:
 *   - /loginchecknative (GET): body raw = thirdParams JS;
 *     divalidasi getInt("code")==0 → WebView lanjut.
 *
 * v21 (Bagian 69) — FIX "SERVERLIST TIDAK MUNCUL" (bukti device owner:
 *   release-mod/log-20261126-181501.ndjson seq 58-61):
 *   BUG v20: handleWebSocket menandai s.upgraded=true SEKETIKA saat handshake
 *   101, SEBELUM engine.io selesai upgrade (probe 2probe/3probe bahkan belum
 *   dikirim). Emit GetServerList datang via POST-polling 3 ms kemudian →
 *   deliver() menulis frame 430 ke socket WS → client (MASIH MODE POLLING)
 *   membuangnya → upgrade pun batal (client tak pernah kirim '5') → poll
 *   berikutnya 10 detik KOSONG (seq 61 "long-poll timeout, no data") → ACK
 *   HILANG → serverlist tidak pernah tampil. Log v20 lama mengaku "ACK 430"
 *   padahal frame tidak sampai = log bohong.
 *   FIX v21 (aturan transport 1:1 engine.io):
 *   1. upgraded=true HANYA saat client mengirim packet upgrade '5' via WS
 *      (bukan saat 101) — probe tidak lagi menandai upgrade.
 *   2. ACK routing = transport ASAL emit: emit via POST-polling → ACK SELALU
 *      masuk antre polling (deliverPolling); emit via WS setelah upgrade →
 *      ACK lewat WS langsung (deliverWs). NOL penulisan WS sebelum '5'.
 *   3. Saat '5' diterima: semua packet yang sempat mengantre pindah ke WS
 *      (migrasi), lalu noop '6' masuk antre polling agar long-poll menggantung
 *      segera kembali (perilaku engine.io asli).
 *   4. Semua tulisan WS dikunci wsWriteLock (deliverWs / migrasi / probe /
 *      pong tidak boleh saling menyela frame).
 *   5. LOG JUJUR: extra mencatat KEMANA frame benar-benar dikirim
 *      ("→ dikirim: antre polling" / "→ dikirim: WS langsung") — tidak ada
 *      lagi klaim ACK tanpa bukti transport.
 *   6. Port di log = port listener SEBENARNYA (header __listenerport dari
 *      HttpWorker) — bukti device v20: entri socket.io di 9528 selama ini
 *      salah label "port":5050.
 *
 * v17 — LOG URL PENUH, NOL PANGKAS (arahan owner: "kalau log nampilin url
 *   socket misal http://127.0.0.1:<port>/socket.io/?EIO=3&transport=polling&t=…
 *   yaaa jangan anda pangkas" + "masih ada yg di sembunyikan"):
 *   - SEMUA entri kini membawa URL LENGKAP scheme://host:port + path + query
 *     (fullUrl() — Host header client; fallback 127.0.0.1:<listener>), bukan
 *     lagi path telanjang "/socket.io/?..." ataupun "sid=..." telanjang.
 *   - Frame WS (open/probe/ping/event/close) memakai URL koneksi WS-nya
 *     sendiri; frame open ws-first yang dikirim server kini DILOG juga.
 *   - Pangkalan data packet dihapus: POST packet tampil PENUH verbatim.
 */
public final class SocketIoHandler implements HttpWorker.Handler {
    public static final int PING_INTERVAL = 25000;
    public static final int PING_TIMEOUT = 5000;
    private static final String WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

    /* ===== v29 — nomor sesi & peran (kontrol owner: sid TIDAK tampil mentah
     * di teks baris — pakai <eio-1>, <eio-2>; sesi ke-1 = LOGIN-SERVER 📡,
     * ke-2+ = MAIN-SERVER 🕹️ (serverItem.url), CHAT 💬 / DUNGEON ⚔️ menyusul saat
     * registChat/chatClient/dungeonClient terlihat — kata main.min.js). */
    private static final java.util.concurrent.atomic.AtomicInteger ORD =
            new java.util.concurrent.atomic.AtomicInteger();

    /** ikon per peran — 📡 LOGIN · 🕹️ MAIN · 💬 CHAT · ⚔️ DUNGEON (banner v35). */
    static String iconOfRole(String role) {
        if (LoggerCore.B_CHAT.equals(role)) return "\uD83D\uDCAC";      // 💬 CHAT-SERVER
        if (LoggerCore.B_DUNGEON.equals(role)) return "\u2694\uFE0F";   // ⚔️ DUNGEON-SERVER
        return LoggerCore.B_LOGIN.equals(role) ? "\uD83D\uDCE1" : "\uD83D\uDD79\uFE0F";
    }

    /** v37 — peran LISTENER (kamus main.min.js TSSocketClient) + verifyEnable
     *  (BEDAH: loginClient=false hanya kirim 6 event atlas; main/chat/dungeon=
     *  true — verify challenge + ACK file). gameMode = alias gameVerify untuk
     *  baris yang masih memakai istilah lama. */
    private final String role0;
    private final boolean gameVerify;
    private final boolean gameMode;   // alias gameVerify (kompat)

    public SocketIoHandler() { this(LoggerCore.B_LOGIN, false); }
    /** @deprecated pakai SocketIoHandler(String role, boolean gameVerify) */
    public SocketIoHandler(boolean gameMode) {
        this(gameMode ? LoggerCore.B_MAIN : LoggerCore.B_LOGIN, gameMode);
    }
    public SocketIoHandler(String role, boolean gameVerify) {
        this.role0 = role;
        this.gameVerify = gameVerify;
        this.gameMode = gameVerify;
    }

    /** v37 — port fallback bila header __listenerport tidak ada. */
    private int fallbackPort() {
        if (LoggerCore.B_MAIN.equals(role0))    return LoggerCore.PORT_MAIN;
        if (LoggerCore.B_CHAT.equals(role0))    return LoggerCore.PORT_CHAT;
        if (LoggerCore.B_DUNGEON.equals(role0)) return LoggerCore.PORT_DUNGEON;
        return LoggerCore.PORT_LOGIN;
    }

    public static final class Session {
        public final String sid;
        public final int ord;                 // v29: nomor sesi (msg pakai <eio-N>)
        public volatile String role;          // v29: LOGIN-SERVER/MAIN-SERVER/CHAT-SERVER/DUNGEON-SERVER
        public final long createdAt = System.currentTimeMillis();
        public final ArrayDeque<String> queue = new ArrayDeque<>();
        /** v30: desc 🧠 (msg) per paket antrean — baris GET yang membawa paket
         *  ini menampilkan fakta ACK/noop PERSIS paketnya (bukan paket lain). */
        public final ArrayDeque<String> brainQueue = new ArrayDeque<>();
        /** v30: desc extra ("berisi: …") per paket antrean — sejajar brainQueue. */
        public final ArrayDeque<String> extraQueue = new ArrayDeque<>();
        public final ReentrantLock lock = new ReentrantLock();
        public volatile boolean closed = false;
        public volatile boolean closePendingNotified = false;

        /* ---- v23 LOG NATURAL (perintah owner: "hlo loading tanpa ada
         * keterangan apapun di log" + "BIAR JELAS KITA ITU KURANGNYA
         * DIMANAAA") — FAKTA sesi yang terlihat di sisi server, ditulis
         * apa adanya di keterangan log: apa yang diterima, apa yang
         * dikirim, upgrade selesai atau tidak. Nol karangan. ---- */
        public int framesIn = 0;              // paket engine.io/socket.io DITERIMA dari client
        public int packetsOut = 0;            // paket yang dikirim/diantrekan ke client
        public final java.util.List<String> eventsSeen =
                new java.util.ArrayList<String>();   // action 42-handler.process (max 20)
        public volatile boolean probeDone = false;   // 2probe diterima (probe WS jalan)
        /** v21: true HANYA setelah client mengirim '5' (upgrade engine.io
         *  selesai) — bukan lagi saat handshake 101. */
        public volatile boolean upgraded = false;
        /** v28 N1: waktu frame TERAKHIR dari client — dibaca watchdog sesi
         *  diam (lapor 10 dtk, ulang tiap 10 dtk — fakta server sendiri). */
        public volatile long lastFrameMs = System.currentTimeMillis();
        /** v28 N1: port listener tempat sesi ini dibuka — identitas baris
         *  watchdog (kata kalimat BIND sendiri, bukan nama karangan). */
        public volatile int listenerPort = -1;
        /** v28 N1: waktu laporan terakhir sesi ini (anti banjir — 1 baris
         *  per 10 dtk per sesi). */
        public volatile long n1ReportMs = 0;
        public volatile OutputStream wsOut = null;   // v6: ACK bisa lewat WS langsung
        /** v21: kunci tulis WS — deliverWs / migrasi upgrade / probe / pong
         *  tidak boleh saling menyela frame di socket yang sama. */
        public final Object wsWriteLock = new Object();
        /* ---- v29: pemantau TUNGGU VERIFY (kata main.min.js: setelah
         * '网络已连接，等待验证' game menunggu event 'verify' — klien clientStartGame
         * hanya jalan sesudahnya; verifyEnable). Fakta server: event verify
         * pernah diterima atau tidak. ---- */
        public volatile boolean verifySeen = false;
        public volatile long verifyWaitStartMs = 0;
        public volatile long lastWaitReportMs = 0;
        public volatile int lastWaitN = -1;
        public volatile long lastTargetReportMs = 0;
        public volatile long lastNoteReportMs = 0;

        /* ---- v31 — FASE GAMESERVER (docs/LOGIN-SERVER-PLAN.md §0.3/§2.5) ----
         * role0/gameVerify: verifyEnable TSSocketClient (BEDAH §instansiasi) —
         * login-server = FALSE; main/chat/dungeon = TRUE. Sesi ke-2+ di
         * listener login (serverItem.url→9528) + SEMUA sesi listener game
         * (5051) = verify-enabled.
         * wsOpen/probeAtMs: FIX upgrade macet — engine.io client (3.2.1,
         * sumber dibaca) menahan '5' sampai Polling.pause selesai
         * (pollComplete), dan respons poll KOSONG (0 B) = parser error
         * (decodePayload('') → callback(err) → Socket.onError → onClose
         * 'transport error') yang MEMBUNUH probe WS — inilah penyebab '5'
         * tidak pernah dikirim (bukti device v22 seq 65-66 + paste v30).
         * verifyChallenge/Sent: challenge XXTEA server→client (kontrak live). */
        public final String role0;                  // peran SAAT dibuat (role berganti via noteEvent)
        public final boolean gameVerify;            // verifyEnable = true
        public volatile boolean wsOpen = false;     // 101 sudah ditulis utk sesi ini
        public volatile long probeAtMs = 0;         // 2probe diterima (jendela release poll)
        public volatile String verifyChallenge = null;  // UUID yang ditantangkan
        public volatile boolean verifyChallengeSent = false;

        Session(String sid, int ord, String role0, boolean gameVerify) {
            this.sid = sid; this.ord = ord;
            this.role0 = role0; this.gameVerify = gameVerify;
        }

        void offer(String pkt) { offer(pkt, null, null); }

        /** v30: offer dgn desc 🧠 + desc extra — ikut paket sampai terkirim. */
        void offer(String pkt, String brain, String extraDesc) {
            lock.lock();
            try {
                queue.addLast(pkt);
                brainQueue.addLast(brain);
                extraQueue.addLast(extraDesc);
                if (queue.size() > 64) { queue.pollFirst(); brainQueue.pollFirst(); extraQueue.pollFirst(); }
            } finally {
                lock.unlock();
            }
        }

        /** v21: ACK utk emit yang datang via WS — lewat WS langsung, TAPI
         *  hanya bila upgrade BENAR-BENAR selesai (client sudah kirim '5').
         *  Bila belum (client masih polling) → antre polling; migrasi di
         *  completeUpgrade() yang meneruskan. */
        String deliverWs(String pkt) { return deliverWs(pkt, null, null); }

        String deliverWs(String pkt, String brain, String extraDesc) {
            OutputStream ws = wsOut;
            if (upgraded && ws != null) {
                try {
                    synchronized (wsWriteLock) { wsSendText(ws, pkt); }
                    return "WS langsung";
                } catch (Throwable t) {
                    // WS putus → jatuh ke antre polling
                }
            }
            offer(pkt, brain, extraDesc);
            return "antre polling";
        }

        /** v21: ACK utk emit yang datang via POST-polling — SELALU antre
         *  polling. Client yang meng-emit lewat polling mendengarkan lewat
         *  polling; frame ditulis ke WS sebelum '5' = dibuang client
         *  (bukti bug v20 di device owner). */
        String deliverPolling(String pkt) { return deliverPolling(pkt, null, null); }

        String deliverPolling(String pkt, String brain, String extraDesc) {
            offer(pkt, brain, extraDesc);
            return "antre polling";
        }

        /** v21: client selesai upgrade (kirim '5' via WS) — pindahkan semua
         *  packet yang masih mengantre polling ke WS, lalu noop '6' masuk
         *  antre polling agar long-poll menggantung segera kembali
         *  (perilaku engine.io asli: server menutup transport lama dgn noop). */
        String completeUpgrade(OutputStream out) {
            // v31: wsOut dulu, lalu upgraded=true — ack yang masuk BARENG '5'
            // (deliverWs path) lihat upgraded=true → WS langsung; tidak ada
            // yang terdiam di antre polling yang tak pernah dikuras lagi
            // (client sudah pindah WS).
            wsOut = out;
            upgraded = true;
            int moved = 0;
            lock.lock();
            try {
                String p;
                while ((p = queue.pollFirst()) != null) {
                    String br = brainQueue.pollFirst(), ex = extraQueue.pollFirst();
                    try {
                        synchronized (wsWriteLock) { wsSendText(out, p); }
                        moved++;
                        logMigratedFrame(p, br);   // v31 — frame migrasi DILOG PENUH
                    } catch (Throwable t) {
                        offer(p, br, ex);   // WS gagal — kembalikan ke antre (desc ikut)
                    }
                }
            } finally {
                lock.unlock();
            }
            // v30: noop '6' membawa desc-nya sendiri — baris GET yang membawanya
            // keterangan PERSIS paket ini (warisan v23, kini per paket)
            offer("6", "noop 6 (upgrade selesai — transport pindah WS)",
                  "noop 6 (upgrade selesai — transport pindah WS)");
            packetsOut += moved + 1;
            return "upgrade selesai — " + moved + " antre pindah ke WS + noop 6";
        }

        /** v30: drain mengumpulkan desc 🧠 + desc extra paket yang BENAR-BENAR
         *  terkirim di payload ini (sejajar urutan paket). */
        String drain(long waitMs, java.util.List<String[]> dscOut) {
            long deadline = System.currentTimeMillis() + waitMs;
            StringBuilder b = new StringBuilder();
            while (System.currentTimeMillis() < deadline) {
                String p = null;
                String[] dd = null;
                lock.lock();
                try {
                    p = queue.pollFirst();
                    if (p != null) dd = new String[] { brainQueue.pollFirst(), extraQueue.pollFirst() };
                } finally {
                    lock.unlock();
                }
                if (p != null) {
                    b.append(frame(p));
                    if (dscOut != null && dd != null) dscOut.add(dd);
                    // kumpulkan packet lain yang sudah tersedia tanpa menunggu
                    lock.lock();
                    try {
                        String q;
                        while ((q = queue.pollFirst()) != null) {
                            b.append(frame(q));
                            if (dscOut != null) dscOut.add(new String[] {
                                    brainQueue.pollFirst(), extraQueue.pollFirst() });
                        }
                    } finally {
                        lock.unlock();
                    }
                    return b.toString();
                }
                /* v31 — FIX '5' tidak pernah dikirim (akar masalah dibaca dr
                 * source engine.io-client 3.2.1 yang di-bundle game):
                 *  1. client menahan '5' sampai Polling.pause selesai
                 *     (pollComplete poll in-flight) — poll kosong yang ditahan
                 *     10 dtk menunda upgrade sesaat, cukup jadi penyebab N1.
                 *  2. respons poll KOSONG (0 B) = decodePayload('') → callback
                 *     (err) → Socket.onError → onClose('transport error') —
                 *     client MEMBUNUH socketnya sendiri (probe WS ikut mati,
                 *     upgrade batal, socket zombie) — server asli TIDAK PERNAH
                 *     membalas poll kosong; poll gantung sampai ada data.
                 * Perbaikan: (a) bila WS sesi ini sudah 101 dan probe berjalan
                 * tapi '5' belum datang → poll kosong SEGERA diganti noop;
                 * (b) hold habis tanpa data → noop '6' (PERSIS cara engine.io
                 * menutup transport polling tanpa data) — BUKAN 0 byte. */
                long nowMs = System.currentTimeMillis();
                if (wsOpen && probeDone && !upgraded
                        && probeAtMs > 0 && nowMs - probeAtMs < RELEASE_WINDOW_MS
                        && nowMs - lastReleaseMs >= RELEASE_THROTTLE_MS) {
                    lastReleaseMs = nowMs;
                    return frame("6");   // noop — pollComplete client jalan, '5' menyusul
                }
                try { Thread.sleep(10); } catch (InterruptedException ie) { break; }
            }
            // v31 — hold habis tanpa data: NOOP '6', BUKAN payload kosong
            // (payload kosong = parser error di client = socket dibunuh).
            return frame("6");
        }

        /** jendela + jeda release poll utk upgrade (anti request-storm bila
         *  upgrade batal — client balik ke hold 10 dtk normal). */
        static final long RELEASE_WINDOW_MS = 2000;
        static final long RELEASE_THROTTLE_MS = 300;
        volatile long lastReleaseMs = 0;

        /** v31 — frame paket yang migrasi polling→WS saat '5' DILOG PENUH
         *  (frame + 🧠 desc) — arahan owner "RINCI DETAIL LANGSUNG TANPA
         *  KLIK" tetap berlaku di jalur migrasi. */
        void logMigratedFrame(String pkt, String brain) {
            LoggerCore.Entry me = new LoggerCore.Entry();
            me.port = SocketIoHandler.sessionPort(this);
            me.kind = "WS";
            me.method = "WS";
            me.path = "sesi " + SocketIoHandler.eio(this) + " migrasi upgrade";
            me.status = 200;
            me.respLen = pkt.getBytes(java.nio.charset.StandardCharsets.UTF_8).length;
            me.respPreview = pkt;
            me.bagian = role;
            me.icon = SocketIoHandler.iconOfRole(role);
            me.msg = "WS \u00b7 " + SocketIoHandler.wsFrame(pkt,
                    pkt.replace(sid, SocketIoHandler.eio(this)), "terima");
            if (brain != null) me.msg += "\n\uD83E\uDDE0 " + brain;
            me.extra = "migrasi antre polling \u2192 WS saat '5'";
            me.durMs = 0;
            LoggerCore.log(me);
        }
    }

    /** v37 — port baris sesi: listenerPort dulu; bila tidak ada → port peran
     *  sesi (LOGIN 5051 · MAIN 5052 · CHAT 5053 · DUNGEON 5054 — kamus
     *  main.min.js TSSocketClient). */
    static int sessionPort(Session s) {
        if (s.listenerPort > 0) return s.listenerPort;
        if (LoggerCore.B_MAIN.equals(s.role))    return LoggerCore.PORT_MAIN;
        if (LoggerCore.B_CHAT.equals(s.role))    return LoggerCore.PORT_CHAT;
        if (LoggerCore.B_DUNGEON.equals(s.role)) return LoggerCore.PORT_DUNGEON;
        return LoggerCore.PORT_LOGIN;
    }

    static String frame(String pkt) {
        byte[] b = pkt.getBytes(StandardCharsets.UTF_8);
        return String.valueOf(b.length) + ":" + pkt;
    }

    private static final Map<String, Session> SESSIONS = new ConcurrentHashMap<>();
    private static final Random RND = new Random();

    /** v37 — sesi baru: peran + verifyEnable = milik LISTENER ini (bukan lagi
     *  tebak urutan sesi di satu listener — listener kini terpisah per peran). */
    Session createSession() {
        StringBuilder sb = new StringBuilder(20);
        String al = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        for (int i = 0; i < 20; i++) sb.append(al.charAt(RND.nextInt(al.length())));
        String sid = sb.toString();
        int ord = ORD.incrementAndGet();
        Session s = new Session(sid, ord, role0, gameVerify);
        s.role = s.role0;
        SESSIONS.put(sid, s);
        // buang sesi tua bila kelebihan kapasitas
        if (SESSIONS.size() > 256) {
            Session oldest = null;
            for (Session x : SESSIONS.values()) {
                if (oldest == null || x.createdAt < oldest.createdAt) oldest = x;
            }
            if (oldest != null) SESSIONS.remove(oldest.sid);
        }
        return s;
    }

    static String openJson(String sid) { return openJson(sid, PING_TIMEOUT); }

    /** v31 — sesi GAME pakai pingTimeout 60000 — server game asli
     *  s2112-bs.popoh5.com:8041 (live §1: "engine.io beda: pingTimeout:60000").
     *  Login tetap 5000 (capture live 610 persis). Panjang JSON tetap 96 char. */
    static String openJson(String sid, int pingTimeout) {
        return "{\"sid\":\"" + sid + "\",\"upgrades\":[\"websocket\"],\"pingInterval\":"
                + PING_INTERVAL + ",\"pingTimeout\":" + pingTimeout + "}";
    }

    /**
     * v17 — URL PENUH di log, NOL pangkas (arahan owner: "kalau log nampilin
     * url socket misal http://127.0.0.1:<port>/socket.io/?EIO=3&transport=polling&t=…
     * yaaa jangan anda pangkas"). path log = scheme://host:port + path + query
     * apa adanya — host diambil dari header Host client (127.0.0.1:<listener>),
     * bila tidak ada fallback ke 127.0.0.1:<port listener>.
     */
    static String fullUrl(HttpWorker.Request req, int port) {
        String host = req.header("host");
        if (host == null || host.isEmpty()) host = "127.0.0.1:" + port;
        String rp = req.rawPath == null ? "" : req.rawPath;
        if (!rp.startsWith("/")) rp = "/" + rp;
        return "http://" + host + rp;
    }

    @Override
    public boolean handle(HttpWorker.Request req, OutputStream out, Socket sock) throws IOException {
        long t0 = System.currentTimeMillis();
        LoggerCore.Entry e = new LoggerCore.Entry();
        // v21 (Bagian 69): port di log = port listener SEBENARNYA. Handler
        // login yang sama dilayani di 5050 DAN di-chain di 9528 (ServerCore
        // cdnChain) — v20 lama selalu menulis PORT_LOGIN (5050) sehingga entri
        // socket.io di 9528 salah label (bukti log device: seq 56-61 URL
        // 127.0.0.1:9528 tapi "port":5050 = log membingungkan owner).
        int realPort = -1;
        try {
            String lp = req.header("__listenerport");
            if (lp != null && !lp.isEmpty()) realPort = Integer.parseInt(lp.trim());
        } catch (Throwable t) {
            // error YA ERROR — tapi jelas: header siapa + isinya apa (potong 40 char)
            String lpShown = req.header("__listenerport");
            LoggerCore.internalError("header __listenerport tidak sah: '"
                    + (lpShown == null ? "" : lpShown.substring(0, Math.min(40, lpShown.length())))
                    + "' — port jatuh ke fallback", t);
        }
        e.port = realPort > 0 ? realPort : fallbackPort();
        e.method = req.method;
        e.path = fullUrl(req, e.port);   // v17: URL PENUH — tanpa pangkas
        e.reqLen = req.body.length;
        e.headers = req.headersStr;
        if (req.body.length > 0) e.reqPreview = StaticHandler.preview(req.body);

        boolean isWs = "websocket".equalsIgnoreCase(req.header("upgrade"));

        String raw = (req.path == null || req.path.isEmpty()) ? req.rawPath : req.path;
        String pNoQ = raw;
        int qi = pNoQ.indexOf('?');
        if (qi >= 0) pNoQ = pNoQ.substring(0, qi);

        // ===== v6: /loginchecknative — hanya mode LOGIN (5050) =====
        // Bagian 28: query params SDK (uid/username/token/usermode) = akun
        // yang BENAR-BENAR login (tamu atau email) — bukti smali
        // pursetruechild/feedtonight/singersmooth.onLoginFinished memetakan
        // getUid()/getUserName()/getToken()/isGuest(). Respons thirdParams
        // memakai nilai tsb, dan disimpan sebagai AKUN AKTIF untuk enterGame.
        if (LoggerCore.B_LOGIN.equals(role0) && pNoQ.equals("/loginchecknative")) {
            // req.rawPath = path?query (req.path SUDAH tanpa query!) — parse dari rawPath
            Map<String, String> qp = parseQuery(req.rawPath);
            String uid = qp.get("uid");
            String uname = qp.get("username");
            String tok = qp.get("token");
            String umode = qp.get("usermode");
            AccountStore.setCurrent(uid, uname, tok, umode);
            byte[] bb = HttpWorker.text(AccountStore.loginCheckNativeOf(uid, uname, tok,
                    umode == null || umode.isEmpty() ? "1" : umode));
            Map<String, String> h = HttpWorker.baseHeaders("application/json");
            h.put("Access-Control-Allow-Origin", "*");
            HttpWorker.writeResponse(out, 200, "OK", h, bb);
            e.status = 200;
            e.respLen = bb.length;
            e.respPreview = new String(bb, StandardCharsets.UTF_8);
            e.extra = "loginchecknative uid=" + uid + " username=" + uname
                    + " usermode=" + umode + " respCT=application/json";
            // v29 — contoh A: `🌐 loginchecknative — code 0 · userid …` (LOGIN-SERVER)
            e.bagian = LoggerCore.B_LOGIN;
            e.icon = "\uD83C\uDF10";   // 🌐
            e.msg = "loginchecknative \u2014 code 0 \u00b7 userid " + uid;
            e.durMs = System.currentTimeMillis() - t0;
            LoggerCore.log(e);
            return true;
        }

        if ("OPTIONS".equals(req.method)) {
            Map<String, String> h = HttpWorker.baseHeaders("text/plain; charset=utf-8");
            h.put("Access-Control-Allow-Origin", "*");
            h.put("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
            h.put("Access-Control-Allow-Headers", "*");
            HttpWorker.writeResponse(out, 204, "No Content", h, new byte[0]);
            e.status = 204; e.durMs = System.currentTimeMillis() - t0;
            LoggerCore.log(e);
            return true;
        }

        if (isWs) {
            e.kind = "WS";
            return handleWebSocket(req, out, sock, e, t0);
        }

        String transport = req.q("transport");
        String sid = req.q("sid");

        if (!"polling".equals(transport)) {
            byte[] b = HttpWorker.text("{\"code\":0,\"message\":\"Transport unknown\"}");
            Map<String, String> h = HttpWorker.baseHeaders("application/json");
            h.put("Access-Control-Allow-Origin", "*");
            HttpWorker.writeResponse(out, 400, "Bad Request", h, b);
            e.status = 400; e.respLen = b.length; e.durMs = System.currentTimeMillis() - t0;
            LoggerCore.log(e);
            return true;
        }

        // --- POLLING ---
        if ("GET".equals(req.method)) {
            Session s = sid == null ? null : SESSIONS.get(sid);
            if (s == null && sid == null) {
                // OPEN — persis capture live: open + socket.io CONNECT 40 dalam body sama
                // v23: fakta sesi lain yang masih hidup — keterangan koneksi ke-2
                // (bukti device v22: open sesi ke-2 = socket game, log v22 tidak
                // memberi keterangan apa pun — owner: "hlo loading tanpa ada
                // keterangan apapun di log")
                StringBuilder others = new StringBuilder();
                int nOthers = 0;
                for (Session x : SESSIONS.values()) {
                    if (x.closed) continue;
                    nOthers++;
                    if (others.length() > 0) others.append(" | ");
                    others.append("sid=").append(x.sid).append(" (")
                          .append(sessionFacts(x)).append(')');
                }
                s = createSession();
                s.listenerPort = e.port;   // v28 N1: identitas port sesi
                // v31 — sesi game (verify-enabled) pakai pingTimeout 60000
                // persis server game asli (live §1)
                String body = frame("0" + openJson(s.sid,
                        s.gameVerify ? PING_TIMEOUT_GAME : PING_TIMEOUT)) + frame("40");
                Map<String, String> h = HttpWorker.baseHeaders("text/plain; charset=UTF-8");
                h.put("Access-Control-Allow-Origin", "*");
                h.put("Set-Cookie", "io=" + s.sid + "; Path=/; HttpOnly");
                byte[] bb = body.getBytes(StandardCharsets.UTF_8);
                HttpWorker.writeResponse(out, 200, "OK", h, bb);
                e.status = 200; e.respLen = bb.length;
                e.respPreview = body;
                e.extra = "open sid=" + s.sid;
                // v29 — contoh A: baris open = tag peran + ikon 📡/🕹️ + <eio-N>
                // (sid mentah TIDAK pernah masuk msg — kontrol owner)
                e.bagian = s.role;
                e.icon = iconOfRole(s.role);
                e.durMs = System.currentTimeMillis() - t0;
                // v30 — contoh: `📡 GET /socket.io/?EIO=3&transport=polling&t=…
                // · 200 · 103 B · 1 ms` + frame open verbatim langsung tampil
                e.msg = "GET " + pollUrl(req) + pollTail(200, bb.length, e.durMs)
                        + "\n" + wireFrames(body, "terima", s);
                if (nOthers > 0) {
                    // v29 (R29 Bagian 85): FAKTA saja — sesi lain yang masih hidup.
                    // Ekor narasi "pola socket GAME — fase gameserver ... loading
                    // tidak lanjut" DIHAPUS (dikte — arahan owner: log natural,
                    // bukan di dikte; eruda tidak pernah menulis kalimat analisis).
                    e.extra += " — sesi aktif lain: " + nOthers + " → " + others;
                }
                LoggerCore.log(e);
                return true;
            }
            if (s == null) {
                byte[] b = HttpWorker.text("{\"code\":1,\"message\":\"Session ID unknown\"}");
                Map<String, String> h = HttpWorker.baseHeaders("application/json");
                h.put("Access-Control-Allow-Origin", "*");
                HttpWorker.writeResponse(out, 400, "Bad Request", h, b);
                e.status = 400; e.respLen = b.length; e.extra = "sid unknown";
                e.durMs = System.currentTimeMillis() - t0;
                LoggerCore.log(e);
                return true;
            }
            // poll — hold s.d. ada packet / timeout (1:1 long-poll server asli)
            String payload;
            java.util.List<String[]> dsc = new java.util.ArrayList<String[]>();
            if (s.closed && !s.closePendingNotified) {
                s.closePendingNotified = true;
                payload = frame("1");           // 1:1 capture live: close packet
            } else if (s.closed) {
                SESSIONS.remove(s.sid);
                byte[] b = HttpWorker.text("{\"code\":1,\"message\":\"Session ID unknown\"}");
                Map<String, String> h = HttpWorker.baseHeaders("application/json");
                h.put("Access-Control-Allow-Origin", "*");
                HttpWorker.writeResponse(out, 400, "Bad Request", h, b);
                e.status = 400; e.respLen = b.length; e.extra = "session already closed, removed";
                e.durMs = System.currentTimeMillis() - t0;
                LoggerCore.log(e);
                return true;
            } else {
                payload = s.drain(10000, dsc);
            }
            Map<String, String> h = HttpWorker.baseHeaders("text/plain; charset=UTF-8");
            h.put("Access-Control-Allow-Origin", "*");
            h.put("Set-Cookie", "io=" + s.sid + "; Path=/; HttpOnly");
            byte[] bb = payload.getBytes(StandardCharsets.UTF_8);
            HttpWorker.writeResponse(out, 200, "OK", h, bb);
            e.status = 200; e.respLen = bb.length;
            e.bagian = s.role;             // v29: tag peran sesi
            if (payload.isEmpty()) {
                // v31 — keadaan mati (seharusnya tak pernah: drain kini selalu
                // bawa noop/te; dicatat jujur bila terjadi) — keterangan penuh
                // sesi (umur, diterima, dikirim, upgrade).
                e.extra = "poll tanpa payload — sesi " + s.sid + ": "
                        + sessionFacts(s);
                if (!s.probeDone) {
                    e.extra += "; client belum memulai probe WS";
                } else if (!s.upgraded) {
                    e.extra += "; client tidak pernah mengirim '5' — upgrade WS tidak selesai";
                }
                // v30 — ikon ikut socket (📡/🕹️); durasi = fakta tunggu
                e.icon = iconOfRole(s.role);
                e.durMs = System.currentTimeMillis() - t0;
                e.msg = "GET " + pollUrl(req) + pollTail(200, 0, e.durMs);
                // v29 (R29 Bagian 85): ekor narasi "pola socket GAME — ... —
                // loading macet di sini" DIHAPUS — dikte. Yang tersisa = fakta
                // ukuran server sendiri (umur/diterima/dikirim/upgrade WS).
            } else {
                e.respPreview = payload;
                // v30: desc per paket — gabung fakta ACK/noop yang BENAR-BENAR
                // terkirim di payload ini (urutan paket, bukan warisan sesi)
                StringBuilder dj = new StringBuilder();
                StringBuilder xj = new StringBuilder();
                for (String[] dd : dsc) {
                    if (dd[0] != null) { if (dj.length() > 0) dj.append(" | "); dj.append(dd[0]); }
                    if (dd[1] != null) { if (xj.length() > 0) xj.append(" | "); xj.append(dd[1]); }
                }
                String d = dj.length() > 0 ? dj.toString() : null;
                String dx = xj.length() > 0 ? xj.toString() : null;
                // v31 — poll noop (hold habis tanpa data): keterangan fakta
                // tunggu + noop — BUKAN payload kosong (0 B = parser error di
                // client: decodePayload('') → onError → onClose — bukti device
                // v22/v30 '5' tidak pernah terkirim).
                if ("1:6".equals(payload) && dsc.isEmpty()) {
                    e.extra = "hold " + (System.currentTimeMillis() - t0)
                            + " ms tanpa data \u2192 noop 6 (client lanjut poll / selesai upgrade)"
                            + " \u2014 sesi " + eio(s) + ": " + sessionFacts(s);   // v31: fakta sesi ikut
                } else {
                e.extra = "berisi: " + (dx != null ? dx
                        : (d != null ? d : "paket engine.io/socket.io"));
                if (dx != null && dx.contains("GetServerList")) {
                    e.extra += " — serverlist SAMPAI ke client (client lanjut: "
                            + "LoginAnnounce/SaveHistory/clientStartGame)";
                }
                }
                // v30 — `📡 GET /socket.io/?…&t=… · 200 · 445 B · 2 ms` +
                // frame terima verbatim + 🧠 hasil baca ACK — tanpa klik
                e.icon = iconOfRole(s.role);
                e.durMs = System.currentTimeMillis() - t0;
                e.msg = "GET " + pollUrl(req) + pollTail(200, (int) e.respLen, e.durMs)
                        + "\n" + wireFrames(payload, "terima", s);
                if (d != null) e.msg += "\n\uD83E\uDDE0 " + d;
            }
            LoggerCore.log(e);
            return true;
        }

        if ("POST".equals(req.method)) {
            Session s = sid == null ? null : SESSIONS.get(sid);
            if (s == null || s.closed) {
                byte[] b = HttpWorker.text("{\"code\":1,\"message\":\"Session ID unknown\"}");
                Map<String, String> h = HttpWorker.baseHeaders("application/json");
                h.put("Access-Control-Allow-Origin", "*");
                HttpWorker.writeResponse(out, 400, "Bad Request", h, b);
                e.status = 400; e.respLen = b.length; e.extra = "sid unknown";
                e.durMs = System.currentTimeMillis() - t0;
                LoggerCore.log(e);
                return true;
            }
            boolean dead = false;
            StringBuilder seen = new StringBuilder();
            for (String pkt : parseFramed(new String(req.body, StandardCharsets.UTF_8))) {
                s.framesIn++;   // v23: fakta — paket dari client dihitung
                s.lastFrameMs = System.currentTimeMillis();   // v28 N1
                if (seen.length() > 0) seen.append(" | ");
                seen.append(pkt);   // v17: PAKET PENUH — nol pangkas (1800 dihapus)
                if ("41".equals(pkt)) { s.closed = true; dead = true; }
                else if ("2probe".equals(pkt)) {
                    s.probeDone = true;
                    if (s.probeAtMs == 0) s.probeAtMs = System.currentTimeMillis();   // v31
                    s.offer("3probe");
                }
                else if ("2".equals(pkt)) s.offer("3");
                else if ("5".equals(pkt)) {
                    // v21: '5' lewat polling = client menutup transport lama
                    // (jarang) — tidak perlu balasan; upgrade resmi dicatat
                    // lewat frame WS di handleWebSocket.
                }
                else if ("40".equals(pkt)) { /* connect namespace — open sudah mengirim 40 */ }
                else if (pkt.startsWith("42")) {
                    // v31 — SATU pintu event 42, routing BY EVENT (verify /
                    // login-atlas / game main-server/) — detail di gameEventAck.
                    if (isGameEvent(pkt)) {
                        gameEventAck(s, pkt, e);   // ACK/no-ack via deliverWs
                    } else if (gameMode) {
                        noteEvent(s, actionOf(pkt));   // v23: fakta event client
                        if (e.extra == null) e.extra = "EVENT (no ack): " + pkt
                                + " | gameServer transport-only (fase gameServer)";
                    } else {
                        noteEvent(s, actionOf(pkt));   // v23: fakta event client
                        if (e.extra == null) e.extra = "EVENT (no ack): " + pkt
                                + " | event di luar inventaris (bukan verify/handler.process)";
                    }
                } else if (pkt.startsWith("2")) {
                    s.offer("3");
                }
            }
            // 1:1 capture live: POST selalu "ok" (text/html, 2 byte)
            Map<String, String> h = HttpWorker.baseHeaders("text/html; charset=utf-8");
            h.put("Access-Control-Allow-Origin", "*");
            byte[] ok = HttpWorker.text("ok");
            HttpWorker.writeResponse(out, 200, "OK", h, ok);
            e.status = 200; e.respLen = 2;
            e.respPreview = "ok";
            e.bagian = s.role;             // v29: tag peran sesi
            e.icon = iconOfRole(s.role);   // v35: 📡 LOGIN · 🕹️ MAIN · 💬 CHAT · ⚔️ DUNGEON
            if (e.extra == null && seen.length() > 0) e.extra = "PACKET: " + seen;
            e.durMs = System.currentTimeMillis() - t0;
            // v30 — `📡 POST /socket.io/?EIO=3&transport=polling&t=… · 200 ·
            // 2 B · 1 ms` + frame kirim verbatim (paket penuh, sid → <eio-N>)
            e.msg = "POST " + pollUrl(req) + pollTail(200, (int) e.respLen, e.durMs);
            String postBody = new String(req.body, StandardCharsets.UTF_8);
            if (postBody.length() > 0) e.msg += "\n" + wireFrames(postBody, "kirim", s);
            if (dead) e.extra = (e.extra == null ? "" : e.extra + " ") + "[client disconnect 41]";
            LoggerCore.log(e);
            return true;
        }

        byte[] b = HttpWorker.text("method not allowed");
        HttpWorker.writeResponse(out, 405, "Method Not Allowed",
                HttpWorker.baseHeaders("text/plain; charset=utf-8"), b);
        e.status = 405; e.respLen = b.length; e.durMs = System.currentTimeMillis() - t0;
        LoggerCore.log(e);
        return true;
    }

    /* ---------- v23 LOG NATURAL — helper fakta sesi ----------
     * Perintah owner: "heee itu hlo loading tanpa ada keterangan apapun
     * di log" + "BIAR JELAS KITA ITU KURANGNYA DIMANAAA". Fakta yang
     * terlihat di server ditulis apa adanya — nol karangan. */

    /** nama action dari packet 42…["handler.process",{…,"action":"X",…}] */
    static String actionOf(String pkt) {
        int i = pkt.indexOf("\"action\":\"");
        if (i < 0) return null;
        int a = i + 10;
        int b = pkt.indexOf('"', a);
        if (b < 0 || b - a > 64 || b - a == 0) return null;
        return pkt.substring(a, b);
    }

    /** nama type dari packet 42…["handler.process",{…,"type":"X",…}]
     *  (v32 — rute folder server: type = folder, action = file). */
    static String typeOf(String pkt) {
        int i = pkt.indexOf("\"type\":\"");
        if (i < 0) return null;
        int a = i + 8;
        int b = pkt.indexOf('"', a);
        if (b < 0 || b - a > 64 || b - a == 0) return null;
        return pkt.substring(a, b);
    }

    static void noteEvent(Session s, String act) {
        if (act == null) return;
        // v29: peran sesi berganti mengikuti event main.min.js — registChat/
        // chatClient → CHAT-SERVER; dungeonClient → DUNGEON-SERVER;
        // verify diterima = tunggu verify selesai
        if ("registChat".equals(act) || "chatClient".equals(act)) s.role = LoggerCore.B_CHAT;
        else if ("dungeonClient".equals(act)) s.role = LoggerCore.B_DUNGEON;
        else if ("verify".equals(act)) { s.verifySeen = true; s.role = LoggerCore.B_MAIN; }
        else if ("clientStartGame".equals(act) || "clientEnterGame".equals(act)
                || "loginGame".equals(act) || "mainClient".equals(act)) s.role = LoggerCore.B_MAIN;
        synchronized (s.eventsSeen) {
            if (s.eventsSeen.size() < 20 && !s.eventsSeen.contains(act)) s.eventsSeen.add(act);
        }
    }

    /** v29: pengganti sid mentah di teks baris — <eio-1>, <eio-2>, … */
    static String eio(Session s) { return "<eio-" + s.ord + ">"; }

    /* ---------- v30 — FORMAT POLLING/WS CONTROL OWNER ----------
     * Arahan owner (kata-kata persis):
     *   "untuk log polling yg bener laaaah berlaku semua line"
     *   "yaa karena sudah ada perwakilan server di sub judul
     *    [ main - server ] dan lainnya"  (URL relatif — tanpa host)
     *   "JANGAN PERNAH KLIK UNTUK DETAIL WAJIB RINCI DETAIL LANGSUNG
     *    TANPA KLIK !!!"
     * Baris polling = `📡 GET /socket.io/?EIO=3&transport=polling&t=…
     * · 200 · 103 B · 1 ms` — frame wire verbatim LANGSUNG jadi baris
     * berikutnya: `kirim <len>:<pkt>` (client→server, POST) /
     * `terima <len>:<pkt>` (server→client, GET); hasil baca ACK = 🧠.
     * WS = digabung SATU baris: `WS · kirim (6 B) 2probe · terima (6 B)
     * 3probe`. sid mentah → <eio-N>. */

    /** v30 — URL polling RELATIF tanpa host (perwakilan server = tag
     *  [ LOGIN-SERVER ]/[ MAIN-SERVER ] di baris) — t= apa adanya. */
    static String pollUrl(HttpWorker.Request req) {
        StringBuilder b = new StringBuilder("/socket.io/?EIO=3&transport=polling");
        String t = req.q("t");
        if (t != null && !t.isEmpty()) b.append("&t=").append(t);
        return b.toString();
    }

    /** v30 — ekor fakta wire: `· 200 · 103 B · 1 ms`. */
    static String pollTail(int status, int bytes, long ms) {
        return " \u00b7 " + status + " \u00b7 " + bytes + " B \u00b7 " + ms + " ms";
    }

    /** v30 — payload polling `<len>:<pkt>…` → baris verbatim per paket.
     *  Panjang di depan = prefix wire ASLI (fakta), sid → <eio-N>. */
    static String wireFrames(String payload, String label, Session s) {
        StringBuilder b = new StringBuilder();
        int i = 0;
        byte[] raw = payload.getBytes(StandardCharsets.UTF_8);
        while (i < raw.length) {
            int colon = i;
            while (colon < raw.length && raw[colon] != ':') colon++;
            if (colon >= raw.length) break;
            int len;
            try {
                len = Integer.parseInt(new String(raw, i, colon - i, StandardCharsets.UTF_8));
            } catch (NumberFormatException nfe) {
                break;
            }
            int start = colon + 1;
            int end = Math.min(raw.length, start + len);
            if (b.length() > 0) b.append('\n');
            String pkt = new String(raw, start, end - start, StandardCharsets.UTF_8);
            if (s != null && s.sid != null && !s.sid.isEmpty()) pkt = pkt.replace(s.sid, eio(s));
            b.append(label).append(' ')
             .append(new String(raw, i, colon + 1 - i, StandardCharsets.UTF_8))
             .append(pkt);
            i = end;
        }
        return b.toString();
    }

    /** v30 — satu frame WS: `kirim (6 B) 2probe` / `terima (6 B) 3probe`.
     *  shown = teks tampil (sid boleh sudah diganti <eio-N>). */
    static String wsFrame(String pkt, String shown, String label) {
        return label + " (" + pkt.getBytes(StandardCharsets.UTF_8).length + " B) " + shown;
    }

    static String wsFrame(String pkt, String label) { return wsFrame(pkt, pkt, label); }

    /** v29: tunggu verify dimulai — sesi MAIN selesai upgrade WS. */
    static void verifyWaitStart(Session s) {
        if (!LoggerCore.B_MAIN.equals(s.role)) return;
        if (s.verifyWaitStartMs != 0) return;
        s.verifyWaitStartMs = System.currentTimeMillis();
        LoggerCore.Entry we = new LoggerCore.Entry();
        we.port = SocketIoHandler.sessionPort(s);
        we.kind = "WATCH";
        we.method = "WAIT0";
        we.bagian = s.role;
        we.icon = "\u23F3";   // ⏳
        we.msg = ClientLogHandler.VERIFIKASI_WAIT + " \u00b7 0 s";
        we.path = "sesi " + eio(s) + " upgrade websocket selesai — menunggu event verify";
        we.status = 200;
        LoggerCore.log(we);
    }

    /* ================= v31 — FASE GAMESERVER (verify + ACK game) =================
     * Kontrak LIVE (docs/LOGIN-SERVER-PLAN.md §2.5 + transkrip
     * verify-artifacts/game-verify-LIVE-20261126.txt — direproduksi 2 sesi):
     *   server → 42["verify","<UUID>"]                 (~0.2 s setelah '5')
     *   client → 42<ackId>["verify","<b64(XXTEA(uuid,"verification"))>"]
     *   server → 43<ackId>[{"ret":0}]                  (gagal → challenge ulang)
     * Client (BEDAH §verify, verbatim):
     *   socket.on("verify", function(n){ ... emit("verify", TEA.encrypt(n,
     *   "verification"), function(r){ 0==r.ret ? onOk() : (tips, destroy) }) })
     * onOk = clientStartGame → startListenNotify + clientEnterGame — inilah
     * satu-satunya jalur yang membuat loading maju dari 等待验证. */

    /** server game asli s2112-bs.popoh5.com:8041 (live §1 tabel). */
    static final int PING_TIMEOUT_GAME = 60000;
    /** §2.5: challenge dikirim "1x, ~0.2s setelah packet 5". */
    static final long VERIFY_CHALLENGE_DELAY_MS = 200;

    /** event milik pintu game — verify (handshake) + handler.process (bisnis). */
    static boolean isGameEvent(String pkt) {
        EventParse ep = parseEvent(pkt);
        return ep != null && ("verify".equals(ep.event)
                || "handler.process".equals(ep.event));
    }

    /**
     * Satu pintu event `42` (POST-polling & WS frame) — ROUTING BY EVENT
     * (v31: ordinal sesi TIDAK bisa jadi penentu — relogin membuat login
     * socket ber-ord besar; yang membedakan socket = EVENT yang ia kirim
     * (BEDAH: loginClient verifyEnable=false hanya kirim 5 event atlas;
     *  mainClient verifyEnable=true kirim verify + enterGame)):
     *   - "verify"          → handshake XXTEA (kontrak live §2.5)
     *   - handler.process dengan action 5-event login-atlas → LoginAck
     *     (gerbang login-server/, pola Bagian 67)
     *   - handler.process lain (enterGame…) → ACK-GATE main-server/
     * Return frame ACK (atau null = no ack / challenge ulang). TIDAK PERNAH
     * throw.
     */
    static String gameEventAck(Session s, String pkt, LoggerCore.Entry e) {
        try {
            EventParse ep = parseEvent(pkt);
            if (ep == null) return null;
            if ("verify".equals(ep.event)) {
                noteEvent(s, actionOf(pkt));
                return verifyAnswerAck(s, ep, e);
            }
            if ("handler.process".equals(ep.event)) {
                noteEvent(s, actionOf(pkt));
                String action = actionOf(pkt);
                if (action != null && (LoginServerConfig.isEventFile(action)
                        || "SaveUserEnterInfo".equals(action))) {
                    // event login-atlas — GERBANG LOGIN (5 event atlas §4 +
                    // SaveUserEnterInfo konstanta §4.6 — loginClient
                    // verifyEnable=false hanya mengirim keenam event ini)
                    if ("SaveUserEnterInfo".equals(action))
                        LoggerCore.saveUserEnterInfoAt = System.currentTimeMillis();   // v36 watcher 🎯
                    return loginAckRoute(s, pkt, e);
                }
                return gameProcessAck(s, pkt, ep, e);
            }
            return null;   // event lain — bukan tanggung jawab pintu ini
        } catch (Throwable t) {
            if (e != null) e.extra = (e.extra == null ? "" : e.extra + " ")
                    + "pintu event error: " + t;
            return null;
        }
    }

    /** jalur LoginAck (gerbang login-server/) — deliverWs (antre polling
     *  bila belum upgrade, WS langsung sesudahnya — v31). */
    static String loginAckRoute(Session s, String pkt, LoggerCore.Entry e) {
        String ack = LoginAck.build(pkt, e);
        if (ack == null) return null;
        String via = s.deliverWs(ack,
                e.msg,                    // v30: 🧠 = desc ACK (LoginAck)
                shortAckDesc(e.extra));   // extra = "ACK 43x — <action>"
        s.packetsOut++;
        String line = "→ dikirim: " + via;
        e.extra = (e.extra == null ? "" : e.extra + " ") + line;
        return ack;
    }

    /** jawaban client atas challenge — decrypt XXTEA, cocok → ACK ret 0. */
    static String verifyAnswerAck(Session s, EventParse ep, LoggerCore.Entry e) {
        if (ep.ackId == null || ep.ackId.isEmpty()
                || ep.arg0 == null || ep.arg0.isEmpty()) {
            reChallenge(s, e, "jawaban tanpa ackId/argumen");
            return null;
        }
        String dec = TeaCrypt.decrypt(ep.arg0, "verification");
        if (dec == null || s.verifyChallenge == null || !dec.equals(s.verifyChallenge)) {
            reChallenge(s, e, dec == null
                    ? "jawaban bukan base64 XXTEA sah"
                    : "decrypt \u2260 challenge");
            return null;
        }
        s.verifySeen = true;   // tunggu verify selesai — watchdog ⏳/🎯 berhenti
        String ack = "43" + ep.ackId + "[{\"ret\":0}]";
        String brain = "verify ret 0 \u2014 onOk client (main.min: 0==n.ret)"
                + " \u2192 clientStartGame \u2192 enterGame";
        String via = s.deliverWs(ack, brain, "verify ret 0");
        s.packetsOut++;
        String line = "jawaban verify cocok \u2192 ACK 43" + ep.ackId
                + " [{\"ret\":0}] \u2192 dikirim: " + via;
        if (e != null) e.extra = e.extra == null ? line : e.extra + " | " + line;
        return ack;
    }

    /** challenge ulang — sesi tetap hidup, client menjawab event berikutnya
     *  (kontrak §2.5: "gagal → challenge ulang / destroy" — kita pilih ulang). */
    static void reChallenge(Session s, LoggerCore.Entry e, String why) {
        s.verifyChallenge = null;
        s.verifyChallengeSent = false;
        String line = "verify \u2014 " + why + " \u2014 challenge ulang";
        if (e != null) e.extra = e.extra == null ? line : e.extra + " | " + line;
        scheduleVerifyChallenge(s, 0);
    }

    /** handler.process pada sesi game — ACK-GATE FILE v32 (1 event = 1 file
     *  di folder servernya — pola LoginAck/Bagian 67). Rute ASLI dari paket
     *  (bug eventRaw(ep.event) tercatat STUDY §9.5 DIPERBAIKI):
     *  type → folder (MainServerConfig.dirFor), action → file.
     *  Envelope: dataFile → di-resolve; ret → PERSIS; selainnya → dibungkus
     *  ret 0 + serverTime/server0Time segar (fakta #3 — SEMUA ACK game
     *  pembawa waktu). File kosong {} = DIAM; file hilang = DIAM + log. */
    static String gameProcessAck(Session s, String pkt, EventParse ep,
            LoggerCore.Entry e) {
        String action = actionOf(pkt);
        String type = typeOf(pkt);
        if (action == null || type == null) {
            String line = "EVENT (no ack): handler.process tanpa "
                    + (action == null ? "action" : "type")
                    + " — tidak ada file yang bisa dijawab";
            if (e != null) e.extra = e.extra == null ? "" + line : e.extra + " | " + line;
            return null;
        }
        String dir = MainServerConfig.dirFor(type);
        String raw = MainServerConfig.eventRaw(dir, type, action);
        if (raw == null) {
            String line = "EVENT (no ack): " + dir + " — " + type + "/" + action
                    + " di luar inventaris (file tidak ada — owner buat "
                    + type + "/" + action + ".json baru, TANPA rebuild)";
            if (e != null) e.extra = e.extra == null ? "" + line : e.extra + " | " + line;
            return null;
        }
        if (raw.isEmpty()) {
            String line = "EVENT (no ack): " + dir + " — " + type + "/" + action
                    + ".json kosong {} = DIAM";
            if (e != null) e.extra = e.extra == null ? "" + line : e.extra + " | " + line;
            return null;
        }
        if (ep.ackId == null || ep.ackId.isEmpty()) {
            String line = "EVENT (no ack): " + dir + " — " + type + "/" + action
                    + " tanpa ackId";
            if (e != null) e.extra = e.extra == null ? "" + line : e.extra + " | " + line;
            return null;
        }
        String envelope = MainServerConfig.resolveAck(dir, raw);
        if (envelope == null) {
            String line = "EVENT (no ack): " + dir + " — " + type + "/" + action
                    + " dataFile hilang/rusak = DIAM";
            if (e != null) e.extra = e.extra == null ? "" + line : e.extra + " | " + line;
            return null;
        }
        String ack = "43" + ep.ackId + "[" + envelope + "]";
        String brain = "ACK 43" + ep.ackId + " — " + type + "/" + action
                + " (file " + dir + "/" + type + "/" + action
                + ".json dibaca ulang, serverTime segar)";
        String via = s.deliverWs(ack, brain, "ACK 43" + ep.ackId + " — " + action);
        s.packetsOut++;
        String line = brain + " → dikirim: " + via;
        if (e != null) e.extra = e.extra == null ? line : e.extra + " " + line;
        if ("enterGame".equals(action)) scheduleEnterGameWatcher(s);   // v36 🎯
        return ack;
    }

    /* ================= v37 — WATCHER 🎯 pasca-ACK enterGame (capture v6) =================
     * Fakta device v33..v37: ACK enterGame ret 0 SAMPAI ke game (687 B),
     * lalu rantai client gugur SENYAP — baris natural main.min.js `跳转`
     * (Logger.serverDebugLog sebelum runScene("OverScene"), main.min
     * @797424) tidak pernah tercetak dan SaveUserEnterInfo tidak pernah
     * dikirim; client menutup WS sendiri → reconnect loop. Dulu kejadian
     * ini tidak meninggalkan SATU baris pun; v36 menambah 3 baris, tapi
     * akar "0 event" (dispatch ACK yang tidak terlihat) baru ditutup
     * capture v6 — Socket.onack/onconnect/ondisconnect (ClientCapture,
     * Bagian 93). Watcher: 6 s setelah ACK enterGame — bila
     * SaveUserEnterInfo belum terlihat sejak ACK, cetak LIMA baris fakta
     * 🎯 — fakta server sendiri + KUTIPAN baris natural main.min.js yang
     * HILANG (sumbernya ditulis, bukan karangan):
     *   🎯 baris main.min.js "跳转" (serverDebugLog sebelum runScene
     *      OverScene) — tidak tercetak
     *   🎯 SaveUserEnterInfo ke login — tidak pernah terkirim (kontrak
     *      main.min §3.2: wajib setelah ACK ret 0)
     *   🎯 request client sejak ACK: N (registChat tiap 3 dtk → 0 = rantai
     *      client mati SEBELUM chatInterval)
     *   🎯 console game: +N event sejak ACK — 0 = console game tidak mengalir
     *   🎯 WS sesi game: masih terbuka / ditutup client · frame terakhir
     *      N s lalu · total frame masuk/keluar N/N */
    static final long ENTER_GAME_WATCH_MS = 6000;

    static void scheduleEnterGameWatcher(Session s) {
        try {
            final long base = LoggerCore.clientGameEvents;
            final int baseFrames = s.framesIn;
            final int baseSeen = s.eventsSeen.size();
            scheduler().schedule(
                    () -> enterGameWatchFire(s, base, baseFrames, baseSeen),
                    ENTER_GAME_WATCH_MS, java.util.concurrent.TimeUnit.MILLISECONDS);
        } catch (Throwable t) {
            LoggerCore.internalError("watcher enterGame — penjadwalan 6 s setelah ACK gagal", t);
        }
    }

    static void enterGameWatchFire(Session s, long baseEvents, int baseFrames,
            int baseSeen) {
        try {
            long now = System.currentTimeMillis();
            if (LoggerCore.saveUserEnterInfoAt > 0
                    && now - LoggerCore.saveUserEnterInfoAt < ENTER_GAME_WATCH_MS * 4)
                return;   // rantai enterGame SELESAI (SaveUserEnterInfo masuk) — diam
            long delta = LoggerCore.clientGameEvents - baseEvents;
            int reqDelta = s.framesIn - baseFrames;
            int seenDelta = s.eventsSeen.size() - baseSeen;
            watchLine(s, "baris main.min.js \"\u8df3\u8f6c\" (Logger.serverDebugLog"
                    + " sebelum runScene OverScene) \u2014 tidak tercetak");
            watchLine(s, "SaveUserEnterInfo ke login \u2014 tidak pernah terkirim"
                    + " (kontrak main.min \u00a73.2: wajib setelah ACK ret 0)");
            watchLine(s, "request client sejak ACK: " + reqDelta
                    + (seenDelta > 0 ? " \u00b7 action baru: " + tailOf(s) : "")
                    + (reqDelta == 0
                        ? " \u2014 0 = registChat tiap 3 dtk tidak pernah muncul:"
                          + " rantai client mati SEBELUM chatInterval"
                        : ""));
            watchLine(s, "console game: +" + delta + " event sejak ACK"
                    + (delta == 0 ? " \u2014 0 = console game tidak mengalir" : ""));
            boolean wsOpen = s.wsOut != null && !s.closed;
            watchLine(s, "WS sesi game: " + (wsOpen ? "masih terbuka" : "ditutup")
                    + " \u00b7 frame terakhir client " + ((now - s.lastFrameMs) / 1000)
                    + " s lalu \u00b7 total frame masuk/keluar " + s.framesIn
                    + "/" + s.packetsOut);
        } catch (Throwable t) {
            LoggerCore.internalError("watcher enterGame — pelaporan 5 fakta gagal", t);
        }
    }

    /** tiga action terakhir yang terlihat pada sesi (eventsSeen max 20). */
    private static String tailOf(Session s) {
        try {
            synchronized (s.eventsSeen) {
                int n = s.eventsSeen.size();
                return String.join(", ", s.eventsSeen.subList(Math.max(0, n - 3), n));
            }
        } catch (Throwable t) { return ""; }
    }

    private static void watchLine(Session s, String msg) {
        LoggerCore.Entry we = new LoggerCore.Entry();
        we.port = SocketIoHandler.sessionPort(s);
        we.kind = "SYS";
        we.method = "WATCH";
        we.path = "watcher \uD83C\uDFAF enterGame \u2014 " + msg;
        we.status = 0;
        we.bagian = LoggerCore.B_MAIN;
        we.icon = "\uD83C\uDFAF";   // 🎯
        we.msg = msg;
        LoggerCore.log(we);
    }

    /** jadwalkan challenge verify (+200 ms, kontrak §2.5) — idempoten. */
    static void scheduleVerifyChallenge(Session s) {
        scheduleVerifyChallenge(s, VERIFY_CHALLENGE_DELAY_MS);
    }

    static void scheduleVerifyChallenge(Session s, long delayMs) {
        if (!s.gameVerify || s.verifyChallengeSent || s.closed) return;
        scheduler().schedule(() -> pushVerifyChallenge(s), delayMs,
                java.util.concurrent.TimeUnit.MILLISECONDS);
    }

    /** push challenge `42["verify","<uuid>"]` — over WS (client sudah di WS
     *  setelah upgrade / ws-first). Frame dilog PENUH + 🧠 (tanpa klik). */
    static void pushVerifyChallenge(Session s) {
        try {
            if (s.closed || !s.gameVerify || s.verifyChallengeSent) return;
            String uuid = java.util.UUID.randomUUID().toString();
            s.verifyChallenge = uuid;
            s.verifyChallengeSent = true;
            String pkt = "42[\"verify\",\"" + uuid + "\"]";
            String brain = "challenge verify \u2014 jawaban client"
                    + " 42<id>[\"verify\", b64(XXTEA(uuid, \"verification\"))]"
                    + " \u2192 ACK ret 0";
            String via = s.deliverWs(pkt, brain, "challenge verify (TEA key verification)");
            LoggerCore.Entry ce = new LoggerCore.Entry();
            ce.port = SocketIoHandler.sessionPort(s);
            ce.kind = "WS";
            ce.method = "WS";
            ce.path = "sesi " + eio(s) + " challenge verify";
            ce.status = 200;
            ce.respLen = pkt.getBytes(StandardCharsets.UTF_8).length;
            ce.respPreview = pkt;
            ce.bagian = s.role;
            ce.icon = iconOfRole(s.role);
            ce.msg = "WS \u00b7 " + wsFrame(pkt, pkt, "terima") + "\n\uD83E\uDDE0 " + brain;
            ce.extra = "challenge verify sid=" + s.sid + " \u2192 dikirim: " + via;
            ce.durMs = 0;
            LoggerCore.log(ce);
        } catch (Throwable t) {
            LoggerCore.internalError("challenge verify — push 42[\"verify\"] gagal", t);
        }
    }

    private static volatile java.util.concurrent.ScheduledExecutorService SCHED;

    private static synchronized java.util.concurrent.ScheduledExecutorService scheduler() {
        if (SCHED == null) {
            SCHED = new java.util.concurrent.ScheduledThreadPoolExecutor(1, r -> {
                Thread t = new Thread(r, "verify-challenge");
                t.setDaemon(true);
                return t;
            });
        }
        return SCHED;
    }

    /* ================= v31 — parser event socket.io ================= */

    /** `42<ackId>["<event>"<,args>]` → {ackId|null, event, arg0|null}. */
    static EventParse parseEvent(String pkt) {
        if (pkt == null || !pkt.startsWith("42")) return null;
        int i = 2, n = pkt.length();
        while (i < n && Character.isDigit(pkt.charAt(i))) i++;
        String ackId = i > 2 ? pkt.substring(2, i) : null;
        while (i < n && pkt.charAt(i) == ' ') i++;
        if (i >= n || pkt.charAt(i) != '[') return null;
        i++;
        while (i < n && pkt.charAt(i) == ' ') i++;
        if (i >= n || pkt.charAt(i) != '"') return null;
        StringBuilder ev = new StringBuilder();
        i++;
        boolean closed = false;
        while (i < n) {
            char c = pkt.charAt(i);
            if (c == '\\' && i + 1 < n) { i += 2; continue; }
            if (c == '"') { i++; closed = true; break; }
            ev.append(c); i++;
        }
        if (!closed) return null;
        // arg0 = string pertama setelah koma (verify = payload b64)
        while (i < n && pkt.charAt(i) == ' ') i++;
        if (i < n && pkt.charAt(i) == ',') {
            i++;
            while (i < n && pkt.charAt(i) == ' ') i++;
            if (i < n && pkt.charAt(i) == '"') {
                StringBuilder a = new StringBuilder();
                i++;
                boolean ok = false;
                while (i < n) {
                    char c = pkt.charAt(i);
                    if (c == '\\' && i + 1 < n) {
                        a.append(pkt.charAt(i + 1));
                        i += 2;
                        continue;
                    }
                    if (c == '"') { ok = true; break; }
                    a.append(c); i++;
                }
                if (ok) {
                    EventParse ep = new EventParse();
                    ep.ackId = ackId;
                    ep.event = ev.toString();
                    ep.arg0 = a.toString();
                    return ep;
                }
            }
        }
        EventParse ep = new EventParse();
        ep.ackId = ackId;
        ep.event = ev.toString();
        return ep;
    }

    /** hasil parse event socket.io (v31). */
    static final class EventParse {
        String ackId;
        String event;
        String arg0;
    }

    /** ringkasan fakta satu sesi — satu baris utk keterangan log */
    static String sessionFacts(Session s) {
        long ageS = Math.max(0, (System.currentTimeMillis() - s.createdAt) / 1000);
        StringBuilder b = new StringBuilder(160);
        b.append("umur ").append(ageS).append(" dtk, diterima ").append(s.framesIn)
         .append(" paket");
        synchronized (s.eventsSeen) {
            if (!s.eventsSeen.isEmpty()) {
                b.append(" (event: ");
                for (int i = 0; i < s.eventsSeen.size(); i++) {
                    if (i > 0) b.append(',');
                    b.append(s.eventsSeen.get(i));
                }
                b.append(')');
            } else if (s.probeDone) {
                b.append(" (hanya probe WS — nol event dari client)");
            } else {
                b.append(" (nol event dari client)");
            }
        }
        b.append(", dikirim ").append(s.packetsOut)
         .append(", upgrade WS ").append(s.upgraded ? "selesai" : "belum ('5' tak diterima)");
        return b.toString();
    }

    /* ================= v28 N1 — watchdog sesi diam =================
     * Fakta server sendiri (bukan karangan analis): thread daemon 1 dtk
     * memindai sesi; probe WS sudah jalan TAPI client tidak pernah mengirim
     * '5' dan diam mencapai 10 dtk → SATU baris pendek gaya server, lalu
     * tiap 10 dtk (angka diam ikut bertambah — apa adanya). */

    static void watchdogScan() {
        long now = System.currentTimeMillis();
        for (Session s : SESSIONS.values()) {
            if (s.closed) continue;
            // ===== N1 — upgrade WS tidak selesai (fakta server sendiri) =====
            if (!s.upgraded && s.probeDone) {
                long silentMs = now - s.lastFrameMs;
                if (silentMs >= 10000
                        && (s.n1ReportMs == 0 || now - s.n1ReportMs >= 10000)) {
                    s.n1ReportMs = now;
                    LoggerCore.Entry we = new LoggerCore.Entry();
                    we.port = SocketIoHandler.sessionPort(s);
                    we.kind = "WATCH";
                    we.method = "N1";
                    we.bagian = s.role;              // v29: tag peran sesi
                    we.icon = "\u23F3";              // ⏳
                    we.msg = "sesi " + eio(s) + " diam " + (silentMs / 1000)
                            + " dtk \u2014 client tidak mengirim '5' \u2014 upgrade websocket tidak selesai";
                    we.path = "sesi " + s.sid + " diam " + (silentMs / 1000)
                            + " dtk — client tidak mengirim '5' — upgrade websocket tidak selesai";
                    we.status = 200;
                    we.durMs = 0;
                    LoggerCore.log(we);
                }
                continue;
            }
            // ===== v29 — TUNGGU VERIFY (kontrol owner CONTOH A) =====
            // Sesi MAIN selesai upgrade, event 'verify' belum pernah diterima:
            // ⏳ '网络已连接，等待验证 · N s' (5 s, lalu tiap 10 s) + 🎯
            // 'verify — tidak terjadi' + 🧠 catatan 4000 — semua FAKTA server
            // sendiri (tidak ada event verify yang diterima), tanpa dikte.
            if (s.upgraded && LoggerCore.B_MAIN.equals(s.role) && s.verifyWaitStartMs != 0
                    && !s.verifySeen) {
                long waitMs = now - s.verifyWaitStartMs;
                long waitS = waitMs / 1000;
                // ⏳ — di 5 s sekali, lalu tiap 10 s dengan angka berjalan
                if (waitS >= 5
                        && (s.lastWaitN < 0 ? waitS >= 5 : now - s.lastWaitReportMs >= 10000)) {
                    s.lastWaitN = waitS >= 5 ? 5 : s.lastWaitN;
                    s.lastWaitReportMs = now;
                    LoggerCore.Entry we = new LoggerCore.Entry();
                    we.port = SocketIoHandler.sessionPort(s);
                    we.kind = "WATCH";
                    we.method = "WAIT";
                    we.bagian = s.role;
                    we.icon = "\u23F3";              // ⏳
                    we.msg = ClientLogHandler.VERIFIKASI_WAIT + " \u00b7 " + waitS + " s";
                    we.path = "sesi " + eio(s) + " menunggu event verify " + waitS + " dtk";
                    we.status = 200;
                    LoggerCore.log(we);
                }
                    // 🎯 — di 10 s, lalu tiap 10 s: fakta sesuai titik tunggu —
                    // v31: challenge SUDAH dikirim server → yang tidak ada =
                    // JAWABAN client; belum ada challenge → event verify
                    // belum pernah diterima.
                    if (waitS >= 10
                            && (s.lastTargetReportMs == 0 || now - s.lastTargetReportMs >= 10000)) {
                        s.lastTargetReportMs = now;
                        LoggerCore.Entry te = new LoggerCore.Entry();
                        te.port = SocketIoHandler.sessionPort(s);
                        te.kind = "WATCH";
                        te.method = "TARGET";
                        te.bagian = s.role;
                        te.icon = "\uD83C\uDFAF";        // 🎯
                        te.msg = s.verifyChallengeSent
                                ? "jawaban verify \u2014 tidak ada"
                                : "verify \u2014 tidak terjadi";
                    te.path = "sesi " + eio(s) + ": event verify belum pernah diterima ("
                            + waitS + " dtk setelah upgrade websocket)";
                    te.status = 200;
                    LoggerCore.log(te);
                    // 🧠 — catatan logger di SISTEM (contoh A baris terakhir)
                    if (s.lastNoteReportMs == 0 || now - s.lastNoteReportMs >= 10000) {
                        s.lastNoteReportMs = now;
                        LoggerCore.Entry ne = new LoggerCore.Entry();
                        ne.port = LoggerCore.PORT_LOGGER;
                        ne.kind = "WATCH";
                        ne.method = "NOTE";
                        ne.bagian = LoggerCore.B_SISTEM;
                        ne.icon = "\uD83E\uDDE0";    // 🧠
                        ne.msg = "4000 \u00b7 " + waitS + " s tanpa verify \u00b7 clientStartGame tidak berjalan"
                                + (s.verifyChallengeSent
                                    ? " \u00b7 challenge " + s.verifyChallenge + " sudah dikirim — tunggu jawaban client"
                                    : " \u00b7 challenge belum dikirim");
                        ne.path = "sesi " + eio(s) + " — clientStartGame hanya jalan setelah verify (main.min.js)";
                        ne.status = 200;
                        LoggerCore.log(ne);
                    }
                }
            }
        }
    }

    /** v23 — potong deskripsi ACK dari extra (bagian sebelum " | frame:") */
    static String shortAckDesc(String extra) {
        if (extra == null) return null;
        int i = extra.indexOf(" | frame:");
        String d = i >= 0 ? extra.substring(0, i) : extra;
        return d.length() > 160 ? d.substring(0, 160) : d;
    }

    /** parse payload polling "<len>:<packet>..." → daftar packet */
    static java.util.List<String> parseFramed(String body) {
        java.util.List<String> out = new java.util.ArrayList<>();
        int i = 0;
        byte[] raw = body.getBytes(StandardCharsets.UTF_8);
        while (i < raw.length) {
            int colon = i;
            while (colon < raw.length && raw[colon] != ':') colon++;
            if (colon >= raw.length) break;
            int len;
            try {
                len = Integer.parseInt(new String(raw, i, colon - i, StandardCharsets.UTF_8));
            } catch (NumberFormatException nfe) {
                break;
            }
            int start = colon + 1;
            int end = Math.min(raw.length, start + len);
            out.add(new String(raw, start, end - start, StandardCharsets.UTF_8));
            i = end;
        }
        return out;
    }

    /* ==================== v18: LAPISAN EVENT handler.process DIHAPUS ====================
     * routeEvent / GameData (serverListJson "DragonBall Local", enterGameResponse) /
     * ack / EventMsg / parseEvent DIHAPUS SELURUHNYA — pekerjaan loginServer,
     * belum diberi rencana (owner: "login server belum boleh di kerjakan!! hanya
     * menentukan endpoint dan merencanakan strategi struktur foldernya dulu !!").
     * Frame event `42…` kini hanya dicatat verbatim (nol ACK). ================= */

    /** Bagian 28 — parse query string ?a=1&b=2 (URLDecoder utf-8). */
    static Map<String, String> parseQuery(String raw) {
        Map<String, String> out = new HashMap<String, String>();
        int qi = raw == null ? -1 : raw.indexOf('?');
        if (qi < 0) return out;
        String qs = raw.substring(qi + 1);
        String[] parts = qs.split("&");
        for (int i = 0; i < parts.length; i++) {
            String p = parts[i];
            if (p.isEmpty()) continue;
            int eq = p.indexOf('=');
            String k = eq < 0 ? p : p.substring(0, eq);
            String v = eq < 0 ? "" : p.substring(eq + 1);
            try { v = java.net.URLDecoder.decode(v, "UTF-8"); } catch (Throwable t) { /* raw */ }
            out.put(k, v);
        }
        return out;
    }

    /* ---------- WebSocket (upgrade EIO=3) ---------- */

    private boolean handleWebSocket(HttpWorker.Request req, OutputStream out, Socket sock,
                                    LoggerCore.Entry e, long t0) throws IOException {
        String key = req.header("sec-websocket-key");
        if (key == null) {
            HttpWorker.writeResponse(out, 400, "Bad Request",
                    HttpWorker.baseHeaders("text/plain"), HttpWorker.text("missing Sec-WebSocket-Key"));
            e.status = 400; e.durMs = System.currentTimeMillis() - t0;
            LoggerCore.log(e);
            return false;
        }
        // v17: URL PENUH koneksi WS — dipakai SEMUA entri frame di koneksi ini
        // (bukan lagi "sid=.." telanjang — owner: jangan dipangkas)
        final String wsUrl = e.path;
        Session s = null;
        String qs = req.q("sid");
        if (qs != null) s = SESSIONS.get(qs);
        if (s == null) {
            // v21: koneksi WS-FIRST (tanpa polling sebelumnya) — sesi baru,
            // memang langsung WS murni → upgraded=true benar utk kasus ini.
            s = createSession();
            s.listenerPort = e.port;   // v28 N1: identitas port sesi
            s.upgraded = true;
        }
        // v21 FIX BUG SERVERLIST: sesi polling yang membuka WS untuk probe
        // TIDAK lagi ditandai upgraded di sini. upgraded=true hanya setelah
        // client mengirim '5' (completeUpgrade di loop frame di bawah).
        // v20 lama: s.upgraded = true di sini → ACK emit-polling ditulis ke
        // WS pra-probe → frame hilang → serverlist tidak muncul (bukti
        // log-20261126-181501.ndjson seq 58-61).
        // v31 — tandai WS terbuka SEBELUM 101 ditulis: poll in-flight sesi
        // ini dilepas (noop 6, bukan 0 B — payload kosong = parser error di
        // client = socket dibunuh) sehingga Polling.pause selesai dalam
        // milidetik dan client mengirim '5' — perilaku server asli (capture
        // live: probe → '5' langsung).
        if (qs != null) s.wsOpen = true;

        String accept = wsAccept(key);
        StringBuilder h = new StringBuilder(200);
        h.append("HTTP/1.1 101 Switching Protocols\r\n")
         .append("Upgrade: websocket\r\n")
         .append("Connection: Upgrade\r\n")
         .append("Sec-WebSocket-Accept: ").append(accept).append("\r\n")
         .append("\r\n");
        out.write(h.toString().getBytes(StandardCharsets.ISO_8859_1));
        out.flush();

        // bila sesi baru (tanpa polling sebelumnya) → kirim open packet sebagai frame pertama
        if (qs == null) {
            String openPkt = "0" + openJson(s.sid,
                    s.gameVerify ? PING_TIMEOUT_GAME : PING_TIMEOUT);   // v31
            wsSendText(out, openPkt);
            // v17: frame open yang BENAR-BENAR dikirim juga dilog (nol disembunyikan)
            LoggerCore.Entry oe = new LoggerCore.Entry();
            oe.port = e.port; oe.kind = "WS"; oe.method = "WS";
            oe.path = wsUrl;
            oe.status = 200;
            oe.respPreview = openPkt;
            oe.respLen = openPkt.getBytes(StandardCharsets.UTF_8).length;
            oe.extra = "open (ws-first) sid=" + s.sid;
            // v29: tag peran + <eio-N> (contoh A: sid mentah tidak pernah di msg)
            oe.bagian = s.role;
            oe.icon = iconOfRole(s.role);
            // v30 — `WS · terima (N B) 0{"sid":"<eio-N>",…}` — frame open verbatim
            String openShown = "0" + openJson(s.sid);
            oe.msg = "WS \u00b7 " + wsFrame(openPkt,
                    openShown.replace(s.sid, eio(s)), "terima");
            oe.durMs = 0;
            LoggerCore.log(oe);
            verifyWaitStart(s);   // v29: ws-first MAIN — tunggu verify dimulai
            // v31 — sesi ws-first verify-enabled: challenge langsung (tanpa '5')
            if (s.gameVerify) scheduleVerifyChallenge(s);
        }
        s.wsOut = out;   // v6: ACK event bisa dikirim langsung lewat WS

        e.status = 101;
        e.extra = "ws upgrade sid=" + s.sid;
        // v29 — contoh A: `📡 websocket upgrade` / `🕹️ websocket upgrade`
        e.bagian = s.role;
        e.icon = iconOfRole(s.role);
        e.msg = "websocket upgrade";
        e.durMs = System.currentTimeMillis() - t0;
        LoggerCore.log(e);

        // ambil alih socket — loop frame WS
        sock.setSoTimeout(70000); // pingInterval 25 s; 70 s tanpa apa pun = mati
        InputStream in = sock.getInputStream();
        try {
            while (true) {
                int[] hdr = readWsHeader(in);
                if (hdr == null) break;
                int opcode = hdr[0];
                boolean masked = hdr[1] != 0;
                long len = hdr[2];
                byte[] maskKey = null;
                if (masked) {
                    maskKey = new byte[4];
                    if (!readFully(in, maskKey)) break;
                }
                byte[] payload = new byte[(int) Math.min(len, 4 * 1024 * 1024)];
                // hati-hati bila len > cap: baca-buang sisanya
                if (len > payload.length) {
                    if (!readFully(in, payload)) break;
                    long rest = len - payload.length;
                    byte[] sink = new byte[65536];
                    while (rest > 0) {
                        int n = in.read(sink, 0, (int) Math.min(sink.length, rest));
                        if (n < 0) break;
                        rest -= n;
                    }
                } else if (!readFully(in, payload)) {
                    break;
                }
                if (masked && maskKey != null) {
                    for (int i = 0; i < payload.length; i++) payload[i] ^= maskKey[i & 3];
                }
                String text = new String(payload, StandardCharsets.UTF_8);
                s.framesIn++;   // v23: fakta — setiap frame dari client dihitung
                s.lastFrameMs = System.currentTimeMillis();   // v28 N1

                if (opcode == 0x8) { // close
                    LoggerCore.Entry ce = new LoggerCore.Entry();
                    ce.port = e.port;
                    ce.kind = "WS";
                    ce.method = "WS";
                    ce.path = wsUrl + " close";
                    ce.status = 1000; ce.reqLen = payload.length;
                    // v23 LOG NATURAL — keterangan akhir sesi: apa yang sempat
                    // diterima/dikirim (dulu baris close tanpa keterangan)
                    ce.extra = "WS close dari client — sesi " + s.sid + ": "
                            + sessionFacts(s);
                    ce.bagian = s.role;          // v29
                    ce.icon = iconOfRole(s.role);
                    ce.msg = "WS \u00b7 close";
                    LoggerCore.log(ce);
                    try { sock.close(); } catch (IOException ignored) {}
                    s.closed = true;
                    SESSIONS.remove(s.sid);
                    return false;
                } else if (opcode == 0x9) { // ping control frame -> pong control frame
                    wsSendControl(out, 0xA, payload);
                    LoggerCore.Entry pe = new LoggerCore.Entry();
                    pe.port = e.port;
                    pe.kind = "WS";
                    pe.method = "WS";
                    pe.path = wsUrl + " ping->pong";
                    pe.status = 200; pe.reqLen = payload.length;
                    pe.bagian = s.role;          // v29
                    pe.icon = iconOfRole(s.role);  // v30: ikon ikut socket
                    pe.msg = "WS \u00b7 ping \u2192 pong";
                    pe.durMs = 0;
                    LoggerCore.log(pe);
                } else if (opcode == 0xA) { // pong — abaikan
                } else if (opcode == 0x1 || opcode == 0x2) { // text/binary = packet engine.io
                    LoggerCore.Entry le = new LoggerCore.Entry();
                    le.port = e.port;
                    le.kind = "WS";
                    le.method = "WS";
                    le.path = wsUrl;
                    le.reqLen = payload.length;
                    le.reqPreview = text;
                    le.bagian = s.role;              // v29: tag peran sesi
                    le.icon = iconOfRole(s.role);    // v29: 📡/🕹️
                    if ("2probe".equals(text)) {
                        s.probeDone = true;   // v23: fakta probe
                        if (s.probeAtMs == 0) s.probeAtMs = System.currentTimeMillis();   // v31
                        synchronized (s.wsWriteLock) { wsSendText(out, "3probe"); }
                        le.respPreview = "3probe"; le.respLen = 6; le.status = 200;
                        // v30 — contoh owner: `WS · kirim (6 B) 2probe · terima (6 B) 3probe`
                        le.msg = "WS \u00b7 " + wsFrame(text, "kirim")
                                + " \u00b7 " + wsFrame("3probe", "terima");
                    }
                    else if ("2".equals(text)) {
                        synchronized (s.wsWriteLock) { wsSendText(out, "3"); }
                        le.respPreview = "3"; le.respLen = 1; le.status = 200;
                        le.msg = "WS \u00b7 " + wsFrame(text, "kirim")
                                + " \u00b7 " + wsFrame("3", "terima");
                    }
                    else if ("5".equals(text) && qs != null && !s.upgraded) {
                        // v21 — packet upgrade engine.io: BARU SEKARANG client
                        // resmi pindah transport ke WS. Migrasi antre polling
                        // → WS + noop '6' ke antre polling (tutup long-poll
                        // lama). Ini satu-satunya pintu upgraded=true utk
                        // sesi polling.
                        le.status = 200;
                        le.reqPreview = text;
                        le.extra = s.completeUpgrade(out) + " sid=" + s.sid;
                        // v30 — `WS · kirim (1 B) 5 — websocket upgrade selesai`
                        le.msg = "WS \u00b7 " + wsFrame(text, "kirim")
                                + " \u2014 websocket upgrade selesai";
                        verifyWaitStart(s);   // v29: tunggu verify dimulai (MAIN)
                        // v31 — FASE GAMESERVER: challenge verify dikirim ~200 ms
                        // setelah '5' (kontrak live §2.5 — "1x, ~0.2s setelah
                        // packet 5") — inilah yang membuat loading LANJUT.
                        if (s.gameVerify) scheduleVerifyChallenge(s);
                    }
                    else if (text.startsWith("42")) {
                        le.status = 200;
                        le.msg = "WS \u00b7 " + wsFrame(text, "kirim");
                        if (isGameEvent(text)) {
                            // v31 — SATU pintu event 42 (routing by event)
                            String gack = gameEventAck(s, text, le);
                            if (gack != null) {
                                le.respPreview = gack;
                                le.respLen = gack.getBytes(StandardCharsets.UTF_8).length;
                                le.msg += " \u00b7 " + wsFrame(gack, "terima");
                            } else if (le.extra != null) {
                                // v31 — fakta no-ack / challenge ulang LANGSUNG
                                // tampil (arahan owner: RINCI DETAIL TANPA KLIK)
                                le.msg += "\n\uD83E\uDDE0 " + le.extra;
                            }
                        } else {
                            noteEvent(s, actionOf(text));   // v23: fakta event client
                            le.extra = "EVENT (no ack) — event di luar inventaris";
                        }
                    }
                    else if ("41".equals(text)) {
                        le.status = 200; le.extra = "client disconnect (41)";
                        le.msg = "WS \u00b7 " + wsFrame(text, "kirim");   // v30: `WS · kirim (2 B) 41`
                        s.closed = true;
                        SESSIONS.remove(s.sid);
                        try { sock.close(); } catch (IOException ignored) {}
                        LoggerCore.log(le);
                        return false;
                    }
                    else { le.status = 200; }
                    le.durMs = 0;
                    LoggerCore.log(le);
                }
            }
        } catch (IOException ioe) {
            // v23 LOG NATURAL — koneksi putus TIDAK lagi ditelan senyap
            // (dulu: komentar "normal saat game mati" dan NOL baris log —
            // persis fase yang tidak diberi keterangan apa pun pada log v22).
        } finally {
            s.closed = true;
            SESSIONS.remove(s.sid);
            try { sock.close(); } catch (IOException ignored) {}
        }
        // v23: baris akhir sesi WS (EOF / koneksi putus tanpa close frame).
        // Jalur close-frame (opcode 0x8) sudah mencatat sendiri dan langsung
        // return false — sampai di sini hanya bila loop berakhir tanpa itu.
        LoggerCore.Entry de = new LoggerCore.Entry();
        de.port = e.port;
        de.kind = "WS";
        de.method = "WS";
        de.path = wsUrl + " berakhir";
        de.status = 200; de.reqLen = 0;
        de.extra = "WS berakhir (EOF/koneksi putus tanpa close frame) — sesi "
                + s.sid + ": " + sessionFacts(s)
                + " — normal saat aplikasi ditutup / koneksi hilang";
        de.bagian = s.role;              // v29
        de.icon = iconOfRole(s.role);
        de.msg = "berakhir";
        LoggerCore.log(de);
        return false;
    }

    static String wsAccept(String key) {
        try {
            MessageDigest sha1 = MessageDigest.getInstance("SHA-1");
            byte[] hash = sha1.digest((key + WS_GUID).getBytes(StandardCharsets.ISO_8859_1));
            return b64(hash);
        } catch (Exception ex) {
            throw new RuntimeException(ex);
        }
    }

    /** Base64 standar (RFC 4648) — java.util.Base64 baru ada di Android API 26,
     *  minSdk=21 → implementasi sendiri */
    static String b64(byte[] data) {
        char[] T = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".toCharArray();
        StringBuilder out = new StringBuilder(((data.length + 2) / 3) * 4);
        for (int i = 0; i < data.length; i += 3) {
            int b0 = data[i] & 0xff;
            int b1 = (i + 1 < data.length) ? data[i + 1] & 0xff : 0;
            int b2 = (i + 2 < data.length) ? data[i + 2] & 0xff : 0;
            int n = (b0 << 16) | (b1 << 8) | b2;
            out.append(T[(n >> 18) & 63]).append(T[(n >> 12) & 63]);
            out.append((i + 1 < data.length) ? T[(n >> 6) & 63] : '=');
            out.append((i + 2 < data.length) ? T[n & 63] : '=');
        }
        return out.toString();
    }

    /** kembalikan {opcode, masked, len} atau null bila EOF */
    static int[] readWsHeader(InputStream in) throws IOException {
        int b0 = in.read();
        if (b0 == -1) return null;
        int b1 = in.read();
        if (b1 == -1) return null;
        int opcode = b0 & 0x0f;
        boolean masked = (b1 & 0x80) != 0;
        long len = b1 & 0x7f;
        if (len == 126) {
            int hi = in.read(), lo = in.read();
            if (lo == -1) return null;
            len = ((hi & 0xff) << 8) | (lo & 0xff);
        } else if (len == 127) {
            len = 0;
            for (int i = 0; i < 8; i++) {
                int c = in.read();
                if (c == -1) return null;
                len = (len << 8) | (c & 0xff);
            }
        }
        return new int[]{opcode, masked ? 1 : 0, (int) len};
    }

    static boolean readFully(InputStream in, byte[] buf) throws IOException {
        int off = 0;
        while (off < buf.length) {
            int r = in.read(buf, off, buf.length - off);
            if (r < 0) return false;
            off += r;
        }
        return true;
    }

    static void wsSendText(OutputStream out, String text) throws IOException {
        byte[] data = text.getBytes(StandardCharsets.UTF_8);
        wsSendFrame(out, (byte) 0x81, data);
    }

    static void wsSendControl(OutputStream out, int opcode, byte[] data) throws IOException {
        wsSendFrame(out, (byte) (0x80 | opcode), data);
    }

    static void wsSendFrame(OutputStream out, byte first, byte[] data) throws IOException {
        java.io.ByteArrayOutputStream h = new java.io.ByteArrayOutputStream();
        h.write(first & 0xff);
        int len = data.length;
        if (len < 126) {
            h.write(len);
        } else if (len < 65536) {
            h.write(126);
            h.write((len >> 8) & 0xff);
            h.write(len & 0xff);
        } else {
            h.write(127);
            for (int i = 7; i >= 0; i--) h.write((int) ((len >> (8 * i)) & 0xff));
        }
        out.write(h.toByteArray());
        out.write(data);
        out.flush();
    }
}
