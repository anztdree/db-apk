package com.zhuhuan.game.mod;

/**
 * MESIN (R3): pemuat Node. Tidak memuat port/URL/versi/logika — hanya jembatan JNI
 * ke libmodserver.so (node::Start). Diturunkan dari pola nodejs-mobile 18.20.4.
 */
public final class NodeGlue {
    static {
        System.loadLibrary("node");       // libnode.so (nodejs-mobile 18.20.4)
        System.loadLibrary("modserver");  // libmodserver.so (glue node::Start)
    }

    private NodeGlue() {}

    /** Jalankan node (blocking di thread pemanggil) sampai exit. redirect = stdout/stderr ke logcat. */
    public static native int startNodeWithArguments(String[] args, boolean redirect);
}
