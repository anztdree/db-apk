#!/usr/bin/env python3
"""Dekriptor format 'onepiece' (Egret) dari APK db-local.

Format (hasil reverse dari classes.dex, kelas
cointhreat.cointhreat.cointhreat.reweavingsiamesedpropertylessnesses.customreading):

  byte[ 0:16] : 16 byte header bebas (tidak dipakai saat dekripsi)
  byte[16:32] : magic ASCII "onepieceencrypts"
  byte[32:48] : kunci XXTEA 16 byte, di-XOR dengan literal "onepiecedecryptk"
  byte[48:  ] : data terenkripsi XXTEA

MX (varian Egret, HARUS persis seperti di dex):
  MX(sum, z, y, p, e, k) = ((z^sum) + (y ^ k[(p&3)^e])) ^ ((y>>>5 ^ z<<2) + (y<<4 ^ z>>>3))
  semua operasi uint32.

Decrypt (per dex): sum = 1*delta, e = (sum>>>2)&3, satu pass p = n-1..0.
Kalau hasil bukan JSON valid, dicoba juga XXTEA standar (rounds penuh).

Padding: byte terakhir = jumlah padding, di-strip.
"""
import struct
import sys

MAGIC = b"onepieceencrypts"
KEY_XOR = b"onepiecedecryptk"
DELTA = 0x9E3779B9
MASK = 0xFFFFFFFF


def u32(x):
    return x & MASK


def to_u32_array(data: bytes):
    n = len(data)
    if n < 4:
        arr = [0, 0]
        for i in range(n):
            arr[0] |= data[i] << ((i & 3) << 3)
        return arr
    count = n >> 2
    arr = [0] * count
    for i in range(n):
        arr[i >> 2] |= data[i] << ((i & 3) << 3)
    return [u32(v) for v in arr]


def to_bytes(arr) -> bytes:
    out = bytearray()
    for v in arr:
        out += struct.pack("<I", u32(v))
    return bytes(out)


def mx(sum_, z, y, p, e, k):
    # persis singersmooth() di dex: j=sum, j2=z, j3=y, j4=p, j5=e
    return u32(u32(u32(z ^ sum_) + u32(y ^ k[(p & 3) ^ e])) ^
               u32(u32(u32(y >> 5) ^ u32(z << 2)) + u32(u32(y << 4) ^ u32(z >> 3))))


def decrypt_dex_variant(v, k):
    """Implementasi literal dari dekompilasi jadx (satu pass, sum=delta)."""
    n = len(v)
    if n < 2:
        return None
    sum_ = u32(1 * DELTA)
    e = u32((sum_ >> 2) & 3)
    z = v[0]
    p = n - 1
    while p > 0:
        y = v[p - 1]
        v[p] = u32(v[p] - mx(sum_, z, y, p, e, k))
        z = v[p]
        p -= 1
    v[0] = u32(v[0] - mx(sum_, z, v[n - 1], 0, e, k))
    return v


def decrypt_std_variant(v, k):
    """XXTEA standar (rounds penuh) — cadangan kalau varian dex gagal."""
    n = len(v)
    if n < 2:
        return None
    rounds = 6 + 52 // n
    sum_ = u32(rounds * DELTA)
    while sum_ != 0:
        e = u32((sum_ >> 2) & 3)
        p = n - 1
        while p > 0:
            z = v[p - 1]
            v[p] = u32(v[p] - mx(sum_, z, v[p], p, e, k))
            p -= 1
        z = v[n - 1]
        v[0] = u32(v[0] - mx(sum_, z, v[0], 0, e, k))
        sum_ = u32(sum_ - DELTA)
    return v


def unpad(data: bytes) -> bytes:
    if not data:
        return data
    pad = data[-1]
    if 1 <= pad <= len(data):
        return data[:-pad]
    return data


def parse_header(blob: bytes):
    if len(blob) < 48:
        return None, None
    magic = blob[16:32]
    if magic != MAGIC:
        return None, None
    key_raw = blob[32:48]
    key = bytes(key_raw[i] ^ KEY_XOR[i % len(KEY_XOR)] for i in range(len(key_raw)))
    return key, blob[48:]


def decrypt_file(path: str, out_path: str = None, verbose=True):
    with open(path, "rb") as f:
        blob = f.read()
    key, body = parse_header(blob)
    if key is None:
        if verbose:
            print(f"  {path}: BUKAN format onepiece (magic beda) -> dilewati")
        return None
    k = to_u32_array(key)
    # coba varian dex dulu
    result = None
    for name, fn in (("dex-variant", decrypt_dex_variant), ("std-variant", decrypt_std_variant)):
        v = to_u32_array(body)
        if len(v) < 2:
            break
        out = fn(v, k)
        raw = unpad(to_bytes(out))
        head = raw[:64]
        # heuristik: JSON, zip, teks
        if head[:1] in (b"{", b"[") or head[:2] == b"PK" or all(32 <= b < 127 or b in (9, 10, 13) for b in head[:16]):
            result = raw
            if verbose:
                print(f"  {path}: OK ({name}), {len(raw)} byte terdekrip, head={head[:40]!r}")
            break
        else:
            if verbose:
                print(f"  {path}: {name} -> head tidak dikenal: {head[:32]!r}")
    if result is None:
        # simpan hasil varian dex untuk inspeksi manual
        v = to_u32_array(body)
        if len(v) >= 2:
            out = decrypt_dex_variant(v, k)
            raw = unpad(to_bytes(out))
            print(f"  {path}: hasil varian dex disimpan utk inspeksi, {len(raw)} byte, head={raw[:32]!r}")
            result = raw
        return None
    if out_path:
        with open(out_path, "wb") as f:
            f.write(result)
    return result


if __name__ == "__main__":
    import os
    src_dir = "/home/z/my-project/work/extract/assets/game"
    out_dir = "/home/z/my-project/work/decrypted"
    os.makedirs(out_dir, exist_ok=True)
    targets = sys.argv[1:] or [
        "vvcc.bin", "vvcc_tc.bin", "infoinfo.bin",
        "pschent_full_tired.bin", "voyage_fancy_radius.bin",
        "song_sportsman_fourth.bin", "hobby_vulgarians_naked.bin",
        "rise_sack_nobody.txt", "joint_two_remedy.version",
    ]
    for t in targets:
        p = os.path.join(src_dir, t)
        if not os.path.exists(p):
            print(f"  {t}: TIDAK ADA")
            continue
        out = decrypt_file(p, os.path.join(out_dir, t + ".out"))
        if out is not None and t in ("vvcc.bin", "vvcc_tc.bin"):
            print("---- ISI ----")
            print(out.decode("utf-8", "replace")[:3000])
            print("---- AKHIR ISI ----")
