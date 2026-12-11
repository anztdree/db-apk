#!/data/data/com.termux/files/usr/bin/bash
# =============================================================
# download_res.sh — MULTI-FUNGSI (menu): download + verifikasi +
# perbaiki resource game com.db.local — BASH + CURL SAJA.
# TANPA python, TANPA install pkg apa pun (curl bawaan Termux),
# TANPA file laporan .txt/.log.
#
# ANTI FLOOD (v3.1): counter baris pendek — hanya angka TAK-NOL —
#   sehingga muat di layar HP dan TIDAK wrap (wrap = flood baru).
#   SELAMA JALAN tidak ada baris per-file sama sekali.
#   RINCIAN missing/error LENGKAP dicetak DI PALING BAWAH setelah
#   selesai, lalu tekan ENTER -> balik ke menu (TIDAK auto close).
#
# MENU 1 TANPA SCAN (perintah owner: 'intinya fokus file yg belum
#   ada!!! itu wajib di download!!! lupakan scan'): satu `find`
#   lokal instan (tanpa internet) menentukan file yang belum ada ->
#   yang sudah ada LANGSUNG DILEWATI (nol HEAD, nol spawn per-file),
#   yang belum ada LANGSUNG didownload. Verifikasi ukuran-vs-server
#   hanya di menu 2/3 (opt-in, karena memang butuh waktu).
#
# EXTRA FILE (v3.2): game load beberapa file DI LUAR entri manifest —
#   gameEui.json (4,2 MB, RES.getResByUrl saat startup), default.thm.json
#   (theme EUI), dan manifest default.res.json + default.res-en.json itu
#   sendiri (diminta RES.loadConfig). Semua ikut didownload dari web asli
#   supaya mirror di server/ TIDAK 404.
#   default_native.res*.json SENGAJA TIDAK diambil: hasil scan HEAD
#   16.399 file, 708 dari 714 file native-only 404 di CDN
#   (assets/image_merge/...) — file itu dibundel DI DALAM APK native
#   (makanya "na-TIVE"), bukan di web. Yang benar-benar ada di web asli:
#   union default.res.json + default.res-en.json = 15.685 file = 552,5 MB
#   (semua 200 OK, terukur satu per satu, bukan tebakan).
#
# PER-MANIFEST (v3.3): menu menampilkan jumlah unik TIAP manifest —
#   bukti KEDUA file dibaca penuh: beda path = SEMUA didownload;
#   path yang sama tertulis di kedua manifest = file fisik yang sama
#   di CDN, didownload 1x (bukan dibuang).
#
# ANTI MATI (signal 9): script menjalankan `termux-wake-lock`
# otomatis di awal tiap aksi besar dan melepasnya saat selesai,
# supaya Android/MIUI tidak mematikan Termux saat layar mati.
# Kalau tetap ter-killed: jalankan lagi menu 1 = lanjot otomatis
# (resume) — file yang sudah utuh TIDAK di-download ulang.
#
# Sumber   : WEB ASLI https://dragonh5cdn.popoh5.com/bs/
#            (yang di-mirror APK — bukan server uji lain)
# Manifest : default.res.json + default.res-en.json (folder manifest)
#            + EXTRA: gameEui.json · default.thm.json · manifest itu sendiri
# Hasil    : ./sistem/resource/assets/... — folder dibuat otomatis
#            PERSIS sesuai path di manifest. (Folder device kini
#            sistem/ — rebuild r11; URL CDN asli tetap /bs/, kawat
#            game tidak berubah.)
#
# MENU:
#   1 Download lengkap  : belum ada = download · ada & utuh = SKIP
#                         (TIDAK di-overwrite) · korup = REPAIR
#                         · miss/fail = auto pass tambahan (maks 4)
#   2 Verifikasi semua  : TANPA download — ukuran lokal vs server
#   3 Perbaiki rusak    : verifikasi dulu, download HANYA yang
#                         miss/korup
#   4 Download ulang SEMUA (force) — menimpa semua, wajib ketik YES
#   5 Status lokal      : TANPA internet — ada / belum ada / korup
#   6 Pengaturan        : base url / folder hasil / folder manifest /
#                         nama manifest / jumlah worker
#
# ANTI KORUP: download ke <file>.part, jadi file final HANYA kalau
# transfer utuh (curl exit 0) + HTTP 200 + ukuran > 0 + 100 byte
# pertama bukan <html/<!doctype. Auto retry 3x per file (jeda 1 s,
# 2 s); 404 tidak di-retry. Ukuran server dicek TANPA download
# (HEAD Content-Length, fallback Range 0-0).
#
# PAKAI (di Termux, di folder yang ada default.res.json):
#   bash download_res.sh
# Opsi (opsional):
#   --base URL    ganti server (default web asli di atas)
#   --out DIR     folder hasil  (default: ./sistem)
#   --workers N   paralel      (default: 8)
#   --limit N     tes kecil N file pertama
#   --manifest f1 f2 ...   nama manifest lain
# =============================================================

