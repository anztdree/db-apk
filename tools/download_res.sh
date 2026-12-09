#!/data/data/com.termux/files/usr/bin/bash
# =============================================================
# download_res.sh — DOWNLOADER RESOURCE GAME (bash + curl saja)
# TANPA python, TANPA install apa pun — curl bawaan Termux.
#
# Sumber  : WEB ASLI https://dragonh5cdn.popoh5.com/bs/
# Manifest: default.res.json + default.res-en.json (folder sekarang)
# Path    : PERSIS sesuai url di manifest — folder dibuat otomatis
#           hasil: ./bs/resource/assets/image/...
# Anti korup: download ke <file>.part -> dipindah HANYA kalau utuh
#             (curl exit 0 = transfer lengkap, bukan terpotong)
#             + ukuran > 0 + bukan HTML
# Auto retry: 3x per file (jeda 1 s, 2 s) + curl --retry; 404 tidak
#             di-retry (langsung dicatat missing.txt)
# Resume  : file yang sudah ada di-SKIP — jalankan lagi = lanjut
#
# PAKAI (di folder yang ada default.res.json):
#   bash download_res.sh
# Opsi:
#   --base URL     ganti server (default web asli di atas)
#   --out DIR      folder hasil  (default: ./bs)
#   --workers N    paralel      (default: 8)
#   --limit N      tes kecil N file pertama
#   --force        download ulang walau sudah ada
#   --manifest f1 f2 ...   manifest lain selain default
# Hasil laporan: <out>/progress.log · missing.txt · failed.txt
# =============================================================

BASE="https://dragonh5cdn.popoh5.com/bs/"
OUT="bs"
WORKERS=8
FORCE=0
LIMIT=0
MS=(default.res.json default.res-en.json)
UA="Mozilla/5.0 (Linux; Android 12) DB-ResDownloader"

# ---------------- mode worker (dipanggil otomatis oleh xargs) ----------------
if [ "$1" = "--dl-one" ]; then
    u="$2"                              # url dari manifest (tanpa query)
    dest="$RES_OUT/resource/$u"
    # url absolute http(s) — langka; pakai apa adanya, path simpan setelah host
    if [ "${u#http}" != "$u" ]; then
        req="$u"
        dest="$RES_OUT/resource/${u#*://}"; dest="${dest#*/}"
    else
        req="$RES_BASE"resource/"$u"
    fi

    if [ -s "$dest" ] && [ "$RES_FORCE" = "0" ]; then
        printf 'SKIP %s\n' "$u"; exit 0
    fi
    mkdir -p "${dest%/*}"
    tmp="$dest.part"
    code=""; rc=1
    for i in 1 2 3; do
        code=$(curl -s -f --retry 2 --retry-delay 1 --connect-timeout 15 \
                    --max-time 90 -A "$UA" -o "$tmp" -w '%{http_code}' "$req")
        rc=$?
        [ $rc -eq 0 ] && [ "$code" = "200" ] && break
        [ "$code" = "404" ] && break        # 404 tidak perlu retry
        [ "$code" = "304" ] && break
        sleep "$i"                          # auto retry: jeda 1 s lalu 2 s
    done
    if [ $rc -eq 0 ] && [ "$code" = "200" ] && [ -s "$tmp" ]; then
        if head -c 100 "$tmp" | grep -qiE '<html|<!doctype'; then
            rm -f "$tmp"
            printf 'MISS %s (server kasih HTML, bukan file)\n' "$u"
            printf '%s\n' "$u" >> "$RES_OUT/missing.txt"; exit 0
        fi
        mv -f "$tmp" "$dest"                # utuh -> baru jadi file final
        printf 'OK %s\n' "$u"
    elif [ "$code" = "404" ]; then
        rm -f "$tmp"
        printf 'MISS %s (404 tidak ada di server)\n' "$u"
        printf '%s\n' "$u" >> "$RES_OUT/missing.txt"
    else
        rm -f "$tmp"
        printf 'FAIL %s (curl rc=%s http=%s)\n' "$u" "$rc" "${code:-000}"
        printf '%s\n' "$u" >> "$RES_OUT/failed.txt"
    fi
    exit 0
fi

# ---------------- mode utama ----------------
for m in "${MS[@]}"; do
    [ -f "$m" ] || { echo "manifest tidak ada di folder ini: $m"; \
        echo "cd dulu ke folder yang ada default.res.json-nya."; exit 2; }
done

while [ $# -gt 0 ]; do
    case "$1" in
        --base)    BASE="$2"; shift 2 ;;
        --out)     OUT="$2"; shift 2 ;;
        --workers) WORKERS="$2"; shift 2 ;;
        --limit)   LIMIT="$2"; shift 2 ;;
        --force)   FORCE=1; shift ;;
        --manifest) shift; MS=()
                    while [ $# -gt 0 ] && [ "${1#--}" = "$1" ]; do
                        MS+=("$1"); shift
                    done ;;
        *) echo "argumen tidak dikenal: $1"; exit 2 ;;
    esac
done
BASE="${BASE%/}/"

mkdir -p "$OUT"
LIST="$OUT/.urls.txt"
for m in "${MS[@]}"; do
    grep -oE '"url"[[:space:]]*:[[:space:]]*"[^"]+"' "$m"
done | sed -E 's/.*"url"[[:space:]]*:[[:space:]]*"//; s/"$//' \
     | sed 's/?.*//' | sort -u > "$LIST"
[ "$LIMIT" -gt 0 ] && head -n "$LIMIT" "$LIST" > "$LIST.tmp" && mv "$LIST.tmp" "$LIST"

TOTAL=$(wc -l < "$LIST")
[ "$TOTAL" -eq 0 ] && { echo "TIDAK ADA url di manifest — manifest salah?"; exit 2; }

echo "base      : $BASE"
echo "manifest  : ${MS[*]}"
echo "target    : $TOTAL file"
echo "paralel   : $WORKERS worker"
echo "hasil     : $OUT/resource/"
echo "resume    : $( [ "$FORCE" = 1 ] && echo TIDAK --force || echo YA — yang sudah ada di-SKIP )"
echo "-------------------------------------------"

rm -f "$OUT/missing.txt" "$OUT/failed.txt" "$OUT/progress.log"
export RES_BASE="$BASE" RES_OUT="$OUT" RES_FORCE="$FORCE"
SCRIPT="$BASH_SOURCE"

trap 'echo; echo "DIHENTIKAN — jalankan perintah yang sama lagi untuk lanjut (resume otomatis)." ; exit 130' INT

xargs -r -P "$WORKERS" -n 1 bash "$SCRIPT" --dl-one < "$LIST" | tee "$OUT/progress.log"

OKN=$(grep -c '^OK '   "$OUT/progress.log" 2>/dev/null)
SKN=$(grep -c '^SKIP ' "$OUT/progress.log" 2>/dev/null)
MSN=$(grep -c '^MISS ' "$OUT/progress.log" 2>/dev/null)
FAN=$(grep -c '^FAIL ' "$OUT/progress.log" 2>/dev/null)
: "${OKN:=0}" "${SKN:=0}" "${MSN:=0}" "${FAN:=0}"

echo "==========================================="
echo "SELESAI  OK $OKN · SKIP $SKN · MISS $MSN · FAIL $FAN   (target $TOTAL)"
echo "hasil    : $OUT/resource/"
echo "404      : $OUT/missing.txt"
echo "gagal    : $OUT/failed.txt  (ada isi? jalankan perintah yang sama lagi = resume)"
echo "==========================================="
[ "$MSN" -eq 0 ] && [ "$FAN" -eq 0 ]
