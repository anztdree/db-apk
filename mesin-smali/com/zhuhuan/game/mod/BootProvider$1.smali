.class Lcom/zhuhuan/game/mod/BootProvider$1;
.super Ljava/lang/Object;
.source "BootProvider.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/zhuhuan/game/mod/BootProvider;->onCreate()Z
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic this$0:Lcom/zhuhuan/game/mod/BootProvider;

.field private final synthetic val$c:Landroid/content/Context;


# direct methods
.method constructor <init>(Lcom/zhuhuan/game/mod/BootProvider;Landroid/content/Context;)V
    .locals 0

    .line 64
    iput-object p1, p0, Lcom/zhuhuan/game/mod/BootProvider$1;->this$0:Lcom/zhuhuan/game/mod/BootProvider;

    iput-object p2, p0, Lcom/zhuhuan/game/mod/BootProvider$1;->val$c:Landroid/content/Context;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .locals 2

    .line 66
    iget-object v0, p0, Lcom/zhuhuan/game/mod/BootProvider$1;->this$0:Lcom/zhuhuan/game/mod/BootProvider;

    iget-object v1, p0, Lcom/zhuhuan/game/mod/BootProvider$1;->val$c:Landroid/content/Context;

    invoke-static {v0, v1}, Lcom/zhuhuan/game/mod/BootProvider;->access$0(Lcom/zhuhuan/game/mod/BootProvider;Landroid/content/Context;)V

    return-void
.end method
