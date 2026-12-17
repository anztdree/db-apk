// libmodserver.so — JNI glue minimal untuk menjalankan Node (node::Start)
// Diturunkan dari native-lib.cpp nodejs-mobile-react-native 18.20.4 (janeasystems),
// rn-bridge dipangkas (mod tidak memakai bridge RN). MESIN: tanpa logika (R3).
// Catatan: thread redirect hanya MEMBUANG isi stdout/stderr node — log utama
// ditulis otak langsung ke server/debug/log/*.log (panel :4000). liblog bionic
// tidak tersedia di toolchain cross zig — sengaja tanpa logcat.
#include <jni.h>
#include <string>
#include <vector>
#include <cstdlib>
#include <pthread.h>
#include <unistd.h>

#include "node.h"

static int pipe_stdout[2];
static int pipe_stderr[2];

// thread pembuang output node (mencegah pipe penuh/blokir)
static void *thread_stderr_func(void*) {
    ssize_t n; char buf[2048];
    while((n = read(pipe_stderr[0], buf, sizeof buf - 1)) > 0) { }
    return 0;
}
static void *thread_stdout_func(void*) {
    ssize_t n; char buf[2048];
    while((n = read(pipe_stdout[0], buf, sizeof buf - 1)) > 0) { }
    return 0;
}
static void start_redirecting() {
    setvbuf(stdout, 0, _IONBF, 0);
    setvbuf(stderr, 0, _IONBF, 0);
    if(pipe(pipe_stdout) != 0) return;
    if(pipe(pipe_stderr) != 0) return;
    pthread_t t1, t2;
    pthread_create(&t1, 0, thread_stdout_func, 0);
    pthread_create(&t2, 0, thread_stderr_func, 0);
    dup2(pipe_stdout[1], 1);
    dup2(pipe_stderr[1], 2);
    close(pipe_stdout[1]);
    close(pipe_stderr[1]);
}

extern "C"
JNIEXPORT jint JNICALL
Java_com_zhuhuan_game_mod_NodeGlue_startNodeWithArguments(
        JNIEnv *env, jobject /*thiz*/, jobjectArray args, jboolean redirect) {
    int argc = env->GetArrayLength(args);
    std::vector<char*> argv;
    for(int i = 0; i < argc; i++) {
        jstring js = (jstring)env->GetObjectArrayElement(args, i);
        const char *c = env->GetStringUTFChars(js, 0);
        argv.push_back(strdup(c));
        env->ReleaseStringUTFChars(js, c);
        env->DeleteLocalRef(js);
    }
    if(redirect) start_redirecting();
    return node::Start(argc, argv.data());
}