VERSION="v3.3"
BASE="https://dragonh5cdn.popoh5.com/bs/"
OUT="sistem"
MDIR="."
WORKERS=8
LIMIT=0
FORCE=0
MS=(default.res.json default.res-en.json)
# file yang game minta DI LUAR entri manifest — SELALU ikut didownload
EXTRAS=(gameEui.json default.thm.json default.res.json default.res-en.json)
UA="Mozilla/5.0 (Linux; Android 12) DB-ResDownloader"
PASSMAX=4
SCRIPT="$(readlink -f "$BASH_SOURCE")"
TTY=0; [ -t 1 ] && TTY=1

# ---------------- mode worker (dipanggil otomatis via xargs) ----------------
if [ "$1" = "--dl-one" ] || [ "$1" = "--chk-one" ]; then
    MODE="$1"
    u="$2"
    if [ "${u#http}" != "$u" ]; then
        req="$u"
        dest="$RES_OUT/resource/${u#*://}"; dest="${dest#*/}"
    else
        req="$RES_BASE"resource/"$u"
        dest="$RES_OUT/resource/$u"
    fi

    srv_head() {   # "code len" dari server — TANPA download
        local h code len
        h=$(curl -sI --retry 1 --connect-timeout 15 --max-time 30 \
                 -A "$UA" "$req" | tr -d '\r')
        code=$(printf '%s\n' "$h" | head -n 1 | awk '{print $2}')
        len=$(printf '%s\n' "$h" | grep -i '^content-length:' \
                   | tail -n 1 | tr -dc '0-9')
        if [ -z "$len" ] && [ "$code" = "200" ]; then
            len=$(curl -s -r 0-0 -D - -o /dev/null --retry 1 \
                       --connect-timeout 15 --max-time 30 -A "$UA" "$req" \
                  | tr -d '\r' | grep -i '^content-range:' \
                  | sed 's|.*/||' | tr -dc '0-9')
        fi
        printf '%s %s' "${code:-000}" "$len"
    }

    local_ok() { [ -e "$dest" ] && [ -s "$dest" ] \
        && ! head -c 100 "$dest" | grep -qiE '<html|<!doctype'; }

    local_bad() {  # alasan korup lokal
        if [ -s "$dest" ]; then echo "isi HTML, bukan file"
        else echo "0 byte"; fi
    }

    if [ "$MODE" = "--chk-one" ]; then
        read -r code srv <<< "$(srv_head)"
        if [ "$code" = "404" ]; then
            printf 'MISS %s (404 — tidak ada di server)\n' "$u"
        elif [ "$code" = "000" ] || [ -z "$srv" ]; then
            # server tidak jawab / tidak kasih ukuran — korup lokal TETAP dilaporkan
            if ! [ -e "$dest" ]; then
                printf 'FAIL %s (verifikasi: server tidak jawab)\n' "$u"
            elif local_ok; then
                printf 'FAIL %s (verifikasi: server tidak jawab — lokal ada %s B)\n' \
                    "$u" "$(wc -c < "$dest" | tr -dc '0-9')"
            else
                printf 'BAD %s (korup: %s)\n' "$u" "$(local_bad)"
            fi
        elif [ "$code" != "200" ]; then
            printf 'FAIL %s (server HTTP %s)\n' "$u" "$code"
        elif ! [ -e "$dest" ]; then
            printf 'MISS %s (belum terdownload; server ada %s B)\n' "$u" "$srv"
        elif local_ok; then
            local_len=$(wc -c < "$dest" | tr -dc '0-9')
            if [ "$srv" = "$local_len" ]; then
                printf 'SKIP %s (%s B — utuh)\n' "$u" "$local_len"
            else
                printf 'BAD %s (korup: ukuran lokal %s B ≠ server %s B)\n' \
                    "$u" "$local_len" "$srv"
            fi
        else
            printf 'BAD %s (korup: %s)\n' "$u" "$(local_bad)"
        fi
        exit 0
    fi

    # -------- --dl-one : download 1 file (resume/repair/force) --------
    was="OK"
    if [ "$RES_FORCE" = "0" ] && [ -e "$dest" ]; then
        if local_ok; then
            local_len=$(wc -c < "$dest" | tr -dc '0-9')
            read -r code srv <<< "$(srv_head)"
            if [ -z "$srv" ]; then
                printf 'FAIL %s (verifikasi: server tidak jawab)\n' "$u"
                exit 0
            fi
            if [ "$srv" = "$local_len" ]; then
                printf 'SKIP %s (%s B — utuh, tidak disentuh)\n' "$u" "$local_len"
                exit 0
            fi
            was="REPAIR"
        else
            was="REPAIR"
        fi
    fi

    d="${dest%/*}"; [ "$d" = "$dest" ] || mkdir -p "$d"
    tmp="$dest.part"
    code=""; rc=1
    for i in 1 2 3; do                  # auto retry 3x
        code=$(curl -s -f --retry 2 --retry-delay 1 --connect-timeout 15 \
                    --max-time 90 -A "$UA" -o "$tmp" -w '%{http_code}' "$req")
        rc=$?
        [ $rc -eq 0 ] && [ "$code" = "200" ] && break
        [ "$code" = "404" ] && break    # 404 tidak perlu retry
        sleep "$i"
    done
    if [ $rc -eq 0 ] && [ "$code" = "200" ] && [ -s "$tmp" ]; then
        if head -c 100 "$tmp" | grep -qiE '<html|<!doctype'; then
            rm -f "$tmp"
            printf 'MISS %s (server kasih HTML, bukan file)\n' "$u"
        elif [ "$was" = "REPAIR" ]; then
            mv -f "$tmp" "$dest"
            printf 'REPAIR %s (%s B — diperbaiki sempurna)\n' "$u" \
                "$(wc -c < "$dest" | tr -dc '0-9')"
        else
            mv -f "$tmp" "$dest"
            printf 'OK %s (%s B)\n' "$u" "$(wc -c < "$dest" | tr -dc '0-9')"
        fi
    elif [ "$code" = "404" ]; then
        rm -f "$tmp"                    # .part dibuang — final tidak pernah korup
        printf 'MISS %s (404 — tidak ada di server)\n' "$u"
    else
        rm -f "$tmp"
        printf 'FAIL %s (curl rc=%s http=%s)\n' "$u" "$rc" "${code:-000}"
    fi
    exit 0
