.class public Lcom/zhuhuan/game/mod/ModGateCheck;
.super Ljava/lang/Object;
.source "ModGateCheck.java"


# direct methods
.method public constructor <init>()V
    .locals 0

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method

.method public static isConnected(Landroid/net/ConnectivityManager;)Z
    .locals 2

    :try_start_0
    if-eqz p0, :cond_0

    invoke-virtual {p0}, Landroid/net/ConnectivityManager;->getActiveNetworkInfo()Landroid/net/NetworkInfo;

    move-result-object v0

    if-eqz v0, :cond_0

    invoke-virtual {v0}, Landroid/net/NetworkInfo;->isConnected()Z

    move-result v0

    if-eqz v0, :cond_0

    const-string v0, "[ModGateCheck] OS network connected -> gate OPEN"

    invoke-static {v0}, Lcom/zhuhuan/game/mod/ModServerService;->rpt(Ljava/lang/String;)V

    const/4 v0, 0x1

    return v0

    :cond_0
    sget-boolean v0, Lcom/zhuhuan/game/mod/ModProbe;->sdkUp:Z

    if-eqz v0, :cond_1

    const-string v0, "[ModGateCheck] OS silent (airplane?), local sdk-server :9006 UP -> gate OPEN"

    invoke-static {v0}, Lcom/zhuhuan/game/mod/ModServerService;->rpt(Ljava/lang/String;)V

    const/4 v0, 0x1

    return v0

    :cond_1
    const-string v0, "[ModGateCheck] OS silent + local sdk-server :9006 DOWN -> gate CLOSED"

    invoke-static {v0}, Lcom/zhuhuan/game/mod/ModServerService;->rpt(Ljava/lang/String;)V

    const/4 v0, 0x0

    return v0
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_0

    :catchall_0
    move-exception v0

    sget-boolean v0, Lcom/zhuhuan/game/mod/ModProbe;->sdkUp:Z

    return v0
.end method
