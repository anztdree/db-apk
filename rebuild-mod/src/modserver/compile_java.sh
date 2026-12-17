#!/bin/bash
# compile_java.sh — kelas mesin → classes2.dex (ecj + d8; sandbox tanpa javac)
set -e
DL=/home/z/my-project/scripts/build-dl
AJ=$DL/platform/android-13/android.jar
SRC="$(dirname "$0")/../src/modserver/java/com/zhuhuan/game/mod"
OUT="$DL"
rm -rf "$OUT/classes-out" "$OUT/dex-out"; mkdir -p "$OUT/classes-out" "$OUT/dex-out"
java -jar "$DL/ecj/ecj.jar" -source 1.8 -target 1.8 -nowarn -encoding UTF-8 \
  -cp "$AJ" -d "$OUT/classes-out" "$SRC"/*.java
java -cp "$DL/r8/r8.jar" com.android.tools.r8.D8 --release --min-api 21 \
  --lib "$AJ" --output "$OUT/dex-out" $(find "$OUT/classes-out" -name "*.class")
mv "$OUT/dex-out/classes.dex" "$OUT/dex-out/classes2.dex"
echo OK: "$OUT/dex-out/classes2.dex"
