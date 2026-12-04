#!/usr/bin/env python3
# Siapkan docroot uji E2E v38 (capture v6) — dasar prep_docroot_v36 + io tiruan
# dengan Socket.prototype LENGKAP (onevent + onack + onconnect + ondisconnect)
# dan instance uji yang bisa digerakkan dari verifikasi Playwright.
import os, sys

DOC = sys.argv[1] if len(sys.argv) > 1 else "/tmp/v38/docroot"
os.makedirs(DOC + "/bs/js", exist_ok=True)

RICH = """<!DOCTYPE HTML>
<html>
<head>
<meta charset="utf-8">
<title>Uji Capture v38</title>
<script>window["Log_Clean"] = true;</script>
</head>
<body>
<div class="egret-player" data-entry-class="Main"></div>
<script>
console.log('uji-console-log-v38-boot', {hal:1});
console.error('uji-console-error-v38', 'detail-gagal');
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
  this.__last = data.overSceneViewData.chapterLoading;
};
TSUIController.prototype.clientEnterGame = function(){};
TSUIController.prototype.registChat = function(){};
TSUIController.prototype.runScene = function(n){ this.__scene = n; };
var UserDataParser = function(){};
UserDataParser.saveUserData = function(e){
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
// ---- io tiruan v38 — Socket.prototype LENGKAP (semantik socket.io 2.1.2):
//      onpacket dispatch → onevent/onack/onconnect/ondisconnect. onack asli
//      memanggil this.acks[pkt.id] kalau ada — persis client asli. ----
window.io = { Manager: function(){}, Socket: function(){} };
window.io.Manager.prototype.onpacket = function(pkt){
  var s = pkt && pkt.__socket;
  if (!s) return;
  if (pkt.__type === 'ack') s.onack(pkt);
  else if (pkt.__type === 'connect') s.onconnect();
  else if (pkt.__type === 'disconnect') s.ondisconnect(pkt.__reason);
};
window.io.Socket.prototype.onevent = function(){};
window.io.Socket.prototype.onack = function(pkt){
  if (this.acks && typeof this.acks[pkt.id] === 'function') this.acks[pkt.id](pkt);
};
window.io.Socket.prototype.onconnect = function(){ this.connected = true; };
window.io.Socket.prototype.ondisconnect = function(reason){ this.disconnected = true; };
// instance uji — digerakkan dari verify_capture_v38.js
var suji = new window.io.Socket();
suji.acks = {};
suji.io = { uri: 'http://127.0.0.1:5052',
            engine: { transport: { name: 'websocket' } } };
window.__dbUjiSocket = suji;
window.__dbUjiCalled = 0;
</script>
</body>
</html>
"""

open(DOC + "/bs/index-native.html", "w").write(RICH)
open(DOC + "/bs/uji-xhr-ok.json", "w").write('{"uji":true}\n')
print("docroot v38 siap:", DOC)
