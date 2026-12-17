package com.zhuhuan.game.mod;

import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.os.IBinder;
import java.io.File;
import java.io.FileOutputStream;

/**
 * MESIN (R3): layanan penjaga proses :modserver (START_STICKY).
 * Tidak memuat logika — hanya menjaga proses tetap hidup + menulis status.
 */
public final class ModServerService extends Service {

    @Override
    public void onCreate() {
        super.onCreate();
        status("service onCreate (proses :modserver hidup)");
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        status("service onStartCommand");
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        status("service onDestroy");
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }

    private void status(String msg) {
        try {
            Context c = this; // Service adalah Context (proses :modserver yang sama)
            File ext = c.getExternalFilesDir(null);
            File base = ext != null ? ext.getParentFile() : c.getFilesDir();
            File f = new File(base, "server/debug/log/modserver.txt");
            f.getParentFile().mkdirs();
            FileOutputStream os = new FileOutputStream(f, true);
            try { os.write(("[" + new java.util.Date() + "] " + msg + "\n").getBytes("UTF-8")); }
            finally { os.close(); }
        } catch (Throwable ignored) { }
    }
}
