#!/data/data/com.termux/files/usr/bin/bash
# =============================================================
# download_res.sh — DOWNLOADER RESOURCE GAME (bash + curl saja)
# TANPA python, TANPA install apa pun — curl bawaan Termux.
#
# Sumber  : WEB ASLI https://dragonh5cdn.popoh5.com/bs/
# Manifest: default.res.json + default.res-en.json (folder sekarang)
# Path    : PERSIS sesuai url di manifest — folder dibuat otomatis
#           hasil: ./bs/resource/assets/image/...
#
# ATURAN RE-RUN (resume, BUKAN download ulang):
#   - file belum ada            -> download
#   - file ada & ukuran = server -> SKIP (TIDAK disentuh, TIDAK di-overwrite)
#   - file ada tapi KORUP       -> REPAIR (download ulang file itu SAJA)
#     korup = 0 byte / isi halaman HTML / ukuran != ukuran di server
#     (ukuran dicek tanpa download: Content-Length dari server)
#   - jadi re-run = meneruskan + memperbaiki yang rusak saja.
#
# WAJIB SEMPURNA: script otomatis menjalankan pass tambahan (maks 4)
# selama masih ada yang MISS/FAIL — semua file di default.res.json +
# default.res-en.json wajib terdownload sempurna. Anti korup saat
# download: ke <file>.part dulu, jadi file final HANYA kalau transfer
# utuh (curl exit 0) + ukuran > 0 + bukan HTML.
#
# Auto retry: 3x per file (jeda 1 s, 2 s) + curl --retry; 404 tidak
# di-retry (dicatat missing.txt — file memang tidak ada di server).
#
# PAKAI (di folder yang ada default.res.json):
#   bash download_res.sh
# Opsi:
#   --base URL     ganti server (default web asli di atas)
#   --out DIR      folder hasil  (default: ./bs)
#   --workers N    paralel      (default: 8)
#   --limit N      tes kecil N file pertama
#   --force        HATI-HATI: download ulang SEMUA (menimpa semua)
#   --manifest f1 f2 ...   manifest lain selain default
# Laporan: <out>/progress.log · missing.txt · failed.txt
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
    was="OK"                            # berubah jadi REPAIR kalau korup ketemu

    # ---- ukuran file ini menurut server (TANPA download) ----
    srv_len() {
        local l
        l=$(curl -sI --retry 1 --connect-timeout 15 --max-time 30 -A "$UA" "$req" \
            | tr -d '\r' | grep -i '^content-length:' | tail -n 1 | tr -dc '0-9')
        if [ -z "$l" ]; then            # beberapa server tak kasih length di HEAD
            l=$(curl -s -r 0-0 -D - -o /dev/null --retry 1 --connect-timeout 15 \
                     --max-time 30 -A "$UA" "$req" | tr -d '\r' \
                     | grep -i '^content-range:' | sed 's|.*/||' | tr -dc '0-9')
        fi
        printf '%s' "$l"
    }

    if [ "$RES_FORCE" = "0" ] && [ -e "$dest" ]; then
        if [ -s "$dest" ] && ! head -c 100 "$dest" | grep -qiE '<html|<!doctype'; then
            local_len=$(wc -c < "$dest" | tr -dc '0-9')
            srv="$(srv_len)"
            if [ -z "$srv" ]; then      # jaringan mati saat verifikasi — bukan korup
                printf 'FAIL %s (verifikasi: server tidak jawab)\n' "$u"
                printf '%s\n' "$u" >> "$RES_OUT/failed.txt"; exit 0
            fi
            if [ "$srv" = "$local_len" ]; then
                printf 'SKIP %s (%s B — utuh, tidak disentuh)\n' "$u" "$local_len"
                exit 0                  # BUKAN download ulang — dilewati saja
            fi
            was="REPAIR"                # ukuran beda = korup
        else
            was="REPAIR"                # 0 byte atau isi HTML = korup
        fi
    fi

    mkdir -p "${dest%/*}"
    tmp="$dest.part"
    code=""; rc=1
    for i in 1 2 3; do                  # auto retry 3x
        code=$(curl -s -f --retry 2 --retry-delay 1 --connect-timeout 15 \
                    --max-time 90 -A "$UA" -o "$tmp" -w '%{http_code}' "$req")
        rc=$?
        [ $rc -eq 0 ] && [ "$code" = "200" ] && break
        [ "$code" = "404" ] && break    # 404 tidak perlu retry
        sleep "$i"                      # jeda 1 s lalu 2 s
    done
    if [ $rc -eq 0 ] && [ "$code" = "200" ] && [ -s "$tmp" ]; then
        if head -c 100 "$tmp" | grep -qiE '<html|<!doctype'; then
            rm -f "$tmp"
            printf 'MISS %s (server kasih HTML, bukan file)\n' "$u"
            printf '%s\n' "$u" >> "$RES_OUT/missing.txt"; exit 0
        fi
        mv -f "$tmp" "$dest"            # utuh -> baru jadi file final
        if [ "$was" = "REPAIR" ]; then
            printf 'REPAIR %s (%s B — diperbaiki sempurna)\n' "$u" \
                "$(wc -c < "$dest" | tr -dc '0-9')"
        else
            printf 'OK %s (%s B)\n' "$u" "$(wc -c < "$dest" | tr -dc '0-9')"
        fi
    elif [ "$code" = "404" ]; then
        rm -f "$tmp"
        printf 'MISS %s (404 tidak ada di server)\n' "$u"
        printf '%s\n' "$u" >> "$RES_OUT/missing.txt"
    else
        rm -f "$tmp"                    # .part dibuang — final TIDAK pernah korup
        printf 'FAIL %s (curl rc=%s http=%s — di-pass berikutnya dicoba lagi)\n' \
            "$u" "$rc" "${code:-000}"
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
if [ "$FORCE" = 1 ]; then
    echo "mode      : --force (HATI-HATI — semua file di-download ulang)"
