#!/usr/bin/env python3
"""Ekstrak seluruh permukaan API protokol (type/action) dari main.min JS game.
Sumber: hasil dekripsi bundle JS live (all.zip) maupun APK 2021.
Output: JSON terstruktur untuk laporan & referensi implementasi server mod."""
import re
import json
import sys


def extract(src_path):
    src = open(src_path, encoding="utf-8", errors="replace").read()
    pairs = {}
    # {type:"X", ..., action:"Y", ...} atau varian urutan terbalik
    for m in re.finditer(r'\{([^{}]*?type\s*:\s*"([^"]+)"[^{}]*?action\s*:\s*"([^"]+)"[^{}]*?)\}', src):
        pairs.setdefault((m.group(2), m.group(3)), None)
    for m in re.finditer(r'\{([^{}]*?action\s*:\s*"([^"]+)"[^{}]*?type\s*:\s*"([^"]+)"[^{}]*?)\}', src):
        pairs.setdefault((m.group(3), m.group(2)), None)
    out = {}
    for (t, a) in pairs:
        out.setdefault(t, []).append(a)
    for t in out:
        out[t] = sorted(out[t])
    return out


if __name__ == "__main__":
    src = sys.argv[1] if len(sys.argv) > 1 else "/home/z/my-project/work/live/cdn/all_extracted/js/main.min_777039fc.js"
    dst = sys.argv[2] if len(sys.argv) > 2 else "/home/z/my-project/download/artefak/api_endpoints.json"
    data = extract(src)
    total = sum(len(v) for v in data.values())
    out = {
        "sumber": src,
        "protokol": 'socket.io v2 (EIO=3), event "handler.process", request {type, action, ...param, version}',
        "jumlah_modul_type": len(data),
        "jumlah_endpoint": total,
        "endpoint": dict(sorted(data.items())),
    }
    import os
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    json.dump(out, open(dst, "w"), indent=1, ensure_ascii=False)
    print(f"OK -> {dst}: {len(data)} type, {total} endpoint")
