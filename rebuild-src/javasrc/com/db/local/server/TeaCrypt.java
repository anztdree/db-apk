package com.db.local.server;

import java.nio.charset.StandardCharsets;

/**
 * v31 — XXTEA (btea) untuk handshake `verify` server GAME — kontrak LIVE
 * (docs/LOGIN-SERVER-PLAN.md §2.5 + transkrip verify-artifacts/
 * game-verify-LIVE-20261126.txt, direproduksi 2 sesi):
 *
 *   server → 42["verify","<UUID>"]                        (challenge, 1x)
 *   client → 42<ackId>["verify","<base64(TEA.encrypt(uuid,"verification"))>"]
 *   server → 43<ackId>[{"ret":0}]                         (tepat — parser
 *            client `0==n.ret?e():(ShowErrorTips,t.destroy())`)
 *
 * Algoritma = PERSIS class TEA di js/main.min (Bedah Total §verify):
 *   - XXTEA 32-bit, DELTA 2654435769, rounds = 6 + floor(52/n)
 *   - key Utf8("verification").slice(0,16) → 12 byte → 3 long, long ke-4 = 0
 *     (JS membaca k[3] = undefined → ToInt32 = 0)
 *   - data = STRING UUID (36 byte → 9 long, padding \\0)
 *   - hasil encrypt = base64 standar
 * BENTUK ini diterima server asli (Python mirror diterima 2 sesi) — jadi
 * mirror Java-nya membalik encrypt client dengan benar.
 *
 * Murni java.* (desktop-testable — pola ServerCore). Tanpa java.util.Base64
 * (minSdk 21 — encoder/decoder base64 ditulis sendiri, sepakat dengan
 * SocketIoHandler.b64).
 */
final class TeaCrypt {

    private TeaCrypt() {}

    private static final int DELTA = 0x9E3779B9;

    /* ================= pintu ================= */

    /** base64( XXTEA.encrypt( Utf8(text), key ) ) — untuk uji silang. */
    static String encrypt(String text, String key) {
        int[] v = toLongs(text.getBytes(StandardCharsets.UTF_8));
        int[] k = keyLongs(key);
        bteaEnc(v, v.length, k);
        return SocketIoHandler.b64(toBytes(v));
    }

    /** balikkan STRING asli dari base64(XXTEA) — null bila bentuk rusak.
     *  TIDAK PERNAH throw (pemanggil: jawaban verify dari client). */
    static String decrypt(String b64, String key) {
        try {
            byte[] d = b64decode(b64);
            if (d == null || d.length == 0 || (d.length % 4) != 0) return null;
            int[] v = new int[d.length / 4];
            for (int i = 0; i < v.length; i++) {
                int o = i * 4;
                v[i] = (d[o] & 0xff) | ((d[o + 1] & 0xff) << 8)
                        | ((d[o + 2] & 0xff) << 16) | ((d[o + 3] & 0xff) << 24);
            }
            if (v.length < 2) return null;
            bteaDec(v, v.length, keyLongs(key));
            byte[] out = toBytes(v);
            // buang padding \\0 di ekor (encrypt pad data ke kelipatan 4)
            int end = out.length;
            while (end > 0 && out[end - 1] == 0) end--;
            return new String(out, 0, end, StandardCharsets.UTF_8);
        } catch (Throwable t) {
            return null;
        }
    }

    /* ================= XXTEA inti (persis Python mirror yang DITERIMA
     * server asli; >> di Python = logical → di Java = `>>>`) ================= */

    private static void bteaEnc(int[] v, int n, int[] k) {
        int rounds = 6 + 52 / n;
        int s = 0, z = v[n - 1], y;
        for (int r = 0; r < rounds; r++) {
            s += DELTA;
            int e = (s >>> 2) & 3;
            for (int p = 0; p < n; p++) {
                y = v[(p + 1) % n];
                int m = (((z >>> 5) ^ (y << 2)) + ((y >>> 3) ^ (z << 4)))
                        ^ ((s ^ y) + (k[(p & 3) ^ e] ^ z));
                z = v[p] = v[p] + m;
            }
        }
    }