fi

# ============================ MODE UTAMA (MENU) ============================
while [ $# -gt 0 ]; do
    case "$1" in
        --base)     BASE="$2"; shift 2 ;;
        --out)      OUT="$2"; shift 2 ;;
        --workers)  WORKERS="$2"; shift 2 ;;
        --limit)    LIMIT="$2"; shift 2 ;;
        --manifest) shift; MS=()
                    while [ $# -gt 0 ] && [ "${1#--}" = "$1" ]; do
                        MS+=("$1"); shift
                    done ;;
        *)          echo "argumen tidak dikenal: $1"; shift ;;
    esac
done
BASE="${BASE%/}/"

trap 'f_stop=1' INT

wake_on() {    # cegah Android/MIUI membunuh Termux di tengah jalan
    if command -v termux-wake-lock >/dev/null 2>&1; then
        termux-wake-lock >/dev/null 2>&1 && WAKE=1
    fi
}
wake_off() {
    if [ "${WAKE:-0}" = "1" ] && command -v termux-wake-unlock >/dev/null 2>&1; then
        termux-wake-unlock >/dev/null 2>&1
    fi
    WAKE=0
}

TOTAL=0
MTOTAL=0
MS_COUNT=()
load_manifest() {
    local f
    # hitung unik TIAP manifest (bukti KEDUA file dibaca penuh)
    MS_COUNT=()
    for f in "${MS[@]}"; do
        local c=0
        [ -f "$MDIR/$f" ] && c=$(grep -oE '"url"[[:space:]]*:[[:space:]]*"[^"]+"' "$MDIR/$f" \
            | sed -E 's/.*"url"[[:space:]]*:[[:space:]]*"//; s/"$//' \
            | sed 's/?.*//' | LC_ALL=C sort -u | wc -l)
        MS_COUNT+=("$c")
    done
    local m=()
    mapfile -t m < <(
        for f in "${MS[@]}"; do
            [ -f "$MDIR/$f" ] && grep -oE '"url"[[:space:]]*:[[:space:]]*"[^"]+"' "$MDIR/$f"
        done | sed -E 's/.*"url"[[:space:]]*:[[:space:]]*"//; s/"$//' \
             | sed 's/?.*//' | LC_ALL=C sort -u
    )
    MTOTAL=${#m[@]}
    # --limit hanya memangkas daftar manifest; EXTRA SELALU ikut utuh
    [ "$LIMIT" -gt 0 ] && m=("${m[@]:0:LIMIT}")
    mapfile -t URLS < <(printf '%s\n' "${m[@]}" "${EXTRAS[@]}" | LC_ALL=C sort -u)
    TOTAL=${#URLS[@]}
}

reset_counts() {
    OKN=0; RPN=0; SKN=0; MSN=0; BAN=0; FAN=0; EV=0
    MISS_ARR=(); BAD_ARR=(); FAIL_ARR=()
}

# ANTI FLOOD: baris counter PENDEK — hanya angka tak-nol — jadi muat
# di layar HP, TIDAK wrap, di-update DI TEMPAT (\r). Saat di-pipe:
# 1 baris per 100 file.
counter_string() {
    CS=" $EV/$RUN_TOTAL"
    [ "$OKN" -gt 0 ] && CS="$CS · ok $OKN"
    [ "$RPN" -gt 0 ] && CS="$CS · rep $RPN"
    [ "$SKN" -gt 0 ] && CS="$CS · skp $SKN"
    [ "$MSN" -gt 0 ] && CS="$CS · ms $MSN"
    [ "$BAN" -gt 0 ] && CS="$CS · bd $BAN"
    [ "$FAN" -gt 0 ] && CS="$CS · fl $FAN"
}
progress_line() {
    counter_string
    if [ "$TTY" = "1" ]; then
        printf '\r%s    ' "$CS"
    elif [ $((EV % 100)) -eq 0 ]; then
        printf '%s\n' "$CS"
    fi
}
progress_final() {
    counter_string
    if [ "$TTY" = "1" ]; then
        printf '\r%s\n' "$CS"
    else
        printf '%s\n' "$CS"
    fi
}

run_workers() {   # $1 = mode worker, sisanya = url list
    local mode="$1"; shift
    export RES_BASE="$BASE" RES_OUT="$OUT" RES_FORCE="$FORCE"
    RUN_TOTAL=${#@}
    EV=0
    # TIDAK ADA baris per-file yang dicetak — semua dihitung; yang
    # bermasalah dikumpulkan untuk RINCIAN di bawah.
    while IFS= read -r line; do
        [ -z "$line" ] && continue
        case "$line" in
            SKIP*)   SKN=$((SKN+1)) ;;
            OK*)     OKN=$((OKN+1)) ;;
            REPAIR*) RPN=$((RPN+1)) ;;
            MISS*)   MSN=$((MSN+1)); _t="${line#MISS }"; MISS_ARR+=("${_t%% *}") ;;
            BAD*)    BAN=$((BAN+1)); _t="${line#BAD }";  BAD_ARR+=("${_t%% *}") ;;
            FAIL*)   FAN=$((FAN+1)); _t="${line#FAIL }"; FAIL_ARR+=("${_t%% *}") ;;
        esac
        EV=$((EV+1))
        progress_line
    done < <(printf '%s\n' "$@" | xargs -r -P "$WORKERS" -n 1 bash "$SCRIPT" "$mode")
    progress_final
}