else
    echo "mode      : resume — cek dulu yang belum ada & yang korup, sisanya SKIP"
fi
echo "-------------------------------------------"

export RES_BASE="$BASE" RES_OUT="$OUT" RES_FORCE="$FORCE"
SCRIPT="$BASH_SOURCE"

trap 'echo; echo "DIHENTIKAN — jalankan perintah yang sama lagi untuk lanjut (resume otomatis)."; exit 130' INT

PASSMAX=4
p=1
while [ $p -le $PASSMAX ]; do
    [ $p -gt 1 ] && echo "--- pass $p : melanjutkan yang belum masuk / memperbaiki yang korup ---"
    xargs -r -P "$WORKERS" -n 1 bash "$SCRIPT" --dl-one < "$LIST" | tee "$OUT/progress.log"

    OKN=$(grep -c '^OK '     "$OUT/progress.log" 2>/dev/null)
    RPN=$(grep -c '^REPAIR ' "$OUT/progress.log" 2>/dev/null)
    SKN=$(grep -c '^SKIP '   "$OUT/progress.log" 2>/dev/null)
    MSN=$(grep -c '^MISS '   "$OUT/progress.log" 2>/dev/null)
    FAN=$(grep -c '^FAIL '   "$OUT/progress.log" 2>/dev/null)
    : "${OKN:=0}" "${RPN:=0}" "${SKN:=0}" "${MSN:=0}" "${FAN:=0}"

    [ $((MSN + FAN)) -eq 0 ] && break
    if [ $p -lt $PASSMAX ]; then
        echo "--- miss $MSN · fail $FAN — dicoba lagi otomatis (pass $((p+1)) dari $PASSMAX) ---"
        sleep 2
    fi
    p=$((p + 1))
done

echo "==========================================="
echo "SELESAI  OK $OKN · REPAIR $RPN · SKIP $SKN · MISS $MSN · FAIL $FAN   (target $TOTAL)"
echo "  OK    = terdownload baru · REPAIR = korup dibetulkan · SKIP = sudah utuh, tidak disentuh"
echo "  MISS  = tidak ada di server (404) · FAIL = jaringan (pass berikutnya sudah dicoba lagi)"
echo "hasil    : $OUT/resource/"
echo "404      : $OUT/missing.txt"
echo "gagal    : $OUT/failed.txt  (jalankan perintah yang sama lagi = resume)"
if [ "$MSN" -eq 0 ] && [ "$FAN" -eq 0 ]; then
    echo ">>> SEMUA file di manifest TERDOWNLOAD SEMPURNA (OK+REPAIR+SKIP = $((OKN + RPN + SKN)) / $TOTAL)"
else
    echo ">>> BELUM SEMPURNA — $((MSN + FAN)) file belum masuk. Jalankan lagi perintah yang sama (resume)."
fi
echo "==========================================="
[ "$MSN" -eq 0 ] && [ "$FAN" -eq 0 ]
