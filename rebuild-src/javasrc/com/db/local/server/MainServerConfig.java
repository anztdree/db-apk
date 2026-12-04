package com.db.local.server;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;

/**
 * v32 — MAIN-SERVER CONFIG: mesin FILE-ACK untuk socket GAME (dan file seed
 * dungeon/chat) — SEMUA config hidup DI ANDROID/DATA, TIDAK di assets APK:
 *
 *   /storage/emulated/0/Android/data/com.db.local/server/
 *   ├── main-server/<type>/<action>.json     495 action / 61 type + data/userState.json
 *   ├── dungeon-server/teamDungeonTeam/*.json  7 action
 *   ├── chat-server/chat/*.json                5 action
 *   └── logs/                                  NDJSON global
 *
 * Peta seed 508 file = bedah TOTAL main.min_777039fc.js (MainServerSeeds.java):
 * folder = `type`, file = `action` — PERSIS wire `{type,action}`.
 *
 * RUTE ACTION v32 — bug tercatat (STUDY §9.5) DIPERBAIKI: dulu
 * `eventRaw(ep.event)` mengirim "handler.process" — file tak pernah terbaca.
 * Kini gameProcessAck mengirim (type,action) ASLI dari paket → dirFor(type)
 * memilih folder server → eventRaw(dir,type,action) → resolveAck(dir,isi)
 * membangun ENVELOPE tunggal siap 43-frame (fakta #3: SEMUA ACK game
 * membawa serverTime/server0Segar di envelope).
 *
 * ATURAN SATU FILE (pola LoginServerConfig, disepakati owner):
 *   - file ADA berisi JSON        → dibaca ulang TIAP event (edit live).
 *     tanpa kunci `ret`           → dibungkus {"ret":0,"data":"<stringify isi>"}
 *     dengan kunci `ret`          → dikirim PERSIS (owner kontrol penuh).
 *     kunci `dataFile`            → di-resolve isi file (relative ke folder
 *                                   server tsb) + serverTime/server0Time segar.
 *   - file kosong / `{}`          → DIAM / NO ACK (client toast id10 setelah
 *                                   10 dtk, TANPA crash — STUDY §1 fakta 5).
 *   - file hilang                 → DIAM + log verbatim (12 site dinamis).
 *   - seed BOOT                   → file SUDAH ADA TIDAK PERNAH ditimpa;
 *                                   rusak = reseed + WARN.
 *
 * `verify` BUKAN file — handshake XXTEA di kode (SocketIoHandler + TeaCrypt).
 *
 * LOG = GLOBAL 1 (NDJSON <serverRoot>/logs/): `📲 MAIN-SERVER seed: 496 file ·
 * 61 type` — sepola `📲 LOGIN-SERVER seed: …` v30 (v29 locked spec: satu
 * timeline, 6 tag, HH:MM tanpa detik).
 */
public final class MainServerConfig {

    private static final Object LOCK = new Object();

    /** action pertama yang dikirim client ke server GAME setelah verify ret 0
     *  (STUDY §3.1 — type "user" kecil). */
    public static final String A_ENTERGAME = "enterGame";

    /** Tiga folder server di serverRoot (android/data) — SATU tempat config. */
    public static final String DIR_MAIN = "main-server";
    public static final String DIR_DUNGEON = "dungeon-server";
    public static final String DIR_CHAT = "chat-server";

    public static File dir() {
        return dirOf(DIR_MAIN);
    }

    public static File dirOf(String serverDir) {
        String root = LoggerCore.serverRootPath;
        File d = new File(root == null || root.isEmpty() ? "." : root, serverDir);
        if (!d.exists()) d.mkdirs();
        return d;
    }

    /** seed BOOT — SEMUA 508 file dari MainServerSeeds (dipanggil
     *  LocalServerStarter setelah login-server seed). File yang sudah ada
     *  TIDAK DITIMPA (aturan folder oke owner). */
    public static void ensure() {
        synchronized (LOCK) {
            int nMain = seedTree(DIR_MAIN, MainServerSeeds.MAIN);
            int nDun = seedTree(DIR_DUNGEON, MainServerSeeds.DUNGEON);
            int nChat = seedTree(DIR_CHAT, MainServerSeeds.CHAT);
            int nType = countTypeDirs(dirOf(DIR_MAIN));
            Db.log("MAIN-SERVER seed: " + nMain + " files · " + nType + " types");
            Db.log("DUNGEON-SERVER seed: " + nDun + " files");
            Db.log("CHAT-SERVER seed: " + nChat + " files");
        }
    }

    private static int seedTree(String serverDir, String[][] seeds) {
        File base = dirOf(serverDir);
        int n = 0;
        for (String[] s : seeds) {
            File f = new File(base, s[0] + ".json");
            n++;
            if (f.exists()) continue;
            writeFile(f, s[1]);
        }
        return n;
    }

    private static int countTypeDirs(File base) {
        File[] a = base.listFiles();
        if (a == null) return 0;
        int n = 0;
        for (File f : a) if (f.isDirectory()) n++;
        return n;
    }

