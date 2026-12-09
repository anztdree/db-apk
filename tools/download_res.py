#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
download_res.py — DOWNLOADER RESOURCE GAME DB LOCAL
====================================================
Ambil SEMUA file yang terdaftar di default.res.json (CN) + default.res-en.json (EN)
dari server ORIGINAL, simpan dengan struktur persis `bs/resource/...` siap merge
ke server_root (device Android/data/com.db.local/server/... atau assets APK).

MANIFEST (bukti dari main.min_777039fc.js, branch getLanguage):
  CN  -> RES.loadConfig("resource/default.res.json?t="+t, "resource/")
  EN  -> RES.loadConfig("resource/default.res-"+lang+".json?t="+t, "resource/")  (lang=en)
  WX  -> default_wx.res[-lang].json   (hanya di Weixin)
  NAT -> resource/default_native.res[-lang].json  (hanya kalau mergeui)
Semua url manifest RELATIF ke root "resource/" — sering berakhiran ?v=NNNN (cache buster).
Struktur simpan: <out>/bs/resource/<url-tanpa-query>

SERVER ORIGINAL = WEB ASLI GAME (satu-satunya benar, terverifikasi live):
  1. https://dragonh5cdn.popoh5.com/bs/  <- WEB ASLI yang di-mirror APK (bukti readme:
     field url di setting_BS_Android.bin = https://dragonh5cdn.popoh5.com/bs/index-native.html)
     — manifest default.res.json (CN 13.347) + default.res-en.json (EN 13.345) = 200,
       union 15.685 file; tes acak 8/8 file dari default.res-en.json = 200;
       file yang 404 di server lain (zhandoupiaozi EN · hero_skinDebris EN · icon_516 ·
       genki_blockThrough_r) di sini SEMUA 200 — web asli punya lengkap.
       Path download PERSIS mengikuti url di manifest: <base>resource/<url>
FALLBACK (kalau web asli mati/ganti — urutan otomatis):
  2. http://dragon.sjmobilegame.com:82/lzceshi/   (mirror lain — varian EN banyak 404)
  3. https://configus.sjmobilegame.com/bs/        (lama — resource 404)
  4. https://configus-1257066086.cos.na-siliconvalley.myqcloud.com/bs/  (fallback COS)
Kalau server pindah lagi, pakai --base <url> (boleh diulang).

MODE MANIFEST:
  --from-server           ambil manifest TERBARU langsung dari WEB ASLI (disarankan —
                          manifest web asli lebih baru dari yang di APK: EN 13.345 · CN 13.347
                          vs APK 7.844) lalu bandingkan dengan yang sudah ada di APK/folder
  --from-apk <apk>        pakai manifest dari dalam APK mod
  --bs-dir <folder>       pakai manifest dari folder bs/ lokal

CONTOH PAKAI (disarankan pakai --from-server, manifest terbaru langsung dari server):
  # 1) Cek saja (tanpa download): apa yang hilang dibanding APK mod
  python3 download_res.py --from-server --from-apk "release-mod/db-local(MOD-LOCALSERVER).apk" --check

  # 2) Coba kecil dulu (15 file pertama) — bukti server hidup
  python3 download_res.py --from-server --from-apk "release-mod/db-local(MOD-LOCALSERVER).apk" --limit 15

  # 3) Download penuh: SEMUA yang hilang -> out/bs/resource/...
  python3 download_res.py --from-server --from-apk "release-mod/db-local(MOD-LOCALSERVER).apk"

  # 4) Mirror penuh dari server (tanpa pembanding APK — semua file manifest diunduh):
  python3 download_res.py --from-server

  # 5) Pakai copy folder bs/ dari device sebagai pembanding:
  python3 download_res.py --from-server --have-dir bs

  # 6) Paksa download ulang + hanya manifest EN:
  python3 download_res.py --from-server --from-apk <apk> --force --en-only

  # 7) Lanjut yang terputus: jalankan perintah yang sama lagi (resume otomatis, --force untuk reset)

HASIL DI FOLDER --out (default: out):
  bs/resource/...        file hasil download
  report.txt             ringkasan manusiawi
  missing.txt            daftar yang TIDAK ADA di server (404) — fix list
  failed.txt             daftar gagal jaringan (retry habis)
  downloaded.txt         daftar sukses (untuk audit)
  download.log           NDJSON per file: waktu, url, base, status, byte, ms

