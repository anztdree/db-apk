.class public Lcom/zhuhuan/game/mod/ModProbe;
.super Ljava/lang/Object;
.source "ModProbe.java"

# interfaces
.implements Ljava/lang/Runnable;


# static fields
.field public static volatile gameUp:Z

.field public static volatile sdkUp:Z


# direct methods
.method public constructor <init>()V
    .locals 0

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method

.method private static probe(I)Z
    .locals 5

    :try_start_0
    new-instance v0, Ljava/net/Socket;

    invoke-direct {v0}, Ljava/net/Socket;-><init>()V

    new-instance v1, Ljava/net/InetSocketAddress;

    const-string v2, "127.0.0.1"

    invoke-direct {v1, v2, p0}, Ljava/net/InetSocketAddress;-><init>(Ljava/lang/String;I)V

    const/16 v3, 0x12c

    invoke-virtual {v0, v1, v3}, Ljava/net/Socket;->connect(Ljava/net/SocketAddress;I)V

    invoke-virtual {v0}, Ljava/net/Socket;->close()V

    const/4 v0, 0x1
    :try_end_0
    .catch Ljava/lang/Exception; {:try_start_0 .. :try_end_0} :catch_0

    return v0

    :catch_0
    move-exception v0

    const/4 v0, 0x0

    return v0
.end method


# virtual methods
.method public run()V
    .locals 6

    const/4 v0, 0x0

    :goto_0
    const/16 v1, 0x23

    if-ge v0, v1, :cond_1

    add-int/lit8 v0, v0, 0x1

    const/16 v2, 0x2328

    invoke-static {v2}, Lcom/zhuhuan/game/mod/ModProbe;->probe(I)Z

    move-result v2

    sput-boolean v2, Lcom/zhuhuan/game/mod/ModProbe;->gameUp:Z

    const/16 v3, 0x232e

    invoke-static {v3}, Lcom/zhuhuan/game/mod/ModProbe;->probe(I)Z

    move-result v3

    sput-boolean v3, Lcom/zhuhuan/game/mod/ModProbe;->sdkUp:Z

    if-eqz v2, :cond_0

    if-eqz v3, :cond_0

    const-string v4, "[probe] both local servers ready (game :9000 + sdk :9006)"

    invoke-static {v4}, Lcom/zhuhuan/game/mod/ModServerService;->rpt(Ljava/lang/String;)V

    goto :goto_1

    :cond_0
    const-wide/16 v4, 0xc8

    :try_start_0
    invoke-static {v4, v5}, Ljava/lang/Thread;->sleep(J)V
    :try_end_0
    .catch Ljava/lang/InterruptedException; {:try_start_0 .. :try_end_0} :catch_0

    goto :goto_0

    :catch_0
    move-exception v4

    return-void

    :cond_1
    const-string v4, "[probe] phase1 timeout - keep probing in background"

    invoke-static {v4}, Lcom/zhuhuan/game/mod/ModServerService;->rpt(Ljava/lang/String;)V

    :cond_2
    :goto_1
    const-wide/16 v4, 0x1388

    :try_start_1
    invoke-static {v4, v5}, Ljava/lang/Thread;->sleep(J)V
    :try_end_1
    .catch Ljava/lang/InterruptedException; {:try_start_1 .. :try_end_1} :catch_1

    const/16 v2, 0x2328

    invoke-static {v2}, Lcom/zhuhuan/game/mod/ModProbe;->probe(I)Z

    move-result v2

    sget-boolean v4, Lcom/zhuhuan/game/mod/ModProbe;->gameUp:Z

    sput-boolean v2, Lcom/zhuhuan/game/mod/ModProbe;->gameUp:Z

    if-eq v2, v4, :cond_4

    if-eqz v2, :cond_3

    const-string v5, "[probe] game :9000 UP"

    invoke-static {v5}, Lcom/zhuhuan/game/mod/ModServerService;->rpt(Ljava/lang/String;)V

    goto :goto_2

    :cond_3
    const-string v5, "[probe] game :9000 DOWN"

    invoke-static {v5}, Lcom/zhuhuan/game/mod/ModServerService;->rpt(Ljava/lang/String;)V

    :cond_4
    :goto_2
    const/16 v2, 0x232e

    invoke-static {v2}, Lcom/zhuhuan/game/mod/ModProbe;->probe(I)Z

    move-result v2

    sget-boolean v4, Lcom/zhuhuan/game/mod/ModProbe;->sdkUp:Z

    sput-boolean v2, Lcom/zhuhuan/game/mod/ModProbe;->sdkUp:Z

    if-eq v2, v4, :cond_2

    if-eqz v2, :cond_5

    const-string v5, "[probe] sdk :9006 UP"

    invoke-static {v5}, Lcom/zhuhuan/game/mod/ModServerService;->rpt(Ljava/lang/String;)V

    goto :goto_1

    :cond_5
    const-string v5, "[probe] sdk :9006 DOWN"

    invoke-static {v5}, Lcom/zhuhuan/game/mod/ModServerService;->rpt(Ljava/lang/String;)V

    goto :goto_1

    :catch_1
    move-exception v4

    return-void
.end method
