#!/usr/bin/env python3
# Siapkan docroot uji E2E v36 — TIGA halaman (struktur index-native.html asli):
#   1. index-native.html  — kelas game tiruan LENGKAP (TSSocketClient,
#      TSUIController, UserDataParser, OverScene, ts, io tiruan, Log_Clean=true)
#      → regresi v33 + kasus v36 (console v5, io trap, jembatan penuh).
#   2. index-minimal.html — HANYA TSSocketClient → jembatan SEBAGIAN.
#   3. index-kosong.html  — TANPA kelas game → jembatan BELUM terpasang (10 dtk).
import os, sys

DOC = sys.argv[1] if len(sys.argv) > 1 else "/tmp/v36-doc"
os.makedirs(DOC + "/bs/js", exist_ok=True)

RICH = """<!DOCTYPE HTML>
<html>
<head>
<meta charset="utf-8">
<title>Uji Capture v36</title>
<script>window["Log_Clean"] = true;</script>
</head>
<body>
<div class="egret-player" data-entry-class="Main"></div>
<script>
console.log('uji-console-log-v36-boot', {hal:1});
console.error('uji-console-error-v36', 'detail-gagal');
// ---- kelas game tiruan (struktur main.min_777039fc.js) ----
var TSSocketClient = function(){ this.serverName = 'MAIN-SERVER'; };
TSSocketClient.prototype.sendToServer = function(req, cb){
  setTimeout(function(){
    cb({ ret: 0, data: JSON.stringify({ overSceneViewData: null }) });
  }, 10);
};
TSSocketClient.prototype.connectToServer = function(url, ok, err){
  setTimeout(function(){ if (ok) ok(); }, 0);
};
TSSocketClient.prototype.listenNotify = function(h){};
var TSUIController = function(){};
TSUIController.prototype.loginSuccessCallBack = function(data){
  // bentuk nyata: OverSceneViewData hilang → baca properti dari null → THROW
  this.__last = data.overSceneViewData.chapterLoading;
};
TSUIController.prototype.clientEnterGame = function(){};
TSUIController.prototype.registChat = function(){};
TSUIController.prototype.runScene = function(n){ this.__scene = n; };
var UserDataParser = function(){};
UserDataParser.saveUserData = function(e){
  // bentuk nyata setBackpack: totalProps._items — null → THROW
  return e.totalProps._items;
};
var OverScene = function(){};
OverScene.prototype.initAll = function(){};
OverScene.prototype.loadEffect = function(){};
OverScene.prototype.loadResource = function(){};
OverScene.prototype.goHome = function(){};
var OverSceneViewData = function(){};
OverSceneViewData.prototype.getLoadingImage = function(){ return 'uji'; };
var SoundManager = function(){};
SoundManager.getInstance = function(){
  return SoundManager.__i || (SoundManager.__i = new SoundManager());
};
SoundManager.prototype.initSoundManager = function(){};
window.ts = new TSUIController();
// ---- io tiruan (v36) — window.io di-SET di script body → setter capture v5
//      harus membungkus Manager.onpacket + Socket.onevent otomatis ----
window.io = { Manager: function(){}, Socket: function(){} };
window.io.Manager.prototype.onpacket = function(pkt){
  var h = pkt && pkt.__handler;
  if (h) h(pkt);
};
window.io.Socket.prototype.onevent = function(){};
</script>
</body>
</html>
"""

MINIMAL = """<!DOCTYPE HTML>
<html>
<head>
<meta charset="utf-8">
<title>Uji Minimal v36</title>
</head>
<body>
<div class="egret-player" data-entry-class="Main"></div>
<script>
var TSSocketClient = function(){ this.serverName = 'MAIN-SERVER'; };
TSSocketClient.prototype.sendToServer = function(req, cb){ setTimeout(function(){ if (cb) cb({ret:0}); }, 5); };
TSSocketClient.prototype.connectToServer = function(url, ok, err){ setTimeout(function(){ if (ok) ok(); }, 0); };
TSSocketClient.prototype.listenNotify = function(h){};
// TSUIController/UserDataParser TIDAK ada di halaman ini → jembatan SEBAGIAN
</script>
</body>
</html>
"""

KOSONG = """<!DOCTYPE HTML>
<html>
<head>
<meta charset="utf-8">
<title>Uji Kosong v36</title>
</head>
<body>
<div class="egret-player" data-entry-class="Main"></div>
<script>
// TANPA kelas game apa pun → jembatan BELUM terpasang (laporan 10 dtk)
</script>
</body>
</html>
"""

open(DOC + "/bs/index-native.html", "w").write(RICH)
open(DOC + "/bs/index-minimal.html", "w").write(MINIMAL)
open(DOC + "/bs/index-kosong.html", "w").write(KOSONG)
open(DOC + "/bs/js/uji-ada.js", "w").write("// uji script load sukses\n")
open(DOC + "/bs/uji-xhr-ok.json", "w").write('{"uji":true}\n')
print("docroot siap:", DOC)