    /**
     * Lookup file-ACK per (type, action) — DIBACA ULANG TIAP EVENT:
     *   ""    = kosong/{}     → DIAM (NO ACK)
     *   isi   = teks JSON file
     *   null  = file hilang   → DIAM + log verbatim oleh pemanggil
     * File hilang TIDAK di-seed lazy (seed = BOOT dari MainServerSeeds saja;
     * action di luar peta tetap terlihat di logs/ sebagai kandidat baru).
     * File rusak (bukan JSON map) → reseed + WARN bila ada di peta seed.
     */
    public static String eventRaw(String serverDir, String type, String action) {
        synchronized (LOCK) {
            File f = new File(dirOf(serverDir), type + "/" + action + ".json");
            if (!f.exists()) return null;
            String s = readFile(f);
            String compact = stripWs(s);
            if (compact.isEmpty() || compact.equals("{}")) return "";
            if (LoginServerConfig.mapTop(s) != null) return s;
            // rusak — reseed hanya bila ada di peta seed (bukan file owner baru)
            String seed = seedOf(serverDir, type, action);
            if (seed != null) {
                Db.log(serverDir + " corrupted: " + type + "/" + action
                        + ".json -> reseeded");
                writeFile(f, seed);
                return seed;
            }
            return s;
        }
    }

    private static String seedOf(String serverDir, String type, String action) {
        String key = type + "/" + action;
        String[][] table = DIR_DUNGEON.equals(serverDir) ? MainServerSeeds.DUNGEON
                : DIR_CHAT.equals(serverDir) ? MainServerSeeds.CHAT
                : MainServerSeeds.MAIN;
        for (String[] s : table) if (s[0].equals(key)) return s[1];
        return null;
    }

    /**
     * dirFor — pilih folder server dari `type` wire (peta seed):
     *   "chat"            → chat-server/     (5 action — STUDY §5)
     *   "teamDungeonTeam" → dungeon-server/  (7 action)
     *   lainnya           → main-server/     (495 action / 61 type)
     */
    public static String dirFor(String type) {
        if ("chat".equals(type)) return DIR_CHAT;
        if ("teamDungeonTeam".equals(type)) return DIR_DUNGEON;
        return DIR_MAIN;
    }

    /**
     * Resolver ENVELOPE v32 (STUDY §9.3 + §1 fakta 1/2/3 + §7) — masukan isi
     * mentah file event, keluaran ENVELOPE JSON tunggal siap dibungkus
     * `43<ackId>[<envelope>]`:
     *   1. isi memuat kunci `dataFile` → ENVELOPE OWNER: kunci envelope lain
     *      milik owner DIPERTAHANKAN (angka tetap angka), `data` = stringi isi
     *      file tsb (relative ke folder server tsb) — enterGame seed masuk sini.
     *   2. isi memuat kunci `ret` (tanpa dataFile) → DIKIRIM PERSIS
     *      (owner kontrol penuh — bentuk envelope = isi file).
     *   3. selainnya → WRAP GENERIK SATU BENTUK:
     *      {"ret":0,"data":"<stringi isi>","serverTime":<segar>,"server0Time":0}
     *      — isi file TIDAK disalin ke envelope (bentuk nilai owner tetap utuh
     *      di dalam `data` — dilihat client lewat JSON.parse(data), §1).
     * `serverTime` = epoch ms segar ANGKA (updateServerTime perlu aritmetika,
     * §7); `server0Time` = 0 (server lokal UTC; konvensi terbalik §7).
     * dataFile hilang/rusak → null (pemanggil: DIAM + log).
     */
    public static String resolveAck(String serverDir, String raw) {
        java.util.LinkedHashMap<String, String> env = LoginServerConfig.mapTop(raw);
        if (env == null) return raw;                    // tak terbaca — apa adanya
        String df = env.get("dataFile");
        if (df == null || df.isEmpty()) {
            if (env.containsKey("ret")) return raw;     // owner kontrol penuh
            // wrap generik — SATU bentuk, tanpa salin kunci isi file
            return "{\"ret\":0,\"data\":\"" + JsonUtil.esc(raw)
                    + "\",\"serverTime\":" + System.currentTimeMillis()
                    + ",\"server0Time\":0}";
        }
        File f = new File(dirOf(serverDir), df);
        if (!f.exists()) return null;
        String body = readFile(f);
        if (LoginServerConfig.mapTop(body) == null) return null;
        StringBuilder sb = new StringBuilder(64 + body.length());
        sb.append('{');
        boolean first = true;
        boolean hasData = false;
        boolean hasRet = false;
        for (java.util.Map.Entry<String, String> en : env.entrySet()) {
            String k = en.getKey();
            String v = en.getValue();
            // dataFile diganti isi file; serverTime/server0Time SELALU segar
            if ("dataFile".equals(k) || "serverTime".equals(k)
                    || "server0Time".equals(k)) continue;
            if ("ret".equals(k)) hasRet = true;
            if ("data".equals(k)) hasData = true;
            if (!first) sb.append(',');
            first = false;
            sb.append('"').append(k).append("\":");
            if ("data".equals(k)) {
                sb.append('"').append(JsonUtil.esc(body)).append('"');
            } else if (isNumeric(v)) {
                sb.append(v);
            } else {
                sb.append('"').append(JsonUtil.esc(v)).append('"');
            }
        }
        if (!hasRet) {   // kontrak §1 fakta 1: ret HARUS number 0
            if (!first) sb.append(',');
            first = false;
            sb.append("\"ret\":0");
        }
        if (!hasData) {  // dataFile ada tapi owner tak menulis "data" — lengkapi
            if (!first) sb.append(',');
            sb.append("\"data\":\"").append(JsonUtil.esc(body)).append('"');
        }
        sb.append(",\"serverTime\":").append(System.currentTimeMillis())
          .append(",\"server0Time\":0}");
        return sb.toString();
    }

    private static boolean isNumeric(String s) {
        if (s == null || s.isEmpty()) return false;
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c < '0' || c > '9') {
                if (i == 0 && c == '-') continue;
                return false;
            }
        }
        return true;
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
