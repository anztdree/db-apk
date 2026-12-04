import java.io.File;
import java.util.concurrent.CountDownLatch;
import com.db.local.server.ServerCore;
import com.db.local.server.LoggerCore;
import com.db.local.server.DiskWriter;
import com.db.local.server.LoginServerConfig;
import com.db.local.server.MainServerConfig;

/** v31 harness — boot server lengkap di desktop (pola SmokeMain). */
public class HarnessMain {
    public static void main(String[] args) throws Exception {
        String root = args.length > 0 ? args[0] : "/tmp/v31/root";
        String doc  = args.length > 1 ? args[1] : "/tmp/v31/docroot";
        LoggerCore.serverRootPath = root;
        File logsDir = new File(root, "logs");
        if (!logsDir.exists()) logsDir.mkdirs();
        DiskWriter.init(logsDir);
        LoginServerConfig.ensure();
        MainServerConfig.ensure();
        new File(doc, "bs").mkdirs();
        ServerCore.start(new File(doc), null, new CountDownLatch(0));
        System.out.println("[HARNESS] server up — root=" + root);
        Thread.sleep(Long.MAX_VALUE);
    }
}
