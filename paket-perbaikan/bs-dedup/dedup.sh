#!/system/bin/sh
# PINDAH (bukan rm) file superseded ke .trash-bs — periksa dulu, hapus trash belakangan
B=/storage/emulated/0/Android/data/com.db.local/server/bs
T=$B/../.trash-bs
mkdir -p $T
mv "$B/js/blockmessage.min_2765670c.js" "$T/js_blockmessage.min_2765670c.js"
mv "$B/js/egret.min_c0995c8d.js" "$T/js_egret.min_c0995c8d.js"
mv "$B/js/egret.web.min_8b24518b.js" "$T/js_egret.web.min_8b24518b.js"
mv "$B/js/eui.min_6ad06931.js" "$T/js_eui.min_6ad06931.js"
mv "$B/js/game.min_37dfd018.js" "$T/js_game.min_37dfd018.js"
mv "$B/js/lz-string.min_29cb8e16.js" "$T/js_lz-string.min_29cb8e16.js"
mv "$B/js/main.min_243021c9.js" "$T/js_main.min_243021c9.js"
mv "$B/js/md5.min_e712757.js" "$T/js_md5.min_e712757.js"
mv "$B/js/socket.io.min_2e0501e.js" "$T/js_socket.io.min_2e0501e.js"