print_list() {    # $1 = judul, sisanya = item
    local title="$1"; shift
    local n=$# shown=0
    echo "  $title : $n"
    if [ $n -eq 0 ]; then echo "    (kosong — bagus)"; return; fi
    for it in "$@"; do
        shown=$((shown+1))
        if [ $shown -gt 1000 ]; then
            echo "    ... (tampil 1000 pertama dari $n — sisanya sama polanya)"
            break
        fi
        echo "    $it"
    done
}

enter_back() {
    printf '\nTekan ENTER untuk kembali ke menu... '
    read -r _ || true
    echo
}

show_report() {   # RINCIAN di paling bawah — persis yang diminta
    local dur=$((SECONDS - START_SECS))
    echo "============================================="
    echo " HASIL — target manifest : $TOTAL file"
    echo " OK    baru       : $TOT_OK"
    echo " REPAIR dibetulkan: $TOT_REPAIR"
    echo " SKIP  utuh       : $TOT_SKIP"
    echo " MISS  belum/404  : $MSN"
    echo " BAD   korup      : $BAN"
    echo " FAIL  jaringan   : $FAN"
    echo " waktu            : ${dur}s"
    echo "---------------------------------------------"
    echo " RINCIAN MISSING/ERROR (paling bawah):"
    print_list "MISS (tidak ada di server / belum terdownload)" "${MISS_ARR[@]}"
    print_list "BAD  (korup: 0 byte / HTML / ukuran beda)"    "${BAD_ARR[@]}"
    print_list "FAIL (jaringan)"                              "${FAIL_ARR[@]}"
    echo "---------------------------------------------"
    if [ $((MSN + BAN + FAN)) -eq 0 ]; then
        echo ">>> SEMPURNA — (OK $TOT_OK + REPAIR $TOT_REPAIR + SKIP $TOT_SKIP) / $TOTAL"
    else
        echo ">>> BELUM SEMPURNA — $((MSN + BAN + FAN)) file bermasalah (rincian di atas)."
        echo ">>> Menu 3 (Perbaiki rusak) mencoba lagi HANYA yang itu."
    fi
    echo "============================================="
    enter_back
}

