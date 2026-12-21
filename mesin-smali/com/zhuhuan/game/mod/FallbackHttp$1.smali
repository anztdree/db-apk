.class Lcom/zhuhuan/game/mod/FallbackHttp$1;
.super Ljava/lang/Object;
.source "FallbackHttp.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/zhuhuan/game/mod/FallbackHttp;->start(Landroid/content/Context;)V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field private final synthetic val$c:Landroid/content/Context;


# direct methods
.method constructor <init>(Landroid/content/Context;)V
    .locals 0

    .line 166
    iput-object p1, p0, Lcom/zhuhuan/game/mod/FallbackHttp$1;->val$c:Landroid/content/Context;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .locals 1

    .line 168
    iget-object v0, p0, Lcom/zhuhuan/game/mod/FallbackHttp$1;->val$c:Landroid/content/Context;

    invoke-static {v0}, Lcom/zhuhuan/game/mod/FallbackHttp;->access$0(Landroid/content/Context;)V

    return-void
.end method
