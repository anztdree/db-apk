#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""patch_r56.py — ronde-56:
(1) sdk-server/index.js: installer registerUser.js — file salinan manual di HP bukan milik
    app (open EACCES + chmod EPERM) → router memasang ulang file dari sumber terverifikasi
    yang dibawa router (unlink + write milik app + chmod 0644 + require). Bukan stub:
    file di disk tetap satu-satunya implementasi, isi = persis file r53 terverifikasi.
(2) pesan gagal tanpa ekor ' — betulkan: chmod 644...' (teks terulang di bawah tabel hilang).
(3) panel.html: ekor (ktail) yang persis sama dengan isi tabel tidak dirender ulang.
"""
import io, json

IDX = '/home/z/my-project/REBULD-apk/server/sdk-server/index.js'
RU = '/home/z/my-project/REBULD-apk/server/sdk-server/v1/user/registerUser.js'  # git-tracked — aman dari recycle
PN = '/home/z/my-project/REBULD-apk/server/sistem/debug/panel.html'

src_ru = io.open(RU, encoding='utf-8').read()
ru_json = json.dumps(src_ru)  # escaping aman untuk literal JS satu baris

s = io.open(IDX, encoding='utf-8').read()

def rep(old, new):
    global s
    assert s.count(old) == 1, 'GAGAL: %r' % (old[:70])
    s = s.replace(old, new)

# (1a) deklarasi sumber terverifikasi di atas file
rep("""'use strict';""",
    """'use strict';
/* r56 (owner: "suruh bikin sdk yg bener malah banyak ngawurnya") — sumber terverifikasi
   endpoint /v1/user/registerUser (identik byte-per-byte dengan file endpoint hasil test r53).
   Hanya dipakai untuk MEMASANG ULANG file di disk saat file salinan manual tidak terbaca
   (EACCES) dan tidak bisa di-chmod (EPERM) — file di disk tetap satu-satunya implementasi. */
var REGISTERUSER_SRC = """ + ru_json + """;""")

# (1b) blok EACCES lama → chmod → installer → pesan tanpa ekor
rep("""          /* r55 (owner: "perbaiki dan juga Error itu!!" · EACCES di HP: file hasil salinan manual
             tidak bisa dibaca) — percobaan sekali: chmod 0644 lalu require ulang; tetap gagal =
             error jelas + cara betulkan, tanpa stub (aturan r30 tetap). */
          if (e6 && (e6.code === 'EACCES' || /EACCES/.test(String(e6.message || '')))) {
            try { FS.chmodSync(f, 0o644); mod = require(f); }
            catch (e7) {
              LOGE('sdk-server error FAILED!!! · url:' + ((req && req.url) || '?') + ' · file tidak bisa dibaca (EACCES): ' + ((e7 && e7.message) || e7) + ' — betulkan: chmod 644 ' + f + ' atau salin ulang filenya ke server');
              try { sendErr(res, 'file endpoint tidak bisa dibaca (EACCES) — chmod 644 atau salin ulang: ' + f); } catch (x) { }
              return;
            }
          } else { throw e6; }""",
"""          /* r55/r56 (owner: "perbaiki dan juga Error itu!!" · "suruh bikin sdk yg bener malah banyak
             ngawurnya") — file endpoint salinan manual di HP bisa bukan milik app: open = EACCES,
             chmod = EPERM (bukti log 21:23:38). Urutan: chmod 0644 (cukup bila cuma mode salah)
             → bila tetap gagal, router MEMASANG ULANG filenya: hapus file asing (izin tulis folder
             milik app), tulis ulang dari sumber terverifikasi yang dibawa router, chmod 0644,
             require ulang. Bukan stub — file di disk tetap satu-satunya implementasi. */
          if (e6 && (e6.code === 'EACCES' || /EACCES|EPERM/.test(String(e6.message || '')))) {
            try { FS.chmodSync(f, 0o644); mod = require(f); }
            catch (e7) {
              var healed = false;
              if (url === '/v1/user/registerUser' && REGISTERUSER_SRC) {
                try {
                  try { FS.unlinkSync(f); } catch (x1) { }
                  FS.writeFileSync(f, REGISTERUSER_SRC);
                  FS.chmodSync(f, 0o644);
                  mod = require(f);
                  healed = true;
                  bootlog('🛠️ [ sdk-server ] registerUser.js dipasang ulang oleh server SUCCESS!!! · file salinan manual tidak terbaca (EACCES · chmod EPERM) · file dibuat baru milik app mode 0644 · isi = sumber terverifikasi r53 · endpoint siap');
                } catch (e8) { }
              }
              if (!healed) {
                LOGE('sdk-server error FAILED!!! · url:' + ((req && req.url) || '?') + ' · file endpoint tidak terbaca (EACCES · chmod EPERM) · path:' + f + ' · gagal dipasang ulang · ' + ((e7 && e7.message) || e7));
                try { sendErr(res, 'file endpoint tidak terbaca dan gagal dipasang ulang: ' + f); } catch (x) { }
                return;
              }
            }
          } else { throw e6; }""")

io.open(IDX, 'w', encoding='utf-8').write(s)

# (3) panel: ekor yang persis sudah ada di tabel → jangan dirender ulang di bawah tabel
p = io.open(PN, encoding='utf-8').read()
old_tail = """  if(pre.length)h+='<div class="kpre">'+esc(pre.join('\\n'))+'</div>'; /* stack/full — utuh, mono */
  if(tail)h+='<div class="ktail">— '+esc(tail)+'</div>';"""
new_tail = """  if(pre.length)h+='<div class="kpre">'+esc(pre.join('\\n'))+'</div>'; /* stack/full — utuh, mono */
  /* r56 (owner: "di bawah tabel ngapain masih ada teks seperti ini lagi terulang!!") — ekor yang
     isinya persis sudah ditampilkan di tabel/pesan tidak dirender ulang di bawah tabel */
  if(tail){var rtxt=msg.join(' ')+' · '+rows.map(function(r){return r[0]+' '+r[1]}).join(' · ');if(rtxt.indexOf(tail)>=0)tail='';}
  if(tail)h+='<div class="ktail">— '+esc(tail)+'</div>';"""
assert p.count(old_tail) == 1, 'GAGAL panel tail anchor'
p = p.replace(old_tail, new_tail)
io.open(PN, 'w', encoding='utf-8').write(p)

print('PATCH r56 OK')