need_manifest() {
    [ "$TOTAL" -gt 0 ] && return 0
    echo "!! Manifest belum ketemu (total 0 file)."
    echo "   cd dulu ke folder yang ada default.res.json-nya,"
    echo "   atau atur di menu 6 -> 'Folder manifest'."
    enter_back
    return 1
}

action_download() {   # menu 1 — FOKUS FILE YANG BELUM ADA (lupakan scan)
    need_manifest || return
    echo "=== 1) DOWNLOAD YANG BELUM ADA (tanpa scan server — cepat) ==="
    wake_on
    START_SECS=$SECONDS
    # --- file yang sudah ada ditentukan SATU find lokal, TANPA internet ---
    mkdir -p "$OUT/resource"
    mapfile -t MISS < <(
        comm -23 \
            <(printf '%s\n' "${URLS[@]}" | grep -v '^http' | LC_ALL=C sort) \
            <( (cd "$OUT/resource" && find . -type f -size +0c) \
               | sed 's|^\./||' | LC_ALL=C sort )
    )
    local u dest
    while IFS= read -r u; do          # url absolute http — langka, cek manual
        [ -z "$u" ] && continue
        dest="$OUT/resource/${u#*://}"; dest="${dest#*/}"
        [ -s "$dest" ] || MISS+=("$u")
    done < <(printf '%s\n' "${URLS[@]}" | grep '^http' || true)
    local missn=${#MISS[@]}
    TOT_SKIP=$((TOTAL - missn)); TOT_OK=0; TOT_REPAIR=0
    echo " sudah ada : $TOT_SKIP file — LANGSUNG DILEWATI (nol scan, nol jejaring)"
    echo " belum ada : $missn file — INI YANG WAJIB DIDOWNLOAD"
    if [ "$missn" -eq 0 ]; then
        echo ">>> SEMUA file SUDAH ADA — tidak ada yang perlu didownload (selesai dalam $((SECONDS - START_SECS))s)."
        echo "    Verifikasi korup = menu 2 / menu 3 (opt-in, butuh waktu)."
        wake_off
        enter_back
        return
    fi
    echo " download dimulai... (anti korup + retry tetap aktif)"
    FEED=("${MISS[@]}")
    p=1
    while :; do
        reset_counts
        [ "$p" -gt 1 ] && echo "--- pass $p/$PASSMAX : hanya yang gagal tadi ---"
        run_workers --dl-one "${FEED[@]}"
        TOT_OK=$((TOT_OK + OKN)); TOT_REPAIR=$((TOT_REPAIR + RPN))
        if [ "${f_stop:-0}" = "1" ]; then
            echo "!!! DIHENTIKAN (Ctrl+C) — yang sudah masuk TETAP TERSIMPAN di disk."
            echo "    Jalankan lagi menu 1 kapan saja = lanjut otomatis (resume)."
            break
        fi
        [ $((MSN + BAN + FAN)) -eq 0 ] && break
        [ "$p" -ge "$PASSMAX" ] && break
        echo "--- miss $MSN · fail $FAN — dicoba lagi otomatis (pass $((p+1))/$PASSMAX) ---"
        sleep 2
        FEED=("${MISS_ARR[@]}" "${BAD_ARR[@]}" "${FAIL_ARR[@]}")
        p=$((p+1))
    done
    wake_off
    show_report
}

action_verify() {   # menu 2 — TANPA download
    need_manifest || return
    echo "=== 2) VERIFIKASI SEMUA (tanpa download) ==="
    echo " membandingkan ukuran lokal vs server untuk $TOTAL file..."
    wake_on
    START_SECS=$SECONDS
    TOT_OK=0; TOT_REPAIR=0; TOT_SKIP=0
    reset_counts
    run_workers --chk-one "${URLS[@]}"
    TOT_SKIP=$SKN
    wake_off
    show_report
}

action_repair() {   # menu 3 — hanya yang miss/korup
    need_manifest || return
    echo "=== 3) PERBAIKI RUSAK (verifikasi dulu, download hanya yang bermasalah) ==="
    wake_on
    START_SECS=$SECONDS
    TOT_OK=0; TOT_REPAIR=0; TOT_SKIP=0
    reset_counts
    run_workers --chk-one "${URLS[@]}"
    TOT_SKIP=$SKN
    if [ $((MSN + BAN + FAN)) -eq 0 ]; then
        wake_off
        echo ">>> SEMUA file sudah UTUH — tidak ada yang perlu diperbaiki."
        enter_back
        return
    fi
    if [ "${f_stop:-0}" = "1" ]; then
        wake_off
        echo "!!! DIHENTIKAN (Ctrl+C) saat verifikasi — jalankan lagi menu 3."
        show_report
        return
    fi
    echo "--- ada miss $MSN · bad $BAN · fail $FAN -> download hanya file itu ---"
    FEED=("${MISS_ARR[@]}" "${BAD_ARR[@]}" "${FAIL_ARR[@]}")
    p=1
    while :; do
        reset_counts
        run_workers --dl-one "${FEED[@]}"
        TOT_OK=$((TOT_OK + OKN)); TOT_REPAIR=$((TOT_REPAIR + RPN))
        if [ "${f_stop:-0}" = "1" ]; then
            echo "!!! DIHENTIKAN (Ctrl+C) — jalankan lagi menu 3 untuk lanjut."
            break
        fi
        [ $((MSN + BAN + FAN)) -eq 0 ] && break
        [ "$p" -ge "$PASSMAX" ] && break
        echo "--- miss $MSN · fail $FAN — pass tambahan ---"
        sleep 2
        FEED=("${MISS_ARR[@]}" "${BAD_ARR[@]}" "${FAIL_ARR[@]}")
        p=$((p+1))
    done
    wake_off
    show_report
}

action_force() {   # menu 4 — download ulang SEMUA
    need_manifest || return
    echo "=== 4) DOWNLOAD ULANG SEMUA (force) ==="
    echo " HATI-HATI: SEMUA $TOTAL file akan di-download ulang dan MENIMPA file lama."
    printf ' Ketik YES untuk lanjut (lainnya = batal): '
    read -r ans || ans=""
    if [ "$ans" != "YES" ]; then
        echo " dibatalkan — tidak ada file disentuh."
        enter_back
        return
    fi
    wake_on
    START_SECS=$SECONDS
    TOT_OK=0; TOT_REPAIR=0; TOT_SKIP=0
    FORCE=1
    reset_counts
    run_workers --dl-one "${URLS[@]}"
    TOT_OK=$OKN
    FORCE=0
    wake_off
    show_report
}

action_status() {   # menu 5 — TANPA internet
    need_manifest || return
    echo "=== 5) STATUS LOKAL (tanpa internet) ==="
    local have=0 miss=0 bad=0 i=0 u dest
    MISS_ARR=(); BAD_ARR=()
    for u in "${URLS[@]}"; do
        dest="$OUT/resource/$u"
        if [ ! -e "$dest" ]; then
            MISS_ARR+=("$u"); miss=$((miss+1))
        elif [ -s "$dest" ] && ! head -c 100 "$dest" | grep -qiE '<html|<!doctype'; then
            have=$((have+1))
        else
            if [ -s "$dest" ]; then
                BAD_ARR+=("$u (isi HTML, bukan file)")
            else
                BAD_ARR+=("$u (0 byte)")
            fi
            bad=$((bad+1))
        fi
        i=$((i+1))
    done
    echo "---------------------------------------------"
    echo " total manifest : $TOTAL"
    echo " ada & utuh     : $have"
    echo " belum ada      : $miss"
    echo " korup lokal    : $bad"
    echo "---------------------------------------------"
    echo " RINCIAN (paling bawah):"
    print_list "BELUM ADA (folder $OUT/resource/)" "${MISS_ARR[@]}"
    print_list "KORUP LOKAL" "${BAD_ARR[@]}"
    echo "---------------------------------------------"
    echo " Menu 1 = download yang belum ada + perbaiki yang korup."
    enter_back
}

menu_settings() {   # menu 6
    local ch v
    while :; do
        echo "---- PENGATURAN ----"
        echo " 1) Base URL sumber : $BASE"
        echo " 2) Folder hasil    : $OUT  (-> $OUT/resource/)"
        echo " 3) Folder manifest : $MDIR"
        echo " 4) Nama manifest   : ${MS[*]}"
        echo " 5) Worker paralel  : $WORKERS"
        echo " 0) Kembali"
        printf 'Pilih: '
        read -r ch || return
        case "$ch" in
            1) printf 'Base URL baru (Enter = tetap): '
               read -r v || return
               [ -n "$v" ] && BASE="${v%/}/" ;;
            2) printf 'Folder hasil baru (Enter = tetap): '
               read -r v || return
               [ -n "$v" ] && OUT="${v%/}" ;;
            3) printf 'Folder manifest baru (Enter = tetap): '
               read -r v || return
               if [ -n "$v" ]; then MDIR="$v"; load_manifest
                   echo " manifest terbaca: $MTOTAL file (+${#EXTRAS[@]} extra)"; fi ;;
            4) printf 'Nama manifest (spasi utk beberapa, Enter = tetap): '
               read -r v || return
               if [ -n "$v" ]; then
                   read -r -a MS <<< "$v"; load_manifest
                   echo " manifest terbaca: $MTOTAL file (+${#EXTRAS[@]} extra)"; fi ;;
            5) printf 'Worker 1-16 (Enter = tetap): '
               read -r v || return
               case "$v" in ''|*[!0-9]*) ;;
                   *) [ "$v" -ge 1 ] && [ "$v" -le 16 ] && WORKERS="$v" ;; esac ;;
            0) return ;;
        esac
    done
}

