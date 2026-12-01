package com.db.local.server;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;

/**
 * v31 — MAIN-SERVER CONFIG: ACK-GATE listener GAME — 1 EVENT = 1 FILE JAWABAN
 * (pola PERSIS LoginServerConfig Bagian 67, folder berbeda).
 *
 * Fase gameserver (docs/LOGIN-SERVER-PLAN.md §0.3/§2.5 — "satu-satunya
 * langkah yang membuat loading LANJUT"):
 *
 *   <serverRoot>/main-server/
 *   └── enterGame.json    ("{}" = DIAM — batas jujur; OWNER BISA MENGISI)
 *
 * ATURAN ISI/DIAM — sama dengan login-server (aturan folder oke owner):
 *   - file BERISI    = event DIJAWAB envelope `43<ackId>[{"ret":0,"data":
 *                      "<isi file>"}]` (dibaca ulang tiap event — edit live).
 *   - file kosong {} = DIAM / NO ACK (client diam TANPA crash — atlas §11
 *                      baris 9). Isi kosong DIHORMATI — seed tidak menimpa.
 *   - file hilang    = seed default.  file rusak = reseed + WARN.
 *
 * `verify` BUKAN file — handshake XXTEA challenge/answer di kode
 * (SocketIoHandler + TeaCrypt; kontrak LIVE §2.5, challenge dibuat server).
 *
 * LOG = GLOBAL 1 (NDJSON <serverRoot>/logs/) — baris seed lewat Db.log →
 * port 9530 → dashboard: `📲 MAIN-SERVER seed: enterGame.json (2 B)` —
 * sepola `📲 LOGIN-SERVER seed: …` v30.
 */
public final class MainServerConfig {

    private static final Object LOCK = new Object();

    /** action PERTAMA yang dikirim client ke server GAME setelah verify
     *  ret 0 (plan §2.4 — clientStartGame → clientEnterGame → processHandler
     *  enterGame; type "user" KECIL — atlas §4). */
    public static final String A_ENTERGAME = "enterGame";

    public static boolean isEventFile(String action) {
        return A_ENTERGAME.equals(action);
    }

    /** seed default: {} = DIAM. Isi nyata ACK enterGame (struktur user data)
     *  TIDAK PERNAH ada di repo — tidak dikarang; owner isi file ini kelak. */
    public static final String DEFAULT_ENTERGAME = "{}";

    public static File dir() {
        String root = LoggerCore.serverRootPath;
        File d = new File(root == null || root.isEmpty() ? "." : root, "main-server");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    /** seed BOOT (dipanggil LocalServerStarter setelah login-server seed). */
    public static void ensure() {
        synchronized (LOCK) {
            dir();
            seedIfMissing(A_ENTERGAME);
        }
    }

    private static void seedIfMissing(String action) {
        File f = new File(dir(), action + ".json");
        if (f.exists()) return;
        writeFile(f, defaultOf(action));
        Db.log("MAIN-SERVER seed: " + action + ".json ("
                + defaultOf(action).trim().length() + " B)");
    }

    public static String defaultOf(String action) {
        if (A_ENTERGAME.equals(action)) return DEFAULT_ENTERGAME;
        return "{}";
    }

    /**
     * Baca file event — DIBACA ULANG TIAP EVENT (pola LoginServerConfig):
     *   ""    = kosong/{} → DIAM (NO ACK).
     *   isi   = teks JSON file.
     *   null  = action di luar inventaris (no ack + log verbatim).
     * File hilang → seed; rusak → reseed + WARN.
     */
    public static String eventRaw(String action) {
        if (!isEventFile(action)) return null;
        synchronized (LOCK) {
            File f = new File(dir(), action + ".json");
            if (f.exists()) {
                String s = readFile(f);
                String compact = stripWs(s);
                if (compact.isEmpty() || compact.equals("{}")) return "";
                if (LoginServerConfig.mapTop(s) != null) return s;
                Db.log("MAIN-SERVER corrupted: " + action + ".json -> reseeded");
                String d = defaultOf(action);
                writeFile(f, d);
                return d;
            }
            String d = defaultOf(action);
            writeFile(f, d);
            Db.log("MAIN-SERVER seed (lazy): " + action + ".json ("
                    + d.trim().length() + " B)");
            return d;
        }
    }

    private static String stripWs(String s) {
        if (s == null) return "";
        StringBuilder b = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c != ' ' && c != '\t' && c != '\r' && c != '\n') b.append(c);
        }
        return b.toString();
    }

    private static String readFile(File f) {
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
            return new String(buf, 0, off, StandardCharsets.UTF_8);
        } catch (Throwable t) {
            return "";
        } finally {
            if (in != null) try { in.close(); } catch (Exception ignored) {}
        }
    }

    private static void writeFile(File f, String s) {
        FileOutputStream out = null;
        try {
            File parent = f.getParentFile();
            if (parent != null && !parent.exists()) parent.mkdirs();
            File tmp = new File(f.getAbsolutePath() + ".tmp");
            out = new FileOutputStream(tmp);
            out.write(s.getBytes(StandardCharsets.UTF_8));
            out.flush();
            out.getFD().sync();
            out.close();
            out = null;
            if (f.exists()) f.delete();
            tmp.renameTo(f);
        } catch (Throwable t) {
            Db.log("MAIN-SERVER write failed: " + f.getName() + " -> " + t);
        } finally {
            if (out != null) try { out.close(); } catch (Exception ignored) {}
        }
    }
}
