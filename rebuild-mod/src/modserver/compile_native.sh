#!/bin/bash
# compile_native.sh — libmodserver.so (glue node::Start) untuk 2 ABI via NDK r26d
set -e
DL=/home/z/my-project/scripts/build-dl
BIN=$DL/ndk/android-ndk-r26d/toolchains/llvm/prebuilt/linux-x86_64/bin
RN=$DL/npm-rn/x/package/android
INC=$RN/libnode/include/node
SRC="$(dirname "$0")/../src/modserver/native-lib.cpp"
LIBS="$(dirname "$0")/../src/modserver/libs"
mkdir -p "$LIBS/arm64-v8a" "$LIBS/armeabi-v7a"
"$BIN/aarch64-linux-android21-clang++" -shared -fPIC -O2 -std=c++17 -static-libstdc++ \
  -I "$INC" -llog "$RN/libnode/bin/arm64-v8a/libnode.so" "$SRC" -o "$LIBS/arm64-v8a/libmodserver.so"
"$BIN/armv7a-linux-androideabi21-clang++" -shared -fPIC -O2 -std=c++17 -static-libstdc++ \
  -I "$INC" -llog "$RN/libnode/bin/armeabi-v7a/libnode.so" "$SRC" -o "$LIBS/armeabi-v7a/libmodserver.so"
echo OK: "$LIBS"/*/libmodserver.so