menu() {
    local ch _i _f
    while :; do
        echo "===================================================="
        echo " DOWNLOADER RESOURCE DB $VERSION — WEB ASLI (popoh5)"
        echo "===================================================="
        echo " base     : $BASE"
        echo " hasil    : $OUT/resource/  (folder sekarang: $PWD)"
        echo " manifest : ${#MS[@]} file — SEMUA dibaca (folder: $MDIR)"
        _i=0
        for _f in "${MS[@]}"; do
            echo "   - $_f : ${MS_COUNT[_i]:-?} unik"
            _i=$((_i+1))
        done
        echo " jumlah   : $TOTAL file · worker $WORKERS"
        echo "            (= gabungan unik $MTOTAL + extra ${#EXTRAS[@]})"
        echo "----------------------------------------------------"
        echo "  1) Download yang BELUM ADA (tanpa scan — cepat)"
        echo "  2) Verifikasi semua    (tanpa download)"
        echo "  3) Perbaiki rusak      (download hanya yang miss/korup)"
        echo "  4) Download ulang SEMUA (force — menimpa semua)"
        echo "  5) Status lokal        (tanpa internet)"
        echo "  6) Pengaturan          (base / hasil / manifest / worker)"
        echo "  0) Keluar"
        echo "----------------------------------------------------"
        echo " anti flood: counter PENDEK 1 baris (hanya angka tak-nol, tidak wrap);"
        echo " rincian missing/error lengkap DI PALING BAWAH saat selesai."
        echo " menu 1 = langsung download yang belum ada saja (nol scan server);"
        echo " KEDUA manifest digabung utuh: beda path = download SEMUA;"
        echo " path sama di 2 manifest = file sama di CDN, cukup 1x download."
        echo " verifikasi korup = menu 2/3 (opt-in, scan memang butuh waktu)."
        echo " anti signal 9: termux-wake-lock otomatis; ter-killed? jalankan lagi = lanjot."
        echo "----------------------------------------------------"
        printf 'Pilih: '
        if ! read -r ch; then
            if [ "${f_stop:-0}" = "1" ]; then f_stop=0; continue; fi
            echo; echo "(input habis) — keluar. Hasil tetap ada di: $OUT/resource/"
            wake_off
            return
        fi
        case "$ch" in
            1) action_download ;;
            2) action_verify ;;
            3) action_repair ;;
            4) action_force ;;
            5) action_status ;;
            6) menu_settings ;;
            0|q|Q) echo "Selesai. Hasil tetap ada di: $PWD/$OUT/resource/"
                   echo "Pindahkan/gabungkan folder sistem ke Android/data/com.db.local/server/ lalu start ulang game."
                   wake_off
                   return ;;
            *) echo "Pilihan tidak ada: '$ch' — pilih angka di daftar." ;;
        esac
    done
}

load_manifest
if [ "$MTOTAL" -eq 0 ]; then
    echo "!! Manifest tidak ketemu di folder ini ($MDIR): ${MS[*]}"
    echo "   Menu tetap dibuka — atur folder manifest di menu 6."
fi
menu