EXIT CODE: 0 = semua terunduh / tidak ada yang missing · 1 = ada missing/failed · 2 = salah pakai
"""

import argparse
import concurrent.futures
import datetime
import json
import os
import socket
import ssl
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

BASES_DEFAULT = [
    "https://dragonh5cdn.popoh5.com/bs/",   # WEB ASLI yang di-mirror APK — selalu utama
    "http://dragon.sjmobilegame.com:82/lzceshi/",
    "https://configus.sjmobilegame.com/bs/",
    "https://configus-1257066086.cos.na-siliconvalley.myqcloud.com/bs/",
]
UA = "Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 (XHS-ResDownloader/1.0)"

MANIFEST_CORE = ["resource/default.res.json", "resource/default.res-en.json"]
MANIFEST_NATIVE = ["resource/default_native.res.json", "resource/default_native.res-en.json"]
MANIFEST_WX = ["resource/default_wx.res.json", "resource/default_wx.res-en.json"]

G = threading.Lock()
STATS = {"ok": 0, "skip": 0, "miss": 0, "fail": 0, "bytes": 0}


def now():
    return datetime.datetime.now().strftime("%H:%M:%S.%f")[:-3]


def log(msg):
    print("[%s] %s" % (now(), msg), flush=True)


class NDJSONLog:
    def __init__(self, path):
        self.f = open(path, "a", encoding="utf-8")
        self.f.write(json.dumps({"t": time.time(), "event": "session-start"}) + "\n")
        self.f.flush()

    def write(self, obj):
        with G:
            obj["t"] = time.time()
            self.f.write(json.dumps(obj, ensure_ascii=False) + "\n")
            self.f.flush()

    def close(self):
        try:
            self.f.close()
        except Exception:
            pass


def http_get(url, timeout=30):
    """GET satu url. Return (status, bytes, err). status=0 berarti exception jaringan."""
    req = urllib.request.Request(url, headers={
        "User-Agent": UA,
        "Accept": "*/*",
        "Referer": urllib.parse.urljoin(url, "/"),
        "Connection": "close",
    })
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.getcode(), r.read(), None
    except urllib.error.HTTPError as e:
        return e.code, b"", str(e)
    except (urllib.error.URLError, socket.timeout, ssl.SSLError, ConnectionError, OSError) as e:
        return 0, b"", "%s: %s" % (type(e).__name__, e)


def looks_html(b):
    head = b[:256].lstrip().lower()
    return head.startswith(b"<") or b"<html" in head or b"<!doctype" in head


def strip_query(u):
    return u.split("?", 1)[0]


def load_manifests_from_apk(apk_path, wanted):
    """Baca manifest langsung dari APK zip (assets/server_root/bs/...). Return (manifests{name:json}, bs_entries:set)."""
    import zipfile
    z = zipfile.ZipFile(apk_path)
    prefix = "assets/server_root/bs/"
    bs_entries = set()
    for n in z.namelist():
        if n.startswith(prefix):
            bs_entries.add(n[len(prefix):])
    manifests = {}
    for name in wanted:
        inner = prefix + name
        if inner in z.namelist():
            manifests[name] = json.loads(z.read(inner).decode("utf-8"))
    return manifests, bs_entries


def fetch_manifests_from_server(bases, wanted):
    """Ambil manifest TERBARU dari server (base pertama yang menjawab 200 menang).
    Return (manifests{name:json}, base_yang_dipakai)."""
    for b in bases:
        got = {}
        for name in wanted:
            c, body, _ = http_get(b + name)
            if c == 200 and body and not looks_html(body):
                try:
                    got[name] = json.loads(body.decode("utf-8"))
                except Exception:
                    pass
        if got:
            return got, b
    return {}, None


def load_manifests_from_dir(bs_dir, wanted):
    manifests, entries = {}, set()
    for name in wanted:
        p = os.path.join(bs_dir, name)
        if os.path.isfile(p):
            manifests[name] = json.load(open(p, encoding="utf-8"))
    root = os.path.join(bs_dir)
    for dirpath, _dirnames, filenames in os.walk(root):
        rel = os.path.relpath(dirpath, root).replace(os.sep, "/")
        for fn in filenames:
            entries.add((rel + "/" + fn) if rel != "." else fn)
    return manifests, entries


def urls_of(manifests):
    """Union url unik (tanpa query) dari semua manifest + catatan nama manifest asalnya."""
    urls, origin = set(), {}
    for mname, mj in sorted(manifests.items()):
        for r in mj.get("resources", []):
            u = r.get("url", "")
            if not u:
                continue
            key = strip_query(u)
            urls.add(key)
            origin.setdefault(key, mname)
    return urls, origin


def candidate_requests(path, base):
    """Daftar (base, url-lengkap) urutan percobaan: dengan ?v= dulu lalu tanpa query
    dijaga dari argumen luar; di sini cukup path penuh per base (query asli dari
    manifest dipakai kalau ada lewat full_urls)."""
    yield base + path


def download_one(rel_url, out_dir, bases, force, ndlog, ref_query):
    """
    rel_url: url manifest TANPA query, mis. 'assets/image/.../x.png' (relatif ke resource/)
    ref_query: query asli dari manifest ('?v=...' atau '')
    Simpan ke: out_dir/bs/resource/<rel_url>
    Return: (status-string, bytes|0, info)
      status: ok | skip | miss | fail
    """
    dest = os.path.join(out_dir, "bs", "resource", rel_url)
    if os.path.isfile(dest) and os.path.getsize(dest) > 0 and not force:
        with G:
            STATS["skip"] += 1
        ndlog.write({"event": "skip", "file": rel_url, "reason": "sudah ada (resume)"})
        return ("skip", 0, "sudah ada")

    # path permintaan di server: resource/<rel> (url absolute http dibiarkan apa adanya)
    if rel_url.startswith("http://") or rel_url.startswith("https://"):
        attempts = [(None, rel_url + ref_query), (None, rel_url)]
        server_path = rel_url
    else:
        server_path = "resource/" + rel_url
        attempts = []
        for b in bases:
            attempts.append((b, b + server_path + ref_query))
            attempts.append((b, b + server_path))

    last = "tidak ada percobaan"
    for base, url in attempts:
        for attempt in (1, 2):
            t0 = time.time()
            status, body, err = http_get(url)
            ms = int((time.time() - t0) * 1000)
            if status == 200 and body:
                if looks_html(body):
                    last = "isi HTML, bukan resource"
                    ndlog.write({"event": "html", "url": url, "ms": ms,
                                 "bytes": len(body), "attempt": attempt})
                    break  # jangan retry attempt yang sama; coba base berikutnya
                os.makedirs(os.path.dirname(dest), exist_ok=True)
                with open(dest, "wb") as f:
                    f.write(body)
                with G:
                    STATS["ok"] += 1
                    STATS["bytes"] += len(body)
                ndlog.write({"event": "ok", "file": rel_url, "url": url,
                             "base": base, "bytes": len(body), "ms": ms, "attempt": attempt})
                return ("ok", len(body), "%s via %s" % (fmt_b(len(body)), base))
            if status == 404:
                last = "404 Not Found"
                ndlog.write({"event": "404", "file": rel_url, "url": url,
                             "ms": ms, "attempt": attempt})
                break  # 404 tidak perlu retry; base berikutnya
            last = err or ("HTTP %s" % status)
            ndlog.write({"event": "net", "file": rel_url, "url": url,
                         "status": status, "err": err, "ms": ms, "attempt": attempt})
            time.sleep(0.6 * attempt)  # backoff jaringan
    with G:
        if last == "404 Not Found":
            STATS["miss"] += 1
        else:
            STATS["fail"] += 1
    ndlog.write({"event": "giveup", "file": rel_url, "reason": last})
    return ("miss" if last == "404 Not Found" else "fail", 0, last)


def fmt_b(n):
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024 or unit == "GB":
            return ("%.1f %s" % (n, unit)) if unit != "B" else ("%d B" % n)
        n /= 1024.0
    return "%d B" % n


def main():
    ap = argparse.ArgumentParser(
        description="Downloader resource default.res.json + default.res-en.json dari server original",
        formatter_class=argparse.RawDescriptionHelpFormatter, epilog=__doc__)
    ap.add_argument("--from-server", action="store_true", help="ambil manifest TERBARU langsung dari server live (disarankan)")
    ap.add_argument("--from-apk", metavar="APK", help="baca manifest + pembanding 'yang sudah ada' langsung dari APK mod")
    ap.add_argument("--bs-dir", metavar="DIR", default=None, help="folder bs/ (isi resource/default.res.json) sebagai sumber manifest + pembanding")
    ap.add_argument("--have-dir", metavar="DIR", default=None, help="folder bs/ pembanding terpisah (kalau manifest & pembanding beda tempat)")
    ap.add_argument("--out", metavar="DIR", default="out", help="folder hasil (default: out)")
    ap.add_argument("--base", action="append", default=None, metavar="URL", help="tambah/override base server (boleh diulang)")
    ap.add_argument("--workers", type=int, default=8, help="thread paralel (default 8)")
    ap.add_argument("--limit", type=int, default=0, help="batasi jumlah file (uji coba)")
    ap.add_argument("--force", action="store_true", help="download ulang walau file sudah ada")
    ap.add_argument("--check", action="store_true", help="hanya hitung + tulis missing.txt, TANPA download")
    ap.add_argument("--include-native", action="store_true", help="ikutkan default_native.res[-en].json (mergeui)")
    ap.add_argument("--include-wx", action="store_true", help="ikutkan default_wx.res[-en].json (Weixin)")
    ap.add_argument("--en-only", action="store_true", help="hanya manifest EN")
    ap.add_argument("--cn-only", action="store_true", help="hanya manifest CN")
    args = ap.parse_args()

    if args.from_apk and args.bs_dir:
        print("pilih salah satu: --from-apk ATAU --bs-dir", file=sys.stderr)
        sys.exit(2)
    if not args.from_server and not args.from_apk and not args.bs_dir:
        print("harus ada --from-server (disarankan), atau --from-apk <apk>, atau --bs-dir <folder bs>", file=sys.stderr)
        sys.exit(2)
    if not args.from_server and not args.from_apk and not args.bs_dir and args.check:
        sys.exit(2)

    wanted = list(MANIFEST_CORE)
    if args.include_native:
        wanted += MANIFEST_NATIVE
    if args.include_wx:
        wanted += MANIFEST_WX
    if args.en_only:
        wanted = [w for w in wanted if "-en" in w]
    if args.cn_only:
        wanted = [w for w in wanted if "-en" not in w]

    bases = args.base if args.base else list(BASES_DEFAULT)
    bases = [b if b.endswith("/") else b + "/" for b in bases]

    os.makedirs(args.out, exist_ok=True)
    ndlog = NDJSONLog(os.path.join(args.out, "download.log"))
    missing_txt = os.path.join(args.out, "missing.txt")
    failed_txt = os.path.join(args.out, "failed.txt")
    downloaded_txt = os.path.join(args.out, "downloaded.txt")

    # ── sumber manifest + pembanding ──────────────────────────────────────
    manifests = {}
    have = set()
    have_src = "tidak ada (mirror penuh — semua file manifest diunduh)"
    if args.from_server:
        manifests, mbase = fetch_manifests_from_server(bases, wanted)
        if not manifests:
            log("TIDAK BISA ambil manifest dari server. Base dicoba: %s" % ", ".join(bases))
            sys.exit(1)
        log("manifest TERBARU diambil dari server: %s" % mbase)
    if args.from_apk:
        log("pembanding dari APK: %s" % args.from_apk)
        if manifests:
            _, have = load_manifests_from_apk(args.from_apk, [])
        else:
            manifests, have = load_manifests_from_apk(args.from_apk, wanted)
        have_src = "APK %s" % os.path.basename(args.from_apk)
    elif args.bs_dir:
        log("pembanding dari folder: %s" % args.bs_dir)
        if manifests:
            _, have = load_manifests_from_dir(args.bs_dir, [])
        else:
            manifests, have = load_manifests_from_dir(args.bs_dir, wanted)
        have_src = "folder %s" % args.bs_dir
    if args.have_dir:
        _, have2 = load_manifests_from_dir(args.have_dir, [])
        have = have2
        have_src = "folder %s" % args.have_dir

    if not manifests:
        log("TIDAK ADA manifest ditemukan. Dicari: %s" % ", ".join(wanted))
        log("Pakai --from-apk <apk-mod> atau --bs-dir <folder bs>")
        sys.exit(2)
    log("manifest termuat: %s" % ", ".join("%s (%d resources)" % (k, len(v.get("resources", [])))
                                           for k, v in sorted(manifests.items())))

    urls, origin = urls_of(manifests)
    # yang sudah ada: entry pembanding boleh dengan resource/ prefix di depan atau tidak
    have_norm = set()
    for h in have:
        have_norm.add(strip_query(h))
        if h.startswith("resource/"):
            have_norm.add(strip_query(h[len("resource/"):]))
    missing = sorted(u for u in urls if u not in have_norm)
    present = len(urls) - len(missing)

    log("SUDAH ADA di %s : %d file" % (have_src, present))
    log("HILANG  (target download) : %d file" % len(missing))

    with open(missing_txt, "w", encoding="utf-8") as f:
        for u in missing:
            f.write(u + "\n")

    if args.check:
        per_ext = {}
        for u in missing:
            ext = u.rsplit(".", 1)[-1].lower() if "." in u else "?"
            per_ext[ext] = per_ext.get(ext, 0) + 1
        log("CHECK selesai — NOL download. Rincian per ekstensi: %s" %
            ", ".join("%s=%d" % kv for kv in sorted(per_ext.items(), key=lambda x: -x[1])))
        log("daftar lengkap: %s" % missing_txt)
        ndlog.close()
        sys.exit(0 if not missing else 1)

    # ── download ──────────────────────────────────────────────────────────
    log("base server (urutan coba):")
    for b in bases:
        log("  - %s" % b)
    if args.limit:
        log("LIMIT uji coba: %d file" % args.limit)
    targets = missing[:args.limit] if args.limit else missing
    total = len(targets)
    log("mulai download %d file · %d thread · resume=%s · force=%s" %
        (total, args.workers,
         "nonaktif" if args.force else "aktif",
         "YA" if args.force else "tidak"))

    t0 = time.time()
    done_counter = {"n": 0}
    qref = {}
    # query asli dari manifest untuk cache buster: ambil dari url manifest mentah
    for mname, mj in manifests.items():
        for r in mj.get("resources", []):
            u = r.get("url", "")
            if "?" in u:
                qref[strip_query(u)] = u[u.index("?"):]

    def work(u):
        res = download_one(u, args.out, bases, args.force, ndlog, qref.get(u, ""))
        with G:
            done_counter["n"] += 1
            n = done_counter["n"]
            st = res[0]
        tag = {"ok": "OK  ", "skip": "SKIP", "miss": "MISS", "fail": "FAIL"}[st]
        size = fmt_b(res[1]) if res[1] else "-"
        print("[%s] %s %5d/%5d  %s  %s" % (now(), tag, n, total, size, u), flush=True)
        return u, st, res[2]

    results = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as ex:
        futs = [ex.submit(work, u) for u in targets]
        for fu in concurrent.futures.as_completed(futs):
            results.append(fu.result())

    # ── laporan ───────────────────────────────────────────────────────────
    miss_list = sorted(u for u, st, _ in results if st == "miss")
    fail_list = sorted(u for u, st, _ in results if st == "fail")
    ok_list = sorted(u for u, st, _ in results if st == "ok")
    with open(missing_txt, "w", encoding="utf-8") as f:
        for u in miss_list:
            f.write(u + "\n")
    with open(failed_txt, "w", encoding="utf-8") as f:
        for u in fail_list:
            f.write(u + "\n")
    with open(downloaded_txt, "w", encoding="utf-8") as f:
        for u in ok_list:
            f.write(u + "\n")

    elapsed = time.time() - t0
    manifest_src = ("server %s" % mbase) if args.from_server else (args.from_apk or args.bs_dir)
    lines = [
        "=" * 72,
        "LAPORAN DOWNLOADER RESOURCE — %s" % datetime.datetime.now().isoformat(timespec="seconds"),
        "sumber manifest : %s" % manifest_src,
        "pembanding ada  : %s" % have_src,
        "base server     : %s" % " · ".join(bases),
        "-" * 72,
        "target        : %d file" % total,
        "OK  (terunduh): %d file · %s" % (STATS["ok"], fmt_b(STATS["bytes"])),
        "SKIP (sudah ada): %d file" % STATS["skip"],
        "MISS (404)    : %d file" % STATS["miss"],
        "FAIL (jaringan): %d file" % STATS["fail"],
        "waktu         : %.1f s" % elapsed,
        "-" * 72,
        "hasil di      : %s/bs/resource/" % args.out,
        "laporan       : report.txt · missing.txt · failed.txt · downloaded.txt · download.log",
        "=" * 72,
    ]
    report = "\n".join(lines)
    print(report, flush=True)
    with open(os.path.join(args.out, "report.txt"), "w", encoding="utf-8") as f:
        f.write(report + "\n")
        if miss_list:
            f.write("\nMISS (404 di semua base) — %d file:\n" % len(miss_list))
            for u in miss_list:
                f.write("  " + u + "\n")
        if fail_list:
            f.write("\nFAIL (gagal jaringan) — %d file:\n" % len(fail_list))
            for u in fail_list:
                f.write("  " + u + "\n")
    ndlog.close()
    sys.exit(0 if not miss_list and not fail_list else 1)


if __name__ == "__main__":
    main()