    private static void bteaDec(int[] v, int n, int[] k) {
        int rounds = 6 + 52 / n;
        int s = rounds * DELTA, y = v[0], z;
        for (int r = 0; r < rounds; r++) {
            int e = (s >>> 2) & 3;
            for (int p = n - 1; p >= 0; p--) {
                z = v[(p - 1 + n) % n];
                int m = (((z >>> 5) ^ (y << 2)) + ((y >>> 3) ^ (z << 4)))
                        ^ ((s ^ y) + (k[(p & 3) ^ e] ^ z));
                y = v[p] = v[p] - m;
            }
            s -= DELTA;
        }
    }

    /* ================= long/string/b64 helper ================= */

    /** byte[] → long[] little-endian; n = max(1, len/4); n==1 dipaksa 2
     *  (persis JS/Python — data pendek pun dienkripsi sbg 2 long). */
    private static int[] toLongs(byte[] b) {
        int pad = (4 - (b.length % 4)) % 4;
        int n = Math.max(1, (b.length + pad) / 4);
        if (n == 1) n = 2;
        byte[] d = new byte[n * 4];
        System.arraycopy(b, 0, d, 0, b.length);
        int[] v = new int[n];
        for (int i = 0; i < n; i++) {
            int o = i * 4;
            v[i] = (d[o] & 0xff) | ((d[o + 1] & 0xff) << 8)
                    | ((d[o + 2] & 0xff) << 16) | ((d[o + 3] & 0xff) << 24);
        }
        return v;
    }

    /** key Utf8 → tepat 4 long (slice 0,16 + pad 0 — k[3]=0 untuk key pendek,
     *  PERSIS perilaku JS yang membaca k[3]=undefined → 0). */
    private static int[] keyLongs(String key) {
        byte[] kb = key.getBytes(StandardCharsets.UTF_8);
        byte[] d = new byte[16];
        System.arraycopy(kb, 0, d, 0, Math.min(kb.length, 16));
        int[] k = new int[4];
        for (int i = 0; i < 4; i++) {
            int o = i * 4;
            k[i] = (d[o] & 0xff) | ((d[o + 1] & 0xff) << 8)
                    | ((d[o + 2] & 0xff) << 16) | ((d[o + 3] & 0xff) << 24);
        }
        return k;
    }

    private static byte[] toBytes(int[] v) {
        byte[] out = new byte[v.length * 4];
        for (int i = 0; i < v.length; i++) {
            int o = i * 4, x = v[i];
            out[o] = (byte) x;
            out[o + 1] = (byte) (x >> 8);
            out[o + 2] = (byte) (x >> 16);
            out[o + 3] = (byte) (x >> 24);
        }
        return out;
    }

    /** base64 DECODE standar (RFC 4648) — pasangan SocketIoHandler.b64
     *  (java.util.Base64 = API 26+, minSdk 21). Null bila karakter liar. */
    static byte[] b64decode(String s) {
        if (s == null) return null;
        String t = s.trim();
        // buang padding
        while (t.endsWith("=")) t = t.substring(0, t.length() - 1);
        int n = t.length();
        if (n == 0) return new byte[0];
        int rem = n % 4;
        if (rem == 1) return null;              // bentuk base64 ilegal
        int outLen = (n / 4) * 3 + (rem == 0 ? 0 : rem - 1);
        byte[] out = new byte[outLen];
        int acc = 0, bits = 0, o = 0;
        for (int i = 0; i < n; i++) {
            int c = t.charAt(i);
            int v;
            if (c >= 'A' && c <= 'Z') v = c - 'A';
            else if (c >= 'a' && c <= 'z') v = c - 'a' + 26;
            else if (c >= '0' && c <= '9') v = c - '0' + 52;
            else if (c == '+') v = 62;
            else if (c == '/') v = 63;
            else return null;
            acc = (acc << 6) | v;
            bits += 6;
            if (bits >= 8) {
                bits -= 8;
                out[o++] = (byte) ((acc >> bits) & 0xff);
            }
        }
        return out;
    }
}
