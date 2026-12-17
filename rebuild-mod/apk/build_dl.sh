#!/bin/bash
# Unduh alat build APK mod — setiap arsip di folder sendiri (untrusted, tidak dieksekusi dari dalamnya)
set -e
DL=/home/z/my-project/scripts/build-dl
mkdir -p $DL/{nodejs-mobile,apktool,signer,r8,ecj,platform,npm-rn,npm-deps}
cd $DL

echo "[1/7] nodejs-mobile v0.3.3 android"
curl -sL -o nodejs-mobile/nodejs-mobile-v0.3.3-android.zip \
  https://github.com/JaneaSystems/nodejs-mobile/releases/download/nodejs-mobile-v0.3.3/nodejs-mobile-v0.3.3-android.zip

echo "[2/7] apktool 3.0.3"
curl -sL -o apktool/apktool_3.0.3.jar \
  https://github.com/iBotPeaches/Apktool/releases/download/v3.0.3/apktool_3.0.3.jar

echo "[3/7] uber-apk-signer 1.3.0"
curl -sL -o signer/uber-apk-signer-1.3.0.jar \
  https://github.com/patrickfav/uber-apk-signer/releases/download/v1.3.0/uber-apk-signer-1.3.0.jar

echo "[4/7] r8 (d8) 9.6.3"
curl -sL -o r8/r8.jar \
  https://dl.google.com/android/maven2/com/android/tools/r8/9.6.3/r8-9.6.3.jar

echo "[5/7] ecj 3.33.0"
curl -sL -o ecj/ecj.jar \
  https://repo1.maven.org/maven2/org/eclipse/jdt/ecj/3.33.0/ecj-3.33.0.jar

echo "[6/7] android platform 33 (android.jar)"
curl -sL -o platform/platform-33.zip \
  https://dl.google.com/android/repository/platform-33_r03.zip

echo "[7/7] npm: nodejs-mobile-react-native + deps server"
cd npm-rn && npm pack nodejs-mobile-react-native --silent > pkg.txt 2>&1 || true
cd ../npm-deps && npm pack socket.io@2.5.1 lz-string --silent > pkg.txt 2>&1 || true

echo "== selesai: cek ukuran =="
ls -la $DL/*/ | grep -v '^d' | grep -v total || true
